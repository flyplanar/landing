/** Flies the page: one loop reads the scroll position, moves the camera and draws the picture. */
import { createStage } from '../scene/stage.ts';
import { createBlind } from './blind.ts';
import { startBoards } from './board.ts';
import { calmly } from './calm.ts';
import { box, clamp, type Frame } from './frame.ts';
import { createIsland } from './island.ts';
import { createLogbook } from './logbook.ts';
import { startOffline } from './offline.ts';
import { startPhones } from './phones.ts';
import { createTimeline } from './timeline.ts';
import { createTowns } from './towns.ts';

const root = document.documentElement;
/** Kilometres per second of a real airliner, and how far the picture may drift by itself. */
const CRUISE = 0.23;
const LEASH = 9;

function start(): void {
  root.classList.add('scripted');
  startPhones();
  startBoards();
  startOffline();

  const canvas = document.querySelector<HTMLCanvasElement>('[data-scene]');
  const hero = document.querySelector<HTMLElement>('[data-hero]');
  if (!canvas || !hero) return;

  const modest = matchMedia('(pointer: coarse)').matches || (navigator.hardwareConcurrency || 8) <= 4;
  let running = true;
  const giveUp = () => {
    running = false;
    root.classList.replace('flying', 'grounded');
  };
  const stage = createStage(canvas, modest, giveUp);
  if (!stage) return giveUp();

  const timeline = createTimeline([...document.querySelectorAll<HTMLElement>('[data-shots]')]);
  const blind = createBlind(hero);
  const towns = [...document.querySelectorAll<HTMLElement>('[data-towns]')].map(createTowns);
  const island = createIsland();
  const logbook = createLogbook(root.lang);
  const night = document.querySelector<HTMLElement>('[data-arrival]');
  let dusk = Infinity;

  const measure = () => {
    timeline.measure();
    blind.measure();
    island?.measure();
    for (const part of towns) part.measure();
    if (night) dusk = box(night).top - innerHeight * 4;
  };
  measure();
  // Fonts, pictures and rotations all move the sections.
  new ResizeObserver(measure).observe(document.body);

  let y = scrollY;
  let last = performance.now();
  let drift = 0;
  let lean: [number, number] = [0, 0];
  let pointer: [number, number] = [0, 0];
  if (matchMedia('(hover: hover)').matches) {
    addEventListener('pointermove', ({ clientX, clientY }) => { pointer = [clientX / innerWidth - 0.5, clientY / innerHeight - 0.5]; }, { passive: true });
  }

  // A view that arrives late still gets its blind lifted.
  const ready = Promise.race([stage.ready, new Promise((resolve) => setTimeout(resolve, 5000))]);
  ready.then(() => {
    root.classList.add('ready');
    blind.lift();
  }, giveUp);

  const loop = (now: number) => {
    if (!running) return;
    requestAnimationFrame(loop);
    const elapsed = now - last;
    last = now;
    const still = calmly();
    if (!still && elapsed < 200) stage.pace(elapsed);

    const step = Math.min(elapsed, 50);
    const target = scrollY;
    const before = y;
    y = still || Math.abs(target - y) > innerHeight * 4 ? target : y + (target - y) * (1 - Math.exp(-step / 95));
    if (Math.abs(target - y) < 0.05) y = target;
    // The aircraft keeps flying while you read, and comes back on course when you scroll.
    drift = still ? 0 : clamp(drift + (CRUISE * step) / 1000 * (1 - drift / LEASH), 0, LEASH);
    drift *= Math.exp(-Math.abs(y - before) / 900);
    lean = [lean[0] + (pointer[0] - lean[0]) * (1 - Math.exp(-step / 400)), lean[1] + (pointer[1] - lean[1]) * (1 - Math.exp(-step / 400))];

    blind.update({ y, elapsed: step, height: innerHeight, still });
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
    const { shot: seen, routes, flown } = logbook.picture(shot);
    stage.draw({ shot: seen, cabin: blind.cabin(), routes, flown }, now / 1000);
    for (const part of towns) part.update(frame);
    island?.update(frame);
    if (y > dusk) stage.prepareGlobe().catch(giveUp);
  };
  root.classList.add('flying');
  requestAnimationFrame(loop);
}

start();
