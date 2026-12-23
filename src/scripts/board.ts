/** Turns the coded weather report into words, one flap at a time. */
import { calmly } from './calm.ts';

const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';

/** Breaks a sentence into rows without cutting words. */
function rows(text: string, columns: number): string[] {
  const lines: string[] = [];
  for (const word of text.split(/\s+/)) {
    const line = lines.at(-1);
    if (line !== undefined && line.length + 1 + word.length <= columns) lines[lines.length - 1] = `${line} ${word}`;
    else lines.push(word);
  }
  return lines;
}

export function startBoards(): void {
  for (const board of document.querySelectorAll<HTMLElement>('[data-board]')) {
    const { code = '', plain = '' } = board.dataset;
    const columns = board.clientWidth < 420 ? 17 : 23;
    const [before, after] = [rows(code, columns), rows(plain.toLocaleUpperCase(document.documentElement.lang), columns)];
    const count = Math.max(before.length, after.length);
    const lay = (lines: string[]) => Array.from({ length: count }, (_, i) => (lines[i] ?? '').padEnd(columns)).join('');
    const [from, to] = [[...lay(before)], [...lay(after)]];

    const words = document.createElement('div');
    words.className = 'unseen';
    words.append(...board.childNodes);
    const flaps = document.createElement('div');
    flaps.className = 'flaps';
    flaps.setAttribute('aria-hidden', 'true');
    flaps.style.setProperty('--columns', String(columns));
    const cells = from.map((letter) => {
      const cell = document.createElement('b');
      cell.textContent = letter;
      return cell;
    });
    flaps.append(...cells);
    board.append(words, flaps);

    const turn = () => {
      if (calmly()) return cells.forEach((cell, i) => { cell.textContent = to[i]!; });
      const start = performance.now();
      const step = (now: number) => {
        let moving = false;
        cells.forEach((cell, i) => {
          const wait = (i % columns) * 26 + Math.floor(i / columns) * 170;
          const turns = 5 + ((i * 7) % 6);
          const flip = Math.floor((now - start - wait) / 52);
          if (flip < 0) { moving = true; return; }
          const letter = flip >= turns ? to[i]! : from[i] === ' ' && to[i] === ' ' ? ' ' : GLYPHS[(i * 13 + flip * 7) % GLYPHS.length]!;
          if (flip < turns) moving = true;
          if (cell.textContent !== letter) cell.textContent = letter;
        });
        if (moving) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    };
    const watcher = new IntersectionObserver((entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      watcher.disconnect();
      setTimeout(turn, 900);
    }, { rootMargin: '0px 0px -22% 0px', threshold: 1 });
    watcher.observe(board);
  }
}
