/** Names of the towns, held above the landscape by a thin line, as on a viewpoint panel. */
import { clamp, box, type Frame } from './frame.ts';

interface Mark {
  element: HTMLElement;
  along: number;
  left: number;
  height: number;
  /** Kilometre from which no mountain hides it. */
  from: number;
  /** Row of the label, and where it is on its way there. */
  row: number;
  shown: number;
  width: number;
}

/** Height of a row of labels, and how far a line runs along the name. In rem: names grow with the screen. */
const ROW = 2.875;
const BESIDE = 1.9;

export interface Towns {
  measure(): void;
  /** Returns how dark the picture must be behind the words of the section, from 0 to 1. */
  update(frame: Frame): number;
  clear(): void;
}

export function createTowns(section: HTMLElement): Towns {
  const marks: Mark[] = [...section.querySelectorAll<HTMLElement>('[data-town]')].map((element) => {
    const [along = 0, left = 0, height = 0, from = 0] = (element.dataset.town ?? '').split(',').map(Number);
    return { element, along, left, height, from, row: 0, shown: 0, width: 0 };
  });
  const caption = section.querySelector<HTMLElement>('[data-caption]');
  const list = section.querySelector<HTMLElement>('.marks')!;
  let place = { top: 0, height: 1 };
  let rem = 16;
  /** From the top of the screen to the top of the pinned part, and the scroll positions between which it holds. */
  let above = 0;
  let held = { from: 0, to: 0 };
  /** The corner that the text keeps for itself. */
  let text = { right: 0, top: 0 };

  return {
    measure() {
      place = box(section);
      rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
      for (const mark of marks) mark.width = (mark.element.firstElementChild as HTMLElement).offsetWidth;
      const pin = list.offsetParent as HTMLElement;
      above = parseFloat(getComputedStyle(pin).top) || 0;
      held = { from: place.top - above, to: place.top + place.height - above - pin.offsetHeight };
      if (caption) text = { right: caption.offsetLeft + caption.offsetWidth, top: caption.offsetTop + above };
    },
    update({ y, height, shot, stage, elapsed, still }) {
      const passed = clamp((y - place.top) / Math.max(1, place.height - height));
      section.style.setProperty('--passed', passed.toFixed(3));
      const veil = caption?.isConnected ? clamp((y - place.top) / height + 1) * clamp((0.82 - passed) * 8) : 0;
      // Names come once the picture holds, and leave just before it lets go.
      const inside = y > held.from && y < held.to - height * 0.05;
      if (!inside && marks.every((mark) => mark.shown === 0)) return veil;
      /** How far the pinned part has slid with the page, before or after. */
      const slid = scrollY - clamp(scrollY, held.from, held.to);
      const ceiling = clamp(height * 0.2, 6.5 * rem, 11.9 * rem);
      /** A town too close to its name would have no line. */
      const shortest = clamp(height * 0.1, 26, 70);
      const placed = marks.map((mark) => ({ mark, at: stage.locate(mark.along, mark.height, mark.left) }))
        .sort((a, b) => (a.at?.x ?? 0) - (b.at?.x ?? 0));

      placed.forEach(({ mark, at }, index) => {
        const { style } = mark.element;
        const visible = inside && shot.camera.along >= mark.from && at !== null && at.x > 14 && at.x < stage.width - mark.width - 14 && at.y > ceiling + shortest && at.y < height * 0.97
          && !(at.x < text.right && at.y > text.top - 30);
        mark.shown = still ? Number(visible) : clamp(mark.shown + (visible ? elapsed : -elapsed) / 420);
        if (mark.shown === 0 || !at) {
          style.visibility = 'hidden';
          return;
        }
        // Lines never cross a name: a town goes one row below the names that reach over it.
        const over = placed.slice(0, index).filter((other) => other.mark.shown > 0 && other.at && other.at.x + other.mark.width + 10 > at.x);
        const wanted = over.reduce((row, other) => Math.max(row, Math.round(other.mark.row) + 1), 0);
        mark.row = mark.shown < 0.2 || still ? wanted : mark.row + (wanted - mark.row) * (1 - Math.exp(-elapsed / 160));
        const top = ceiling + mark.row * ROW * rem;
        const length = Math.max(0, at.y - top);
        style.visibility = 'visible';
        style.opacity = String(clamp(mark.shown * 1.6 - 0.6));
        style.transform = `translate3d(${at.x.toFixed(1)}px, ${(top - above + slid).toFixed(1)}px, 0)`;
        style.setProperty('--line', (length * mark.shown).toFixed(1));
        style.setProperty('--rest', (length * (1 - mark.shown)).toFixed(1));
        // The line is 100 pixels tall before it is stretched.
        style.setProperty('--tall', ((length * mark.shown + BESIDE * rem) / 100).toFixed(3));
      });
      return veil;
    },
    clear: () => section.style.removeProperty('--passed'),
  };
}
