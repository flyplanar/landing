import type { Stage } from '../scene/stage.ts';
import type { Shot } from '../scene/shots.ts';

/** What every part of the page knows about the frame being drawn. */
export interface Frame {
  /** Scroll position that the picture follows, a little behind the real one. */
  y: number;
  /** Milliseconds since the page opened, and since the last frame. */
  now: number;
  elapsed: number;
  height: number;
  shot: Shot;
  stage: Stage;
  /** The visitor asked for less movement. */
  still: boolean;
}

export const clamp = (value: number, low = 0, high = 1): number => Math.max(low, Math.min(high, value));

/** From 0 to 1 with a soft start and a soft end. */
export const ease = (t: number): number => {
  const x = clamp(t);
  return x * x * (3 - 2 * x);
};

/** Where an element starts in the page, and how tall it is. */
export const box = (element: HTMLElement): { top: number; height: number } => ({ top: element.getBoundingClientRect().top + scrollY, height: element.offsetHeight });
