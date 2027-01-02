/* 潮汐大道 · 信号交叉口车流仿真台（虚构「云栖市市政交通研究所」评审演示）
 * 第一段：纯函数引擎（PRNG、信号相位、到达表、IDM 跟驰、确定性步进、指标、服务水平、摘要、对比度）。
 *   不访问 document / window，可在 Node 里 require 复算 worked.json。
 * 第二段：浏览器端（Canvas 2D 俯视图 + 时序图 + 时间轴与交互），放在 if (typeof document !== "undefined") 守卫内。
 * 全文件不取随机数、不读系统时钟，不访问网络，不依赖任何第三方库。
 */

/* ======================= 纯函数引擎 ======================= */

const APPROACHES = ["N", "S", "E", "W"];
const APPROACH_INDEX = { N: 0, S: 1, E: 2, W: 3 };

function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }
function round3(n) { return Math.round((n + Number.EPSILON) * 1000) / 1000; }
function round4(n) { return Math.round((n + Number.EPSILON) * 10000) / 10000; }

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

/* ---------- 信号相位 ---------- */
function signalAt(plan, t) {
  const C = plan.cycle;
  const tau = (((t - plan.offset) % C) + C) % C;
  const b1 = plan.gNS;
  const b2 = b1 + plan.yellow;
  const b3 = b2 + plan.allRed;
  const b4 = b3 + plan.gEW;
  const b5 = b4 + plan.yellow;
  let phase, light, remaining;
  if (tau < b1) { phase = "NS"; light = "green"; remaining = b1 - tau; }
  else if (tau < b2) { phase = "NS"; light = "yellow"; remaining = b2 - tau; }
  else if (tau < b3) { phase = "ALL_RED"; light = "red"; remaining = b3 - tau; }
  else if (tau < b4) { phase = "EW"; light = "green"; remaining = b4 - tau; }
  else if (tau < b5) { phase = "EW"; light = "yellow"; remaining = b5 - tau; }
  else { phase = "ALL_RED"; light = "red"; remaining = C - tau; }
  return { phase: phase, light: light, remaining: round4(remaining), tau: round4(tau), cycle: C };
}
function lightFor(state, approach) {
  const grp = (approach === "N" || approach === "S") ? "NS" : "EW";
  if (state.phase === grp) return state.light;
  return "red";
}

/* ---------- 到达表（反变换法，确定性） ---------- */
function arrivalTable(scenario, approach, veh) {
  const off = (veh && veh.arrival && veh.arrival.approachOffset) ? veh.arrival.approachOffset : 101;
  const rnd = mulberry32((scenario.seed + off * APPROACH_INDEX[approach]) >>> 0);
  const rate = scenario.rates[approach] / 3600;
  const tEnd = scenario.tEnd || (veh && veh.sim.tEnd) || 600;
  const out = [];
  let t = 0;
  for (let guard = 0; guard < 20000; guard++) {
    let u = rnd();
    if (u <= 1e-12) u = 1e-12;
    const gap = -Math.log(1 - u) / rate;
    t += gap;
    if (t > tEnd + 1e-9) break;
    const laneU = rnd();
    const lane = laneU < 0.5 ? 0 : 1;
    out.push({ t: round3(t), approach: approach, lane: lane, id: approach + (out.length + 1) });
  }
  return out;
}

/* ---------- IDM 跟驰加速度 ---------- */
function idmAccel(input, params, aMin) {
  const P = params;
  const v = Math.max(0, input.v || 0);
  const v0 = P.v0, A = P.A, B = P.B, T = P.T, s0 = P.s0, delta = P.delta;
  const lo = aMin === undefined ? -6 : aMin;
  let a = A * (1 - Math.pow(v / v0, delta));
  if (input.hasLead) {
    const s = Math.max(input.gap, 0.5);
    const dv = v - (input.vLead || 0);
    const sStar = s0 + Math.max(0, v * T + (v * dv) / (2 * Math.sqrt(A * B)));
    a -= A * Math.pow(sStar / s, 2);
  }
  if (input.signalRed && input.p > 0) {
    const sStop = Math.max(input.p, 0.5);
    const sStarStop = s0 + Math.max(0, v * T + (v * v) / (2 * Math.sqrt(A * B)));
    a -= A * Math.pow(sStarStop / sStop, 2);
  }
  return clamp(a, lo, A);
}

/* ---------- 仿真状态 ---------- */
function initSimInPlace(sim) {
  sim.t = 0;
  sim.step = 0;
  sim.dt = sim.veh.sim.dt;
  sim.vehicles = [];
  sim.arrivals = {};
  sim.nextIdx = {};
  sim.spawned = 0;
  sim.passed = 0;
  sim.delaySum = 0;
  sim.queueTotal = 0;
  sim.queues = { N: 0, S: 0, E: 0, W: 0 };
  sim.queueSum = 0;
  sim.maxQueue = 0;
  sim.history = [{ t: 0, queueTotal: 0, avgDelay: 0 }];
  sim.phase = signalAt(sim.plan, 0);
  for (let i = 0; i < APPROACHES.length; i++) {
    const a = APPROACHES[i];
    sim.arrivals[a] = arrivalTable(sim.scenario, a, sim.veh);
    sim.nextIdx[a] = 0;
  }
  return sim;
}
function createSim(scenario, plan, veh) {
  const sim = { scenario: scenario, plan: plan, veh: veh };
  return initSimInPlace(sim);
}
function resetSim(sim) {
  return initSimInPlace(sim);
}

function stepAll(sim, veh) {
  const V = veh || sim.veh;
  const dt = sim.dt;
  sim.step += 1;
  sim.t = round4(sim.step * dt);
  for (let i = 0; i < APPROACHES.length; i++) {
    const a = APPROACHES[i];
    const list = sim.arrivals[a];
    while (sim.nextIdx[a] < list.length && list[sim.nextIdx[a]].t <= sim.t + 1e-9) {
      const arr = list[sim.nextIdx[a]];
      sim.nextIdx[a] += 1;
      sim.vehicles.push({ id: arr.id, approach: a, lane: arr.lane, p: V.road.L_in, v: V.idm.v0, a: 0, tArr: arr.t, tPass: null, delay: null });
      sim.spawned += 1;
    }
  }
  const st = signalAt(sim.plan, sim.t);
  sim.phase = st;
  const L = V.vehicle.length;
  for (let ai = 0; ai < APPROACHES.length; ai++) {
    const a = APPROACHES[ai];
    const light = lightFor(st, a);
    for (let lane = 0; lane < V.lane.count; lane++) {
      const laneV = [];
      for (let i = 0; i < sim.vehicles.length; i++) {
        const v = sim.vehicles[i];
        if (v.approach === a && v.lane === lane) laneV.push(v);
      }
      laneV.sort(function (x, y) { return x.p - y.p; });
      for (let i = 0; i < laneV.length; i++) {
        const v = laneV[i];
        const lead = i > 0 ? laneV[i - 1] : null;
        const gap = lead ? (v.p - lead.p) - L : 1e9;
        let signalRed = false;
        if (light === "red") signalRed = true;
        else if (light === "yellow") signalRed = (v.v * v.v) / (2 * V.idm.B) <= v.p;
        const acc = idmAccel({
          v: v.v,
          vLead: lead ? lead.v : 0,
          gap: lead ? gap : 1e9,
          hasLead: !!lead,
          signalRed: signalRed,
          p: v.p
        }, V.idm, V.sim.aMin);
        v.a = acc;
        v.v = clamp(v.v + acc * dt, 0, V.idm.v0);
        v.p = round4(v.p - v.v * dt);
        if (v.tPass === null && v.p <= 0) {
          v.tPass = sim.t;
          v.delay = round3((sim.t - v.tArr) - V.sim.freeFlowTravel);
          sim.passed += 1;
          sim.delaySum = round4(sim.delaySum + v.delay);
        }
      }
    }
  }
  const exitP = -V.road.exitDist;
  const kept = [];
  for (let i = 0; i < sim.vehicles.length; i++) if (sim.vehicles[i].p > exitP) kept.push(sim.vehicles[i]);
  sim.vehicles = kept;

  const qs = { N: 0, S: 0, E: 0, W: 0 };
  for (let i = 0; i < sim.vehicles.length; i++) {
    const v = sim.vehicles[i];
    if (v.p > 0 && v.p <= V.queue.Q_len && v.v < V.queue.vQ) qs[v.approach] += 1;
  }
  sim.queues = qs;
  sim.queueTotal = qs.N + qs.S + qs.E + qs.W;
  sim.queueSum = round4(sim.queueSum + sim.queueTotal);
  if (sim.queueTotal > sim.maxQueue) sim.maxQueue = sim.queueTotal;
  const sampleSteps = Math.max(1, Math.round(V.sim.sampleEvery / dt));
  if (sim.step % sampleSteps === 0) {
    sim.history.push({ t: sim.t, queueTotal: sim.queueTotal, avgDelay: sim.passed ? round3(sim.delaySum / sim.passed) : 0 });
  }
  return sim;
}

function advanceTo(sim, targetT, veh) {
  if (targetT < sim.t - 1e-9) resetSim(sim);
  let guard = 0;
  while (sim.t + sim.dt <= targetT + 1e-9 && guard < 100000) {
    stepAll(sim, veh || sim.veh);
    guard += 1;
  }
  return sim;
}

/* ---------- 单进口道微型仿真（6 车 30 步） ---------- */
function miniTrace(plan, veh) {
  const dt = veh.sim.dt;
  const L = veh.vehicle.length;
  const p0 = [60, 50, 40, 30, 20, 10];
  const cars = [];
  for (let i = 0; i < 6; i++) cars.push({ id: "T" + (i + 1), p: p0[i], v: 12, a: 0 });
  const rows = [];
  let t = 0;
  for (let step = 0; step <= 30; step++) {
    if (step % 5 === 0) {
      for (let i = 0; i < cars.length; i++) rows.push({ step: step, t: round4(t), id: cars[i].id, p: round4(cars[i].p), v: round4(cars[i].v) });
    }
    if (step === 30) break;
    const tNext = round4((step + 1) * dt);
    const light = lightFor(signalAt(plan, tNext), "N");
    const sorted = cars.slice().sort(function (x, y) { return x.p - y.p; });
    for (let i = 0; i < sorted.length; i++) {
      const c = sorted[i];
      const lead = i > 0 ? sorted[i - 1] : null;
      const gap = lead ? (c.p - lead.p) - L : 1e9;
      let signalRed = false;
      if (light === "red") signalRed = true;
      else if (light === "yellow") signalRed = (c.v * c.v) / (2 * veh.idm.B) <= c.p;
      const a = idmAccel({ v: c.v, vLead: lead ? lead.v : 0, gap: gap, hasLead: !!lead, signalRed: signalRed, p: c.p }, veh.idm, veh.sim.aMin);
      c.a = a;
      c.v = clamp(c.v + a * dt, 0, veh.idm.v0);
      c.p = round4(c.p - c.v * dt);
    }
    t = tNext;
  }
  return rows;
}

/* ---------- 服务水平与指标 ---------- */
function levelOfService(avgDelaySec) {
  const d = Number(avgDelaySec) || 0;
  if (d < 10) return "A";
  if (d < 20) return "B";
  if (d < 35) return "C";
  if (d < 55) return "D";
  if (d < 80) return "E";
  return "F";
}
function metrics(sim) {
  const t = sim.t;
  const avgDelay = sim.passed ? sim.delaySum / sim.passed : 0;
  return {
    scenario: sim.scenario.id,
    plan: sim.plan.id,
    t: round4(t),
    passed: sim.passed,
    throughputVph: round3(t > 0 ? (sim.passed / t) * 3600 : 0),
    avgDelay: round3(avgDelay),
    avgQueue: round3(sim.step ? sim.queueSum / sim.step : 0),
    maxQueue: sim.maxQueue,
    queueTotal: sim.queueTotal,
    queues: { N: sim.queues.N, S: sim.queues.S, E: sim.queues.E, W: sim.queues.W },
    los: levelOfService(avgDelay),
    spawned: sim.spawned,
    active: sim.vehicles.length,
    phase: sim.phase.phase,
    light: sim.phase.light,
    remaining: sim.phase.remaining
  };
}
function digest(sim) {
  let sumP = 0, sumV = 0;
  for (let i = 0; i < sim.vehicles.length; i++) {
    sumP += sim.vehicles[i].p;
    sumV += sim.vehicles[i].v;
  }
  return {
    t: sim.t,
    step: sim.step,
    spawned: sim.spawned,
    passed: sim.passed,
    active: sim.vehicles.length,
    sumP: round3(sumP),
    sumV: round3(sumV),
    delaySum: round4(sim.delaySum),
    queueSum: round4(sim.queueSum),
    maxQueue: sim.maxQueue,
    checksum: round4(sumP + 10 * sumV + 1000 * sim.passed + sim.delaySum)
  };
}

function resolveScenario(id, data) {
  const list = data.scenarios.scenarios || data.scenarios;
  for (let i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
  return list[0];
}
function resolvePlan(id, data) {
  const list = data.plans.plans || data.plans;
  for (let i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
  return list[0];
}
function simulate(scenarioId, planId, data) {
  const D = data || (typeof globalThis !== "undefined" ? globalThis.TRAFFIC_DATA : null);
  const sc = resolveScenario(scenarioId, D);
  const pl = resolvePlan(planId, D);
  const sim = createSim(sc, pl, D.vehicles);
  advanceTo(sim, D.vehicles.sim.tEnd, D.vehicles);
  return metrics(sim);
}

/* ---------- 对比度 ---------- */
function hexToRgb(hex) {
  const h = String(hex).replace("#", "");
  const n = parseInt(h.length === 3 ? h.split("").map(function (c) { return c + c; }).join("") : h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function relLuminance(hex) {
  const c = hexToRgb(hex).map(function (v) {
    const x = v / 255;
    return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
function contrastRatio(hex1, hex2) {
  const a = relLuminance(hex1), b = relLuminance(hex2);
  const hi = Math.max(a, b), lo = Math.min(a, b);
  return Math.round(((hi + 0.05) / (lo + 0.05)) * 100) / 100;
}

const engine = {
  APPROACHES: APPROACHES,
  APPROACH_INDEX: APPROACH_INDEX,
  clamp: clamp,
  round3: round3,
  round4: round4,
  mulberry32: mulberry32,
  signalAt: signalAt,
  lightFor: lightFor,
  arrivalTable: arrivalTable,
  idmAccel: idmAccel,
  createSim: createSim,
  resetSim: resetSim,
  stepAll: stepAll,
  advanceTo: advanceTo,
  miniTrace: miniTrace,
  levelOfService: levelOfService,
  metrics: metrics,
  digest: digest,
  simulate: simulate,
  resolveScenario: resolveScenario,
  resolvePlan: resolvePlan,
  contrastRatio: contrastRatio
};

if (typeof module !== "undefined" && module.exports) {
  module.exports = engine;
}

/* ======================= 浏览器端：Canvas 2D 俯视图 + 时序图 + 交互 ======================= */
if (typeof document !== "undefined") {
  (function () {
    const DATA = (typeof globalThis !== "undefined" && globalThis.TRAFFIC_DATA) ? globalThis.TRAFFIC_DATA : null;
    if (!DATA) return;
    const VEH = DATA.vehicles;
    const SCEN = DATA.scenarios;
    const PLANS = DATA.plans;
    const reduceMotion = (typeof window.matchMedia === "function") && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const $ = function (id) { return document.getElementById(id); };

    const VIEW_W = 960, VIEW_H = 640, SCALE = 2.6, CX = 480, CY = 320;
    const CH_W = 960, CH_H = 200;
    const APPROACH_COLORS = VEH.colorByApproach;
    const SIGNAL_COLORS = { red: "#FF5A4E", yellow: "#FFC53D", green: "#3DDC84" };
    const LANE_OFF = [1.75, 5.25];

    const canvas = $("topview");
    const chart = $("chart");
    const ctx = canvas ? canvas.getContext("2d") : null;
    const cctx = chart ? chart.getContext("2d") : null;

    const state = {
      scenarioId: SCEN[0].id,
      planId: PLANS[0].id,
      sim: null,
      playing: !reduceMotion,
      speed: 4,
      hoverId: null,
      selectedId: null,
      lastTs: 0,
      clock: 0,
      compare: [],
      inspectIndex: 0
    };

    function scenario() { return resolveScenario(state.scenarioId, DATA); }
    function plan() { return resolvePlan(state.planId, DATA); }
    function resetSim() {
      state.sim = createSim(scenario(), plan(), VEH);
      state.clock = 0;
      state.hoverId = null;
      state.selectedId = null;
      state.inspectIndex = 0;
    }
    function refreshCompare() {
      state.compare = PLANS.map(function (pl) {
        const m = simulate(state.scenarioId, pl.id, DATA);
        return { plan: pl.id, name: pl.name, passed: m.passed, avgDelay: m.avgDelay, avgQueue: m.avgQueue, los: m.los };
      });
    }

    /* ---------- 几何 ---------- */
    function worldPos(approach, lane, p) {
      const off = LANE_OFF[lane % 2];
      if (approach === "N") return [-(off), -(VEH.road.stopLineDist + p)];
      if (approach === "S") return [off, VEH.road.stopLineDist + p];
      if (approach === "E") return [VEH.road.stopLineDist + p, off];
      return [-(VEH.road.stopLineDist + p), -off];
    }
    function px(wx, wy) { return [CX + wx * SCALE, CY + wy * SCALE]; }
    function fmtTime(t) {
      const v = Math.max(0, Number(t) || 0);
      const m = Math.floor(v / 60), s = Math.floor(v % 60);
      return String(m).padStart(2, "0") + ":" + String(s).padStart(2, "0");
    }
    function vehicleDelay(v, sim) {
      if (v.tPass !== null) return v.delay;
      return round3((sim.t - v.tArr) - VEH.sim.freeFlowTravel);
    }

    /* ---------- 画俯视图 ---------- */
    function drawTopView() {
      if (!ctx) return;
      const sim = state.sim;
      const dpr = Math.min(2, Math.max(1, window.devicePixelRatio || 1));
      const w = VIEW_W * dpr, h = VIEW_H * dpr;
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, VIEW_W, VIEW_H);

      ctx.fillStyle = "#0D1218";
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
      ctx.fillStyle = "#161D26";
      for (let gx = 0; gx < VIEW_W; gx += 40) for (let gy = 0; gy < VIEW_H; gy += 40) ctx.fillRect(gx, gy, 1, 1);

      const roadHalf = VEH.road.halfWidth * SCALE;
      const armLen = (VEH.road.stopLineDist + VEH.road.L_in + 8) * SCALE;
      ctx.fillStyle = "#2B323C";
      ctx.fillRect(CX - armLen, CY - roadHalf, armLen * 2, roadHalf * 2);
      ctx.fillRect(CX - roadHalf, CY - armLen, roadHalf * 2, armLen * 2);

      // 车道线与中心线
      ctx.strokeStyle = "#C8D1DC";
      ctx.lineWidth = 1.4;
      ctx.setLineDash([10, 10]);
      const lw = VEH.lane.width * SCALE;
      [[-lw, 0], [lw, 0]].forEach(function (o) {
        ctx.beginPath();
        ctx.moveTo(CX + o[0], 0); ctx.lineTo(CX + o[0], CY - roadHalf - 2);
        ctx.moveTo(CX + o[0], CY + roadHalf + 2); ctx.lineTo(CX + o[0], VIEW_H);
        ctx.moveTo(0, CY + o[0]); ctx.lineTo(CX - roadHalf - 2, CY + o[0]);
        ctx.moveTo(CX + roadHalf + 2, CY + o[0]); ctx.lineTo(VIEW_W, CY + o[0]);
        ctx.stroke();
      });
      ctx.setLineDash([]);
      ctx.strokeStyle = "#E4C15A";
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(CX, 0); ctx.lineTo(CX, CY - roadHalf - 4);
      ctx.moveTo(CX, CY + roadHalf + 4); ctx.lineTo(CX, VIEW_H);
      ctx.moveTo(0, CY); ctx.lineTo(CX - roadHalf - 4, CY);
      ctx.moveTo(CX + roadHalf + 4, CY); ctx.lineTo(VIEW_W, CY);
      ctx.stroke();

      // 停止线（每个进口道的半幅路宽）
      ctx.fillStyle = "#F2F5F8";
      const sl = 0.45 * SCALE;
      ctx.fillRect(CX - roadHalf, CY - roadHalf - sl, roadHalf, sl);
      ctx.fillRect(CX, CY + roadHalf, roadHalf, sl);
      ctx.fillRect(CX + roadHalf, CY - roadHalf, sl, roadHalf);
      ctx.fillRect(CX - roadHalf - sl, CY, sl, roadHalf);

      // 斑马线
      ctx.fillStyle = "rgba(220,228,236,0.55)";
      const cw = VEH.road.crosswalkWidth * SCALE;
      for (let i = 0; i < 6; i++) {
        const t = (i + 0.5) / 6 * roadHalf;
        ctx.fillRect(CX - roadHalf + t - 3, CY - roadHalf - cw - sl, 6, cw);
        ctx.fillRect(CX + t - 3, CY + roadHalf + sl, 6, cw);
        ctx.fillRect(CX + roadHalf + sl, CY - roadHalf + t - 3, cw, 6);
        ctx.fillRect(CX - roadHalf - cw - sl, CY + t - 3, cw, 6);
      }

      // 排队条（沿外缘）
      const qBarLen = 60 * SCALE;
      const maxQ = Math.max(6, ...APPROACHES.map(function (a) { return sim.queues[a]; }));
      APPROACHES.forEach(function (a) {
        const q = sim.queues[a];
        const frac = Math.min(1, q / maxQ);
        ctx.globalAlpha = 0.85;
        ctx.fillStyle = APPROACH_COLORS[a];
        if (a === "N") { ctx.fillRect(CX - roadHalf - 10, CY - roadHalf - 8 - frac * qBarLen, 6, frac * qBarLen); }
        if (a === "S") { ctx.fillRect(CX + roadHalf + 4, CY + roadHalf + 8, 6, frac * qBarLen); }
        if (a === "E") { ctx.fillRect(CX + roadHalf + 8, CY - roadHalf - 10, frac * qBarLen, 6); }
        if (a === "W") { ctx.fillRect(CX - roadHalf - 8 - frac * qBarLen, CY + roadHalf + 4, frac * qBarLen, 6); }
        ctx.globalAlpha = 1;
      });

      // 进口道标签（合并排队数，避免与灯头 / 排队条重叠）
      ctx.font = "600 13px " + '"PingFang SC","Microsoft YaHei",sans-serif';
      ctx.textBaseline = "middle";
      ctx.fillStyle = "#C9D4E0";
      const tag = { N: "北进口 N", S: "南进口 S", E: "东进口 E", W: "西进口 W" };
      const tagPos = {
        N: [CX - roadHalf - 12, CY - 176, "right"],
        S: [CX + roadHalf + 12, CY + 176, "left"],
        E: [CX + 168, CY - roadHalf - 40, "left"],
        W: [CX - 168, CY + roadHalf + 58, "right"]
      };
      APPROACHES.forEach(function (a) {
        const tp = tagPos[a];
        ctx.textAlign = tp[2];
        ctx.fillStyle = APPROACH_COLORS[a];
        ctx.fillText(tag[a], tp[0], tp[1]);
        ctx.fillStyle = "#9FB0C2";
        ctx.font = "600 12px " + '"Cascadia Mono",Consolas,monospace';
        ctx.fillText("排队 " + sim.queues[a] + " 辆", tp[0], tp[1] + 20);
        ctx.font = "600 13px " + '"PingFang SC","Microsoft YaHei",sans-serif';
      });
      ctx.textAlign = "left";

      // 车辆
      const vLen = Math.max(15, VEH.vehicle.length * SCALE);
      const vWid = Math.max(8.5, VEH.vehicle.width * SCALE);
      for (let i = 0; i < sim.vehicles.length; i++) {
        const v = sim.vehicles[i];
        const wp = worldPos(v.approach, v.lane, v.p);
        const sp = px(wp[0], wp[1]);
        const horiz = (v.approach === "E" || v.approach === "W");
        const ww = horiz ? vLen : vWid, hh = horiz ? vWid : vLen;
        ctx.fillStyle = APPROACH_COLORS[v.approach];
        ctx.beginPath();
        const rx = sp[0] - ww / 2, ry = sp[1] - hh / 2;
        const rr = Math.min(2.4, ww / 2, hh / 2);
        ctx.moveTo(rx + rr, ry);
        ctx.lineTo(rx + ww - rr, ry); ctx.quadraticCurveTo(rx + ww, ry, rx + ww, ry + rr);
        ctx.lineTo(rx + ww, ry + hh - rr); ctx.quadraticCurveTo(rx + ww, ry + hh, rx + ww - rr, ry + hh);
        ctx.lineTo(rx + rr, ry + hh); ctx.quadraticCurveTo(rx, ry + hh, rx, ry + hh - rr);
        ctx.lineTo(rx, ry + rr); ctx.quadraticCurveTo(rx, ry, rx + rr, ry);
        ctx.closePath();
        ctx.fill();
        if (v.a < -0.5) {
          ctx.fillStyle = "#FF4D42";
          if (v.approach === "N") ctx.fillRect(rx + 1, ry - 2.5, ww - 2, 2.4);
          else if (v.approach === "S") ctx.fillRect(rx + 1, ry + hh, ww - 2, 2.4);
          else if (v.approach === "E") ctx.fillRect(rx - 2.5, ry + 1, 2.4, hh - 2);
          else ctx.fillRect(rx + ww, ry + 1, 2.4, hh - 2);
        }
        if (v.id === state.hoverId || v.id === state.selectedId) {
          ctx.strokeStyle = "#FFFFFF";
          ctx.lineWidth = 1.8;
          ctx.strokeRect(rx - 2, ry - 2, ww + 4, hh + 4);
        }
      }

      // 信号灯头（外角 4 个）
      const heads = [
        { x: CX - roadHalf - 16, y: CY - roadHalf - 16, grp: "NS" },
        { x: CX + roadHalf + 16, y: CY + roadHalf + 16, grp: "NS" },
        { x: CX + roadHalf + 16, y: CY - roadHalf - 16, grp: "EW" },
        { x: CX - roadHalf - 16, y: CY + roadHalf + 16, grp: "EW" }
      ];
      const st = sim.phase;
      heads.forEach(function (hd) {
        ctx.fillStyle = "#0B1016";
        ctx.strokeStyle = "#4C5A6A";
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(hd.x, hd.y, 11, 0, Math.PI * 2);
        ctx.fill(); ctx.stroke();
        const onGrp = st.phase === hd.grp;
        const lit = onGrp ? st.light : "red";
        const cols = ["red", "yellow", "green"];
        for (let k = 0; k < 3; k++) {
          const ang = -Math.PI / 2 + (k - 1) * 0.95;
          const cxp = hd.x + Math.cos(ang) * 7.2, cyp = hd.y + Math.sin(ang) * 7.2;
          const isLit = cols[k] === lit;
          ctx.beginPath();
          ctx.arc(cxp, cyp, isLit ? 3.6 : 2.2, 0, Math.PI * 2);
          if (isLit) {
            ctx.shadowColor = SIGNAL_COLORS[lit];
            ctx.shadowBlur = 12;
            ctx.fillStyle = SIGNAL_COLORS[lit];
          } else {
            ctx.shadowBlur = 0;
            ctx.fillStyle = "rgba(255,255,255,0.16)";
          }
          ctx.fill();
          ctx.shadowBlur = 0;
        }
      });

      // 相位读数
      ctx.fillStyle = "#E7EDF4";
      ctx.font = "700 15px " + '"PingFang SC","Microsoft YaHei",sans-serif';
      ctx.textAlign = "left";
      ctx.fillText("t = " + sim.t.toFixed(1) + " s", 16, 22);
      const ph = st.phase === "ALL_RED" ? "全红清空" : (st.phase === "NS" ? "南北放行 NS" : "东西放行 EW");
      ctx.fillStyle = SIGNAL_COLORS[st.light];
      ctx.fillText(ph + " · " + st.light + " · 剩余 " + st.remaining.toFixed(1) + " s", 16, 44);
      ctx.fillStyle = "#9FB0C2";
      ctx.font = "500 12px " + '"Cascadia Mono",Consolas,monospace';
      ctx.fillText("通过 " + sim.passed + " 辆 · 在途 " + sim.vehicles.length + " 辆 · 排队 " + sim.queueTotal, 16, 64);
      // 比例尺（20 m）与视野说明
      const sb = 20 * SCALE;
      ctx.strokeStyle = "#9FB0C2";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(16, VIEW_H - 22); ctx.lineTo(16 + sb, VIEW_H - 22);
      ctx.moveTo(16, VIEW_H - 28); ctx.lineTo(16, VIEW_H - 16);
      ctx.moveTo(16 + sb, VIEW_H - 28); ctx.lineTo(16 + sb, VIEW_H - 16);
      ctx.stroke();
      ctx.fillStyle = "#9FB0C2";
      ctx.fillText("20 m", 16 + sb + 8, VIEW_H - 22);
      ctx.textAlign = "right";
      ctx.fillText("俯视图 · 比例 " + SCALE + " px/m · 停止线前约 " + Math.round(320 / SCALE) + " m 可见", VIEW_W - 16, VIEW_H - 22);
      ctx.textAlign = "left";
    }

    /* ---------- 画时序图 ---------- */
    function drawChart() {
      if (!cctx) return;
      const sim = state.sim;
      const dpr = Math.min(2, Math.max(1, window.devicePixelRatio || 1));
      const w = CH_W * dpr, h = CH_H * dpr;
      if (chart.width !== w || chart.height !== h) { chart.width = w; chart.height = h; }
      cctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      cctx.clearRect(0, 0, CH_W, CH_H);
      cctx.fillStyle = "#0D1218";
      cctx.fillRect(0, 0, CH_W, CH_H);
      const padL = 44, padR = 14, padT = 14, padB = 24;
      const pw = CH_W - padL - padR, ph = CH_H - padT - padB;
      cctx.strokeStyle = "#2A3440";
      cctx.lineWidth = 1;
      cctx.strokeRect(padL, padT, pw, ph);
      const tEnd = VEH.sim.tEnd;
      const hist = sim.history;
      const maxQ = Math.max(10, ...hist.map(function (p) { return p.queueTotal; }));
      const maxD = Math.max(20, ...hist.map(function (p) { return p.avgDelay; }));
      const X = function (t) { return padL + (t / tEnd) * pw; };
      const YQ = function (q) { return padT + ph - (q / maxQ) * ph; };
      const YD = function (d) { return padT + ph - (d / maxD) * ph; };
      // 网格
      cctx.strokeStyle = "rgba(255,255,255,0.06)";
      for (let k = 1; k < 4; k++) {
        cctx.beginPath(); cctx.moveTo(padL, padT + (ph * k) / 4); cctx.lineTo(padL + pw, padT + (ph * k) / 4); cctx.stroke();
      }
      for (let k = 1; k < 6; k++) {
        cctx.beginPath(); cctx.moveTo(padL + (pw * k) / 6, padT); cctx.lineTo(padL + (pw * k) / 6, padT + ph); cctx.stroke();
      }
      cctx.lineWidth = 2;
      // 排队曲线
      cctx.strokeStyle = "#4C8DFF";
      cctx.beginPath();
      for (let i = 0; i < hist.length; i++) {
        const x = X(hist[i].t), y = YQ(hist[i].queueTotal);
        if (i === 0) cctx.moveTo(x, y); else cctx.lineTo(x, y);
      }
      cctx.stroke();
      // 平均延误曲线
      cctx.strokeStyle = "#F0A93B";
      cctx.beginPath();
      for (let i = 0; i < hist.length; i++) {
        const x = X(hist[i].t), y = YD(hist[i].avgDelay);
        if (i === 0) cctx.moveTo(x, y); else cctx.lineTo(x, y);
      }
      cctx.stroke();
      // 当前时刻竖线
      cctx.strokeStyle = "#FFFFFF";
      cctx.lineWidth = 1.5;
      cctx.beginPath();
      cctx.moveTo(X(sim.t), padT); cctx.lineTo(X(sim.t), padT + ph); cctx.stroke();
      // 轴标签
      cctx.fillStyle = "#9FB0C2";
      cctx.font = "500 11px " + '"Cascadia Mono",Consolas,monospace';
      cctx.textAlign = "left";
      cctx.fillText("0", padL - 4, padT - 4);
      cctx.fillText(String(maxQ), padL - 4 - String(maxQ).length * 6, padT + 8);
      cctx.fillText("排队(蓝)", padL + 6, padT + 12);
      cctx.fillStyle = "#F0A93B";
      cctx.fillText("平均延误 " + maxD.toFixed(0) + " s(橙)", padL + 70, padT + 12);
      cctx.fillStyle = "#9FB0C2";
      cctx.textAlign = "center";
      for (let sec = 0; sec <= tEnd; sec += 100) cctx.fillText(fmtTime(sec), X(sec), CH_H - 8);
      cctx.textAlign = "left";
    }

    /* ---------- 读数与面板 ---------- */
    const ui = {
      time: $("time-now"), timeTotal: $("time-total"), phase: $("phase-now"), phaseLight: $("phase-light"),
      passed: $("read-passed"), delay: $("read-delay"), queue: $("read-queue"), los: $("read-los"),
      queues: $("read-queues"), throughput: $("read-throughput"), statusLine: $("status-line"),
      scrub: $("scrub"), btnPlay: $("btn-play"), btnReset: $("btn-reset"), btnHelp: $("btn-help"),
      helpModal: $("help-modal"), helpClose: $("help-close"), live: $("live"),
      inspector: $("inspector"), vehEmpty: $("veh-empty"), vehBody: $("veh-body"),
      vehId: $("veh-id"), vehApproach: $("veh-approach"), vehLane: $("veh-lane"), vehSpeed: $("veh-speed"),
      vehAccel: $("veh-accel"), vehDist: $("veh-dist"), vehDelay: $("veh-delay"),
      compare: $("compare-body"), scenarioNote: $("scenario-note"), planNote: $("plan-note")
    };
    const scButtons = {}, plButtons = {}, spButtons = {};
    ["morning", "noon", "evening"].forEach(function (id) { scButtons[id] = $("btn-sc-" + id); });
    ["balance", "mainNS", "shortCycle"].forEach(function (id) { plButtons[id] = $("btn-plan-" + id); });
    [1, 4, 16, 32].forEach(function (s) { spButtons[s] = $("btn-speed-" + s); });

    function announce(text) {
      if (!ui.live) return;
      ui.live.textContent = "";
      ui.live.textContent = text;
    }
    function syncButtons() {
      ["morning", "noon", "evening"].forEach(function (id) {
        const b = scButtons[id];
        if (b) { const on = state.scenarioId === id; b.classList.toggle("is-on", on); b.setAttribute("aria-pressed", on ? "true" : "false"); }
      });
      ["balance", "mainNS", "shortCycle"].forEach(function (id) {
        const b = plButtons[id];
        if (b) { const on = state.planId === id; b.classList.toggle("is-on", on); b.setAttribute("aria-pressed", on ? "true" : "false"); }
      });
      [1, 4, 16, 32].forEach(function (s) {
        const b = spButtons[s];
        if (b) { const on = state.speed === s; b.classList.toggle("is-on", on); b.setAttribute("aria-pressed", on ? "true" : "false"); }
      });
    }

    function inspectorVehicle() {
      const sim = state.sim;
      const id = state.selectedId || state.hoverId;
      if (id) {
        for (let i = 0; i < sim.vehicles.length; i++) if (sim.vehicles[i].id === id) return sim.vehicles[i];
      }
      const list = sim.vehicles;
      if (!list.length) return null;
      if (ui.inspector && document.activeElement === ui.inspector) {
        const idx = ((state.inspectIndex % list.length) + list.length) % list.length;
        return list[idx];
      }
      return null;
    }

    function updateUI() {
      const sim = state.sim;
      const m = metrics(sim);
      if (ui.time) ui.time.textContent = fmtTime(sim.t);
      if (ui.timeTotal) ui.timeTotal.textContent = fmtTime(VEH.sim.tEnd);
      if (ui.phase) ui.phase.textContent = m.phase === "ALL_RED" ? "全红清空" : (m.phase === "NS" ? "南北放行 NS" : "东西放行 EW");
      if (ui.phaseLight) {
        ui.phaseLight.textContent = m.light + " · 剩余 " + m.remaining.toFixed(1) + " s";
        ui.phaseLight.className = "phase-light is-" + m.light;
      }
      if (ui.passed) ui.passed.textContent = String(m.passed);
      if (ui.delay) ui.delay.textContent = m.avgDelay.toFixed(1) + " s";
      if (ui.queue) ui.queue.textContent = String(m.queueTotal);
      if (ui.los) { ui.los.textContent = m.los; ui.los.className = "los-badge los-" + m.los; }
      if (ui.queues) ui.queues.textContent = "N " + m.queues.N + " · S " + m.queues.S + " · E " + m.queues.E + " · W " + m.queues.W;
      if (ui.throughput) ui.throughput.textContent = m.throughputVph.toFixed(0) + " 辆/时";
      if (ui.scrub && document.activeElement !== ui.scrub) ui.scrub.value = sim.t.toFixed(1);
      if (ui.btnPlay) {
        ui.btnPlay.textContent = state.playing ? "❚❚ 暂停" : "▶ 播放";
        ui.btnPlay.setAttribute("aria-pressed", state.playing ? "true" : "false");
      }
      if (ui.statusLine) {
        ui.statusLine.textContent = "场景 " + scenario().name + " · 方案 " + plan().name + " · t = " + sim.t.toFixed(1) + " s / " + VEH.sim.tEnd.toFixed(0) + " s · 速度 " + state.speed + "× · " + (state.playing ? "播放中" : "已暂停");
      }
      if (ui.scenarioNote) ui.scenarioNote.textContent = scenario().name + "：" + scenario().desc + "（到达率 N " + scenario().rates.N + " / S " + scenario().rates.S + " / E " + scenario().rates.E + " / W " + scenario().rates.W + " 辆/时/进口道）";
      if (ui.planNote) ui.planNote.textContent = plan().name + "：周期 " + plan().cycle + " s，gNS " + plan().gNS + " s，gEW " + plan().gEW + " s，黄 " + plan().yellow + " s，全红 " + plan().allRed + " s，offset " + plan().offset + " s —— " + plan().note;
      // 车辆检视
      const v = inspectorVehicle();
      if (v) {
        if (ui.vehEmpty) ui.vehEmpty.hidden = true;
        if (ui.vehBody) ui.vehBody.hidden = false;
        if (ui.vehId) ui.vehId.textContent = v.id;
        if (ui.vehApproach) ui.vehApproach.textContent = v.approach + "（" + (VEH.meta.approachNames[v.approach] || v.approach) + "）";
        if (ui.vehLane) ui.vehLane.textContent = "车道 " + (v.lane + 1);
        if (ui.vehSpeed) ui.vehSpeed.textContent = v.v.toFixed(2) + " m/s";
        if (ui.vehAccel) ui.vehAccel.textContent = v.a.toFixed(2) + " m/s²";
        if (ui.vehDist) ui.vehDist.textContent = v.p.toFixed(1) + " m";
        if (ui.vehDelay) ui.vehDelay.textContent = vehicleDelay(v, sim).toFixed(1) + " s";
      } else {
        if (ui.vehEmpty) ui.vehEmpty.hidden = false;
        if (ui.vehBody) ui.vehBody.hidden = true;
      }
      syncButtons();
    }

    function renderCompare() {
      if (!ui.compare) return;
      let html = "";
      for (let i = 0; i < state.compare.length; i++) {
        const row = state.compare[i];
        const on = row.plan === state.planId ? " is-on" : "";
        html += '<tr class="' + on.trim() + '"><th scope="row">' + row.name + '</th><td class="mono">' + row.passed + '</td><td class="mono">' + row.avgDelay.toFixed(1) + ' s</td><td class="mono">' + row.avgQueue.toFixed(1) + '</td><td class="mono">' + row.los + '</td></tr>';
      }
      ui.compare.innerHTML = html;
    }

    /* ---------- 主循环 ---------- */
    function frame(ts) {
      if (!state.lastTs) state.lastTs = ts;
      let raw = (ts - state.lastTs) / 1000;
      state.lastTs = ts;
      if (!(raw > 0)) raw = 0;
      if (raw > 0.1) raw = 0.1;
      const sim = state.sim;
      if (state.clock < sim.t) state.clock = sim.t;
      if (state.playing && sim.t < VEH.sim.tEnd) {
        state.clock = Math.min(VEH.sim.tEnd, state.clock + raw * state.speed);
        advanceTo(sim, state.clock, VEH);
        if (sim.t >= VEH.sim.tEnd - 1e-9) {
          state.playing = false;
          announce("仿真已到末尾 10:00");
        }
      }
      drawTopView();
      drawChart();
      updateUI();
      requestAnimationFrame(frame);
    }

    /* ---------- 交互 ---------- */
    function hitVehicle(clientX, clientY) {
      const rect = canvas.getBoundingClientRect();
      const sx = ((clientX - rect.left) / (rect.width || 1)) * VIEW_W;
      const sy = ((clientY - rect.top) / (rect.height || 1)) * VIEW_H;
      let best = null, bestD = 1e9;
      const sim = state.sim;
      for (let i = 0; i < sim.vehicles.length; i++) {
        const v = sim.vehicles[i];
        const wp = worldPos(v.approach, v.lane, v.p);
        const sp = px(wp[0], wp[1]);
        const d = Math.sqrt((sp[0] - sx) * (sp[0] - sx) + (sp[1] - sy) * (sp[1] - sy));
        if (d < bestD) { bestD = d; best = v; }
      }
      return bestD <= 16 ? best : null;
    }

    function openHelp() {
      if (!ui.helpModal) return;
      ui.helpModal.hidden = false;
      if (ui.helpClose) ui.helpClose.focus();
      announce("已打开操作说明弹窗");
    }
    function closeHelp() {
      if (!ui.helpModal) return;
      ui.helpModal.hidden = true;
      if (ui.btnHelp) ui.btnHelp.focus();
      announce("已关闭操作说明弹窗");
    }

    function bindEvents() {
      if (canvas) {
        canvas.addEventListener("mousemove", function (ev) {
          const v = hitVehicle(ev.clientX, ev.clientY);
          state.hoverId = v ? v.id : null;
        });
        canvas.addEventListener("mouseleave", function () { state.hoverId = null; });
        canvas.addEventListener("click", function (ev) {
          const v = hitVehicle(ev.clientX, ev.clientY);
          state.selectedId = v ? v.id : null;
          if (v) announce("已选中车辆 " + v.id + "，速度 " + v.v.toFixed(1) + " m/s");
          else announce("已取消选中车辆");
        });
      }
      const bind = function (id, fn) { const b = $(id); if (b) b.addEventListener("click", fn); };
      bind("btn-play", function () {
        if (reduceMotion) return;
        state.playing = !state.playing;
        if (state.playing && state.sim.t >= VEH.sim.tEnd - 1e-9) { resetSim(); }
        announce(state.playing ? "开始播放" : "已暂停");
      });
      bind("btn-reset", function () { resetSim(); state.playing = false; announce("已重置到 0 秒"); });
      [1, 4, 16, 32].forEach(function (s) {
        bind("btn-speed-" + s, function () { state.speed = s; announce("仿真速度切换为 " + s + "×"); });
      });
      ["morning", "noon", "evening"].forEach(function (id) {
        bind("btn-sc-" + id, function () {
          state.scenarioId = id;
          resetSim();
          refreshCompare();
          renderCompare();
          announce("场景切换为 " + scenario().name + "（从 0 秒重新仿真）");
        });
      });
      ["balance", "mainNS", "shortCycle"].forEach(function (id) {
        bind("btn-plan-" + id, function () {
          state.planId = id;
          resetSim();
          refreshCompare();
          renderCompare();
          announce("配时方案切换为 " + plan().name + "（从 0 秒重新仿真）");
        });
      });
      if (ui.scrub) {
        ui.scrub.addEventListener("input", function () {
          state.playing = false;
          advanceTo(state.sim, Number(ui.scrub.value), VEH);
          state.clock = state.sim.t;
        });
      }
      if (ui.inspector) {
        ui.inspector.addEventListener("keydown", function (ev) {
          if (ev.key === "ArrowLeft" || ev.key === "ArrowRight") {
            ev.preventDefault();
            ev.stopPropagation();
            state.selectedId = null;
            state.hoverId = null;
            const sim = state.sim;
            if (!sim.vehicles.length) return;
            state.inspectIndex = (state.inspectIndex + (ev.key === "ArrowRight" ? 1 : -1) + sim.vehicles.length) % sim.vehicles.length;
            const v = sim.vehicles[state.inspectIndex];
            announce("检视车辆 " + v.id);
          }
        });
      }
      if (ui.btnHelp) {
        ui.btnHelp.addEventListener("click", function () { openHelp(); });
      }
      if (ui.helpClose) {
        ui.helpClose.addEventListener("click", function () { closeHelp(); });
      }
      if (ui.helpModal) {
        ui.helpModal.addEventListener("click", function (ev) { if (ev.target === ui.helpModal) closeHelp(); });
      }
      document.addEventListener("keydown", function (ev) {
        const tgt = ev.target;
        const tag = tgt && tgt.tagName ? tgt.tagName.toUpperCase() : "";
        if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
        if (ev.metaKey || ev.ctrlKey || ev.altKey) return;
        if (ui.inspector && tgt === ui.inspector && (ev.key === "ArrowLeft" || ev.key === "ArrowRight")) return;
        const k = ev.key;
        if (k === "Escape") {
          if (ui.helpModal && !ui.helpModal.hidden) closeHelp();
          return;
        }
        if (tag === "BUTTON" && (k === " " || k === "Enter")) return;
        if (k === " " || k === "Spacebar") { ev.preventDefault(); if (!reduceMotion) { state.playing = !state.playing; if (state.playing && state.sim.t >= VEH.sim.tEnd - 1e-9) resetSim(); } }
        else if (k === "1") { ev.preventDefault(); state.scenarioId = "morning"; resetSim(); refreshCompare(); renderCompare(); announce("场景切换为 " + scenario().name); }
        else if (k === "2") { ev.preventDefault(); state.scenarioId = "noon"; resetSim(); refreshCompare(); renderCompare(); announce("场景切换为 " + scenario().name); }
        else if (k === "3") { ev.preventDefault(); state.scenarioId = "evening"; resetSim(); refreshCompare(); renderCompare(); announce("场景切换为 " + scenario().name); }
        else if (k === "q" || k === "Q") { ev.preventDefault(); state.planId = "balance"; resetSim(); refreshCompare(); renderCompare(); announce("配时方案切换为 " + plan().name); }
        else if (k === "w" || k === "W") { ev.preventDefault(); state.planId = "mainNS"; resetSim(); refreshCompare(); renderCompare(); announce("配时方案切换为 " + plan().name); }
        else if (k === "e" || k === "E") { ev.preventDefault(); state.planId = "shortCycle"; resetSim(); refreshCompare(); renderCompare(); announce("配时方案切换为 " + plan().name); }
        else if (k === "r" || k === "R") { ev.preventDefault(); resetSim(); state.playing = false; announce("已重置到 0 秒"); }
        else if (k === "ArrowLeft") { ev.preventDefault(); state.playing = false; advanceTo(state.sim, Math.max(0, state.sim.t - 1), VEH); state.clock = state.sim.t; announce("后退 1 秒到 " + state.sim.t.toFixed(1) + " s"); }
        else if (k === "ArrowRight") { ev.preventDefault(); state.playing = false; advanceTo(state.sim, Math.min(VEH.sim.tEnd, state.sim.t + 1), VEH); state.clock = state.sim.t; announce("前进 1 秒到 " + state.sim.t.toFixed(1) + " s"); }
        else if (k === "h" || k === "H" || k === "?") { ev.preventDefault(); if (ui.helpModal && ui.helpModal.hidden) openHelp(); }
      });
    }

    function init() {
      if (ui.scrub) { ui.scrub.min = "0"; ui.scrub.max = String(VEH.sim.tEnd); ui.scrub.step = String(VEH.sim.dt); ui.scrub.value = "0"; }
      if (reduceMotion) {
        if (ui.btnPlay) { ui.btnPlay.disabled = true; ui.btnPlay.textContent = "已按系统偏好停用自动播放"; }
        const note = $("motion-note");
        if (note) { note.hidden = false; note.textContent = "已按系统「减少动态效果」偏好停用自动播放；仍可拖动时间轴、← → 步进、切换场景与方案。"; }
      }
      resetSim();
      refreshCompare();
      renderCompare();
      bindEvents();
      syncButtons();
      updateUI();
      drawTopView();
      drawChart();
      requestAnimationFrame(frame);
    }

    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
    else init();
  })();
}
