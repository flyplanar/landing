#version 300 es
// The night that comes in from the side of the words, to keep them readable.
precision highp float;
out vec4 o_colour;
uniform vec2 u_size;       // pixels
uniform float u_strength;  // 0 to 1
uniform float u_corner;    // 1 from the bottom left corner, 0 from the whole bottom

const vec3 NIGHT = vec3(6., 13., 34.) / 255.;

float grain(vec2 pixel) { return fract(52.9829189 * fract(dot(pixel, vec2(.06711056, .00583715)))); }

void main() {
  vec2 p = gl_FragCoord.xy / u_size;
  float near = u_corner > .5 ? 1. - length(p / vec2(1.2, .95)) / .62 : 1. - p.y / .66;
  float a = .66 * u_strength * clamp(near, 0., 1.);
  o_colour = vec4(NIGHT * a + (grain(gl_FragCoord.xy) - .5) / 255. * step(.001, a), a);
}
