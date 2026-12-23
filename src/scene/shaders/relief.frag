in vec3 v_ray;
in vec2 v_place;
in vec2 v_uv;
in float v_height;
in float v_sunlit;
out vec4 o_colour;
uniform float u_gain;
uniform vec4 u_ground_look;    // colour kept from space, brightness, snow line (km), snow
uniform float u_strength;      // of the direct light
uniform sampler2D u_slopes;
uniform sampler2D u_ground;
uniform sampler2D u_surface;

void main() {
  float far = length(v_ray);
  vec3 ray = v_ray / far;

  float row = clamp(v_uv.y, .001, .999) * .5;
  vec2 slope = vec2(texture(u_slopes, vec2(v_uv.x, row)).r, texture(u_slopes, vec2(v_uv.x, row + .5)).r) * 2. - 1.;
  slope *= 1.1 * u_gain;

  // Rock has more detail than the maps: roughen what is steep and close.
  float steep = length(slope);
  float near = 1. - smoothstep(14., 95., far);
  vec3 rough = textureLod(u_noise, v_place / 3.1, 0.).rgb - .5;
  vec3 fine = textureLod(u_noise, v_place / 1.07 + .4, 0.).gbr - .5;
  slope += (rough.gb * .8 + fine.xy * .7) * near * smoothstep(.12, 1.3, steep) * 1.25;
  vec3 normal = normalize(vec3(-slope.x, 1., -slope.y));

  vec3 photo = texture(u_ground, v_uv).rgb;
  vec2 surface = texture(u_surface, v_uv).rg;
  float grey = dot(photo, vec3(.3, .55, .15));
  float altitude = v_height / u_gain;
  vec3 painted = mix(vec3(.35, .36, .26), vec3(.16, .195, .16), smoothstep(.35, 1., altitude));
  painted = mix(painted, vec3(.36, .34, .27), smoothstep(1.7, 2.2, altitude + rough.r * .5));
  painted = mix(painted, vec3(.37, .35, .36), clamp(smoothstep(2., 2.7, altitude + rough.g * .6) + smoothstep(.7, 1.5, steep) * .8, 0., 1.));
  painted *= .5 + grey * 1.6;
  vec3 ground = mix(painted, photo * 1.5, u_ground_look.x) * u_ground_look.y;
  // Snow holds on gentle slopes first, and wind and rock keep the steepest faces bare.
  float cold = altitude - u_ground_look.z + rough.g * 1.1 + fine.x * .5 + (grey - .3) * 1.3;
  float snow = smoothstep(-.35, .55, cold - max(steep - .55, 0.) * mix(1.5, .5, smoothstep(.6, 2., cold))) * u_ground_look.w;
  ground = mix(ground, vec3(.93, .96, 1.), snow);
  ground = mix(ground, vec3(dot(ground, vec3(.3, .55, .15))), u_night.z);

  float facing = max(dot(normal, u_sun), 0.);
  float open = .5 + .5 * normal.y;
  vec3 c = ground * (u_shade * open + u_light * facing * v_sunlit * u_strength);
  c = c * (1. + c * .12) / (1. + c * .28);

  float wet = smoothstep(.35, .7, surface.g);
  if (wet > 0.) c = mix(c, waterAt(ray, v_place, far), wet);

  if (u_night.x > .01) {
    float land = 1. - wet;
    float lamps = surface.r, halo = textureLod(u_surface, v_uv, 3.).r;
    // The picture has one value every 300 m. Points are drawn inside it, finer and finer as they
    // come closer, so that a town is always made of small lights. They gather along its streets.
    float spread = max(length(fwidth(v_place)), 1e-4);
    float street = 1. - abs(textureLod(u_noise, v_place / 5.3, 0.).r * 2. - 1.);
    float avenue = 1. - abs(textureLod(u_noise, v_place.yx / 11. + .3, 0.).g * 2. - 1.);
    float busy = clamp(lamps * (.34 + 1.1 * pow(street, 9.) + .9 * pow(avenue, 11.)), 0., 1.);
    float light = 0., drawn = 0.;
    for (int k = 0; k < 5; k++) {
      float size = .021 * pow(2.2, float(k));
      float pixels = size / spread;
      float seen = smoothstep(1.7, 2.8, pixels) * (1. - smoothstep(5.2, 9., pixels));
      if (seen <= 0.) continue;
      vec2 cell = v_place / size + float(k) * 7.7, r = hash2(floor(cell) + float(k) * 41.);
      float bright = step(1. - busy * 1.1, r.x) * mix(.4, 1.9, r.y * r.y * r.y);
      light += smoothstep(.3, .04, length(fract(cell) - .22 - hash2(r * 91.) * .56)) * bright * seen;
      drawn += seen;
    }
    light = mix(busy * lamps * .8, light * 1.5, clamp(drawn, 0., 1.)) * land;
    vec3 warm = mix(vec3(1., .58, .24), vec3(1., .84, .6), smoothstep(.2, .95, busy));
    c = screen(c, (warm * light + vec3(1., .46, .17) * (halo * halo * .2 + busy * busy * .26) * mix(.45, 1., land)) * u_night.x);
  }

  float veil = hazeTo(far, v_height);
  float mist = u_haze.z * exp(-v_height / (.42 * u_gain)) * (.35 + .9 * textureLod(u_noise, v_place / 64. + u_time * .0004, 1.).g);
  veil = 1. - (1. - veil) * (1. - clamp(mist, 0., .94));
  c = mix(c, hazeColour(ray), veil);

  vec4 deck = clouds(ray, far, gl_FragCoord.xy);
  c = c * (1. - deck.a) + deck.rgb;
  o_colour = vec4(c + (grain(gl_FragCoord.xy) - .5) / 160., 1.);
}
