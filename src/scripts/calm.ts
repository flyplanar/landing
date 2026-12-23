const QUERY = '(prefers-reduced-motion: reduce)';
const query = matchMedia(QUERY);

/** Whether the visitor asked their device for less movement. It can change while the page is open. */
export const calmly = (): boolean => query.matches;

/** Watched apart: Chrome keeps quiet about a change that was already read, and the scene reads it every frame. */
const watched = matchMedia(QUERY);
export const onCalmChange = (listener: () => void): void => watched.addEventListener('change', listener);
