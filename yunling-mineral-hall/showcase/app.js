/* 云岭矿物馆 · 晶体与岩层可交互 3D 展厅
 * 第一段：纯函数引擎（矩阵、透视投影、lookAt、世界→屏幕、导览插值、拾取、碰撞夹取、缓动、灯光）。
 *   不访问 document / window，可在 Node 里 require 复算 worked.json。
 * 第二段：浏览器端（原生 WebGL 1.0 渲染 + 交互），放在 if (typeof document !== "undefined") 守卫内。
 * 全文件不取随机数、不读系统时钟，不访问网络，不依赖任何第三方库。
 */

/* ======================= 纯函数引擎 ======================= */

function deg2rad(d) { return (d * Math.PI) / 180; }
function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }
function round4(n) { return Math.round((n + Number.EPSILON) * 10000) / 10000; }

function easeValue(u) {
  const x = clamp(Number(u) || 0, 0, 1);
  return x * x * (3 - 2 * x);
}

function easeName(u) {
  return "smoothstep";
}

/* ---------- 向量 ---------- */
function vSub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
function vCross(a, b) {
  return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
}
function vDot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
function vLen(a) { return Math.sqrt(vDot(a, a)); }
function vNorm(a) {
  const l = vLen(a);
  if (l < 1e-12) return [0, 0, 0];
  return [a[0] / l, a[1] / l, a[2] / l];
}

/* ---------- 相机基向量 ---------- */
function cameraForward(yawDeg, pitchDeg) {
  const y = deg2rad(yawDeg), p = deg2rad(pitchDeg);
  return [Math.sin(y) * Math.cos(p), Math.sin(p), -Math.cos(y) * Math.cos(p)];
}
function cameraRight(yawDeg) {
  const y = deg2rad(yawDeg);
  return [Math.cos(y), 0, Math.sin(y)];
}
function cameraTarget(pos, yawDeg, pitchDeg) {
  const f = cameraForward(yawDeg, pitchDeg);
  return [pos[0] + f[0], pos[1] + f[1], pos[2] + f[2]];
}

/* ---------- 4×4 矩阵（列主序，供 WebGL uniformMatrix4fv 直接使用） ---------- */
function mat4Identity() {
  const m = new Float32Array(16);
  m[0] = 1; m[5] = 1; m[10] = 1; m[15] = 1;
  return m;
}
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

/* ---------- 世界 → 屏幕 ---------- */
function projectPoint(cam, world, width, height) {
  const aspect = width / height;
  const near = cam.near === undefined ? 0.1 : cam.near;
  const far = cam.far === undefined ? 80 : cam.far;
  const fov = cam.fov === undefined ? 60 : cam.fov;
  const target = cameraTarget(cam.pos, cam.yaw, cam.pitch);
  const view = lookAt(cam.pos, target, [0, 1, 0]);
  const proj = perspective(fov, aspect, near, far);
  const vp = mat4Multiply(proj, view);
  const x = world[0], y = world[1], z = world[2];
  const cx = vp[0] * x + vp[4] * y + vp[8] * z + vp[12];
  const cy = vp[1] * x + vp[5] * y + vp[9] * z + vp[13];
  const cz = vp[2] * x + vp[6] * y + vp[10] * z + vp[14];
  const cw = vp[3] * x + vp[7] * y + vp[11] * z + vp[15];
  let sx = 0, sy = 0, visible = false;
  if (cw > near) {
    const nx = cx / cw, ny = cy / cw, nz = cz / cw;
    sx = (nx * 0.5 + 0.5) * width;
    sy = (0.5 - ny * 0.5) * height;
    visible = nz >= -1 && nz <= 1 && sx >= 0 && sx <= width && sy >= 0 && sy <= height;
  }
  return { sx: round4(sx), sy: round4(sy), depth: round4(cw), visible: visible };
}

function projectAll(cam, exhibits, width, height) {
  return exhibits.map(function (ex) {
    const p = projectPoint(cam, ex.anchor, width, height);
    return { id: ex.id, sx: p.sx, sy: p.sy, depth: p.depth, visible: p.visible };
  });
}

/* ---------- 拾取 ---------- */
function pickExhibitDetail(sx, sy, projected, threshold) {
  const thr = threshold === undefined ? 44 : threshold;
  let best = null;
  for (let i = 0; i < projected.length; i++) {
    const p = projected[i];
    if (!p.visible) continue;
    const d = Math.sqrt((p.sx - sx) * (p.sx - sx) + (p.sy - sy) * (p.sy - sy));
    if (d <= thr && (best === null || d < best.distance)) best = { id: p.id, distance: round4(d) };
  }
  return best;
}
function pickExhibit(sx, sy, projected, threshold) {
  const hit = pickExhibitDetail(sx, sy, projected, threshold);
  return hit ? hit.id : null;
}

/* ---------- 导览相机插值 ---------- */
function tourCameraAt(t, tour) {
  const wps = tour.waypoints;
  const dur = tour.duration;
  const time = clamp(Number(t) || 0, 0, dur);
  if (time <= wps[0].t) {
    return { t: round4(time), pos: wps[0].pos.slice(), yaw: wps[0].yaw, pitch: wps[0].pitch, segment: 0, u: 0, eased: 0 };
  }
  const last = wps.length - 1;
  if (time >= wps[last].t) {
    return { t: round4(time), pos: wps[last].pos.slice(), yaw: wps[last].yaw, pitch: wps[last].pitch, segment: last - 1, u: 1, eased: 1 };
  }
  let seg = 0;
  for (let i = 0; i < last; i++) {
    if (time >= wps[i].t && time <= wps[i + 1].t) { seg = i; break; }
  }
  const a = wps[seg], b = wps[seg + 1];
  const span = b.t - a.t;
  const u = span > 0 ? (time - a.t) / span : 0;
  const e = easeValue(u);
  const pos = [
    round4(a.pos[0] + (b.pos[0] - a.pos[0]) * e),
    round4(a.pos[1] + (b.pos[1] - a.pos[1]) * e),
    round4(a.pos[2] + (b.pos[2] - a.pos[2]) * e)
  ];
  const yaw = round4(a.yaw + (b.yaw - a.yaw) * e);
  const pitch = round4(a.pitch + (b.pitch - a.pitch) * e);
  return { t: round4(time), pos: pos, yaw: yaw, pitch: pitch, segment: seg, u: round4(u), eased: round4(e) };
}

/* ---------- 碰撞夹取 ---------- */
function clampToHall(pos, bounds, margin) {
  const m = margin === undefined ? 0.45 : margin;
  const xLo = bounds.xMin + m, xHi = bounds.xMax - m;
  const zLo = bounds.zMin + m, zHi = bounds.zMax - m;
  const x = xHi < xLo ? (bounds.xMin + bounds.xMax) / 2 : clamp(pos[0], xLo, xHi);
  const z = zHi < zLo ? (bounds.zMin + bounds.zMax) / 2 : clamp(pos[2], zLo, zHi);
  return [round4(x), round4(pos[1]), round4(z)];
}
function effectiveArea(a, areas, m) {
  const openX = !!a.openX;
  return {
    xLo: a.xMin + (openX ? 0 : m),
    xHi: a.xMax - (openX ? 0 : m),
    zLo: a.zMin + m,
    zHi: a.zMax - m
  };
}
function clampToWalkable(pos, areas, margin) {
  const m = margin === undefined ? 0.45 : margin;
  const effs = [];
  for (let i = 0; i < areas.length; i++) {
    const ef = effectiveArea(areas[i], areas, m);
    effs.push(ef);
    if (ef.xHi >= ef.xLo && ef.zHi >= ef.zLo && pos[0] >= ef.xLo && pos[0] <= ef.xHi && pos[2] >= ef.zLo && pos[2] <= ef.zHi) {
      return [round4(pos[0]), round4(pos[1]), round4(pos[2])];
    }
  }
  let best = null, bestD = Infinity;
  for (let i = 0; i < effs.length; i++) {
    const ef = effs[i];
    const cx = ef.xHi < ef.xLo ? (ef.xLo + ef.xHi) / 2 : clamp(pos[0], ef.xLo, ef.xHi);
    const cz = ef.zHi < ef.zLo ? (ef.zLo + ef.zHi) / 2 : clamp(pos[2], ef.zLo, ef.zHi);
    const d = (cx - pos[0]) * (cx - pos[0]) + (cz - pos[2]) * (cz - pos[2]);
    if (d < bestD) { bestD = d; best = [round4(cx), round4(pos[1]), round4(cz)]; }
  }
  return best || [round4(pos[0]), round4(pos[1]), round4(pos[2])];
}

/* ---------- 移动一步 ---------- */
function moveStep(pos, keys, yawDeg, dt, speed, areas, margin) {
  let f = keys.forward || 0;
  let s = keys.strafe || 0;
  if (f === 0 && s === 0) return pos.slice();
  const fwd = cameraForward(yawDeg, 0);
  const right = cameraRight(yawDeg);
  let vx = fwd[0] * f + right[0] * s;
  let vz = fwd[2] * f + right[2] * s;
  const len = Math.sqrt(vx * vx + vz * vz);
  if (len > 0) { vx /= len; vz /= len; }
  const dist = speed * dt;
  const next = [pos[0] + vx * dist, pos[1], pos[2] + vz * dist];
  return clampToWalkable(next, areas, margin);
}

function turnStep(yaw, pitch, keys, dt, turnSpeed, pitchMin, pitchMax) {
  let y = yaw, p = pitch;
  if (keys.turn) y += keys.turn * turnSpeed * dt;
  if (y > 180) y -= 360;
  if (y < -180) y += 360;
  p = clamp(p, pitchMin, pitchMax);
  return { yaw: round4(y), pitch: round4(p) };
}

/* ---------- 灯光 ---------- */
function lightFor(mode, lights) {
  return mode === "night" ? lights.night : lights.day;
}

/* ---------- 杂项 ---------- */
function formatTourTime(t) {
  const v = Math.max(0, Number(t) || 0);
  const whole = Math.floor(v);
  const tenth = Math.floor((v - whole) * 10);
  return String(Math.floor(whole / 60)).padStart(2, "0") + ":" + String(whole % 60).padStart(2, "0") + "." + tenth;
}
function hallOfPos(pos, halls) {
  for (let i = 0; i < halls.length; i++) {
    const b = halls[i].bounds;
    if (pos[0] >= b.xMin && pos[0] <= b.xMax && pos[2] >= b.zMin && pos[2] <= b.zMax) return halls[i].id;
  }
  return null;
}

const engine = {
  deg2rad: deg2rad,
  clamp: clamp,
  round4: round4,
  easeValue: easeValue,
  easeName: easeName,
  vSub: vSub, vCross: vCross, vDot: vDot, vLen: vLen, vNorm: vNorm,
  cameraForward: cameraForward,
  cameraRight: cameraRight,
  cameraTarget: cameraTarget,
  mat4Identity: mat4Identity,
  mat4Multiply: mat4Multiply,
  perspective: perspective,
  lookAt: lookAt,
  projectPoint: projectPoint,
  projectAll: projectAll,
  pickExhibit: pickExhibit,
  pickExhibitDetail: pickExhibitDetail,
  tourCameraAt: tourCameraAt,
  clampToHall: clampToHall,
  clampToWalkable: clampToWalkable,
  moveStep: moveStep,
  turnStep: turnStep,
  lightFor: lightFor,
  formatTourTime: formatTourTime,
  hallOfPos: hallOfPos
};

if (typeof module !== "undefined" && module.exports) {
  module.exports = engine;
}

/* ======================= 浏览器端：原生 WebGL 1.0 展厅 ======================= */
if (typeof document !== "undefined") {
  (function () {
    const EX = (typeof globalThis !== "undefined" && globalThis.EXHIBIT_DATA) ? globalThis.EXHIBIT_DATA : null;
    const HD = (typeof globalThis !== "undefined" && globalThis.HALL_DATA) ? globalThis.HALL_DATA : null;
    if (!EX || !HD) return;

    const exhibits = EX.exhibits;
    const LOGICAL_W = HD.canvas.width, LOGICAL_H = HD.canvas.height;
    const WALK_AREAS = HD.halls.map(function (h) { return h.bounds; }).concat(HD.corridors.map(function (c) {
      var wb = Object.assign({}, c.walkBounds);
      wb.openX = c.openX === true;
      return wb;
    }));
    const EYE = HD.eyeHeight;
    const MOVE = HD.movement;
    const PITCH_MIN = MOVE.pitchMin, PITCH_MAX = MOVE.pitchMax;
    const HOTSPOT_NEAR_DEPTH = 13; // 展品在相机前方深度 ≤ 13 m 显示「圆点 + 展品名」胶囊；更远的只留圆点，避免远处展品在画面里堆叠
    const reduceMotion = (typeof window.matchMedia === "function") && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const $ = function (id) { return document.getElementById(id); };
    const canvas = $("gl");
    const hotspotsBox = $("hotspots");
    const fallback = $("gl-fallback");
    const live = $("live");
    const minimap = $("minimap");

    /* ---------- 小矩阵工具（列主序） ---------- */
    function mTranslate(x, y, z) { const m = mat4Identity(); m[12] = x; m[13] = y; m[14] = z; return m; }
    function mScale(x, y, z) { const m = mat4Identity(); m[0] = x; m[5] = y; m[10] = z; return m; }
    function mRotY(deg) { const a = deg2rad(deg), c = Math.cos(a), s = Math.sin(a); const m = mat4Identity(); m[0] = c; m[2] = -s; m[8] = s; m[10] = c; return m; }
    function mRotX(deg) { const a = deg2rad(deg), c = Math.cos(a), s = Math.sin(a); const m = mat4Identity(); m[5] = c; m[6] = s; m[9] = -s; m[10] = c; return m; }
    function mRotZ(deg) { const a = deg2rad(deg), c = Math.cos(a), s = Math.sin(a); const m = mat4Identity(); m[0] = c; m[1] = s; m[4] = -s; m[5] = c; return m; }
    function mChain() {
      let out = arguments[0];
      for (let i = 1; i < arguments.length; i++) out = mat4Multiply(out, arguments[i]);
      return out;
    }
    function normalMat3(m) {
      const A00 = m[0], A01 = m[4], A02 = m[8];
      const A10 = m[1], A11 = m[5], A12 = m[9];
      const A20 = m[2], A21 = m[6], A22 = m[10];
      const det = A00 * (A11 * A22 - A12 * A21) - A01 * (A10 * A22 - A12 * A20) + A02 * (A10 * A21 - A11 * A20);
      const inv = 1 / (Math.abs(det) < 1e-12 ? 1e-12 : det);
      return new Float32Array([
        (A11 * A22 - A12 * A21) * inv, (A02 * A21 - A01 * A22) * inv, (A01 * A12 - A02 * A11) * inv,
        (A12 * A20 - A10 * A22) * inv, (A00 * A22 - A02 * A20) * inv, (A02 * A10 - A00 * A12) * inv,
        (A10 * A21 - A11 * A20) * inv, (A01 * A20 - A00 * A21) * inv, (A00 * A11 - A01 * A10) * inv
      ]);
    }
    function hexRgb(hex) {
      const h = String(hex).replace("#", "");
      const n = parseInt(h.length === 3 ? h.split("").map(function (c) { return c + c; }).join("") : h, 16);
      return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
    }
    function shade(rgb, k) { return [clamp(rgb[0] * k, 0, 1), clamp(rgb[1] * k, 0, 1), clamp(rgb[2] * k, 0, 1)]; }
    function mixRgb(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }

    /* ---------- 程序化几何（交错 [px,py,pz,nx,ny,nz]） ---------- */
    function pushTri(out, a, b, c) {
      const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
      const vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
      let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      const l = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
      nx /= l; ny /= l; nz /= l;
      [a, b, c].forEach(function (p) { out.push(p[0], p[1], p[2], nx, ny, nz); });
    }
    function pushQuad(out, a, b, c, d) { pushTri(out, a, b, c); pushTri(out, a, c, d); }
    function makeBoxGeom() {
      const o = [];
      const x = 0.5, y = 0.5, z = 0.5;
      pushQuad(o, [x, -y, z], [x, -y, -z], [x, y, -z], [x, y, z]);
      pushQuad(o, [-x, -y, -z], [-x, -y, z], [-x, y, z], [-x, y, -z]);
      pushQuad(o, [-x, y, z], [x, y, z], [x, y, -z], [-x, y, -z]);
      pushQuad(o, [-x, -y, -z], [x, -y, -z], [x, -y, z], [-x, -y, z]);
      pushQuad(o, [-x, -y, z], [x, -y, z], [x, y, z], [-x, y, z]);
      pushQuad(o, [x, -y, -z], [-x, -y, -z], [-x, y, -z], [x, y, -z]);
      return new Float32Array(o);
    }
    function makePrismGeom() {
      const o = [];
      const N = 6, r = 1;
      for (let i = 0; i < N; i++) {
        const a0 = (i / N) * Math.PI * 2, a1 = ((i + 1) / N) * Math.PI * 2;
        const x0 = Math.cos(a0) * r, z0 = Math.sin(a0) * r;
        const x1 = Math.cos(a1) * r, z1 = Math.sin(a1) * r;
        pushQuad(o, [x0, 0, z0], [x1, 0, z1], [x1, 1, z1], [x0, 1, z0]);
        pushTri(o, [0, 1, 0], [x0, 1, z0], [x1, 1, z1]);
        pushTri(o, [0, 0, 0], [x1, 0, z1], [x0, 0, z0]);
      }
      return new Float32Array(o);
    }
    function makeOctaGeom() {
      const o = [];
      const top = [0, 1, 0], bot = [0, -1, 0];
      const ring = [[1, 0, 0], [0, 0, 1], [-1, 0, 0], [0, 0, -1]];
      for (let i = 0; i < 4; i++) {
        const a = ring[i], b = ring[(i + 1) % 4];
        pushTri(o, top, a, b);
        pushTri(o, bot, b, a);
      }
      return new Float32Array(o);
    }
    function makeSphereGeom() {
      const o = [];
      const RINGS = 10, SEGS = 16;
      for (let r = 0; r < RINGS; r++) {
        const t0 = (r / RINGS) * Math.PI, t1 = ((r + 1) / RINGS) * Math.PI;
        for (let s = 0; s < SEGS; s++) {
          const p0 = (s / SEGS) * Math.PI * 2, p1 = ((s + 1) / SEGS) * Math.PI * 2;
          const pt = function (t, p) { return [Math.sin(t) * Math.cos(p), Math.cos(t), Math.sin(t) * Math.sin(p)]; };
          const a = pt(t0, p0), b = pt(t0, p1), c = pt(t1, p1), d = pt(t1, p0);
          pushQuad(o, a, b, c, d);
        }
      }
      return new Float32Array(o);
    }

    /* ---------- 场景零件 ---------- */
    const parts = [];
    function addPart(shape, model, rgb) { parts.push({ shape: shape, model: model, rgb: rgb }); }

    function buildSceneParts() {
      const WH = HD.wallHeight;
      HD.halls.forEach(function (hall) {
        const b = hall.bounds;
        const w = b.xMax - b.xMin, d = b.zMax - b.zMin;
        const cx = (b.xMin + b.xMax) / 2, cz = (b.zMin + b.zMax) / 2;
        const floor = hexRgb(hall.floor), wall = hexRgb(hall.wall), ceil = hexRgb(hall.ceiling), accent = hexRgb(hall.accent);
        addPart("box", mChain(mTranslate(cx, -0.05, cz), mScale(w, 0.1, d)), floor);
        addPart("box", mChain(mTranslate(cx, WH + 0.05, cz), mScale(w, 0.1, d)), ceil);
        addPart("box", mChain(mTranslate(cx, WH - 0.12, cz), mScale(w * 0.72, 0.08, 0.3)), mixRgb(accent, floor, 0.35));
        addPart("box", mChain(mTranslate(cx, WH / 2, b.zMin - 0.15), mScale(w + 0.3, WH, 0.3)), wall);
        addPart("box", mChain(mTranslate(cx, WH / 2, b.zMax + 0.15), mScale(w + 0.3, WH, 0.3)), wall);
        ["xMin", "xMax"].forEach(function (side) {
          const at = side === "xMin" ? b.xMin - 0.15 : b.xMax + 0.15;
          const door = HD.doors.filter(function (dr) { return dr.hall === hall.id && dr.wall === side; })[0];
          if (!door) {
            addPart("box", mChain(mTranslate(at, WH / 2, cz), mScale(0.3, WH, d + 0.3)), wall);
            return;
          }
          const zL = b.zMin, zR = b.zMax;
          const dL = door.zCenter - door.width / 2, dR = door.zCenter + door.width / 2;
          const segL = dL - zL, segR = zR - dR;
          if (segL > 0.01) addPart("box", mChain(mTranslate(at, WH / 2, zL + segL / 2), mScale(0.3, WH, segL)), wall);
          if (segR > 0.01) addPart("box", mChain(mTranslate(at, WH / 2, dR + segR / 2), mScale(0.3, WH, segR)), wall);
          addPart("box", mChain(mTranslate(at, (WH + door.height) / 2, door.zCenter), mScale(0.3, WH - door.height, door.width)), wall);
          addPart("box", mChain(mTranslate(at, door.height / 2, dL - 0.07), mScale(0.42, door.height, 0.14)), shade(accent, 0.72));
          addPart("box", mChain(mTranslate(at, door.height / 2, dR + 0.07), mScale(0.42, door.height, 0.14)), shade(accent, 0.72));
        });
        hall.pedestals.forEach(function (pd) {
          const ex = exhibits.filter(function (e) { return e.id === pd.exhibit; })[0];
          const exColor = ex ? hexRgb(ex.color) : [0.8, 0.8, 0.8];
          addPart("box", mChain(mTranslate(pd.x, pd.h / 2, pd.z), mScale(pd.w, pd.h, pd.d)), shade(wall, 0.72));
          addPart("box", mChain(mTranslate(pd.x, pd.h + 0.06, pd.z), mScale(pd.w * 1.06, 0.12, pd.d * 1.06)), mixRgb(exColor, [0.1, 0.1, 0.14], 0.45));
        });
      });
      HD.corridors.forEach(function (cor) {
        const b = cor.bounds;
        const w = b.xMax - b.xMin, d = b.zMax - b.zMin;
        const cx = (b.xMin + b.xMax) / 2, cz = (b.zMin + b.zMax) / 2;
        addPart("box", mChain(mTranslate(cx, -0.05, cz), mScale(w, 0.1, d)), hexRgb(cor.floor));
        addPart("box", mChain(mTranslate(cx, WH + 0.05, cz), mScale(w, 0.1, d)), hexRgb(cor.ceiling));
        addPart("box", mChain(mTranslate(cx, WH / 2, b.zMin - 0.15), mScale(w, WH, 0.3)), hexRgb(cor.wall));
        addPart("box", mChain(mTranslate(cx, WH / 2, b.zMax + 0.15), mScale(w, WH, 0.3)), hexRgb(cor.wall));
      });
      exhibits.forEach(function (ex, idx) {
        const from = parts.length;
        addExhibitParts(ex);
        for (let i = from; i < parts.length; i++) parts[i].bob = idx * 1.7;
      });
    }

    function addExhibitParts(ex) {
      const p = ex.position;
      const base = hexRgb(ex.color);
      const dark = shade(base, 0.7);
      const light = shade(base, 1.0);
      if (ex.geometry === "cluster") {
        addPart("prism", mChain(mTranslate(p[0], p[1] - 0.5, p[2]), mRotY(12), mScale(0.3, 1.05, 0.3)), light);
        for (let i = 0; i < 4; i++) {
          const ang = i * 90 + 30;
          const off = 0.2;
          const ox = Math.cos(deg2rad(ang)) * off, oz = Math.sin(deg2rad(ang)) * off;
          addPart("prism", mChain(
            mTranslate(p[0] + ox, p[1] - 0.42, p[2] + oz),
            mRotY(ang), mRotZ(26), mScale(0.14, 0.62, 0.14)
          ), i % 2 === 0 ? dark : mixRgb(base, [1, 1, 1], 0.25));
        }
      } else if (ex.geometry === "octa") {
        addPart("octa", mChain(mTranslate(p[0], p[1], p[2]), mRotY(18), mScale(0.52, 0.62, 0.52)), light);
      } else if (ex.geometry === "sphere") {
        addPart("sphere", mChain(mTranslate(p[0], p[1], p[2]), mScale(0.46, 0.46, 0.46)), light);
      } else if (ex.geometry === "prism") {
        addPart("prism", mChain(mTranslate(p[0], p[1] - 0.52, p[2]), mRotY(10), mScale(0.38, 1.12, 0.38)), light);
      } else if (ex.geometry === "layered") {
        const sizes = [1.0, 0.86, 0.72, 0.58];
        for (let i = 0; i < 4; i++) {
          const s = sizes[i];
          addPart("box", mChain(mTranslate(p[0], p[1] - 0.42 + i * 0.25, p[2]), mRotY(i * 7), mScale(s, 0.24, s)), mixRgb(dark, base, i * 0.22));
        }
      } else if (ex.geometry === "sheet") {
        for (let i = 0; i < 5; i++) {
          addPart("box", mChain(mTranslate(p[0], p[1] - 0.3 + i * 0.13, p[2]), mRotY(i * 9), mScale(0.92 - i * 0.06, 0.05, 0.92 - i * 0.06)), mixRgb(dark, base, i * 0.18));
        }
      } else {
        addPart("box", mChain(mTranslate(p[0], p[1], p[2]), mScale(0.8, 0.5, 0.8)), light);
      }
    }

    /* ---------- WebGL ---------- */
    let gl = null, prog = null, uni = {}, geom = {}, glOk = false;
    const VS = [
      "attribute vec3 aPos;",
      "attribute vec3 aNormal;",
      "uniform mat4 uModel;",
      "uniform mat3 uNormalMat;",
      "uniform mat4 uViewProj;",
      "varying vec3 vNormal;",
      "varying vec3 vWorld;",
      "void main(){",
      "  vec4 wp = uModel * vec4(aPos, 1.0);",
      "  vWorld = wp.xyz;",
      "  vNormal = uNormalMat * aNormal;",
      "  gl_Position = uViewProj * wp;",
      "}"
    ].join("\n");
    const FS = [
      "precision mediump float;",
      "varying vec3 vNormal;",
      "varying vec3 vWorld;",
      "uniform vec3 uBase;",
      "uniform vec3 uEye;",
      "uniform vec3 uAmbient;",
      "uniform float uAmbientK;",
      "uniform vec3 uDir;",
      "uniform vec3 uDirColor;",
      "uniform float uDirK;",
      "uniform float uSpecK;",
      "uniform float uSpecPower;",
      "uniform vec3 uLampPos;",
      "uniform vec3 uLampColor;",
      "uniform float uLampK;",
      "void main(){",
      "  vec3 N = normalize(vNormal);",
      "  vec3 L = normalize(uDir);",
      "  vec3 V = normalize(uEye - vWorld);",
      "  vec3 H = normalize(L + V);",
      "  float diff = max(dot(N, L), 0.0);",
      "  float spec = pow(max(dot(N, H), 0.0), uSpecPower);",
      "  vec3 col = uBase * (uAmbient * uAmbientK + uDirColor * uDirK * diff) + uDirColor * uSpecK * spec;",
      "  vec3 Lp = uLampPos - vWorld;",
      "  float d2 = dot(Lp, Lp);",
      "  float lam = max(dot(N, normalize(Lp)), 0.0) / (1.0 + 0.08 * d2);",
      "  col += uBase * uLampColor * uLampK * lam * 2.0 + uLampColor * uLampK * spec * 0.6;",
      "  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);",
      "}"
    ].join("\n");

    function compileShader(type, src) {
      const sh = gl.createShader(type);
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      return sh;
    }
    function initGL() {
      try {
        gl = canvas.getContext("webgl", { antialias: true, alpha: false }) || canvas.getContext("experimental-webgl");
      } catch (err) { gl = null; }
      if (!gl) return false;
      const vs = compileShader(gl.VERTEX_SHADER, VS);
      const fs = compileShader(gl.FRAGMENT_SHADER, FS);
      prog = gl.createProgram();
      gl.attachShader(prog, vs);
      gl.attachShader(prog, fs);
      gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { gl = null; return false; }
      gl.useProgram(prog);
      ["uModel", "uNormalMat", "uViewProj", "uBase", "uEye", "uAmbient", "uAmbientK", "uDir", "uDirColor", "uDirK", "uSpecK", "uSpecPower", "uLampPos", "uLampColor", "uLampK"].forEach(function (n) {
        uni[n] = gl.getUniformLocation(prog, n);
      });
      const geomDefs = { box: makeBoxGeom(), prism: makePrismGeom(), octa: makeOctaGeom(), sphere: makeSphereGeom() };
      Object.keys(geomDefs).forEach(function (k) {
        const buf = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, buf);
        gl.bufferData(gl.ARRAY_BUFFER, geomDefs[k], gl.STATIC_DRAW);
        geom[k] = { buf: buf, count: geomDefs[k].length / 6 };
      });
      const locPos = gl.getAttribLocation(prog, "aPos");
      const locNrm = gl.getAttribLocation(prog, "aNormal");
      gl.enableVertexAttribArray(locPos);
      gl.enableVertexAttribArray(locNrm);
      gl.enable(gl.DEPTH_TEST);
      gl.enable(gl.CULL_FACE);
      gl.cullFace(gl.BACK);
      gl.clearColor(0.05, 0.06, 0.1, 1);
      rendererLoc = { pos: locPos, nrm: locNrm };
      return true;
    }
    let rendererLoc = { pos: 0, nrm: 1 };

    function resizeCanvas() {
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(2.5, Math.max(1, window.devicePixelRatio || 1));
      const cssW = Math.max(240, rect.width || 960);
      const w = Math.round(cssW * dpr), h = Math.round(cssW * (LOGICAL_H / LOGICAL_W) * dpr);
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      if (gl) gl.viewport(0, 0, canvas.width, canvas.height);
    }

    /* ---------- 状态 ---------- */
    const state = {
      cam: {
        pos: HD.camera.pos.slice(),
        yaw: HD.camera.yaw,
        pitch: HD.camera.pitch,
        fov: HD.camera.fov,
        near: HD.camera.near,
        far: HD.camera.far
      },
      lightMode: "day",
      selected: null,
      keys: { forward: 0, strafe: 0, turn: 0 },
      tour: { playing: false, t: 0 },
      dragging: false,
      dragMoved: 0,
      lastX: 0,
      lastY: 0,
      lastTs: 0
    };
    let visualTime = 0;

    /* ---------- 渲染 ---------- */
    function drawScene() {
      if (!gl || !glOk) return;
      const L = lightFor(state.lightMode, HD.lights);
      gl.clearColor(L.bg[0], L.bg[1], L.bg[2], 1);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      const cam = state.cam;
      const target = cameraTarget(cam.pos, cam.yaw, cam.pitch);
      const view = lookAt(cam.pos, target, [0, 1, 0]);
      const proj = perspective(cam.fov, LOGICAL_W / LOGICAL_H, cam.near, cam.far);
      const vp = mat4Multiply(proj, view);
      gl.uniformMatrix4fv(uni.uViewProj, false, vp);
      gl.uniform3fv(uni.uEye, new Float32Array(cam.pos));
      gl.uniform3fv(uni.uAmbient, new Float32Array(L.ambient));
      gl.uniform1f(uni.uAmbientK, L.ambientK);
      const dl = vNorm(L.dir);
      gl.uniform3fv(uni.uDir, new Float32Array(dl));
      gl.uniform3fv(uni.uDirColor, new Float32Array(L.dirColor));
      gl.uniform1f(uni.uDirK, L.dirK);
      gl.uniform1f(uni.uSpecK, L.specK);
      gl.uniform1f(uni.uSpecPower, L.specPower);
      const hallHere = hallOfPos(cam.pos, HD.halls) || "h1";
      const hobj = HD.halls.filter(function (h) { return h.id === hallHere; })[0];
      const lampPos = hobj ? [(hobj.bounds.xMin + hobj.bounds.xMax) / 2, HD.wallHeight - 0.5, (hobj.bounds.zMin + hobj.bounds.zMax) / 2] : [cam.pos[0], 3.6, cam.pos[2]];
      gl.uniform3fv(uni.uLampPos, new Float32Array(lampPos));
      gl.uniform3fv(uni.uLampColor, new Float32Array(hexRgb(hobj ? hobj.accent : "#FFD27A")));
      gl.uniform1f(uni.uLampK, L.lampK);
      gl.bindBuffer(gl.ARRAY_BUFFER, null);
      for (let i = 0; i < parts.length; i++) {
        const pt = parts[i];
        const g = geom[pt.shape];
        if (!g) continue;
        const bob = (pt.bob && !reduceMotion) ? Math.sin(visualTime * 1.4 + pt.bob) * 0.03 : 0;
        let model = pt.model;
        if (bob !== 0) model = mat4Multiply(mTranslate(0, bob, 0), pt.model);
        gl.bindBuffer(gl.ARRAY_BUFFER, g.buf);
        gl.vertexAttribPointer(rendererLoc.pos, 3, gl.FLOAT, false, 24, 0);
        gl.vertexAttribPointer(rendererLoc.nrm, 3, gl.FLOAT, false, 24, 12);
        gl.uniformMatrix4fv(uni.uModel, false, model);
        gl.uniformMatrix3fv(uni.uNormalMat, false, normalMat3(model));
        gl.uniform3fv(uni.uBase, new Float32Array(pt.rgb));
        gl.drawArrays(gl.TRIANGLES, 0, g.count);
      }
    }

    /* ---------- 热点 DOM ---------- */
    const hotspotEls = {};
    /* 热点点击：鼠标 / 触摸按 44 px 阈值取最近的可见锚点（远处圆点彼此靠近时不会点错）；键盘激活没有指针坐标，直接选中按钮自身 */
    function hotspotClick(id, ev) {
      const hasPointer = ev && typeof ev.clientX === "number" && (ev.clientX !== 0 || ev.clientY !== 0);
      if (hasPointer && canvas) {
        const rect = canvas.getBoundingClientRect();
        const px = ((ev.clientX - rect.left) / (rect.width || 1)) * LOGICAL_W;
        const py = ((ev.clientY - rect.top) / (rect.height || 1)) * LOGICAL_H;
        const proj = projectAll(state.cam, exhibits, LOGICAL_W, LOGICAL_H);
        const hit = pickExhibit(px, py, proj, HD.pick.threshold);
        selectExhibit(hit || id, true);
        return;
      }
      selectExhibit(id, true);
    }
    function buildHotspots() {
      if (!hotspotsBox) return;
      exhibits.forEach(function (ex) {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "hotspot";
        b.setAttribute("data-id", ex.id);
        b.setAttribute("aria-label", "查看展品：" + ex.name);
        const dot = document.createElement("span");
        dot.className = "hotspot-dot";
        dot.style.background = ex.color;
        const label = document.createElement("span");
        label.className = "hotspot-label";
        label.textContent = ex.name;
        b.appendChild(dot);
        b.appendChild(label);
        b.addEventListener("click", function (ev) { hotspotClick(ex.id, ev); });
        hotspotsBox.appendChild(b);
        hotspotEls[ex.id] = b;
      });
    }
    function updateHotspots() {
      if (!hotspotsBox || !canvas) return;
      const rect = canvas.getBoundingClientRect();
      const proj = projectAll(state.cam, exhibits, LOGICAL_W, LOGICAL_H);
      for (let i = 0; i < proj.length; i++) {
        const p = proj[i];
        const el = hotspotEls[p.id];
        if (!el) continue;
        if (!p.visible) { el.hidden = true; continue; }
        el.hidden = false;
        el.classList.toggle("is-far", p.depth > HOTSPOT_NEAR_DEPTH);
        el.style.left = ((p.sx / LOGICAL_W) * rect.width).toFixed(1) + "px";
        el.style.top = ((p.sy / LOGICAL_H) * rect.height).toFixed(1) + "px";
        el.classList.toggle("is-selected", state.selected === p.id);
      }
    }

    /* ---------- 小地图 ---------- */
    function buildMinimap() {
      if (!minimap) return;
      let svg = "";
      HD.corridors.forEach(function (c) {
        const b = c.bounds;
        svg += '<rect x="' + b.xMin + '" y="' + b.zMin + '" width="' + (b.xMax - b.xMin) + '" height="' + (b.zMax - b.zMin) + '" fill="' + c.floor + '" stroke="' + c.wall + '" stroke-width="0.12"></rect>';
      });
      HD.halls.forEach(function (h) {
        const b = h.bounds;
        svg += '<rect x="' + b.xMin + '" y="' + b.zMin + '" width="' + (b.xMax - b.xMin) + '" height="' + (b.zMax - b.zMin) + '" rx="0.5" fill="' + h.floor + '" stroke="' + h.accent + '" stroke-width="0.16"></rect>';
        svg += '<text x="' + (b.xMin + b.xMax) / 2 + '" y="' + (b.zMin + 0.85) + '" text-anchor="middle" font-size="0.8" fill="#F5F1E6">' + h.shortName + '</text>';
      });
      exhibits.forEach(function (ex) {
        svg += '<circle class="mm-dot" data-id="' + ex.id + '" cx="' + ex.position[0] + '" cy="' + ex.position[2] + '" r="0.42" fill="' + ex.color + '" stroke="#F5F1E6" stroke-width="0.1"></circle>';
      });
      svg += '<g id="mm-visitor"><circle cx="0" cy="0" r="0.5" fill="#FFD27A"></circle><path d="M0 -0.95 L0.55 0.55 L-0.55 0.55 Z" fill="#FFD27A"></path></g>';
      minimap.innerHTML = svg;
      const dots = minimap.querySelectorAll(".mm-dot");
      for (let i = 0; i < dots.length; i++) {
        dots[i].addEventListener("click", function () {
          selectExhibit(dots[i].getAttribute("data-id"), false);
        });
      }
    }
    function updateMinimap() {
      if (!minimap) return;
      const v = minimap.querySelector("#mm-visitor");
      if (!v) return;
      v.setAttribute("transform", "translate(" + state.cam.pos[0].toFixed(2) + " " + state.cam.pos[2].toFixed(2) + ") rotate(" + state.cam.yaw.toFixed(1) + ")");
    }

    /* ---------- 资料卡与列表 ---------- */
    const ui = {
      camPos: $("cam-pos"), camYaw: $("cam-yaw"), camPitch: $("cam-pitch"), hallNow: $("hall-now"),
      statusLine: $("status-line"),
      tourProgress: $("tour-progress"), tourTime: $("tour-time"), tourLabel: $("tour-label"), tourNote: $("tour-note"),
      lightNow: $("light-now"),
      cardEmpty: $("card-empty"), cardBody: $("card-body"), cardName: $("card-name"), cardHall: $("card-hall"),
      cardFormula: $("card-formula"), cardHardness: $("card-hardness"), cardOrigin: $("card-origin"),
      cardDesc: $("card-desc"), cardSwatch: $("card-swatch"), cardClose: $("card-close"),
      exhibitList: $("exhibit-list"), helpModal: $("help-modal"), helpClose: $("help-close"),
      btnHelp: $("btn-help"), btnLight: $("btn-light"), btnReset: $("btn-reset"),
      btnTourPlay: $("btn-tour-play"), btnTourReplay: $("btn-tour-replay")
    };

    function announce(text) {
      if (!live) return;
      live.textContent = "";
      live.textContent = text;
    }

    function hallName(id) {
      const h = HD.halls.filter(function (x) { return x.id === id; })[0];
      return h ? h.name : "展厅";
    }

    function selectExhibit(id, announceIt) {
      if (!id) {
        state.selected = null;
        if (ui.cardBody) ui.cardBody.hidden = true;
        if (ui.cardEmpty) ui.cardEmpty.hidden = false;
        highlightList();
        return;
      }
      const ex = exhibits.filter(function (e) { return e.id === id; })[0];
      if (!ex) return;
      state.selected = id;
      if (ui.cardEmpty) ui.cardEmpty.hidden = true;
      if (ui.cardBody) ui.cardBody.hidden = false;
      if (ui.cardName) ui.cardName.textContent = ex.name;
      if (ui.cardHall) ui.cardHall.textContent = hallName(ex.hall);
      if (ui.cardFormula) ui.cardFormula.textContent = ex.formula;
      if (ui.cardHardness) ui.cardHardness.textContent = ex.hardness.toFixed(1) + " / 10";
      if (ui.cardOrigin) ui.cardOrigin.textContent = ex.origin;
      if (ui.cardDesc) ui.cardDesc.textContent = ex.desc;
      if (ui.cardSwatch) ui.cardSwatch.style.background = ex.color;
      highlightList();
      if (announceIt !== false) announce("已选中展品 " + ex.name + "，硬度 " + ex.hardness.toFixed(1) + "，" + ex.origin);
    }

    function buildExhibitList() {
      if (!ui.exhibitList) return;
      exhibits.forEach(function (ex) {
        const li = document.createElement("li");
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "exhibit-row";
        btn.setAttribute("data-id", ex.id);
        btn.setAttribute("aria-label", "展品 " + ex.name + "，" + ex.formula);
        const dot = document.createElement("span");
        dot.className = "exhibit-dot";
        dot.style.background = ex.color;
        const txt = document.createElement("span");
        txt.className = "exhibit-text";
        txt.textContent = ex.name;
        const sub = document.createElement("span");
        sub.className = "exhibit-sub";
        sub.textContent = hallName(ex.hall) + " · 硬度 " + ex.hardness.toFixed(1);
        btn.appendChild(dot);
        btn.appendChild(txt);
        btn.appendChild(sub);
        btn.addEventListener("click", function () { selectExhibit(ex.id, true); });
        li.appendChild(btn);
        ui.exhibitList.appendChild(li);
      });
    }
    function highlightList() {
      if (!ui.exhibitList) return;
      const rows = ui.exhibitList.querySelectorAll(".exhibit-row");
      for (let i = 0; i < rows.length; i++) {
        rows[i].classList.toggle("is-selected", rows[i].getAttribute("data-id") === state.selected);
      }
    }

    /* ---------- HUD ---------- */
    let lastLive = "";
    function updateHud() {
      const cam = state.cam;
      if (ui.camPos) ui.camPos.textContent = cam.pos.map(function (v) { return v.toFixed(2); }).join(", ");
      if (ui.camYaw) ui.camYaw.textContent = cam.yaw.toFixed(1) + "°";
      if (ui.camPitch) ui.camPitch.textContent = cam.pitch.toFixed(1) + "°";
      const hid = hallOfPos(cam.pos, HD.halls) || "通道";
      if (ui.hallNow) ui.hallNow.textContent = hid === "通道" ? "展厅连廊" : hallName(hid);
      if (ui.lightNow) ui.lightNow.textContent = lightFor(state.lightMode, HD.lights).label;
      const proj = projectAll(cam, exhibits, LOGICAL_W, LOGICAL_H);
      const visCount = proj.filter(function (p) { return p.visible; }).length;
      if (canvas) {
        canvas.setAttribute("aria-label", "3D 展厅画面：当前位于 " + (hid === "通道" ? "展厅连廊" : hallName(hid)) + "，视野内可见 " + visCount + " 件展品，朝向 " + cam.yaw.toFixed(0) + " 度");
      }
      if (ui.statusLine) {
        ui.statusLine.textContent = "位置 " + cam.pos.map(function (v) { return v.toFixed(2); }).join(", ") + " · 朝向 yaw " + cam.yaw.toFixed(1) + "° / pitch " + cam.pitch.toFixed(1) + "° · " + (hid === "通道" ? "展厅连廊" : hallName(hid)) + " · 视野内 " + visCount + " 件";
      }
      if (ui.tourProgress) {
        ui.tourProgress.value = Math.round(state.tour.t * 10) / 10;
        ui.tourProgress.max = HD.tour.duration;
      }
      if (ui.tourTime) ui.tourTime.textContent = formatTourTime(state.tour.t) + " / " + formatTourTime(HD.tour.duration);
      if (ui.tourLabel) {
        const wps = HD.tour.waypoints;
        let idx = 0;
        for (let i = 0; i < wps.length; i++) if (state.tour.t >= wps[i].t) idx = i;
        ui.tourLabel.textContent = "路点 " + (idx + 1) + " / " + wps.length + " · " + wps[idx].label;
      }
      const msg = state.tour.playing
        ? "导览播放中：" + (ui.tourLabel ? ui.tourLabel.textContent : "")
        : (state.selected ? null : null);
      if (msg && msg !== lastLive) { announce(msg); lastLive = msg; }
      if (ui.btnTourPlay) ui.btnTourPlay.textContent = reduceMotion ? "自动导览已停用" : (state.tour.playing ? "❚❚ 暂停导览" : "▶ 播放导览");
      if (ui.btnLight) ui.btnLight.textContent = state.lightMode === "day" ? "切换到夜展灯光" : "切换到日光";
    }

    /* ---------- 主循环 ---------- */
    function frame(ts) {
      if (!state.lastTs) state.lastTs = ts;
      let dt = (ts - state.lastTs) / 1000;
      state.lastTs = ts;
      if (!(dt > 0)) dt = 0;
      if (dt > 0.1) dt = 0.1;
      visualTime += dt;

      if (state.tour.playing) {
        state.tour.t += dt;
        if (state.tour.t >= HD.tour.duration) {
          state.tour.t = HD.tour.duration;
          state.tour.playing = false;
          announce("导览已到达路线终点，可点击重播");
        }
        const c = tourCameraAt(state.tour.t, HD.tour);
        state.cam.pos = c.pos.slice();
        state.cam.yaw = c.yaw;
        state.cam.pitch = c.pitch;
      } else {
        const k = state.keys;
        if (k.forward !== 0 || k.strafe !== 0) {
          state.cam.pos = moveStep(state.cam.pos, { forward: k.forward, strafe: k.strafe }, state.cam.yaw, dt, MOVE.speed, WALK_AREAS, MOVE.margin);
          state.cam.pos[1] = EYE;
        }
        if (k.turn !== 0) {
          const r = turnStep(state.cam.yaw, state.cam.pitch, { turn: k.turn }, dt, MOVE.turnSpeed, PITCH_MIN, PITCH_MAX);
          state.cam.yaw = r.yaw;
          state.cam.pitch = r.pitch;
        }
      }
      state.cam.pos[1] = EYE;

      resizeCanvas();
      drawScene();
      updateHotspots();
      updateMinimap();
      updateHud();
      requestAnimationFrame(frame);
    }

    /* ---------- 输入 ---------- */
    function bindHold(id, onDown, onUp) {
      const b = $(id);
      if (!b) return;
      const down = function (ev) { if (ev && ev.preventDefault) ev.preventDefault(); onDown(); b.classList.add("is-held"); };
      const up = function () { onUp(); b.classList.remove("is-held"); };
      b.addEventListener("pointerdown", down);
      b.addEventListener("pointerup", up);
      b.addEventListener("pointerleave", up);
      b.addEventListener("pointercancel", up);
      b.addEventListener("keydown", function (ev) { if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); onDown(); } });
      b.addEventListener("keyup", function (ev) { if (ev.key === "Enter" || ev.key === " ") { onUp(); } });
    }
    function pauseTourForManual() {
      if (state.tour.playing) {
        state.tour.playing = false;
        announce("已切换为手动漫游，导览暂停");
      }
    }

    function bindUI() {
      bindHold("btn-fwd", function () { pauseTourForManual(); state.keys.forward = 1; }, function () { state.keys.forward = 0; });
      bindHold("btn-back", function () { pauseTourForManual(); state.keys.forward = -1; }, function () { state.keys.forward = 0; });
      bindHold("btn-left", function () { pauseTourForManual(); state.keys.strafe = -1; }, function () { state.keys.strafe = 0; });
      bindHold("btn-right", function () { pauseTourForManual(); state.keys.strafe = 1; }, function () { state.keys.strafe = 0; });
      bindHold("btn-turn-left", function () { pauseTourForManual(); state.keys.turn = -1; }, function () { state.keys.turn = 0; });
      bindHold("btn-turn-right", function () { pauseTourForManual(); state.keys.turn = 1; }, function () { state.keys.turn = 0; });

      if (ui.btnTourPlay) {
        if (reduceMotion) {
          ui.btnTourPlay.disabled = true;
          ui.btnTourPlay.textContent = "自动导览已停用";
          if (ui.tourNote) ui.tourNote.textContent = "已按系统「减少动态效果」偏好停用自动导览推进；仍可用按钮、键盘或拖动自由漫游。";
        } else {
          ui.btnTourPlay.addEventListener("click", function () {
            if (state.tour.playing) {
              state.tour.playing = false;
              announce("导览已暂停");
            } else {
              if (state.tour.t >= HD.tour.duration) state.tour.t = 0;
              state.tour.playing = true;
              announce("开始导览播放");
            }
          });
        }
      }
      if (ui.btnTourReplay) {
        if (reduceMotion) ui.btnTourReplay.disabled = true;
        else ui.btnTourReplay.addEventListener("click", function () {
          state.tour.t = 0;
          state.tour.playing = true;
          announce("导览从头重播");
        });
      }
      if (ui.btnLight) {
        ui.btnLight.addEventListener("click", function () {
          state.lightMode = state.lightMode === "day" ? "night" : "day";
          announce("灯光切换为 " + lightFor(state.lightMode, HD.lights).label + " 模式");
        });
      }
      if (ui.btnReset) {
        ui.btnReset.addEventListener("click", function () {
          state.tour.playing = false;
          state.cam.pos = HD.camera.pos.slice();
          state.cam.yaw = HD.camera.yaw;
          state.cam.pitch = HD.camera.pitch;
          announce("已回到序厅入口");
        });
      }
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
        ui.helpModal.addEventListener("click", function (ev) {
          if (ev.target === ui.helpModal) ui.helpModal.hidden = true;
        });
      }
      if (ui.cardClose) {
        ui.cardClose.addEventListener("click", function () { selectExhibit(null, true); });
      }

      /* 画布拖动转头 + 点击拾取 */
      if (canvas) {
        canvas.addEventListener("pointerdown", function (ev) {
          state.dragging = true;
          state.dragMoved = 0;
          state.lastX = ev.clientX;
          state.lastY = ev.clientY;
          if (canvas.setPointerCapture) { try { canvas.setPointerCapture(ev.pointerId); } catch (e) { /* 忽略 */ } }
        });
        canvas.addEventListener("pointermove", function (ev) {
          if (!state.dragging) return;
          const dx = ev.clientX - state.lastX, dy = ev.clientY - state.lastY;
          state.lastX = ev.clientX;
          state.lastY = ev.clientY;
          state.dragMoved += Math.abs(dx) + Math.abs(dy);
          if (state.dragMoved > 6) pauseTourForManual();
          state.cam.yaw = state.cam.yaw + dx * 0.18;
          if (state.cam.yaw > 180) state.cam.yaw -= 360;
          if (state.cam.yaw < -180) state.cam.yaw += 360;
          state.cam.pitch = clamp(state.cam.pitch - dy * 0.15, PITCH_MIN, PITCH_MAX);
        });
        const endDrag = function (ev) {
          if (!state.dragging) return;
          state.dragging = false;
          if (ev && ev.pointerId !== undefined && canvas.releasePointerCapture) { try { canvas.releasePointerCapture(ev.pointerId); } catch (e) { /* 忽略 */ } }
          if (ev && ev.type === "pointerup" && state.dragMoved <= 6) {
            const rect = canvas.getBoundingClientRect();
            const px = ((ev.clientX - rect.left) / (rect.width || 1)) * LOGICAL_W;
            const py = ((ev.clientY - rect.top) / (rect.height || 1)) * LOGICAL_H;
            const proj = projectAll(state.cam, exhibits, LOGICAL_W, LOGICAL_H);
            const hit = pickExhibit(px, py, proj, HD.pick.threshold);
            if (hit) selectExhibit(hit, true);
            else selectExhibit(null, true);
          }
        };
        canvas.addEventListener("pointerup", endDrag);
        canvas.addEventListener("pointercancel", endDrag);
      }

      /* 键盘 */
      document.addEventListener("keydown", function (ev) {
        const tag = ev.target && ev.target.tagName ? ev.target.tagName.toUpperCase() : "";
        if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
        if (ev.metaKey || ev.ctrlKey || ev.altKey) return;
        const k = ev.key;
        if (k === "Escape") {
          if (ui.helpModal && !ui.helpModal.hidden) { ui.helpModal.hidden = true; if (ui.btnHelp) ui.btnHelp.focus(); return; }
          selectExhibit(null, false);
          return;
        }
        if (tag === "BUTTON" && (k === " " || k === "Enter")) return;
        let handled = true;
        if (k === "w" || k === "W" || k === "ArrowUp") { pauseTourForManual(); state.keys.forward = 1; }
        else if (k === "s" || k === "S" || k === "ArrowDown") { pauseTourForManual(); state.keys.forward = -1; }
        else if (k === "a" || k === "A" || k === "ArrowLeft") { pauseTourForManual(); state.keys.strafe = -1; }
        else if (k === "d" || k === "D" || k === "ArrowRight") { pauseTourForManual(); state.keys.strafe = 1; }
        else if (k === "q" || k === "Q") { pauseTourForManual(); state.keys.turn = -1; }
        else if (k === "e" || k === "E") { pauseTourForManual(); state.keys.turn = 1; }
        else if (k === "h" || k === "H" || k === "?") { if (ui.helpModal) ui.helpModal.hidden = false; }
        else handled = false;
        if (handled) ev.preventDefault();
      });
      document.addEventListener("keyup", function (ev) {
        const k = ev.key;
        if (k === "w" || k === "W" || k === "ArrowUp" || k === "s" || k === "S" || k === "ArrowDown") state.keys.forward = 0;
        else if (k === "a" || k === "A" || k === "ArrowLeft" || k === "d" || k === "D" || k === "ArrowRight") state.keys.strafe = 0;
        else if (k === "q" || k === "Q" || k === "e" || k === "E") state.keys.turn = 0;
      });
    }

    /* ---------- 启动 ---------- */
    function start() {
      buildSceneParts();
      buildHotspots();
      buildMinimap();
      buildExhibitList();
      bindUI();
      glOk = initGL();
      if (!glOk) {
        if (fallback) fallback.hidden = false;
        if (hotspotsBox) hotspotsBox.hidden = true;
        announce("当前浏览器不支持 WebGL，3D 画面不可用；展品列表、小地图与资料卡仍可使用");
      } else {
        resizeCanvas();
      }
      updateHud();
      requestAnimationFrame(frame);
    }

    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
    else start();
  })();
}
