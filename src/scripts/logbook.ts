/** The globe of the logbook: flights draw themselves as you scroll, and you can turn it by hand. */
import { AIRPORTS, EARTH_LAP_KM, extraNanoseconds, flightKm, LOGBOOK, MOON_KM, type Airport } from '../data/flights.ts';
import { interpolateGreatCircle, type LatLon } from '../lib/geo.ts';
import type { Flight, Route } from '../scene/globe.ts';
import { hex } from '../scene/looks.ts';
import type { Shot } from '../scene/shots.ts';
import { clamp, ease, type Frame } from './frame.ts';

const SUNSET: Route['colours'] = [hex('#FFB43C'), hex('#FF5F6D'), hex('#C2477F')];
const ICON: Route['colours'] = [hex('#FF9A3C'), hex('#FF5F6D'), hex('#18C8E8')];
/** Each flight starts before the previous one has landed. */
const OVERLAP = 1.8;

export interface Logbook {
  update(frame: Pick<Frame, 'now' | 'elapsed' | 'still' | 'shot'>): void;
  picture(shot: Shot): { shot: Shot; flights: readonly Flight[] };
}

export function createLogbook(language: string): Logbook {
  const routes: Route[] = LOGBOOK.map(([from, to], i) => ({ from: AIRPORTS[from], to: AIRPORTS[to], colours: i % 2 ? ICON : SUNSET }));
  const lengths = LOGBOOK.map(flightKm);
  const whole = new Intl.NumberFormat(language, { maximumFractionDigits: 0 });
  const plural = new Intl.PluralRules(language);
  const outputs = {
    flights: document.querySelector<HTMLElement>('[data-flights]'),
    km: document.querySelector('[data-km]'),
    laps: document.querySelector('[data-laps]'),
    moon: document.querySelector('[data-moon]'),
  };
  const area = document.querySelector<HTMLElement>('[data-drag]');
  const picker = document.querySelector<HTMLElement>('[data-next]');
  const result = picker?.querySelector<HTMLElement>('[data-result]');

  let flown: number[] = lengths.map(() => 0);
  let printed = '';
  let turn = 0;
  let tilt = 0;
  let spin = 0;
  let held: { id: number; x: number; y: number; at: number } | null = null;
  let trip: { route: Route; middle: LatLon; since: number } | null = null;
  /** The one chosen just before, while it goes. */
  let former: { route: Route; flown: number; since: number } | null = null;
  let choosing = false;
  let focus = 0;
  let aim: LatLon = { lat: 0, lon: 0 };
  let clock = 0;
  let calm = false;

  area?.addEventListener('pointerdown', (event) => {
    if (!event.isPrimary || event.button !== 0) return;
    held = { id: event.pointerId, x: event.clientX, y: event.clientY, at: event.timeStamp };
    spin = 0;
    area.setPointerCapture(event.pointerId);
    area.classList.add('held');
  });
  area?.addEventListener('pointermove', (event) => {
    if (held?.id !== event.pointerId) return;
    spin = (held.x - event.clientX) * 0.22;
    turn += spin;
    if (event.pointerType === 'mouse') tilt = clamp(tilt + (event.clientY - held.y) * 0.12, -40, 40);
    held = { id: held.id, x: event.clientX, y: event.clientY, at: event.timeStamp };
  });
  const release = (event: PointerEvent) => {
    if (held?.id !== event.pointerId) return;
    // A finger that has stopped puts the globe down, it does not throw it.
    if (event.type === 'pointercancel' || event.timeStamp - held.at > 80) spin = 0;
    held = null;
    area?.classList.remove('held');
  };
  area?.addEventListener('pointerup', release);
  area?.addEventListener('pointercancel', release);

  // On an iPhone it can only be turned once it fills the screen (Home.astro): before, a finger on it means to scroll.
  if (area) new IntersectionObserver((entries) => area.classList.toggle('near', (entries.at(-1)?.intersectionRatio ?? 0) > 0.9), { threshold: 0.9 }).observe(area);

  /** The Earth starts to turn, then the aircraft leaves. */
  const progress = (since: number) => (calm ? 1 : ease((clock - since - 450) / 2600));

  const go = (to: Airport) => {
    const [from, arrival] = [AIRPORTS.CDG, AIRPORTS[to]];
    const km = flightKm(['CDG', to]);
    former = trip && !calm ? { route: trip.route, flown: progress(trip.since), since: clock } : null;
    trip = { route: { from, to: arrival, colours: ICON }, middle: interpolateGreatCircle(from, arrival, 0.5), since: clock };
    if (!result?.dataset.sentence) return;
    const values: Record<string, string> = {
      km: whole.format(km),
      laps: whole.format((km / EARTH_LAP_KM) * 100),
      ns: whole.format(extraNanoseconds(km)),
    };
    result.textContent = result.dataset.sentence.replace(/\{(\w+)\}/g, (_, key: string) => values[key] ?? '');
  };
  picker?.addEventListener('change', (event) => go((event.target as HTMLInputElement).value as Airport));
  if (picker) {
    new IntersectionObserver((entries) => {
      choosing = entries.at(-1)?.isIntersecting ?? false;
      const chosen = picker.querySelector<HTMLInputElement>('input:checked');
      if (choosing && !trip && chosen) go(chosen.value as Airport);
    }, { threshold: 0.45 }).observe(picker);
  }

  return {
    update({ now, elapsed, still, shot }) {
      clock = now;
      calm = still;
      // The flight that has just landed is there first, the others follow.
      const others = clamp((shot.flown - 1) / (lengths.length - 1)) * (lengths.length - 2 + OVERLAP);
      flown = lengths.map((_, i) => clamp(i === 0 ? shot.flown : (others - i + 1) / OVERLAP));

      if (!held) {
        turn += spin;
        spin *= Math.exp(-elapsed / 420);
        // Back to the storyboard once the visitor has moved on.
        if (shot.globe.fade < 0.5 || choosing) [turn, tilt] = [turn * Math.exp(-elapsed / 500), tilt * Math.exp(-elapsed / 500)];
      }
      const wanted = choosing && trip ? 1 : 0;
      focus = still ? wanted : focus + (wanted - focus) * (1 - Math.exp(-elapsed / 520));
      if (trip) {
        const { lat, lon } = trip.middle;
        const near = aim.lon + ((((lon - aim.lon) % 360) + 540) % 360) - 180;
        const step = still || focus < 0.02 ? 1 : 1 - Math.exp(-elapsed / 620);
        aim = { lat: aim.lat + (lat - aim.lat) * step, lon: aim.lon + (near - aim.lon) * step };
      }

      const km = lengths.reduce((sum, length, i) => sum + length * flown[i]!, 0);
      const text = whole.format(km);
      if (text === printed) return;
      printed = text;
      if (outputs.km) outputs.km.textContent = text;
      if (outputs.flights) {
        const taken = flown.filter((part) => part > 0).length;
        const { one = '', other = '' } = outputs.flights.dataset;
        outputs.flights.textContent = (plural.select(taken) === 'one' ? one : other).replace('{part}', whole.format(taken));
      }
      if (outputs.laps) outputs.laps.textContent = whole.format((km / EARTH_LAP_KM) * 100);
      if (outputs.moon) outputs.moon.textContent = whole.format((km / MOON_KM) * 100);
    },
    picture(shot) {
      const { facing, rise } = shot.globe;
      const lon = facing.lon + ((((aim.lon - facing.lon) % 360) + 540) % 360) - 180;
      const seen = {
        lat: clamp(facing.lat + (aim.lat * 0.8 - rise - facing.lat) * focus + tilt, -80, 80),
        lon: facing.lon + (lon - facing.lon) * focus + turn,
      };
      // The past steps aside for the next flight, and for the last words of the page before they arrive.
      const past = (1 - ease(focus * 1.4 - 0.2)) * ease(shot.drawn * 3 - 2);
      const flights: Flight[] = routes.map((route, i) => ({ route, flown: flown[i]!, fade: past }));
      const next = focus > 0.01 ? ease(focus * 3) : 0;
      if (trip) flights.push({ route: trip.route, flown: progress(trip.since), fade: next });
      if (former) flights.push({ route: former.route, flown: former.flown, fade: next * (1 - ease((clock - former.since) / 400)) });
      return { shot: { ...shot, globe: { ...shot.globe, facing: seen } }, flights };
    },
  };
}
