/** The canvas behind the page: landscape, aircraft window and globe, at a resolution the device can hold. */
import { createCabin, WINDOW_RATIO, FRAME, type Cabin, type CabinView } from './cabin.ts';
import { createGlobe, type Globe, type Route } from './globe.ts';
import { createLandscape, direction } from './landscape.ts';
import type { Shot } from './shots.ts';
import { createTopReader, type Colour, type TopReader } from './top.ts';
import { createVeil, type Veil } from './veil.ts';

export interface Picture {
  shot: Shot;
  /** The aircraft window, in CSS pixels from the top left, until the eye has gone through it. */
  cabin: CabinView | null;
  routes: readonly Route[];
  flown: readonly number[];
  /** How dark it gets behind the words that stand on the landscape, from 0 to 1. */
  veil: number;
}

export interface Stage {
  /** Resolves when the relief is there; the sky and the clouds can be drawn before. */
  ready: Promise<void>;
  width: number;
  height: number;
  /** Downloads what the globe needs, and tries again later if the network lets it down. */
  prepareGlobe(): void;
  draw(picture: Picture, time: number): void;
  /** Where a place of the landscape is on the screen, in CSS pixels, or null when it is behind. */
  locate(along: number, heightKm: number, left: number): { x: number; y: number } | null;
  /** Now and then, the average colour of the top of the screen. */
  sky(): Colour | null;
  /** Told how long each frame took, lowers or raises the resolution. */
  pace(milliseconds: number): void;
}

export function createStage(canvas: HTMLCanvasElement, modest: boolean, onLost: () => void): Stage | null {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: true, depth: true, powerPreference: 'high-performance', failIfMajorPerformanceCaveat: true });
  if (!gl) return null;
  canvas.addEventListener('webglcontextlost', onLost);

  const landscape = createLandscape(gl, modest ? 'low' : 'high');
  const cabin: Cabin = createCabin(gl);
  const night: Veil = createVeil(gl);
  let planet: Globe | null = null;
  /** The same one, once its maps are there. */
  let globe: Globe | null = null;
  let asked = false;

  let scale = 1;
  let ratio = 1;
  let slow = 0;
  let quick = 0;
  let raises = 0;
  /** Milliseconds between frames lately, and at the last cut in resolution. */
  let usual = 0;
  let before = 0;
  let useless = 0;

  let reader: TopReader | null = null;
  let read = 0;

  const stage: Stage = {
    ready: landscape.ready,
    width: 0,
    height: 0,
    prepareGlobe() {
      if (asked) return;
      asked = true;
      const next = (planet ??= createGlobe(gl));
      next.load().then(() => { globe = next; }, () => setTimeout(() => { asked = false; }, 5000));
    },
    draw({ shot, cabin: frame, routes, flown, veil }, time) {
      fit();
      const [w, h] = [canvas.width, canvas.height];
      gl.viewport(0, 0, w, h);
      const scaled = frame && { ...frame, x: frame.x * ratio, y: frame.y * ratio, half: frame.half * ratio };
      const hidden = shot.globe.fade >= 1 && globe !== null;
      const through = frame?.through ?? 1;

      if (!hidden) landscape.draw(shot.camera, shot.look, time, scaled && through < 1 ? around(scaled, w, h) : undefined);
      else landscape.look(shot.camera);
      gl.disable(gl.SCISSOR_TEST);
      if (veil > 0 && !hidden) night.draw(veil, { width: w, height: h });
      if (scaled && through < 1) {
        const [sx, sy, sz] = landscape.towards(direction(shot.look.sun));
        const seen = sz > 0 && shot.look.sun[1] > -4;
        cabin.draw(scaled, shot.look, { width: w, height: h }, seen ? [sx, sy] : null);
      }
      if (globe && shot.globe.fade > 0) globe.draw({ ...shot.globe, routes, flown }, { width: w, height: h, ratio, lens: landscape.lens(), view: landscape.view() }, time);

      const now = performance.now();
      if (reader && now - read > 90) {
        read = now;
        reader.ask(w, h);
      }
    },
    sky() {
      reader ??= createTopReader(gl);
      return reader.answer();
    },
    locate(along, heightKm, left) {
      const [x, y, away] = landscape.project(along, heightKm, left);
      return away > 0 ? { x: ((x + 1) / 2) * stage.width, y: ((1 - y) / 2) * stage.height } : null;
    },
    pace(milliseconds) {
      usual += (milliseconds - usual) * 0.1;
      // Three quarters of a second of slow frames before trading sharpness for smoothness.
      if (milliseconds > 24) slow += milliseconds;
      else slow = Math.max(0, slow - milliseconds * 0.5);
      quick = milliseconds < 18 ? quick + milliseconds : 0;
      if (quick > 300) before = useless = 0;
      if (slow > 750 && scale > 0.45 && useless < 2) {
        useless = before > 0 && usual > before * 0.9 ? useless + 1 : 0;
        before = usual;
        // Two cuts that changed nothing: the device holds its frame rate to save power, and can draw everything.
        scale = useless === 2 ? 1 : Math.max(0.45, scale * 0.82);
        slow = quick = 0;
      } else if (quick > 8000 && scale < 1 && raises < 2) {
        scale = Math.min(1, scale * 1.2);
        quick = 0;
        raises++;
      }
    },
  };

  /** Matches the drawing buffer to the canvas. Changing its size erases it, so this comes right before drawing. */
  function fit() {
    // Held sideways, Safari sometimes keeps the width it had before the page took the whole screen.
    const full = document.documentElement.clientWidth;
    if (canvas.clientWidth !== full) canvas.style.width = `${full}px`;
    const w = canvas.clientWidth || innerWidth;
    const h = canvas.clientHeight || innerHeight;
    const budget = modest ? 1.5e6 : 2.3e6;
    ratio = Math.min(devicePixelRatio || 1, modest ? 1.7 : 2, Math.sqrt(budget / (w * h))) * scale;
    const [width, height] = [Math.max(1, Math.round(w * ratio)), Math.max(1, Math.round(h * ratio))];
    stage.width = w;
    stage.height = h;
    if (canvas.width === width && canvas.height === height) return;
    canvas.width = width;
    canvas.height = height;
    landscape.resize(width, height);
  }

  /** The part of the screen that can be seen through the window. */
  function around({ x, y, half }: CabinView, w: number, h: number): [number, number, number, number] {
    const left = Math.max(0, Math.floor(x - half * (1 + FRAME)));
    const right = Math.min(w, Math.ceil(x + half * (1 + FRAME)));
    const bottom = Math.max(0, Math.floor(h - y - half * (WINDOW_RATIO + FRAME)));
    const top = Math.min(h, Math.ceil(h - y + half * (WINDOW_RATIO + FRAME)));
    return [left, bottom, Math.max(1, right - left), Math.max(1, top - bottom)];
  }

  fit();
  return stage;
}
