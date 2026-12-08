/* Student PWA service worker — V14
 * - Pre-caches the app shell one file at a time, so one missing file no
 *   longer makes the whole install fail.
 * - Caches ONLY files from this website. Supabase / API responses (which
 *   contain student data) and CDN files are never stored on the device.
 * - HTML and unversioned files: network first (cached copy only when offline).
 * - Images and version-stamped scripts (?v=...): served from the cache instantly,
 *   refreshed in the background.
 */
const CACHE = 'skh-pwa-v16-student';
const APP_SHELL = [
  '/main.html',
  '/common-ui.js?v=13',
  '/pwa-install.js?v=14',
  '/',
  '/index.html',
  '/icon-maskable-512.png',
  '/swarup-sir-logo.png',
  '/student-course-selection.html',
  '/student-login.html',
  '/school-login.html',
  '/school-dashboard.html',
  '/student-app.webmanifest',
  '/skh-icon-192.png',
  '/skh-icon-512.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await Promise.allSettled(APP_SHELL.map(async (url) => {
      const res = await fetch(url, { cache: 'no-cache' });
      if (res.ok) await cache.put(url, res);
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;      // Supabase, CDNs: browser handles normally
  if (url.pathname.startsWith('/rest/') || url.pathname.startsWith('/auth/') ||
      url.pathname.startsWith('/functions/') || url.pathname.startsWith('/storage/')) return;

  /* Images and version-stamped scripts (?v=…) never change under the same URL, so serve them from the
     cache instantly and refresh the cached copy in the background. HTML and unversioned files stay
     network-first so updates always show up. */
  const isStatic = /\.(png|jpg|jpeg|svg|ico|webp|woff2?)$/i.test(url.pathname) ||
                   (/\.js$/i.test(url.pathname) && url.searchParams.has('v'));
  if (isStatic) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE);
      const hit = await cache.match(req);
      const refresh = fetch(req).then((res) => {
        if (res.ok && res.type === 'basic') cache.put(req, res.clone()).catch(() => {});
        return res;
      });
      if (hit) { refresh.catch(() => {}); return hit; }
      return refresh;
    })());
    return;
  }

  event.respondWith((async () => {
    try {
      const res = await fetch(req);
      if (res.ok && res.type === 'basic') {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {});
      }
      return res;
    } catch (err) {
      const cached = await caches.match(req, { ignoreSearch: req.mode === 'navigate' });
      if (cached) return cached;
      if (req.mode === 'navigate') {
        return (await caches.match('/main.html')) || (await caches.match('/index.html')) ||
          new Response('You are offline. Please reconnect and try again.', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
      }
      throw err;
    }
  })());
});
