/* The moving background of Studio's opening screen: GhostFibers from React Bits (https://reactbits.dev, by David Haz; MIT +
   Commons Clause), rewritten without React for the one look Billy picked (Dec 30): black fibers with grey folds, drawn as ink on the light page
   (its light mode; as light on a dark page, black fibers can't be seen). What that look doesn't use was left out: the bloom,
   dashes and lines, tips, parting on hover, and colour gradients.
   fibers() -> { el, run(on), settle(), lost } or null when the browser can't draw it; the page behind it is then simply plain. */
const LOOK = { line: [129 / 255, 129 / 255, 129 / 255], layers: 3, twist: 1.2, threads: 72, waves: 1.05, volume: .75, spread: 1.5, rotation: -19, perspective: .47,
  speed: .075, roll: -.4725, flow: .095,   // set by Billy on the tuning bench, Dec 31 (with the opacity in start.css)
   dof: 1.05, particles: .7, sparkle: .5, vignette: .3, grain: .06 };
const MAX_DIM = 2400, INTRO = 2.6, CAMERA = 7.5, FOV = .56, LENGTH = 24, DOTS = 260;
const PLACES = [[0, 0, 0, 0], [1.9, -4.6, -.08, 2.4], [-1.05, 2, .12, 4.1]], GAINS = [1, .5, .55];
const f = n => n.toFixed(5), clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const BLUR = 22 * clamp(Math.sqrt(56000 / (LOOK.threads * DOTS * LOOK.layers)), .45, 1);

const HEAD = `#version 300 es
precision highp float;
`;
const HASH = `float hash11(float n) { return fract(sin(n * 91.3458) * 47453.5453); }
`;
const DOT_V = `${HEAD}${HASH}
uniform float uTime, uRoll, uRibbon, uScale, uGain, uDpr, uFlow, uFocus, uIntro;
uniform mat3 uOrient;
uniform mat4 uViewProj;
uniform vec4 uPlace, uPulse;
uniform vec2 uViewport;
out vec2 vLocal;
out float vRadius;
out vec3 vLight;
const float WIDTH = ${f(.62 * LOOK.spread)}, VOLUME = ${f(LOOK.volume)}, WAVES = ${f(LOOK.waves)}, DOTS = ${f(DOTS)};

vec3 centerLocal(float s) {
  float ph = uPlace.w, x = s * ${f(LENGTH)};
  float y = WAVES * (0.52 * sin(x * 0.43 + uTime * 0.31 + ph) + 0.26 * sin(x * 0.79 - uTime * 0.23 + 1.3 + ph * 0.7)) + uPlace.x + x * uPlace.z;
  float z = WAVES * 0.65 * sin(x * 0.33 + uTime * 0.19 + 0.7 + ph * 1.3) + uPlace.y;
  return vec3(x, y, z);
}
vec3 ribbonPoint(float s, float v, float n, float layer, out vec3 normal) {
  vec3 c0 = centerLocal(s), tangent = normalize(centerLocal(s + 0.004) - c0), up = vec3(0.0, 1.0, 0.0);
  vec3 n0 = normalize(up - tangent * dot(up, tangent)), b0 = cross(tangent, n0);
  float x = s * ${f(LENGTH)};
  float th = ${f(LOOK.twist * .483)} * x + uRoll + uPlace.w * 0.6 + layer * VOLUME * 0.42 + 0.5 * sin(x * 0.26 + uTime * 0.27 + uPlace.w);
  vec3 across = cos(th) * n0 + sin(th) * b0, sheet = -sin(th) * n0 + cos(th) * b0;
  float halfWidth = WIDTH * (0.78 + 0.22 * cos(s * 3.14159));
  normal = uOrient * sheet;
  return uOrient * ((c0 + across * v * halfWidth + sheet * (n + layer * VOLUME * 0.16) * halfWidth) * uScale);
}
vec3 project(vec3 world) {
  vec4 clip = uViewProj * vec4(world, 1.0);
  return vec3((clip.xy / clip.w * 0.5 + 0.5) * uViewport, clip.w);
}
void main() {
  int fiber = gl_InstanceID / ${DOTS}, bead = gl_InstanceID - fiber * ${DOTS};
  float fi = float(fiber), fk = float(bead);
  float seed = hash11(fi * 1.731 + uRibbon * 17.0);
  float s = fract((fk + uFlow + seed * DOTS) / DOTS) - 0.5;
  float layer = mod(fi, 3.0) - 1.0, slot = floor(fi / 3.0), perLayer = ${f(Math.max(Math.floor(LOOK.threads / 3), 1))};
  float v = ((slot + 0.5) / perLayer) * 2.0 - 1.0 + (hash11(fi * 3.113 + 4.0) - 0.5) * (1.6 / perLayer) + layer * 0.12 / perLayer;
  float depthOffset = (hash11(fi * 7.919 + 2.0) - 0.5) * 0.12 * (0.35 + 6.0 * s * s);
  vec3 normal, nextNormal;
  vec3 world = ribbonPoint(s, v, depthOffset, layer, normal), nextWorld = ribbonPoint(s + 1.0 / DOTS, v, depthOffset, layer, nextNormal);
  vec3 p0 = project(world), p1 = project(nextWorld);
  float depth = p0.z;

  float baseRadius = max(0.8 * uDpr * ${f(CAMERA)} / max(depth, 0.1), 0.45);
  float coc = min(${f(LOOK.dof)} * abs(1.0 - uFocus / max(depth, 0.1)) * uViewport.y * 0.035, ${f(BLUR)} * uDpr);
  float radius = baseRadius + coc, spill = max(10.0 * uDpr, baseRadius);
  float energy = pow(baseRadius / min(radius, spill), 1.25) * pow(min(1.0, spill / radius), 2.0);

  float facing = abs(dot(normalize(normal), normalize(vec3(0.0, 0.0, ${f(CAMERA)}) - world)));
  float focalPx = uViewport.y * ${f(1 / (2 * Math.tan(FOV / 2)))} / max(depth, 0.1);
  float widthPx = 2.0 * WIDTH * uScale * focalPx;
  float stack = (widthPx * facing + 2.0 * baseRadius) / (widthPx + 2.0 * baseRadius);
  float trail = (length(p1.xy - p0.xy) + 2.0 * baseRadius) / (length(nextWorld - world) * focalPx + 2.0 * baseRadius);
  float crowd = sqrt(clamp(stack * trail, 0.002, 1.0));
  float fold = pow(1.0 - facing, 6.0);
  float endFade = smoothstep(0.5, 0.4, abs(s)) * smoothstep(1.6, 4.2, depth);
  float appear = smoothstep(0.0, 0.12, uIntro * 1.3 - (s + 0.5) - seed * 0.12);
  float phase = hash11(fi * 13.7 + fk * 0.917 + uRibbon * 3.0);
  float twinkle = pow(max(sin(uTime * (1.2 + 2.6 * phase) * 3.0 + phase * 61.0), 0.0), 36.0) * ${f(LOOK.sparkle)};
  float gap = abs(s - uPulse.x) - uPulse.y * 0.42;
  float pulse = uPulse.z * exp(-gap * gap / 0.0018) * (abs(uPulse.w - uRibbon) < 0.5 ? 1.0 : 0.35);
  float strength = mix(0.45, 1.0, hash11(fi * 5.37 + 1.0)) * mix(1.0, 0.72, abs(layer) * VOLUME);
  float intensity = energy * crowd * strength * endFade * appear * 0.8 * uGain * (1.0 + fold * 7.0 + twinkle * 5.0 + pulse * 4.0);

  vec2 corner = vec2(gl_VertexID == 1 || gl_VertexID == 3 ? 1.0 : -1.0, gl_VertexID >= 2 ? 1.0 : -1.0);
  vLocal = corner * radius; vRadius = radius;
  vLight = vec3(intensity, clamp(fold * 0.55 + twinkle + pulse, 0.0, 1.0), coc / max(radius, 1e-3));
  vec2 position = intensity < 0.0005 ? vec2(-1e4) : p0.xy + corner * radius;
  gl_Position = vec4(position / uViewport * 2.0 - 1.0, 0.0, 1.0);
}`;
const DUST_V = `${HEAD}${HASH}
uniform float uTime, uScale, uDpr, uFocus, uIntro;
uniform mat4 uViewProj;
uniform vec2 uViewport;
out vec2 vLocal;
out float vRadius;
out vec3 vLight;
void main() {
  float id = float(gl_InstanceID);
  vec3 seed = vec3(hash11(id * 1.37 + 0.3), hash11(id * 2.91 + 1.7), hash11(id * 4.17 + 2.9));
  vec3 p = (seed - 0.5) * vec3(9.0, 5.4, 6.0);
  p.z -= 0.6;
  p += 0.18 * vec3(sin(uTime * 0.21 + seed.x * 40.0), sin(uTime * 0.17 + seed.y * 40.0), sin(uTime * 0.13 + seed.z * 40.0));
  p *= mix(1.0, uScale, 0.5);
  vec4 clip = uViewProj * vec4(p, 1.0);
  float depth = clip.w;
  float baseRadius = max(1.1 * mix(0.5, 1.4, hash11(id * 7.7)) * uDpr * ${f(CAMERA)} / max(depth, 0.1), 0.45);
  float coc = min(${f(LOOK.dof)} * abs(1.0 - uFocus / max(depth, 0.1)) * uViewport.y * 0.035, 35.2 * uDpr);
  float radius = baseRadius + coc, spill = max(10.0 * uDpr, baseRadius);
  float energy = pow(baseRadius / min(radius, spill), 0.9) * pow(min(1.0, spill / radius), 2.0);
  float twinkle = pow(max(sin(uTime * (0.8 + 1.6 * seed.y) * 2.0 + seed.z * 50.0), 0.0), 8.0);
  float intensity = energy * (0.35 + 0.65 * twinkle) * mix(0.4, 1.0, seed.x) * smoothstep(0.3, 1.0, uIntro) * (depth > 0.2 ? 1.0 : 0.0);
  vec2 corner = vec2(gl_VertexID == 1 || gl_VertexID == 3 ? 1.0 : -1.0, gl_VertexID >= 2 ? 1.0 : -1.0);
  vLocal = corner * radius; vRadius = radius;
  vLight = vec3(intensity * 0.8, 0.3 + 0.6 * twinkle * ${f(LOOK.sparkle)}, coc / max(radius, 1e-3));
  gl_Position = vec4(((clip.xy / clip.w * 0.5 + 0.5) * uViewport + corner * radius) / uViewport * 2.0 - 1.0, 0.0, 1.0);
}`;
const DOT_F = `${HEAD}
in vec2 vLocal;
in float vRadius;
in vec3 vLight;
out vec4 outColor;
void main() {
  float rho = length(vLocal) / max(vRadius, 1e-3);
  if (rho > 1.0) discard;
  float soft = clamp(2.6 / max(vRadius, 1e-3), 0.14, 1.0);
  float bokeh = (1.0 - smoothstep(1.0 - soft, 1.0, rho)) * (0.94 + 0.08 * smoothstep(0.55, 0.95, rho));
  float shape = mix(exp(-rho * rho * 3.2), bokeh, smoothstep(0.25, 0.7, vLight.z));
  outColor = vec4(vec3(${LOOK.line.map(f).join(', ')}) * vLight.y, 1.0) * shape * vLight.x;
}`;
const FULL_V = `${HEAD}
out vec2 vUv;
void main() {
  vec2 p = vec2(gl_VertexID == 1 ? 3.0 : -1.0, gl_VertexID == 2 ? 3.0 : -1.0);
  vUv = p * 0.5 + 0.5; gl_Position = vec4(p, 0.0, 1.0);
}`;
const FINAL_F = `${HEAD}
uniform sampler2D uScene;
uniform float uFrame, uDpr;
uniform vec2 uView;
in vec2 vUv;
out vec4 outColor;
float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float smoother(float x) { x = clamp(x, 0.0, 1.0); return x * x * x * (x * (x * 6.0 - 15.0) + 10.0); }
void main() {
  vec4 scene = texture(uScene, vUv);
  float reach = ${f(LOOK.vignette * .3)};
  float mask = smoother(vUv.x / reach) * smoother((1.0 - vUv.x) / reach) * smoother(vUv.y / reach) * smoother((1.0 - vUv.y) / reach);
  vec2 cell = floor(vUv * uView / max(uDpr, 1.0));
  float grain = hash(cell + uFrame * 17.31) + hash(cell * 1.31 + uFrame * 3.7 + 9.1) - 1.0;
  float ink = clamp((1.0 - exp(-scene.a * 1.5)) * mask * (1.0 + grain * ${f(LOOK.grain * 2)}), 0.0, 1.0);
  vec3 tone = clamp(scene.rgb / max(scene.a, 1e-4), 0.0, 1.0) * mix(1.0, 0.72, clamp(scene.a * 0.35, 0.0, 1.0));
  outColor = vec4(tone * ink, ink);
}`;

function link(gl, vs, fs) {
  const p = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(p, s); gl.deleteShader(s); }
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { if (!gl.isContextLost()) console.error('Studio background:', gl.getProgramInfoLog(p), ...gl.getAttachedShaders(p).map(s => gl.getShaderInfoLog(s))); return null; }
  const u = {}; for (let i = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i--;) { const n = gl.getActiveUniform(p, i).name; u[n] = gl.getUniformLocation(p, n); }
  return { p, u };
}
function orientation(yaw, pitch, roll) {
  const [cy, sy, cp, sp, cr, sr] = [yaw, pitch, roll].flatMap(a => [Math.cos(a), Math.sin(a)]);
  const mul = (a, b) => Array.from({ length: 9 }, (_, i) => { const c = i / 3 | 0, r = i % 3; return a[r] * b[c * 3] + a[3 + r] * b[c * 3 + 1] + a[6 + r] * b[c * 3 + 2]; });
  return mul([cr, sr, 0, -sr, cr, 0, 0, 0, 1], mul([1, 0, 0, 0, cp, sp, 0, -sp, cp], [cy, 0, -sy, 0, 1, 0, sy, 0, cy]));
}

export function fibers() {
  const el = document.createElement('div'), canvas = document.createElement('canvas'); el.className = 'fibers'; el.setAttribute('aria-hidden', 'true'); el.append(canvas);
  const gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false }); if (!gl) return null;
  const format = gl.getExtension('EXT_color_buffer_float') ? gl.RGBA16F : gl.RGBA8;
  const progs = [[DOT_V, DOT_F], [DUST_V, DOT_F], [FULL_V, FINAL_F]].map(s => link(gl, ...s)); if (progs.includes(null)) return null;
  const [dots, dust, final] = progs, vao = gl.createVertexArray();

  const target = () => ({ tex: null, fb: gl.createFramebuffer(), w: 0, h: 0 });
  function allocate(t, w, h) {
    if (t.tex && t.w === w && t.h === h) return; if (t.tex) gl.deleteTexture(t.tex);
    t.tex = gl.createTexture(); t.w = w; t.h = h; gl.bindTexture(gl.TEXTURE_2D, t.tex); gl.texStorage2D(gl.TEXTURE_2D, 1, format, w, h);
    for (const [k, v] of [['MIN_FILTER', 'LINEAR'], ['MAG_FILTER', 'LINEAR'], ['WRAP_S', 'CLAMP_TO_EDGE'], ['WRAP_T', 'CLAMP_TO_EDGE']]) gl.texParameteri(gl.TEXTURE_2D, gl[`TEXTURE_${k}`], gl[v]);
    gl.bindFramebuffer(gl.FRAMEBUFFER, t.fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t.tex, 0);
  }
  const scene = target();
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const st = { time: 0, roll: 0, flow: 0, frame: 0, intro: still ? INTRO : 0, w: 1, h: 1, fit: 1, focus: CAMERA, cam: null };
  const mouse = { x: 0, y: 0, in: false }, hover = { x: 0, y: 0, on: 0, placed: false }, look = { x: 0, y: 0, vx: 0, vy: 0 };
  let pulse = { s: 0, age: 9, strength: 0, ribbon: 0 }, raf = 0, last = 0, on = false, lost = false;
  // sharpness: starts at the screen's own (1.5 on touch screens) and drops a step whenever the frames come too slowly; a device that is still slow at the lowest keeps a still picture
  let sharp = Math.min(devicePixelRatio || 1, matchMedia('(pointer: coarse)').matches ? 1.5 : 2), slow = 0, seen = 0, frozen = false;

  function camera() {
    const e = 1 / Math.tan(FOV / 2), nf = 1 / (.1 - 60), z = 60.1 * nf;
    // projection * a camera CAMERA away on z
    return { vp: [e / (st.w / st.h), 0, 0, 0, 0, e, 0, 0, 0, 0, z, -1, 0, 0, -CAMERA * z + 12 * nf, CAMERA], orient: orientation(LOOK.perspective * .85 + look.x * .22, .12 - look.y * .14, LOOK.rotation * Math.PI / 180) };
  }
  function nearest(px, py) {   // the ribbon under the pointer
    const { vp, orient: o } = st.cam; let best = null;
    for (let r = 0; r < LOOK.layers; r++) { const [py0, pz0, slope, ph] = PLACES[r]; for (let i = 0; i <= 96; i++) {
      const s = i / 96 - .5, x = s * LENGTH, t = st.time, k = st.fit;
      const y = LOOK.waves * (.52 * Math.sin(x * .43 + t * .31 + ph) + .26 * Math.sin(x * .79 - t * .23 + 1.3 + ph * .7)) + py0 + x * slope, z = LOOK.waves * .65 * Math.sin(x * .33 + t * .19 + .7 + ph * 1.3) + pz0;
      const X = (o[0] * x + o[3] * y + o[6] * z) * k, Y = (o[1] * x + o[4] * y + o[7] * z) * k, W = CAMERA - (o[2] * x + o[5] * y + o[8] * z) * k;
      const gap = Math.hypot((vp[0] * X / W * .5 + .5) * st.w - px, (.5 - vp[5] * Y / W * .5) * st.h - py);
      if (!best || gap < best.gap) best = { gap, s, ribbon: r, depth: W };
    } }
    return best;
  }
  function render() {
    if (lost) return;
    const cam = st.cam = camera(), W = canvas.width, H = canvas.height, ratio = H / st.h, ease = 1 - (1 - clamp(st.intro / INTRO, 0, 1)) ** 3;
    allocate(scene, W, H);
    gl.bindVertexArray(vao); gl.bindFramebuffer(gl.FRAMEBUFFER, scene.fb); gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
    const shared = ({ p, u }) => { gl.useProgram(p); gl.uniform1f(u.uTime, st.time); gl.uniform1f(u.uScale, st.fit); gl.uniform1f(u.uDpr, ratio); gl.uniform1f(u.uFocus, st.focus); gl.uniform1f(u.uIntro, ease); gl.uniformMatrix4fv(u.uViewProj, false, cam.vp); gl.uniform2f(u.uViewport, W, H); return u; };
    let u = shared(dots); gl.uniform1f(u.uRoll, st.roll); gl.uniform1f(u.uFlow, st.flow); gl.uniformMatrix3fv(u.uOrient, false, cam.orient); gl.uniform4f(u.uPulse, pulse.s, pulse.age, pulse.strength, pulse.ribbon);
    for (let r = 0; r < LOOK.layers; r++) { gl.uniform1f(u.uRibbon, r); gl.uniform4f(u.uPlace, ...PLACES[r]); gl.uniform1f(u.uGain, GAINS[r]); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, LOOK.threads * DOTS); }
    shared(dust); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, Math.round(420 * LOOK.particles));
    gl.disable(gl.BLEND);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); gl.clear(gl.COLOR_BUFFER_BIT); gl.useProgram(final.p); u = final.u;
    gl.bindTexture(gl.TEXTURE_2D, scene.tex);
    gl.uniform1i(u.uScene, 0); gl.uniform1f(u.uFrame, st.frame % 977); gl.uniform2f(u.uView, W, H); gl.uniform1f(u.uDpr, ratio); gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.bindTexture(gl.TEXTURE_2D, null); gl.bindVertexArray(null);
  }
  function resize() {
    const w = el.clientWidth, h = el.clientHeight; if (!w || !h) return;
    const k = Math.min(sharp, MAX_DIM / Math.max(w, h)), W = Math.max(1, Math.round(w * k)), H = Math.max(1, Math.round(h * k));
    if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }
    st.w = w; st.h = h; st.fit = clamp(w / h / 1.5, .6, 1); render();
  }
  let calm = 0; const settle = () => { calm = performance.now() + 2500; };
  function pace(ms) {   // half a second of slow frames is one step down
    if (performance.now() < calm) { slow = 0; return; }   // the page is drawing its own pictures: those frames say nothing about this one
    if (++seen < 6) return;
    slow = ms > 24 ? slow + ms : Math.max(0, slow - ms); if (slow < 700) return;
    slow = 0; if (ms > 200) sharp = .75; if (sharp > 1) { sharp = Math.max(1, sharp - .5); resize(); } else if (sharp > .75) { sharp = .75; resize(); } else if (ms > 45) { frozen = true; st.intro = INTRO; render(); }
  }
  function frame(now) {
    raf = 0; if (!on || lost || document.hidden || !el.isConnected) return;
    const gone = last ? (now - last) / 1000 : 1 / 60, dt = Math.min(.05, gone); if (last) pace(gone * 1000); last = now; if (frozen) return;
    st.frame++; st.time += dt * LOOK.speed; st.roll += dt * LOOK.speed * LOOK.roll; st.flow += dt * LOOK.flow * 12; st.intro += Math.min(gone, 1);
    pulse.age += dt; pulse.strength = Math.max(0, 1 - pulse.age / 1.8) ** 2;
    if (mouse.in && !hover.placed) { hover.x = mouse.x; hover.y = mouse.y; hover.placed = true; }
    const near = t => 1 - Math.exp(-dt / t), goal = mouse.in ? 1 : 0;
    hover.x += (mouse.x - hover.x) * near(.08); hover.y += (mouse.y - hover.y) * near(.08); hover.on += (goal - hover.on) * near(goal > hover.on ? .3 : .6); if (!goal && hover.on < .001) hover.placed = false;
    look.vx += (30 * ((goal && (mouse.x / st.w - .5) * .5) - look.x) - 11 * look.vx) * dt; look.vy += (30 * ((goal && (.5 - mouse.y / st.h) * .5) - look.y) - 11 * look.vy) * dt; look.x += look.vx * dt; look.y += look.vy * dt;
    const to = goal ? CAMERA + (nearest(hover.x, hover.y).depth - CAMERA) * hover.on : CAMERA; st.focus += (to - st.focus) * near(.35);
    render(); raf = requestAnimationFrame(frame);
  }
  const wake = () => { if (!raf && on && !still && !frozen && !lost && !document.hidden) { last = 0; raf = requestAnimationFrame(frame); } };
  const place = e => { const r = el.getBoundingClientRect(); mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top; mouse.in = mouse.x >= 0 && mouse.y >= 0 && mouse.x <= r.width && mouse.y <= r.height; };
  addEventListener('pointermove', e => { if (on && e.pointerType === 'mouse') place(e); }, { passive: true });
  document.documentElement.addEventListener('pointerleave', () => { mouse.in = false; });
  addEventListener('pointerdown', e => {   // a click on the background sends a pulse of light along the ribbon
    if (!on || still || frozen || e.button || !st.cam || e.target.closest?.('a,button,input,label,header')) return;
    const r = el.getBoundingClientRect(), n = nearest(e.clientX - r.left, e.clientY - r.top); pulse = { s: n.s, age: 0, strength: 1, ribbon: n.ribbon };
  });
  document.addEventListener('visibilitychange', wake);
  canvas.addEventListener('webglcontextlost', () => { lost = true; el.remove(); });
  new ResizeObserver(() => { if (on) resize(); }).observe(el);
  return { el, settle, get lost() { return lost; }, run(v) { on = v; if (v) { settle(); resize(); wake(); } else { cancelAnimationFrame(raf); raf = 0; mouse.in = false; } } };
}
