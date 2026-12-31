#!/usr/bin/env node
/* 自检脚本：node verify.mjs
 * 检查四部分文件、rubric 分组、字幕/样式数据、worked 手算复算、静态扫描与页面引用。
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

/* ---------- 1. 四部分文件存在且非空 ---------- */
const required = [
  "brief.md", "rubric.md", "README.md", "verify.mjs",
  "assets/captions.json", "assets/styles.json", "assets/design-tokens.json",
  "assets/design-spec.md", "assets/rules.md", "assets/brand-logo.svg", "assets/worked.json",
  "site/index.html", "site/styles.css", "site/app.js", "site/captions.js"
];
for (const rel of required) {
  check("文件存在且非空 " + rel, exists(rel) && size(rel) > 100, exists(rel) ? size(rel) + " bytes" : "缺失");
}

/* ---------- 2. rubric 恰好 14 条（视觉 4 / 功能 6 / 定量 4） ---------- */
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

/* ---------- 3. 数据与引擎 ---------- */
const captionsDoc = JSON.parse(read("assets/captions.json"));
const stylesDoc = JSON.parse(read("assets/styles.json"));
const tokensDoc = JSON.parse(read("assets/design-tokens.json"));
const worked = JSON.parse(read("assets/worked.json"));
const engine = require(path.join(root, "site", "app.js"));

const caps = captionsDoc.captions;
const STYLE_KEYS = ["nameplate", "quote", "dialogue", "chapter"];
const STYLE_LABELS = ["名牌条", "引语条", "对话条", "章节角标"];

check("captions ≥ 16 条", caps.length >= 16, caps.length);
check("captions 字段齐全", caps.every((c) => ["id", "style", "speaker", "role", "text", "start", "end"].every((k) => k in c)));
const usedStyles = [...new Set(caps.map((c) => c.style))].sort();
check("captions 用满 4 种样式", usedStyles.length === 4 && STYLE_KEYS.every((s) => usedStyles.includes(s)), usedStyles.join(","));
const speakers = [...new Set(caps.map((c) => c.speaker))];
check("说话人 ≥ 3 位", speakers.length >= 3, speakers.length + " 位：" + speakers.join("、"));
const maxEnd = Math.max(...caps.map((c) => c.end));
check("总时长 ≥ 60 秒", maxEnd >= 60, maxEnd + " 秒");
check("每条 end > start", caps.every((c) => c.end > c.start));
let ascending = true, overlap = false, dupId = false;
const seenIds = new Set();
for (let i = 0; i < caps.length; i++) {
  if (seenIds.has(caps[i].id)) dupId = true;
  seenIds.add(caps[i].id);
  if (i > 0) {
    if (caps[i].start < caps[i - 1].start) ascending = false;
    if (caps[i].start < caps[i - 1].end) overlap = true;
  }
}
check("按时间升序", ascending);
check("相邻不重叠", !overlap);
check("id 唯一", !dupId);
check("时间范围在 [0, 总时长] 内", caps.every((c) => c.start >= 0 && c.end <= captionsDoc.duration + 1e-9), "duration=" + captionsDoc.duration);
check("总时长字段与数据一致", near(captionsDoc.duration, maxEnd), captionsDoc.duration + " vs " + maxEnd);

const inLimit = caps.filter((c) => !engine.overflowInfo(c.text, c.style).overflow).length;
check("未超限条数 ≥ 14", inLimit >= 14, inLimit + " / " + caps.length);

/* ---------- 4. styles.json 与引擎 ---------- */
const styleKeys = Object.keys(stylesDoc.styles);
check("styles 恰 4 种齐全", styleKeys.length === 4 && STYLE_KEYS.every((s) => styleKeys.includes(s)), styleKeys.join(","));
check("styles 标签对应", STYLE_KEYS.every((s, i) => stylesDoc.styles[s].label === STYLE_LABELS[i]));
const fieldsOk = STYLE_KEYS.every((s) => {
  const st = stylesDoc.styles[s];
  const a = st.anchor;
  return a && a.x >= 0 && a.y >= 0 && a.w > 0 && a.h > 0 && a.x + a.w <= 960 && a.y + a.h <= 540 &&
    st.colors && st.colors.bg && st.colors.fg && st.fontSize > 0 && st.radius >= 0 && st.maxChars > 0 &&
    st.enter && st.enter.type && st.enter.duration > 0 && st.enter.easing &&
    st.exit && st.exit.type && st.exit.duration > 0 && st.exit.easing &&
    st.enter.type === st.exit.type;
});
check("styles 字段完整且锚点在 960×540 内", fieldsOk);
const easeNames = new Set();
for (const s of STYLE_KEYS) { easeNames.add(stylesDoc.styles[s].enter.easing); easeNames.add(stylesDoc.styles[s].exit.easing); }
check("缓动函数名都在 ease 表中", [...easeNames].every((n) => typeof engine.ease[n] === "function"), [...easeNames].join(","));
check("四种入退场动效类型齐全", STYLE_KEYS.every((s) => ["slide", "wipe", "rise", "scale"].includes(stylesDoc.styles[s].enter.type)));
check("引擎 STYLES 与 styles.json 全等", JSON.stringify(engine.STYLES) === JSON.stringify(stylesDoc));
check("引擎 CAPTIONS 与 captions.json 全等", JSON.stringify(engine.CAPTIONS) === JSON.stringify(caps));
check("引擎 DURATION 与 captions.json 一致", engine.DURATION === captionsDoc.duration);

/* ---------- 5. 引擎导出面 ---------- */
for (const fn of ["captionsAt", "frameState", "overflowInfo", "formatTime", "styleState"]) {
  check("导出函数 " + fn, typeof engine[fn] === "function");
}
check("导出缓动表 ease", engine.ease && ["linear", "easeOutCubic", "easeInCubic", "easeInOutQuad", "easeOutQuad", "easeInQuad"].every((n) => typeof engine.ease[n] === "function"));

/* ---------- 6. worked.json 复算 ---------- */
check("worked 采样点 ≥ 6 个", worked.points.length >= 6, worked.points.length);
check("worked 含入场中途 / 退场中途 / 空档", worked.points.some((p) => p.state.active.some((a) => a.enterRaw > 0 && a.enterRaw < 1)) &&
  worked.points.some((p) => p.state.active.some((a) => a.exitRaw > 0 && a.exitRaw < 1)) &&
  worked.points.some((p) => p.state.active.length === 0));
const NUM_FIELDS = ["enterRaw", "enterEased", "exitRaw", "exitEased", "x", "y", "w", "h", "offsetX", "offsetY", "scale", "wipe", "opacity"];
const STR_FIELDS = ["id", "style", "speaker", "text"];
let workedOk = true;
const workedProblems = [];
for (const p of worked.points) {
  const got = engine.frameState(p.t);
  const exp = p.state;
  if (!near(got.t, exp.t)) { workedOk = false; workedProblems.push("t=" + p.t + " state.t"); continue; }
  if (got.active.length !== exp.active.length) { workedOk = false; workedProblems.push("t=" + p.t + " active.length " + got.active.length + " vs " + exp.active.length); continue; }
  const expectIds = engine.captionsAt(p.t).map((c) => c.id);
  if (JSON.stringify(expectIds) !== JSON.stringify(exp.active.map((a) => a.id))) { workedOk = false; workedProblems.push("t=" + p.t + " ids"); }
  for (let i = 0; i < exp.active.length; i++) {
    const a = exp.active[i], b = got.active[i];
    for (const k of STR_FIELDS) if (a[k] !== b[k]) { workedOk = false; workedProblems.push("t=" + p.t + " " + a.id + "." + k); }
    for (const k of NUM_FIELDS) if (!near(a[k], b[k])) { workedOk = false; workedProblems.push("t=" + p.t + " " + a.id + "." + k + " exp " + a[k] + " got " + b[k]); }
  }
}
check("worked 全部时间点与 frameState 一致（容差 1e-3）", workedOk, workedProblems.slice(0, 4).join("; ") || worked.points.length + " 个时间点");
check("worked 空档点数 ≥ 3", worked.points.filter((p) => p.state.active.length === 0).length >= 3, worked.points.filter((p) => p.state.active.length === 0).length);
const emptyTimes = [6.5, 21.4, 65.4, 70.0];
check("边界时间点无激活字幕", emptyTimes.every((t) => engine.frameState(t).active.length === 0), emptyTimes.join(","));
check("t=0 激活 c01 且 enterRaw=0", engine.frameState(0).active.length === 1 && engine.frameState(0).active[0].id === "c01" && engine.frameState(0).active[0].enterRaw === 0);
check("t=70.0 不激活末条", engine.frameState(70).active.length === 0);

let ovOk = true;
const ovProblems = [];
for (const c of [...worked.overflowCases, ...worked.inLimit]) {
  const got = engine.overflowInfo(c.text, c.style);
  const e = c.expected;
  for (const k of ["count", "limit", "excess"]) if (got[k] !== e[k]) { ovOk = false; ovProblems.push(c.style + "." + k + " " + got[k] + " vs " + e[k]); }
  if (got.overflow !== e.overflow) { ovOk = false; ovProblems.push(c.style + ".overflow"); }
}
check("worked 超长 / 未超限判定一致", ovOk, ovProblems.join("; ") || (worked.overflowCases.length + " 超长 + " + worked.inLimit.length + " 限内"));
check("超长样例为 2 条且 overflow=true", worked.overflowCases.length === 2 && worked.overflowCases.every((c) => c.expected.overflow === true));
let tfOk = true;
for (const s of worked.timeSamples) if (engine.formatTime(s.t) !== s.text) tfOk = false;
check("formatTime 样例一致", tfOk, worked.timeSamples.map((s) => engine.formatTime(s.t)).join(" "));
check("formatTime 边界", engine.formatTime(0) === "00:00.0" && engine.formatTime(59.96) === "01:00.0" && engine.formatTime(70) === "01:10.0");

/* ---------- 7. 静态扫描（房规） ---------- */
const siteFiles = ["site/index.html", "site/styles.css", "site/app.js", "site/captions.js"];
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
  [/Date\.now\s*\(/, "Date.now("]
];
for (const rel of siteFiles) {
  const text = read(rel);
  for (const [re, label] of scan) {
    check("静态扫描 " + rel + " 无 " + label, !re.test(text));
  }
}
const html = read("site/index.html");
check("HTML 无内联 style= 属性", !/\sstyle\s*=/.test(html));
check("HTML 无 <style> 块", !/<style[\s>]/i.test(html));
check("CSS 无 @import / url(http)", !/@import/.test(read("site/styles.css")) && !/url\(\s*['"]?https?:/.test(read("site/styles.css")));
const cssText = read("site/styles.css");
check("CSS 含 1440 两栏与 390 单列断点", /1024px/.test(cssText) && /640px/.test(cssText));
check("CSS 含 prefers-reduced-motion", /prefers-reduced-motion/.test(cssText));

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
walk("site");
check("素材与成品目录（assets/、site/）无位图文件（screenshots/ 为归档截图）", bitmapFiles.length === 0, bitmapFiles.join(",") || "0 个");

/* ---------- 8. 数据一致性 ---------- */
const capJsCtx = {};
vm.createContext(capJsCtx);
vm.runInContext(read("site/captions.js") + "\n;globalThis.__out = globalThis.CAPTIONS;", capJsCtx);
check("captions.js 数据与 captions.json 全等", JSON.stringify(capJsCtx.__out) === JSON.stringify(caps), (capJsCtx.__out || []).length + " 条");

const appJs = read("site/app.js");
check("app.js 导出保护在末尾", /if\s*\(typeof module !== "undefined" && module\.exports\)/.test(appJs));
check("app.js 界面在 document 守卫内", /if\s*\(typeof document !== "undefined"\)/.test(appJs));

const refs = [...html.matchAll(/(?:src|href)="([^"]+)"/g)].map((m) => m[1]);
const localRefs = refs.filter((r) => !r.startsWith("#"));
check("index.html 引用的本地资源都存在", localRefs.every((r) => exists("site/" + r)), localRefs.join(","));
check("index.html 引用 captions.js 与 app.js", localRefs.includes("captions.js") && localRefs.includes("app.js"));

const domIds = new Set([...html.matchAll(/id="([^"]+)"/g)].map((m) => m[1]));
const usedIds = [...appJs.matchAll(/\bel\("([^"]+)"\)/g)].map((m) => m[1]);
const missingIds = [...new Set(usedIds)].filter((id) => !domIds.has(id));
check("app.js 引用的元素 id 都在 index.html 中", missingIds.length === 0, usedIds.length + " 个引用" + (missingIds.length ? "，缺 " + missingIds.join(",") : ""));
const bindIds = [...appJs.matchAll(/bind\("([^"]+)"/g)].map((m) => m[1]);
check("bind 的按钮 id 都在 index.html 中", bindIds.every((id) => domIds.has(id)), bindIds.length + " 个");
check("HTML 含 aria-live 区域", /aria-live="polite"/.test(html));
check("HTML 时间轴为 aria 滑条", /id="timeline"[^>]*role="slider"/.test(html));
check("HTML 含独立 styles.css 链接", /<link[^>]+href="styles\.css"/.test(html));

/* ---------- 9. 设计代币与文档 ---------- */
check("design-tokens 含 ≥ 12 色", Object.keys(tokensDoc.colors || {}).length >= 12, Object.keys(tokensDoc.colors || {}).length);
check("design-tokens 含 type / space / radius", !!(tokensDoc.type && tokensDoc.space && tokensDoc.radius));
const contrastOk = (tokensDoc.contrast || []).every((c) => c.ratio >= c.need);
check("design-tokens 对比度记录全部达标", contrastOk && (tokensDoc.contrast || []).length >= 4, (tokensDoc.contrast || []).length + " 条");
check("design-tokens 色值在 styles.json 中出现", ["#131A38", "#FFF7E6", "#FFD27A", "#3FB8B0", "#FF6B5A", "#0B1026"].every((hex) => JSON.stringify(stylesDoc).includes(hex)));
const tokensHex = Object.values(tokensDoc.colors).join(" ").toLowerCase();
check("CSS 变量覆盖 tokens 主色", ["#131a38", "#fff7e6", "#ffd27a", "#3fb8b0", "#ff6b5a", "#0b1026"].every((h) => cssText.toLowerCase().includes(h)));
const logoText = read("assets/brand-logo.svg").replace(/xmlns="[^"]*"/g, "");
check("brand-logo.svg 为自绘 path 且无外链", /<svg/.test(logoText) && /<path/.test(logoText) && !/https?:\/\//.test(logoText));

const brief = read("brief.md");
const rIds = [...brief.matchAll(/^\*\*R(\d+)\s·/gm)].map((m) => Number(m[1]));
check("brief 编号 R1–R12 齐全", rIds.length === 12 && rIds.every((n, i) => n === i + 1), rIds.join(","));
check("brief 有两轮结构", brief.includes("第一轮") && brief.includes("第二轮"));
const rules = read("assets/rules.md");
check("rules 含激活规则与缓动公式", rules.includes("≤ t <") && rules.includes("easeOutCubic") && (rules.includes("1 − (1 − p)") || rules.includes("1 - (1 - p)")));
const spec = read("assets/design-spec.md");
check("design-spec 含 960×540 与四样式", spec.replace(/\s+/g, "").includes("960×540") && STYLE_LABELS.every((l) => spec.includes(l)));

/* ---------- 10. 禁用词（文本文件） ---------- */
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

/* ---------- 11. README 自检记录 ---------- */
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
