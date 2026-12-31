#!/usr/bin/env node
/* 自检脚本：node verify.mjs
 * 检查四部分文件、rubric 分组、展品/展厅数据、worked 复算、静态扫描与页面引用。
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
const near = (a, b, tol = 1e-3) => Math.abs(a - b) <= tol;

/* ---------- 1. 四部分文件 ---------- */
const required = [
  "brief.md", "rubric.md", "README.md", "verify.mjs",
  "assets/exhibits.json", "assets/hall.json", "assets/design-tokens.json",
  "assets/design-spec.md", "assets/rules.md", "assets/brand-logo.svg", "assets/worked.json",
  "showcase/index.html", "showcase/styles.css", "showcase/app.js", "showcase/data.js"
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

/* ---------- 3. 数据 ---------- */
const exDoc = JSON.parse(read("assets/exhibits.json"));
const hall = JSON.parse(read("assets/hall.json"));
const tokens = JSON.parse(read("assets/design-tokens.json"));
const worked = JSON.parse(read("assets/worked.json"));
const exhibits = exDoc.exhibits;
const halls = hall.halls;
const engine = require(path.join(root, "showcase", "app.js"));
const W = 1440, H = 900;

check("展品 ≥ 10 件", exhibits.length >= 10, exhibits.length);
check("展厅 ≥ 3 个", halls.length >= 3, halls.length);
const hallIds = halls.map((h) => h.id);
const perHall = {}; hallIds.forEach((h) => { perHall[h] = 0; });
let exFieldsOk = true, exNumOk = true, exStyleOk = true;
for (const e of exhibits) {
  for (const k of ["id", "name", "hall", "position", "anchor", "color", "formula", "hardness", "origin", "desc"]) {
    if (!(k in e)) exFieldsOk = false;
  }
  if (!hallIds.includes(e.hall)) exFieldsOk = false;
  perHall[e.hall] = (perHall[e.hall] || 0) + 1;
  if (!Array.isArray(e.position) || e.position.length !== 3 || !Array.isArray(e.anchor) || e.anchor.length !== 3) exNumOk = false;
  else if (![...e.position, ...e.anchor].every((v) => Number.isFinite(v))) exNumOk = false;
  if (!/^#[0-9A-Fa-f]{6}$/.test(e.color)) exStyleOk = false;
  if (!(e.hardness >= 1 && e.hardness <= 10)) exStyleOk = false;
  if (!e.formula || !e.origin || !e.desc || !e.name) exStyleOk = false;
}
check("展品字段齐全且所属展厅存在", exFieldsOk);
check("position / anchor 为有限三元数组", exNumOk);
check("配色 / 硬度 / 文本字段合规范", exStyleOk);
check("每厅 ≥ 2 件展品", hallIds.every((h) => perHall[h] >= 2), JSON.stringify(perHall));
check("展品 id 唯一", new Set(exhibits.map((e) => e.id)).size === exhibits.length);

let posInHall = true;
const posProblems = [];
for (const e of exhibits) {
  const h = halls.find((x) => x.id === e.hall);
  if (!h) { posInHall = false; posProblems.push(e.id + " hall"); continue; }
  const b = h.bounds;
  for (const pair of [["position", e.position], ["anchor", e.anchor]]) {
    const p = pair[1];
    if (p[0] < b.xMin || p[0] > b.xMax || p[2] < b.zMin || p[2] > b.zMax) { posInHall = false; posProblems.push(e.id + " " + pair[0]); }
    if (p[1] <= 0 || p[1] > hall.wallHeight) { posInHall = false; posProblems.push(e.id + " " + pair[0] + " y"); }
  }
}
check("展品 position / anchor 落在所属展厅 bounds 内", posInHall, posProblems.join(", ") || exhibits.length + " 件");
check("anchor 高于 position（标注点在展品上方）", exhibits.every((e) => e.anchor[1] > e.position[1]));

/* hall.json */
let boundsOk = true;
for (const h of halls) {
  const b = h.bounds;
  if (!(b.xMax > b.xMin && b.zMax > b.zMin)) boundsOk = false;
  if (!h.floor || !h.wall || !h.ceiling || !h.accent || !h.name) boundsOk = false;
}
check("展厅 bounds 与配色字段完整", boundsOk);
check("门洞 4 个（两组连接）", hall.doors.length === 4 && hall.doors.every((d) => d.width > 0 && d.height > 0 && d.height < hall.wallHeight), hall.doors.length);
check("两条走廊带 walkBounds 与 openX", hall.corridors.length === 2 && hall.corridors.every((c) => c.walkBounds && c.openX === true));
const pedalIds = halls.flatMap((h) => h.pedestals.map((p) => p.exhibit));
check("展台覆盖全部展品且尺寸一致", pedalIds.length === exhibits.length && exhibits.every((e) => pedalIds.includes(e.id)), pedalIds.length + " 个展台");
check("展台尺寸 ≥ 1×1×1", halls.every((h) => h.pedestals.every((p) => p.w >= 1 && p.h >= 1 && p.d >= 1)));
check("相机初始状态字段齐全", ["pos", "yaw", "pitch", "fov", "near", "far"].every((k) => k in hall.camera) && Array.isArray(hall.camera.pos));
const wps = hall.tour.waypoints;
check("导览路点 ≥ 6", wps.length >= 6, wps.length);
check("导览总时长 ≥ 24 秒", hall.tour.duration >= 24, hall.tour.duration);
check("导览路点按 t 升序且不越界", wps.every((w, i) => (i === 0 || w.t > wps[i - 1].t) && w.t >= 0 && w.t <= hall.tour.duration) && near(wps[wps.length - 1].t, hall.tour.duration), wps.map((w) => w.t).join(","));
check("导览路点含 pos / yaw / pitch", wps.every((w) => Array.isArray(w.pos) && w.pos.length === 3 && Number.isFinite(w.yaw) && Number.isFinite(w.pitch)));
check("灯光含 day / night 两套参数", ["ambient", "ambientK", "dir", "dirColor", "dirK", "specK", "specPower", "lampK", "bg"].every((k) => k in hall.lights.day && k in hall.lights.night));
check("两套灯光参数明显不同", hall.lights.day.ambientK !== hall.lights.night.ambientK && hall.lights.day.specK !== hall.lights.night.specK && hall.lights.day.bg.join() !== hall.lights.night.bg.join());

/* ---------- 4. 引擎导出 ---------- */
for (const fn of ["perspective", "lookAt", "projectPoint", "tourCameraAt", "pickExhibit", "clampToHall", "easeValue", "mat4Multiply", "clampToWalkable", "moveStep", "projectAll", "lightFor"]) {
  check("导出函数 " + fn, typeof engine[fn] === "function");
}
const pm = engine.perspective(60, 1.6, 0.1, 80);
check("perspective(60,1.6,0.1,80) 关键元素", near(pm[0], 1.082532) && near(pm[5], 1.732051) && near(pm[10], -1.002503) && near(pm[11], -1) && near(pm[14], -0.20025), [pm[0], pm[5], pm[10], pm[11], pm[14]].map((v) => v.toFixed(6)).join(" "));
check("easeValue 为 smoothstep", near(engine.easeValue(0.25), 0.15625) && near(engine.easeValue(0.5), 0.5) && near(engine.easeValue(0.625), 0.683594));

/* ---------- 5. worked 复算 ---------- */
check("worked 相机状态 ≥ 6 个", worked.cameraStates.length >= 6, worked.cameraStates.length);
const ts = worked.cameraStates.map((c) => c.t);
check("worked 含路点之间的插值点", ts.some((t) => !wps.some((w) => near(w.t, t))), ts.join(","));
let camOk = true; const camProblems = [];
for (const cs of worked.cameraStates) {
  const got = engine.tourCameraAt(cs.t, hall.tour);
  for (let i = 0; i < 3; i++) if (!near(got.pos[i], cs.pos[i])) { camOk = false; camProblems.push("t=" + cs.t + " pos" + i); }
  if (!near(got.yaw, cs.yaw)) { camOk = false; camProblems.push("t=" + cs.t + " yaw"); }
  if (!near(got.pitch, cs.pitch)) { camOk = false; camProblems.push("t=" + cs.t + " pitch"); }
  if (got.segment !== cs.segment) { camOk = false; camProblems.push("t=" + cs.t + " segment"); }
}
check("worked cameraStates 与 tourCameraAt 一致", camOk, camProblems.slice(0, 4).join("; ") || worked.cameraStates.length + " 个状态");
const cs0 = engine.tourCameraAt(2.5, hall.tour);
check("t=2.5 插值手算核对", near(cs0.pos[0], -7.7656) && near(cs0.pos[2], -0.8203) && near(cs0.yaw, 77.6953) && near(cs0.pitch, -5.3672) && near(cs0.eased, 0.6836), cs0.pos.join(",") + " yaw " + cs0.yaw);

const projByT = {};
let projOk = true, projCount = 0;
const projProblems = [];
for (const block of worked.projections) {
  const cam = engine.tourCameraAt(block.t, hall.tour);
  for (const it of block.items) {
    projCount += 1;
    const ex = exhibits.find((e) => e.id === it.id);
    if (!ex) { projOk = false; projProblems.push("missing " + it.id); continue; }
    const got = engine.projectPoint(cam, ex.anchor, W, H);
    if (!near(got.sx, it.sx) || !near(got.sy, it.sy) || !near(got.depth, it.depth) || got.visible !== it.visible) {
      projOk = false;
      projProblems.push("t=" + block.t + " " + it.id + " got " + JSON.stringify(got) + " exp " + JSON.stringify(it));
    }
  }
  projByT[block.t] = engine.projectAll(cam, exhibits, W, H);
}
check("worked projections 全部复算一致（容差 1e-3）", projOk, projProblems.slice(0, 3).join("; ") || projCount + " 条投影");
check("projections 覆盖每个相机状态的全部 10 件展品", worked.projections.length === worked.cameraStates.length && worked.projections.every((b) => b.items.length === exhibits.length), worked.projections.length + " × " + exhibits.length);
check("t=0 投影手算核对 e03", near(worked.projections[0].items.find((i) => i.id === "e03").sx, 26.1253) && near(worked.projections[0].items.find((i) => i.id === "e03").sy, 292.7429) && worked.projections[0].items.find((i) => i.id === "e03").visible === true);
check("投影含 visible=false 的条目（背后 / 视野外）", worked.projections.some((b) => b.items.some((i) => i.visible === false)));

check("worked 拾取样例 ≥ 3 个", worked.pickSamples.length >= 3, worked.pickSamples.length);
let pickOk = true; const pickProblems = [];
let hasNull = false, hasHit = false;
for (const ps of worked.pickSamples) {
  const cam = engine.tourCameraAt(ps.t, hall.tour);
  const proj = engine.projectAll(cam, exhibits, W, H);
  const got = engine.pickExhibit(ps.point[0], ps.point[1], proj, ps.threshold);
  if (got !== ps.expected) { pickOk = false; pickProblems.push("t=" + ps.t + " " + ps.point.join(",") + " got " + got + " exp " + ps.expected); }
  if (ps.expected === null) hasNull = true; else hasHit = true;
}
check("worked pickSamples 全部复算一致", pickOk, pickProblems.join("; ") || worked.pickSamples.length + " 个样例");
check("拾取样例含命中与空白（null）", hasHit && hasNull);
check("拾取阈值与 hall.json 一致", worked.pickSamples.every((p) => p.threshold === hall.pick.threshold), hall.pick.threshold + "px");

const areas = halls.map((h) => h.bounds).concat(hall.corridors.map((c) => Object.assign({}, c.walkBounds, { openX: c.openX === true })));
check("worked 移动样例 ≥ 2 个", worked.moves.length >= 2, worked.moves.length);
let moveOk = true; const moveProblems = [];
for (const mv of worked.moves) {
  let p = mv.start.slice();
  for (let i = 0; i < mv.steps; i++) p = engine.moveStep(p, mv.keys, mv.yaw, mv.dt, mv.speed, areas, mv.margin);
  for (let i = 0; i < 3; i++) if (!near(p[i], mv.expected[i])) { moveOk = false; moveProblems.push(mv.name + " comp" + i + " got " + p[i] + " exp " + mv.expected[i]); }
}
check("worked moves 逐步复算一致（容差 1e-3）", moveOk, moveProblems.join("; ") || worked.moves.length + " 个样例");
check("移动样例含撞墙夹取与穿过门洞",
  worked.moves.some((m) => m.name === "撞墙被夹回") && worked.moves.some((m) => m.name === "穿门洞到晶洞厅"));
check("移动样例全部落在可行走区域内", worked.moves.every((m) => {
  const p = engine.clampToWalkable(m.expected, areas, m.margin);
  return near(p[0], m.expected[0]) && near(p[2], m.expected[2]);
}));
check("clampToHall 单矩形夹取", (() => {
  const r = engine.clampToHall([-20, 1.65, 30], halls[0].bounds, 0.45);
  return near(r[0], halls[0].bounds.xMin + 0.45) && near(r[2], halls[0].bounds.zMax - 0.45);
})());

let fmtOk = true;
for (const s of worked.formatSamples) if (engine.formatTourTime(s.t) !== s.text) fmtOk = false;
check("formatTourTime 样例一致", fmtOk, worked.formatSamples.map((s) => engine.formatTourTime(s.t)).join(" "));
check("worked lightModes 与 hall.json 一致",
  JSON.stringify(worked.lightModes.day) === JSON.stringify(engine.lightFor("day", hall.lights)) &&
  JSON.stringify(worked.lightModes.night) === JSON.stringify(engine.lightFor("night", hall.lights)));

/* ---------- 6. 静态扫描 ---------- */
const siteFiles = ["showcase/index.html", "showcase/styles.css", "showcase/app.js", "showcase/data.js"];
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
  for (const [re, label] of scan) {
    check("静态扫描 " + rel + " 无 " + label, !re.test(text));
  }
}
const html = read("showcase/index.html");
const cssText = read("showcase/styles.css");
check("HTML 无内联 style= 属性", !/\sstyle\s*=/.test(html));
check("HTML 无 <style> 块", !/<style[\s>]/i.test(html));
check("CSS 无 @import 与外链 url", !/@import/.test(cssText) && !/url\(\s*['"]?https?:/.test(cssText));
check("CSS 含 1440 两栏与 390 单列断点", /1024px/.test(cssText) && /640px/.test(cssText));
check("CSS 含 prefers-reduced-motion", /prefers-reduced-motion/.test(cssText));
check("HTML 含 WebGL 不可用提示块", /id="gl-fallback"/.test(html) && /WebGL/.test(html));
check("HTML 含 aria-live 区域", /aria-live="polite"/.test(html));
check("HTML 含帮助弹窗 role=dialog", /role="dialog"[^>]*aria-modal="true"/.test(html));
check("index.html 引用 data.js 与 app.js", /src="data\.js"/.test(html) && /src="app\.js"/.test(html));
const refs = [...html.matchAll(/(?:src|href)="([^"]+)"/g)].map((m) => m[1]).filter((r) => !r.startsWith("#"));
check("index.html 引用的本地资源都存在", refs.every((r) => exists("showcase/" + r)), refs.join(","));

const domIds = new Set([...html.matchAll(/id="([^"]+)"/g)].map((m) => m[1]));
const appJs = read("showcase/app.js");
const usedIds = [...appJs.matchAll(/\$\("([^"]+)"\)/g)].map((m) => m[1]);
const missingIds = [...new Set(usedIds)].filter((id) => !domIds.has(id));
check("app.js 引用的元素 id 都在 index.html 中", missingIds.length === 0, usedIds.length + " 个引用" + (missingIds.length ? "，缺 " + missingIds.join(",") : ""));
const holdIds = [...appJs.matchAll(/bindHold\("([^"]+)"/g)].map((m) => m[1]);
check("bindHold 的按钮 id 都在 index.html 中", holdIds.every((id) => domIds.has(id)), holdIds.length + " 个");
check("app.js 有 module.exports 与 document 守卫", /if\s*\(typeof module !== "undefined" && module\.exports\)/.test(appJs) && /if\s*\(typeof document !== "undefined"\)/.test(appJs));
const glText = appJs;
check("只用原生 WebGL 上下文", /getContext\("webgl"/.test(glText) && /experimental-webgl/.test(glText));
check("着色器含环境光 / 方向光 / 高光", /uAmbientK/.test(glText) && /uDirK/.test(glText) && /uSpecPower/.test(glText) && /uLampK/.test(glText));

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
walk("showcase");
check("素材与成品目录（assets/、showcase/）无位图文件（screenshots/ 为归档截图）", bitmapFiles.length === 0, bitmapFiles.join(",") || "0 个");

/* ---------- 7. data.js 与 assets 全等 ---------- */
const dataCtx = {};
vm.createContext(dataCtx);
vm.runInContext(read("showcase/data.js"), dataCtx);
check("data.js 的 EXHIBIT_DATA 与 exhibits.json 全等", JSON.stringify(dataCtx.EXHIBIT_DATA) === JSON.stringify(exDoc));
check("data.js 的 HALL_DATA 与 hall.json 全等", JSON.stringify(dataCtx.HALL_DATA) === JSON.stringify(hall));

/* ---------- 8. 设计代币与文档 ---------- */
check("design-tokens ≥ 12 色", Object.keys(tokens.colors || {}).length >= 12, Object.keys(tokens.colors || {}).length);
check("design-tokens 含 type / space / radius", !!(tokens.type && tokens.space && tokens.radius));
check("design-tokens 对比度记录 ≥ 6 条且全部达标", (tokens.contrast || []).length >= 6 && tokens.contrast.every((c) => c.ratio >= c.need), (tokens.contrast || []).length + " 条");
check("CSS 使用 tokens 的主要色值", ["#0e1220", "#ffd27a", "#3fb8b0", "#c9b8ff", "#f5f1e6"].every((h) => cssText.toLowerCase().includes(h)));
const logoText = read("assets/brand-logo.svg").replace(/xmlns="[^"]*"/g, "");
check("brand-logo.svg 自绘 path 且无外链", /<svg/.test(logoText) && /<path/.test(logoText) && !/https?:\/\//.test(logoText));

const brief = read("brief.md");
const rIds = [...brief.matchAll(/^\*\*R(\d+)\s·/gm)].map((m) => Number(m[1]));
check("brief 编号 R1–R12 齐全", rIds.length === 12 && rIds.every((n, i) => n === i + 1), rIds.join(","));
check("brief 有两轮结构", brief.includes("第一轮") && brief.includes("第二轮"));
const rules = read("assets/rules.md");
check("rules 含 lookAt / 投影 / 拾取 / 导览 / 碰撞公式", rules.includes("lookAt") && rules.includes("ndc") && rules.includes("sx") && rules.includes("visible") && rules.includes("tourCameraAt") && rules.includes("moveStep"));
check("rules 含手算样例与公式记号", rules.includes("手算样例") && rules.includes("smoothstep") && rules.includes("threshold") && rules.includes("clampToWalkable"));
const spec = read("assets/design-spec.md");
check("design-spec 含坐标系、投影、着色器、小地图", spec.includes("1440") && spec.includes("fov") && spec.includes("GLSL") && spec.includes("小地图"));

const banned = ["TO" + "DO", "FIX" + "ME", "待" + "补", "占位" + "符", "PEND" + "ING", "未完" + "成"];
const textFiles = [];
const walkText = (dir) => {
  for (const name of fs.readdirSync(path.join(root, dir))) {
    const rel = dir ? dir + "/" + name : name;
    const st = fs.statSync(path.join(root, rel));
    if (st.isDirectory()) walkText(rel);
    else if (/\.(md|json|html|css|js|svg|mjs)$/i.test(name) && rel !== "verify.mjs") textFiles.push(rel);
  }
};
walkText("");
const hits = [];
for (const rel of textFiles) {
  const text = read(rel);
  for (const w of banned) if (text.includes(w)) hits.push(rel + ":" + w);
}
check("文本文件无禁用词", hits.length === 0, hits.join(", ") || textFiles.length + " 个文件已扫");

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
