/** The pill at the top: how far Nice still is, and the way to every part of the page. */
import { clamp, box, type Frame } from './frame.ts';

const ROUTE_KM = 694;

export function createIsland(): { measure(): void; update(frame: Pick<Frame, 'y' | 'now'>): void } | null {
  const island = document.querySelector<HTMLElement>('[data-island]');
  const button = island?.querySelector<HTMLButtonElement>('button');
  const menu = island?.querySelector<HTMLElement>('[data-menu]');
  const label = island?.querySelector<HTMLElement>('[data-left]');
  const arrival = document.querySelector<HTMLElement>('[data-arrival]');
  if (!island || !button || !menu || !label || !arrival) return null;

  const words = { left: label.dataset.left ?? '', landed: label.dataset.landed ?? '', offline: label.dataset.offline ?? '' };
  let end = 1;
  let printed = '';
  let announced = 0;

  const toggle = (open: boolean) => {
    island.classList.toggle('open', open);
    button.setAttribute('aria-expanded', String(open));
    button.setAttribute('aria-label', (open ? button.dataset.close : button.dataset.open) ?? '');
    menu.toggleAttribute('inert', !open);
    if (!open) island.scrollTop = 0;
  };
  toggle(false);
  button.addEventListener('click', () => toggle(button.getAttribute('aria-expanded') !== 'true'));
  menu.addEventListener('click', (event) => {
    if ((event.target as HTMLElement).closest('a')) toggle(false);
  });
  document.addEventListener('pointerdown', (event) => {
    if (!island.contains(event.target as Node)) toggle(false);
  });
  island.addEventListener('focusout', (event) => {
    if (event.relatedTarget instanceof Node && !island.contains(event.relatedTarget)) toggle(false);
  });
  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || button.getAttribute('aria-expanded') !== 'true') return;
    toggle(false);
    button.focus();
  });

  const network = () => {
    document.documentElement.classList.toggle('offline', !navigator.onLine);
    announced = performance.now() + 3200;
    printed = '';
  };
  addEventListener('online', network);
  addEventListener('offline', network);
  if (!navigator.onLine) network();

  return {
    measure() {
      const { top, height } = box(arrival);
      // The aircraft lands when the page says so: see the caption of .landing in Home.astro.
      end = Math.max(1, top + (height - innerHeight) * 0.16);
    },
    update({ y, now }) {
      const flown = clamp(y / end);
      island.style.setProperty('--flown', flown.toFixed(4));
      const left = Math.round(ROUTE_KM * (1 - flown));
      const text = !navigator.onLine && now < announced ? words.offline : left > 0 ? words.left.replace('{km}', String(left)) : words.landed;
      if (text === printed) return;
      printed = text;
      label.textContent = text;
    },
  };
}
