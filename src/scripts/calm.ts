const query = matchMedia('(prefers-reduced-motion: reduce)');

/** Whether the visitor asked their device for less movement. It can change while the page is open. */
export const calmly = (): boolean => query.matches;
