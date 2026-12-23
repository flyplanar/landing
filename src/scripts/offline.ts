/** Keeps the page on the device, and says so: this is what the app does with maps. */
export function startOffline(): void {
  const note = document.querySelector<HTMLElement>('[data-offline-note]');
  // A page that the worker serves is already saved.
  let kept = Boolean(navigator.serviceWorker?.controller);
  const tell = () => {
    if (!note || !kept) return;
    note.textContent = (navigator.onLine ? note.dataset.saved : note.dataset.proof) ?? '';
    // Nothing is promised to browsers that cannot do it.
    note.parentElement!.classList.add('kept');
  };
  addEventListener('online', tell);
  addEventListener('offline', tell);
  tell();

  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;
  addEventListener('load', () => {
    keep().then(() => {
      kept = true;
      tell();
    }, () => undefined);
  });
}

async function keep(): Promise<void> {
  const { serviceWorker } = navigator;
  const taken = new Promise((resolve) => serviceWorker.addEventListener('controllerchange', resolve, { once: true }));
  await serviceWorker.register('/sw.js');
  await serviceWorker.ready;
  if (!serviceWorker.controller) await taken;
  // From here on the worker saves what goes through it: the screens that have not been seen yet, too.
  await Promise.all([...document.images].map(async (picture) => {
    picture.loading = 'eager';
    await picture.decode();
    await fetch(picture.currentSrc);
    if (!(await caches.match(picture.currentSrc))) throw new Error('No room left on the device');
  }));
}
