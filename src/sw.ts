/// <reference types="vite/client" />

interface SWManifestEntry {
  url: string;
  revision?: string | null;
}

interface SWExtendableEvent extends Event {
  waitUntil(promise: Promise<unknown>): void;
}

interface SWPushEvent extends SWExtendableEvent {
  data: {
    json(): unknown;
    text(): string;
  } | null;
}

interface SWNotificationClickEvent extends SWExtendableEvent {
  notification: Notification & {
    data?: { url?: string };
    close(): void;
  };
}

interface SWFetchEvent extends SWExtendableEvent {
  request: Request;
  respondWith(response: Promise<Response> | Response): void;
}

interface SWWindowClient {
  url: string;
  focused?: boolean;
  focus(): Promise<SWWindowClient>;
  navigate?(url: string): Promise<SWWindowClient | null>;
}

interface SWGlobalScope {
  __WB_MANIFEST?: Array<SWManifestEntry | string>;
  registration: ServiceWorkerRegistration;
  clients: {
    claim(): Promise<void>;
    matchAll(options?: { type?: string; includeUncontrolled?: boolean }): Promise<SWWindowClient[]>;
    openWindow(url: string): Promise<SWWindowClient | null>;
  };
  skipWaiting(): Promise<void>;
  addEventListener(type: 'install', listener: (event: SWExtendableEvent) => void): void;
  addEventListener(type: 'activate', listener: (event: SWExtendableEvent) => void): void;
  addEventListener(type: 'fetch', listener: (event: SWFetchEvent) => void): void;
  addEventListener(type: 'push', listener: (event: SWPushEvent) => void): void;
  addEventListener(type: 'notificationclick', listener: (event: SWNotificationClickEvent) => void): void;
  addEventListener(type: 'message', listener: (event: MessageEvent) => void): void;
}

const sw = self as unknown as SWGlobalScope;
const CACHE_NAME = 'thikrcycle-v1';

// Referenced directly on `self` so vite-plugin-pwa injects the precache manifest cleanly
const PRECACHE_ENTRIES: Array<SWManifestEntry | string> =
  (self as unknown as SWGlobalScope).__WB_MANIFEST ?? [];

sw.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      try {
        const cache = await caches.open(CACHE_NAME);
        const urls = PRECACHE_ENTRIES.map((entry) =>
          typeof entry === 'string' ? entry : entry.url
        ).filter(Boolean);
        if (urls.length > 0) {
          await cache.addAll(urls);
        }
      } catch {
        // Non-fatal in dev mode when precache manifest is empty
      }
      await sw.skipWaiting();
    })()
  );
});

sw.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)));
      await sw.clients.claim();
    })()
  );
});

sw.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    void sw.skipWaiting();
  }
});

sw.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith('/api/') || url.pathname.startsWith('/ws/')) return;

  // Network-first for HTML navigations, cache-first fallback for offline support
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request).catch(async () => {
        const cached = await caches.match('/index.html');
        return cached ?? new Response('Offline', { status: 503 });
      })
    );
    return;
  }

  event.respondWith(
    caches.match(request).then((cached) => {
      if (cached) return cached;
      return fetch(request);
    })
  );
});

interface PushPayload {
  title?: string;
  body?: string;
  tag?: string;
  url?: string;
}

sw.addEventListener('push', (event) => {
  let payload: PushPayload = {
    title: 'ThikrCycle Reminder',
    body: 'Take a quiet moment for your scheduled adhkar and dua.',
    tag: 'thikrcycle-reminder',
    url: '/',
  };

  if (event.data) {
    try {
      const parsed = event.data.json() as PushPayload;
      if (parsed && typeof parsed === 'object') {
        payload = {
          title: typeof parsed.title === 'string' && parsed.title.trim() ? parsed.title : payload.title,
          body: typeof parsed.body === 'string' && parsed.body.trim() ? parsed.body : payload.body,
          tag: typeof parsed.tag === 'string' && parsed.tag.trim() ? parsed.tag : payload.tag,
          url: typeof parsed.url === 'string' && parsed.url.startsWith('/') ? parsed.url : '/',
        };
      }
    } catch {
      const text = event.data.text();
      if (text) payload.body = text;
    }
  }

  const options: NotificationOptions & { vibrate?: number[]; renotify?: boolean } = {
    body: payload.body,
    icon: '/pwa-192x192.png',
    badge: '/pwa-192x192.png',
    tag: payload.tag,
    renotify: true,
    vibrate: [120, 60, 120],
    data: { url: payload.url || '/' },
  };

  event.waitUntil(sw.registration.showNotification(payload.title || 'ThikrCycle', options));
});

sw.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const targetUrl =
    event.notification.data?.url && event.notification.data.url.startsWith('/')
      ? event.notification.data.url
      : '/';

  event.waitUntil(
    (async () => {
      const windowClients = await sw.clients.matchAll({
        type: 'window',
        includeUncontrolled: true,
      });

      for (const client of windowClients) {
        if (client.url.startsWith(self.location.origin)) {
          return client.focus();
        }
      }
      return sw.clients.openWindow(targetUrl);
    })()
  );
});
