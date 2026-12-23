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
    navigator.serviceWorker.register('/sw.js')
      .then(() => navigator.serviceWorker.ready)
      .then(() => { if (navigator.onLine) say(note?.dataset.saved); })
      .catch(() => undefined);
  });
}
