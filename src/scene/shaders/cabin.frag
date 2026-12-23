#version 300 es
// The cabin wall around the window, seen from the seat. Lengths are in half widths of the window,
// measured from its middle, so everything stays sharp however close the eye gets.
precision highp float;
out vec4 o_colour;
uniform vec3 u_window;     // middle (pixels, from the bottom left) and half width (pixels)
uniform float u_blind;     // 0 up, 1 down
uniform vec3 u_low;        // the light outside, near the horizon
uniform vec3 u_high;       // and above
uniform vec3 u_sun;        // colour of the sun, black when it is not in front
uniform vec2 u_from;       // where the sun is from the middle of the window
uniform float u_blur;      // the frame goes out of focus as the eye gets closer
uniform float u_glow;      // how much of the light reaches the cabin
uniform float u_ceiling;   // top of the screen, pixels

const float TALL = 1.42;   // height over width, as in the app
const float ROUND = .92;
const float REVEAL = .3;   // depth of the frame between the wall and the glass
const vec3 CABIN = vec3(20., 27., 46.) / 255.; // the background of the page itself

float window(vec2 p) {
  vec2 q = abs(p) - vec2(1., TALL) + ROUND;
  return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - ROUND;
}

float grain(vec2 pixel) { return fract(52.9829189 * fract(dot(pixel, vec2(.06711056, .00583715)))); }

void over(inout vec4 o, vec3 colour, float a) { o = vec4(colour * a, a) + o * (1. - a); }

void main() {
  vec2 p = (gl_FragCoord.xy - u_window.xy) / u_window.z;
  float soft = max(1.1 / u_window.z, u_blur);
  float d = window(p);
  vec2 n = vec2(window(p + vec2(.01, 0.)) - window(p - vec2(.01, 0.)), window(p + vec2(0., .01)) - window(p - vec2(0., .01)));
  n /= max(length(n), 1e-4);
  float open = (1. - u_blind) * u_glow;
  vec4 o = vec4(0.);

  // The panes: a darker edge, a faint reflection, and the breather hole with its frost.
  over(o, vec3(.02, .03, .07), .62 * exp(min(d + .02, 0.) * 13.));
  over(o, vec3(1.), .055 * smoothstep(.5, .0, abs(p.x * .8 + p.y * .5 - .35)) * smoothstep(-1.4, .6, p.y));
  vec2 h = p - vec2(0., .3 - TALL);
  float r = length(h);
  float needles = .55 + .45 * sin(atan(h.y, h.x) * 11. + sin(atan(h.y, h.x) * 5.) * 2.);
  over(o, vec3(.94, .97, 1.), .3 * exp(-r * r * 95.) * mix(1., needles, smoothstep(.02, .12, r)));
  over(o, vec3(.05, .07, .12), .8 * smoothstep(.024 + soft, .024 - soft, r));

  // The blind slides in front of the glass. Light leaks through it and under its lip.
  float lip = mix(TALL - .1, -TALL - .02, u_blind);
  float down = smoothstep(-soft, soft, p.y - lip);
  float rib = fract((p.y - lip - .19) * 6.2);
  float slats = smoothstep(.19 - soft, .19 + soft, p.y - lip);
  float shade = mix(1., .8 + .2 * smoothstep(0., .55, rib) - .34 * smoothstep(.88, 1., rib), slats);
  vec3 blind = mix(vec3(.4, .45, .56), vec3(.56, .6, .7), smoothstep(-1.4, 1.4, p.y)) * mix(1.12, .8, slats) * shade;
  blind = blind * (.4 + .3 * u_low) + u_low * (.1 + .16 * exp(-max(p.y - lip, 0.) * 5.)) * u_glow;
  float grip = max(abs(p.x) - .2, 0.);
  float slot = length(vec2(grip, p.y - lip - .1)) - .032;
  blind *= mix(.45, 1., smoothstep(-soft, soft, slot));
  blind *= 1. - .55 * exp(min(d, 0.) * 9.);
  over(o, blind, down);
  over(o, u_low * 1.1, .55 * u_glow * exp(-abs(p.y - lip) * 70.) * step(.02, u_blind));

  // The seal, then the reveal: light plastic that catches the sky on its sill and the sun on its side.
  float t = clamp(d / REVEAL, 0., 1.);
  float sill = max(-n.y, 0.), soffit = max(n.y, 0.);
  float facing = max(dot(n, -normalize(u_from)), 0.);
  vec3 light = u_high * (.3 + .5 * sill) + u_low * (.22 + .5 * soffit + .3 * sill) + u_sun * facing * facing * .85;
  vec3 plastic = vec3(.74, .76, .83) * (.115 + light * open * mix(.92, .2, pow(t, .7)));
  plastic *= mix(1., .82, smoothstep(.55, 1., t));
  plastic += (u_low * .5 + .5) * open * .14 * smoothstep(.05, 0., abs(t - .94)) * (.35 + .65 * sill);
  over(o, vec3(.022, .032, .06) + light * open * .06, smoothstep(-.05 - soft, -.05 + soft, d));
  over(o, plastic, smoothstep(-soft, soft, d));

  // The wall, warmed by what comes in.
  float away = max(d - REVEAL, 0.);
  vec3 wall = mix(vec3(.055, .072, .122), vec3(.098, .126, .2), smoothstep(-4., 3.5, p.y - abs(p.x) * .22));
  wall += (u_low * vec3(.5, .42, .4) + u_sun * .16) * open * (exp(-away * 2.1) * .3 + exp(-away * .55) * .13);
  // The page goes on above the picture, under the clock of a phone: both meet without an edge.
  wall = mix(CABIN, wall, smoothstep(0., .6, (u_ceiling - gl_FragCoord.y) / u_window.z));
  wall *= 1. - .5 * exp(-away * 26.);
  over(o, wall, smoothstep(REVEAL - soft, REVEAL + soft, d));

  o.rgb += (grain(gl_FragCoord.xy) - .5) / 255. * o.a;
  o_colour = o;
}
