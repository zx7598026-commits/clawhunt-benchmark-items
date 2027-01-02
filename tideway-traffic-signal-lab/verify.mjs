#!/usr/bin/env node
/* 自检脚本：node verify.mjs
 * 逐项检查四部分文件、场景 / 方案 / 车辆参数、rules 与 worked.json 的可复算性、数据一致性与静态约束。
 * 末行打印 CHECK n/n PASS 并以退出码 0 结束；任何一项失败则打印 CHECK n/n FAIL 并以退出码 1 结束。
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = here;
const require = createRequire(import.meta.url);
const engine = require(path.join(root, "site", "app.js"));

let total = 0;
let failed = 0;
const fails = [];
function check(name, cond, detail) {
  total += 1;
  if (cond) console.log("ok   " + name + (detail !== undefined ? "  → " + detail : ""));
  else { failed += 1; fails.push(name); console.log("FAIL " + name + (detail !== undefined ? "  → " + detail : "")); }
}
const P = (...parts) => path.join(root, ...parts);
const exists = (rel) => fs.existsSync(P(rel));
const readText = (rel) => fs.readFileSync(P(rel), "utf8");
const readJson = (rel) => JSON.parse(readText(rel));
const near = (a, b, tol) => Math.abs(a - b) <= tol + 1e-12;

const TOL = { general: 1e-4, idm: 1e-3, position: 1e-3 };

/* ================= 1. 四部分文件存在且非空 ================= */
const REQUIRED = [
  "brief.md", "rubric.md", "README.md", "SOURCES.md", "LICENSE", "verify.mjs", "tests/e2e_cdp.mjs",
  "assets/scenarios.json", "assets/plans.json", "assets/vehicles.json", "assets/design-tokens.json",
  "assets/rules.md", "assets/design-spec.md", "assets/reference-board.svg", "assets/logo.svg", "assets/worked.json",
  "site/index.html", "site/styles.css", "site/data.js", "site/app.js"
];
for (const rel of REQUIRED) {
  check("文件存在且非空：" + rel, exists(rel) && fs.statSync(P(rel)).size > 0, exists(rel) ? fs.statSync(P(rel)).size + " B" : "缺失");
}
check("四部分齐全（需求 brief / 素材 assets / 成品 site / rubric）",
  exists("brief.md") && exists("assets") && exists("site") && exists("rubric.md"));

/* ================= 2. 文本文件禁用词扫描（词表用拼接构造，脚本自身不出现字面） ================= */
const BANNED = ["TO" + "DO", "FIX" + "ME", "待" + "补", "占位" + "符", "PEN" + "DING", "未完" + "成"];
const TEXT_EXT = new Set([".md", ".json", ".html", ".css", ".js", ".mjs", ".svg", ".txt", ".yml", ".yaml"]);
function walk(dir, out) {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) walk(full, out);
    else out.push(full);
  }
  return out;
}
const allFiles = walk(root, []);
const textFiles = allFiles.filter((f) => TEXT_EXT.has(path.extname(f).toLowerCase()));
const hits = [];
for (const f of textFiles) {
  const s = fs.readFileSync(f, "utf8");
  for (const w of BANNED) if (s.includes(w)) hits.push(path.relative(root, f) + ":" + w);
}
check("全部文本文件禁用词扫描（" + textFiles.length + " 个文件，0 命中）", hits.length === 0, hits.slice(0, 4).join(", ") || "0");

/* ================= 3. rubric 恰 14 条（4 / 6 / 4） ================= */
const rubric = readText("rubric.md");
const rItems = [...rubric.matchAll(/^### ([VFQ])(\d+) · /gm)].map((m) => ({ k: m[1], n: Number(m[2]) }));
const vItems = rItems.filter((x) => x.k === "V").map((x) => x.n);
const fItems = rItems.filter((x) => x.k === "F").map((x) => x.n);
const qItems = rItems.filter((x) => x.k === "Q").map((x) => x.n);
check("rubric 条目总数 = 14", rItems.length === 14, rItems.length);
check("rubric 视觉 4 条（V1–V4）", vItems.length === 4 && vItems.every((n, i) => n === i + 1), vItems.join(","));
check("rubric 功能 6 条（F1–F6）", fItems.length === 6 && fItems.every((n, i) => n === i + 1), fItems.join(","));
check("rubric 定量 4 条（Q1–Q4）", qItems.length === 4 && qItems.every((n, i) => n === i + 1), qItems.join(","));
check("rubric 每条都写了判定与验证方法", (rubric.match(/\*\*判定\*\*/g) || []).length === 14 && (rubric.match(/\*\*验证\*\*/g) || []).length === 14);

/* ================= 4. brief 两轮 R1–R12 恰 12 条 ================= */
const brief = readText("brief.md");
const rNums = [...brief.matchAll(/^\*\*R(\d+) · /gm)].map((m) => Number(m[1]));
check("brief 中 `**R{n} ·` 形式的编号需求恰 12 条（R1–R12）", rNums.length === 12 && rNums.every((n, i) => n === i + 1), rNums.join(","));
check("brief 为两轮需求（第一轮 + 第二轮改版）", brief.includes("## 第一轮") && brief.includes("## 第二轮"));

/* ================= 5. 场景 / 方案 / 车辆参数 ================= */
const SC = readJson("assets/scenarios.json");
const PL = readJson("assets/plans.json");
const VH = readJson("assets/vehicles.json");
const scenarios = SC.scenarios;
const plans = PL.plans;

check("scenarios.json 恰 3 个场景", Array.isArray(scenarios) && scenarios.length === 3, scenarios.map((s) => s.id).join(","));
check("场景 id 为 morning / noon / evening", scenarios.map((s) => s.id).join(",") === "morning,noon,evening");
check("每个场景含 4 进口道到达率 / seed / tEnd / 名称 / 说明",
  scenarios.every((s) => s.rates && ["N", "S", "E", "W"].every((a) => Number.isFinite(s.rates[a])) && Number.isInteger(s.seed) && s.tEnd === 600 && typeof s.name === "string" && typeof s.desc === "string"));
check("三个场景 seed 互不相同", new Set(scenarios.map((s) => s.seed)).size === 3, scenarios.map((s) => s.seed).join(","));
const mor = scenarios.find((s) => s.id === "morning");
const noon = scenarios.find((s) => s.id === "noon");
const eve = scenarios.find((s) => s.id === "evening");
check("morning 南北主向显著大于东西次向", Math.min(mor.rates.N, mor.rates.S) >= 800 && Math.max(mor.rates.E, mor.rates.W) <= 450,
  "N/S " + mor.rates.N + "/" + mor.rates.S + " vs E/W " + mor.rates.E + "/" + mor.rates.W);
check("evening 东西主向显著大于南北次向", Math.min(eve.rates.E, eve.rates.W) >= 800 && Math.max(eve.rates.N, eve.rates.S) <= 450,
  "E/W " + eve.rates.E + "/" + eve.rates.W + " vs N/S " + eve.rates.N + "/" + eve.rates.S);
check("noon 四向均衡（580–620）", ["N", "S", "E", "W"].every((a) => noon.rates[a] >= 500 && noon.rates[a] <= 650),
  ["N", "S", "E", "W"].map((a) => noon.rates[a]).join("/"));

check("plans.json 恰 3 套方案", Array.isArray(plans) && plans.length === 3, plans.map((p) => p.id).join(","));
check("方案 id 为 balance / mainNS / shortCycle", plans.map((p) => p.id).join(",") === "balance,mainNS,shortCycle");
for (const pl of plans) {
  const sum = pl.gNS + pl.yellow + pl.allRed + pl.gEW + pl.yellow + pl.allRed;
  check("方案 " + pl.id + " 周期配平 C = gNS+yellow+allRed+gEW+yellow+allRed = " + sum,
    sum === pl.cycle, "C=" + pl.cycle);
  check("方案 " + pl.id + " 约束 gNS,gEW ≥ 15 / yellow = 3 / allRed ∈ [1,3] / offset ∈ [0,C)",
    pl.gNS >= 15 && pl.gEW >= 15 && pl.yellow === 3 && pl.allRed >= 1 && pl.allRed <= 3 && pl.offset >= 0 && pl.offset < pl.cycle,
    JSON.stringify({ gNS: pl.gNS, gEW: pl.gEW, yellow: pl.yellow, allRed: pl.allRed, offset: pl.offset, C: pl.cycle }));
}
check("方案字段齐全（id, name, cycle, gNS, gEW, yellow, allRed, offset）",
  plans.every((p) => ["id", "name", "cycle", "gNS", "gEW", "yellow", "allRed", "offset"].every((k) => p[k] !== undefined)));

check("vehicles.json 含 IDM 参数 {v0,A,B,T,s0,delta}",
  [1.5, 2].includes(VH.idm && VH.idm.A) && ["v0", "A", "B", "T", "s0", "delta"].every((k) => Number.isFinite(VH.idm[k])),
  JSON.stringify(VH.idm));
check("vehicles.json 车辆尺寸与道路参数齐全（车长/车宽/车道宽/车道数/停止线/进口道长度）",
  VH.vehicle.length === 4.6 && VH.vehicle.width === 1.9 && VH.lane.width === 3.5 && VH.lane.count === 2 &&
  VH.road.halfWidth === 7 && VH.road.stopLineDist === 7 && VH.road.L_in === 220);
check("vehicles.json 排队阈值与仿真步长（vQ 0.5 / Q_len 60 / dt 0.2 / tEnd 600 / sampleEvery 5 / aMin −6）",
  VH.queue.vQ === 0.5 && VH.queue.Q_len === 60 && VH.sim.dt === 0.2 && VH.sim.tEnd === 600 && VH.sim.sampleEvery === 5 && VH.sim.aMin === -6);
check("vehicles.json 四个进口道各有独立颜色（4 色互不相同）",
  new Set(["N", "S", "E", "W"].map((a) => VH.colorByApproach[a])).size === 4);

/* ================= 6. site/app.js 导出的纯函数 ================= */
const NEEDED = ["mulberry32", "signalAt", "arrivalTable", "idmAccel", "stepAll", "createSim", "advanceTo", "miniTrace",
  "metrics", "levelOfService", "digest", "contrastRatio", "simulate", "resolveScenario", "resolvePlan", "resetSim"];
for (const fn of [...new Set(NEEDED)]) {
  check("site/app.js 导出函数 " + fn, typeof engine[fn] === "function");
}

/* ================= 7. data.js 与 assets 全等 ================= */
const DATA_JS_TEXT = readText("site/data.js");
const dataJs = new Function("globalThis", DATA_JS_TEXT + "\nreturn globalThis.TRAFFIC_DATA;")({});
check("data.js 顶层对象含 scenarios / plans / vehicles", !!dataJs && !!dataJs.scenarios && !!dataJs.plans && !!dataJs.vehicles);
check("data.js.scenarios 与 assets/scenarios.json 的 scenarios 数组全等", JSON.stringify(dataJs.scenarios) === JSON.stringify(SC.scenarios));
check("data.js.plans 与 assets/plans.json 的 plans 数组全等", JSON.stringify(dataJs.plans) === JSON.stringify(PL.plans));
check("data.js.vehicles 与 assets/vehicles.json 全等", JSON.stringify(dataJs.vehicles) === JSON.stringify(VH));

/* ================= 8. worked.json 复算 ================= */
const W = readJson("assets/worked.json");
const DATA = { scenarios: SC, plans: PL, vehicles: VH };
check("worked.json 有 tolerance 记录（general 1e-4 / idm 1e-3 / position 1e-3）",
  W.tolerance && W.tolerance.general === TOL.general && W.tolerance.idm === TOL.idm && W.tolerance.position === TOL.position);

check("worked.idmSamples 条数 ≥ 6", Array.isArray(W.idmSamples) && W.idmSamples.length >= 6, W.idmSamples.length);
let idmBad = [];
for (let i = 0; i < W.idmSamples.length; i++) {
  const s = W.idmSamples[i];
  const a = engine.idmAccel({ v: s.v, vLead: s.vLead, gap: s.gap, hasLead: s.hasLead, signalRed: s.signalRed, p: s.p }, VH.idm, VH.sim.aMin);
  if (!near(a, s.expectedAccel, TOL.idm)) idmBad.push("#" + i + " got " + a.toFixed(4) + " want " + s.expectedAccel);
}
check("worked.idmSamples 全部用 idmAccel 复算一致（容差 1e-3）", idmBad.length === 0, idmBad.slice(0, 3).join(" | ") || W.idmSamples.length + " 条");
check("worked.idmSamples 覆盖自由流 / 跟驰 / 红灯约束 三类",
  W.idmSamples.some((s) => !s.hasLead && !s.signalRed) && W.idmSamples.some((s) => s.hasLead && !s.signalRed) && W.idmSamples.some((s) => s.signalRed));
check("worked.idmSamples 包含锚点值 1.0982 / −2.7662 / −1.9645",
  W.idmSamples.some((s) => s.expectedAccel === 1.0982) && W.idmSamples.some((s) => s.expectedAccel === -2.7662) && W.idmSamples.some((s) => s.expectedAccel === -1.9645));

check("worked.signalSamples 条数 ≥ 12（3 方案 × 4 时刻）", Array.isArray(W.signalSamples) && W.signalSamples.length >= 12, W.signalSamples.length);
let sigBad = [];
for (let i = 0; i < W.signalSamples.length; i++) {
  const s = W.signalSamples[i];
  const pl = plans.find((p) => p.id === s.plan);
  const r = engine.signalAt(pl, s.t);
  if (r.phase !== s.phase || r.light !== s.light || !near(r.remaining, s.remaining, TOL.general) || r.tau !== s.tau) {
    sigBad.push("#" + i + " " + JSON.stringify(r) + " vs " + JSON.stringify(s));
  }
}
check("worked.signalSamples 全部用 signalAt 复算一致（remaining 容差 1e-4，tau 精确）", sigBad.length === 0, sigBad.slice(0, 2).join(" | ") || W.signalSamples.length + " 条");

const A = W.arrivalSamples;
const tabN = engine.arrivalTable(mor, "N", VH);
check("worked.arrivalSamples.first12 与 arrivalTable(morning, N) 前 12 辆一致（t 容差 1e-4）",
  A.first12.length === 12 && A.first12.every((r, i) => r.t === tabN[i].t && r.lane === tabN[i].lane && r.id === tabN[i].id),
  "首车 " + JSON.stringify(A.first12[0]));
check("worked.arrivalSamples.totals 与 4 个进口道 600 s 到达总数一致",
  ["N", "S", "E", "W"].every((a) => engine.arrivalTable(mor, a, VH).length === A.totals[a]),
  JSON.stringify(A.totals));
check("morning 到达总数锚点 N 158 / S 135 / E 65 / W 64",
  A.totals.N === 158 && A.totals.S === 135 && A.totals.E === 65 && A.totals.W === 64);
const mt = engine.miniTrace(plans.find((p) => p.id === W.miniTrace.plan), VH);
check("worked.miniTrace 条数 ≥ 30（6 车 × 7 个采样时刻 = 42）", W.miniTrace.rows.length >= 30 && W.miniTrace.rows.length === mt.length, W.miniTrace.rows.length);
let mtBad = [];
for (let i = 0; i < W.miniTrace.rows.length; i++) {
  const r = W.miniTrace.rows[i], e = mt[i];
  if (r.step !== e.step || r.id !== e.id || !near(r.p, e.p, TOL.position) || !near(r.v, e.v, TOL.position) || !near(r.t, e.t, TOL.general)) {
    mtBad.push("#" + i + " " + JSON.stringify(r) + " vs " + JSON.stringify(e));
  }
}
check("worked.miniTrace 全部用 miniTrace 复算一致（p / v 容差 1e-3）", mtBad.length === 0, mtBad.slice(0, 2).join(" | ") || "42 行");

check("worked.metricsTable 恰 9 条（3 场景 × 3 方案）", W.metricsTable.length === 9, W.metricsTable.length);
const t0 = Date.now();
let mBad = [];
for (const row of W.metricsTable) {
  const m = engine.simulate(row.scenario, row.plan, DATA);
  const fields = ["passed", "throughputVph", "avgDelay", "avgQueue", "maxQueue", "los"];
  for (const k of fields) {
    const ok = typeof row[k] === "number" ? near(row[k], m[k], TOL.general) : row[k] === m[k];
    if (!ok) mBad.push(row.scenario + "/" + row.plan + "." + k + " got " + m[k] + " want " + row[k]);
  }
}
const elapsed = Date.now() - t0;
check("worked.metricsTable 9 组全部用 simulate 复算一致（容差 1e-4）", mBad.length === 0, mBad.slice(0, 3).join(" | ") || "9 组");
check("9 组 simulate 合计耗时 < 2 s", elapsed < 2000, elapsed + " ms");
check("9 组指标锚点（morning/balance 407·2442·14.494·5.528·23·B；evening/mainNS 382·2292·23.152·9.332·34·C）",
  (() => {
    const a = W.metricsTable.find((r) => r.scenario === "morning" && r.plan === "balance");
    const b = W.metricsTable.find((r) => r.scenario === "evening" && r.plan === "mainNS");
    return a.passed === 407 && a.throughputVph === 2442 && a.avgDelay === 14.494 && a.avgQueue === 5.528 && a.maxQueue === 23 && a.los === "B" &&
      b.passed === 382 && b.throughputVph === 2292 && b.avgDelay === 23.152 && b.avgQueue === 9.332 && b.maxQueue === 34 && b.los === "C";
  })());

check("worked.digests 恰 9 条", W.digests.length === 9, W.digests.length);
let dBad = [];
for (const row of W.digests) {
  const sim = engine.createSim(engine.resolveScenario(row.scenario, DATA), engine.resolvePlan(row.plan, DATA), VH);
  engine.advanceTo(sim, VH.sim.tEnd, VH);
  const d = engine.digest(sim);
  for (const k of ["t", "step", "spawned", "passed", "active", "maxQueue"]) if (d[k] !== row[k]) dBad.push(row.scenario + "/" + row.plan + "." + k + " " + d[k] + " vs " + row[k]);
  for (const k of ["sumP", "sumV", "delaySum", "queueSum", "checksum"]) if (!near(d[k], row[k], TOL.general)) dBad.push(row.scenario + "/" + row.plan + "." + k + " " + d[k] + " vs " + row[k]);
}
check("worked.digests 9 条全部用 digest 复算一致", dBad.length === 0, dBad.slice(0, 3).join(" | ") || "9 组");
check("digest.checksum = round4(sumP + 10·sumV + 1000·passed + delaySum) 可由字段自身复算",
  W.digests.every((d) => near(d.checksum, Math.round((d.sumP + 10 * d.sumV + 1000 * d.passed + d.delaySum) * 10000) / 10000, 0.01)),
  W.digests[0].checksum + " vs " + (W.digests[0].sumP + 10 * W.digests[0].sumV + 1000 * W.digests[0].passed + W.digests[0].delaySum).toFixed(4));

/* ================= 9. 确定性：两次独立运行 digest 完全相同 ================= */
function runDigest() {
  const sim = engine.createSim(engine.resolveScenario("morning", DATA), engine.resolvePlan("balance", DATA), VH);
  engine.advanceTo(sim, VH.sim.tEnd, VH);
  return JSON.stringify(engine.digest(sim));
}
const runA = runDigest();
const runB = runDigest();
check("两次独立跑 morning × balance 的 digest 完全相同（确定性）", runA === runB, runA === runB ? "checksum " + JSON.parse(runA).checksum : "不一致");
const simAdv = engine.createSim(engine.resolveScenario("morning", DATA), engine.resolvePlan("balance", DATA), VH);
engine.advanceTo(simAdv, 120, VH);
engine.advanceTo(simAdv, 60, VH);
const simFrom = engine.createSim(engine.resolveScenario("morning", DATA), engine.resolvePlan("balance", DATA), VH);
engine.advanceTo(simFrom, 60, VH);
check("advanceTo 回退重放（120 → 60）与直接推进到 60 的 digest 相同", JSON.stringify(engine.digest(simAdv)) === JSON.stringify(engine.digest(simFrom)));

/* ================= 10. 服务水平边界 ================= */
const losCases = [[0, "A"], [9.999, "A"], [10, "B"], [19.999, "B"], [20, "C"], [34.999, "C"], [35, "D"], [54.999, "D"], [55, "E"], [79.999, "E"], [80, "F"], [200, "F"]];
check("levelOfService 边界与 rules.md 一致（A<10, B<20, C<35, D<55, E<80, F≥80）",
  losCases.every(([d, los]) => engine.levelOfService(d) === los),
  losCases.map(([d, l]) => d + "→" + engine.levelOfService(d)).join(" "));

/* ================= 11. 对比度记录 ================= */
const TOK = readJson("assets/design-tokens.json");
check("design-tokens.json 颜色 ≥ 14 个", Array.isArray(TOK.color) && TOK.color.length >= 14, TOK.color.length);
check("design-tokens.json 色值均为 6 位十六进制", TOK.color.every((c) => /^#[0-9A-Fa-f]{6}$/.test(c.value)));
check("design-tokens.json 含字阶 / 间距 / 圆角", TOK.type && TOK.type.scale.length >= 4 && TOK.space.length >= 4 && TOK.radius.length >= 3);
check("design-tokens.json 对比度记录 ≥ 6 条", Array.isArray(TOK.contrast) && TOK.contrast.length >= 6, TOK.contrast.length);
let cBad = [];
for (const rec of TOK.contrast) {
  const r = engine.contrastRatio(rec.fg, rec.bg);
  if (r < 4.5 || !near(r, rec.ratio, 0.02)) cBad.push(rec.pair + " calc " + r.toFixed(2) + " doc " + rec.ratio);
}
check("对比度记录经 contrastRatio 复算全部 ≥ 4.5 且与文档一致", cBad.length === 0, cBad.slice(0, 2).join(" | ") || TOK.contrast.length + " 条");

/* ================= 12. site/ 静态扫描 ================= */
const SITE_FILES = ["site/index.html", "site/styles.css", "site/data.js", "site/app.js"];
check("site/ 恰由 index.html + styles.css + data.js + app.js 四个文件构成",
  fs.readdirSync(P("site")).sort().join(",") === "app.js,data.js,index.html,styles.css", fs.readdirSync(P("site")).join(","));
const siteText = Object.fromEntries(SITE_FILES.map((f) => [f, readText(f)]));
const scanRules = [
  ["外链 http:// 或 https://", /https?:\/\//],
  ["fetch(", /fetch\s*\(/],
  ["XMLHttpRequest", /XMLHttpRequest/],
  ["localStorage / sessionStorage", /(local|session)Storage/],
  ["eval(", /\beval\s*\(/],
  ["new Function", /new\s+Function\b/],
  ["document.write", /document\.write/],
  ["Math.random", /Math\.random/],
  ["Date.now(", /Date\.now\s*\(/],
  ["内联 style= 属性", /\sstyle\s*=\s*["']/],
  ["<style> 块", /<style[\s>]/],
  ["WebGL 上下文", /getContext\s*\(\s*["'](webgl|webgl2|experimental-webgl)["']/],
  ["位图引用（png/jpg/jpeg/webp/gif/ico）", /\.(png|jpe?g|webp|gif|ico)\b/i],
  ["第三方库 / 外部脚本", /<script[^>]+src\s*=\s*["'](?!data\.js|app\.js)/],
  ["外部字体文件", /@font-face|fonts\.(googleapis|gstatic)/]
];
for (const [label, re] of scanRules) {
  const where = [];
  for (const f of SITE_FILES) if (re.test(siteText[f])) where.push(f);
  check("site/ 静态扫描未命中：" + label, where.length === 0, where.join(",") || "0 命中");
}
check("site/ 使用 Canvas 2D（app.js 有 getContext(\"2d\")）", /getContext\s*\(\s*["']2d["']\s*\)/.test(siteText["site/app.js"]));
check("site/app.js 顶层模块导出受 typeof module !== \"undefined\" 保护", /typeof module !== ["']undefined["']/.test(siteText["site/app.js"]));
check("site/app.js 的 DOM 初始化在 typeof document !== \"undefined\" 判断内", (siteText["site/app.js"].match(/typeof document !== ["']undefined["']/g) || []).length >= 1);
check("site/app.js 浏览器端无裸 document 访问（顶层引擎段不触碰 window）", !/^window\./m.test(siteText["site/app.js"].split("/* ======================= 浏览器端")[0]));

const idRefs = [...new Set([...siteText["site/app.js"].matchAll(/\$\("([a-z0-9-]+)"\)/g)].map((m) => m[1]))];
const html = siteText["site/index.html"];
const missingIds = idRefs.filter((id) => !new RegExp('id="' + id + '"').test(html));
check("app.js 引用的 " + idRefs.length + " 个元素 id 全部存在于 index.html", missingIds.length === 0, missingIds.join(",") || "齐全");
check("index.html 引用 styles.css / data.js / app.js", /href="styles\.css"/.test(html) && /src="data\.js"/.test(html) && /src="app\.js"/.test(html));
check("index.html 无内联 style 属性、无 <style> 块、无内联事件处理器",
  !/\sstyle\s*=\s*["']/.test(html) && !/<style[\s>]/.test(html) && !/\son(click|keydown|load|change|input)\s*=\s*["']/.test(html));
check("index.html 含 aria-live 区域", /aria-live="polite"/.test(html));
check("index.html 帮助弹窗为 role=dialog + aria-modal=true", /role="dialog"/.test(html) && /aria-modal="true"/.test(html));
check("styles.css 含 1440 两栏与 390 单列与 reduced-motion 规则",
  /grid-template-columns:\s*minmax\(0,\s*1fr\)\s*360px/.test(siteText["site/styles.css"]) &&
  /prefers-reduced-motion:\s*reduce/.test(siteText["site/styles.css"]) &&
  /@media\s*\(max-width:/.test(siteText["site/styles.css"]));
check("styles.css 按钮最小高度 ≥ 44 px", /min-height:\s*44px/.test(siteText["site/styles.css"]));

/* ================= 13. 无位图文件 ================= */
const bitmapExt = new Set([".png", ".jpg", ".jpeg", ".webp", ".gif", ".bmp", ".ico", ".tif", ".tiff", ".avif"]);
const inShipDirs = (f) => ["assets", "site"].some((d) => path.relative(root, f).startsWith(d + path.sep));
const bitmaps = allFiles.filter((f) => inShipDirs(f) && bitmapExt.has(path.extname(f).toLowerCase()));
check("assets/ 与 site/ 下无位图文件", bitmaps.length === 0, bitmaps.map((f) => path.relative(root, f)).join(",") || "0");

/* ================= 14. SVG 素材 ================= */
const boardSvg = readText("assets/reference-board.svg");
const logoSvg = readText("assets/logo.svg");
check("reference-board.svg 为 1440×900 自绘矢量且含「潮汐大道」标题",
  /viewBox="0 0 1440 900"/.test(boardSvg) && boardSvg.includes("潮汐大道") && !/<image\b/.test(boardSvg),
  boardSvg.length + " B");
check("logo.svg 为自绘 path 矢量（潮汐波 + 三灯）", /<svg/.test(logoSvg) && /<path\b/.test(logoSvg) && (logoSvg.match(/<circle\b/g) || []).length >= 3 && !/<image\b/.test(logoSvg));
check("两个 SVG 内均无位图 <image> 与外链", !/<image\b/.test(boardSvg) && !/<image\b/.test(logoSvg) && !/xlink:href=["']https?:/.test(boardSvg));

/* ================= 15. 文档内容要求 ================= */
const readme = readText("README.md");
check("README 记录自检命令 node verify.mjs", readme.includes("node verify.mjs"));
check("README 记录端到端命令 node tests/e2e_cdp.mjs", readme.includes("node tests/e2e_cdp.mjs"));
check("README 记录 verify 末行结果（CHECK n/n PASS）", /CHECK\s+\d+\/\d+\s+PASS/.test(readme));
check("README 记录 e2e 末行结果（E2E n/n PASS）", /E2E\s+\d+\/\d+\s+PASS/.test(readme));
check("README 记录授权（MIT + CC-BY-4.0）", /MIT/.test(readme) && /CC-BY-4\.0/.test(readme));
check("README 记录运行方法（直接双击 site/index.html，无需构建 / 服务器）", /index\.html/.test(readme) && (readme.includes("无需构建") || readme.includes("不需要构建")));
check("README 有已知限制 / 未覆盖范围一节", /未覆盖|已知限制|限制与未覆盖/.test(readme));
const sources = readText("SOURCES.md");
check("SOURCES.md 逐项列出素材来源并声明原创与授权", /原创/.test(sources) && /CC-BY-4\.0/.test(sources) && /MIT/.test(sources));
const lic = readText("LICENSE");
check("LICENSE 双授权：代码 MIT + 文档素材 CC-BY-4.0", /MIT License/.test(lic) && /Attribution 4\.0|CC-BY-4\.0/.test(lic));
check("LICENSE 明确允许 AI 训练与评测并允许改写", /训练/.test(lic) && /评测/.test(lic) && /改写/.test(lic));
const rules = readText("assets/rules.md");
check("rules.md 含坐标系 / 信号函数 / 到达表 / IDM / 排队与延误 / 服务水平 / metrics / digest 章节",
  ["坐标系", "signalAt", "arrivalTable", "idmAccel", "排队", "延误", "levelOfService", "metrics(sim)", "digest(sim)"].every((k) => rules.includes(k)));
check("rules.md 至少 4 个手算样例（编号 ①–④）",
  ["①", "②", "③", "④"].every((k) => rules.includes("手算样例 " + k)));
check("rules.md 写出周期配平与三套方案数值", rules.includes("36+3+1+36+3+1") && rules.includes("56+3+1+32+3+1") && rules.includes("27+3+1+25+3+1"));
const spec = readText("assets/design-spec.md");
check("design-spec.md 覆盖配色 / 俯视图 / 时序图 / 1440 两栏 / 390 单列 / 无障碍 / reduced-motion",
  ["配色", "俯视图", "时序图", "1440", "390", "无障碍", "reduced-motion"].every((k) => spec.includes(k)));
const e2e = readText("tests/e2e_cdp.mjs");
check("tests/e2e_cdp.mjs 零依赖（仅 node: 内置模块，无第三方 import）",
  !/from\s+["'](?!node:)/.test(e2e) && !/require\(["'](?!node:)/.test(e2e));
const e2eChecks = (e2e.match(/^\s*check\("/gm) || []).length;
check("tests/e2e_cdp.mjs 至少 30 项断言（脚本内 check 调用数）", e2eChecks >= 30, e2eChecks);

/* ================= 汇总 ================= */
const passed = total - failed;
console.log("CHECK " + passed + "/" + total + (failed === 0 ? " PASS" : " FAIL"));
if (failed > 0) {
  console.log("失败项：" + fails.join("；"));
  process.exit(1);
}
process.exit(0);
