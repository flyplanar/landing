/** The aircraft window of the first screen: the blind lifts, then the page goes through the glass. */
import type { CabinView } from '../scene/cabin.ts';
import type { Shot } from '../scene/shots.ts';
import { clamp, ease, type Frame } from './frame.ts';

const UP = 0;
const DOWN = 1;

export interface Blind {
  measure(): void;
  /** Lifts the blind by itself, once the view is ready. */
  lift(): void;
  update(frame: Pick<Frame, 'y' | 'elapsed' | 'stage' | 'still'>): void;
  cabin(): CabinView | null;
  /** The view seen from the seat: its middle is the middle of the window. */
  compose(shot: Shot): Shot;
  clear(): void;
}

export function createBlind(hero: HTMLElement): Blind {
  const glass = hero.querySelector<HTMLElement>('[data-window]')!;
  const handle = hero.querySelector<HTMLButtonElement>('[data-blind]')!;
  const pitch = hero.querySelector<HTMLElement>('[data-pitch]')!;
  let seat = { x: 0, y: 0, half: 1 };
  let travel = 1;
  let pinned = true;
  let screen = { width: 1, height: 1 };
  let through = 0;
  let blind = DOWN;
  let target = DOWN;
  let speed = 0;
  let held: { from: number; at: number; moved: boolean } | null = null;

  const move = (to: number) => {
    target = to;
    handle.setAttribute('aria-pressed', String(to === DOWN));
  };

  handle.addEventListener('pointerdown', (event) => {
    if (event.button !== 0) return;
    held = { from: event.clientY, at: blind, moved: false };
    handle.setPointerCapture(event.pointerId);
  });
  handle.addEventListener('pointermove', (event) => {
    if (!held) return;
    const delta = event.clientY - held.from;
    if (Math.abs(delta) > 4) held.moved = true;
    if (held.moved) blind = target = clamp(held.at + delta / (seat.half * 2.74));
  });
  const release = () => {
    // A blind stays where it is left, unless it is nearly at the end.
    if (held?.moved) move(blind < 0.12 ? UP : blind > 0.9 ? DOWN : blind);
    held = null;
  };
  handle.addEventListener('pointerup', release);
  handle.addEventListener('pointercancel', release);
  let dragged = false;
  handle.addEventListener('pointerup', () => { dragged = held?.moved ?? false; }, { capture: true });
  handle.addEventListener('click', () => {
    if (!dragged) move(target > 0.5 ? UP : DOWN);
    dragged = false;
  });

  /** From the seat to the glass: the window grows until it holds the whole screen. */
  const place = () => {
    const t = ease(through);
    const large = Math.max(screen.width / 2, screen.height / 2 / 1.42) * 1.75;
    return {
      x: seat.x + (screen.width / 2 - seat.x) * t,
      y: seat.y + (screen.height / 2 - seat.y) * t,
      half: seat.half * (large / seat.half) ** (through ** 1.25),
    };
  };

  return {
    measure() {
      const pin = glass.offsetParent as HTMLElement;
      const above = parseFloat(getComputedStyle(pin).top) || 0;
      seat = { x: glass.offsetLeft + glass.offsetWidth / 2, y: above + glass.offsetTop + glass.offsetHeight / 2, half: Math.max(1, glass.offsetWidth / 2) };
      const run = hero.offsetHeight - pin.offsetHeight;
      pinned = run > 1;
      // Without a pin (Home.astro), the window opens while the words go up.
      travel = pinned ? run : pin.offsetHeight / 2;
    },
    lift: () => move(UP),
    update({ y, elapsed, stage, still }) {
      // The canvas, which on phones is taller than what the browser's bars leave to see.
      screen = { width: stage.width, height: stage.height };
      through = clamp(y / (travel * 0.9));
      if (through > 0.12 && target > 0 && !held) move(UP);
      if (!held) {
        if (still) blind = target;
        else {
          // A stiff plastic blind: it slides, hits its stop and settles.
          const dt = Math.min(elapsed, 32) / 1000;
          speed += ((target - blind) * 26 - speed * 8.4) * dt;
          blind = clamp(blind + speed * dt, -0.004, 1.004);
          if (Math.abs(target - blind) < 0.0004 && Math.abs(speed) < 0.002) [blind, speed] = [target, 0];
        }
      } else speed = 0;
      hero.style.setProperty('--through', through.toFixed(4));
      const lip = seat.half * (2.74 * blind + 0.1);
      handle.style.transform = `translate(-50%, ${(lip - handle.offsetHeight / 2).toFixed(1)}px)`;
      handle.toggleAttribute('inert', through > 0.3);
      // By then the words have faded, unless nothing is pinned.
      pitch.classList.toggle('past', pinned && through > 0.29);
    },
    cabin: () => (through >= 1 ? null : { ...place(), blind: clamp(blind), through }),
    compose(shot) {
      if (through >= 1) return shot;
      const { x, y } = place();
      const [a, b] = shot.camera.shift;
      return { ...shot, camera: { ...shot.camera, shift: [a + (x / screen.width) * 2 - 1, b + 1 - (y / screen.height) * 2] } };
    },
    clear() {
      hero.style.removeProperty('--through');
      pitch.classList.remove('past');
    },
  };
}
