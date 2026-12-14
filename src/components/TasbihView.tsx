import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Crown,
  Link2,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Timer,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import { ChallengeParticipant, ChallengeRoom } from '../types/app';
import { AvatarIllustration, AvatarVariant, SkinTone } from './PastelIcons';
import { TasbihBeads } from './TasbihBeads';

interface TasbihViewProps {
  userName: string;
  userAvatar: AvatarVariant;
  userSkinTone: SkinTone;
  onUpdateUserName?: (name: string) => void;
  initialChallengeCode?: string | null;
  onClearInitialChallengeCode?: () => void;
  soloCount: number;
  onChangeSoloCount: (next: number) => void;
  onRecordDhikrTotal: (delta: number) => void;
  onNotify: (msg: string) => void;
}

const TIMER_OPTIONS = [1, 3, 5, 10, 15];
const DHIKR_PRESETS = [
  'Any Dhikr',
  'SubhanAllah',
  'SubhanAllahi wa bihamdihi',
  'Astaghfirullah',
  'La hawla wa la quwwata illa billah',
];

function formatTimer(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

function normalizeChallengeCode(raw: string): string {
  const str = raw.trim();
  if (!str) return '';
  const urlMatch = str.match(/[?&]challenge=([^&\s]+)/i);
  const candidate = (urlMatch ? decodeURIComponent(urlMatch[1]) : str).trim().toUpperCase();
  const digitsOnly = candidate.match(/^(\d{3,5})$/);
  if (digitsOnly) return `TS-${digitsOnly[1]}`;
  const tsMatch = candidate.match(/^TS[\s-_]*(\d{3,5})$/);
  if (tsMatch) return `TS-${tsMatch[1]}`;
  return candidate;
}

async function copyTextReliable(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall through to textarea copy fallback
  }
  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export function TasbihView({
  userName,
  userAvatar,
  userSkinTone,
  onUpdateUserName,
  initialChallengeCode,
  onClearInitialChallengeCode,
  soloCount,
  onChangeSoloCount,
  onRecordDhikrTotal,
  onNotify,
}: TasbihViewProps) {
  const [target, setTarget] = useState<number | null>(100);

  // Optional solo focus timer
  const [showTimerPicker, setShowTimerPicker] = useState(false);
  const [focusMinutes, setFocusMinutes] = useState(5);
  const [timerRemaining, setTimerRemaining] = useState<number | null>(null);
  const [timerRunning, setTimerRunning] = useState(false);

  // Multi-user Tasbih Challenge state
  const [mode, setMode] = useState<'solo' | 'challenge-setup' | 'challenge-active'>(() =>
    initialChallengeCode ? 'challenge-setup' : 'solo'
  );
  const [participantId] = useState<string>(() => {
    // Use sessionStorage so opening two tabs on the same device creates 2 distinct real users!
    const existing = sessionStorage.getItem('thikrcycle_session_participant_id');
    if (existing) return existing;
    const id = `u-${Math.random().toString(36).slice(2, 10)}-${Date.now().toString(36)}`;
    sessionStorage.setItem('thikrcycle_session_participant_id', id);
    return id;
  });

  const [displayNameInput, setDisplayNameInput] = useState(userName);
  const [challengeDurationMin, setChallengeDurationMin] = useState(5);
  const [dhikrLabel, setDhikrLabel] = useState('Any Dhikr');
  const [joinCodeInput, setJoinCodeInput] = useState(() =>
    initialChallengeCode ? initialChallengeCode.trim().toUpperCase() : ''
  );
  const [challengeError, setChallengeError] = useState<string | null>(null);
  const [challengeLoading, setChallengeLoading] = useState(false);
  const [room, setRoom] = useState<ChallengeRoom | null>(null);
  const [challengeRemaining, setChallengeRemaining] = useState<number>(300);
  const [myChallengeCount, setMyChallengeCount] = useState<number>(0);
  const [copiedType, setCopiedType] = useState<'link' | 'code' | null>(null);

  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimerRef = useRef<number | null>(null);
  const pendingCountRef = useRef<number | null>(null);
  const serverClockOffsetRef = useRef<number>(0);
  const myChallengeCountRef = useRef<number>(0);
  myChallengeCountRef.current = myChallengeCount;
  const profileRef = useRef({
    name: displayNameInput.trim() || userName || 'Friend',
    avatar: userAvatar,
    skinTone: userSkinTone,
  });
  profileRef.current = {
    name: displayNameInput.trim() || userName || 'Friend',
    avatar: userAvatar,
    skinTone: userSkinTone,
  };

  useEffect(() => {
    setDisplayNameInput(userName);
  }, [userName]);

  // Pre-fill deep-linked ?challenge=CODE when opened via shared invite link
  useEffect(() => {
    if (initialChallengeCode) {
      setJoinCodeInput(normalizeChallengeCode(initialChallengeCode));
      setMode('challenge-setup');
      onClearInitialChallengeCode?.();
    }
  }, [initialChallengeCode, onClearInitialChallengeCode]);

  // Solo focus timer tick
  useEffect(() => {
    if (!timerRunning || timerRemaining === null) return;
    if (timerRemaining <= 0) {
      setTimerRunning(false);
      onNotify(`Focus timer complete! You recited ${soloCount} dhikr.`);
      return;
    }
    const id = window.setInterval(() => {
      setTimerRemaining((prev) => {
        if (prev === null || prev <= 1) {
          setTimerRunning(false);
          onNotify('Focus timer complete! MashaAllah.');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning, timerRemaining, soloCount, onNotify]);

  const applyAuthoritativeRoom = useCallback(
    (nextRoom: ChallengeRoom, serverTime?: number) => {
      if (typeof serverTime === 'number') {
        serverClockOffsetRef.current = serverTime - Date.now();
      }
      setRoom(nextRoom);

      const me = nextRoom.participants.find((p) => p.id === participantId);
      if (me && pendingCountRef.current === null) {
        setMyChallengeCount(me.count);
      }

      if (nextRoom.status === 'active' && nextRoom.endsAt) {
        const nowServer = Date.now() + serverClockOffsetRef.current;
        setChallengeRemaining(Math.max(0, Math.ceil((nextRoom.endsAt - nowServer) / 1000)));
      } else if (nextRoom.status === 'completed') {
        setChallengeRemaining(0);
      } else {
        setChallengeRemaining(nextRoom.durationSec);
      }
    },
    [participantId]
  );

  // Real-time WebSocket connection to /ws/challenges with auto-reconnect & state reconciliation
  const activeRoomCode = mode === 'challenge-active' ? room?.code ?? null : null;

  useEffect(() => {
    if (!activeRoomCode) return;

    let closedIntentionally = false;
    let attempt = 0;

    const connect = () => {
      if (closedIntentionally) return;
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const ws = new WebSocket(`${protocol}//${window.location.host}/ws/challenges`);
      wsRef.current = ws;

      ws.onopen = () => {
        attempt = 0;
        const profile = profileRef.current;
        ws.send(
          JSON.stringify({
            type: 'room:join',
            code: activeRoomCode,
            participantId,
            name: profile.name,
            avatar: profile.avatar,
            skinTone: profile.skinTone,
          })
        );

        // Flush any buffered taps made while reconnecting
        if (pendingCountRef.current !== null) {
          ws.send(
            JSON.stringify({
              type: 'count:update',
              code: activeRoomCode,
              participantId,
              count: pendingCountRef.current,
            })
          );
          pendingCountRef.current = null;
        }
      };

      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(String(event.data)) as {
            type: string;
            room?: ChallengeRoom;
            participant?: ChallengeParticipant;
            isNew?: boolean;
            participantId?: string;
            name?: string;
            explicitLeave?: boolean;
            count?: number;
            finished?: boolean;
            serverTime?: number;
            message?: string;
          };

          if (msg.type === 'room:state' && msg.room) {
            applyAuthoritativeRoom(msg.room, msg.serverTime);
          } else if (msg.type === 'participant:joined' && msg.room) {
            applyAuthoritativeRoom(msg.room, msg.serverTime);
            if (msg.isNew && msg.participant && msg.participant.id !== participantId) {
              onNotify(`${msg.participant.name} joined the Tasbih Challenge!`);
            }
          } else if (msg.type === 'participant:left' && msg.room) {
            applyAuthoritativeRoom(msg.room, msg.serverTime);
            if (msg.explicitLeave && msg.participantId !== participantId && msg.name) {
              onNotify(`${msg.name} left the challenge`);
            }
          } else if (msg.type === 'session:started' && msg.room) {
            pendingCountRef.current = null;
            setMyChallengeCount(0);
            applyAuthoritativeRoom(msg.room, msg.serverTime);
            onNotify('Synced timer started — recite individually at your own pace!');
          } else if (msg.type === 'session:completed' && msg.room) {
            applyAuthoritativeRoom(msg.room, msg.serverTime);
          } else if (
            msg.type === 'count:updated' &&
            msg.participantId &&
            typeof msg.count === 'number'
          ) {
            setRoom((prev) => {
              if (!prev) return prev;
              return {
                ...prev,
                participants: prev.participants.map((p) =>
                  p.id === msg.participantId
                    ? {
                        ...p,
                        count: msg.count!,
                        finished: typeof msg.finished === 'boolean' ? msg.finished : p.finished,
                        online: true,
                      }
                    : p
                ),
              };
            });
          } else if (msg.type === 'error' && msg.message) {
            setChallengeError(msg.message);
          }
        } catch {
          // Ignore malformed server messages
        }
      };

      ws.onclose = () => {
        wsRef.current = null;
        if (!closedIntentionally) {
          const delay = Math.min(8000, 1000 * Math.pow(1.6, attempt));
          attempt += 1;
          reconnectTimerRef.current = window.setTimeout(connect, delay);
        }
      };
    };

    connect();

    const heartbeat = window.setInterval(() => {
      if (wsRef.current?.readyState === WebSocket.OPEN) {
        wsRef.current.send(JSON.stringify({ type: 'ping' }));
      }
    }, 25000);

    const handleVisibility = () => {
      if (document.visibilityState !== 'visible') return;
      void fetch(`/api/challenges/${encodeURIComponent(activeRoomCode)}`)
        .then((res) => (res.ok ? res.json() : null))
        .then((data: { room?: ChallengeRoom; serverTime?: number } | null) => {
          if (data?.room) applyAuthoritativeRoom(data.room, data.serverTime);
        })
        .catch(() => {});
      if (!wsRef.current || wsRef.current.readyState === WebSocket.CLOSED) {
        connect();
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      closedIntentionally = true;
      document.removeEventListener('visibilitychange', handleVisibility);
      window.clearInterval(heartbeat);
      if (reconnectTimerRef.current) {
        window.clearTimeout(reconnectTimerRef.current);
      }
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
    };
  }, [activeRoomCode, participantId, applyAuthoritativeRoom, onNotify]);

  // Auto-restore an in-progress Tasbih Challenge room if user temporarily switched tabs
  useEffect(() => {
    if (initialChallengeCode || mode !== 'solo' || room) return;
    const savedCode = sessionStorage.getItem('thikrcycle_active_challenge_code');
    if (!savedCode) return;

    let cancelled = false;
    void fetch(`/api/challenges/${encodeURIComponent(savedCode)}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { room?: ChallengeRoom; serverTime?: number } | null) => {
        if (cancelled) return;
        if (data?.room && data.room.participants.some((p) => p.id === participantId)) {
          applyAuthoritativeRoom(data.room, data.serverTime);
          setMode('challenge-active');
        } else {
          sessionStorage.removeItem('thikrcycle_active_challenge_code');
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [initialChallengeCode, mode, room, participantId, applyAuthoritativeRoom]);

  // Smooth local countdown synced to authoritative server endsAt + completion reconciliation
  useEffect(() => {
    if (mode !== 'challenge-active' || room?.status !== 'active' || !room.endsAt) return;
    let reconciled = false;
    const roomCode = room.code;
    const endsAt = room.endsAt;

    const id = window.setInterval(() => {
      const nowServer = Date.now() + serverClockOffsetRef.current;
      const rem = Math.max(0, Math.ceil((endsAt - nowServer) / 1000));
      setChallengeRemaining(rem);

      if (rem === 0 && !reconciled) {
        reconciled = true;
        window.setTimeout(() => {
          void fetch(`/api/challenges/${encodeURIComponent(roomCode)}`)
            .then((res) => (res.ok ? res.json() : null))
            .then((data: { room?: ChallengeRoom; serverTime?: number } | null) => {
              if (data?.room) applyAuthoritativeRoom(data.room, data.serverTime);
            })
            .catch(() => {});
        }, 600);
      }
    }, 250);
    return () => window.clearInterval(id);
  }, [mode, room?.status, room?.endsAt, room?.code, applyAuthoritativeRoom]);

  const handleSoloTap = () => {
    onChangeSoloCount(soloCount + 1);
    onRecordDhikrTotal(1);
  };

  const handleStartFocusTimer = (mins: number) => {
    setFocusMinutes(mins);
    setTimerRemaining(mins * 60);
    setTimerRunning(true);
    setShowTimerPicker(false);
    onNotify(`Focus timer set for ${mins} min`);
  };

  const createChallengeRoom = async () => {
    const cleanName = displayNameInput.trim() || userName || 'Sana';
    if (cleanName !== userName) onUpdateUserName?.(cleanName);
    setChallengeError(null);
    setChallengeLoading(true);
    try {
      const res = await fetch('/api/challenges', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          hostId: participantId,
          hostName: cleanName,
          durationSec: challengeDurationMin * 60,
          avatar: userAvatar,
          skinTone: userSkinTone,
          dhikrLabel,
        }),
      });
      const data = (await res.json()) as {
        room?: ChallengeRoom;
        serverTime?: number;
        error?: string;
      };
      if (!res.ok || !data.room) {
        throw new Error(data.error || 'Could not create challenge');
      }
      setMyChallengeCount(0);
      sessionStorage.setItem('thikrcycle_active_challenge_code', data.room.code);
      applyAuthoritativeRoom(data.room, data.serverTime);
      setMode('challenge-active');
    } catch (err) {
      setChallengeError(err instanceof Error ? err.message : 'Unable to start challenge');
    } finally {
      setChallengeLoading(false);
    }
  };

  const joinChallengeRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = normalizeChallengeCode(joinCodeInput);
    if (!cleaned) return;
    setJoinCodeInput(cleaned);
    const cleanName = displayNameInput.trim() || userName || 'Friend';
    if (cleanName !== userName) onUpdateUserName?.(cleanName);

    setChallengeError(null);
    setChallengeLoading(true);
    try {
      const res = await fetch(`/api/challenges/${encodeURIComponent(cleaned)}/join`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          participantId,
          name: cleanName,
          avatar: userAvatar,
          skinTone: userSkinTone,
        }),
      });
      const data = (await res.json()) as {
        room?: ChallengeRoom;
        serverTime?: number;
        error?: string;
      };
      if (!res.ok || !data.room) {
        throw new Error(data.error || 'Code not found');
      }
      const me = data.room.participants.find((p) => p.id === participantId);
      setMyChallengeCount(me?.count ?? 0);
      sessionStorage.setItem('thikrcycle_active_challenge_code', data.room.code);
      applyAuthoritativeRoom(data.room, data.serverTime);
      setMode('challenge-active');
      onNotify(`Joined Tasbih Challenge ${data.room.code}!`);
    } catch (err) {
      setChallengeError(err instanceof Error ? err.message : 'Unable to join challenge');
    } finally {
      setChallengeLoading(false);
    }
  };

  const startSyncedTimer = async () => {
    if (!room) return;
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(
        JSON.stringify({
          type: 'session:start',
          code: room.code,
          durationSec: room.durationSec,
          dhikrLabel: room.dhikrLabel,
        })
      );
      return;
    }

    try {
      const res = await fetch(`/api/challenges/${encodeURIComponent(room.code)}/start`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ durationSec: room.durationSec, dhikrLabel: room.dhikrLabel }),
      });
      const data = (await res.json()) as { room?: ChallengeRoom; serverTime?: number };
      if (data.room) {
        setMyChallengeCount(0);
        applyAuthoritativeRoom(data.room, data.serverTime);
      }
    } catch {
      onNotify('Could not start synced timer.');
    }
  };

  const syncMyCount = (nextVal: number) => {
    if (!room) return;
    setRoom((prev) =>
      prev
        ? {
            ...prev,
            participants: prev.participants.map((p) =>
              p.id === participantId ? { ...p, count: nextVal } : p
            ),
          }
        : prev
    );

    if (wsRef.current?.readyState === WebSocket.OPEN) {
      pendingCountRef.current = null;
      wsRef.current.send(
        JSON.stringify({
          type: 'count:update',
          code: room.code,
          participantId,
          count: nextVal,
        })
      );
    } else {
      pendingCountRef.current = nextVal;
      void fetch(`/api/challenges/${encodeURIComponent(room.code)}/count`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ participantId, count: nextVal }),
      }).catch(() => {});
    }
  };

  const handleChallengeTap = () => {
    if (!room || room.status !== 'active') return;
    const next = myChallengeCountRef.current + 1;
    setMyChallengeCount(next);
    onRecordDhikrTotal(1);
    syncMyCount(next);
  };

  const finishChallengeEarly = async () => {
    if (!room) return;
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(
        JSON.stringify({
          type: 'count:update',
          code: room.code,
          participantId,
          count: myChallengeCountRef.current,
        })
      );
      wsRef.current.send(
        JSON.stringify({
          type: 'session:complete',
          code: room.code,
        })
      );
      return;
    }

    try {
      await fetch(`/api/challenges/${encodeURIComponent(room.code)}/count`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          participantId,
          count: myChallengeCountRef.current,
          finished: true,
        }),
      });
      const res = await fetch(`/api/challenges/${encodeURIComponent(room.code)}/complete`, {
        method: 'POST',
      });
      const data = (await res.json()) as { room?: ChallengeRoom; serverTime?: number };
      if (data.room) {
        applyAuthoritativeRoom(data.room, data.serverTime);
      }
    } catch {
      setRoom((prev) => (prev ? { ...prev, status: 'completed' } : prev));
      setChallengeRemaining(0);
    }
  };

  const leaveChallengeRoom = () => {
    sessionStorage.removeItem('thikrcycle_active_challenge_code');
    if (room && wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(
        JSON.stringify({
          type: 'room:leave',
          code: room.code,
          participantId,
        })
      );
    }
    setRoom(null);
    setMode('solo');
  };

  const getShareUrl = (code: string) => {
    const url = new URL(window.location.href);
    url.search = `?challenge=${encodeURIComponent(code)}`;
    return url.toString();
  };

  const copyInviteLink = async () => {
    if (!room) return;
    const shareUrl = getShareUrl(room.code);
    const text = `Join my Tasbih Challenge on ThikrCycle! Open ${shareUrl} or enter code ${room.code} to recite dhikr together (${Math.round(
      room.durationSec / 60
    )} min).`;
    const ok = await copyTextReliable(text);
    setCopiedType('link');
    onNotify(
      ok
        ? 'Invite link copied — send it to as many friends as you like!'
        : `Share code ${room.code} with your friends to join!`
    );
    window.setTimeout(() => setCopiedType(null), 2200);
  };

  const copyCodeOnly = async () => {
    if (!room) return;
    const ok = await copyTextReliable(room.code);
    setCopiedType('code');
    onNotify(ok ? `Room code ${room.code} copied!` : `Room code: ${room.code}`);
    window.setTimeout(() => setCopiedType(null), 2000);
  };

  /* =================== TASBIH CHALLENGE ACTIVE / LOBBY / SCOREBOARD VIEW =================== */
  if (mode === 'challenge-active' && room) {
    const isHost = room.hostId === participantId;
    const onlineCount = room.participants.filter((p) => p.online !== false).length;
    const combinedTotal = room.participants.reduce((sum, p) => sum + p.count, 0);
    const sortedParticipants = [...room.participants].sort((a, b) => {
      if (b.count !== a.count) return b.count - a.count;
      return a.joinedAt - b.joinedAt;
    });

    return (
      <div className="space-y-5 max-w-xl mx-auto">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#3B1E2E] dark:text-[#F4EFF0] tracking-tight">
              Tasbih Challenge
            </h2>
            {room.dhikrLabel && room.dhikrLabel !== 'Any Dhikr' && (
              <p className="text-xs font-semibold text-[#7A5E6C] dark:text-[#B4A0AA] mt-0.5">
                Focus: {room.dhikrLabel}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={leaveChallengeRoom}
            className="min-h-[40px] rounded-full border border-[#E6D6CF] dark:border-[#3A3336] bg-white dark:bg-[#242022] px-4 text-xs font-bold text-[#5C4652] dark:text-[#E5DFE1] hover:bg-[#FAF1EE] dark:hover:bg-[#312B2E] transition-colors cursor-pointer"
          >
            Leave Room
          </button>
        </div>

        {/* Connected + Synced Timer Banner */}
        <div className="rounded-3xl overflow-hidden border border-[#EBD6E6] dark:border-[#352C32] bg-[#FFFDFB] dark:bg-[#1E1B1D] shadow-xs">
          <div className="bg-gradient-to-r from-[#EEE7FA] via-[#F9E5F1] to-[#FDE9EF] dark:from-[#292236] dark:via-[#31222B] dark:to-[#322227] px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-[#4B2C42] dark:text-[#EFE4EB]">
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4 text-[#8E5D82] dark:text-[#D19EC4]" />
              <span>
                {room.participants.length}{' '}
                {room.participants.length === 1 ? 'person' : 'people'} in room
                <span aria-hidden="true"> · </span>
                Code: <span className="tabular-nums font-extrabold">{room.code}</span>
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={copyCodeOnly}
                className="inline-flex items-center gap-1 rounded-full bg-white/85 dark:bg-[#262124] px-2.5 py-1 text-[11px] font-bold text-[#4B2C42] dark:text-[#F4EFF0] hover:bg-white dark:hover:bg-[#332C30] cursor-pointer"
              >
                {copiedType === 'code' ? (
                  <Check className="h-3 w-3 text-[#2B7A54] dark:text-[#6EE7B7]" />
                ) : (
                  <Copy className="h-3 w-3" />
                )}
                <span>{copiedType === 'code' ? 'Copied' : 'Code'}</span>
              </button>
              <button
                type="button"
                onClick={copyInviteLink}
                className="inline-flex items-center gap-1 rounded-full bg-[#1C171A] dark:bg-[#F4EFF0] px-2.5 py-1 text-[11px] font-bold text-white dark:text-[#141213] hover:bg-[#3B1E2E] dark:hover:bg-[#E5DFE1] cursor-pointer"
              >
                {copiedType === 'link' ? (
                  <Check className="h-3 w-3 text-[#9EE2BF] dark:text-[#1F6B48]" />
                ) : (
                  <Link2 className="h-3 w-3" />
                )}
                <span>{copiedType === 'link' ? 'Link Copied' : 'Invite Link'}</span>
              </button>
            </div>
          </div>

          <div className="px-4 py-3.5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#F0E9FB] dark:bg-[#2C2538] text-[#6E56A3] dark:text-[#C5B3EB]">
                <Timer className="h-5 w-5" />
              </div>
              <div>
                <p className="text-base font-extrabold text-[#23151D] dark:text-[#F4EFF0] tabular-nums">
                  {room.status === 'completed'
                    ? '0:00 · Timer Completed!'
                    : room.status === 'active'
                      ? `${formatTimer(challengeRemaining)} · Session Live`
                      : `${Math.round(room.durationSec / 60)}:00 · Waiting in Lobby`}
                </p>
                <p className="text-xs text-[#7D6671] dark:text-[#A49C9F] tabular-nums">
                  {room.status === 'active'
                    ? `Combined group dhikr: ${combinedTotal}`
                    : `${onlineCount} connected · Ready whenever everyone joins`}
                </p>
              </div>
            </div>

            {room.status === 'lobby' && (
              <button
                type="button"
                onClick={startSyncedTimer}
                className="btn-pastel-rose min-h-[42px] rounded-full px-4 text-xs font-bold text-white cursor-pointer whitespace-nowrap"
              >
                Start for Everyone
              </button>
            )}
            {room.status === 'active' && isHost && (
              <button
                type="button"
                onClick={finishChallengeEarly}
                className="min-h-[38px] rounded-full border border-[#E6D6CF] dark:border-[#3A3336] bg-white dark:bg-[#272325] px-3.5 text-xs font-bold text-[#5A424E] dark:text-[#E5DFE1] hover:bg-[#FAF1EE] dark:hover:bg-[#332E30] cursor-pointer whitespace-nowrap"
              >
                End &amp; Tally
              </button>
            )}
          </div>
        </div>

        {/* Invite Multiple Friends Helper (Lobby) */}
        {room.status === 'lobby' && (
          <div className="rounded-3xl bg-[#FFF7F3] dark:bg-[#261E1D] border border-[#F2DDD4] dark:border-[#3D2E2C] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-0.5">
              <p className="text-sm font-bold text-[#23151D] dark:text-[#F4EFF0]">
                Invite friends with code <span className="text-[#C85A7C] dark:text-[#EB90AD]">{room.code}</span>
              </p>
              <p className="text-xs text-[#745E6A] dark:text-[#B5A5AC]">
                Share the invite link so multiple friends can join from their own phones or browser tabs in real time.
              </p>
            </div>
            <button
              type="button"
              onClick={copyInviteLink}
              className="shrink-0 inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-full bg-[#1C171A] dark:bg-[#F4EFF0] px-4 text-xs font-bold text-white dark:text-[#141213] hover:bg-[#3B1E2E] dark:hover:bg-[#E5DFE1] transition-colors cursor-pointer whitespace-nowrap"
            >
              <Link2 className="h-3.5 w-3.5" />
              <span>Copy Invite Link</span>
            </button>
          </div>
        )}

        {/* Individual Recitation Reminder Banner */}
        <div className="rounded-2xl bg-[#FFF8E8] dark:bg-[#262118] border border-[#EFE0BC] dark:border-[#3F3624] px-4 py-3 flex items-center gap-2.5 text-xs sm:text-sm font-medium text-[#4A3B1E] dark:text-[#E8D7B4]">
          <Sparkles className="h-4 w-4 shrink-0 text-[#E0A92A] dark:text-[#F0BE4C]" />
          <span>Note: Recite individually at your own pace during the session.</span>
        </div>

        {/* Live Multi-User Participant List (visible in Lobby & Live Session) */}
        {room.status !== 'completed' && (
          <div className="rounded-3xl bg-[#FFFDFB] dark:bg-[#1E1B1D] border border-[#EFE2DC] dark:border-[#2E292B] p-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#846C78] dark:text-[#A49C9F]">
                Participants ({room.participants.length})
              </h3>
              {room.status === 'active' && (
                <span className="text-xs font-bold text-[#5A424E] dark:text-[#D5CED0] tabular-nums">
                  Total: {combinedTotal}
                </span>
              )}
            </div>

            <div className="divide-y divide-[#F4EAE5] dark:divide-[#2D272A]">
              {sortedParticipants.map((p) => {
                const isMe = p.id === participantId;
                const isParticipantHost = p.id === room.hostId;
                return (
                  <div
                    key={p.id}
                    className="py-2 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="relative">
                        <AvatarIllustration
                          variant={p.avatar}
                          skinTone={p.skinTone}
                          size={34}
                        />
                        <span
                          className={`absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-white dark:border-[#1E1B1D] ${
                            p.online === false ? 'bg-[#C9BAC2] dark:bg-[#625B5E]' : 'bg-[#42B883]'
                          }`}
                          title={p.online === false ? 'Reconnecting' : 'Connected'}
                        />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="text-sm font-bold text-[#23151D] dark:text-[#F4EFF0] truncate">
                            {p.name} {isMe ? '(You)' : ''}
                          </span>
                          {isParticipantHost && (
                            <Crown className="h-3.5 w-3.5 text-[#D99B26] shrink-0" />
                          )}
                        </div>
                        <p className="text-[11px] text-[#846C78] dark:text-[#9D9598]">
                          {room.status === 'lobby'
                            ? p.online === false
                              ? 'Disconnected'
                              : 'Ready in lobby'
                            : p.online === false
                              ? 'Offline'
                              : 'Reciting live'}
                        </p>
                      </div>
                    </div>

                    <span className="text-sm font-extrabold text-[#3B1E2E] dark:text-[#F4EFF0] tabular-nums whitespace-nowrap">
                      {p.count} dhikr
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Interactive Bead Loop */}
        <TasbihBeads
          variant="circle"
          count={myChallengeCount}
          target={100}
          onBeadTap={handleChallengeTap}
          centerContent={
            <div className="space-y-2.5">
              <div className="tabular-nums">
                <div className="text-5xl font-extrabold text-[#471D35] dark:text-[#F4EFF0] leading-none">
                  {myChallengeCount}
                </div>
                <p className="text-xs font-semibold text-[#7A6470] dark:text-[#A8A0A3] mt-1">
                  {room.status === 'lobby' ? 'tap Start above' : 'beads completed'}
                </p>
              </div>

              {room.status !== 'completed' && (
                <div className="flex flex-col items-center gap-1.5">
                  <button
                    type="button"
                    onClick={handleChallengeTap}
                    disabled={room.status === 'lobby'}
                    className="btn-tap-pill min-h-[44px] rounded-full px-5 text-[#4B1D31] dark:text-[#FBE6EE] font-bold text-sm flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                  >
                    <span className="inline-flex h-5 w-5 items-center justify-center rounded-full border border-[#8E4460] dark:border-[#DF94AE] text-[11px] font-bold">
                      +1
                    </span>
                    <span className="tabular-nums">Tap to Count ({myChallengeCount})</span>
                  </button>
                  {room.status === 'active' && (
                    <button
                      type="button"
                      onClick={() => {
                        setMyChallengeCount(0);
                        syncMyCount(0);
                      }}
                      className="text-xs font-semibold text-[#7E6774] dark:text-[#A49C9F] hover:text-[#23151D] dark:hover:text-[#F4EFF0] py-1 cursor-pointer"
                    >
                      Reset
                    </button>
                  )}
                </div>
              )}
            </div>
          }
        />

        {/* Session Scoreboard Card (shown when timer completes) */}
        {room.status === 'completed' && (
          <div className="rounded-3xl bg-gradient-to-br from-[#FFF4F6] via-[#FFF9F2] to-[#FFF6E5] dark:from-[#281E22] dark:via-[#241E1C] dark:to-[#262119] border border-[#F0DDD5] dark:border-[#3A3032] p-5 space-y-4 shadow-sm">
            <div className="space-y-0.5">
              <div className="flex items-center gap-2">
                <Trophy className="h-5 w-5 text-[#D99B26]" />
                <h3 className="text-lg font-extrabold text-[#23151D] dark:text-[#F4EFF0]">Session Scoreboard</h3>
              </div>
              <p className="text-xs text-[#735D69] dark:text-[#B4A4AC]">
                Timer complete! Individual dhikr tallied for all {room.participants.length}{' '}
                {room.participants.length === 1 ? 'participant' : 'participants'}:
              </p>
            </div>

            <div className="divide-y divide-[#F0E2DA] dark:divide-[#382F31]">
              {sortedParticipants.map((p, idx) => {
                const isMe = p.id === participantId;
                return (
                  <div
                    key={p.id}
                    className="py-2.5 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="w-5 text-xs font-extrabold text-[#9A7E8B] dark:text-[#A49C9F] tabular-nums">
                        #{idx + 1}
                      </span>
                      <AvatarIllustration
                        variant={p.avatar}
                        skinTone={p.skinTone}
                        size={34}
                      />
                      <span className="text-sm font-bold text-[#23151D] dark:text-[#F4EFF0] truncate">
                        {p.name} {isMe ? '(You)' : ''}
                      </span>
                    </div>
                    <span className="text-sm font-extrabold text-[#3B1E2E] dark:text-[#F4EFF0] tabular-nums whitespace-nowrap">
                      {p.count} dhikr
                    </span>
                  </div>
                );
              })}
            </div>

            <p className="text-sm font-semibold text-[#3B1E2E] dark:text-[#F4EFF0] pt-1">
              Together: <strong className="font-extrabold tabular-nums">{combinedTotal} dhikr</strong> recited!
            </p>

            <div className="flex items-center gap-3 pt-1">
              <button
                type="button"
                onClick={startSyncedTimer}
                className="flex-1 min-h-[46px] rounded-2xl bg-[#FDE4EC] dark:bg-[#4A2636] border border-[#F2C3D2] dark:border-[#6F3B52] text-sm font-bold text-[#4B1D31] dark:text-[#FBE6EE] hover:bg-[#FAD6E1] dark:hover:bg-[#5A2F42] transition-colors cursor-pointer"
              >
                Start Another Round
              </button>
              <button
                type="button"
                onClick={leaveChallengeRoom}
                className="min-h-[46px] rounded-2xl border border-[#E6D6CF] dark:border-[#3A3336] bg-white dark:bg-[#272325] px-5 text-sm font-bold text-[#4B3943] dark:text-[#F4EFF0] hover:bg-[#FAF1EE] dark:hover:bg-[#332E30] transition-colors cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        )}
      </div>
    );
  }

  /* =================== TASBIH CHALLENGE SETUP SHEET =================== */
  if (mode === 'challenge-setup') {
    return (
      <div className="space-y-5 max-w-xl mx-auto">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-2xl font-extrabold text-[#3B1E2E] dark:text-[#F4EFF0]">Tasbih Challenge</h2>
            <p className="text-xs text-[#7D6671] dark:text-[#A49C9F]">
              Recite individually with friends in real time on a synced timer
            </p>
          </div>
          <button
            type="button"
            onClick={() => setMode('solo')}
            className="flex h-10 w-10 items-center justify-center rounded-full bg-[#F5EAE5] dark:bg-[#272325] text-[#5C4450] dark:text-[#F4EFF0] hover:bg-[#EEDCD5] dark:hover:bg-[#332E30] cursor-pointer"
            aria-label="Close Tasbih Challenge setup"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Display Name for Challenge */}
        <div className="rounded-3xl bg-[#FFFDFB] dark:bg-[#1E1B1D] border border-[#EFE2DC] dark:border-[#2E292B] p-4 flex items-center gap-3">
          <AvatarIllustration variant={userAvatar} skinTone={userSkinTone} size={42} />
          <div className="flex-1 min-w-0">
            <label htmlFor="challenge-display-name" className="block text-[11px] font-bold text-[#846C78] dark:text-[#A49C9F]">
              Your name in the room
            </label>
            <input
              id="challenge-display-name"
              type="text"
              value={displayNameInput}
              onChange={(e) => setDisplayNameInput(e.target.value)}
              placeholder="Enter your name"
              className="w-full text-sm font-extrabold text-[#23151D] dark:text-[#F4EFF0] bg-transparent focus:outline-none"
            />
          </div>
        </div>

        {/* Join Existing Challenge (put first if code was prefilled from an invite link!) */}
        <form
          onSubmit={joinChallengeRoom}
          className="rounded-3xl bg-[#F8F3FD] dark:bg-[#221D2B] border border-[#E5D9F4] dark:border-[#362E45] p-5 space-y-3.5"
        >
          <div className="space-y-1">
            <h3 className="text-base font-extrabold text-[#23151D] dark:text-[#F4EFF0]">Join a Live Challenge</h3>
            <p className="text-xs text-[#6B5A7E] dark:text-[#B8ABC9]">
              Enter a friend&apos;s room code (e.g. TS-340) to connect live with everyone in the room
            </p>
          </div>

          <div className="flex gap-2.5">
            <input
              type="text"
              value={joinCodeInput}
              onChange={(e) => setJoinCodeInput(e.target.value.toUpperCase())}
              placeholder="TS-340"
              className="flex-1 min-h-[46px] rounded-2xl border border-[#D8C8ED] dark:border-[#433956] bg-white dark:bg-[#18151F] px-4 text-sm font-bold uppercase tracking-wider text-[#23151D] dark:text-[#F4EFF0] placeholder:text-[#AE9EBF] dark:placeholder:text-[#786D88] focus:border-[#9E82D6] focus:outline-none"
            />
            <button
              type="submit"
              disabled={challengeLoading || !joinCodeInput.trim()}
              className="min-h-[46px] rounded-2xl bg-[#1C171A] dark:bg-[#F4EFF0] px-5 text-sm font-bold text-white dark:text-[#141213] hover:bg-[#3B1E2E] dark:hover:bg-[#E5DFE1] disabled:opacity-50 cursor-pointer"
            >
              Join
            </button>
          </div>

          {challengeError && (
            <p className="text-xs font-semibold text-[#C43E5F] dark:text-[#F48BA5]">{challengeError}</p>
          )}
        </form>

        {/* Create New Multi-User Challenge */}
        <div className="rounded-3xl bg-[#FFFDFB] dark:bg-[#1E1B1D] border border-[#EFE2DC] dark:border-[#2E292B] p-5 space-y-4">
          <div className="space-y-1">
            <h3 className="text-base font-extrabold text-[#23151D] dark:text-[#F4EFF0]">Host a New Challenge</h3>
            <p className="text-xs text-[#745E6A] dark:text-[#A49C9F]">
              Pick a timer duration &amp; optional dhikr, then share your code or link with friends.
            </p>
          </div>

          <div className="space-y-1.5">
            <p className="text-xs font-bold text-[#5A424E] dark:text-[#D5CED0]">Duration</p>
            <div className="flex flex-wrap gap-2">
              {TIMER_OPTIONS.map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setChallengeDurationMin(m)}
                  className={`min-h-[40px] rounded-2xl px-4 text-xs font-bold transition-colors cursor-pointer ${
                    challengeDurationMin === m
                      ? 'bg-[#191618] text-white dark:bg-[#F4EFF0] dark:text-[#141213]'
                      : 'bg-[#F6ECE7] dark:bg-[#2A2527] text-[#54404B] dark:text-[#D5CED0] hover:bg-[#EFE0DA] dark:hover:bg-[#353032]'
                  }`}
                >
                  {m} min
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <p className="text-xs font-bold text-[#5A424E] dark:text-[#D5CED0]">Dhikr focus (optional)</p>
            <div className="flex flex-wrap gap-1.5">
              {DHIKR_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setDhikrLabel(preset)}
                  className={`min-h-[34px] rounded-xl px-3 text-xs font-semibold transition-colors cursor-pointer ${
                    dhikrLabel === preset
                      ? 'bg-[#FDE4EC] dark:bg-[#3B2630] text-[#5B2238] dark:text-[#F9D0DE] border border-[#F0AEC1] dark:border-[#6F4355]'
                      : 'bg-[#FAF4F0] dark:bg-[#272325] text-[#66515D] dark:text-[#C5BDBF] border border-[#EFE3DD] dark:border-[#363033] hover:bg-[#F3E8E2] dark:hover:bg-[#322C2F]'
                  }`}
                >
                  {preset}
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            disabled={challengeLoading}
            onClick={createChallengeRoom}
            className="btn-pastel-rose w-full min-h-[50px] rounded-full text-white font-bold text-sm cursor-pointer disabled:opacity-60"
          >
            {challengeLoading ? 'Creating Room...' : 'Create Room & Get Invite Link'}
          </button>
        </div>
      </div>
    );
  }

  /* =================== SOLO DIGITAL TASBIH VIEW =================== */
  return (
    <div className="space-y-5 max-w-xl mx-auto">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-2xl sm:text-3xl font-extrabold text-[#3B1E2E] dark:text-[#F4EFF0] tracking-tight">
          Digital Tasbih
        </h2>

        {/* Target Bead Selector */}
        <div className="inline-flex items-center gap-1 rounded-full bg-[#F5EAE5] dark:bg-[#242022] p-1">
          {[33, 100, null].map((val) => {
            const active = target === val;
            return (
              <button
                key={String(val)}
                type="button"
                onClick={() => setTarget(val)}
                className={`min-h-[34px] rounded-full px-3 text-xs font-bold transition-colors cursor-pointer ${
                  active
                    ? 'bg-white dark:bg-[#F4EFF0] text-[#23151D] dark:text-[#141213] shadow-xs'
                    : 'text-[#735D69] dark:text-[#A49C9F] hover:text-[#23151D] dark:hover:text-[#F4EFF0]'
                }`}
              >
                {val ? `${val}` : 'Free'}
              </button>
            );
          })}
        </div>
      </div>

      {/* Optional Active Focus Timer Pill Bar */}
      {timerRemaining !== null && (
        <div className="rounded-2xl bg-[#F0E9FC] dark:bg-[#241E30] border border-[#DDD0F4] dark:border-[#3A314C] px-4 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Timer className="h-4 w-4 text-[#6C53A3] dark:text-[#C5B3EB]" />
            <span className="text-sm font-extrabold text-[#3A275E] dark:text-[#F4EFF0] tabular-nums">
              {formatTimer(timerRemaining)}
            </span>
            <span className="text-xs text-[#6B5A87] dark:text-[#B8ABC9]">focus session</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setTimerRunning((r) => !r)}
              className="flex h-9 w-9 items-center justify-center rounded-full bg-white dark:bg-[#312940] text-[#4A3378] dark:text-[#EFE9FC] shadow-xs cursor-pointer"
              aria-label={timerRunning ? 'Pause timer' : 'Resume timer'}
            >
              {timerRunning ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={() => {
                setTimerRunning(false);
                setTimerRemaining(null);
              }}
              className="flex h-9 w-9 items-center justify-center rounded-full bg-white dark:bg-[#312940] text-[#7C6573] dark:text-[#D5CED0] shadow-xs cursor-pointer"
              aria-label="Clear timer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* Main Circular Pastel Bead Loop */}
      <TasbihBeads
        variant="circle"
        count={soloCount}
        target={target}
        onBeadTap={handleSoloTap}
        centerContent={
          <div className="tabular-nums">
            <div className="text-6xl font-extrabold text-[#491F36] dark:text-[#F4EFF0] leading-none">{soloCount}</div>
            {target !== null && (
              <div className="text-xl font-semibold text-[#8E7D86] dark:text-[#A49C9F] mt-1">/ {target}</div>
            )}
            <p className="text-xs font-medium text-[#7B6672] dark:text-[#9D9598] mt-1">beads completed</p>
          </div>
        }
      />

      {/* Tap to Count + Reset Row */}
      <div className="flex items-center justify-center gap-3.5">
        <button
          type="button"
          onClick={handleSoloTap}
          className="btn-tap-pill flex-1 max-w-[260px] min-h-[54px] rounded-full px-6 text-[#4B1D31] dark:text-[#FBE6EE] font-extrabold text-base flex items-center justify-center gap-2.5 cursor-pointer"
        >
          <span className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-[#8E4460] dark:border-[#DF94AE] text-xs font-bold">
            +1
          </span>
          <span className="tabular-nums">Tap to Count ({soloCount})</span>
        </button>

        <button
          type="button"
          onClick={() => onChangeSoloCount(0)}
          className="min-h-[48px] px-4 rounded-full text-sm font-bold text-[#6E5965] dark:text-[#B8B0B3] hover:bg-[#F4EAE5] dark:hover:bg-[#272325] transition-colors flex items-center gap-1.5 cursor-pointer"
        >
          <RotateCcw className="h-4 w-4" />
          <span>Reset</span>
        </button>
      </div>

      {/* Bottom Two Action Cards: Set Timer | Tasbih Challenge */}
      <div className="grid grid-cols-2 gap-3.5 pt-1">
        <button
          type="button"
          onClick={() => setShowTimerPicker((v) => !v)}
          className="text-left rounded-3xl bg-[#EFEAFA] dark:bg-[#231E2E] border border-[#DDD2F4] dark:border-[#372F47] p-4 hover:shadow-sm transition-all flex items-center gap-3 cursor-pointer"
        >
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-white/80 dark:bg-[#312A40] text-[#6F57A6] dark:text-[#C5B3EB]">
            <Timer className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-extrabold text-[#23151D] dark:text-[#F4EFF0] truncate">Set Timer</p>
            <p className="text-xs text-[#6B5A87] dark:text-[#B8ABC9] truncate">
              {timerRemaining !== null ? `${formatTimer(timerRemaining)} left` : `${focusMinutes} min`}
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setMode('challenge-setup')}
          className="text-left rounded-3xl bg-[#FDECE7] dark:bg-[#2B201F] border border-[#F3D2C8] dark:border-[#42302E] p-4 hover:shadow-sm transition-all flex items-center gap-3 cursor-pointer"
        >
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-white/80 dark:bg-[#3B2B29] text-[#C1655A] dark:text-[#ECA298]">
            <Users className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-extrabold text-[#23151D] dark:text-[#F4EFF0] truncate">Tasbih Challenge</p>
            <p className="text-xs text-[#875852] dark:text-[#CCA6A0] truncate">Invite friends live</p>
          </div>
        </button>
      </div>

      {/* Inline Focus Timer Picker */}
      {showTimerPicker && (
        <div className="rounded-3xl bg-[#FFFDFB] dark:bg-[#1E1B1D] border border-[#E8D9F4] dark:border-[#362E45] p-4 space-y-3 shadow-xs">
          <div className="flex items-center justify-between">
            <p className="text-sm font-bold text-[#23151D] dark:text-[#F4EFF0]">Choose a focus timer</p>
            <button
              type="button"
              onClick={() => setShowTimerPicker(false)}
              className="text-xs font-semibold text-[#846D7A] dark:text-[#A49C9F] hover:text-[#23151D] dark:hover:text-[#F4EFF0] cursor-pointer"
            >
              Close
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            {TIMER_OPTIONS.map((mins) => (
              <button
                key={mins}
                type="button"
                onClick={() => handleStartFocusTimer(mins)}
                className="min-h-[42px] rounded-2xl bg-[#F0E9FC] dark:bg-[#2C2538] px-4 text-xs font-bold text-[#4A3378] dark:text-[#DFD4F6] hover:bg-[#E2D6FA] dark:hover:bg-[#3A314A] transition-colors cursor-pointer"
              >
                {mins} min
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
