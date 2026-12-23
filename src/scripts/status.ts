/**
 * Safari on iPhone and iPad keeps the picture, which is fixed, out of the status bar, and fills it with the
 * colour of what is fixed just below. So there is a thin line there, which has the colour of the sky.
 * Above the page and below it, there is only the background: it takes the colour of the end that is near.
 * Under its bar, at the bottom, Safari shows the page. It stops doing so when a pinned button is on the edge,
 * and covers the place with one colour: it finds an empty line there first.
 */
import type { Stage } from '../scene/stage.ts';
import type { Colour } from '../scene/top.ts';
import { box, clamp, ease } from './frame.ts';

/** The night that comes in behind the words on a phone, and behind the footer: their styles give its shape. */
interface Veil {
  top: number;
  bottom: number;
  /** Over how many pixels it comes in. */
  rise: number;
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
  const words = [...document.querySelectorAll<HTMLElement>('.leg .words, .next .words')];
  let veils: Veil[] = [];
  let fall = 1;
  let line: HTMLElement | null = null;
  const edge = document.createElement('div');
  edge.className = 'edge';
  document.body.append(edge);
  const footer = document.querySelector('footer');
  /** From where the end of the page is near, and the colour it ends with. */
  let last = Infinity;
  let ground = '';
  let ended = false;
  let seen: Colour = [0, 0, 0];
  let place = -1;
  let moved = 0;

  /** The veil at the top of the screen, and how much of the sky it hides. */
  const hidden = (): { colour: readonly number[]; much: number } => {
    const veil = veils.find(({ top, bottom }) => scrollY > top && scrollY < bottom);
    if (!veil) return { colour: seen, much: 0 };
    return { colour: veil.colour, much: veil.strength * ease(clamp((scrollY - veil.top) / veil.rise)) * clamp((veil.bottom - scrollY) / fall) };
  };

  return {
    measure() {
      const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
      const shade = (style: CSSStyleDeclaration) => style.getPropertyValue('--shade').trim().split(/\s+/).map(Number);
      fall = rem * 9;
      veils = words.flatMap((element) => {
        const { content, top, bottom } = getComputedStyle(element, '::before');
        if (content === 'none') return [];
        const { top: start, height } = box(element);
        const style = getComputedStyle(element);
        const strength = Number(style.getPropertyValue('--veil')) || 0.56;
        return [{ top: start + parseFloat(top), bottom: start + height - parseFloat(bottom), rise: innerHeight * 0.16, strength, colour: shade(style) }];
      });
      if (!footer) return;
      const style = getComputedStyle(footer);
      veils.push({ top: box(footer).top + parseFloat(style.paddingTop) - 3 * rem, bottom: Infinity, rise: 3.4 * rem, strength: 0.86, colour: shade(style) });
      last = document.documentElement.scrollHeight - innerHeight * 1.5;
      ground = `rgb(${shade(style).join(' ')})`;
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
      const ending = scrollY > last;
      if (line && !over && ending === ended && wanted.every((level, i) => Math.abs(level - seen[i]!) < 2)) return;
      [seen, ended] = [wanted, ending];
      // Safari reads the colour of a line only once: a new colour takes a new line.
      const fresh = document.createElement('div');
      fresh.className = 'status';
      fresh.style.color = `rgb(${wanted.join(' ')})`;
      document.documentElement.style.backgroundColor = ending ? ground : fresh.style.color;
      if (line) line.replaceWith(fresh);
      else document.body.append(fresh);
      line = fresh;
    },
    clear() {
      line?.remove();
      edge.remove();
      document.documentElement.style.removeProperty('background-color');
    },
  };
}
