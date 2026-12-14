import { AthkarModule, PrayerSlot, ScheduledItem } from '../types/app';
import { PRAYER_TIMES } from '../data/adhkarData';

export interface PushReminderSlot {
  id: string;
  time: string; // HH:MM (24h local time)
  title: string;
  body: string;
}

export interface DeviceNotificationContext {
  supported: boolean;
  pushSupported: boolean;
  permission: NotificationPermission | 'unsupported';
  isIOS: boolean;
  isStandalone: boolean;
  needsHomeScreenInstall: boolean;
}

export function getDeviceNotificationContext(): DeviceNotificationContext {
  if (typeof window === 'undefined') {
    return {
      supported: false,
      pushSupported: false,
      permission: 'unsupported',
      isIOS: false,
      isStandalone: false,
      needsHomeScreenInstall: false,
    };
  }

  const ua = window.navigator.userAgent.toLowerCase();
  const isIOS =
    /iphone|ipad|ipod/.test(ua) || (ua.includes('mac') && 'ontouchend' in document);
  const isStandalone =
    window.matchMedia('(display-mode: standalone)').matches ||
    (window.navigator as unknown as { standalone?: boolean }).standalone === true;

  const supported = 'Notification' in window;
  const pushSupported =
    supported && 'serviceWorker' in navigator && 'PushManager' in window;

  // On iOS Safari, Web Push & Notifications only become available after adding to Home Screen
  const needsHomeScreenInstall = isIOS && !isStandalone;

  return {
    supported,
    pushSupported,
    permission: supported ? Notification.permission : 'unsupported',
    isIOS,
    isStandalone,
    needsHomeScreenInstall,
  };
}

function urlBase64ToUint8Array(base64String: string): Uint8Array<ArrayBuffer> {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  const buffer = new ArrayBuffer(rawData.length);
  const outputArray = new Uint8Array(buffer);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

function uint8ArraysEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) return false;
  }
  return true;
}

export function getLocalTimezone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  } catch {
    return 'UTC';
  }
}

export function buildReminderSlots(params: {
  scheduleMode: 'salah' | '24h';
  schedule: ScheduledItem[];
  modules: AthkarModule[];
  prayerTimes24: Record<PrayerSlot, string>;
  isOnPeriod: boolean;
}): PushReminderSlot[] {
  const { scheduleMode, schedule, modules, prayerTimes24, isOnPeriod } = params;
  const modById = new Map(modules.map((m) => [m.id, m]));

  if (scheduleMode === '24h') {
    const byHour = new Map<number, string[]>();
    for (const item of schedule) {
      const mod = modById.get(item.moduleId);
      if (!mod) continue;
      const list = byHour.get(item.hourSlot) ?? [];
      if (!list.includes(mod.title)) list.push(mod.title);
      byHour.set(item.hourSlot, list);
    }

    return Array.from(byHour.entries())
      .sort(([a], [b]) => a - b)
      .map(([hour, titles]) => {
        const hh = String(Math.max(0, Math.min(23, hour))).padStart(2, '0');
        const preview =
          titles.length <= 2
            ? titles.join(' & ')
            : `${titles.slice(0, 2).join(', ')} +${titles.length - 2} more`;
        return {
          id: `hour-${hh}`,
          time: `${hh}:00`,
          title: 'ThikrCycle Check-in',
          body: `Time for ${preview}.`,
        };
      });
  }

  // Salah-time schedule mode
  return PRAYER_TIMES.map((prayer) => {
    const rawTime = prayerTimes24[prayer.id] || `${String(prayer.defaultHour).padStart(2, '0')}:00`;
    const match = rawTime.match(/^(\d{1,2}):(\d{2})/);
    const hhmm = match
      ? `${String(Number(match[1])).padStart(2, '0')}:${match[2]}`
      : `${String(prayer.defaultHour).padStart(2, '0')}:00`;

    const slotTitles = schedule
      .filter((s) => s.prayerSlot === prayer.id)
      .map((s) => modById.get(s.moduleId)?.title)
      .filter((t): t is string => Boolean(t));

    const uniqueTitles = Array.from(new Set(slotTitles));

    let body: string;
    if (uniqueTitles.length > 0) {
      const preview =
        uniqueTitles.length <= 2
          ? uniqueTitles.join(' & ')
          : `${uniqueTitles.slice(0, 2).join(', ')} +${uniqueTitles.length - 2} more`;
      body = isOnPeriod
        ? `Stay connected around ${prayer.label}: ${preview}.`
        : `Scheduled for ${prayer.label}: ${preview}.`;
    } else {
      body = isOnPeriod
        ? `Pause for a quiet dhikr or personal dua around ${prayer.label}.`
        : `Take a peaceful moment for dhikr and dua around ${prayer.label}.`;
    }

    return {
      id: `salah-${prayer.id}`,
      time: hhmm,
      title: `Around ${prayer.label} · ThikrCycle`,
      body,
    };
  });
}

async function getReadyServiceWorker(timeoutMs = 5000): Promise<ServiceWorkerRegistration | null> {
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return null;
  try {
    const existing = await navigator.serviceWorker.getRegistration();
    if (existing?.active) return existing;

    const readyPromise = navigator.serviceWorker.ready;
    const timeoutPromise = new Promise<null>((resolve) =>
      window.setTimeout(() => resolve(null), timeoutMs)
    );
    return await Promise.race([readyPromise, timeoutPromise]);
  } catch {
    return null;
  }
}

export async function getActivePushSubscription(): Promise<PushSubscription | null> {
  const reg = await getReadyServiceWorker();
  if (!reg || !('pushManager' in reg)) return null;
  try {
    return await reg.pushManager.getSubscription();
  } catch {
    return null;
  }
}

export async function enablePhoneNotifications(
  slots: PushReminderSlot[],
  enabled: boolean
): Promise<{
  status: 'push-active' | 'local-only' | 'denied' | 'needs-install' | 'unsupported';
  message: string;
}> {
  const ctx = getDeviceNotificationContext();
  if (ctx.needsHomeScreenInstall) {
    return {
      status: 'needs-install',
      message: 'Add ThikrCycle to your Home Screen first to enable iPhone notifications.',
    };
  }
  if (!ctx.supported) {
    return {
      status: 'unsupported',
      message: 'This browser does not support notifications.',
    };
  }

  let permission: NotificationPermission = Notification.permission;
  if (permission === 'default') {
    permission = await Notification.requestPermission();
  }
  if (permission !== 'granted') {
    return {
      status: 'denied',
      message: 'Notifications are blocked. Enable them in your phone or browser settings.',
    };
  }

  const reg = await getReadyServiceWorker();
  if (!reg || !('pushManager' in reg)) {
    return {
      status: 'local-only',
      message: 'On-device notifications enabled while ThikrCycle is open.',
    };
  }

  try {
    const keyResp = await fetch('/api/push/vapid-public-key');
    if (!keyResp.ok) throw new Error('Could not fetch push key');
    const { publicKey } = (await keyResp.json()) as { publicKey?: string };
    if (!publicKey) throw new Error('Missing push key');

    const applicationServerKey = urlBase64ToUint8Array(publicKey);
    let subscription = await reg.pushManager.getSubscription();

    // If the existing subscription was signed with a different server key, re-subscribe cleanly
    if (subscription) {
      const existingKey = subscription.options?.applicationServerKey
        ? new Uint8Array(subscription.options.applicationServerKey)
        : null;
      if (!existingKey || !uint8ArraysEqual(existingKey, applicationServerKey)) {
        await subscription.unsubscribe();
        subscription = null;
      }
    }

    if (!subscription) {
      subscription = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey,
      });
    }

    const subResp = await fetch('/api/push/subscribe', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        subscription: subscription.toJSON(),
        timezone: getLocalTimezone(),
        enabled,
        slots,
      }),
    });

    if (!subResp.ok) {
      return {
        status: 'local-only',
        message: 'Notifications allowed on this device (background push sync paused).',
      };
    }

    return {
      status: 'push-active',
      message: 'Phone notifications enabled! Reminders will arrive right on your device.',
    };
  } catch {
    return {
      status: 'local-only',
      message: 'Device notifications allowed! Keep ThikrCycle installed for reliable reminders.',
    };
  }
}

export async function syncPhoneNotificationSchedule(
  slots: PushReminderSlot[],
  enabled: boolean
): Promise<boolean> {
  if (typeof window === 'undefined' || !('Notification' in window)) return false;
  if (Notification.permission !== 'granted') return false;

  const sub = await getActivePushSubscription();
  if (!sub) return false;

  try {
    const resp = await fetch('/api/push/subscribe', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        subscription: sub.toJSON(),
        timezone: getLocalTimezone(),
        enabled,
        slots,
      }),
    });
    return resp.ok;
  } catch {
    return false;
  }
}

export async function disablePhoneNotifications(): Promise<void> {
  const sub = await getActivePushSubscription();
  if (!sub) return;
  const json = sub.toJSON();
  try {
    await fetch('/api/push/unsubscribe', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        endpoint: json.endpoint,
        auth: json.keys?.auth,
      }),
    });
  } catch {
    // Still unsubscribe locally
  }
  try {
    await sub.unsubscribe();
  } catch {
    // Ignore unsubscribe errors
  }
}

export async function sendRealTestNotification(
  title: string,
  body: string
): Promise<{ delivered: 'push' | 'local' | 'none'; message: string }> {
  const ctx = getDeviceNotificationContext();
  if (ctx.needsHomeScreenInstall) {
    return {
      delivered: 'none',
      message: 'Add ThikrCycle to your Home Screen first to receive iPhone notifications.',
    };
  }
  if (!ctx.supported || Notification.permission !== 'granted') {
    return {
      delivered: 'none',
      message: 'Enable phone notifications first to send a real device alert.',
    };
  }

  const sub = await getActivePushSubscription();
  if (sub) {
    try {
      const resp = await fetch('/api/push/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          subscription: sub.toJSON(),
          title,
          body,
        }),
      });
      if (resp.ok) {
        return {
          delivered: 'push',
          message: 'Test push notification sent to your phone!',
        };
      }
    } catch {
      // Fall back to direct Service Worker notification below
    }
  }

  // Fallback to direct Service Worker / local OS notification
  const reg = await getReadyServiceWorker();
  if (reg) {
    try {
      await reg.showNotification(title, {
        body,
        icon: '/pwa-192x192.png',
        badge: '/pwa-192x192.png',
        tag: 'thikrcycle-test',
        data: { url: '/' },
      });
      return {
        delivered: 'local',
        message: 'Test notification delivered to your device!',
      };
    } catch {
      // Try window Notification constructor next
    }
  }

  try {
    new Notification(title, { body, icon: '/pwa-192x192.png' });
    return {
      delivered: 'local',
      message: 'Test notification delivered to your device!',
    };
  } catch {
    return {
      delivered: 'none',
      message: 'Could not display a system notification on this browser.',
    };
  }
}
