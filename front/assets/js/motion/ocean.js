// =====================================================
// MOTION/OCEAN.JS
// The "living" background: a field of ~16k glowing points that rolls
// like an ocean swell behind every page. Written against raw WebGL —
// no Three.js — because the whole effect is one draw call and one
// small shader, and a 700 KB library for that would cost more load
// time than the entire rest of the site.
//
// How it works, in one breath: a flat grid of points is uploaded once;
// the vertex shader lifts each point with a few overlapping sine
// waves (time + scroll + mouse feed the phases) and projects it
// through a simple perspective camera; the fragment shader turns each
// point into a soft disc tinted from the site's purple to lavender by
// wave height. Additive blending makes overlapping points glow.
//
// Accessibility / performance:
//   - prefers-reduced-motion: draws one still frame and never animates
//   - pauses while the tab is hidden
//   - device-pixel-ratio capped at 1.5; fewer points on small screens
//   - if WebGL isn't available the page simply has its flat background
// =====================================================

(function ocean() {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const canvas = document.createElement('canvas');
  canvas.className = 'ocean-bg';
  canvas.setAttribute('aria-hidden', 'true');

  const gl = canvas.getContext('webgl', { antialias: false, alpha: true, premultipliedAlpha: false });
  if (!gl) return; // no WebGL: keep the plain background

  document.body.prepend(canvas);

  const VERT = `
    attribute vec2 aGrid;
    uniform float uTime;
    uniform float uScroll;
    uniform float uAspect;
    uniform vec2  uMouse;
    uniform float uPointScale;
    varying float vHeight;
    varying float vFade;

    void main() {
      float x = aGrid.x * 7.0;
      float z = aGrid.y * 7.0;
      float t = uTime * 0.55;

      // Three overlapping swells. Scroll shifts the long diagonal wave,
      // so scrolling the page visibly "pushes" the water.
      float h = sin(x * 0.85 + t) * 0.22
              + sin(z * 1.25 + t * 1.35) * 0.18
              + sin((x + z) * 0.55 - t * 0.8 + uScroll * 4.0) * 0.30
              + sin(length(vec2(x - uMouse.x * 3.0, z)) * 1.6 - t * 2.0) * 0.06;

      vec3 p = vec3(x, h, z);

      // Camera: slightly above the water, drifting with the mouse and
      // tilting down a little as the page scrolls.
      vec3 cam = vec3(uMouse.x * 0.8, 1.7 + uMouse.y * 0.25, 7.2);
      vec3 v = p - cam;
      // Positive pitch tilts the view down onto the water; the horizon
      // sits just above the middle of the screen.
      float pitch = 0.18 + uScroll * 0.10;
      float c = cos(pitch), s = sin(pitch);
      v = vec3(v.x, v.y * c - v.z * s, v.y * s + v.z * c);

      float depth = -v.z;
      float focal = 1.9;
      gl_Position = vec4(v.x * focal / uAspect, v.y * focal - 0.35, 0.0, depth);
      gl_PointSize = clamp(uPointScale / depth, 1.5, 9.0);

      vHeight = h;
      vFade = smoothstep(15.0, 3.5, depth) * smoothstep(0.8, 2.6, depth);
    }
  `;

  const FRAG = `
    precision mediump float;
    uniform float uOpacity;
    varying float vHeight;
    varying float vFade;

    void main() {
      float d = length(gl_PointCoord - 0.5);
      float disc = smoothstep(0.5, 0.05, d);
      vec3 purple   = vec3(0.635, 0.349, 1.0);   // #a259ff, the site's accent
      vec3 lavender = vec3(0.88, 0.80, 1.0);
      vec3 color = mix(purple, lavender, smoothstep(-0.35, 0.55, vHeight));
      gl_FragColor = vec4(color, disc * vFade * uOpacity);
    }
  `;

  function compile(type, src) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, src);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      console.warn('ocean shader:', gl.getShaderInfoLog(shader));
      return null;
    }
    return shader;
  }

  const vs = compile(gl.VERTEX_SHADER, VERT);
  const fs = compile(gl.FRAGMENT_SHADER, FRAG);
  if (!vs || !fs) { canvas.remove(); return; }

  const program = gl.createProgram();
  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) { canvas.remove(); return; }
  gl.useProgram(program);

  // Grid of points in [-1, 1] x [-1, 1]. Fewer on phones.
  const small = window.innerWidth < 768;
  const cols = small ? 110 : 200;
  const rows = small ? 60 : 82;
  const grid = new Float32Array(cols * rows * 2);
  let i = 0;
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      grid[i++] = (c / (cols - 1)) * 2 - 1;
      grid[i++] = (r / (rows - 1)) * 2 - 1;
    }
  }
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, grid, gl.STATIC_DRAW);
  const aGrid = gl.getAttribLocation(program, 'aGrid');
  gl.enableVertexAttribArray(aGrid);
  gl.vertexAttribPointer(aGrid, 2, gl.FLOAT, false, 0, 0);

  const u = (name) => gl.getUniformLocation(program, name);
  const uTime = u('uTime');
  const uScroll = u('uScroll');
  const uAspect = u('uAspect');
  const uMouse = u('uMouse');
  const uPointScale = u('uPointScale');
  const uOpacity = u('uOpacity');

  gl.enable(gl.BLEND);
  gl.blendFunc(gl.SRC_ALPHA, gl.ONE); // additive: overlapping points glow
  gl.clearColor(0, 0, 0, 0);
  gl.uniform1f(uOpacity, small ? 0.7 : 0.85);

  let dpr = 1;
  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const w = window.innerWidth;
    const h = window.innerHeight;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform1f(uAspect, w / h);
    gl.uniform1f(uPointScale, 26.0 * dpr * Math.min(1.2, Math.max(0.8, w / 1280)));
  }
  resize();
  window.addEventListener('resize', resize);

  // Mouse and scroll are eased toward their targets each frame, so the
  // water reacts smoothly instead of snapping.
  const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
  window.addEventListener('pointermove', (e) => {
    mouse.tx = (e.clientX / window.innerWidth) * 2 - 1;
    mouse.ty = (e.clientY / window.innerHeight) * 2 - 1;
  }, { passive: true });

  let scroll = 0;
  const scrollTarget = () => {
    const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    return window.scrollY / max;
  };

  function draw(time) {
    mouse.x += (mouse.tx - mouse.x) * 0.04;
    mouse.y += (mouse.ty - mouse.y) * 0.04;
    scroll += (scrollTarget() - scroll) * 0.08;

    gl.uniform1f(uTime, time / 1000);
    gl.uniform1f(uScroll, scroll);
    gl.uniform2f(uMouse, mouse.x, mouse.y);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.POINTS, 0, cols * rows);
  }

  if (reduceMotion) {
    draw(0); // one still frame: the art, without the motion
    window.addEventListener('resize', () => draw(0));
    return;
  }

  let rafId = 0;
  function loop(time) {
    draw(time);
    rafId = requestAnimationFrame(loop);
  }
  rafId = requestAnimationFrame(loop);

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      cancelAnimationFrame(rafId);
    } else {
      rafId = requestAnimationFrame(loop);
    }
  });
})();
