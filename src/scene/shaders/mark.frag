#version 300 es
precision highp float;
in vec2 v_at;
out vec4 o_colour;
uniform vec3 u_place;
uniform vec3 u_shape;
uniform vec3 u_colour;
uniform sampler2D u_plane;
void main() {
  if (u_shape.z > .5) {
    float plane = texture(u_plane, v_at * .5 + .5).a;
    o_colour = vec4(u_colour, plane * u_place.z);
    return;
  }
  float d = length(v_at) * u_shape.x, r = u_shape.x * .5;
  float dot_ = clamp(r - d + .5, 0., 1.);
  float ring = clamp(r * .58 - d + .5, 0., 1.);
  o_colour = vec4(mix(u_colour, vec3(1.), ring), dot_ * u_place.z);
}
