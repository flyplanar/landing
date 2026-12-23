#version 300 es
// Airports, and the aircraft at the head of a route: a square facing the screen.
precision highp float;
in vec2 a_corner;
uniform vec3 u_place;          // on screen: x and y from -1 to 1, then how visible it is
uniform vec3 u_shape;          // half size in pixels, angle, kind (0 airport, 1 aircraft)
uniform vec2 u_screen;
out vec2 v_at;
void main() {
  float c = cos(u_shape.y), s = sin(u_shape.y);
  v_at = a_corner;
  gl_Position = vec4(u_place.xy + mat2(c, s, -s, c) * a_corner * u_shape.x * 2. / u_screen, 0., 1.);
}
