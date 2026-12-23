/**
 * Safari on iPhone and iPad keeps the picture, which is fixed, out of the status bar, and fills it with the
 * colour of what is fixed just below. So there is a thin line there, which has the colour of the sky.
 */
import type { Stage } from '../scene/stage.ts';
import type { Colour } from '../scene/top.ts';
import { box, clamp } from './frame.ts';

/** The night that comes in behind the words of a leg on a phone: its shape is in Home.astro. */
interface Veil {
  top: number;
  bottom: number;
  strength: number;
  colour: readonly number[];
}

export interface StatusBar {
  measure(): void;
  update(): void;
  clear(): void;
}

export function createStatusBar(stage: Stage): StatusBar | null {
  if (!CSS.supports('-webkit-touch-callout', 'none')) return null;
  // Older versions prefer this colour, which does not change, to the one of the page.
  document.querySelector('meta[name="theme-color"]')?.remove();
  const words = [...document.querySelectorAll<HTMLElement>('.leg .words')];
  let veils: Veil[] = [];
  let rise = 1;
  let fall = 1;
  let line: HTMLElement | null = null;
  let seen: Colour = [0, 0, 0];
  let place = -1;
  let moved = 0;

  /** The veil at the top of the screen, and how much of the sky it hides. */
  const hidden = (): { colour: readonly number[]; much: number } => {
    const veil = veils.find(({ top, bottom }) => scrollY > top && scrollY < bottom);
    if (!veil) return { colour: seen, much: 0 };
    return { colour: veil.colour, much: veil.strength * clamp((scrollY - veil.top) / rise) * clamp((veil.bottom - scrollY) / fall) };
  };

  return {
    measure() {
      rise = innerHeight * 0.13;
      fall = parseFloat(getComputedStyle(document.documentElement).fontSize) * 9;
      veils = words.flatMap((element) => {
        const { content, top, bottom } = getComputedStyle(element, '::before');
        if (content === 'none') return [];
        const { top: start, height } = box(element);
        const style = getComputedStyle(element);
        const strength = Number(style.getPropertyValue('--veil')) || 0.56;
        const colour = style.getPropertyValue('--shade').trim().split(/\s+/).map(Number);
        return [{ top: start + parseFloat(top), bottom: start + height - parseFloat(bottom), strength, colour }];
      });
    },
    update() {
      const now = performance.now();
      if (scrollY !== place) [place, moved] = [scrollY, now];
      const sky = stage.sky();
      if (!sky) return;
      // What went past the edges while scrolling may have left its mark: Safari looks again once it is over.
      const over = moved > 0 && now - moved > 300;
      if (over) moved = 0;
      const { colour, much } = hidden();
      const wanted = sky.map((level, i) => Math.round(level + (colour[i]! - level) * much)) as unknown as Colour;
      if (line && !over && wanted.every((level, i) => Math.abs(level - seen[i]!) < 2)) return;
      seen = wanted;
      // Safari reads the colour of a line only once: a new colour takes a new line.
      const fresh = document.createElement('div');
      fresh.className = 'status';
      fresh.style.color = document.documentElement.style.backgroundColor = `rgb(${wanted.join(' ')})`;
      if (line) line.replaceWith(fresh);
      else document.body.append(fresh);
      line = fresh;
    },
    clear() {
      line?.remove();
      document.documentElement.style.removeProperty('background-color');
    },
  };
}
