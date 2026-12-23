// Everything between the eye and the ground: sky, haze, clouds. Shared by the sky and the relief.
// Distances are in kilometres. x: along the route, y: up, z: away from the aircraft, to its left.
precision highp float;
precision highp sampler2D;

uniform vec3 u_eye;            // distance flown, altitude, distance to the left
uniform float u_time;
uniform float u_horizon;       // sine of the angle between the horizontal and the horizon (negative)
uniform vec3 u_sky[4];         // horizon, low, high, zenith
uniform vec3 u_sun;            // direction of the light in the sky
uniform vec3 u_sun_colour;
uniform vec2 u_sun_size;       // glow, disc
uniform vec3 u_light;          // on what faces the sun
uniform vec3 u_shade;          // on what does not
uniform vec3 u_haze;           // haze per km, height of the hazy layer (km), mist in the valleys
uniform vec4 u_deck;           // clouds: cover, base (km), top (km), softness
uniform vec3 u_cloud_light;
uniform vec3 u_cloud_shade;
uniform vec3 u_night;          // lights on the ground, stars, how grey the ground is
uniform sampler2D u_noise;
uniform int u_steps;           // how finely the clouds are read along a ray

const float EARTH = 7433.;     // radius with the usual refraction, km

float grain(vec2 pixel) { return fract(52.9829189 * fract(dot(pixel, vec2(.06711056, .00583715)))); }

vec2 hash2(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973));
  q += dot(q, q.yzx + 33.33);
  return fract((q.xx + q.yz) * q.zy);
}

vec3 screen(vec3 a, vec3 b) { return 1. - (1. - clamp(a, 0., 1.)) * (1. - clamp(b, 0., 1.)); }

/** Stars, drawn on the faces of a cube so that they are as dense everywhere. */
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

/** Colour of the sky alone. `lift` is the sine of the angle above the horizon. */
vec3 skyAt(vec3 ray, float lift) {
  float e = max(lift, 0.);
  vec3 c = mix(u_sky[0], u_sky[1], smoothstep(0., .085, e));
  c = mix(c, u_sky[2], smoothstep(.05, .27, e));
  c = mix(c, u_sky[3], smoothstep(.2, .72, e));
  // The glow of the sun, flattened along the horizon as it is through thick air.
  vec3 d = ray - u_sun;
  float round_ = length(d);
  float flat_ = length(d * vec3(.55, 1.9, .55));
  float glow = exp(-flat_ * 3.4) * .55 + exp(-round_ * 9.) * .5 + exp(-round_ * 30.) * .45;
  c = screen(c, u_sun_colour * glow * u_sun_size.x);
  c = mix(c, vec3(1., .985, .94), smoothstep(.0125, .0095, round_) * u_sun_size.y);
  return c;
}

/** How much haze lies between the eye and a point at `height`, `far` away. */
float hazeTo(float far, float height) {
  float top = exp(-u_eye.y / u_haze.y), bottom = exp(-max(height, 0.) / u_haze.y);
  float drop = u_eye.y - height;
  float layer = abs(drop) < .05 ? bottom : u_haze.y * (bottom - top) / drop;
  return 1. - exp(-far * u_haze.x * (1. + 12. * layer));
}

vec3 hazeColour(vec3 ray) {
  return skyAt(normalize(vec3(ray.x, u_horizon + .012, ray.z)), .012);
}

/** Broad shape of the clouds above a place. */
float shape(vec2 at, float blur) {
  vec2 p = at + vec2(u_time * .012, u_time * .004);
  return textureLod(u_noise, p / 190., blur - 2.).g * .52 + textureLod(u_noise, p / 64., blur - .3).r * .38;
}

/** Small billows, round in the three directions: two slices of the flat noise, blended with height. */
float billows(vec2 at, float up, float blur) {
  float slice = floor(up), next = up - slice;
  vec2 p = (at + vec2(u_time * .016, 0.)) / 27.;
  float a = textureLod(u_noise, p + slice * vec2(.37, .71), blur).b;
  float b = textureLod(u_noise, p + (slice + 1.) * vec2(.37, .71), blur).b;
  return mix(a, b, next * next * (3. - 2. * next));
}

/** From the noise to the height of the top, 0 (no cloud) to 1. */
float cover(float n) { return clamp((n - (1. - u_deck.x)) / max(u_deck.x, .001) * 1.25, 0., 1.); }

/** Clouds along a ray, up to `limit`. Colour is premultiplied by the opacity in alpha. */
vec4 march(vec3 ray, float limit, vec2 pixel) {
  if (u_deck.x < .02) return vec4(0.);
  // Height along the ray, with the curve of the Earth: h(t) = eye + a t + b t²
  float a = ray.y, b = (1. - ray.y * ray.y) / (2. * EARTH);
  float over = u_eye.y - u_deck.z, under = u_eye.y - u_deck.y;
  float inside = a * a - 4. * b * over;
  float from, to;
  if (over > 0.) {
    if (inside < 0. || a > 0.) return vec4(0.);
    float root = sqrt(inside);
    from = (-a - root) / (2. * b);
    float low = a * a - 4. * b * under;
    to = low < 0. ? (-a + root) / (2. * b) : (-a - sqrt(low)) / (2. * b);
  } else {
    from = 0.;
    to = a > 0. ? (-a + sqrt(inside)) / (2. * b) : a * a - 4. * b * under > 0. ? (-a - sqrt(a * a - 4. * b * under)) / (2. * b) : 90.;
  }
  to = min(to, limit);
  if (to <= from) return vec4(0.);
  to = min(to, from + 130.);
  float stride = (to - from) / float(u_steps);
  float t = from + stride * grain(pixel);
  float thickness = u_deck.z - u_deck.y;
  vec2 towardsSun = normalize(u_sun.xz + 1e-4);
  float forward = pow(max(dot(ray, u_sun), 0.), 8.);
  vec3 air = hazeColour(ray);
  vec3 colour = vec3(0.);
  float clear = 1.;
  for (int i = 0; i < u_steps; i++) {
    vec2 at = u_eye.xz + ray.xz * t;
    float h = (u_eye.y + a * t + b * t * t - u_deck.y) / thickness;
    // Far away a stride crosses many billows: read a blurred copy instead of a flickering one.
    float blur = log2(1. + stride * .7 + t * .006);
    float broad = shape(at, blur);
    // The ray sinks this much in one stride: the edge of a cloud is averaged over it, or few steps would show as dots.
    float sink = abs(a + 2. * b * t) * stride / thickness * .5;
    float top = cover(broad + .13);
    if (top > h - sink) {
      top = cover(broad + billows(at, h * thickness * 1.7, blur + 1.7) * .2);
    }
    float density = smoothstep(-sink, u_deck.w * (1. + t * .012) + sink, top - h) * smoothstep(-.02 - sink, .1 + sink, h);
    if (density > .004) {
      // Lit where the clouds get lower towards the sun; dark in the creases.
      float beside = cover(shape(at + towardsSun * 1.1, blur + .3) + .1);
      float beyond = cover(shape(at + towardsSun * 3.8, blur + 1.) + .1);
      float lit = clamp(.4 + (top - beside) * 1.9 + (top - beyond) * 1.5 + (h - .42) * 1.05, 0., 1.);
      float opacity = 1. - exp(-density * stride * (3.4 / thickness));
      vec3 c = mix(u_cloud_shade, u_cloud_light, lit * lit * (3. - 2. * lit));
      c = screen(c, u_sun_colour * forward * (1. - density * .55) * .55 * u_sun_size.x);
      c = mix(c, air, hazeTo(t * .62, u_deck.z));
      colour += c * opacity * clear;
      clear *= 1. - opacity;
      if (clear < .02) break;
    }
    t += stride;
  }
  return vec4(colour, 1. - clear);
}

/** The same, averaged over the four pixels that the graphics card works out together: four times smoother for free. */
vec4 clouds(vec3 ray, float limit, vec2 pixel) {
  vec4 deck = march(ray, limit, pixel);
  vec2 odd = step(.5, fract(pixel * .5));
  vec2 side = vec2(dFdx(odd.x), dFdy(odd.y)) * (.5 - odd);
  deck += dFdx(deck) * side.x;
  return deck + dFdy(deck) * side.y;
}

/** Water seen from above: the sky it reflects, and the glitter of the sun. */
vec3 waterAt(vec3 ray, vec2 at, float far) {
  float blur = log2(1. + far * .05);
  vec2 ripple = vec2(textureLod(u_noise, at / 9. + u_time * .0011, blur).g, textureLod(u_noise, at / 9.7 + .37 - u_time * .0009, blur).g) - .5;
  vec3 mirror = normalize(vec3(ray.x + ripple.x * .16, -ray.y, ray.z + ripple.y * .16));
  vec3 reflected = skyAt(mirror, mirror.y - u_horizon * .5);
  float glancing = pow(1. - clamp(-ray.y, 0., 1.), 5.);
  vec3 deep = mix(u_shade, u_sky[2], .45) * .42;
  vec3 c = mix(deep, reflected, .12 + .75 * glancing);
  float glitter = pow(max(dot(mirror, u_sun), 0.), 90.);
  return screen(c, u_sun_colour * glitter * .8 * u_sun_size.x);
}
