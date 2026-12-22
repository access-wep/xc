/* نظامي service worker.
 *
 * Rules, deliberately narrow:
 *   - static files only are cached (icons, fonts, the offline page, built assets);
 *   - never a page that needs a signed-in account, never an API response;
 *   - a navigation that fails while offline falls back to /offline.html.
 * Bump CACHE_VERSION to retire old caches.
 */
const CACHE_VERSION = 'nezami-v1';
const OFFLINE_URL = '/offline.html';
const PRECACHE = [
  OFFLINE_URL,
  '/icons/icon-192.png',
  '/icons/icon-512.png',
  '/icons/maskable-512.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_VERSION).then((cache) => cache.addAll(PRECACHE)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

function isCacheableAsset(url) {
  if (url.origin !== self.location.origin) return false;
  if (url.pathname.startsWith('/api/')) return false;
  if (url.pathname.startsWith('/_next/static/')) return true;
  if (url.pathname.startsWith('/icons/')) return true;
  if (url.pathname.startsWith('/fonts/')) return true;
  if (url.pathname.startsWith('/audio/')) return false;
  return /\.(?:png|jpg|jpeg|svg|webp|ico|woff2?|css|js)$/.test(url.pathname);
}

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);

  // Pages: always the network. Only a failed navigation gets the offline page,
  // so a signed-in page is never served from a cache.
  if (request.mode === 'navigate') {
    event.respondWith(fetch(request).catch(() => caches.match(OFFLINE_URL)));
    return;
  }

  if (!isCacheableAsset(url)) return;

  event.respondWith(
    caches.match(request).then((cached) => {
      if (cached) return cached;
      return fetch(request).then((response) => {
        if (response.ok) {
          const copy = response.clone();
          caches.open(CACHE_VERSION).then((cache) => cache.put(request, copy));
        }
        return response;
      });
    })
  );
});

/* ---------------------------------------------------------------------------
 * Reminders.
 *
 * The site sends a push for every reminder that fires. This handler shows it
 * even when no tab is open, and the click brings the user back to the section
 * that owns it. The payload is written by the send-reminders function:
 * { title, body, url, tag, inboxId, section }
 * ------------------------------------------------------------------------- */
self.addEventListener('push', (event) => {
  let payload = {}
  try {
    payload = event.data ? event.data.json() : {}
  } catch {
    payload = { title: 'نظامي', body: event.data ? event.data.text() : '' }
  }

  const title = payload.title || 'نظامي'
  const options = {
    body: payload.body || '',
    icon: '/icons/icon-192.png',
    badge: '/icons/icon-192.png',
    tag: payload.tag || 'nezami-reminder',
    renotify: true,
    requireInteraction: false,
    dir: 'rtl',
    lang: 'ar',
    // «الصوت» off in the profile card arrives as a silent notification.
    silent: payload.silent === true,
    vibrate: payload.silent === true ? [] : [80, 40, 80],
    data: {
      url: payload.url || '/dashboard/profile/notifications',
      inboxId: payload.inboxId || null,
      section: payload.section || null,
    },
  }

  event.waitUntil(self.registration.showNotification(title, options))
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const target = (event.notification.data && event.notification.data.url) || '/dashboard'

  event.waitUntil(
    (async () => {
      const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true })
      for (const client of windows) {
        if ('focus' in client) {
          try {
            await client.focus()
            if ('navigate' in client) await client.navigate(target)
            client.postMessage({ type: 'nezami-reminder-opened', url: target })
          } catch {
            /* a closed window is fine; fall through to openWindow */
          }
          return
        }
      }
      await self.clients.openWindow(target)
    })()
  )
})
