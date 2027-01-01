#!/usr/bin/env node
/* 自检脚本：node verify.mjs
 * 检查四部分文件、rubric 分组、场景数据、worked 复算（容差 1e-4）、静态扫描与页面引用。
 */
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const root = path.dirname(fileURLToPath(import.meta.url));
const require = createRequire(import.meta.url);

let total = 0;
let failed = 0;
const fails = [];
function check(name, cond, detail) {
  total += 1;
  if (cond) {
    console.log("ok   " + name + (detail !== undefined ? "  → " + detail : ""));
  } else {
    failed += 1;
    fails.push(name + (detail !== undefined ? "  → " + detail : ""));
    console.log("FAIL " + name + (detail !== undefined ? "  → " + detail : ""));
  }
}
const read = (rel) => fs.readFileSync(path.join(root, rel), "utf8");
const exists = (rel) => fs.existsSync(path.join(root, rel));
const size = (rel) => fs.statSync(path.join(root, rel)).size;
const near = (a, b, tol = 1e-4) => Math.abs(a - b) <= tol;
const TOL = 1e-4;

/* ---------- 1. 文件 ---------- */
const required = [
  "brief.md", "rubric.md", "README.md", "SOURCES.md", "LICENSE", "verify.mjs",
  "assets/scenes.json", "assets/design-tokens.json", "assets/rules.md", "assets/design-spec.md",
  "assets/reference-board.svg", "assets/logo.svg", "assets/worked.json",
  "inkland/index.html", "inkland/styles.css", "inkland/app.js", "inkland/data.js"
];
for (const rel of required) {
  check("文件存在且非空 " + rel, exists(rel) && size(rel) > 100, exists(rel) ? size(rel) + " bytes" : "缺失");
}

/* ---------- 2. rubric ---------- */
const rubric = read("rubric.md");
const items = [...rubric.matchAll(/^###\s+([VFQ]\d+)【(视觉|功能|定量)】/gm)].map((m) => ({ id: m[1], cat: m[2] }));
const countCat = (c) => items.filter((i) => i.cat === c).length;
check("rubric 恰 14 条", items.length === 14, items.length);
check("rubric 视觉 4 条", countCat("视觉") === 4, countCat("视觉"));
check("rubric 功能 6 条", countCat("功能") === 6, countCat("功能"));
check("rubric 定量 4 条", countCat("定量") === 4, countCat("定量"));
const rubricBlocks = rubric.split(/^###\s+/m).slice(1).filter((b) => /^[VFQ]\d+【/.test(b));
check("rubric 每条都写判定方法", rubricBlocks.every((b) => b.includes("**判定**") && b.includes("**验证方法**")), rubricBlocks.length + " 条");
check("rubric 编号覆盖 V1–V4 F1–F6 Q1–Q4",
  ["V1", "V2", "V3", "V4", "F1", "F2", "F3", "F4", "F5", "F6", "Q1", "Q2", "Q3", "Q4"].every((id) => items.some((i) => i.id === id)));

/* ---------- 3. scenes.json ---------- */
const scenes = JSON.parse(read("assets/scenes.json"));
const tokens = JSON.parse(read("assets/design-tokens.json"));
const worked = JSON.parse(read("assets/worked.json"));
const engine = require(path.join(root, "inkland", "app.js"));

const SHAPE_IDS = ["ridge", "fall", "plum", "drift"];
const TONES = ["jiao", "nong", "zhong", "dan", "qing", "zhu"];
check("形态恰 4 个", scenes.shapes.length === 4, scenes.shapes.length);
check("形态 id 为 ridge / fall / plum / drift", SHAPE_IDS.every((id) => scenes.shapes.some((s) => s.id === id)) && scenes.shapes.every((s) => SHAPE_IDS.includes(s.id)));
let mixOk = true, boundsOk = true, shapeFieldsOk = true;
for (const s of scenes.shapes) {
  for (const k of ["id", "name", "desc", "toneMix", "bounds", "params"]) if (!(k in s)) shapeFieldsOk = false;
  const sum = TONES.reduce((a, k) => a + (s.toneMix[k] || 0), 0);
  if (!near(sum, 1, 1e-9)) { mixOk = false; }
  if (!TONES.every((k) => (s.toneMix[k] || 0) >= 0)) mixOk = false;
  for (const axis of ["x", "y", "z"]) {
    const b = s.bounds[axis];
    if (!Array.isArray(b) || b.length !== 2 || !b.every(Number.isFinite) || !(b[1] > b[0])) boundsOk = false;
  }
}
check("形态字段齐全", shapeFieldsOk);
check("toneMix 六项非负且和为 1", mixOk, scenes.shapes.map((s) => TONES.reduce((a, k) => a + s.toneMix[k], 0).toFixed(6)).join(","));
check("bounds 为有限且递增的三轴区间", boundsOk);

let inBounds = true;
const boundsProblems = [];
for (const s of scenes.shapes) {
  for (let i = 0; i < 4000; i++) {
    const idx = Math.floor((i * 9973) % 20000);
    const p = engine.shapeTarget(s.id, idx, 20000, scenes);
    if (!p.every(Number.isFinite)) { inBounds = false; boundsProblems.push(s.id + " NaN@" + idx); break; }
    if (p[0] < s.bounds.x[0] || p[0] > s.bounds.x[1] || p[1] < s.bounds.y[0] || p[1] > s.bounds.y[1] || p[2] < s.bounds.z[0] || p[2] > s.bounds.z[1]) {
      inBounds = false; boundsProblems.push(s.id + "@" + idx + " " + p.map((v) => v.toFixed(2)).join(",")); break;
    }
  }
}
check("形态生成器输出全部落在各自 bounds 内（每形态抽查 4000 颗）", inBounds, boundsProblems.join("; ") || "4 形态 16000 颗");

check("色板恰 3 套", scenes.palettes.length === 3, scenes.palettes.length);
check("色板 id 为 mo / dai / zhe", ["mo", "dai", "zhe"].every((id) => scenes.palettes.some((p) => p.id === id)));
let palOk = true;
for (const p of scenes.palettes) {
  if (!/^#[0-9A-Fa-f]{6}$/.test(p.paper || "")) palOk = false;
  for (const k of TONES) if (!/^#[0-9A-Fa-f]{6}$/.test((p.colors || {})[k] || "")) palOk = false;
}
check("每套色板 6 色 + paper 为合法 hex", palOk);
check("色板各有 6 档颜色", scenes.palettes.every((p) => TONES.every((k) => typeof p.colors[k] === "string")));

const beats = scenes.sequence.beats;
check("展演节拍 ≥ 8", beats.length >= 8, beats.length);
check("展演总时长 ≥ 64 秒", scenes.sequence.duration >= 64, scenes.sequence.duration);
check("节拍 t 严格递增", beats.every((b, i) => i === 0 || b.t > beats[i - 1].t), beats.map((b) => b.t).join(","));
check("节拍 t 不超出总时长", beats.every((b) => b.t >= 0 && b.t <= scenes.sequence.duration));
check("节拍字段齐全（shape / palette / camera / flow）", beats.every((b) =>
  SHAPE_IDS.includes(b.shape) && scenes.palettes.some((p) => p.id === b.palette) &&
  b.camera && Number.isFinite(b.camera.yaw) && Number.isFinite(b.camera.pitch) && Number.isFinite(b.camera.dist) && Number.isFinite(b.flow)));
check("节拍中 4 形态 3 色板都出现过",
  SHAPE_IDS.every((id) => beats.some((b) => b.shape === id)) && ["mo", "dai", "zhe"].every((id) => beats.some((b) => b.palette === id)));

const sim = scenes.sim;
check("粒子档位为 6000 / 12000 / 20000", JSON.stringify(sim.tiers) === JSON.stringify([6000, 12000, 20000]), JSON.stringify(sim.tiers));
check("默认档位 12000", sim.defaultTier === 12000);
check("dt = 1/60", near(sim.dt, 1 / 60, 1e-12), sim.dt);
check("物理参数为正数", ["stiffness", "damping", "flowAmp", "pointerRadius", "pointerStrength"].every((k) => sim[k] > 0));
check("toneStyle 覆盖 6 档", TONES.every((k) => scenes.toneStyle[k] && scenes.toneStyle[k].size > 0 && scenes.toneStyle[k].alpha > 0));

/* ---------- 4. 引擎导出面 ---------- */
for (const fn of ["mulberry32", "toneColor", "toneOf", "shapeTarget", "inkToneOf", "createSim", "stepSim", "advance", "digest", "flowAt", "pointerForce", "perspective", "lookAt", "projectPoint", "orbitCamera", "timelineAt", "easeValue"]) {
  check("导出函数 " + fn, typeof engine[fn] === "function");
}
check("mulberry32 确定性", engine.mulberry32(42)() === engine.mulberry32(42)() && engine.mulberry32(42)() !== engine.mulberry32(43)());
check("easeValue 为 smoothstep", near(engine.easeValue(0.25), 0.15625) && near(engine.easeValue(0.5), 0.5) && near(engine.easeValue(0.75), 0.84375));
check("toneColor 返回色板 hex", engine.toneColor(scenes, "mo", "jiao") === "#14110F" && engine.toneColor(scenes, "dai", "zhu") === "#A8402F" && engine.toneColor(scenes, "zhe", "qing") === "#D8C2A4");
check("toneOf 与 toneColor 等价", engine.toneOf("mo", "qing", scenes) === engine.toneColor(scenes, "mo", "qing"));

/* ---------- 5. worked.json 复算 ---------- */
check("worked 标注容差 ≤ 1e-4", worked.tolerance <= TOL, worked.tolerance);
check("worked digests 覆盖 4 形态", worked.digests.length === 4 && SHAPE_IDS.every((id) => worked.digests.some((d) => d.shape === id)));
let digOk = true; const digProblems = [];
for (const dg of worked.digests) {
  const n = dg.count;
  const simu = engine.createSim(dg.shape, n, scenes, dg.seed);
  let stepDone = 0;
  for (const st of dg.states) {
    if (st.step > stepDone) {
      engine.advance(simu, dg.shape, n, scenes, scenes.sim, st.step - stepDone, null);
      stepDone = st.step;
    }
    const d = engine.digest(simu);
    for (let k = 0; k < 3; k++) if (!near(d.centroid[k], st.centroid[k], TOL)) { digOk = false; digProblems.push(dg.shape + "@" + st.step + " centroid" + k); }
    for (const k of ["Ixx", "Iyy", "Izz", "Ixy", "Ixz", "Iyz"]) if (!near(d.inertia[k], st.inertia[k], TOL)) { digOk = false; digProblems.push(dg.shape + "@" + st.step + " " + k); }
    if (!near(d.speedSum, st.speedSum, TOL)) { digOk = false; digProblems.push(dg.shape + "@" + st.step + " speedSum"); }
    if (!near(d.checksum, st.checksum, TOL)) { digOk = false; digProblems.push(dg.shape + "@" + st.step + " checksum"); }
  }
}
check("worked digests 全部复算一致（0 / 60 / 120 步）", digOk, digProblems.slice(0, 3).join("; ") || worked.digests.length * 3 + " 组");
check("digest 含 0 / 60 / 120 三步", worked.digests.every((d) => d.states.map((s) => s.step).join(",") === "0,60,120"));
check("第 0 步速度和为 0、后续步 > 0", worked.digests.every((d) => d.states[0].speedSum === 0 && d.states[1].speedSum > 0 && d.states[2].speedSum > 0));
const ridge0 = worked.digests.find((d) => d.shape === "ridge").states[0];
check("ridge 第 0 步 digest 手算核对", near(ridge0.centroid[0], -0.116709, TOL) && near(ridge0.centroid[1], 0.317263, TOL) && near(ridge0.checksum, 94869.536873, TOL), ridge0.centroid.join(",") + " / " + ridge0.checksum);

check("worked 投影相机状态 ≥ 6 个", worked.projections.length >= 6, worked.projections.length);
let projOk = true, projCount = 0, invisible = 0; const projProblems = [];
for (const blk of worked.projections) {
  const tl = engine.timelineAt(scenes.sequence, blk.t);
  const cam = engine.orbitCamera(Object.assign({}, tl.camera));
  for (const pt of blk.points) {
    projCount += 1;
    const got = engine.projectPoint(cam, pt.world, 1440, 900);
    if (!near(got.sx, pt.sx, TOL) || !near(got.sy, pt.sy, TOL) || !near(got.depth, pt.depth, TOL) || got.visible !== pt.visible) {
      projOk = false;
      projProblems.push("t=" + blk.t + " " + pt.world.join(",") + " got " + JSON.stringify(got) + " exp " + JSON.stringify(pt));
    }
    if (!pt.visible) invisible += 1;
  }
}
check("worked 投影全部复算一致（1440×900）", projOk, projProblems.slice(0, 2).join("; ") || projCount + " 条投影");
check("投影含 visible=false 的条目（相机背后 / 画面外）", invisible > 0, invisible + " 条");
const p0 = worked.projections.find((b) => b.t === 0).points.find((p) => p.world.join(",") === "0,0,0");
check("t=0 原点投影落在画面正中", near(p0.sx, 720, TOL) && near(p0.sy, 450, TOL) && near(p0.depth, 26, TOL) && p0.visible === true, p0.sx + "," + p0.sy);

check("worked 指针力样例 ≥ 6 个", worked.pointerForces.length >= 6, worked.pointerForces.length);
let pfOk = true; const pfProblems = [];
let hasAttract = false, hasRepel = false, hasZero = false, hasBoundary = false;
for (const pf of worked.pointerForces) {
  const got = engine.pointerForce(pf.particle, pf.pointer);
  for (let k = 0; k < 3; k++) if (!near(got[k], pf.expected[k], TOL)) { pfOk = false; pfProblems.push(pf.note.slice(0, 12) + " k" + k + " " + got[k] + " vs " + pf.expected[k]); }
  if (pf.pointer.mode === "attract") hasAttract = true; else hasRepel = true;
  const d = Math.sqrt(pf.particle.reduce((a, v, i) => a + (v - [pf.pointer.x, pf.pointer.y, pf.pointer.z][i]) ** 2, 0));
  if (pf.expected.every((v) => v === 0)) hasZero = true;
  if (Math.abs(d - pf.pointer.radius) < 1e-9) hasBoundary = true;
}
check("worked 指针力全部复算一致", pfOk, pfProblems.join("; ") || worked.pointerForces.length + " 个样例");
check("指针力样例含吸引 / 排斥 / 零向量 / r = R 边界", hasAttract && hasRepel && hasZero && hasBoundary);

check("worked 节拍样例 ≥ 6 个", worked.timeline.length >= 6, worked.timeline.length);
let tlOk = true, hasBetween = false, hasBeat = false; const tlProblems = [];
for (const s of worked.timeline) {
  const got = engine.timelineAt(scenes.sequence, s.t);
  if (got.beatIndex !== s.beatIndex || got.shape !== s.shape || got.palette !== s.palette || got.done !== s.done) { tlOk = false; tlProblems.push("t=" + s.t + " meta"); }
  for (const k of ["yaw", "pitch", "dist"]) if (!near(got.camera[k], s.camera[k], TOL)) { tlOk = false; tlProblems.push("t=" + s.t + " cam." + k + " " + got.camera[k] + " vs " + s.camera[k]); }
  if (!near(got.flow, s.flow, TOL)) { tlOk = false; tlProblems.push("t=" + s.t + " flow"); }
  if (!near(got.progress, s.progress, TOL)) { tlOk = false; tlProblems.push("t=" + s.t + " progress"); }
  if (!near(got.eased, s.eased, TOL)) { tlOk = false; tlProblems.push("t=" + s.t + " eased"); }
  if (beats.some((b) => near(b.t, s.t))) hasBeat = true; else hasBetween = true;
}
check("worked 节拍样例全部复算一致", tlOk, tlProblems.slice(0, 3).join("; ") || worked.timeline.length + " 个时间点");
check("节拍样例同时含节拍点与节拍之间", hasBeat && hasBetween);
const t12 = worked.timeline.find((s) => s.t === 12);
check("t=12 插值手算核对", t12.beatIndex === 1 && near(t12.camera.yaw, 11, TOL) && near(t12.camera.pitch, 14, TOL) && near(t12.camera.dist, 26.5, TOL) && near(t12.flow, 0.9, TOL));
const tEnd = worked.timeline.find((s) => s.t === scenes.sequence.duration);
check("末尾时间点 done=true 且取最后一拍", tEnd.done === true && tEnd.beatIndex === beats.length - 1 && near(tEnd.progress, 1, TOL));

check("worked 墨色分档覆盖 4 形态", worked.toneCounts.length === 4 && SHAPE_IDS.every((id) => worked.toneCounts.some((t) => t.shape === id)));
let toneOk = true; const toneProblems = [];
for (const tc of worked.toneCounts) {
  const sh = scenes.shapes.find((s) => s.id === tc.shape);
  const counts = {}; TONES.forEach((k) => { counts[k] = 0; });
  for (let i = 0; i < tc.count; i++) counts[engine.inkToneOf(tc.shape, i, tc.count, scenes)] += 1;
  for (const k of TONES) {
    if (counts[k] !== tc.counts[k]) { toneOk = false; toneProblems.push(tc.shape + "." + k + " " + counts[k] + " vs " + tc.counts[k]); }
    if (Math.abs(counts[k] - sh.toneMix[k] * tc.count) > 1 + 1e-9) { toneOk = false; toneProblems.push(tc.shape + "." + k + " 与 toneMix 误差 > 1"); }
  }
  const total = TONES.reduce((a, k) => a + counts[k], 0);
  if (total !== tc.count) { toneOk = false; toneProblems.push(tc.shape + " 总数 " + total); }
}
check("worked 墨色分档计数与 toneMix 一致（误差 ≤ 1 颗）", toneOk, toneProblems.join("; ") || worked.toneCounts.length + " 形态 × 600 颗");
check("形状生成确定性（重复调用同值）", (() => {
  const a = engine.shapeTarget("plum", 123, 6000, scenes);
  const b = engine.shapeTarget("plum", 123, 6000, scenes);
  return a[0] === b[0] && a[1] === b[1] && a[2] === b[2];
})());
check("createSim 确定性（同种子同初值）", (() => {
  const a = engine.createSim("fall", 240, scenes, 7);
  const b = engine.createSim("fall", 240, scenes, 7);
  let same = true;
  for (let i = 0; i < 720; i++) if (a.p[i] !== b.p[i]) { same = false; break; }
  return same && a.p.some((v, i) => i < 3 && Math.abs(v - engine.shapeTarget("fall", i, 240, scenes)[i]) < 1);
})());

/* ---------- 6. 静态扫描 ---------- */
const siteFiles = ["inkland/index.html", "inkland/styles.css", "inkland/app.js", "inkland/data.js"];
const scan = [
  [/https?:\/\//, "http(s):// 外链"],
  [/\bfetch\s*\(/, "fetch("],
  [/XMLHttpRequest/, "XMLHttpRequest"],
  [/localStorage/, "localStorage"],
  [/sessionStorage/, "sessionStorage"],
  [/eval\s*\(/, "eval("],
  [/new\s+Function\s*\(/, "new Function"],
  [/document\.write/, "document.write"],
  [/Math\.random/, "Math.random"],
  [/Date\.now\s*\(/, "Date.now("],
  [/three\.js|THREE\.|pixi/i, "第三方 3D / 渲染库"]
];
for (const rel of siteFiles) {
  const text = read(rel);
  for (const [re, label] of scan) check("静态扫描 " + rel + " 无 " + label, !re.test(text));
}
const html = read("inkland/index.html");
const cssText = read("inkland/styles.css");
const appJs = read("inkland/app.js");
check("HTML 无内联 style= 属性", !/\sstyle\s*=/.test(html));
check("HTML 无 <style> 块", !/<style[\s>]/i.test(html));
check("CSS 无 @import 与外链 url", !/@import/.test(cssText) && !/url\(\s*['"]?https?:/.test(cssText));
check("CSS 含 1440 两栏与 390 单列断点", /1100px/.test(cssText) && /640px/.test(cssText));
check("CSS 含 prefers-reduced-motion", /prefers-reduced-motion/.test(cssText));
check("HTML 含 WebGL 不可用提示块 gl-fallback", /id="gl-fallback"/.test(html) && /WebGL/.test(html));
check("HTML 含 aria-live 区域", /aria-live="polite"/.test(html));
check("HTML 含帮助弹窗 role=dialog", /role="dialog"[^>]*aria-modal="true"/.test(html));
check("index.html 引用 data.js 与 app.js", /src="data\.js"/.test(html) && /src="app\.js"/.test(html));
const refs = [...html.matchAll(/(?:src|href)="([^"]+)"/g)].map((m) => m[1]).filter((r) => !r.startsWith("#"));
check("index.html 引用的本地资源都存在", refs.every((r) => exists("inkland/" + r)), refs.join(","));

const domIds = new Set([...html.matchAll(/id="([^"]+)"/g)].map((m) => m[1]));
const usedIds = [...appJs.matchAll(/\$\("([^"]+)"\)/g)].map((m) => m[1]);
const missingIds = [...new Set(usedIds)].filter((id) => !domIds.has(id));
check("app.js 引用的元素 id 都在 index.html 中", missingIds.length === 0, usedIds.length + " 个引用" + (missingIds.length ? "，缺 " + missingIds.join(",") : ""));
const bindIds = [...appJs.matchAll(/bind\("([^"]+)"/g)].map((m) => m[1]).filter((id) => !id.endsWith("-"));
check("bind 的按钮 id 都在 index.html 中", bindIds.every((id) => domIds.has(id)), bindIds.length + " 个");
const dynBtnIds = [["btn-shape-", ["ridge", "fall", "plum", "drift"]], ["btn-pal-", ["mo", "dai", "zhe"]], ["btn-tier-", [6000, 12000, 20000]]].flatMap((pair) => pair[1].map((x) => pair[0] + x));
check("形态 / 色板 / 档位按钮 id 都在 index.html 中", dynBtnIds.every((id) => domIds.has(id)), dynBtnIds.length + " 个");
const shapeBtnIds = (appJs.match(/"btn-shape-" \+ id/g) || []).length;
check("形态 / 色板 / 档位按钮 id 前缀已定义", /btn-shape-/.test(html) && /btn-pal-/.test(html) && /btn-tier-/.test(html) && shapeBtnIds > 0);
check("app.js 有 module.exports 与 document 守卫", /if\s*\(typeof module !== "undefined" && module\.exports\)/.test(appJs) && /if\s*\(typeof document !== "undefined"\)/.test(appJs));
check("只用原生 WebGL 上下文", /getContext\("webgl"/.test(appJs) && /experimental-webgl/.test(appJs));
check("点精灵着色器用 gl_PointCoord 软圆点", /gl_PointCoord/.test(appJs) && /gl_PointSize/.test(appJs) && /smoothstep/.test(appJs) && /gl\.blendFunc/.test(appJs) && /gl\.DEPTH_TEST/.test(appJs));
check("不使用位图贴图（无 createTexture / texImage2D）", !/createTexture|texImage2D/.test(appJs));

let bitmapFiles = [];
const walk = (dir) => {
  for (const name of fs.readdirSync(path.join(root, dir))) {
    const rel = dir ? dir + "/" + name : name;
    const st = fs.statSync(path.join(root, rel));
    if (st.isDirectory()) walk(rel);
    else if (/\.(png|jpe?g|webp|gif|bmp|ico)$/i.test(name)) bitmapFiles.push(rel);
  }
};
walk("assets");
walk("inkland");
check("assets/ 与 inkland/ 全目录无位图文件（screenshots/ 为归档截图，不在此列）", bitmapFiles.length === 0, bitmapFiles.join(",") || "0 个");

/* ---------- 7. data.js 与 scenes.json 全等 ---------- */
const dataCtx = {};
vm.createContext(dataCtx);
vm.runInContext(read("inkland/data.js"), dataCtx);
check("data.js 的 INK_SCENES 与 scenes.json 全等", JSON.stringify(dataCtx.INK_SCENES) === JSON.stringify(scenes));

/* ---------- 8. 代币与文档 ---------- */
check("design-tokens ≥ 14 色", Object.keys(tokens.colors || {}).length >= 14, Object.keys(tokens.colors || {}).length);
check("design-tokens 含 type / space / radius", !!(tokens.type && tokens.space && tokens.radius));
check("design-tokens 对比度记录 ≥ 6 条且全部达标", (tokens.contrast || []).length >= 6 && tokens.contrast.every((c) => c.ratio >= c.need), (tokens.contrast || []).length + " 条");
check("CSS 使用 tokens 的主要色值", ["#f3efe6", "#14110f", "#b23a2e", "#1f3a44", "#e7dfce"].every((h) => cssText.toLowerCase().includes(h)));
check("色板 paper 与 tokens 的 paper 一致", scenes.palettes.some((p) => p.paper === tokens.colors.paper));

const boardText = read("assets/reference-board.svg").replace(/xmlns="[^"]*"/g, "");
check("reference-board.svg 为 1440×900 左右的原创矢量板", /<svg/.test(boardText) && /viewBox="0 0 1440 900"/.test(boardText) && /<circle/.test(boardText) && /墨岭/.test(boardText) && !/https?:\/\//.test(boardText), boardText.length + " 字符");
const logoText = read("assets/logo.svg").replace(/xmlns="[^"]*"/g, "");
check("logo.svg 自绘 path 且无外链", /<svg/.test(logoText) && /<path/.test(logoText) && /墨岭/.test(logoText) && !/https?:\/\//.test(logoText));

const brief = read("brief.md");
const rIds = [...brief.matchAll(/^\*\*R(\d+)\s·/gm)].map((m) => Number(m[1]));
check("brief 编号 R1–R12 齐全", rIds.length === 12 && rIds.every((n, i) => n === i + 1), rIds.join(","));
check("brief 有两轮结构", brief.includes("第一轮") && brief.includes("第二轮"));
const rules = read("assets/rules.md");
check("rules 含关键公式与记号", rules.includes("mulberry32") && rules.includes("pointerForce") && rules.includes("Ixx") && rules.includes("smoothstep") && rules.includes("toneMix") && rules.includes("手算样例"));
check("rules 至少 3 个手算样例", (rules.match(/^### 样例 /gm) || []).length >= 3, (rules.match(/^### 样例 /gm) || []).length + " 个");
const spec = read("assets/design-spec.md");
check("design-spec 含墨色五阶、点精灵、界面、无障碍", spec.includes("墨分五色") && spec.includes("gl_PointCoord") && spec.includes("1440") && spec.includes("prefers-reduced-motion"));

const lic = read("LICENSE");
check("LICENSE 声明 MIT 与 CC-BY-4.0 双授权", lic.includes("MIT") && lic.includes("CC-BY-4.0") && /train|训练/i.test(lic));
const sources = read("SOURCES.md");
check("SOURCES 逐项列出素材来源", ["scenes.json", "design-tokens.json", "rules.md", "design-spec.md", "reference-board.svg", "logo.svg", "worked.json", "app.js", "CC-BY-4.0", "MIT"].every((k) => sources.includes(k)));

const banned = ["TO" + "DO", "FIX" + "ME", "待" + "补", "占位" + "符", "PEND" + "ING", "未完" + "成"];
const textFiles = [];
const walkText = (dir) => {
  for (const name of fs.readdirSync(path.join(root, dir))) {
    const rel = dir ? dir + "/" + name : name;
    const st = fs.statSync(path.join(root, rel));
    if (st.isDirectory()) walkText(rel);
    else if (/\.(md|json|html|css|js|svg|mjs|txt)$/i.test(name) && rel !== "verify.mjs") textFiles.push(rel);
  }
};
walkText("");
const hits = [];
for (const rel of textFiles) {
  const text = read(rel);
  for (const w of banned) if (text.includes(w)) hits.push(rel + ":" + w);
}
check("全部文本文件无禁用词", hits.length === 0, hits.join(", ") || textFiles.length + " 个文件已扫");

const readme = read("README.md");
check("README 记录自检命令与结果行", readme.includes("node verify.mjs") && readme.includes("CHECK "));
check("README 含授权与未覆盖范围", readme.includes("MIT") && readme.includes("CC-BY-4.0") && readme.includes("未覆盖"));

/* ---------- 汇总 ---------- */
console.log("");
if (failed === 0) {
  console.log("CHECK " + total + "/" + total + " PASS");
  process.exit(0);
} else {
  console.log("CHECK " + (total - failed) + "/" + total + " FAIL");
  for (const f of fails) console.log("  - " + f);
  process.exit(1);
}
