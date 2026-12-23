#version 300 es
precision highp float;
precision highp sampler2D;
in vec2 a_cell;
uniform mat4 u_clip;           // from a position relative to the eye to the screen
uniform vec3 u_eye;
uniform vec3 u_sun;
uniform vec4 u_band;           // first km along, first km to the left, length, depth
uniform float u_until;         // where the strip stops along the route
uniform float u_lit_above;     // the last light only reaches summits above this height (km)
uniform vec3 u_strip;          // first row (km to the left), km between two points, left edge of the view (slope)
uniform float u_gain;          // how much heights are stretched
uniform sampler2D u_relief;
out vec3 v_ray;                // from the eye to the ground
out vec2 v_place;
out vec2 v_uv;
out float v_height;
out float v_sunlit;

const float EARTH = 7433.;

float heightAt(vec2 place) {
  float v = textureLod(u_relief, (place - u_band.xy) / u_band.zw, 0.).r;
  return 4.81 * v * v * u_gain;
}

void main() {
  // Rows start at the edge of the view, but always on whole cells of the ground: summits never shimmer.
  float left = u_strip.x + a_cell.y * u_strip.y;
  float start = floor((u_eye.x + left * u_strip.z) / u_strip.y) - 2.;
  vec2 place = clamp(vec2((start + a_cell.x) * u_strip.y, left), u_band.xy, vec2(u_until, u_band.y + u_band.w));
  float h = heightAt(place);
  vec2 away = place - u_eye.xz;
  v_place = place;
  v_uv = (place - u_band.xy) / u_band.zw;
  v_height = h;
  v_ray = vec3(away.x, h - dot(away, away) / (2. * EARTH) - u_eye.y, away.y);

  // Mountains in front of the sun: walk towards it and keep the worst obstacle.
  float blocked = 0.;
  vec2 direction = normalize(u_sun.xz + 1e-5);
  float climb = u_sun.y / max(length(u_sun.xz), .05);
  float t = .55;
  for (int i = 0; i < SHADOW_STEPS; i++) {
    float over = heightAt(place + direction * t) - h - climb * t;
    blocked = max(blocked, over / (.09 + t * .055));
    t *= 1.62;
  }
  v_sunlit = (1. - clamp(blocked, 0., 1.)) * smoothstep(-.45, .35, h / u_gain - u_lit_above);
  gl_Position = u_clip * vec4(v_ray, 1.);
}
