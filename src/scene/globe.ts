/** The Earth from space: cities at night, thin blue air, and flights in the colours of the app icon. */
import dayPicture from '../assets/earth/day.webp?url';
import nightPicture from '../assets/earth/night.webp?url';
import type { LatLon } from '../lib/geo.ts';
import { createProgram, filter, loadTexture } from './gl.ts';
import type { Vec3 } from './looks.ts';
import globeFragment from './shaders/globe.frag?raw';
import markFragment from './shaders/mark.frag?raw';
import markVertex from './shaders/mark.vert?raw';
import routeFragment from './shaders/route.frag?raw';
import routeVertex from './shaders/route.vert?raw';
import screenVertex from './shaders/screen.vert?raw';

const RAD = Math.PI / 180;
const SEGMENTS = 96;
/** Seen from above, nose up, in a 22 × 22 box. Same aircraft as on the maps of the app. */
const PLANE = 'M0-11C1.2-11 1.8-9 1.8-7L1.8-3L10 3L10 5L1.8 2.5L1.4 7L4 9L4 10.5L0 9.4L-4 10.5L-4 9L-1.4 7L-1.8 2.5L-10 5L-10 3L-1.8-3L-1.8-7C-1.8-9-1.2-11 0-11Z';

export interface Route {
  from: LatLon;
  to: LatLon;
  /** From departure to arrival. */
  colours: readonly [Vec3, Vec3, Vec3];
}

/** A flight as it is drawn. */
export interface Flight {
  route: Route;
  /** How much of it has been flown, from 0 to 1. */
  flown: number;
  /** How visible it is, from 0 to 1. */
  fade: number;
}

export interface GlobeView {
  /** 0: nothing, 1: the globe hides the landscape. */
  fade: number;
  /** Centre of the Earth, in Earth radii: right, up, away from the viewer. */
  centre: Vec3;
  /** Place that faces the viewer. */
  facing: LatLon;
  /** Direction of the sun: right, up, away. */
  sun: Vec3;
  /** How visible the wire globe is. */
  grid: number;
  flights: readonly Flight[];
}

export interface Globe {
  /** Downloads its two maps; after a failure, can be called again for what is missing. */
  load(): Promise<void>;
  draw(view: GlobeView, screen: { width: number; height: number; ratio: number; lens: readonly number[]; view: Float32Array }, time: number): void;
}

const onSphere = ({ lat, lon }: LatLon): Vec3 => {
  const c = Math.cos(lat * RAD);
  return [c * Math.sin(lon * RAD), Math.sin(lat * RAD), c * Math.cos(lon * RAD)];
};

export function createGlobe(gl: WebGL2RenderingContext): Globe {
  const earth = createProgram(gl, screenVertex, globeFragment);
  const line = createProgram(gl, routeVertex, routeFragment, ['a_point']);
  const mark = createProgram(gl, markVertex, markFragment, ['a_corner']);
  const empty = gl.createVertexArray();

  const buffer = (data: Float32Array) => {
    const vertices = gl.createVertexArray();
    gl.bindVertexArray(vertices);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindVertexArray(null);
    return vertices;
  };
  const ribbon = buffer(new Float32Array(Array.from({ length: SEGMENTS + 1 }, (_, i) => [i / SEGMENTS, -1, i / SEGMENTS, 1]).flat()));
  const square = buffer(new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]));

  let night: WebGLTexture | null = null;
  let day: WebGLTexture | null = null;
  const plane = drawPlane(gl);

  let turn = new Float32Array(9);
  let centre: Vec3 = [0, 0, 4];
  let lens: readonly number[] = [1, 1, 0, 0];

  const setView = (view: GlobeView) => {
    const { lat, lon } = view.facing;
    const f = onSphere(view.facing);
    const east: Vec3 = [Math.cos(lon * RAD), 0, -Math.sin(lon * RAD)];
    const north: Vec3 = [-Math.sin(lat * RAD) * Math.sin(lon * RAD), Math.cos(lat * RAD), -Math.sin(lat * RAD) * Math.cos(lon * RAD)];
    turn = new Float32Array([...east, ...north, -f[0], -f[1], -f[2]]);
    centre = view.centre;
  };

  /** From the Earth to the eye, in radii. */
  const seenFrom = (p: Vec3): Vec3 => [0, 1, 2].map((axis) => p[0] * turn[axis * 3]! + p[1] * turn[axis * 3 + 1]! + p[2] * turn[axis * 3 + 2]! + centre[axis]!) as Vec3;
  const toScreen = (p: Vec3): [number, number] => [p[0] / p[2] / lens[0]! + lens[2]!, p[1] / p[2] / lens[1]! + lens[3]!];
  const visible = (p: Vec3) => {
    const length = Math.hypot(...p);
    const along = (p[0] * centre[0] + p[1] * centre[1] + p[2] * centre[2]) / length;
    const closest = Math.sqrt(Math.max(0, centre[0] ** 2 + centre[1] ** 2 + centre[2] ** 2 - along * along));
    return length < along + 1e-3 || closest > 0.999;
  };

  /** Point of a route, in radii from the centre of the Earth; same arch as in route.vert. */
  const onRoute = ({ from, to }: Route, t: number): Vec3 => {
    const [a, b] = [onSphere(from), onSphere(to)];
    const angle = Math.acos(Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2])));
    const p = angle < 0.001 ? 1 : Math.sin((1 - t) * angle) / Math.sin(angle);
    const q = angle < 0.001 ? 0 : Math.sin(t * angle) / Math.sin(angle);
    const up = 1.004 + Math.sin(t * Math.PI) * (0.01 + 0.05 * angle);
    return [0, 1, 2].map((i) => (a[i]! * p + b[i]! * q) * up) as Vec3;
  };

  return {
    async load() {
      const [dark, bright] = await Promise.allSettled([
        night ?? loadTexture(gl, nightPicture, { channels: 1, mipmaps: true, repeat: true }),
        day ?? loadTexture(gl, dayPicture, { channels: 3, mipmaps: true, repeat: true }),
      ]);
      if (dark.status === 'fulfilled') night = dark.value;
      if (bright.status === 'fulfilled') day = bright.value;
      if (!night || !day) throw new Error('A map of the globe is missing');
    },
    draw(view, screen, time) {
      if (!night || !day || view.fade <= 0) return;
      lens = screen.lens;
      setView(view);
      const size = [screen.width, screen.height];
      gl.disable(gl.DEPTH_TEST);
      gl.enable(gl.BLEND);
      gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE);

      earth.use();
      earth.set({ u_lens: lens, u_view: screen.view, u_centre: centre, u_turn: turn, u_sun: view.sun, u_fade: view.fade, u_time: time, u_grid: view.grid });
      earth.texture('u_night', night, 0);
      earth.texture('u_day', day, 1);
      gl.bindVertexArray(empty);
      gl.drawArrays(gl.TRIANGLES, 0, 3);

      line.use();
      const width = 2.2 * screen.ratio;
      line.set({ u_turn: turn, u_centre: centre, u_lens: lens, u_screen: size, u_width: width });
      gl.bindVertexArray(ribbon);
      const flights = view.flights.filter(({ flown, fade }) => flown > 0 && fade > 0);
      for (const { route, flown, fade } of flights) {
        line.set({ u_from: onSphere(route.from), u_to: onSphere(route.to), u_colours: route.colours.flat(), u_head: flown, u_fade: view.fade * fade });
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, (SEGMENTS + 1) * 2);
      }

      mark.use();
      mark.set({ u_screen: size });
      mark.texture('u_plane', plane, 0);
      gl.bindVertexArray(square);
      const draw = (at: [number, number], seen: number, half: number, angle: number, kind: number, colour: Vec3) => {
        mark.set({ u_place: [at[0], at[1], seen * view.fade], u_shape: [half * screen.ratio, angle, kind], u_colour: colour });
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      };
      for (const { route, flown: head, fade } of flights) {
        for (const [t, colour] of [[0, route.colours[0]], [1, route.colours[2]]] as const) {
          const p = seenFrom(onRoute(route, t));
          const shown = t === 0 ? Math.min(1, head * 12) : Math.max(0, head * 12 - 11);
          if (visible(p) && shown > 0) draw(toScreen(p), shown * fade, 7, 0, 0, colour);
        }
        if (head >= 1) continue;
        const p = seenFrom(onRoute(route, head));
        if (!visible(p)) continue;
        const [a, b] = [toScreen(seenFrom(onRoute(route, Math.max(0, head - 0.01)))), toScreen(seenFrom(onRoute(route, Math.min(1, head + 0.01))))];
        const angle = Math.atan2(-(b[0] - a[0]) * screen.width, (b[1] - a[1]) * screen.height);
        draw(toScreen(p), Math.min(1, head * 20, (1 - head) * 20) * fade, 13, angle, 1, [1, 1, 1]);
      }
      gl.disable(gl.BLEND);
    },
  };
}

/** The aircraft, as a texture: its shape is in the opacity. */
function drawPlane(gl: WebGL2RenderingContext): WebGLTexture {
  const size = 96;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const context = canvas.getContext('2d');
  const texture = gl.createTexture();
  if (!context || !texture) throw new Error('Canvas unavailable');
  context.translate(size / 2, size / 2);
  context.scale(size / 26, size / 26);
  context.fillStyle = '#fff';
  context.fill(new Path2D(PLANE));
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, canvas);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
  filter(gl, true, false);
  return texture;
}
