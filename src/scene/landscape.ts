/**
 * The view from the left window between Paris and Nice: real relief, real light.
 *
 * Positions are (distance flown, altitude, distance to the left), in kilometres. The mesh is laid
 * along the route, in three strips that get coarser with distance, and drawn from near to far so
 * that what is hidden costs nothing.
 */
import closeGround from '../assets/terrain/close-ground.webp?url';
import closeRelief from '../assets/terrain/close-relief.webp?url';
import closeSlopes from '../assets/terrain/close-slopes.webp?url';
import closeSurface from '../assets/terrain/close-surface.webp?url';
import nearGround from '../assets/terrain/near-ground.webp?url';
import nearRelief from '../assets/terrain/near-relief.webp?url';
import nearSlopes from '../assets/terrain/near-slopes.webp?url';
import nearSurface from '../assets/terrain/near-surface.webp?url';
import farGround from '../assets/terrain/far-ground.webp?url';
import farRelief from '../assets/terrain/far-relief.webp?url';
import farSlopes from '../assets/terrain/far-slopes.webp?url';
import farSurface from '../assets/terrain/far-surface.webp?url';
import { createProgram, filter, loadTexture, type Program } from './gl.ts';
import type { Look, Vec3 } from './looks.ts';
import air from './shaders/air.glsl?raw';
import noiseFragment from './shaders/noise.frag?raw';
import reliefFragment from './shaders/relief.frag?raw';
import reliefVertex from './shaders/relief.vert?raw';
import screenVertex from './shaders/screen.vert?raw';
import skyFragment from './shaders/sky.frag?raw';

/** Heights are stretched, as on a relief map: at 11 km up, true mountains look flat. */
export const GAIN = 1.55;
const EARTH_KM = 7433;
const RAD = Math.PI / 180;
/** The furthest the camera looks towards the nose, degrees: on a wide screen, and on one held upright. */
const MAX_YAW = { wide: 24, upright: 32 };

export interface Camera {
  /** Kilometres flown since Paris, on the great circle to Nice. */
  along: number;
  altitude: number;
  /** Degrees. Yaw is towards the nose of the aircraft, pitch is up, roll is left wing down. */
  yaw: number;
  pitch: number;
  roll: number;
  /** Vertical field of view of a landscape screen, degrees. */
  fov: number;
  /** Where the centre of the view lands on the screen, from -1 to 1. */
  shift: readonly [number, number];
}

interface Strip {
  band: Band;
  left: readonly [number, number];
  step: number;
  /** Where the strip stops along the route, when a sharper one takes over. */
  until?: number;
}

interface Band {
  along: readonly [number, number];
  left: readonly [number, number];
  textures?: { relief: WebGLTexture; slopes: WebGLTexture; ground: WebGLTexture; surface: WebGLTexture };
}

interface Mesh {
  vertices: WebGLVertexArrayObject;
  buffers: readonly WebGLBuffer[];
  count: number;
}

export interface Landscape {
  /** Resolves when the relief can be drawn. */
  ready: Promise<void>;
  resize(width: number, height: number): void;
  /** A scissor limits the drawing to a rectangle: x, y, width, height, in pixels from the bottom left. */
  draw(camera: Camera, look: Look, time: number, scissor?: readonly [number, number, number, number]): void;
  /** Turns the camera without drawing anything. */
  look(camera: Camera): void;
  /** Screen position, from -1 to 1, of a direction; z is negative when it is behind. */
  towards(ray: Vec3): Vec3;
  /** Lens and axes of the last camera, for what is drawn over the landscape. */
  lens(): readonly number[];
  view(): Float32Array;
  /** Screen position, from -1 to 1, of a place seen by the last camera; z is its distance (km), negative when behind. */
  project(along: number, heightKm: number, left: number): Vec3;
}

export function createLandscape(gl: WebGL2RenderingContext, detail: 'high' | 'low'): Landscape {
  const close: Band = { along: [424, 712], left: [5, 45] };
  const near: Band = { along: [300, 800], left: [10, 112] };
  const far: Band = { along: [140, 960], left: [108, 372] };
  const [fine, medium, coarse] = detail === 'high' ? [0.15, 0.3, 0.9] : [0.2, 0.4, 1.2];
  const strips: Strip[] = [
    { band: close, left: [5, 45], step: fine },
    { band: near, left: [10, 45], step: medium, until: close.along[0] + 0.2 },
    { band: near, left: [44.6, 112], step: medium },
    { band: far, left: [111, 371], step: coarse },
  ];

  const defines = '#version 300 es\n';
  const steps = detail === 'high' ? 18 : 11;
  const sky = createProgram(gl, screenVertex, `${defines}${air}\n${skyFragment}`);
  const relief = createProgram(gl, reliefVertex.replace('#version 300 es', `#version 300 es\n#define SHADOW_STEPS ${detail === 'high' ? 9 : 6}`), `${defines}${air}\n${reliefFragment}`, ['a_cell']);
  const noise = drawNoise(gl);
  const empty = gl.createVertexArray();
  let meshes: Mesh[] = [];
  let width = 1;
  let height = 1;
  /** What the meshes were built for: half the width of the view, and which way the screen is held. */
  let built = { half: 0, upright: false };
  let basis = new Float32Array(9);
  let eye: Vec3 = [0, 11, 0];
  let lens: [number, number, number, number] = [1, 1, 0, 0];

  const load = async (band: Band, urls: readonly [string, string, string, string]) => {
    const [reliefMap, slopes, ground, surface] = await Promise.all([
      loadTexture(gl, urls[0], { channels: 1 }),
      loadTexture(gl, urls[1], { channels: 1, mipmaps: true }),
      loadTexture(gl, urls[2], { channels: 3, mipmaps: true }),
      loadTexture(gl, urls[3], { channels: 3, mipmaps: true }),
    ]);
    band.textures = { relief: reliefMap, slopes, ground, surface };
  };
  const ready = Promise.all([
    load(close, [closeRelief, closeSlopes, closeGround, closeSurface]),
    load(near, [nearRelief, nearSlopes, nearGround, nearSurface]),
    load(far, [farRelief, farSlopes, farGround, farSurface]),
  ]).then(() => undefined);

  /** Meshes wide enough for this screen, however far the eye turns towards the nose. */
  const build = () => {
    for (const { vertices, buffers } of meshes) {
      gl.deleteVertexArray(vertices);
      for (const buffer of buffers) gl.deleteBuffer(buffer);
    }
    const half = Math.atan(built.half * 1.06);
    const yaw = (built.upright ? MAX_YAW.upright : MAX_YAW.wide) * RAD;
    // On the widest windows the view reaches the horizon of a flat map: there is an end to it.
    const spread = Math.tan(Math.min(yaw + half, 80 * RAD)) - Math.tan(yaw - half);
    meshes = strips.map(({ left, step }) => grid(gl, Math.ceil((left[1] * spread) / step) + 6, Math.ceil((left[1] - left[0]) / step)));
  };

  const setCamera = (camera: Camera) => {
    const portrait = height > width;
    // A phone held upright shows a tall, narrow slice of the same view.
    const half = Math.tan((camera.fov * RAD) / 2) * (portrait ? Math.min(1.75, Math.sqrt(height / width)) : 1);
    const wanted = half * (width / height);
    lens = [wanted, half, camera.shift[0], camera.shift[1]];
    if (portrait !== built.upright || wanted > built.half || wanted < built.half * 0.7) {
      // With some room, so that a whole zoom only takes a few meshes.
      built = { half: wanted * 1.1, upright: portrait };
      build();
    }
    const [sy, cy] = [Math.sin(camera.yaw * RAD), Math.cos(camera.yaw * RAD)];
    const [sp, cp] = [Math.sin(camera.pitch * RAD), Math.cos(camera.pitch * RAD)];
    const [sr, cr] = [Math.sin(camera.roll * RAD), Math.cos(camera.roll * RAD)];
    const right0: Vec3 = [cy, 0, -sy];
    const up0: Vec3 = [-sy * sp, cp, -cy * sp];
    basis = new Float32Array([
      ...right0.map((v, i) => v * cr + up0[i]! * sr),
      ...right0.map((v, i) => -v * sr + up0[i]! * cr),
      sy * cp, sp, cy * cp,
    ]);
    eye = [camera.along, camera.altitude, 0];
  };

  /** Where the left edge of the view meets the ground, as a slope: looking down opens it towards the bottom. */
  const leftEdge = ({ yaw, pitch, roll }: Camera) => {
    const [p, r] = [pitch * RAD, Math.abs(roll) * RAD];
    const across = lens[0] * (1 + lens[2]) * Math.cos(r) + lens[1] * Math.sin(r);
    const down = lens[1] * (1 + lens[3]) * Math.cos(r) + lens[0] * Math.sin(r);
    const open = Math.atan2(across, Math.max(Math.min(Math.cos(p), Math.cos(p) + Math.sin(p) * down), 0.2));
    return Math.tan(Math.max(yaw * RAD - open, -1.4)) - 0.02;
  };

  /** Clip matrix for positions relative to the eye. */
  const clip = () => {
    const [n, f] = [3, 900];
    const a = (f + n) / (f - n);
    const b = (-2 * f * n) / (f - n);
    const m = new Float32Array(16);
    for (let axis = 0; axis < 3; axis++) {
      const r = basis[axis]!;
      const u = basis[3 + axis]!;
      const w = basis[6 + axis]!;
      m[axis * 4] = r / lens[0] + w * lens[2];
      m[axis * 4 + 1] = u / lens[1] + w * lens[3];
      m[axis * 4 + 2] = w * a;
      m[axis * 4 + 3] = w;
    }
    m[14] = b;
    return m;
  };

  /** `share` is the part of the screen that is drawn: a small one leaves time for finer clouds. */
  const shared = (look: Look, time: number, share: number) => ({
    u_eye: eye, u_time: time, u_steps: Math.round(steps * Math.min(2, Math.max(1, 0.7 / share))),
    u_horizon: -Math.sin(Math.acos(EARTH_KM / (EARTH_KM + eye[1]))),
    u_sky: look.sky.flat(), u_sun: direction(look.sun), u_sun_colour: look.sunColour, u_sun_size: [look.glow, look.disc],
    u_light: look.light, u_shade: look.shade, u_haze: [look.haze, look.hazeTop, look.mist],
    u_deck: [look.cover, look.cloudBase, look.cloudTop, look.softness], u_cloud_light: look.cloudLight, u_cloud_shade: look.cloudShade,
    u_night: [look.night, look.stars, look.grey],
  });

  return {
    ready,
    resize(w, h) {
      width = Math.max(1, w);
      height = Math.max(1, h);
    },
    draw(camera, look, time, scissor) {
      setCamera(camera);
      if (scissor) {
        gl.enable(gl.SCISSOR_TEST);
        gl.scissor(...scissor);
      } else {
        gl.disable(gl.SCISSOR_TEST);
      }
      gl.enable(gl.DEPTH_TEST);
      gl.depthFunc(gl.LEQUAL);
      gl.disable(gl.BLEND);
      gl.clear(gl.DEPTH_BUFFER_BIT);
      const uniforms = shared(look, time, scissor ? (scissor[2] * scissor[3]) / (width * height) : 1);

      if (close.textures && near.textures && far.textures) {
        relief.use();
        relief.set({ ...uniforms, u_clip: clip(), u_gain: GAIN, u_ground_look: [look.colour, look.brightness, look.snowLine, look.snow], u_strength: look.strength, u_lit_above: look.litAbove });
        relief.texture('u_noise', noise, 0);
        const edge = leftEdge(camera);
        strips.forEach(({ band, left, step, until = band.along[1] }, index) => {
          const mesh = meshes[index]!;
          const maps = band.textures!;
          relief.texture('u_relief', maps.relief, 1);
          relief.texture('u_slopes', maps.slopes, 2);
          relief.texture('u_ground', maps.ground, 3);
          relief.texture('u_surface', maps.surface, 4);
          relief.set({
            u_until: until,
            u_band: [band.along[0], band.left[0], band.along[1] - band.along[0], band.left[1] - band.left[0]],
            u_strip: [left[0], step, edge],
          });
          gl.bindVertexArray(mesh.vertices);
          gl.drawElements(gl.TRIANGLES, mesh.count, gl.UNSIGNED_INT, 0);
        });
      }

      sky.use();
      sky.set({ ...uniforms, u_view: basis, u_lens: lens });
      sky.texture('u_noise', noise, 0);
      gl.bindVertexArray(empty);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    look: setCamera,
    towards(ray) {
      const at = (o: number) => ray[0] * basis[o]! + ray[1] * basis[o + 1]! + ray[2] * basis[o + 2]!;
      const w = at(6);
      return [at(0) / w / lens[0] + lens[2], at(3) / w / lens[1] + lens[3], w];
    },
    lens: () => lens,
    view: () => basis,
    project(along, heightKm, left) {
      const dx = along - eye[0];
      const p: Vec3 = [dx, heightKm * GAIN - (dx * dx + left * left) / (2 * EARTH_KM) - eye[1], left - eye[2]];
      const at = (o: number) => p[0] * basis[o]! + p[1] * basis[o + 1]! + p[2] * basis[o + 2]!;
      const w = at(6);
      return [at(0) / w / lens[0] + lens[2], at(3) / w / lens[1] + lens[3], w];
    },
  };
}

/** Direction of the sun: azimuth from the middle of the window towards the nose, then elevation. */
export function direction([azimuth, elevation]: readonly [number, number]): Vec3 {
  const e = elevation * RAD;
  const a = azimuth * RAD;
  return [Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)];
}

/** Flat grid of cells, nearest rows first. */
function grid(gl: WebGL2RenderingContext, columns: number, rows: number): Mesh {
  const cells = new Uint16Array((columns + 1) * (rows + 1) * 2);
  for (let r = 0, i = 0; r <= rows; r++) for (let c = 0; c <= columns; c++) {
    cells[i++] = c;
    cells[i++] = r;
  }
  const indices = new Uint32Array(columns * rows * 6);
  for (let r = 0, i = 0; r < rows; r++) for (let c = 0; c < columns; c++) {
    const a = r * (columns + 1) + c;
    const b = a + columns + 1;
    indices[i++] = a;
    indices[i++] = b;
    indices[i++] = a + 1;
    indices[i++] = a + 1;
    indices[i++] = b;
    indices[i++] = b + 1;
  }
  const vertices = gl.createVertexArray();
  const [corners, triangles] = [gl.createBuffer(), gl.createBuffer()];
  if (!vertices || !corners || !triangles) throw new Error('WebGL context lost');
  gl.bindVertexArray(vertices);
  gl.bindBuffer(gl.ARRAY_BUFFER, corners);
  gl.bufferData(gl.ARRAY_BUFFER, cells, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.UNSIGNED_SHORT, false, 0, 0);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, triangles);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);
  gl.bindVertexArray(null);
  return { vertices, buffers: [corners, triangles], count: indices.length };
}

function drawNoise(gl: WebGL2RenderingContext): WebGLTexture {
  const size = 512;
  const texture = gl.createTexture();
  const target = gl.createFramebuffer();
  const vertices = gl.createVertexArray();
  if (!texture) throw new Error('WebGL context lost');
  const program: Program = createProgram(gl, screenVertex, noiseFragment);
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, size, size, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
  gl.bindFramebuffer(gl.FRAMEBUFFER, target);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
  gl.viewport(0, 0, size, size);
  gl.disable(gl.DEPTH_TEST);
  gl.bindVertexArray(vertices);
  program.use();
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  gl.deleteFramebuffer(target);
  gl.bindTexture(gl.TEXTURE_2D, texture);
  filter(gl, true, true);
  return texture;
}
