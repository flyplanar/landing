in vec2 v_uv;
out vec4 o_colour;
uniform mat3 u_view;           // columns: right, up, forward
uniform vec4 u_lens;           // half width and half height at distance 1, then the shift of the centre

void main() {
  vec2 ndc = v_uv * 2. - 1. - u_lens.zw;
  vec3 ray = normalize(u_view * vec3(ndc * u_lens.xy, 1.));
  float lift = ray.y - u_horizon;
  vec3 c;
  float limit = 1e4;
  if (lift > 0.) {
    c = skyAt(ray, lift);
    // Thin ice clouds, higher than the aircraft.
    float reach = 1. / max(lift + .06, .02);
    float streaks = textureLod(u_noise, vec2(ray.x * reach * .06 + u_eye.x * .0006, ray.z * reach * .016) + .13, 1.2).a;
    float cirrus = smoothstep(.5, .86, streaks) * smoothstep(.02, .16, lift) * (1. - u_night.x);
    c = mix(c, screen(c, u_cloud_light * .5), cirrus * .34);
    if (u_night.y > .01) c += starsAt(ray) * u_night.y * smoothstep(.0, .22, lift);
  } else {
    // Beyond the relief that was baked there is only sea and haze.
    float b = (1. - ray.y * ray.y) / (2. * EARTH);
    float inside = ray.y * ray.y - 4. * b * u_eye.y;
    limit = inside > 0. ? (-ray.y - sqrt(inside)) / (2. * b) : 500.;
    c = mix(waterAt(ray, u_eye.xz + ray.xz * limit, limit), hazeColour(ray), hazeTo(limit, 0.));
  }
  vec4 deck = clouds(ray, limit, gl_FragCoord.xy);
  c = c * (1. - deck.a) + deck.rgb;
  o_colour = vec4(c + (grain(gl_FragCoord.xy) - .5) / 160., 1.);
}
