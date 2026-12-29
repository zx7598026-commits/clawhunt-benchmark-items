/*!
 * physics.js — 弹道实验室 · 抛体运动纯函数模块（原创实现，MIT）
 * 同时支持 Node（require）与浏览器（window.PHYS）。
 * 模型：质点从 (0, h0) 以初速度 v0、发射角 angleDeg 射出；
 *   理想抛体：解析解（无阻力、无风）；
 *   一般情况：RK4 固定步长积分，含二次空气阻力 a = -k |v_rel| v_rel 与水平风速 wind（v_rel = v - (wind, 0)）。
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.PHYS = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  var DT = 0.001;          // 积分步长（秒）
  var MAX_T = 90;          // 最长仿真时间（秒）
  var MAX_SAMPLES = 2401;  // 输出采样上限（达到后自动加倍采样间隔，保证覆盖全程）
  var RINGS = [0.34, 0.67, 1.0];       // 靶心 / 内环 / 外环（相对靶半径）
  var SCORES = { bull: 100, inner: 60, outer: 30, miss: 0 };
  var RAD2DEG = 180 / Math.PI;
  var DEG2RAD = Math.PI / 180;

  function num(x, fallback) {
    var n = Number(x);
    return isFinite(n) ? n : fallback;
  }

  function normParams(p) {
    p = p || {};
    var v0 = Math.max(0, num(p.v0, 30));
    var angleDeg = Math.min(89.9, Math.max(0.1, num(p.angleDeg, 45)));
    var h0 = Math.max(0, num(p.h0, 0));
    var g = Math.max(0.01, num(p.g, 9.81));
    var k = Math.max(0, num(p.k, 0));
    var wind = num(p.wind, 0);
    return { v0: v0, angleDeg: angleDeg, h0: h0, g: g, k: k, wind: wind };
  }

  /* ---------- 解析解（无阻力、无风） ---------- */
  function idealSolution(p) {
    var q = normParams(p);
    var th = q.angleDeg * DEG2RAD;
    var vx0 = q.v0 * Math.cos(th);
    var vy0 = q.v0 * Math.sin(th);
    var apex = q.h0 + (vy0 * vy0) / (2 * q.g);
    var apexTime = vy0 / q.g;
    var tFlight = (vy0 + Math.sqrt(vy0 * vy0 + 2 * q.g * q.h0)) / q.g;
    var range = vx0 * tFlight;
    var vxT = vx0;
    var vyT = vy0 - q.g * tFlight; // 落地瞬间 vy（向下为负）
    var impactSpeed = Math.hypot(vxT, vyT);
    var impactAngleDeg = Math.atan2(-vyT, vxT) * RAD2DEG;
    return {
      params: q, vx0: vx0, vy0: vy0, apex: apex, apexTime: apexTime,
      tFlight: tFlight, range: range, impactVx: vxT, impactVy: vyT,
      impactSpeed: impactSpeed, impactAngleDeg: impactAngleDeg,
      method: "analytic"
    };
  }

  /* ---------- 一般情况：RK4 数值积分 ---------- */
  function accel(vx, vy, g, k, wind) {
    var rx = vx - wind, ry = vy;
    if (k === 0) return { ax: 0, ay: -g };
    var sp = Math.hypot(rx, ry);
    return { ax: -k * sp * rx, ay: -g - k * sp * ry };
  }

  function rk4Step(s, dt, g, k, wind) {
    var a1 = accel(s.vx, s.vy, g, k, wind);
    var k1 = [s.vx, s.vy, a1.ax, a1.ay];
    var s2 = { x: s.x + 0.5 * dt * k1[0], y: s.y + 0.5 * dt * k1[1], vx: s.vx + 0.5 * dt * k1[2], vy: s.vy + 0.5 * dt * k1[3] };
    var a2 = accel(s2.vx, s2.vy, g, k, wind);
    var k2 = [s2.vx, s2.vy, a2.ax, a2.ay];
    var s3 = { x: s.x + 0.5 * dt * k2[0], y: s.y + 0.5 * dt * k2[1], vx: s.vx + 0.5 * dt * k2[2], vy: s.vy + 0.5 * dt * k2[3] };
    var a3 = accel(s3.vx, s3.vy, g, k, wind);
    var k3 = [s3.vx, s3.vy, a3.ax, a3.ay];
    var s4 = { x: s.x + dt * k3[0], y: s.y + dt * k3[1], vx: s.vx + dt * k3[2], vy: s.vy + dt * k3[3] };
    var a4 = accel(s4.vx, s4.vy, g, k, wind);
    var k4 = [s4.vx, s4.vy, a4.ax, a4.ay];
    s.x += dt / 6 * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]);
    s.y += dt / 6 * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1]);
    s.vx += dt / 6 * (k1[2] + 2 * k2[2] + 2 * k3[2] + k4[2]);
    s.vy += dt / 6 * (k1[3] + 2 * k2[3] + 2 * k3[3] + k4[3]);
    return s;
  }

  function pt(t, s) {
    return { t: t, x: s.x, y: s.y, vx: s.vx, vy: s.vy, speed: Math.hypot(s.vx, s.vy) };
  }

  /**
   * simulate(params, opts) -> { params, samples, summary }
   * opts: { dt (默认 0.001), maxSamples (默认 2401) }  — dt 只影响精度/速度，供收敛性测试用
   */
  function simulate(params, opts) {
    var q = normParams(params);
    opts = opts || {};
    var dt = Math.min(0.05, Math.max(0.0001, num(opts.dt, DT)));
    var maxSamples = Math.max(2, num(opts.maxSamples, MAX_SAMPLES));
    var th = q.angleDeg * DEG2RAD;
    var s = { x: 0, y: q.h0, vx: q.v0 * Math.cos(th), vy: q.v0 * Math.sin(th) };
    var samples = [pt(0, s)];
    var steps = 0, t = 0;
    var apex = s.y, apexTime = 0, apexVx = s.vx;
    var landed = false, impactVx = s.vx, impactVy = s.vy;
    var every = Math.max(1, Math.round(0.005 / dt));
    var thinned = false;
    while (steps * dt < MAX_T) {
      var prev = { x: s.x, y: s.y, vx: s.vx, vy: s.vy };
      rk4Step(s, dt, q.g, q.k, q.wind);
      steps += 1; t = steps * dt;
      if (s.y > apex) { apex = s.y; apexTime = t; apexVx = s.vx; }
      if (s.y <= 0) {
        // 线性插值落地瞬间，避免步长误差
        var f = prev.y > 0 ? prev.y / (prev.y - s.y) : 0;
        f = Math.min(1, Math.max(0, f));
        s = {
          x: prev.x + (s.x - prev.x) * f,
          y: 0,
          vx: prev.vx + (s.vx - prev.vx) * f,
          vy: prev.vy + (s.vy - prev.vy) * f
        };
        t = (steps - 1 + f) * dt;
        impactVx = s.vx; impactVy = s.vy;
        samples.push(pt(t, s));
        landed = true;
        break;
      }
      if (steps % every === 0) {
        if (samples.length >= maxSamples && !thinned) { every *= 2; thinned = true; } // 长飞行时只降密一次，避免截断
        samples.push(pt(t, s));
      }
    }
    if (!landed) samples.push(pt(t, s));
    var last = samples[samples.length - 1];
    var summary = {
      tFlight: last.t,
      range: last.x,
      apex: apex,
      apexTime: apexTime,
      apexVx: apexVx,
      impactVx: impactVx,
      impactVy: impactVy,
      impactSpeed: Math.hypot(impactVx, impactVy),
      impactAngleDeg: Math.atan2(-impactVy, impactVx) * RAD2DEG,
      landed: landed,
      steps: steps,
      dt: dt,
      method: "rk4"
    };
    return { params: q, samples: samples, summary: summary };
  }

  /* ---------- 能量（单位质量） ---------- */
  function energy(sample, g) {
    var kinetic = 0.5 * (sample.vx * sample.vx + sample.vy * sample.vy);
    var potential = g * sample.y;
    return { kinetic: kinetic, potential: potential, total: kinetic + potential };
  }

  function energyDrift(samples, g) {
    if (!samples || !samples.length) return { maxAbs: 0, relative: 0, initial: 0 };
    var e0 = energy(samples[0], g).total;
    var maxAbs = 0;
    for (var i = 1; i < samples.length; i++) {
      var d = Math.abs(energy(samples[i], g).total - e0);
      if (d > maxAbs) maxAbs = d;
    }
    return { maxAbs: maxAbs, relative: e0 > 0 ? maxAbs / e0 : 0, initial: e0 };
  }

  /* ---------- 靶与命中 ---------- */
  function segDist(px, py, ax, ay, bx, by) {
    var vx = bx - ax, vy = by - ay;
    var wx = px - ax, wy = py - ay;
    var l2 = vx * vx + vy * vy;
    var u = l2 > 0 ? Math.min(1, Math.max(0, (wx * vx + wy * vy) / l2)) : 0;
    return Math.hypot(px - (ax + u * vx), py - (ay + u * vy));
  }

  /** 轨迹与靶心的最近距离：closestApproach(samples, {x,y,r}) -> {minDist, t, x, y, hit, ratio} */
  function closestApproach(samples, target) {
    if (!samples || samples.length < 2 || !target) return { minDist: Infinity, t: 0, x: 0, y: 0, hit: false, ratio: Infinity };
    var tx = num(target.x, 0), ty = num(target.y, 0), r = Math.max(0.01, num(target.r, 1));
    var best = Infinity, bestT = 0, bx = 0, by = 0;
    for (var i = 1; i < samples.length; i++) {
      var a = samples[i - 1], b = samples[i];
      var d = segDist(tx, ty, a.x, a.y, b.x, b.y);
      if (d < best) {
        best = d;
        var vx = b.x - a.x, vy = b.y - a.y, l2 = vx * vx + vy * vy;
        var u = l2 > 0 ? Math.min(1, Math.max(0, ((tx - a.x) * vx + (ty - a.y) * vy) / l2)) : 0;
        bx = a.x + u * vx; by = a.y + u * vy;
        bestT = a.t + u * (b.t - a.t);
      }
    }
    return { minDist: best, t: bestT, x: bx, y: by, hit: best <= r, ratio: best / r };
  }

  /** 计分：ratio = minDist / r → bull(<=0.34) 100，inner(<=0.67) 60，outer(<=1) 30，否则 0 */
  function hitScore(minDist, r) {
    var ratio = num(r, 0) > 0 ? num(minDist, Infinity) / r : Infinity;
    if (ratio <= RINGS[0]) return { points: SCORES.bull, ring: "bull", label: "命中靶心" };
    if (ratio <= RINGS[1]) return { points: SCORES.inner, ring: "inner", label: "命中内环" };
    if (ratio <= RINGS[2]) return { points: SCORES.outer, ring: "outer", label: "命中外环" };
    return { points: SCORES.miss, ring: "miss", label: "脱靶" };
  }

  /* ---------- CSV ---------- */
  function toCsv(samples) {
    var lines = ["t,x,y,vx,vy,speed"];
    for (var i = 0; i < samples.length; i++) {
      var s = samples[i];
      lines.push([s.t.toFixed(3), s.x.toFixed(2), s.y.toFixed(2), s.vx.toFixed(2), s.vy.toFixed(2), s.speed.toFixed(2)].join(","));
    }
    return lines.join("\n") + "\n";
  }

  return {
    DT: DT, MAX_T: MAX_T, MAX_SAMPLES: MAX_SAMPLES, RINGS: RINGS, SCORES: SCORES, RAD2DEG: RAD2DEG, DEG2RAD: DEG2RAD,
    normParams: normParams, idealSolution: idealSolution, simulate: simulate,
    energy: energy, energyDrift: energyDrift, closestApproach: closestApproach,
    hitScore: hitScore, toCsv: toCsv
  };
});
