#version 300 es
// One tile of noise, drawn once at start-up and repeated for ever.
// r: billows, g: soft fractal noise, b: small billows, a: streaks
precision highp float;
in vec2 v_uv;
out vec4 o_noise;

vec2 hash2(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973));
  q += dot(q, q.yzx + 33.33);
  return fract((q.xx + q.yz) * q.zy);
}

float cells(vec2 uv, float n) {
  vec2 p = uv * n, i = floor(p), f = fract(p);
  float nearest = 1.;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec2 o = vec2(x, y);
    vec2 d = o + hash2(mod(i + o, n) + n * 7.) - f;
    nearest = min(nearest, dot(d, d));
  }
  return 1. - sqrt(nearest);
}

float gradient(vec2 uv, vec2 n) {
  vec2 p = uv * n, i = floor(p), f = fract(p);
  vec2 u = f * f * f * (f * (f * 6. - 15.) + 10.);
  float v[4];
  for (int k = 0; k < 4; k++) {
    vec2 o = vec2(k & 1, k >> 1);
    float a = hash2(mod(i + o, n) + n * 3.).x * 6.2831853;
    v[k] = dot(vec2(cos(a), sin(a)), f - o);
  }
  return mix(mix(v[0], v[1], u.x), mix(v[2], v[3], u.x), u.y);
}

void main() {
  float billows = cells(v_uv, 7.) * .55 + cells(v_uv, 15.) * .28 + cells(v_uv, 31.) * .17;
  float small = cells(v_uv, 40.) * .6 + cells(v_uv, 83.) * .4;
  float soft = 0., weight = .5;
  for (float n = 4.; n < 200.; n *= 2.) { soft += gradient(v_uv, vec2(n)) * weight; weight *= .52; }
  float streaks = 0.; weight = .5;
  for (float n = 3.; n < 100.; n *= 2.) { streaks += gradient(v_uv + soft * .04, vec2(n, n * 5.)) * weight; weight *= .55; }
  o_noise = vec4(billows, .5 + soft * 1.15, small, .5 + streaks * 1.2);
}
