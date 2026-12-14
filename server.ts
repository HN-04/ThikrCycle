import express from 'express';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { WebSocketServer, WebSocket } from 'ws';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

type AvatarVariant = 'sana' | 'layla' | 'amina' | 'noor';
type SkinTone = 'fair' | 'light' | 'medium' | 'caramel' | 'brown' | 'deep';

interface ChallengeParticipant {
  id: string;
  name: string;
  avatar: AvatarVariant;
  skinTone: SkinTone;
  count: number;
  finished: boolean;
  online: boolean;
  joinedAt: number;
}

interface ChallengeRoom {
  code: string;
  hostId: string;
  dhikrLabel: string;
  durationSec: number;
  status: 'lobby' | 'active' | 'completed';
  startedAt: number | null;
  endsAt: number | null;
  participants: ChallengeParticipant[];
  createdAt: number;
}

interface SocketMeta {
  code: string | null;
  participantId: string | null;
}

const VALID_AVATARS: AvatarVariant[] = ['sana', 'layla', 'amina', 'noor'];
const VALID_SKINS: SkinTone[] = ['fair', 'light', 'medium', 'caramel', 'brown', 'deep'];

function sanitizeAvatar(val: unknown): AvatarVariant {
  return VALID_AVATARS.includes(val as AvatarVariant) ? (val as AvatarVariant) : 'sana';
}

function sanitizeSkinTone(val: unknown): SkinTone {
  return VALID_SKINS.includes(val as SkinTone) ? (val as SkinTone) : 'medium';
}

const rooms = new Map<string, ChallengeRoom>();
const roomSockets = new Map<string, Set<WebSocket>>();
const socketMeta = new WeakMap<WebSocket, SocketMeta>();
const roomTimers = new Map<string, NodeJS.Timeout>();

function generateCode(): string {
  for (let i = 0; i < 10; i++) {
    const num = Math.floor(100 + Math.random() * 899);
    const code = `TS-${num}`;
    if (!rooms.has(code)) return code;
  }
  return `TS-${Math.floor(1000 + Math.random() * 8999)}`;
}

function cleanStaleRooms() {
  const cutoff = Date.now() - 1000 * 60 * 60 * 6;
  for (const [code, room] of rooms.entries()) {
    const hasOnline = room.participants.some((p) => p.online);
    if (room.createdAt < cutoff && !hasOnline) {
      const t = roomTimers.get(code);
      if (t) clearTimeout(t);
      roomTimers.delete(code);
      roomSockets.delete(code);
      rooms.delete(code);
    }
  }
}

function sendJson(ws: WebSocket, payload: unknown) {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(payload));
  }
}

function broadcastToRoom(code: string, payload: unknown, exclude?: WebSocket) {
  const sockets = roomSockets.get(code);
  if (!sockets) return;
  const serialized = JSON.stringify(payload);
  for (const ws of sockets) {
    if (ws !== exclude && ws.readyState === WebSocket.OPEN) {
      ws.send(serialized);
    }
  }
}

function subscribeSocketToRoom(ws: WebSocket, code: string, participantId: string) {
  const prev = socketMeta.get(ws);
  if (prev?.code && prev.code !== code) {
    roomSockets.get(prev.code)?.delete(ws);
  }
  if (!roomSockets.has(code)) {
    roomSockets.set(code, new Set());
  }
  roomSockets.get(code)!.add(ws);
  socketMeta.set(ws, { code, participantId });
}

function completeRoom(code: string) {
  const room = rooms.get(code);
  if (!room || room.status === 'completed') return;

  const existingTimer = roomTimers.get(code);
  if (existingTimer) {
    clearTimeout(existingTimer);
    roomTimers.delete(code);
  }

  room.status = 'completed';
  room.endsAt = Date.now();
  room.participants.forEach((p) => {
    p.finished = true;
  });

  broadcastToRoom(code, {
    type: 'session:completed',
    room,
    serverTime: Date.now(),
  });
}

function scheduleRoomCompletion(room: ChallengeRoom) {
  const existingTimer = roomTimers.get(room.code);
  if (existingTimer) {
    clearTimeout(existingTimer);
    roomTimers.delete(room.code);
  }
  if (room.status !== 'active' || !room.endsAt) return;
  const delay = Math.max(0, room.endsAt - Date.now());
  const timer = setTimeout(() => {
    completeRoom(room.code);
  }, delay + 150);
  roomTimers.set(room.code, timer);
}

function ensureRoomFresh(room: ChallengeRoom) {
  if (room.status === 'active' && room.endsAt && Date.now() >= room.endsAt) {
    completeRoom(room.code);
  }
}

function upsertParticipant(
  room: ChallengeRoom,
  input: {
    participantId: string;
    name: string;
    avatar?: unknown;
    skinTone?: unknown;
    online?: boolean;
  }
): { participant: ChallengeParticipant; isNew: boolean } {
  const safeId = String(input.participantId).slice(0, 64);
  const safeName = String(input.name).trim().slice(0, 32) || 'Friend';
  const existing = room.participants.find((p) => p.id === safeId);

  if (existing) {
    existing.name = safeName;
    if (input.avatar !== undefined) existing.avatar = sanitizeAvatar(input.avatar);
    if (input.skinTone !== undefined) existing.skinTone = sanitizeSkinTone(input.skinTone);
    if (typeof input.online === 'boolean') existing.online = input.online;
    return { participant: existing, isNew: false };
  }

  const created: ChallengeParticipant = {
    id: safeId,
    name: safeName,
    avatar: sanitizeAvatar(input.avatar),
    skinTone: sanitizeSkinTone(input.skinTone),
    count: 0,
    finished: room.status === 'completed',
    online: input.online ?? true,
    joinedAt: Date.now(),
  };
  room.participants.push(created);
  return { participant: created, isNew: true };
}

function removeOrMarkOffline(code: string, participantId: string, explicitLeave: boolean) {
  const room = rooms.get(code);
  if (!room) return;
  const idx = room.participants.findIndex((p) => p.id === participantId);
  if (idx === -1) return;

  const participant = room.participants[idx];
  const leftName = participant.name;

  if (explicitLeave && room.status === 'lobby') {
    room.participants.splice(idx, 1);
    if (room.hostId === participantId && room.participants.length > 0) {
      const nextHost = room.participants.find((p) => p.online) ?? room.participants[0];
      room.hostId = nextHost.id;
    }
  } else {
    participant.online = false;
  }

  broadcastToRoom(code, {
    type: 'participant:left',
    participantId,
    name: leftName,
    explicitLeave,
    room,
    serverTime: Date.now(),
  });
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // Create a new multi-user Tasbih Challenge room
  app.post('/api/challenges', (req, res) => {
    cleanStaleRooms();
    const {
      hostId,
      hostName,
      durationSec = 300,
      avatar = 'sana',
      skinTone = 'medium',
      dhikrLabel = 'Any Dhikr',
    } = req.body ?? {};
    if (!hostId || !hostName) {
      res.status(400).json({ error: 'hostId and hostName are required' });
      return;
    }

    const code = generateCode();
    const safeHostId = String(hostId).slice(0, 64);
    const room: ChallengeRoom = {
      code,
      hostId: safeHostId,
      dhikrLabel: String(dhikrLabel).trim().slice(0, 48) || 'Any Dhikr',
      durationSec: Math.max(30, Math.min(3600, Number(durationSec) || 300)),
      status: 'lobby',
      startedAt: null,
      endsAt: null,
      participants: [
        {
          id: safeHostId,
          name: String(hostName).trim().slice(0, 32) || 'Sana',
          avatar: sanitizeAvatar(avatar),
          skinTone: sanitizeSkinTone(skinTone),
          count: 0,
          finished: false,
          online: true,
          joinedAt: Date.now(),
        },
      ],
      createdAt: Date.now(),
    };

    rooms.set(code, room);
    res.json({ room, serverTime: Date.now() });
  });

  // Get room state by code
  app.get('/api/challenges/:code', (req, res) => {
    const code = String(req.params.code).trim().toUpperCase();
    const room = rooms.get(code);
    if (!room) {
      res.status(404).json({ error: 'Challenge code not found' });
      return;
    }
    ensureRoomFresh(room);
    res.json({ room, serverTime: Date.now() });
  });

  // Join an existing room (REST + broadcasts to live WebSocket room)
  app.post('/api/challenges/:code/join', (req, res) => {
    const code = String(req.params.code).trim().toUpperCase();
    const room = rooms.get(code);
    if (!room) {
      res
        .status(404)
        .json({ error: 'Challenge code not found. Double-check the code and try again.' });
      return;
    }
    ensureRoomFresh(room);

    const { participantId, name, avatar = 'layla', skinTone = 'medium' } = req.body ?? {};
    if (!participantId || !name) {
      res.status(400).json({ error: 'participantId and name are required' });
      return;
    }

    const { participant, isNew } = upsertParticipant(room, {
      participantId,
      name,
      avatar,
      skinTone,
      online: true,
    });

    broadcastToRoom(code, {
      type: 'participant:joined',
      participant,
      isNew,
      room,
      serverTime: Date.now(),
    });

    res.json({ room, serverTime: Date.now() });
  });

  // Start synced timer for the challenge
  app.post('/api/challenges/:code/start', (req, res) => {
    const code = String(req.params.code).trim().toUpperCase();
    const room = rooms.get(code);
    if (!room) {
      res.status(404).json({ error: 'Challenge not found' });
      return;
    }

    const { durationSec, dhikrLabel } = req.body ?? {};
    if (durationSec) {
      room.durationSec = Math.max(30, Math.min(3600, Number(durationSec) || room.durationSec));
    }
    if (typeof dhikrLabel === 'string' && dhikrLabel.trim()) {
      room.dhikrLabel = dhikrLabel.trim().slice(0, 48);
    }

    const now = Date.now();
    room.status = 'active';
    room.startedAt = now;
    room.endsAt = now + room.durationSec * 1000;
    room.participants.forEach((p) => {
      p.count = 0;
      p.finished = false;
    });

    scheduleRoomCompletion(room);
    broadcastToRoom(code, {
      type: 'session:started',
      room,
      serverTime: now,
    });

    res.json({ room, serverTime: now });
  });

  // Update individual dhikr count (REST fallback + broadcasts delta)
  app.post('/api/challenges/:code/count', (req, res) => {
    const code = String(req.params.code).trim().toUpperCase();
    const room = rooms.get(code);
    if (!room) {
      res.status(404).json({ error: 'Challenge not found' });
      return;
    }

    const { participantId, count, finished } = req.body ?? {};
    const participant = room.participants.find((p) => p.id === participantId);
    if (participant) {
      if (typeof count === 'number' && Number.isFinite(count)) {
        participant.count = Math.max(0, Math.min(100000, Math.floor(count)));
      }
      if (typeof finished === 'boolean') {
        participant.finished = finished;
      }
      broadcastToRoom(code, {
        type: 'count:updated',
        participantId: participant.id,
        count: participant.count,
        finished: participant.finished,
        serverTime: Date.now(),
      });
    }

    ensureRoomFresh(room);
    res.json({ room, serverTime: Date.now() });
  });

  // Complete challenge early (to view scoreboard)
  app.post('/api/challenges/:code/complete', (req, res) => {
    const code = String(req.params.code).trim().toUpperCase();
    const room = rooms.get(code);
    if (!room) {
      res.status(404).json({ error: 'Challenge not found' });
      return;
    }

    completeRoom(code);
    res.json({ room, serverTime: Date.now() });
  });

  // Live location-based Prayer Times lookup via Aladhan API
  app.get('/api/prayer-times', async (req, res) => {
    try {
      const lat = req.query.lat ? Number(req.query.lat) : null;
      const lng = req.query.lng ? Number(req.query.lng) : null;
      const city = typeof req.query.city === 'string' ? req.query.city.trim() : '';
      const country = typeof req.query.country === 'string' ? req.query.country.trim() : '';
      const method = Math.max(0, Math.min(23, Number(req.query.method ?? 2) || 2));

      let apiUrl = '';
      if (lat !== null && lng !== null && Number.isFinite(lat) && Number.isFinite(lng)) {
        const ts = Math.floor(Date.now() / 1000);
        apiUrl = `https://api.aladhan.com/v1/timings/${ts}?latitude=${encodeURIComponent(
          lat
        )}&longitude=${encodeURIComponent(lng)}&method=${method}`;
      } else if (city) {
        const ctry = country || 'USA';
        apiUrl = `https://api.aladhan.com/v1/timingsByCity?city=${encodeURIComponent(
          city
        )}&country=${encodeURIComponent(ctry)}&method=${method}`;
      } else {
        res.status(400).json({ error: 'Provide either city or lat/lng coordinates.' });
        return;
      }

      const upstream = await fetch(apiUrl);
      if (!upstream.ok) {
        res.status(502).json({
          error: 'Could not reach prayer time service. Please check the city name or try again.',
        });
        return;
      }

      const payload = (await upstream.json()) as {
        code?: number;
        data?: {
          timings?: Record<string, string>;
          meta?: { timezone?: string };
        };
      };

      const timings = payload.data?.timings;
      if (!timings || !timings.Fajr) {
        res.status(404).json({ error: 'No prayer times found for that location.' });
        return;
      }

      const cleanHHMM = (raw: string) => {
        const match = String(raw).match(/(\d{1,2}:\d{2})/);
        if (!match) return '05:00';
        const [h, m] = match[1].split(':');
        return `${String(Number(h)).padStart(2, '0')}:${m}`;
      };

      res.json({
        times: {
          fajr: cleanHHMM(timings.Fajr),
          dhuhr: cleanHHMM(timings.Dhuhr),
          asr: cleanHHMM(timings.Asr),
          maghrib: cleanHHMM(timings.Maghrib),
          isha: cleanHHMM(timings.Isha),
        },
        timezone: payload.data?.meta?.timezone ?? '',
      });
    } catch {
      res.status(500).json({ error: 'Unable to fetch prayer times right now.' });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  // Create HTTP server & mount real-time WebSocket server for multi-user Tasbih Challenges
  const server = http.createServer(app);
  const wss = new WebSocketServer({ noServer: true });

  server.on('upgrade', (request, socket, head) => {
    const reqUrl = new URL(request.url ?? '/', `http://${request.headers.host ?? 'localhost'}`);
    if (reqUrl.pathname === '/ws/challenges') {
      wss.handleUpgrade(request, socket, head, (ws) => {
        wss.emit('connection', ws, request);
      });
    } else {
      socket.destroy();
    }
  });

  wss.on('connection', (ws: WebSocket) => {
    socketMeta.set(ws, { code: null, participantId: null });

    ws.on('message', (raw) => {
      try {
        const msg = JSON.parse(String(raw)) as Record<string, unknown>;
        const type = typeof msg.type === 'string' ? msg.type : '';

        if (type === 'ping') {
          sendJson(ws, { type: 'pong', serverTime: Date.now() });
          return;
        }

        const code = typeof msg.code === 'string' ? msg.code.trim().toUpperCase() : '';
        if (!code) return;
        const room = rooms.get(code);
        if (!room) {
          sendJson(ws, { type: 'error', message: 'Challenge room not found or expired.' });
          return;
        }
        ensureRoomFresh(room);

        if (type === 'room:join') {
          const participantId = typeof msg.participantId === 'string' ? msg.participantId : '';
          const name = typeof msg.name === 'string' ? msg.name : 'Friend';
          if (!participantId) return;

          subscribeSocketToRoom(ws, code, participantId);
          const { participant, isNew } = upsertParticipant(room, {
            participantId,
            name,
            avatar: msg.avatar,
            skinTone: msg.skinTone,
            online: true,
          });

          sendJson(ws, { type: 'room:state', room, serverTime: Date.now() });
          broadcastToRoom(
            code,
            {
              type: 'participant:joined',
              participant,
              isNew,
              room,
              serverTime: Date.now(),
            },
            ws
          );
          return;
        }

        if (type === 'count:update') {
          const participantId = typeof msg.participantId === 'string' ? msg.participantId : '';
          const count = typeof msg.count === 'number' ? msg.count : NaN;
          if (!participantId || !Number.isFinite(count)) return;

          const participant = room.participants.find((p) => p.id === participantId);
          if (!participant) return;

          participant.count = Math.max(0, Math.min(100000, Math.floor(count)));
          participant.online = true;

          broadcastToRoom(code, {
            type: 'count:updated',
            participantId: participant.id,
            count: participant.count,
            finished: participant.finished,
            serverTime: Date.now(),
          });
          return;
        }

        if (type === 'session:start') {
          const durationSec = typeof msg.durationSec === 'number' ? msg.durationSec : undefined;
          const dhikrLabel = typeof msg.dhikrLabel === 'string' ? msg.dhikrLabel.trim() : '';
          if (durationSec) {
            room.durationSec = Math.max(30, Math.min(3600, durationSec));
          }
          if (dhikrLabel) {
            room.dhikrLabel = dhikrLabel.slice(0, 48);
          }

          const now = Date.now();
          room.status = 'active';
          room.startedAt = now;
          room.endsAt = now + room.durationSec * 1000;
          room.participants.forEach((p) => {
            p.count = 0;
            p.finished = false;
          });

          scheduleRoomCompletion(room);
          broadcastToRoom(code, {
            type: 'session:started',
            room,
            serverTime: now,
          });
          return;
        }

        if (type === 'session:complete') {
          completeRoom(code);
          return;
        }

        if (type === 'room:leave') {
          const meta = socketMeta.get(ws);
          const pid =
            (typeof msg.participantId === 'string' && msg.participantId) || meta?.participantId;
          roomSockets.get(code)?.delete(ws);
          socketMeta.set(ws, { code: null, participantId: null });
          if (pid) {
            removeOrMarkOffline(code, pid, true);
          }
        }
      } catch {
        // Ignore malformed WebSocket payloads
      }
    });

    ws.on('close', () => {
      const meta = socketMeta.get(ws);
      if (!meta?.code) return;
      roomSockets.get(meta.code)?.delete(ws);

      // Only mark offline if no other open socket belongs to the same participantId in this room
      if (meta.participantId) {
        const remaining = roomSockets.get(meta.code);
        let stillConnected = false;
        if (remaining) {
          for (const other of remaining) {
            if (other.readyState === WebSocket.OPEN && socketMeta.get(other)?.participantId === meta.participantId) {
              stillConnected = true;
              break;
            }
          }
        }
        if (!stillConnected) {
          removeOrMarkOffline(meta.code, meta.participantId, false);
        }
      }
    });
  });

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`ThikrCycle server running on http://localhost:${PORT}`);
  });
}

startServer();
