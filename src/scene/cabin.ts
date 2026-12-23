/** The aircraft window and its blind, drawn over the landscape. */
import { createProgram } from './gl.ts';
import type { Look, Vec3 } from './looks.ts';
import cabinFragment from './shaders/cabin.frag?raw';
import screenVertex from './shaders/screen.vert?raw';

/** Height over width of the glass, as on the first screen of the app. */
export const WINDOW_RATIO = 1.42;
/** Depth of the frame around the glass, in half widths. */
export const FRAME = 0.3;

export interface CabinView {
  /** Middle of the window and half its width, in pixels from the top left. */
  x: number;
  y: number;
  half: number;
  /** 0 up, 1 down. */
  blind: number;
  /** 0 on the seat, 1 with the nose on the glass. */
  through: number;
}

export interface Cabin {
  draw(view: CabinView, look: Look, screen: { width: number; height: number }, sun: readonly [number, number] | null): void;
}

export function createCabin(gl: WebGL2RenderingContext): Cabin {
  const wall = createProgram(gl, screenVertex, cabinFragment);
  const empty = gl.createVertexArray();
  const dark: Vec3 = [0, 0, 0];

  return {
    draw(view, look, screen, sun) {
      const from = sun ? [sun[0] * screen.width / 2 - (view.x - screen.width / 2), sun[1] * screen.height / 2 + (view.y - screen.height / 2)] : [0, 1];
      gl.disable(gl.DEPTH_TEST);
      gl.disable(gl.SCISSOR_TEST);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      wall.use();
      wall.set({
        u_window: [view.x, screen.height - view.y, view.half],
        u_blind: view.blind,
        u_low: look.sky[0],
        u_high: look.sky[2],
        u_sun: sun ? look.sunColour : dark,
        u_from: from,
        u_blur: view.through * view.through * 0.05,
        u_glow: 1,
        u_ceiling: screen.height,
      });
      gl.bindVertexArray(empty);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.disable(gl.BLEND);
    },
  };
}
