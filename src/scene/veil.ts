/** Darkens the picture behind the words that stand on it. */
import { createProgram } from './gl.ts';
import screenVertex from './shaders/screen.vert?raw';
import veilFragment from './shaders/veil.frag?raw';

export interface Veil {
  draw(strength: number, screen: { width: number; height: number }): void;
}

export function createVeil(gl: WebGL2RenderingContext): Veil {
  const night = createProgram(gl, screenVertex, veilFragment);
  const empty = gl.createVertexArray();
  return {
    draw(strength, { width, height }) {
      gl.disable(gl.DEPTH_TEST);
      gl.disable(gl.SCISSOR_TEST);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      night.use();
      night.set({ u_size: [width, height], u_strength: strength, u_corner: width > height ? 1 : 0 });
      gl.bindVertexArray(empty);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.disable(gl.BLEND);
    },
  };
}
