/** The few WebGL2 helpers the scene needs. */

export type Uniform = number | readonly number[] | Float32Array;

export interface Program {
  use(): void;
  set(values: Readonly<Record<string, Uniform>>): void;
  /** Binds a texture to a sampler of this program. */
  texture(name: string, texture: WebGLTexture, unit: number): void;
}

function compile(gl: WebGL2RenderingContext, type: number, source: string): WebGLShader {
  const shader = gl.createShader(type);
  if (!shader) throw new Error('WebGL context lost');
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  return shader;
}

export function createProgram(gl: WebGL2RenderingContext, vertex: string, fragment: string, attributes: readonly string[] = []): Program {
  const program = gl.createProgram();
  if (!program) throw new Error('WebGL context lost');
  const shaders = [compile(gl, gl.VERTEX_SHADER, vertex), compile(gl, gl.FRAGMENT_SHADER, fragment)];
  for (const shader of shaders) gl.attachShader(program, shader);
  attributes.forEach((name, index) => gl.bindAttribLocation(program, index, name));
  gl.linkProgram(program);

  let kinds: Map<string, { location: WebGLUniformLocation; type: number }> | null = null;
  /** Asking for the link status waits for the compiler, so it is only done at first use. */
  const uniforms = () => {
    if (kinds) return kinds;
    if (!gl.getProgramParameter(program, gl.LINK_STATUS) && !gl.isContextLost()) {
      const logs = shaders.map((shader) => gl.getShaderInfoLog(shader)).filter(Boolean);
      throw new Error([gl.getProgramInfoLog(program), ...logs].join('\n'));
    }
    kinds = new Map();
    const count = gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS) as number;
    for (let i = 0; i < count; i++) {
      const info = gl.getActiveUniform(program, i);
      const location = info && gl.getUniformLocation(program, info.name);
      if (info && location) kinds.set(info.name.replace('[0]', ''), { location, type: info.type });
    }
    return kinds;
  };

  return {
    use: () => gl.useProgram(program),
    set(values) {
      for (const [name, value] of Object.entries(values)) {
        const uniform = uniforms().get(name);
        if (!uniform) continue;
        const { location, type } = uniform;
        if (type === gl.INT) gl.uniform1i(location, value as number);
        else if (typeof value === 'number') gl.uniform1f(location, value);
        else if (type === gl.FLOAT_MAT4) gl.uniformMatrix4fv(location, false, value as Float32Array);
        else if (type === gl.FLOAT_MAT3) gl.uniformMatrix3fv(location, false, value as Float32Array);
        else if (type === gl.FLOAT_VEC2) gl.uniform2fv(location, value as Float32Array);
        else if (type === gl.FLOAT_VEC3) gl.uniform3fv(location, value as Float32Array);
        else if (type === gl.FLOAT_VEC4) gl.uniform4fv(location, value as Float32Array);
        else gl.uniform1fv(location, value as Float32Array);
      }
    },
    texture(name, texture, unit) {
      const uniform = uniforms().get(name);
      if (!uniform) return;
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.uniform1i(uniform.location, unit);
    },
  };
}

export interface TextureOptions {
  channels: 1 | 3;
  mipmaps?: boolean;
  repeat?: boolean;
}

/** What a weak network drops is asked for twice more. */
async function download(url: string, tries = 3): Promise<Blob> {
  try {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`${url}: HTTP ${response.status}`);
    return await response.blob();
  } catch (error) {
    if (tries === 1) throw error;
    await new Promise((resolve) => setTimeout(resolve, 1500));
    return download(url, tries - 1);
  }
}

/** Downloads a picture and sends it to the GPU, byte for byte: these are measurements, not photos. */
export async function loadTexture(gl: WebGL2RenderingContext, url: string, { channels, mipmaps = false, repeat = false }: TextureOptions): Promise<WebGLTexture> {
  const bitmap = await createImageBitmap(await download(url), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
  const texture = gl.createTexture();
  if (!texture) throw new Error('WebGL context lost');
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
  gl.texImage2D(gl.TEXTURE_2D, 0, channels === 1 ? gl.R8 : gl.RGB8, channels === 1 ? gl.RED : gl.RGB, gl.UNSIGNED_BYTE, bitmap);
  bitmap.close();
  filter(gl, mipmaps, repeat);
  return texture;
}

/** Sampling of the texture bound right now. */
export function filter(gl: WebGL2RenderingContext, mipmaps: boolean, repeat: boolean): void {
  const wrap = repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE;
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mipmaps ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
  if (!mipmaps) return;
  gl.generateMipmap(gl.TEXTURE_2D);
  const anisotropy = gl.getExtension('EXT_texture_filter_anisotropic');
  if (anisotropy) gl.texParameterf(gl.TEXTURE_2D, anisotropy.TEXTURE_MAX_ANISOTROPY_EXT, 8);
}
