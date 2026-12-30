import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const root = path.dirname(fileURLToPath(import.meta.url));
const require = createRequire(import.meta.url);

let passed = 0;
let failed = 0;
const fails = [];

function check(cond, label) {
  if (cond) passed += 1;
  else {
    failed += 1;
    fails.push(label);
    console.log("  FAIL " + label);
  }
}
const read = (rel) => fs.readFileSync(path.join(root, rel), "utf8");
const exists = (rel) => fs.existsSync(path.join(root, rel));
const approx = (a, b, eps = 1e-9) => Math.abs(a - b) <= eps;
const abs = (p) => path.join(root, p);

function walk(dir, out = []) {
  for (const name of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, name.name);
    if (name.isDirectory()) walk(full, out);
    else out.push(full);
  }
  return out;
}

// ---------- 1. 交付文件与目录 ----------
console.log("== 1. 交付文件齐全");
const required = [
  "brief.md", "rubric.md", "README.md", "verify.mjs",
  "assets/presets.json", "assets/rules.json", "assets/design-tokens.json",
  "assets/design-spec.md", "assets/brand-logo.svg", "assets/wireframe.svg",
  "wave/index.html", "wave/styles.css", "wave/app.js"
];
for (const f of required) check(exists(f), "缺少文件 " + f);
const waveFiles = fs.readdirSync(abs("wave")).sort();
check(waveFiles.join(",") === "app.js,index.html,styles.css", "wave/ 应只含 index.html / styles.css / app.js，实际 " + waveFiles.join(","));
const assetFiles = fs.readdirSync(abs("assets")).sort();
const allowedAssetExt = new Set([".json", ".md", ".svg"]);
const badAsset = assetFiles.filter((f) => !allowedAssetExt.has(path.extname(f).toLowerCase()));
check(badAsset.length === 0, "assets/ 只允许文本与 SVG，发现 " + badAsset.join(","));
const allFiles = walk(abs("."));
const deliverableFiles = allFiles.filter((f) => { const rel = path.relative(abs("."), f).split(path.sep).join("/"); return rel.startsWith("assets/") || rel.startsWith("wave/"); });
const images = deliverableFiles.filter((f) => /\.(png|jpe?g|webp|gif|bmp|ico|tiff?)$/i.test(f));
check(images.length === 0, "成品与素材目录（assets/、wave/）不允许位图文件：" + images.map((f) => path.basename(f)).join(","));

const html = read("wave/index.html");
const css = read("wave/styles.css");
const app = read("wave/app.js");
const brief = read("brief.md");
const rubric = read("rubric.md");
const readme = read("README.md");

// ---------- 2. rubric 结构 ----------
console.log("== 2. rubric 恰好 14 条（视觉 4 / 功能 6 / 定量 4）");
const qs = rubric.match(/^### Q\d+/gm) || [];
check(qs.length === 14, "rubric 应为 14 条，实际 " + qs.length);
const iV = rubric.indexOf("## 一、视觉");
const iF = rubric.indexOf("## 二、功能");
const iQ = rubric.indexOf("## 三、定量");
check(iV >= 0 && iF > iV && iQ > iF, "rubric 应含 视觉 / 功能 / 定量 三节且顺序正确");
const countQ = (t) => (t.match(/^### Q\d+/gm) || []).length;
check(countQ(rubric.slice(iV, iF)) === 4, "视觉条数应为 4");
check(countQ(rubric.slice(iF, iQ)) === 6, "功能条数应为 6");
check(countQ(rubric.slice(iQ)) === 4, "定量条数应为 4");
check((rubric.match(/\*\*判定（是\/否）\*\*/g) || []).length === 14, "每条应有 判定（是/否）");
check((rubric.match(/\*\*验证方法\*\*/g) || []).length === 14, "每条应有 验证方法");
for (let i = 1; i <= 14; i++) check(rubric.includes("### Q" + i + " "), "rubric 缺少 Q" + i);

// ---------- 3. 文档标记与 brief 轮次 ----------
console.log("== 3. 文档标记与需求轮次");
const forbidden = ["TO" + "DO", "FIX" + "ME", "待" + "补", "占" + "位符", "PEN" + "DING", "未" + "完成"];
for (const doc of ["brief.md", "rubric.md", "README.md", "assets/design-spec.md"]) {
  const text = read(doc);
  for (const w of forbidden) check(!text.includes(w), doc + " 出现禁用词 " + w);
}
check(brief.includes("第一轮") && brief.includes("第二轮"), "brief 应有两轮需求");
for (let i = 1; i <= 12; i++) check(new RegExp("\\bR" + i + "\\b").test(brief), "brief 缺少 R" + i);
check(/R1[^]*R6/.test(brief) && /R7[^]*R12/.test(brief), "brief 应覆盖 R1–R12");
check(brief.includes("澜图波动实验室") && brief.includes("LANTU WAVE LAB"), "brief 应含品牌名");

// ---------- 4. 素材数据 ----------
console.log("== 4. 预设 / 规则 / 设计变量");
const presetsDoc = JSON.parse(read("assets/presets.json"));
const rules = JSON.parse(read("assets/rules.json"));
const tokens = JSON.parse(read("assets/design-tokens.json"));
const presets = presetsDoc.presets;
check(presetsDoc.brand.name === "澜图波动实验室", "presets.brand.name 应为 澜图波动实验室");
check(Array.isArray(presets) && presets.length >= 10, "预设数量应 ≥ 10");
check(presets.length === 12, "预设应为 12 个，实际 " + presets.length);
const ids = presets.map((p) => p.id);
check(new Set(ids).size === ids.length, "预设 id 应唯一");
check(ids.join(",") === Array.from({ length: 12 }, (_, i) => "w" + String(i + 1).padStart(2, "0")).join(","), "预设 id 应为 w01–w12");
const boundaries = new Set(["fixed", "free", "absorbing"]);
const srcTypes = new Set(["impulse", "harmonic", "plane"]);
for (const p of presets) {
  check(typeof p.name === "string" && p.name.length > 0, p.id + " 缺少 name");
  check(boundaries.has(p.boundary), p.id + " boundary 非法：" + p.boundary);
  check(typeof p.c === "number" && p.c > 0 && p.c <= 0.5, p.id + " c 应在 (0, 0.5]");
  check(typeof p.damping === "number" && p.damping >= 0.96 && p.damping <= 1, p.id + " damping 应在 [0.96, 1]");
  check(typeof p.freq === "number" && p.freq >= 8 && p.freq <= 60, p.id + " freq 应在 [8, 60]");
  check(Array.isArray(p.sources) && p.sources.length >= 1, p.id + " 至少一个波源");
  for (const s of p.sources) {
    check(srcTypes.has(s.type), p.id + " 波源类型非法 " + s.type);
    check(s.x >= 0 && s.x < 120 && s.y >= 0 && s.y < 80, p.id + " 波源越界");
    check(typeof s.amp === "number" && s.amp > 0, p.id + " 波源 amp 非法");
  }
  check(Array.isArray(p.barriers), p.id + " barriers 应为数组");
  for (const b of p.barriers) {
    check(b.w > 0 && b.h > 0 && b.x >= 0 && b.y >= 0 && b.x + b.w <= 120 && b.y + b.h <= 80, p.id + " 障碍越界");
  }
  check(typeof p.description === "string" && p.description.length >= 10, p.id + " 缺少说明");
  check(brief.includes(p.name), "brief 未提及预设名 " + p.name);
}
const kindCount = {
  impulse: presets.filter((p) => p.sources.some((s) => s.type === "impulse")).length,
  harmonic: presets.filter((p) => p.sources.some((s) => s.type === "harmonic")).length,
  plane: presets.filter((p) => p.sources.some((s) => s.type === "plane")).length
};
check(kindCount.impulse >= 3 && kindCount.harmonic >= 3 && kindCount.plane >= 2, "三类波源覆盖不足");
check(presets.some((p) => p.barriers.length > 0), "至少一个预设应有障碍");
check(presets.some((p) => p.boundary === "fixed") && presets.some((p) => p.boundary === "free") && presets.some((p) => p.boundary === "absorbing"), "三种边界都应被覆盖");
for (const p of presets) {
  check(typeof p.colorGain === "number" && p.colorGain > 0 && p.colorGain <= 10, p.id + " colorGain 应为 (0, 10] 内的数字");
  const pulseOnly = p.sources.every((s) => s.type === "impulse");
  check(p.colorGain === (pulseOnly ? 6 : 1), p.id + " colorGain 应为 " + (pulseOnly ? 6 : 1) + "（纯脉冲 6，其余 1），实际 " + p.colorGain);
}

check(rules.grid.cols === 120 && rules.grid.rows === 80, "rules.grid 应为 120×80");
check(presetsDoc.meta.gridCols === 120 && presetsDoc.meta.gridRows === 80, "presets.meta 网格应与 rules 一致");
check(rules.stability && rules.stability.maxC === 0.7071 && rules.stability.recommendedMax === 0.5, "rules.stability 应与需求一致");
check(Array.isArray(rules.stepOrder) && rules.stepOrder.length === 5, "rules.stepOrder 应为 5 步");
check(rules.formulas && rules.formulas.interior && rules.formulas.boundaryFixed && rules.formulas.boundaryFree && rules.formulas.boundaryAbsorbing, "rules 缺少边界公式");
check(rules.formulas.sourceImpulse && rules.formulas.sourceHarmonic && rules.formulas.sourcePlane, "rules 缺少波源公式");
check(/\/ 600/.test(rules.formulas.sourceHarmonic) && /\/ 600/.test(rules.formulas.sourcePlane), "波源公式相位应为 sin(2 * pi * freq * t / 600)");
check(!/t \/ 60\b/.test(rules.formulas.sourceHarmonic + rules.formulas.sourcePlane), "波源公式不应保留 / 60 时间尺度");
check(rules.display && rules.display.colorGain && rules.display.bandIndex && rules.display.note, "rules 缺少 display 色带显示增益说明");
check(rules.stats && rules.stats.energy && rules.stats.peak && rules.stats.active && rules.stats.fps && rules.stats.frameCount, "rules 缺少统计口径");
check(rules.interaction && rules.interaction.injectAmp === 1.0, "rules.interaction.injectAmp 应为 1.0");
check(rules.frame && rules.frame.maxStepsPerFrame === 4, "rules.frame.maxStepsPerFrame 应为 4");
check(rules.lcg && rules.lcg.a === 1664525 && rules.lcg.c === 1013904223 && rules.lcg.m === 4294967296, "rules.lcg 参数应为标准数值");
const hc = rules.handCalc;
check(!!hc && hc.presetId === "w01" && hc.expected && Array.isArray(hc.steps) && hc.steps.length >= 4, "rules 应有第 1 步可手算示例");

// ---------- 5. 成品中常量与素材一致 ----------
console.log("== 5. 成品常量与 assets 一致");
const api = require(abs("wave/app.js"));
check(JSON.stringify(api.ASSET_PRESETS) === JSON.stringify(presetsDoc), "app.js 中的 ASSET_PRESETS 应与 assets/presets.json 深比较相等");
check(JSON.stringify(api.ASSET_RULES) === JSON.stringify(rules), "app.js 中的 ASSET_RULES 应与 assets/rules.json 深比较相等");
check(JSON.stringify(api.ASSET_TOKENS) === JSON.stringify(tokens), "app.js 中的 ASSET_TOKENS 应与 assets/design-tokens.json 深比较相等");
check(api.COLS === 120 && api.ROWS === 80, "引擎网格应为 120×80");
check(typeof api.colorGain === "function" && api.colorGain({}) === 1 && api.colorGain({ colorGain: 6 }) === 6 && api.colorGain({ colorGain: 0 }) === 1, "colorGain 辅助函数应默认 1、按字段返回正值");
check(html.includes('width="720" height="480"'), "canvas 内部分辨率应为 720×480");

// ---------- 6. 确定性引擎复算 ----------
console.log("== 6. 确定性引擎复算");
const p01 = presets.find((p) => p.id === hc.presetId);
const e01 = api.createEngine(p01);
api.stepOnce(e01);
check(e01.step === 1, "w01 第 1 步后 step 应为 1");
check(approx(e01.uCur[40 * 120 + 60], hc.expected.center, 1e-9), "w01 第 1 步中心格应为 " + hc.expected.center + "，实际 " + e01.uCur[40 * 120 + 60]);
check(approx(e01.uCur[40 * 120 + 61], hc.expected.neighbor, 1e-9), "w01 第 1 步右邻格应为 " + hc.expected.neighbor + "，实际 " + e01.uCur[40 * 120 + 61]);
check(approx(e01.uCur[39 * 120 + 60], hc.expected.neighbor, 1e-9) && approx(e01.uCur[40 * 120 + 59], hc.expected.neighbor, 1e-9) && approx(e01.uCur[41 * 120 + 60], hc.expected.neighbor, 1e-9), "w01 第 1 步四邻格应全为 " + hc.expected.neighbor);
check(e01.stats.energy === hc.expected.energy, "w01 第 1 步总能量应为 " + hc.expected.energy + "，实际 " + e01.stats.energy);
check(e01.stats.peak === hc.expected.peak, "w01 第 1 步峰值应为 " + hc.expected.peak + "，实际 " + e01.stats.peak);
check(e01.stats.active === hc.expected.active, "w01 第 1 步活跃格数应为 " + hc.expected.active + "，实际 " + e01.stats.active);

function runPreset(id, steps) {
  const p = presets.find((x) => x.id === id);
  const e = api.createEngine(p);
  for (let i = 0; i < steps; i++) api.stepOnce(e);
  return e;
}
const fresh = api.createEngine(presets.find((p) => p.id === "w03"));
check(fresh.step === 0 && fresh.stats.energy === 0 && fresh.stats.peak === 0 && fresh.stats.active === 0, "新建引擎应为全零初态");
const a12 = runPreset("w12", 150);
const b12 = runPreset("w12", 150);
let same = a12.stats.energy === b12.stats.energy && a12.step === b12.step;
for (let i = 0; same && i < a12.uCur.length; i++) if (a12.uCur[i] !== b12.uCur[i]) same = false;
check(same, "w12 两次独立运行 150 步应逐格相等（确定性）");
for (const p of presets) {
  const e = runPreset(p.id, 60);
  let finite = true;
  for (let i = 0; i < e.uCur.length; i++) if (!Number.isFinite(e.uCur[i])) { finite = false; break; }
  check(finite, p.id + " 运行 60 步后不应出现 NaN / Infinity（" + p.boundary + "）");
}
const eAbs300 = runPreset("w07", 300);
const eAbs400 = runPreset("w07", 400);
check(approx(eAbs300.stats.energy, 0.26, 0.011), "w07 吸收边界 300 步能量应为 0.26，实际 " + eAbs300.stats.energy);
check(eAbs400.stats.energy < 0.3 && eAbs400.stats.energy < eAbs300.stats.energy, "w07 吸收边界 400 步能量应继续衰减且 < 0.3，实际 " + eAbs400.stats.energy);
const eDamp120 = runPreset("w11", 120);
const eDamp240 = runPreset("w11", 240);
check(approx(eDamp120.stats.energy, 0.05, 0.011), "w11 强阻尼 120 步能量应为 0.05，实际 " + eDamp120.stats.energy);
check(eDamp240.stats.energy === 0, "w11 强阻尼 240 步能量应为 0，实际 " + eDamp240.stats.energy);
const eFix40 = runPreset("w01", 40);
check(eFix40.stats.energy >= 1.5 && approx(eFix40.stats.energy, 1.91, 0.011), "w01 固定边界 40 步能量应为 1.91，实际 " + eFix40.stats.energy);

const idxLow = api.bandIndex(-1), idxZero = api.bandIndex(0), idxHigh = api.bandIndex(1);
check(idxLow === 0 && idxZero === 3 && idxHigh === 6, "bandIndex 应把 -1/0/+1 映射到 0/3/6");
check(api.bandIndex(-9) === 0 && api.bandIndex(9) === 6, "bandIndex 应钳制越界波高");

// ---------- 6b. 波场可见性（显示增益后的色带离线统计） ----------
console.log("== 6b. 波场可见性（显示增益）");
const visFloor = { w01: 500, w02: 800, w03: 800, w04: 800, w05: 500, w06: 500, w07: 500, w08: 800, w09: 150, w10: 500, w11: 50, w12: 800 };
for (const p of presets) {
  const e = runPreset(p.id, 60);
  const g = api.colorGain(p);
  let off = 0;
  for (let i = 0; i < e.uCur.length; i++) if (api.bandIndex(e.uCur[i] * g) !== 3) off++;
  check(off >= visFloor[p.id], p.id + " 运行 60 步后偏离静水色带的格数应 ≥ " + visFloor[p.id] + "，实际 " + off);
}

// ---------- 7. 设计变量与 CSS ----------
console.log("== 7. 设计变量 / CSS 一致性与对比度");
const cssVarMap = {
  bg: "--c-bg", surface: "--c-surface", surface2: "--c-surface2", ink: "--c-ink", muted: "--c-muted",
  line: "--c-line", accent: "--c-accent", accentInk: "--c-accent-ink", accent2: "--c-accent-2",
  accent2Ink: "--c-accent-2-ink", ok: "--c-ok", warn: "--c-warn", cool: "--c-cool"
};
const rootCss = css.slice(0, css.indexOf('[data-theme="dark"]'));
const darkCss = css.slice(css.indexOf('[data-theme="dark"]'), css.indexOf("*, *::before"));
for (const key of Object.keys(cssVarMap)) {
  const v = cssVarMap[key];
  check(new RegExp(v + ":\\s*" + tokens.light[key] + ";", "i").test(rootCss), "CSS 浅色 " + v + " 应为 " + tokens.light[key]);
  check(new RegExp(v + ":\\s*" + tokens.dark[key] + ";", "i").test(darkCss), "CSS 深色 " + v + " 应为 " + tokens.dark[key]);
}
check(Object.keys(tokens.light).length >= 12 && Object.keys(tokens.dark).length >= 12, "tokens 浅 / 深应各有 ≥ 12 个语义色");
check(tokens.waveLight.length === 7 && tokens.waveDark.length === 7, "波场色带应为 7 档");
for (let i = 0; i < 7; i++) {
  check(new RegExp("--wave-" + i + ":\\s*" + tokens.waveLight[i] + ";", "i").test(rootCss), "CSS 浅色 --wave-" + i + " 应为 " + tokens.waveLight[i]);
  check(new RegExp("--wave-" + i + ":\\s*" + tokens.waveDark[i] + ";", "i").test(darkCss), "CSS 深色 --wave-" + i + " 应为 " + tokens.waveDark[i]);
}
for (let i = 0; i < 7; i++) check(html.includes('data-band="' + i + '"'), "HTML 色带图例缺少第 " + i + " 档");
check(new RegExp("--radius:\\s*" + tokens.radius + "px;").test(rootCss), "CSS --radius 应为 " + tokens.radius + "px");
check(new RegExp("--radius-sm:\\s*" + tokens.radiusSm + "px;").test(rootCss), "CSS --radius-sm 应为 " + tokens.radiusSm + "px");
check(new RegExp("--wrap:\\s*" + tokens.wrap + "px;").test(rootCss), "CSS --wrap 应为 " + tokens.wrap + "px");
check(new RegExp("--tap:\\s*" + tokens.tap + "px;").test(rootCss), "CSS --tap 应为 " + tokens.tap + "px");
for (const bp of tokens.breakpoints) check(css.includes("max-width: " + bp + "px"), "CSS 缺少断点 " + bp);
check(/input\[type="range"\][^}]*height:\s*var\(--tap\)/.test(css), "滑块高度应使用 var(--tap)");
check(/\.btn\s*\{[^}]*min-height:\s*var\(--tap\)/.test(css), ".btn 应使用 min-height: var(--tap)");
check(/\.preset-btn\s*\{[^}]*min-height:\s*var\(--tap\)/.test(css), ".preset-btn 应使用 min-height: var(--tap)");
check(css.includes("prefers-reduced-motion: reduce"), "CSS 应有 prefers-reduced-motion 媒体查询");
check(css.includes("touch-action: none"), "画布应有 touch-action: none 以支持触摸拖动");

function srgb(c) { const v = c / 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }
function lum(hex) {
  const n = parseInt(hex.slice(1), 16);
  return 0.2126 * srgb((n >> 16) & 255) + 0.7152 * srgb((n >> 8) & 255) + 0.0722 * srgb(n & 255);
}
function contrast(a, b) { const la = lum(a), lb = lum(b); const hi = Math.max(la, lb), lo = Math.min(la, lb); return (hi + 0.05) / (lo + 0.05); }
const pairs = [
  ["ink", "bg"], ["ink", "surface"], ["ink", "surface2"],
  ["muted", "bg"], ["muted", "surface"], ["muted", "surface2"],
  ["accentInk", "accent"], ["accent2Ink", "accent2"],
  ["accent", "surface"], ["accent", "surface2"],
  ["accent2", "surface"], ["cool", "surface"], ["ok", "surface"], ["warn", "surface"],
  ["cool", "surface2"], ["warn", "surface2"]
];
for (const themeName of ["light", "dark"]) {
  const t = tokens[themeName];
  for (const [fg, bg] of pairs) {
    const ratio = contrast(t[fg], t[bg]);
    check(ratio >= 4.5, themeName + " 主题 " + fg + "/" + bg + " 对比度 " + ratio.toFixed(2) + " 低于 4.5");
  }
}

// ---------- 8. 页面结构与无障碍 ----------
console.log("== 8. 页面结构 / 无障碍 / 控件范围");
check(html.includes('<html lang="zh-CN"'), "html 应有 lang=\"zh-CN\"");
check(html.split("<h1").length - 1 === 1, "页面应有且仅有一个 h1");
check((html.match(/<h1[^>]*>([^<]+)<\/h1>/) || [])[1] === "把一池水，变成看得见的声波", "h1 文案应为「把一池水，变成看得见的声波」");
for (const tag of ["<header", "<nav", "<main", "<footer"]) check(html.includes(tag), "缺少地标 " + tag);
check(/class="skip"[^>]*href="#main"/.test(html), "缺少跳到主内容链接");
check(html.includes('aria-live="polite"'), "状态 / 统计区应有 aria-live");
check(/<canvas[^>]*id="wave-canvas"[^>]*role="img"/.test(html) || /<canvas[^>]*role="img"[^>]*id="wave-canvas"/.test(html), "canvas 应有 role=\"img\"");
check(/<canvas[^>]*aria-label="[^"]+"/.test(html), "canvas 应有 aria-label");
check(/<canvas[^>]*aria-describedby="canvas-help"/.test(html), "canvas 应有 aria-describedby");
check(html.includes('id="canvas-help"'), "缺少画布文字说明 canvas-help");
check(/<dialog[^>]*id="help-dialog"/.test(html), "应使用 dialog 元素做玩法说明");
for (const id of ["btn-play", "btn-reset", "btn-help", "btn-theme", "btn-help-close", "pause-badge", "preset-list", "preset-count", "btn-prev-preset", "btn-next-preset", "cur-name", "cur-desc", "hint-line", "energy-line", "energy-area", "stat-step", "stat-energy", "stat-peak", "stat-active", "stat-fps", "stat-frames"]) {
  check(html.includes('id="' + id + '"'), "HTML 缺少元素 #" + id);
}
const refIds = new Set();
for (const m of app.matchAll(/\$\("([a-z0-9-]+)"\)/g)) refIds.add(m[1]);
for (const id of refIds) check(html.includes('id="' + id + '"'), "app.js 引用了 HTML 中不存在的 #" + id);
check(refIds.size >= 30, "app.js 应引用完整的界面元素集合，实际 " + refIds.size);

const sliderSpecs = [
  ["rng-c", "cMin", "cMax", "cStep"],
  ["rng-damping", "dampingMin", "dampingMax", "dampingStep"],
  ["rng-amp", "ampMulMin", "ampMulMax", "ampMulStep"],
  ["rng-freq", "freqMin", "freqMax", "freqStep"],
  ["rng-timescale", "timeScaleMin", "timeScaleMax", "timeScaleStep"]
];
for (const [id, kMin, kMax, kStep] of sliderSpecs) {
  const m = html.match(new RegExp('<input[^>]+id="' + id + '"[^>]+>'));
  check(!!m, "缺少滑块 " + id);
  if (m) {
    const minV = Number((m[0].match(/min="([^"]+)"/) || [])[1]);
    const maxV = Number((m[0].match(/max="([^"]+)"/) || [])[1]);
    const stepV = Number((m[0].match(/step="([^"]+)"/) || [])[1]);
    check(minV === rules.limits[kMin] && maxV === rules.limits[kMax] && stepV === rules.limits[kStep],
      id + " 的 min/max/step 应为 " + rules.limits[kMin] + "/" + rules.limits[kMax] + "/" + rules.limits[kStep] + "，实际 " + minV + "/" + maxV + "/" + stepV);
  }
  check(new RegExp('<label[^>]+for="' + id + '"').test(html), id + " 缺少 label for");
  check(html.includes('id="out-' + id.replace("rng-", "") + '"'), id + " 缺少实时数值 output");
}

// ---------- 9. app.js 行为要点 ----------
console.log("== 9. app.js 行为要点");
check(app.includes("requestAnimationFrame"), "应使用 requestAnimationFrame 驱动动画");
check(app.includes("maxStepsPerFrame"), "引擎应读取 rules.frame.maxStepsPerFrame");
check(app.includes("interaction.injectAmp") || app.includes("INJECT_AMP"), "注波应使用 rules.interaction.injectAmp");
check(app.includes("pointerdown") && app.includes("pointermove"), "画布应监听 pointerdown / pointermove");
check(app.includes("visibilitychange"), "应处理 visibilitychange");
check(app.includes("prefers-reduced-motion"), "应处理 prefers-reduced-motion");
check(/keydown/.test(app) && /"Escape"/.test(app), "应处理 keydown 与 Escape");
check(app.includes("closeHelp") && /focus\(\)/.test(app), "关闭帮助后应归还焦点");
check(app.includes("dataset.theme"), "主题应通过 data-theme（dataset.theme）切换");
check(app.includes("module.exports"), "app.js 应导出引擎函数供自检复算");
check(/createEngine/.test(app) && /stepOnce/.test(app) && /bandIndex/.test(app), "引擎应含 createEngine / stepOnce / bandIndex");

// ---------- 10. 禁用项扫描 ----------
console.log("== 10. 禁用项扫描（外链 / 请求 / 存储 / 位图 / eval 等）");
const scanned = [
  ["wave/index.html", html], ["wave/styles.css", css], ["wave/app.js", app],
  ["assets/brand-logo.svg", read("assets/brand-logo.svg")], ["assets/wireframe.svg", read("assets/wireframe.svg")]
];
for (const [name, text] of scanned) {
  const stripped = text.replace(/xmlns="http:\/\/www\.w3\.org\/2000\/svg"/g, "").replace(/xmlns="http:\/\/www\.w3\.org\/1999\/xlink"/g, "");
  check(!/https?:\/\//i.test(stripped), name + " 不应出现 http(s):// 引用");
  check(!/\b(fetch|XMLHttpRequest)\b/.test(stripped), name + " 不应使用 fetch / XMLHttpRequest");
  check(!/localStorage|sessionStorage|indexedDB/.test(stripped), name + " 不应使用本地存储");
  check(!/\beval\s*\(|new Function|document\.write/.test(stripped), name + " 不应使用 eval / new Function / document.write");
  check(!/Math\.random|Date\.now/.test(stripped), name + " 不应使用 Math.random / Date.now");
  check(!/<script[^>]+src="https?:/.test(stripped), name + " 不应引用外部脚本");
}
check(!/\sstyle\s*=/.test(html), "index.html 不应出现内联 style 属性");
check(!/<style[\s>]/i.test(html), "index.html 不应出现 <style> 块");
check(!/<img\b/i.test(html), "index.html 不应使用 <img> 位图");
check(!/url\(/.test(css), "styles.css 不应引用外部 url()");
check(/<svg[\s\S]*viewBox="0 0 290 64"/.test(read("assets/brand-logo.svg")), "brand-logo.svg 应为 290×64 的内联 SVG 标志");
check(/<svg[\s\S]*viewBox="0 0 1440 1040"/.test(read("assets/wireframe.svg")), "wireframe.svg 应为 1440×1040 的线框图");

// ---------- 11. README 与授权 ----------
console.log("== 11. README 与授权说明");
check(readme.includes("verify.mjs"), "README 应说明自检脚本");
check(/CHECK\s+\d+\/\d+\s+PASS/.test(readme), "README 应记录自检末行结果");
check(readme.includes("MIT") && readme.includes("CC-BY-4.0"), "README 应写明代码 MIT / 素材 CC-BY-4.0");
check(readme.includes("brief.md") && readme.includes("rubric.md") && readme.includes("assets/") && readme.includes("wave/"), "README 应列出四部分文件");
check(readme.includes("index.html"), "README 应写明运行入口 wave/index.html");

// ---------- 汇总 ----------
console.log("");
const total = passed + failed;
if (failed > 0) {
  console.log("FAILED: " + failed + " / " + total);
  for (const f of fails) console.log(" - " + f);
  process.exit(1);
}
console.log("CHECK " + total + "/" + total + " PASS");
process.exit(0);
