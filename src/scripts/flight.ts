/** Flies the page: one loop reads the scroll position, moves the camera and draws the picture. */
import { createStage, type Stage } from '../scene/stage.ts';
import { createBlind } from './blind.ts';
import { startBoards } from './board.ts';
import { calmly } from './calm.ts';
import { box, clamp, type Frame } from './frame.ts';
import { createIsland } from './island.ts';
import { createLogbook } from './logbook.ts';
import { startOffline } from './offline.ts';
import { startPhones } from './phones.ts';
import { createStatusBar } from './status.ts';
import { createTimeline } from './timeline.ts';
import { createTowns } from './towns.ts';

const root = document.documentElement;
/** Kilometres per second of a real airliner, and how far the picture may drift by itself. */
const CRUISE = 0.23;
const LEASH = 9;
/** After this long without a gesture, every other frame is skipped to save the battery. */
const RESTING = { phone: 5000, computer: 20_000 };
/** How long the page watches over its place once the screen has changed: on a phone, Safari has its say until it is done turning. */
const SETTLING = { phone: 1200, computer: 150 };

const all = (selector: string) => [...document.querySelectorAll<HTMLElement>(selector)];

root.classList.add('scripted');
startPhones();
startBoards();
startOffline();
const island = createIsland();
const logbook = createLogbook(root.lang);

const canvas = document.querySelector<HTMLCanvasElement>('[data-scene]');
const hero = document.querySelector<HTMLElement>('[data-hero]');
const handheld = matchMedia('(pointer: coarse)').matches;
const modest = handheld || (navigator.hardwareConcurrency || 8) <= 4;
/** Ends the flight and takes back what it wrote on the page. */
let stop: (() => void) | null = null;

/** Without WebGL, stills of the same flight take the place of the picture: from the start, or when the graphics card gives up. */
function land(): void {
  if (root.classList.contains('grounded')) return;
  const middle = innerHeight / 2;
  const reading = all('.pin, .words, .next, .trust').find((part) => {
    const { top, bottom } = part.getBoundingClientRect();
    return top < middle && bottom > middle;
  });
  const top = reading?.getBoundingClientRect().top ?? 0;

  stop?.();
  root.classList.remove('flying');
  root.classList.add('grounded');
  const stills = document.querySelector<HTMLLinkElement>('[data-stills]')!;
  stills.media = 'all';
  // Sections are shorter without the flight: what is being read stays where it is.
  const settle = () => { if (reading) scrollBy({ top: reading.getBoundingClientRect().top - top, behavior: 'instant' }); };
  if (stills.sheet) settle();
  else stills.addEventListener('load', settle, { once: true });

  const follow = () => island?.update({ y: scrollY, now: performance.now() });
  addEventListener('scroll', follow, { passive: true });
  new ResizeObserver(() => {
    island?.measure();
    follow();
  }).observe(document.body);
}

function takeOff(): Stage | null {
  try {
    return canvas && createStage(canvas, modest, land);
  } catch {
    return null;
  }
}
const stage = takeOff();
if (stage && hero) fly(stage, hero);
else land();

function fly(stage: Stage, hero: HTMLElement): void {
  const timeline = createTimeline(all('[data-shots]'));
  const blind = createBlind(hero);
  const towns = all('[data-towns]').map(createTowns);
  const statusBar = createStatusBar(stage);
  const night = document.querySelector<HTMLElement>('[data-arrival]');
  let flying = true;
  let dusk = Infinity;

  const measure = () => {
    timeline.measure();
    blind.measure();
    island?.measure();
    for (const part of towns) part.measure();
    statusBar?.measure();
    if (night) dusk = box(night).top - innerHeight * 4;
  };
  measure();
  // Fonts, pictures and rotations all move the sections.
  const watcher = new ResizeObserver(measure);
  watcher.observe(document.body);
  stop = () => {
    flying = false;
    watcher.disconnect();
    blind.clear();
    for (const part of towns) part.clear();
    statusBar?.clear();
  };

  let y = scrollY;
  let last = performance.now();
  let drift = 0;
  let veil = 0;
  let lean: [number, number] = [0, 0];
  let pointer: [number, number] = [0, 0];
  let touched = last;
  let odd = false;
  // The height of a phone does not count: the bars of the browser come and go.
  const size = () => root.clientWidth + (handheld ? 0 : root.clientHeight / 1e5);
  let screen = size();
  // Until then, the page may be on its way to the part that its address names.
  const opened = last + 2000;
  let progress = 0;
  let settled = 0;
  const touch = () => { touched = performance.now(); };
  for (const gesture of ['scroll', 'pointerdown', 'keydown', 'input', 'resize']) addEventListener(gesture, touch, { passive: true });
  for (const gesture of ['touchstart', 'wheel', 'keydown']) addEventListener(gesture, () => { settled = 0; }, { passive: true });
  if (matchMedia('(hover: hover)').matches) {
    addEventListener('pointermove', ({ clientX, clientY }) => {
      pointer = [clientX / innerWidth - 0.5, clientY / innerHeight - 0.5];
      touch();
    }, { passive: true });
  }

  stage.ready.catch(land);
  // A view that arrives late still gets its blind lifted.
  Promise.race([stage.ready, new Promise((resolve) => setTimeout(resolve, 5000))]).then(() => {
    root.classList.add('ready');
    blind.lift();
  }, () => undefined);

  const loop = (now: number) => {
    if (!flying) return;
    requestAnimationFrame(loop);
    try {
      draw(now);
    } catch (error) {
      // A shader that this graphics card refuses, for example.
      land();
      throw error;
    }
  };
  const draw = (now: number) => {
    odd = !odd;
    const still = calmly();
    const resting = now - touched > (modest ? RESTING.phone : RESTING.computer);
    // With less movement nothing changes by itself: a few frames a second show what arrives late.
    if (resting && (still ? now - last < 250 : odd)) return;
    const elapsed = now - last;
    last = now;
    if (!still && !resting && elapsed < 200) stage.pace(elapsed);

    if (size() !== screen) {
      screen = size();
      if (now > opened) settled = now + (handheld ? SETTLING.phone : SETTLING.computer);
      measure();
    }
    if (now < settled) {
      // Every part has another height. Browsers look for what was in the middle, and get lost when it is pinned.
      const { top, inside } = timeline.position(progress);
      if (Math.abs(scrollY - top) > (inside ? 2 : innerHeight / 2)) scrollTo({ top, behavior: 'instant' });
      y = scrollY;
    } else progress = timeline.progress(scrollY);

    const step = Math.min(elapsed, 50);
    const target = scrollY;
    const before = y;
    y = still || Math.abs(target - y) > innerHeight * 4 ? target : y + (target - y) * (1 - Math.exp(-step / 95));
    if (Math.abs(target - y) < 0.05) y = target;
    // The aircraft keeps flying while you read, and comes back on course when you scroll.
    drift = still ? 0 : clamp(drift + (CRUISE * step) / 1000 * (1 - drift / LEASH), 0, LEASH);
    drift *= Math.exp(-Math.abs(y - before) / 900);
    lean = [lean[0] + (pointer[0] - lean[0]) * (1 - Math.exp(-step / 400)), lean[1] + (pointer[1] - lean[1]) * (1 - Math.exp(-step / 400))];

    blind.update({ y, elapsed: step, stage, still });
    const planned = timeline.at(y, still);
    const sway = still ? 0 : Math.sin(now / 2900) * 0.22 + Math.sin(now / 1700) * 0.1;
    const shot = blind.compose({
      ...planned,
      camera: {
        ...planned.camera,
        along: planned.camera.along + drift,
        yaw: planned.camera.yaw + (still ? 0 : lean[0] * 2.4),
        pitch: planned.camera.pitch - (still ? 0 : lean[1] * 1.4),
        roll: planned.camera.roll + sway,
      },
    });

    const frame: Frame = { y, now, elapsed: step, height: innerHeight, shot, stage, still };
    logbook.update(frame);
    const { shot: seen, flights } = logbook.picture(shot);
    stage.draw({ shot: seen, cabin: blind.cabin(), flights, veil }, still ? 0 : now / 1000);
    veil = Math.max(0, ...towns.map((part) => part.update(frame)));
    statusBar?.update();
    island?.update(frame);
    if (y > dusk) stage.prepareGlobe();
  };
  root.classList.add('flying');
  requestAnimationFrame(loop);
}
