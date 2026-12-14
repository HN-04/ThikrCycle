import crypto from 'crypto';
import express from 'express';
import http from 'http';
import { createRequire } from 'module';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import type WebPushType from 'web-push';
import { WebSocketServer, WebSocket } from 'ws';

const require = createRequire(import.meta.url);
const webpush = require('web-push') as typeof WebPushType;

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

// --- Web Push Notification Infrastructure (Mobile & Desktop) ---
interface PushReminderSlot {
  id: string;
  time: string; // HH:MM (24-hour local time)
  title: string;
  body: string;
}

interface StoredPushSubscription {
  subscription: {
    endpoint: string;
    expirationTime: number | null;
    keys: {
      p256dh: string;
      auth: string;
    };
  };
  timezone: string;
  enabled: boolean;
  slots: PushReminderSlot[];
  sentKeys: Set<string>;
  testTimestamps: number[];
  updatedAt: number;
}

const MAX_PUSH_SUBSCRIPTIONS = 500;
const pushSubscriptions = new Map<string, StoredPushSubscription>();

const DEFAULT_VAPID_SUBJECT = 'mailto:reminders@thikrcycle.app';

function normalizeVapidSubject(raw: string | undefined): string {
  const trimmed = raw?.trim() || '';
  if (!trimmed) return DEFAULT_VAPID_SUBJECT;
  const candidate =
    !trimmed.includes('://') && !trimmed.startsWith('mailto:') && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)
      ? `mailto:${trimmed}`
      : trimmed;
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol === 'mailto:' && parsed.pathname.includes('@')) {
      return candidate;
    }
    if (parsed.protocol === 'https:' && parsed.hostname) {
      return candidate;
    }
  } catch {
    // Fall back to default subject
  }
  return DEFAULT_VAPID_SUBJECT;
}

const configuredPublicKey = process.env.VAPID_PUBLIC_KEY?.trim() || '';
const configuredPrivateKey = process.env.VAPID_PRIVATE_KEY?.trim() || '';
const vapidSubject = normalizeVapidSubject(process.env.VAPID_SUBJECT);

let activeVapidKeys =
  configuredPublicKey && configuredPrivateKey
    ? { publicKey: configuredPublicKey, privateKey: configuredPrivateKey }
    : webpush.generateVAPIDKeys();

try {
  webpush.setVapidDetails(vapidSubject, activeVapidKeys.publicKey, activeVapidKeys.privateKey);
} catch (err) {
  console.warn('Invalid VAPID env config detected; falling back to generated VAPID keys.', err);
  activeVapidKeys = webpush.generateVAPIDKeys();
  webpush.setVapidDetails(
    DEFAULT_VAPID_SUBJECT,
    activeVapidKeys.publicKey,
    activeVapidKeys.privateKey
  );
}

const ALLOWED_PUSH_HOST_EXACT = new Set([
  'fcm.googleapis.com',
  'updates.push.services.mozilla.com',
  'web.push.apple.com',
  'api.push.apple.com',
]);

const ALLOWED_PUSH_HOST_SUFFIXES = [
  '.push.apple.com',
  '.notify.windows.com',
  '.push.services.mozilla.com',
  '.push.samsungosp.com',
  '.push.opera.com',
];

function isValidPushEndpoint(raw: unknown): raw is string {
  if (typeof raw !== 'string' || raw.length < 16 || raw.length > 1024) return false;
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== 'https:') return false;
    if (parsed.username || parsed.password || parsed.port) return false;
    const host = parsed.hostname.toLowerCase();
    if (ALLOWED_PUSH_HOST_EXACT.has(host)) return true;
    return ALLOWED_PUSH_HOST_SUFFIXES.some((suffix) => host.endsWith(suffix));
  } catch {
    return false;
  }
}

const BASE64URL_RE = /^[A-Za-z0-9_-]{16,256}={0,2}$/;

function parsePushSubscription(raw: unknown): StoredPushSubscription['subscription'] | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  if (!isValidPushEndpoint(obj.endpoint)) return null;
  const keys = obj.keys as Record<string, unknown> | undefined;
  if (!keys || typeof keys !== 'object') return null;
  if (typeof keys.p256dh !== 'string' || !BASE64URL_RE.test(keys.p256dh)) return null;
  if (typeof keys.auth !== 'string' || !BASE64URL_RE.test(keys.auth)) return null;
  return {
    endpoint: obj.endpoint,
    expirationTime: typeof obj.expirationTime === 'number' ? obj.expirationTime : null,
    keys: {
      p256dh: keys.p256dh,
      auth: keys.auth,
    },
  };
}

function safeTimingEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function sanitizeTimezone(raw: unknown): string {
  if (typeof raw !== 'string' || !raw.trim() || raw.length > 64) return 'UTC';
  const tz = raw.trim();
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: tz }).format(new Date());
    return tz;
  } catch {
    return 'UTC';
  }
}

const HHMM_RE = /^([01]\d|2[0-3]):([0-5]\d)$/;

function sanitizeReminderSlots(raw: unknown): PushReminderSlot[] {
  if (!Array.isArray(raw)) return [];
  const cleaned: PushReminderSlot[] = [];
  for (const item of raw.slice(0, 24)) {
    if (!item || typeof item !== 'object') continue;
    const obj = item as Record<string, unknown>;
    const time = typeof obj.time === 'string' ? obj.time.trim() : '';
    if (!HHMM_RE.test(time)) continue;
    const id = typeof obj.id === 'string' ? obj.id.trim().slice(0, 40) : `slot-${cleaned.length}`;
    const title = typeof obj.title === 'string' ? obj.title.trim().slice(0, 80) : 'ThikrCycle Reminder';
    const body =
      typeof obj.body === 'string'
        ? obj.body.trim().slice(0, 180)
        : 'Take a quiet moment for your scheduled adhkar and dua.';
    if (!title || !body) continue;
    cleaned.push({ id, time, title, body });
  }
  return cleaned;
}

function getLocalDateAndTime(now: Date, timeZone: string): { date: string; hhmm: string } {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(now);
  const lookup = (type: string) => parts.find((p) => p.type === type)?.value ?? '00';
  const hour = lookup('hour') === '24' ? '00' : lookup('hour');
  return {
    date: `${lookup('year')}-${lookup('month')}-${lookup('day')}`,
    hhmm: `${hour}:${lookup('minute')}`,
  };
}

async function dispatchPushMessage(
  record: StoredPushSubscription,
  payload: { title: string; body: string; tag: string; url?: string }
): Promise<{ ok: boolean; expired?: boolean }> {
  try {
    await webpush.sendNotification(
      record.subscription,
      JSON.stringify({
        title: payload.title,
        body: payload.body,
        tag: payload.tag,
        url: payload.url || '/',
      }),
      { TTL: 300 }
    );
    return { ok: true };
  } catch (err: unknown) {
    const statusCode =
      err && typeof err === 'object' && 'statusCode' in err
        ? Number((err as { statusCode?: number }).statusCode)
        : 0;
    if (statusCode === 404 || statusCode === 410) {
      pushSubscriptions.delete(record.subscription.endpoint);
      return { ok: false, expired: true };
    }
    return { ok: false };
  }
}

async function runPushSchedulerTick() {
  const now = new Date();
  for (const record of pushSubscriptions.values()) {
    if (!record.enabled || record.slots.length === 0) continue;
    const { date, hhmm } = getLocalDateAndTime(now, record.timezone);

    // Prune previous days' sent keys so memory stays small
    for (const key of record.sentKeys) {
      if (!key.startsWith(`${date}:`)) {
        record.sentKeys.delete(key);
      }
    }

    for (const slot of record.slots) {
      if (slot.time !== hhmm) continue;
      const dedupeKey = `${date}:${slot.id}:${slot.time}`;
      if (record.sentKeys.has(dedupeKey)) continue;
      record.sentKeys.add(dedupeKey);
      await dispatchPushMessage(record, {
        title: slot.title,
        body: slot.body,
        tag: `thikrcycle-${slot.id}`,
        url: '/',
      });
    }
  }
}

function normalizeChallengeCode(raw: unknown): string {
  const str = String(raw ?? '').trim();
  if (!str) return '';
  // Extract ?challenge=CODE if a full invite URL was pasted
  const urlMatch = str.match(/[?&]challenge=([^&\s]+)/i);
  const candidate = (urlMatch ? decodeURIComponent(urlMatch[1]) : str).trim().toUpperCase();
  // Accept "340", "TS340", "TS 340", or "TS-340"
  const digitsOnly = candidate.match(/^(\d{3,5})$/);
  if (digitsOnly) return `TS-${digitsOnly[1]}`;
  const tsMatch = candidate.match(/^TS[\s-_]*(\d{3,5})$/);
  if (tsMatch) return `TS-${tsMatch[1]}`;
  return candidate;
}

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
    const code = normalizeChallengeCode(req.params.code);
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
    const code = normalizeChallengeCode(req.params.code);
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
    const code = normalizeChallengeCode(req.params.code);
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
    const code = normalizeChallengeCode(req.params.code);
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
    const code = normalizeChallengeCode(req.params.code);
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

  // --- Mobile & Desktop Web Push Notification Routes ---
  app.get('/api/push/vapid-public-key', (_req, res) => {
    res.json({ publicKey: activeVapidKeys.publicKey });
  });

  app.post('/api/push/subscribe', (req, res) => {
    const { subscription: rawSub, timezone, enabled = true, slots = [] } = req.body ?? {};
    const subscription = parsePushSubscription(rawSub);
    if (!subscription) {
      res.status(400).json({ error: 'Invalid or unsupported push subscription endpoint.' });
      return;
    }

    const existing = pushSubscriptions.get(subscription.endpoint);
    if (existing && !safeTimingEqual(existing.subscription.keys.auth, subscription.keys.auth)) {
      res.status(403).json({ error: 'Subscription verification failed.' });
      return;
    }

    if (!existing && pushSubscriptions.size >= MAX_PUSH_SUBSCRIPTIONS) {
      // Evict oldest subscription to keep memory bounded
      let oldestKey: string | null = null;
      let oldestTime = Infinity;
      for (const [k, v] of pushSubscriptions.entries()) {
        if (v.updatedAt < oldestTime) {
          oldestTime = v.updatedAt;
          oldestKey = k;
        }
      }
      if (oldestKey) pushSubscriptions.delete(oldestKey);
    }

    const cleanSlots = sanitizeReminderSlots(slots);
    pushSubscriptions.set(subscription.endpoint, {
      subscription,
      timezone: sanitizeTimezone(timezone),
      enabled: Boolean(enabled),
      slots: cleanSlots,
      sentKeys: existing?.sentKeys ?? new Set<string>(),
      testTimestamps: existing?.testTimestamps ?? [],
      updatedAt: Date.now(),
    });

    res.json({ ok: true, scheduledSlots: cleanSlots.length });
  });

  app.post('/api/push/unsubscribe', (req, res) => {
    const { endpoint, auth } = req.body ?? {};
    if (!isValidPushEndpoint(endpoint) || typeof auth !== 'string') {
      res.status(400).json({ error: 'Valid endpoint and auth key are required.' });
      return;
    }
    const existing = pushSubscriptions.get(endpoint);
    if (existing) {
      if (!safeTimingEqual(existing.subscription.keys.auth, auth)) {
        res.status(403).json({ error: 'Subscription verification failed.' });
        return;
      }
      pushSubscriptions.delete(endpoint);
    }
    res.json({ ok: true });
  });

  app.post('/api/push/test', async (req, res) => {
    const { subscription: rawSub, title, body } = req.body ?? {};
    const subscription = parsePushSubscription(rawSub);
    if (!subscription) {
      res.status(400).json({ error: 'Valid push subscription required.' });
      return;
    }

    let record = pushSubscriptions.get(subscription.endpoint);
    if (record && !safeTimingEqual(record.subscription.keys.auth, subscription.keys.auth)) {
      res.status(403).json({ error: 'Subscription verification failed.' });
      return;
    }

    if (!record) {
      record = {
        subscription,
        timezone: 'UTC',
        enabled: true,
        slots: [],
        sentKeys: new Set<string>(),
        testTimestamps: [],
        updatedAt: Date.now(),
      };
    }

    const now = Date.now();
    record.testTimestamps = record.testTimestamps.filter((ts) => now - ts < 60_000);
    if (record.testTimestamps.length >= 5) {
      res.status(429).json({ error: 'Please wait a moment before sending another test notification.' });
      return;
    }
    record.testTimestamps.push(now);

    const safeTitle =
      typeof title === 'string' && title.trim()
        ? title.trim().slice(0, 80)
        : 'ThikrCycle Reminder';
    const safeBody =
      typeof body === 'string' && body.trim()
        ? body.trim().slice(0, 180)
        : 'Take a peaceful moment for your scheduled adhkar and dua.';

    const result = await dispatchPushMessage(record, {
      title: safeTitle,
      body: safeBody,
      tag: 'thikrcycle-test',
      url: '/',
    });

    if (!result.ok) {
      res.status(result.expired ? 410 : 502).json({
        error: result.expired
          ? 'Push subscription expired. Please re-enable notifications.'
          : 'Could not deliver push notification to your device.',
      });
      return;
    }

    res.json({ ok: true });
  });

  // Check scheduled push reminders every 30 seconds
  setInterval(() => {
    void runPushSchedulerTick();
  }, 30_000);

  // Create HTTP server before Vite so HMR (when enabled) shares port 3000 cleanly
  const server = http.createServer(app);
  const wss = new WebSocketServer({ noServer: true });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: { server, path: '/vite-hmr' },
      },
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

  server.on('upgrade', (request, socket, head) => {
    const reqUrl = new URL(request.url ?? '/', `http://${request.headers.host ?? 'localhost'}`);
    if (reqUrl.pathname === '/ws/challenges') {
      wss.handleUpgrade(request, socket, head, (ws) => {
        wss.emit('connection', ws, request);
      });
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

        const code = normalizeChallengeCode(msg.code);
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
