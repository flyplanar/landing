#version 300 es
// The Earth from space, drawn on the same screen-wide triangle as the sky.
precision highp float;
in vec2 v_uv;
out vec4 o_colour;
uniform vec4 u_lens;
uniform mat3 u_view;           // of the landscape, so that the stars stay where they were
uniform vec3 u_centre;         // of the Earth, in radii: right, up, away
uniform mat3 u_turn;           // from the screen to the Earth
uniform vec3 u_sun;            // direction of the sun: right, up, away
uniform float u_fade;
uniform float u_time;
uniform float u_grid;
uniform sampler2D u_night;
uniform sampler2D u_day;

const float PI = 3.14159265;

float grain(vec2 pixel) { return fract(52.9829189 * fract(dot(pixel, vec2(.06711056, .00583715)))); }

vec2 hash2(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973));
  q += dot(q, q.yzx + 33.33);
  return fract((q.xx + q.yz) * q.zy);
}

vec3 screen(vec3 a, vec3 b) { return 1. - (1. - clamp(a, 0., 1.)) * (1. - clamp(b, 0., 1.)); }

/** Same stars as over the landscape (air.glsl). */
float starsAt(vec3 ray) {
  vec3 size = abs(ray);
  float face = max(size.x, max(size.y, size.z));
  vec2 p = size.z == face ? ray.xy / face : size.y == face ? ray.xz / face + 7. : ray.zy / face + 13.;
  float pixel = length(fwidth(ray)) * .7 / face;
  float light = 0.;
  for (int k = 0; k < 2; k++) {
    float many = 30. + float(k) * 24.;
    vec2 q = p * many + float(k) * 17.3;
    vec2 r = hash2(floor(q)), s = hash2(floor(q) + 91.7);
    float magnitude = pow(s.x, 7.);
    float radius = pixel * many * mix(.75, 1.5, magnitude);
    float twinkle = .8 + .2 * sin(u_time * (1.2 + s.y * 2.4) + s.x * 60.);
    light += smoothstep(radius, radius * .2, length(fract(q) - .15 - r * .7)) * step(.55, s.y) * mix(.16, 1., magnitude) * twinkle;
  }
  return light;
}

void main() {
  vec2 ndc = v_uv * 2. - 1. - u_lens.zw;
  vec3 ray = normalize(vec3(ndc * u_lens.xy, 1.));
  float along = dot(ray, u_centre);
  float closest = sqrt(max(dot(u_centre, u_centre) - along * along, 0.));
  float pixel = max(fwidth(closest), 1e-5);
  float cover = along > 0. ? clamp((1. - closest) / pixel + .5, 0., 1.) : 0.;

  vec3 space = mix(vec3(.012, .024, .066), vec3(.02, .045, .11), smoothstep(1.9, 1., closest));
  vec3 c = space + starsAt(u_view * ray) * (1. - cover);

  // The thin air seen edge-on, brighter on the side of the sun.
  vec3 edge = normalize(ray * along - u_centre);
  float side = dot(edge, u_sun);
  float air = exp(-max(closest - 1., 0.) * 21.) * (.34 + .9 * smoothstep(-.25, .9, side));
  float halo = exp(-max(closest - 1., 0.) * 4.6) * (.1 + .3 * smoothstep(-.2, 1., side));
  vec3 blue = mix(vec3(.16, .42, .95), vec3(.5, .78, 1.), smoothstep(.2, 1., side));
  c = screen(c, blue * (air + halo) * step(0., along));

  if (cover > 0.) {
    vec3 n = normalize(ray * (along - sqrt(max(1. - closest * closest, 0.))) - u_centre);
    vec3 e = u_turn * n;
    vec2 at = vec2(atan(e.x, e.z) / (2. * PI) + .5, .5 - asin(clamp(e.y, -1., 1.)) / PI);
    float spread = length(fwidth(n)) * .5;
    float level = log2(max(spread * 4096. / (2. * PI), 1.));
    float lamps = textureLod(u_night, at, level).r;
    float glow = textureLod(u_night, at, level + 3.5).r;
    vec3 day = textureLod(u_day, at, max(level - 1., 0.)).rgb;
    float land = smoothstep(-.02, .05, day.g + day.r - day.b * 1.28);

    float up = dot(n, u_sun);
    float lit = smoothstep(-.1, .28, up);
    vec3 dark = mix(vec3(.018, .042, .105), vec3(.05, .094, .19) + day * .06, land);
    dark += vec3(1., .74, .4) * pow(lamps, 1.25) * 1.7 + vec3(1., .5, .18) * glow * .34;

    // The wire globe of the icon.
    vec2 lines = vec2(at.x * 24., at.y * 12.);
    float turn = max(sqrt(1. - e.y * e.y), .05);
    vec2 width_ = vec2(spread * 24. / (2. * PI) / turn, spread * 12. / PI) * 1.25;
    vec2 near = abs(fract(lines - .5) - .5);
    float wire = max(smoothstep(width_.x, 0., near.x) * smoothstep(.12, .3, turn), smoothstep(width_.y, 0., near.y));
    dark = screen(dark, vec3(.3, .55, 1.) * wire * u_grid);

    vec3 bright = pow(day, vec3(.82)) * 1.12;
    vec3 surface = mix(dark, bright, lit);
    surface = screen(surface, vec3(1., .45, .2) * exp(-pow((up - .02) / .055, 2.)) * .13);
    float rim = pow(1. - clamp(dot(n, -ray), 0., 1.), 3.2);
    surface = screen(surface, blue * rim * (.42 + .75 * smoothstep(-.3, .8, up)));
    c = mix(c, surface, cover);
  }

  // The sun itself, when it comes out from behind the Earth.
  float apart = length(ray - u_sun);
  float hidden = smoothstep(.995, 1.012, closest) + step(along, 0.);
  vec3 sun = vec3(1., .38, .27) * exp(-apart * 4.2) * .6 + vec3(1., .7, .36) * exp(-apart * 14.) * .85 + vec3(1., .95, .86) * smoothstep(.034, .022, apart) * 1.6;
  c = screen(c, sun * clamp(hidden, 0., 1.) * step(0., u_sun.z));
  o_colour = vec4(c + (grain(gl_FragCoord.xy) - .5) / 160., u_fade);
}
