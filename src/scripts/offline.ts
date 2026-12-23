/** Keeps the page on the device, and says so: this is what the app does with maps. */
export function startOffline(): void {
  const note = document.querySelector<HTMLElement>('[data-offline-note]');
  const say = (text: string | undefined) => {
    if (note && text) note.textContent = text;
  };
  const proof = () => {
    if (!navigator.onLine) say(note?.dataset.proof);
  };
  addEventListener('offline', proof);
  proof();

  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;
  addEventListener('load', () => {
    keep().then(() => { if (navigator.onLine) say(note?.dataset.saved); }, () => undefined);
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
  }));
}
