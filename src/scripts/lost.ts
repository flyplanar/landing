/**
 * Written as it is in the head of the page: when its script does not arrive, the stills take over.
 * The configuration of the site gives its fingerprint to the browser, which runs nothing else inline.
 */
export const LOST = `addEventListener('error', (event) => { if (event.target instanceof HTMLScriptElement) document.querySelector('[data-stills]').media = 'all'; }, true);`;
