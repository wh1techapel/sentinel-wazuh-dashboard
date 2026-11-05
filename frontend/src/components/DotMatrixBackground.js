import React, { useEffect, useRef } from 'react';

/* Latar titik-titik animasi untuk halaman login.
   Diadaptasi dari template "modern-login-signup" (shader dot-matrix yang sama),
   tetapi dijalankan langsung dengan WebGL2 — tanpa Three.js — dan memakai warna
   palet SENTINEL (biru di atas navy). Titik muncul menyebar perlahan dari tengah
   layar dan mencapai sudut dalam `spread` detik (sama di layar kecil maupun
   besar), lalu berkedip acak setiap ±5 detik. Bila WebGL2 tidak tersedia, latar navy
   polos tetap tampil. */

const VERT = `#version 300 es
precision mediump float;
in vec2 position;
uniform vec2 u_resolution;
out vec2 fragCoord;
void main() {
  gl_Position = vec4(position, 0.0, 1.0);
  fragCoord = (position + 1.0) * 0.5 * u_resolution;
  fragCoord.y = u_resolution.y - fragCoord.y;
}`;

const FRAG = `#version 300 es
precision mediump float;
in vec2 fragCoord;
uniform float u_time;
uniform float u_opacities[10];
uniform vec3 u_colors[6];
uniform float u_total_size;
uniform float u_dot_size;
uniform vec2 u_resolution;
uniform float u_intensity;
uniform float u_speed;
out vec4 fragColor;

float PHI = 1.61803398874989484820459;
float random(vec2 xy) {
  return fract(tan(distance(xy * PHI, xy) * 0.5) * xy.x);
}

void main() {
  vec2 st = fragCoord.xy;
  st.x -= abs(floor((mod(u_resolution.x, u_total_size) - u_dot_size) * 0.5));
  st.y -= abs(floor((mod(u_resolution.y, u_total_size) - u_dot_size) * 0.5));

  float opacity = step(0.0, st.x) * step(0.0, st.y);
  vec2 st2 = vec2(int(st.x / u_total_size), int(st.y / u_total_size));

  float frequency = 5.0;
  float show_offset = random(st2);
  float rand = random(st2 * floor((u_time / frequency) + show_offset + frequency));
  opacity *= u_opacities[int(rand * 10.0)];
  opacity *= 1.0 - step(u_dot_size / u_total_size, fract(st.x / u_total_size));
  opacity *= 1.0 - step(u_dot_size / u_total_size, fract(st.y / u_total_size));

  vec3 color = u_colors[int(show_offset * 6.0)];

  vec2 center_grid = u_resolution / 2.0 / u_total_size;
  float dist_from_center = distance(center_grid, st2);
  float timing_offset_intro = dist_from_center * 0.01 + (random(st2) * 0.15);
  opacity *= step(timing_offset_intro, u_time * u_speed);
  opacity *= clamp((1.0 - step(timing_offset_intro + 0.1, u_time * u_speed)) * 1.25, 1.0, 1.25);

  opacity *= u_intensity;
  fragColor = vec4(color * opacity, opacity);
}`;

const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
// Campuran warna palet: lebih banyak biru #4988C4, sebagian biru es #BDE8F5.
const COLORS = ['#4988C4', '#4988C4', '#3A76B6', '#4988C4', '#BDE8F5', '#BDE8F5'].flatMap(hex);
const OPACITIES = [0.3, 0.3, 0.3, 0.5, 0.5, 0.5, 0.8, 0.8, 0.8, 1.0];

function compile(gl, type, src) {
  const s = gl.createShader(type);
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
    console.warn('DotMatrixBackground shader:', gl.getShaderInfoLog(s));
    gl.deleteShader(s);
    return null;
  }
  return s;
}

const TOTAL_SIZE = 20.0;

/* spread: lama sebaran intro sampai sudut layar, dalam detik. Template asli
   memakai laju tetap (±0,4 dtk di layar 1080p); 3 dtk sejalan dengan intro
   perisai + logo yang selesai saat form muncul. */
export default function DotMatrixBackground({ intensity = 0.8, spread = 3.0, className = '' }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const gl = canvas && canvas.getContext('webgl2', { alpha: true, antialias: false, premultipliedAlpha: true });
    if (!gl) return undefined;

    const vs = compile(gl, gl.VERTEX_SHADER, VERT);
    const fs = compile(gl, gl.FRAGMENT_SHADER, FRAG);
    if (!vs || !fs) return undefined;
    const prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return undefined;
    gl.useProgram(prog);

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, 'position');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    const u = (name) => gl.getUniformLocation(prog, name);
    gl.uniform1fv(u('u_opacities'), OPACITIES);
    gl.uniform3fv(u('u_colors'), COLORS);
    gl.uniform1f(u('u_total_size'), TOTAL_SIZE);
    gl.uniform1f(u('u_dot_size'), 6.0);
    gl.uniform1f(u('u_intensity'), intensity);
    const uTime = u('u_time');
    const uRes = u('u_resolution');
    const uSpeed = u('u_speed');

    const resize = () => {
      const dpr = window.devicePixelRatio || 1;
      canvas.width = Math.round(window.innerWidth * dpr);
      canvas.height = Math.round(window.innerHeight * dpr);
      gl.viewport(0, 0, canvas.width, canvas.height);
      // Sama seperti template: grid dihitung pada resolusi 2x ukuran layar.
      gl.uniform2f(uRes, window.innerWidth * 2, window.innerHeight * 2);
      // Jeda terlama di shader = jarak sel sudut ke tengah * 0,01 + acak 0,15.
      const corner = Math.hypot(window.innerWidth, window.innerHeight) / TOTAL_SIZE;
      gl.uniform1f(uSpeed, (corner * 0.01 + 0.15) / spread);
    };
    resize();
    window.addEventListener('resize', resize);

    const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let raf = 0;
    const start = performance.now();
    const draw = (now) => {
      gl.uniform1f(uTime, reduce ? 30.0 : (now - start) / 1000);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
      if (!reduce) raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      gl.deleteBuffer(buf);
      gl.deleteProgram(prog);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
    };
  }, [intensity, spread]);

  return <canvas ref={canvasRef} className={`dot-matrix-bg ${className}`} aria-hidden="true" />;
}
