#version 300 es
precision highp float;
in float v_along;
in float v_side;
in float v_seen;
out vec4 o_colour;
uniform vec3 u_colours[3];
uniform float u_head;          // how much of the route has been flown
uniform float u_width;
uniform float u_fade;

void main() {
  vec3 c = v_along < .5 ? mix(u_colours[0], u_colours[1], v_along * 2.) : mix(u_colours[1], u_colours[2], v_along * 2. - 1.);
  float line = clamp((u_width * .5 - abs(v_side)) + .5, 0., 1.);
  float flown = smoothstep(u_head + .002, u_head - .002, v_along);
  float ahead = .22 * step(v_along, .9999);
  o_colour = vec4(c, line * mix(ahead, 1., flown) * v_seen * u_fade * smoothstep(0., .02, u_head));
}
