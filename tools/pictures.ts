/**
 * Takes the pictures that the page keeps of itself: the ones shown when somebody shares its link, and
 * the stills that replace the flight in a browser without WebGL.
 *
 *   npm run dev                      in another terminal
 *   node tools/pictures.ts [name…]   all of them, or only some: og-fr, og-en, window, morning…
 *
 * Needs Google Chrome. CHROME gives its path when it is not in the usual place, PAGE the address of
 * the site when it is not http://localhost:4321.
 */
import { spawn } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import sharp, { type Sharp } from 'sharp';

const CHROME = process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PAGE = process.env.PAGE ?? 'http://localhost:4321';
const ROOT = join(import.meta.dirname, '..');

interface Picture {
  name: string;
  path: string;
  size: readonly [width: number, height: number, density: number];
  /** Where to scroll: a selector, then a number of screens below its top. */
  stop?: readonly [selector: string, screens: number];
  /** Something to press, or to take away, first. */
  press?: string;
  remove?: string;
  style: string;
  save(shot: Sharp): Promise<unknown>;
}

/** The landscape alone. */
const EMPTY = 'header, nav, footer, main * { visibility: hidden !important } main *::before, main *::after, footer::before { display: none !important }';

/** A place of the flight, without the night that comes in behind the words. */
const still = (name: string, stop: Picture['stop']): Picture => ({
  name, path: '/', size: [1920, 1080, 1], stop, style: EMPTY, remove: '[data-caption]',
  save: (shot) => shot.avif({ quality: 48 }).toFile(join(ROOT, `src/assets/stills/${name}.avif`)),
});
/** The aircraft window and its light, cut out of the first screen. */
const porthole = (name: string, press?: string): Picture => ({
  name, path: '/', size: [1440, 810, 2], press, style: EMPTY,
  save: (shot) => shot.extract({ left: 1650, top: 76, width: 1180, height: 1500 }).resize({ height: 1200 }).avif({ quality: 57 }).toFile(join(ROOT, `src/assets/stills/${name}.avif`)),
});
const shared = (locale: string, path: string, title: number): Picture => ({
  name: `og-${locale}`, path, size: [1200, 630, 2],
  style: `nav, .language, .actions { display: none !important }
    .pitch { width: 640px !important } .pitch h1 { font-size: ${title}px !important }
    .pitch p { max-width: 21em !important; color: #fff !important; font-size: 27px !important }
    header { padding-top: 34px !important } .brand { font-size: 36px !important } .brand img { width: 56px !important; height: 56px !important }
    .window { right: 96px !important; width: 304px !important }`,
  save: (shot) => shot.resize(1200, 630).jpeg({ quality: 84, mozjpeg: true }).toFile(join(ROOT, `public/og-${locale}.jpg`)),
});

const PICTURES: readonly Picture[] = [
  shared('fr', '/', 106),
  shared('en', '/en/', 94),
  porthole('window'),
  porthole('closed', '[data-blind]'),
  still('morning', ['#meteo-title', -0.5]),
  still('alps', ['#survol', 1.9]),
  still('dusk', ['#cockpit-title', -0.45]),
  still('night', ['[data-arrival]', 0.75]),
  still('globe', ['#carnet', 1.56]),
  still('sunrise', ['.boarding', 0.9]),
];

const wait = (milliseconds: number) => new Promise((resolve) => setTimeout(resolve, milliseconds));

/** A Chrome of its own, spoken to with the DevTools protocol. */
async function openChrome() {
  const profile = await mkdtemp(join(tmpdir(), 'planar-pictures-'));
  const chrome = spawn(CHROME, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--hide-scrollbars', '--force-color-profile=srgb', '--no-first-run', '--enable-gpu', ...(process.platform === 'darwin' ? ['--use-angle=metal'] : []), 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
  const address = await new Promise<string>((resolve, reject) => {
    let heard = '';
    chrome.on('error', reject);
    chrome.on('exit', () => reject(new Error(`Chrome stopped:\n${heard}`)));
    chrome.stderr.on('data', (data: Buffer) => {
      heard += data.toString();
      const found = heard.match(/ws:\/\/\S+/);
      if (found) resolve(found[0]);
    });
  });
  const socket = new WebSocket(address);
  await new Promise((resolve, reject) => { socket.onopen = resolve; socket.onerror = reject; });

  let count = 0;
  const waiting = new Map<number, { resolve(value: unknown): void; reject(error: Error): void }>();
  socket.onmessage = ({ data }) => {
    const { id, result, error } = JSON.parse(String(data)) as { id?: number; result?: unknown; error?: { message: string } };
    const asked = id === undefined ? undefined : waiting.get(id);
    if (!asked || id === undefined) return;
    waiting.delete(id);
    if (error) asked.reject(new Error(error.message));
    else asked.resolve(result);
  };
  const send = <T>(method: string, params: object = {}, sessionId?: string) => new Promise<T>((resolve, reject) => {
    const id = ++count;
    waiting.set(id, { resolve: resolve as (value: unknown) => void, reject });
    socket.send(JSON.stringify({ id, method, params, sessionId }));
  });
  const close = async () => {
    chrome.removeAllListeners('exit');
    const gone = new Promise((resolve) => { chrome.on('exit', resolve); });
    // Asked politely, Chrome also stops the programs it has started.
    await Promise.race([send('Browser.close'), wait(2000)]).catch(() => undefined);
    await Promise.race([gone, wait(5000).then(() => chrome.kill('SIGKILL'))]);
    socket.close();
    chrome.stderr.destroy();
    await rm(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  };
  return { send, close };
}

const wanted = process.argv.slice(2);
const pictures = wanted.length ? PICTURES.filter(({ name }) => wanted.includes(name)) : PICTURES;
if (!pictures.length) throw new Error(`Unknown picture. There are: ${PICTURES.map(({ name }) => name).join(', ')}`);

const chrome = await openChrome();
try {
  // One at a time: a tab in the background draws too slowly.
  for (const { name, path, size, stop, press, remove, style, save } of pictures) {
    const { targetId } = await chrome.send<{ targetId: string }>('Target.createTarget', { url: 'about:blank' });
    const { sessionId } = await chrome.send<{ sessionId: string }>('Target.attachToTarget', { targetId, flatten: true });
    const send = <T>(method: string, params?: object) => chrome.send<T>(method, params, sessionId);
    /** Runs in the page. */
    const run = async (expression: string) => {
      const { result, exceptionDetails } = await send<{ result: { value: unknown }; exceptionDetails?: { exception?: { description?: string } } }>('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
      if (exceptionDetails) throw new Error(`${name}: ${exceptionDetails.exception?.description ?? 'error in the page'}`);
      return result.value;
    };

    await send('Emulation.setDeviceMetricsOverride', { width: size[0], height: size[1], deviceScaleFactor: size[2], mobile: false });
    const { errorText } = await send<{ errorText?: string }>('Page.navigate', { url: PAGE + path });
    if (errorText) throw new Error(`${PAGE} does not answer (${errorText}). Is "npm run dev" running?`);
    for (let tries = 0; !(await run("document.documentElement.classList.contains('ready')")); tries++) {
      if (tries > 100) throw new Error(`${name}: the landscape never came`);
      await wait(200);
    }
    await run(`document.head.append(Object.assign(document.createElement('style'), { textContent: ${JSON.stringify(style)} })); dispatchEvent(new Event('resize'))`);
    if (press) await run(`document.querySelector(${JSON.stringify(press)}).click()`);
    if (remove) await run(`document.querySelectorAll(${JSON.stringify(remove)}).forEach((element) => element.remove())`);
    await wait(1800);
    if (stop) await run(`scrollTo({ top: document.querySelector(${JSON.stringify(stop[0])}).getBoundingClientRect().top + scrollY + innerHeight * ${stop[1]}, behavior: 'instant' })`);
    await wait(2600);

    const { data } = await send<{ data: string }>('Page.captureScreenshot', { format: 'png' });
    await save(sharp(Buffer.from(data, 'base64')));
    await chrome.send('Target.closeTarget', { targetId });
    console.log(name);
  }
} finally {
  await chrome.close();
}
