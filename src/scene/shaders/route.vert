#version 300 es
// A ribbon above the Earth, from one airport to another.
precision highp float;
in vec2 a_point;               // how far along, from 0 to 1, then side: -1 or 1
uniform vec3 u_from;
uniform vec3 u_to;
uniform mat3 u_turn;
uniform vec3 u_centre;
uniform vec4 u_lens;
uniform vec2 u_screen;         // size in pixels
uniform float u_width;         // of the line, in pixels
out float v_along;
out float v_side;
out float v_seen;

vec3 place(float t) {
  float angle = acos(clamp(dot(u_from, u_to), -1., 1.));
  vec3 p = angle < .001 ? u_from : (sin((1. - t) * angle) * u_from + sin(t * angle) * u_to) / sin(angle);
  return transpose(u_turn) * (p * (1.004 + sin(t * 3.14159265) * (.01 + .05 * angle))) + u_centre;
}

vec4 clip(vec3 p) { return vec4(p.xy / u_lens.xy + u_lens.zw * p.z, 0., p.z); }

void main() {
  float t = a_point.x;
  vec3 here = place(t), next = place(min(t + .004, 1.)), back = place(max(t - .004, 0.));
  vec4 p = clip(here), a = clip(back), b = clip(next);
  vec2 direction = normalize((b.xy / b.w - a.xy / a.w) * u_screen + 1e-6);
  p.xy += vec2(-direction.y, direction.x) * a_point.y * (u_width + 2.) / u_screen * p.w;
  gl_Position = p;
  v_along = t;
  v_side = a_point.y * (u_width + 2.) * .5;
  // Hidden once the line of sight has gone through the Earth.
  vec3 ray = normalize(here);
  float along = dot(ray, u_centre);
  float closest = sqrt(max(dot(u_centre, u_centre) - along * along, 0.));
  v_seen = length(here) < along ? 1. : smoothstep(.985, 1.005, closest);
}
