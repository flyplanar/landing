/**
 * Written as it is in the head of the page: when its script does not arrive, the stills take over. Scripts
 * that something else adds to the page, an extension for example, are none of its business.
 * The configuration of the site gives its fingerprint to the browser, which runs nothing else inline.
 */
export const LOST = `addEventListener('error', ({ target }) => { if (target instanceof HTMLScriptElement && target.src.startsWith(location.origin) && !document.documentElement.classList.contains('scripted')) document.querySelector('[data-stills]').media = 'all'; }, true);`;
