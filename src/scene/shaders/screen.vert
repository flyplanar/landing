#version 300 es
// One triangle that covers the screen, as far away as possible.
out vec2 v_uv;
void main() {
  vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  v_uv = p;
  gl_Position = vec4(p * 2. - 1., 1., 1.);
}
