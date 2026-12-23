/** Reads the average colour of the top of the picture, without making the picture wait. */

export type Colour = readonly [number, number, number];

export interface TopReader {
  /** To call right after drawing. */
  ask(width: number, height: number): void;
  /** The colour, once the graphics card has sent it. */
  answer(): Colour | null;
}

export function createTopReader(gl: WebGL2RenderingContext): TopReader {
  const buffer = gl.createBuffer();
  let pending: { fence: WebGLSync; width: number } | null = null;

  return {
    ask(width, height) {
      if (pending) return;
      gl.bindBuffer(gl.PIXEL_PACK_BUFFER, buffer);
      gl.bufferData(gl.PIXEL_PACK_BUFFER, width * 4, gl.STREAM_READ);
      gl.readPixels(0, height - 1, width, 1, gl.RGBA, gl.UNSIGNED_BYTE, 0);
      gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
      const fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      if (fence) pending = { fence, width };
    },
    answer() {
      if (!pending || gl.getSyncParameter(pending.fence, gl.SYNC_STATUS) !== gl.SIGNALED) return null;
      const { fence, width } = pending;
      pending = null;
      gl.deleteSync(fence);
      const pixels = new Uint8Array(width * 4);
      gl.bindBuffer(gl.PIXEL_PACK_BUFFER, buffer);
      gl.getBufferSubData(gl.PIXEL_PACK_BUFFER, 0, pixels);
      gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
      const average = (level: number) => {
        let sum = 0;
        for (let i = level; i < pixels.length; i += 4) sum += pixels[i]!;
        return Math.round(sum / width);
      };
      return [average(0), average(1), average(2)];
    },
  };
}
