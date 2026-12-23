/** Names of the towns, held above the landscape by a thin line, as on a viewpoint panel. */
import { clamp, box, type Frame } from './frame.ts';

interface Mark {
  element: HTMLElement;
  along: number;
  left: number;
  height: number;
  row: number;
  shown: number;
}

export function createTowns(section: HTMLElement): { measure(): void; update(frame: Frame): void } {
  const marks: Mark[] = [...section.querySelectorAll<HTMLElement>('[data-town]')].map((element, index) => {
    const [along = 0, left = 0, height = 0] = (element.dataset.town ?? '').split(',').map(Number);
    return { element, along, left, height, row: index % 3, shown: 0 };
  });
  let place = { top: 0, height: 1 };

  return {
    measure() {
      place = box(section);
    },
    update({ y, height, stage, elapsed, still }) {
      section.style.setProperty('--passed', clamp((y - place.top) / Math.max(1, place.height - height)).toFixed(3));
      const inside = y > place.top - height * 0.35 && y < place.top + place.height - height * 0.7;
      section.classList.toggle('named', inside);
      if (!inside && marks.every((mark) => mark.shown === 0)) return;
      const ceiling = clamp(height * 0.2, 118, 190);
      for (const mark of marks) {
        const at = stage.locate(mark.along, mark.height, mark.left);
        const wide = mark.element.firstElementChild as HTMLElement;
        const margin = Math.min(90, stage.width * 0.18);
        const visible = inside && at !== null && at.x > margin * 0.6 && at.x < stage.width - margin && at.y > ceiling + 70 && at.y < stage.height * 0.97;
        mark.shown = still ? Number(visible) : clamp(mark.shown + (visible ? elapsed : -elapsed) / 420);
        const { style } = mark.element;
        if (mark.shown === 0 || !at) {
          style.visibility = 'hidden';
          continue;
        }
        const top = ceiling + mark.row * 46;
        const length = Math.max(0, at.y - top - wide.offsetHeight);
        style.visibility = 'visible';
        style.opacity = String(clamp(mark.shown * 1.6 - 0.6));
        style.transform = `translate3d(${at.x.toFixed(1)}px, ${top.toFixed(1)}px, 0)`;
        style.setProperty('--line', `${(length * mark.shown).toFixed(1)}px`);
        style.setProperty('--rest', `${(length * (1 - mark.shown)).toFixed(1)}px`);
      }
    },
  };
}
