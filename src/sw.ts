/// <reference lib="webworker" />
/**
 * Keeps the page on the device: it must open in airplane mode, like the app. The build writes the
 * version and the list of files above this code (integrations/service-worker.ts).
 */
declare const self: ServiceWorkerGlobalScope;
declare const VERSION: string;
/** The page itself, in both languages, with its code, its fonts and its landscape. */
declare const FILES: readonly string[];

const CACHE = `planar-${VERSION}`;
/** The network of an aircraft can hang for minutes. After this long, the saved page is better. */
const PATIENCE = 4000;

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    // What has not changed since the last version comes from the browser's own cache.
    await cache.addAll(FILES);
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const past = (await caches.keys()).filter((name) => name.startsWith('planar-') && name !== CACHE);
    for (const name of past) {
      await inherit(name);
      await caches.delete(name);
    }
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const { origin, pathname } = new URL(request.url);
  if (request.method !== 'GET' || origin !== self.location.origin) return;
  if (request.mode === 'navigate') event.respondWith(page(request));
  else if (pathname.startsWith('/_astro/')) event.respondWith(file(request));
});

/** Takes from the previous version the pictures that the visitor has seen and that the new pages still show. */
async function inherit(name: string): Promise<void> {
  const [past, cache] = await Promise.all([caches.open(name), caches.open(CACHE)]);
  const pages = await Promise.all(['/', '/en/'].map(async (address) => (await cache.match(address))?.text()));
  for (const request of await past.keys()) {
    if (!pages.join('').includes(new URL(request.url).pathname) || (await cache.match(request))) continue;
    const saved = await past.match(request);
    if (saved) await cache.put(request, saved).catch(() => undefined);
  }
}

/** The newest page when the network gives one, the saved one otherwise. */
async function page(request: Request): Promise<Response> {
  const newest = fetch(request);
  try {
    const answer = await Promise.race([newest, new Promise<never>((_, reject) => setTimeout(reject, PATIENCE))]);
    if (answer.status < 500) return answer;
  } catch {
    // No network, or one that hangs.
  }
  return (await caches.match(request.url, { ignoreSearch: true })) ?? newest;
}

/** These files never change under the same name: saved ones are good forever, and pictures are saved when seen. */
async function file(request: Request): Promise<Response> {
  const saved = await caches.match(request.url);
  if (saved) return saved;
  const answer = await fetch(request);
  if (answer.status === 200 && !request.url.endsWith('.mp4')) {
    try {
      await (await caches.open(CACHE)).put(request.url, answer.clone());
    } catch {
      // The device is full: the visitor still gets the file.
    }
  }
  return answer;
}
