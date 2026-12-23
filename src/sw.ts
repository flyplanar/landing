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
    const names = await caches.keys();
    await Promise.all(names.filter((name) => name.startsWith('planar-') && name !== CACHE).map((name) => caches.delete(name)));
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

/** The newest page when there is a network, the saved one otherwise. */
async function page(request: Request): Promise<Response> {
  const newest = fetch(request);
  try {
    return await Promise.race([newest, new Promise<never>((_, reject) => setTimeout(reject, PATIENCE))]);
  } catch {
    return (await caches.match(request.url, { ignoreSearch: true })) ?? newest;
  }
}

/** These files never change under the same name: saved ones are good forever, and pictures are saved when seen. */
async function file(request: Request): Promise<Response> {
  const saved = await caches.match(request.url);
  if (saved) return saved;
  const answer = await fetch(request);
  if (answer.status === 200) {
    const cache = await caches.open(CACHE);
    await cache.put(request.url, answer.clone());
  }
  return answer;
}
