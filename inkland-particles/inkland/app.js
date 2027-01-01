/* 墨岭 · 粒子山水台（虚构场馆「云溪市美术馆」开馆展《墨岭》· 虚构出品「砚溪数字艺术社」）
 * 第一段：纯函数引擎（确定性 PRNG、四形态生成器、墨色分档、流场、指针力、固定步长积分、digest、透视投影、环绕相机、展演序列）。
 *   不访问 document / window，可在 Node 里 require 复算 worked.json。
 * 第二段：浏览器端（原生 WebGL 1.0 点精灵渲染 + 交互），放在 if (typeof document !== "undefined") 守卫内。
 * 全文件不取随机数、不读系统时钟，不访问网络，不依赖任何第三方库。
 */

/* ======================= 纯函数引擎 ======================= */

function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }
function deg2rad(d) { return (d * Math.PI) / 180; }
function round4(n) { return Math.round((n + Number.EPSILON) * 10000) / 10000; }
function round6(n) { return Math.round((n + Number.EPSILON) * 1000000) / 1000000; }

function easeValue(u) {
  const x = clamp(Number(u) || 0, 0, 1);
  return x * x * (3 - 2 * x);
}
function lerp(a, b, t) { return a + (b - a) * t; }

/* ---------- 确定性 PRNG（mulberry32） ---------- */
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function hashStr(s) {
  let h = 2166136261 >>> 0;
  const str = String(s);
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}
function rngFor(shapeId, index, salt) {
  const seed = (hashStr(shapeId) ^ Math.imul((index + 1) >>> 0, 2654435761) ^ ((salt || 0) >>> 0)) >>> 0;
  return mulberry32(seed);
}

/* ---------- 向量 / 矩阵 ---------- */
function vSub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
function vCross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
function vDot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
function vLen(a) { return Math.sqrt(vDot(a, a)); }
function vNorm(a) { const l = vLen(a); return l < 1e-12 ? [0, 0, 0] : [a[0] / l, a[1] / l, a[2] / l]; }

function mat4Multiply(a, b) {
  const out = new Float32Array(16);
  for (let c = 0; c < 4; c++) {
    for (let r = 0; r < 4; r++) {
      out[c * 4 + r] =
        a[0 * 4 + r] * b[c * 4 + 0] +
        a[1 * 4 + r] * b[c * 4 + 1] +
        a[2 * 4 + r] * b[c * 4 + 2] +
        a[3 * 4 + r] * b[c * 4 + 3];
    }
  }
  return out;
}
function perspective(fovDeg, aspect, near, far) {
  const f = 1 / Math.tan(deg2rad(fovDeg) / 2);
  const m = new Float32Array(16);
  m[0] = f / aspect;
  m[5] = f;
  m[10] = (far + near) / (near - far);
  m[11] = -1;
  m[14] = (2 * far * near) / (near - far);
  return m;
}
function lookAt(eye, target, up) {
  const zAxis = vNorm(vSub(eye, target));
  const xAxis = vNorm(vCross(up, zAxis));
  const yAxis = vCross(zAxis, xAxis);
  const m = new Float32Array(16);
  m[0] = xAxis[0]; m[1] = yAxis[0]; m[2] = zAxis[0]; m[3] = 0;
  m[4] = xAxis[1]; m[5] = yAxis[1]; m[6] = zAxis[1]; m[7] = 0;
  m[8] = xAxis[2]; m[9] = yAxis[2]; m[10] = zAxis[2]; m[11] = 0;
  m[12] = -vDot(xAxis, eye);
  m[13] = -vDot(yAxis, eye);
  m[14] = -vDot(zAxis, eye);
  m[15] = 1;
  return m;
}

/* ---------- 色板 ---------- */
function findPalette(scenes, paletteId) {
  const ps = scenes.palettes;
  for (let i = 0; i < ps.length; i++) if (ps[i].id === paletteId) return ps[i];
  return ps[0];
}
function toneColor(scenes, paletteId, tone) {
  const pal = findPalette(scenes, paletteId);
  return (pal.colors && pal.colors[tone]) || "#000000";
}
function toneOf(paletteId, tone, scenes) {
  return toneColor(scenes, paletteId, tone);
}

/* ---------- 四形态程序化生成器 ---------- */
function findShape(scenes, shapeId) {
  for (let i = 0; i < scenes.shapes.length; i++) if (scenes.shapes[i].id === shapeId) return scenes.shapes[i];
  return scenes.shapes[0];
}

function ridgePoint(p, rnd) {
  const layers = p.layers | 0;
  const layer = Math.min(layers - 1, Math.floor(rnd() * layers));
  const x = -12 + 24 * rnd();
  const peaks = p.peaks[layer] || p.peaks[0];
  let h = 0;
  for (let k = 0; k < peaks.length; k++) {
    const pk = peaks[k];
    const d = (x - pk[0]) / pk[2];
    const g = pk[1] * Math.exp(-d * d);
    if (g > h) h = g;
  }
  const y = p.baseY + h * Math.pow(rnd(), 0.55) + p.layerLift[layer];
  const z = p.layerZ[layer] + (rnd() - 0.5) * 0.9;
  return [x, y, z];
}

function fallPoint(p, rnd) {
  if (rnd() < p.sprayRatio) {
    const ang = rnd() * Math.PI * 2;
    const rad = p.sprayR * Math.sqrt(rnd());
    return [Math.cos(ang) * rad, p.sprayY + (rnd() - 0.5) * 1.2 - rad * 0.12, Math.sin(ang) * rad * 0.6];
  }
  const t = rnd();
  const spread = 0.35 + t * 1.1;
  const x = (rnd() - 0.5) * 2 * p.width * spread;
  const z = (rnd() - 0.5) * 0.9;
  const y = p.top - (p.top - p.bottom) * t;
  return [x, y, z];
}

function plumPoint(p, rnd) {
  if (rnd() < p.blossomRatio) {
    const bs = p.blossoms;
    const c = bs[Math.min(bs.length - 1, Math.floor(rnd() * bs.length))];
    const petal = Math.floor(rnd() * 5);
    const ang = petal * ((Math.PI * 2) / 5) + (rnd() - 0.5) * 0.5;
    const rad = p.blossomRadius * (0.35 + 0.65 * rnd());
    return [c[0] + Math.cos(ang) * rad, c[1] + Math.sin(ang) * rad, c[2] + (rnd() - 0.5) * 0.6];
  }
  const br = p.branch;
  let total = 0;
  const segLen = [];
  for (let i = 0; i < br.length - 1; i++) {
    const dx = br[i + 1][0] - br[i][0], dy = br[i + 1][1] - br[i][1], dz = br[i + 1][2] - br[i][2];
    const l = Math.sqrt(dx * dx + dy * dy + dz * dz);
    segLen.push(l);
    total += l;
  }
  let pick = rnd() * total;
  let seg = 0;
  for (let i = 0; i < segLen.length; i++) {
    if (pick <= segLen[i]) { seg = i; break; }
    pick -= segLen[i];
    seg = i;
  }
  const t = segLen[seg] > 0 ? clamp(pick / segLen[seg], 0, 1) : 0;
  const a = br[seg], b = br[seg + 1];
  const bx = lerp(a[0], b[0], t), by = lerp(a[1], b[1], t), bz = lerp(a[2], b[2], t);
  const ang = rnd() * Math.PI * 2;
  const rad = p.thickness * rnd();
  return [bx + Math.cos(ang) * rad, by + Math.sin(ang) * rad, bz + (rnd() - 0.5) * p.thickness];
}

function driftPoint(p, rnd) {
  const bands = p.bands | 0;
  const band = Math.min(bands - 1, Math.floor(rnd() * bands));
  const x = (rnd() * 2 - 1) * p.xSpread;
  const y = p.bandY[band] + Math.sin(x * p.waveFreq + band * 1.3) * p.waveAmp + (rnd() - 0.5) * 1.6;
  const z = (rnd() - 0.5) * 2 * p.zSpread + Math.sin(x * 0.2) * 0.6;
  return [x, y, z];
}

const TARGET_CACHE = Object.create(null);
function targetsFor(shapeId, count, scenes) {
  const key = shapeId + ":" + count;
  const hit = TARGET_CACHE[key];
  if (hit && hit.ref === scenes.shapes) return hit.arr;
  const st = findShape(scenes, shapeId);
  const arr = new Float64Array(count * 3);
  const gen = st.id === "ridge" ? ridgePoint : st.id === "fall" ? fallPoint : st.id === "plum" ? plumPoint : driftPoint;
  for (let i = 0; i < count; i++) {
    const rnd = rngFor(st.id, i, 17);
    const pt = gen(st.params, rnd);
    arr[i * 3] = pt[0];
    arr[i * 3 + 1] = pt[1];
    arr[i * 3 + 2] = pt[2];
  }
  TARGET_CACHE[key] = { ref: scenes.shapes, arr: arr };
  return arr;
}
function shapeTarget(shapeId, index, count, scenes) {
  const arr = targetsFor(shapeId, count, scenes);
  const i3 = index * 3;
  return [arr[i3], arr[i3 + 1], arr[i3 + 2]];
}

/* ---------- 墨色分档（按粒子编号的确定性双射置换分档） ---------- */
function inkToneOf(shapeId, index, count, scenes) {
  const st = findShape(scenes, shapeId);
  const order = (scenes.meta && scenes.meta.toneOrder) || ["jiao", "nong", "zhong", "dan", "qing", "zhu"];
  const stride = (scenes.sim && scenes.sim.toneStride) || 7919;
  const rank = ((index * stride) % count + count) % count;
  const u = (rank + 0.5) / count;
  let acc = 0;
  for (let k = 0; k < order.length; k++) {
    const w = st.toneMix[order[k]] || 0;
    if (w <= 0) continue;
    acc += w;
    if (u < acc - 1e-12) return order[k];
  }
  return order[order.length - 1];
}

/* ---------- 流场与指针力 ---------- */
function flowAt(x, y, z, t, flowAmp) {
  const fx = Math.sin(y * 0.35 + t * 0.7) * Math.cos(z * 0.27 - t * 0.4);
  const fy = Math.sin(x * 0.21 - t * 0.5) * Math.cos(y * 0.42 + t * 0.3) * 0.6;
  const fz = Math.cos(x * 0.24 + t * 0.6) * Math.sin(z * 0.33 + t * 0.25);
  return [fx * flowAmp, fy * flowAmp, fz * flowAmp];
}
function pointerForce(p, pointer) {
  if (!pointer || !(pointer.radius > 0) || !pointer.strength) return [0, 0, 0];
  const dx = pointer.x - p[0], dy = pointer.y - p[1], dz = pointer.z - p[2];
  const R = pointer.radius;
  const d2 = dx * dx + dy * dy + dz * dz;
  if (d2 >= R * R) return [0, 0, 0];
  const d = Math.sqrt(d2);
  if (d < 1e-9) return [0, 0, 0];
  const w = 1 - d / R;
  const f = pointer.strength * w * w;
  const inv = f / d;
  const sx = dx * inv, sy = dy * inv, sz = dz * inv;
  if (pointer.mode === "repel") return [-sx, -sy, -sz];
  return [sx, sy, sz];
}

/* ---------- 粒子模拟 ---------- */
function createSim(shapeId, count, scenes, seed) {
  const tgt = targetsFor(shapeId, count, scenes);
  const jitter = (scenes.sim && scenes.sim.initJitter) || 0.35;
  const p = new Float64Array(count * 3);
  const v = new Float64Array(count * 3);
  const rnd = mulberry32(((seed === undefined ? scenes.sim.seed : seed) >>> 0) ^ 0x9E3779B9);
  for (let i = 0; i < count * 3; i++) {
    p[i] = tgt[i] + (rnd() - 0.5) * 2 * jitter;
    v[i] = 0;
  }
  return { p: p, v: v, count: count, seed: (seed === undefined ? scenes.sim.seed : seed) >>> 0, t: 0, steps: 0, shapeId: shapeId };
}

function stepSim(sim, shapeId, count, scenes, params, pointer) {
  const tgt = targetsFor(shapeId, count, scenes);
  const P = sim.p, V = sim.v;
  const dt = params.dt;
  const k = params.stiffness;
  const c = params.damping;
  const fa = params.flowAmp;
  const tNow = sim.t;
  const hasPtr = !!(pointer && pointer.radius > 0 && pointer.strength);
  const px0 = hasPtr ? pointer.x : 0, py0 = hasPtr ? pointer.y : 0, pz0 = hasPtr ? pointer.z : 0;
  const R = hasPtr ? pointer.radius : 0;
  const R2 = R * R;
  const pStr = hasPtr ? pointer.strength : 0;
  const repel = hasPtr && pointer.mode === "repel";
  for (let i = 0; i < count; i++) {
    const i3 = i * 3;
    const px = P[i3], py = P[i3 + 1], pz = P[i3 + 2];
    let fx = Math.sin(py * 0.35 + tNow * 0.7) * Math.cos(pz * 0.27 - tNow * 0.4) * fa;
    let fy = Math.sin(px * 0.21 - tNow * 0.5) * Math.cos(py * 0.42 + tNow * 0.3) * 0.6 * fa;
    let fz = Math.cos(px * 0.24 + tNow * 0.6) * Math.sin(pz * 0.33 + tNow * 0.25) * fa;
    if (hasPtr) {
      const dx = px0 - px, dy = py0 - py, dz = pz0 - pz;
      const d2 = dx * dx + dy * dy + dz * dz;
      if (d2 < R2) {
        const d = Math.sqrt(d2);
        if (d > 1e-9) {
          const w = 1 - d / R;
          const f = pStr * w * w;
          const inv = f / d;
          if (repel) { fx -= dx * inv; fy -= dy * inv; fz -= dz * inv; }
          else { fx += dx * inv; fy += dy * inv; fz += dz * inv; }
        }
      }
    }
    let vx = V[i3], vy = V[i3 + 1], vz = V[i3 + 2];
    vx += (k * (tgt[i3] - px) - c * vx + fx) * dt;
    vy += (k * (tgt[i3 + 1] - py) - c * vy + fy) * dt;
    vz += (k * (tgt[i3 + 2] - pz) - c * vz + fz) * dt;
    V[i3] = vx; V[i3 + 1] = vy; V[i3 + 2] = vz;
    P[i3] = px + vx * dt;
    P[i3 + 1] = py + vy * dt;
    P[i3 + 2] = pz + vz * dt;
  }
  sim.t = tNow + dt;
  sim.steps += 1;
  return sim;
}

function advance(sim, shapeId, count, scenes, params, steps, pointer) {
  for (let s = 0; s < steps; s++) stepSim(sim, shapeId, count, scenes, params, pointer || null);
  return sim;
}

function digest(sim) {
  const P = sim.p, V = sim.v;
  const n = sim.count;
  let cx = 0, cy = 0, cz = 0;
  for (let i = 0; i < n; i++) { cx += P[i * 3]; cy += P[i * 3 + 1]; cz += P[i * 3 + 2]; }
  cx /= n; cy /= n; cz /= n;
  let Ixx = 0, Iyy = 0, Izz = 0, Ixy = 0, Ixz = 0, Iyz = 0;
  let speed = 0, checksum = 0;
  for (let i = 0; i < n; i++) {
    const i3 = i * 3;
    const x = P[i3] - cx, y = P[i3 + 1] - cy, z = P[i3 + 2] - cz;
    Ixx += y * y + z * z;
    Iyy += x * x + z * z;
    Izz += x * x + y * y;
    Ixy -= x * y;
    Ixz -= x * z;
    Iyz -= y * z;
    const vx = V[i3], vy = V[i3 + 1], vz = V[i3 + 2];
    speed += Math.sqrt(vx * vx + vy * vy + vz * vz);
    checksum += P[i3] * (i3 + 1) + P[i3 + 1] * (i3 + 2) + P[i3 + 2] * (i3 + 3);
  }
  return {
    count: n,
    centroid: [cx, cy, cz],
    inertia: { Ixx: Ixx, Iyy: Iyy, Izz: Izz, Ixy: Ixy, Ixz: Ixz, Iyz: Iyz },
    speedSum: speed,
    checksum: checksum
  };
}

/* ---------- 相机与投影 ---------- */
function orbitCamera(cam) {
  const target = cam.target ? cam.target.slice() : [0, 0, 0];
  const yaw = deg2rad(cam.yaw), pitch = deg2rad(cam.pitch);
  const eye = [
    target[0] + cam.dist * Math.cos(pitch) * Math.sin(yaw),
    target[1] + cam.dist * Math.sin(pitch),
    target[2] + cam.dist * Math.cos(pitch) * Math.cos(yaw)
  ];
  return {
    eye: eye,
    target: target,
    up: [0, 1, 0],
    fovDeg: cam.fovDeg === undefined ? 45 : cam.fovDeg,
    near: cam.near === undefined ? 0.1 : cam.near,
    far: cam.far === undefined ? 200 : cam.far,
    yaw: round4(cam.yaw),
    pitch: round4(cam.pitch),
    dist: round4(cam.dist)
  };
}

function projectPoint(cam, world, width, height) {
  const aspect = width / height;
  const view = lookAt(cam.eye, cam.target, cam.up || [0, 1, 0]);
  const proj = perspective(cam.fovDeg, aspect, cam.near, cam.far);
  const vp = mat4Multiply(proj, view);
  const x = world[0], y = world[1], z = world[2];
  const cx = vp[0] * x + vp[4] * y + vp[8] * z + vp[12];
  const cy = vp[1] * x + vp[5] * y + vp[9] * z + vp[13];
  const cz = vp[2] * x + vp[6] * y + vp[10] * z + vp[14];
  const cw = vp[3] * x + vp[7] * y + vp[11] * z + vp[15];
  let sx = 0, sy = 0, visible = false;
  if (cw > cam.near) {
    const nx = cx / cw, ny = cy / cw, nz = cz / cw;
    sx = (nx * 0.5 + 0.5) * width;
    sy = (0.5 - ny * 0.5) * height;
    visible = nz >= -1 && nz <= 1 && sx >= 0 && sx <= width && sy >= 0 && sy <= height;
  }
  return { sx: round6(sx), sy: round6(sy), depth: round6(cw), visible: visible };
}

/* ---------- 展演序列 ---------- */
function timelineAt(sequence, t) {
  const beats = sequence.beats;
  const dur = sequence.duration;
  const time = clamp(Number(t) || 0, 0, dur);
  let idx = 0;
  for (let i = 0; i < beats.length; i++) if (time >= beats[i].t) idx = i;
  const a = beats[idx];
  const last = beats.length - 1;
  if (idx >= last) {
    return {
      beatIndex: idx, t: time, shape: a.shape, palette: a.palette,
      camera: { yaw: a.camera.yaw, pitch: a.camera.pitch, dist: a.camera.dist },
      flow: a.flow, progress: 1, eased: 1, done: true, beatStart: a.t
    };
  }
  const b = beats[idx + 1];
  const span = b.t - a.t;
  const u = span > 0 ? clamp((time - a.t) / span, 0, 1) : 1;
  const e = easeValue(u);
  return {
    beatIndex: idx, t: time, shape: a.shape, palette: a.palette,
    camera: {
      yaw: lerp(a.camera.yaw, b.camera.yaw, e),
      pitch: lerp(a.camera.pitch, b.camera.pitch, e),
      dist: lerp(a.camera.dist, b.camera.dist, e)
    },
    flow: lerp(a.flow, b.flow, e),
    progress: u, eased: e, done: false, beatStart: a.t
  };
}

const engine = {
  clamp: clamp, deg2rad: deg2rad, round4: round4, round6: round6, easeValue: easeValue, lerp: lerp,
  mulberry32: mulberry32, hashStr: hashStr, rngFor: rngFor,
  vSub: vSub, vCross: vCross, vDot: vDot, vLen: vLen, vNorm: vNorm,
  mat4Multiply: mat4Multiply, perspective: perspective, lookAt: lookAt,
  toneColor: toneColor, toneOf: toneOf,
  shapeTarget: shapeTarget, inkToneOf: inkToneOf, targetsFor: targetsFor,
  flowAt: flowAt, pointerForce: pointerForce,
  createSim: createSim, stepSim: stepSim, advance: advance, digest: digest,
  orbitCamera: orbitCamera, projectPoint: projectPoint,
  timelineAt: timelineAt
};

if (typeof module !== "undefined" && module.exports) {
  module.exports = engine;
}

/* ======================= 浏览器端：原生 WebGL 1.0 点精灵 ======================= */
if (typeof document !== "undefined") {
  (function () {
    const SC = (typeof globalThis !== "undefined" && globalThis.INK_SCENES) ? globalThis.INK_SCENES : null;
    if (!SC) return;

    const LOGICAL_W = 1440, LOGICAL_H = 900;
    const reduceMotion = (typeof window.matchMedia === "function") && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const $ = function (id) { return document.getElementById(id); };

    const canvas = $("gl");
    const live = $("live");

    function hexRgb(hex) {
      const h = String(hex).replace("#", "");
      const n = parseInt(h.length === 3 ? h.split("").map(function (c) { return c + c; }).join("") : h, 16);
      return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
    }
    function shapeName(id) {
      for (let i = 0; i < SC.shapes.length; i++) if (SC.shapes[i].id === id) return SC.shapes[i].name;
      return id;
    }
    function paletteName(id) {
      for (let i = 0; i < SC.palettes.length; i++) if (SC.palettes[i].id === id) return SC.palettes[i].name;
      return id;
    }
    function fmtTime(t) {
      const v = Math.max(0, Number(t) || 0);
      const m = Math.floor(v / 60), s = Math.floor(v % 60), d = Math.floor((v - Math.floor(v)) * 10);
      return String(m).padStart(2, "0") + ":" + String(s).padStart(2, "0") + "." + d;
    }

    /* 暂停后手动切形态 / 色板 / 拨滑杆 / 挥笔时，让粒子继续游动约 1.5 秒再冻结 */
    const WAKE_STEPS = 90;

    const DEFAULTS = {
      shape: SC.sequence.beats[0].shape,
      palette: SC.sequence.beats[0].palette,
      camera: { yaw: SC.sequence.beats[0].camera.yaw, pitch: SC.sequence.beats[0].camera.pitch, dist: SC.sequence.beats[0].camera.dist }
    };

    const state = {
      shape: DEFAULTS.shape,
      palette: DEFAULTS.palette,
      tier: SC.sim.defaultTier,
      seqT: 0,
      playing: !reduceMotion,
      camera: { yaw: DEFAULTS.camera.yaw, pitch: DEFAULTS.camera.pitch, dist: DEFAULTS.camera.dist },
      flow: SC.sim.flowAmp,
      pointerStrength: SC.sim.pointerStrength,
      pointerRadius: SC.sim.pointerRadius,
      pointerMode: "attract",
      autoOrbit: false,
      wake: 0,
      pointerWorld: null,
      dragging: false,
      dragMoved: 0,
      lastX: 0,
      lastY: 0,
      sim: null,
      lastTs: 0,
      acc: 0,
      fps: 0,
      fpsAcc: 0,
      fpsFrames: 0,
      hudTimer: 0
    };

    state.sim = createSim(state.shape, state.tier, SC, SC.sim.seed);

    /* ---------- WebGL ---------- */
    let gl = null, prog = null, uni = {}, loc = {}, glOk = false;
    let posBuf = null, styleBuf = null;
    let posF32 = new Float32Array(state.tier * 3);
    let styleF32 = new Float32Array(state.tier * 5);

    const VS = [
      "attribute vec3 aPos;",
      "attribute vec3 aColor;",
      "attribute float aSize;",
      "attribute float aAlpha;",
      "uniform mat4 uViewProj;",
      "uniform float uFocal;",
      "uniform float uSizeScale;",
      "varying vec3 vColor;",
      "varying float vAlpha;",
      "void main(){",
      "  vec4 clip = uViewProj * vec4(aPos, 1.0);",
      "  gl_Position = clip;",
      "  float depth = max(clip.w, 0.1);",
      "  gl_PointSize = clamp(aSize * uSizeScale * uFocal / depth, 1.0, 64.0);",
      "  vColor = aColor;",
      "  vAlpha = aAlpha;",
      "}"
    ].join("\n");
    const FS = [
      "precision mediump float;",
      "varying vec3 vColor;",
      "varying float vAlpha;",
      "void main(){",
      "  vec2 c = gl_PointCoord - vec2(0.5);",
      "  float r = length(c);",
      "  if (r > 0.5) discard;",
      "  float a = smoothstep(0.5, 0.12, r) * vAlpha;",
      "  gl_FragColor = vec4(vColor, a);",
      "}"
    ].join("\n");

    function initGL() {
      try {
        gl = canvas.getContext("webgl", { antialias: true, alpha: false, premultipliedAlpha: false }) || canvas.getContext("experimental-webgl");
      } catch (err) { gl = null; }
      if (!gl) return false;
      const vs = gl.createShader(gl.VERTEX_SHADER);
      gl.shaderSource(vs, VS);
      gl.compileShader(vs);
      const fs = gl.createShader(gl.FRAGMENT_SHADER);
      gl.shaderSource(fs, FS);
      gl.compileShader(fs);
      prog = gl.createProgram();
      gl.attachShader(prog, vs);
      gl.attachShader(prog, fs);
      gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { gl = null; return false; }
      gl.useProgram(prog);
      loc.aPos = gl.getAttribLocation(prog, "aPos");
      loc.aColor = gl.getAttribLocation(prog, "aColor");
      loc.aSize = gl.getAttribLocation(prog, "aSize");
      loc.aAlpha = gl.getAttribLocation(prog, "aAlpha");
      ["uViewProj", "uFocal", "uSizeScale"].forEach(function (n) { uni[n] = gl.getUniformLocation(prog, n); });
      posBuf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, posBuf);
      gl.bufferData(gl.ARRAY_BUFFER, posF32.byteLength, gl.DYNAMIC_DRAW);
      styleBuf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, styleBuf);
      gl.bufferData(gl.ARRAY_BUFFER, styleF32.byteLength, gl.DYNAMIC_DRAW);
      gl.enable(gl.DEPTH_TEST);
      gl.depthFunc(gl.LEQUAL);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      gl.disable(gl.CULL_FACE);
      fillStyleBuffer();
      return true;
    }

    function allocBuffers(count) {
      posF32 = new Float32Array(count * 3);
      styleF32 = new Float32Array(count * 5);
      if (gl && posBuf && styleBuf) {
        gl.bindBuffer(gl.ARRAY_BUFFER, posBuf);
        gl.bufferData(gl.ARRAY_BUFFER, posF32.byteLength, gl.DYNAMIC_DRAW);
        gl.bindBuffer(gl.ARRAY_BUFFER, styleBuf);
        gl.bufferData(gl.ARRAY_BUFFER, styleF32.byteLength, gl.DYNAMIC_DRAW);
      }
      fillStyleBuffer();
    }

    function fillStyleBuffer() {
      const pal = SC.palettes.filter(function (p) { return p.id === state.palette; })[0] || SC.palettes[0];
      const style = SC.toneStyle;
      for (let i = 0; i < state.tier; i++) {
        const tone = inkToneOf(state.shape, i, state.tier, SC);
        const rgb = hexRgb(pal.colors[tone] || "#000000");
        const st = style[tone] || { size: 2, alpha: 0.8 };
        const o = i * 5;
        styleF32[o] = rgb[0];
        styleF32[o + 1] = rgb[1];
        styleF32[o + 2] = rgb[2];
        styleF32[o + 3] = st.size;
        styleF32[o + 4] = st.alpha;
      }
      if (gl && styleBuf) {
        gl.bindBuffer(gl.ARRAY_BUFFER, styleBuf);
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, styleF32);
      }
    }

    function resizeCanvas() {
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(2, Math.max(1, window.devicePixelRatio || 1));
      const cssW = Math.max(240, rect.width || 960);
      const w = Math.round(cssW * dpr), h = Math.round(cssW * (LOGICAL_H / LOGICAL_W) * dpr);
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      if (gl) gl.viewport(0, 0, canvas.width, canvas.height);
    }

    function drawScene(fovDeg) {
      if (!gl || !glOk) return;
      const pal = SC.palettes.filter(function (p) { return p.id === state.palette; })[0] || SC.palettes[0];
      const bg = hexRgb(pal.paper);
      gl.clearColor(bg[0], bg[1], bg[2], 1);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      const cam = orbitCamera({ yaw: state.camera.yaw, pitch: state.camera.pitch, dist: state.camera.dist, target: [0, 0, 0], fovDeg: fovDeg, near: 0.1, far: 200 });
      const proj = perspective(cam.fovDeg, LOGICAL_W / LOGICAL_H, cam.near, cam.far);
      const view = lookAt(cam.eye, cam.target, cam.up);
      const vp = mat4Multiply(proj, view);
      gl.uniformMatrix4fv(uni.uViewProj, false, vp);
      gl.uniform1f(uni.uFocal, canvas.height / (2 * Math.tan(deg2rad(cam.fovDeg) / 2)));
      gl.uniform1f(uni.uSizeScale, 1.0);

      const P = state.sim.p;
      const n3 = state.tier * 3;
      for (let i = 0; i < n3; i++) posF32[i] = P[i];
      gl.bindBuffer(gl.ARRAY_BUFFER, posBuf);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, posF32);
      gl.enableVertexAttribArray(loc.aPos);
      gl.vertexAttribPointer(loc.aPos, 3, gl.FLOAT, false, 0, 0);

      gl.bindBuffer(gl.ARRAY_BUFFER, styleBuf);
      gl.enableVertexAttribArray(loc.aColor);
      gl.vertexAttribPointer(loc.aColor, 3, gl.FLOAT, false, 20, 0);
      gl.enableVertexAttribArray(loc.aSize);
      gl.vertexAttribPointer(loc.aSize, 1, gl.FLOAT, false, 20, 12);
      gl.enableVertexAttribArray(loc.aAlpha);
      gl.vertexAttribPointer(loc.aAlpha, 1, gl.FLOAT, false, 20, 16);

      gl.depthMask(false);
      gl.drawArrays(gl.POINTS, 0, state.tier);
      gl.depthMask(true);
    }

    /* ---------- UI 引用 ---------- */
    const ui = {
      fps: $("fps"), particleCount: $("particle-count"), curShape: $("cur-shape"), curPalette: $("cur-palette"),
      curBeat: $("cur-beat"), beatLabel: $("beat-label"), seqProgress: $("seq-progress"), seqTime: $("seq-time"),
      btnPlay: $("btn-play"), btnReplay: $("btn-replay"), btnMode: $("btn-mode"), btnOrbit: $("btn-orbit"),
      btnCamReset: $("btn-camreset"), btnHelp: $("btn-help"), helpModal: $("help-modal"), helpClose: $("help-close"),
      rangeFlow: $("range-flow"), rangePointer: $("range-pointer"), rangeRadius: $("range-radius"),
      flowValue: $("flow-value"), pointerValue: $("pointer-value"), radiusValue: $("radius-value"),
      fallback: $("gl-fallback"), seqNote: $("seq-note"), statusLine: $("status-line"),
      tierNote: $("tier-note")
    };

    function announce(text) {
      if (!live) return;
      live.textContent = "";
      live.textContent = text;
    }

    function syncButtons() {
      for (const id of ["ridge", "fall", "plum", "drift"]) {
        const b = $("btn-shape-" + id);
        if (b) { b.classList.toggle("is-on", state.shape === id); b.setAttribute("aria-pressed", state.shape === id ? "true" : "false"); }
      }
      for (const id of ["mo", "dai", "zhe"]) {
        const b = $("btn-pal-" + id);
        if (b) { b.classList.toggle("is-on", state.palette === id); b.setAttribute("aria-pressed", state.palette === id ? "true" : "false"); }
      }
      for (const id of [6000, 12000, 20000]) {
        const b = $("btn-tier-" + id);
        if (b) { b.classList.toggle("is-on", state.tier === id); b.setAttribute("aria-pressed", state.tier === id ? "true" : "false"); }
      }
    }

    function setShape(id, fromUser) {
      if (!SC.shapes.some(function (s) { return s.id === id; })) return;
      state.shape = id;
      if (fromUser) { state.playing = false; state.wake = WAKE_STEPS; }
      fillStyleBuffer();
      syncButtons();
      announce("形态切换为 " + shapeName(id));
    }
    function setPalette(id, fromUser) {
      if (!SC.palettes.some(function (p) { return p.id === id; })) return;
      state.palette = id;
      if (fromUser) { state.playing = false; state.wake = WAKE_STEPS; }
      fillStyleBuffer();
      syncButtons();
      announce("色板切换为 " + paletteName(id));
    }
    function setTier(n) {
      state.tier = n;
      state.sim = createSim(state.shape, state.tier, SC, SC.sim.seed);
      allocBuffers(state.tier);
      syncButtons();
      announce("粒子数切换为 " + n + " 颗");
    }
    function resetCamera() {
      state.camera = { yaw: DEFAULTS.camera.yaw, pitch: DEFAULTS.camera.pitch, dist: DEFAULTS.camera.dist };
      announce("相机已复位");
    }
    function setAutoOrbit(on) {
      state.autoOrbit = !!on && !reduceMotion;
      if (ui.btnOrbit) {
        ui.btnOrbit.textContent = state.autoOrbit ? "自转：开" : "自转：关";
        ui.btnOrbit.setAttribute("aria-pressed", state.autoOrbit ? "true" : "false");
      }
    }
    function togglePlay() {
      if (reduceMotion) return;
      if (state.playing) {
        state.playing = false;
        state.wake = 0;
        setAutoOrbit(false);
        announce("展演已暂停");
      } else {
        if (state.seqT >= SC.sequence.duration) state.seqT = 0;
        state.playing = true;
        state.wake = 0;
        announce("展演开始播放");
      }
    }
    function replay() {
      if (reduceMotion) return;
      state.seqT = 0;
      state.playing = true;
      state.wake = 0;
      setAutoOrbit(false);
      announce("展演从头重播");
    }

    /* ---------- 指针 ---------- */
    function pointerWorldFromEvent(ev) {
      const rect = canvas.getBoundingClientRect();
      const sx = ((ev.clientX - rect.left) / (rect.width || 1)) * LOGICAL_W;
      const sy = ((ev.clientY - rect.top) / (rect.height || 1)) * LOGICAL_H;
      const cam = orbitCamera({ yaw: state.camera.yaw, pitch: state.camera.pitch, dist: state.camera.dist, target: [0, 0, 0], fovDeg: 45, near: 0.1, far: 200 });
      const f = vNorm(vSub(cam.target, cam.eye));
      const r = vNorm(vCross(f, cam.up));
      const u = vCross(r, f);
      const nx = (sx / LOGICAL_W) * 2 - 1;
      const ny = 1 - (sy / LOGICAL_H) * 2;
      const tanHalf = Math.tan(deg2rad(cam.fovDeg) / 2);
      const dir = vNorm([
        f[0] + r[0] * nx * tanHalf * (LOGICAL_W / LOGICAL_H) + u[0] * ny * tanHalf,
        f[1] + r[1] * nx * tanHalf * (LOGICAL_W / LOGICAL_H) + u[1] * ny * tanHalf,
        f[2] + r[2] * nx * tanHalf * (LOGICAL_W / LOGICAL_H) + u[2] * ny * tanHalf
      ]);
      if (Math.abs(dir[2]) < 1e-6) return null;
      const s = -cam.eye[2] / dir[2];
      if (s < 0) return null;
      return [cam.eye[0] + dir[0] * s, cam.eye[1] + dir[1] * s, 0];
    }

    function bindEvents() {
      if (canvas) {
        canvas.addEventListener("pointermove", function (ev) {
          if (state.dragging) {
            const dx = ev.clientX - state.lastX, dy = ev.clientY - state.lastY;
            state.lastX = ev.clientX;
            state.lastY = ev.clientY;
            state.dragMoved += Math.abs(dx) + Math.abs(dy);
            if (state.dragMoved > 6) {
              state.camera.yaw = state.camera.yaw + dx * 0.32;
              state.camera.pitch = clamp(state.camera.pitch - dy * 0.22, -12, 60);
              state.pointerWorld = null;
            }
          } else {
            state.pointerWorld = pointerWorldFromEvent(ev);
            if (!state.playing && state.pointerWorld) state.wake = WAKE_STEPS;
          }
        });
        canvas.addEventListener("pointerdown", function (ev) {
          state.dragging = true;
          state.dragMoved = 0;
          state.lastX = ev.clientX;
          state.lastY = ev.clientY;
          if (canvas.setPointerCapture) { try { canvas.setPointerCapture(ev.pointerId); } catch (e) { /* 忽略 */ } }
        });
        const endDrag = function (ev) {
          if (!state.dragging) return;
          state.dragging = false;
          if (ev && ev.pointerId !== undefined && canvas.releasePointerCapture) { try { canvas.releasePointerCapture(ev.pointerId); } catch (e) { /* 忽略 */ } }
          if (ev && ev.type === "pointerup") state.pointerWorld = pointerWorldFromEvent(ev);
        };
        canvas.addEventListener("pointerup", endDrag);
        canvas.addEventListener("pointercancel", endDrag);
        canvas.addEventListener("pointerleave", function () { state.pointerWorld = null; });
        canvas.addEventListener("wheel", function (ev) {
          ev.preventDefault();
          const d = ev.deltaY || 0;
          state.camera.dist = clamp(state.camera.dist * (1 + d * 0.0012), 8, 48);
        }, { passive: false });
      }

      const bind = function (id, fn) { const b = $(id); if (b) b.addEventListener("click", fn); };
      bind("btn-play", togglePlay);
      bind("btn-replay", replay);
      ["ridge", "fall", "plum", "drift"].forEach(function (id) {
        bind("btn-shape-" + id, function () { setShape(id, true); });
      });
      ["mo", "dai", "zhe"].forEach(function (id) {
        bind("btn-pal-" + id, function () { setPalette(id, true); });
      });
      [6000, 12000, 20000].forEach(function (n) {
        bind("btn-tier-" + n, function () { setTier(n); });
      });
      if (ui.btnMode) {
        ui.btnMode.addEventListener("click", function () {
          state.pointerMode = state.pointerMode === "attract" ? "repel" : "attract";
          ui.btnMode.textContent = state.pointerMode === "attract" ? "笔触模式：聚墨（吸引）" : "笔触模式：飞白（排斥）";
          ui.btnMode.setAttribute("aria-pressed", state.pointerMode === "repel" ? "true" : "false");
          announce(state.pointerMode === "attract" ? "笔触模式切换为 聚墨（吸引）" : "笔触模式切换为 飞白（排斥）");
        });
      }
      if (ui.btnOrbit) {
        ui.btnOrbit.addEventListener("click", function () {
          setAutoOrbit(!state.autoOrbit);
          announce(state.autoOrbit ? "相机自转已开启" : "相机自转已关闭");
        });
      }
      if (ui.btnCamReset) ui.btnCamReset.addEventListener("click", resetCamera);
      if (ui.btnHelp) {
        ui.btnHelp.addEventListener("click", function () {
          if (ui.helpModal) { ui.helpModal.hidden = false; if (ui.helpClose) ui.helpClose.focus(); }
        });
      }
      if (ui.helpClose) {
        ui.helpClose.addEventListener("click", function () {
          if (ui.helpModal) ui.helpModal.hidden = true;
          if (ui.btnHelp) ui.btnHelp.focus();
        });
      }
      if (ui.helpModal) {
        ui.helpModal.addEventListener("click", function (ev) { if (ev.target === ui.helpModal) ui.helpModal.hidden = true; });
      }
      if (ui.rangeFlow) {
        ui.rangeFlow.addEventListener("input", function () {
          state.flow = Number(ui.rangeFlow.value);
          if (ui.flowValue) ui.flowValue.textContent = state.flow.toFixed(2);
          if (!state.playing) state.wake = WAKE_STEPS;
        });
      }
      if (ui.rangePointer) {
        ui.rangePointer.addEventListener("input", function () {
          state.pointerStrength = Number(ui.rangePointer.value);
          if (ui.pointerValue) ui.pointerValue.textContent = state.pointerStrength.toFixed(2);
          if (!state.playing) state.wake = WAKE_STEPS;
        });
      }
      if (ui.rangeRadius) {
        ui.rangeRadius.addEventListener("input", function () {
          state.pointerRadius = Number(ui.rangeRadius.value);
          if (ui.radiusValue) ui.radiusValue.textContent = state.pointerRadius.toFixed(1);
        });
      }

      document.addEventListener("keydown", function (ev) {
        const tag = ev.target && ev.target.tagName ? ev.target.tagName.toUpperCase() : "";
        if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
        if (ev.metaKey || ev.ctrlKey || ev.altKey) return;
        const k = ev.key;
        if (k === "Escape") {
          if (ui.helpModal && !ui.helpModal.hidden) { ui.helpModal.hidden = true; if (ui.btnHelp) ui.btnHelp.focus(); }
          return;
        }
        if (tag === "BUTTON" && (k === " " || k === "Enter")) return;
        if (k === " " || k === "Spacebar") { ev.preventDefault(); togglePlay(); }
        else if (k === "1") { ev.preventDefault(); setShape("ridge", true); }
        else if (k === "2") { ev.preventDefault(); setShape("fall", true); }
        else if (k === "3") { ev.preventDefault(); setShape("plum", true); }
        else if (k === "4") { ev.preventDefault(); setShape("drift", true); }
        else if (k === "r" || k === "R") { ev.preventDefault(); resetCamera(); }
        else if (k === "h" || k === "H" || k === "?") { ev.preventDefault(); if (ui.helpModal) ui.helpModal.hidden = false; }
      });
    }

    /* ---------- 主循环 ---------- */
    let lastBeatSeen = -1;
    function frame(ts) {
      if (!state.lastTs) state.lastTs = ts;
      let raw = (ts - state.lastTs) / 1000;
      state.lastTs = ts;
      if (!(raw > 0)) raw = 0;
      if (raw > 0.1) raw = 0.1;

      state.fpsAcc += raw;
      state.fpsFrames += 1;
      if (state.fpsAcc >= 0.25) {
        state.fps = state.fpsFrames / state.fpsAcc;
        state.fpsAcc = 0;
        state.fpsFrames = 0;
      }

      const dt = SC.sim.dt;
      let steps = 0;
      if (state.playing) {
        state.acc += raw;
        steps = Math.floor(state.acc / dt);
        if (steps > SC.sim.maxSubSteps) { steps = SC.sim.maxSubSteps; state.acc = 0; }
        else state.acc -= steps * dt;
      } else if (state.wake > 0) {
        /* 暂停时的手动操作唤醒：只推进少量物理步，不推进展演时间 */
        state.acc = 0;
        steps = Math.min(state.wake, SC.sim.maxSubSteps, Math.max(1, Math.round(raw / dt)));
        state.wake -= steps;
      } else {
        state.acc = 0;
      }

      let stepFlow = state.flow;
      if (state.playing) {
        state.seqT += steps * dt;
        if (state.seqT >= SC.sequence.duration) {
          state.seqT = SC.sequence.duration;
          state.playing = false;
          announce("展演已到达末尾，可点击重播或手动切换形态");
        }
        const tl = timelineAt(SC.sequence, state.seqT);
        if (tl.shape !== state.shape) { state.shape = tl.shape; fillStyleBuffer(); syncButtons(); }
        if (tl.palette !== state.palette) { state.palette = tl.palette; fillStyleBuffer(); syncButtons(); }
        state.camera.yaw = tl.camera.yaw;
        state.camera.pitch = tl.camera.pitch;
        state.camera.dist = tl.camera.dist;
        stepFlow = state.flow * tl.flow;
        if (tl.beatIndex !== lastBeatSeen) {
          lastBeatSeen = tl.beatIndex;
          announce("进入节拍 " + (tl.beatIndex + 1) + "：" + shapeName(tl.shape) + " · " + paletteName(tl.palette));
        }
      } else if (state.autoOrbit && !state.dragging && !reduceMotion) {
        /* 自转只在暂停 / 静止状态生效（默认关，暂停即冻结）；播放中相机由展演序列驱动 */
        state.camera.yaw += 4 * raw;
      }

      const params = {
        stiffness: SC.sim.stiffness,
        damping: SC.sim.damping,
        flowAmp: reduceMotion ? 0 : stepFlow,
        dt: dt
      };
      let pointerObj = null;
      if (state.pointerWorld && !state.dragging) {
        pointerObj = {
          x: state.pointerWorld[0], y: state.pointerWorld[1], z: state.pointerWorld[2],
          radius: state.pointerRadius, strength: state.pointerStrength, mode: state.pointerMode
        };
      }
      for (let s = 0; s < steps; s++) stepSim(state.sim, state.shape, state.tier, SC, params, pointerObj);

      resizeCanvas();
      drawScene(45);
      updateHud(steps);
      requestAnimationFrame(frame);
    }

    function updateHud(steps) {
      state.hudTimer += 1;
      const tl = timelineAt(SC.sequence, state.seqT);
      if (ui.fps) ui.fps.textContent = state.fps > 0 ? state.fps.toFixed(0) + " fps" : "— fps";
      if (ui.particleCount) ui.particleCount.textContent = String(state.tier);
      if (ui.curShape) ui.curShape.textContent = shapeName(state.shape);
      if (ui.curPalette) ui.curPalette.textContent = paletteName(state.palette);
      if (ui.curBeat) ui.curBeat.textContent = (tl.beatIndex + 1) + " / " + SC.sequence.beats.length;
      if (ui.beatLabel) ui.beatLabel.textContent = SC.sequence.beats[tl.beatIndex].title;
      if (ui.seqProgress) { ui.seqProgress.value = Math.round(state.seqT * 10) / 10; ui.seqProgress.max = SC.sequence.duration; }
      if (ui.seqTime) ui.seqTime.textContent = fmtTime(state.seqT) + " / " + fmtTime(SC.sequence.duration);
      if (ui.btnPlay) ui.btnPlay.textContent = state.playing ? "❚❚ 暂停展演" : "▶ 播放展演";
      if (ui.statusLine) {
        ui.statusLine.textContent = "粒子 " + state.tier + " · " + shapeName(state.shape) + " · " + paletteName(state.palette) +
          " · 相机 yaw " + state.camera.yaw.toFixed(1) + "° / pitch " + state.camera.pitch.toFixed(1) + "° / dist " + state.camera.dist.toFixed(1) +
          " · " + (state.playing ? "播放中" : "已暂停") + " · 步数 " + state.sim.steps;
      }
      if (canvas) {
        canvas.setAttribute("aria-label", "粒子山水画面：" + shapeName(state.shape) + "，色板 " + paletteName(state.palette) + "，" + state.tier + " 颗粒子，" + (state.playing ? "展演播放中" : "已暂停"));
      }
    }

    /* ---------- 启动 ---------- */
    function initUIValues() {
      if (ui.rangeFlow) { ui.rangeFlow.value = String(state.flow); if (ui.flowValue) ui.flowValue.textContent = state.flow.toFixed(2); }
      if (ui.rangePointer) { ui.rangePointer.value = String(state.pointerStrength); if (ui.pointerValue) ui.pointerValue.textContent = state.pointerStrength.toFixed(2); }
      setAutoOrbit(state.autoOrbit);
      if (ui.rangeRadius) { ui.rangeRadius.value = String(state.pointerRadius); if (ui.radiusValue) ui.radiusValue.textContent = state.pointerRadius.toFixed(1); }
      if (reduceMotion) {
        if (ui.btnPlay) { ui.btnPlay.disabled = true; ui.btnPlay.textContent = "已按系统偏好停用自动展演"; }
        if (ui.btnReplay) ui.btnReplay.disabled = true;
        if (ui.seqNote) ui.seqNote.textContent = "已按系统「减少动态效果」偏好停用自动展演与流场；仍可手动切换形态、色板与笔触。";
      }
    }

    function start() {
      glOk = initGL();
      if (!glOk) {
        if (ui.fallback) ui.fallback.hidden = false;
        if (canvas) { canvas.hidden = true; if (canvas.parentNode && canvas.parentNode.classList) canvas.parentNode.classList.add("is-fallback"); }
      }
      initUIValues();
      syncButtons();
      bindEvents();
      announce("展演就绪：" + shapeName(state.shape) + "，" + state.tier + " 颗粒子");
      requestAnimationFrame(frame);
    }

    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
    else start();
  })();
}
