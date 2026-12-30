import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const root = path.dirname(fileURLToPath(import.meta.url));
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
function read(rel) { return fs.readFileSync(path.join(root, rel), "utf8"); }
function exists(rel) { return fs.existsSync(path.join(root, rel)); }
function approx(a, b, eps) { return Math.abs(a - b) <= (eps === undefined ? 1e-3 : eps); }

// ---------- 1. 文件齐全 ----------
console.log("== 1. 交付文件齐全");
const required = [
  "brief.md", "rubric.md", "README.md", "verify.mjs",
  "assets/scenes.json", "assets/rules.json", "assets/design-tokens.json",
  "assets/design-spec.md", "assets/brand-logo.svg", "assets/wireframe.svg",
  "stage/index.html", "stage/styles.css", "stage/app.js"
];
for (const f of required) check(exists(f), "缺少文件 " + f);
const stageFiles = fs.readdirSync(path.join(root, "stage")).sort();
check(stageFiles.join(",") === "app.js,index.html,styles.css", "stage/ 应只有 index.html / styles.css / app.js，实际 " + stageFiles.join(","));
const brief = read("brief.md");
for (const r of ["第一轮", "第二轮"]) check(brief.includes(r), "brief.md 应包含「" + r + "」");
for (let i = 1; i <= 12; i++) check(brief.includes("R" + i), "brief.md 缺少 R" + i);

// ---------- 2. rubric ----------
console.log("== 2. rubric 恰好 14 条（视觉 4 / 功能 6 / 定量 4）");
const rubric = read("rubric.md");
check((rubric.match(/^### Q\d+/gm) || []).length === 14, "rubric 应为 14 条");
const idxVisual = rubric.indexOf("## 一、视觉");
const idxFunc = rubric.indexOf("## 二、功能");
const idxQuant = rubric.indexOf("## 三、定量");
check(idxVisual >= 0 && idxFunc > idxVisual && idxQuant > idxFunc, "rubric 应包含 视觉 / 功能 / 定量 三节");
function countQ(text) { return (text.match(/^### Q\d+/gm) || []).length; }
check(countQ(rubric.slice(idxVisual, idxFunc)) === 4, "视觉条数应为 4");
check(countQ(rubric.slice(idxFunc, idxQuant)) === 6, "功能条数应为 6");
check(countQ(rubric.slice(idxQuant)) === 4, "定量条数应为 4");
check((rubric.match(/\*\*判定（是\/否）\*\*/g) || []).length === 14, "每条应有是/否判定");
check((rubric.match(/\*\*验证方法\*\*/g) || []).length === 14, "每条应有验证方法");

// ---------- 3. 文档标记与素材规模 ----------
console.log("== 3. 文档标记与素材数据");
const forbidden = ["TO" + "DO", "FIX" + "ME", "待" + "补", "占" + "位符", "PEN" + "DING", "未" + "完成"];
for (const d of ["brief.md", "rubric.md", "README.md", "assets/design-spec.md"]) {
  const text = read(d);
  for (const w of forbidden) check(!text.includes(w), d + " 出现禁用词 " + w);
}
const scenesDoc = JSON.parse(read("assets/scenes.json"));
const rules = JSON.parse(read("assets/rules.json"));
const scenes = scenesDoc.scenes;
check(scenes.length >= 10, "预设数应 ≥ 10，实际 " + scenes.length);
check(scenes.length === 12, "预设数应为 12");
const allowedBehaviors = ["drift", "fall", "burst", "orbit", "ripple", "fountain"];
const allowedColors = ["warm", "accent", "accent2", "cool"];
for (const s of scenes) {
  check(typeof s.id === "string" && typeof s.name === "string" && s.name.length > 0, "预设缺少 id 或名称");
  check(allowedBehaviors.includes(s.behavior), s.id + " behavior 非法：" + s.behavior);
  check(s.count >= 20 && s.count <= 300 && s.count % 10 === 0, s.id + " count 应为 20–300 的 10 倍数");
  check(s.speedMin < s.speedMax && s.sizeMin < s.sizeMax, s.id + " 速度/大小区间应递增");
  check(typeof s.gravity === "number" && typeof s.wind === "number" && typeof s.drag === "number" && s.life > 0, s.id + " 物理字段不完整");
  check(Array.isArray(s.colors) && s.colors.length >= 2 && s.colors.every((c) => allowedColors.includes(c)), s.id + " colors 应引用主题色 token");
  check(s.boundary === "wrap" || s.boundary === "respawn", s.id + " boundary 应为 wrap 或 respawn");
  check(typeof s.description === "string" && s.description.length > 4, s.id + " 缺少说明");
}
check(new Set(scenes.map((s) => s.id)).size === 12, "预设 id 不应重复");
check(scenesDoc.meta.countMin === 20 && scenesDoc.meta.countMax === 300 && scenesDoc.meta.countStep === 10, "数量上下限应为 20 / 300 / 10");
check(rules.lcg.a === 1664525 && rules.lcg.c === 1013904223 && rules.lcg.m === 4294967296 && rules.lcg.seed === 20260101 && rules.lcg.drawsPerParticle === 6, "LCG 参数不符");
check(rules.world.width === 1000 && rules.world.height === 600 && rules.world.centerX === 500 && rules.world.centerY === 300, "世界尺寸应为 1000×600");
check(rules.interaction.burstCount === 24 && rules.interaction.burstLife === 80, "爆发交互应为 24 颗 / 80 tick");
check(rules.frame.tickHz === 60 && rules.frame.maxStepsPerFrame === 3, "固定步长应为 60Hz / 最多 3 步");

// ---------- 4. 数据同源、设计变量、对比度 ----------
console.log("== 4. 数据同源与设计变量");
const require = createRequire(import.meta.url);
const E = require(path.join(root, "stage/app.js"));
check(JSON.stringify(E.SCENES) === JSON.stringify(scenes), "app.js 的 SCENES 应与 scenes.json 一致");
check(JSON.stringify(E.META) === JSON.stringify(scenesDoc.meta), "app.js 的 META 应与 scenes.json 的 meta 一致");
check(JSON.stringify(E.RULES) === JSON.stringify(rules), "app.js 的 RULES 应与 rules.json 一致");

const tokens = JSON.parse(read("assets/design-tokens.json"));
const css = read("stage/styles.css");
const lightBlock = (css.match(/:root\s*\{[\s\S]*?\}/) || [""])[0];
const darkBlock = (css.match(/:root\[data-theme="dark"\]\s*\{[\s\S]*?\}/) || [""])[0];
const CSS_NAMES = {
  bg: "--c-bg", surface: "--c-surface", surface2: "--c-surface2", ink: "--c-ink",
  muted: "--c-muted", line: "--c-line", accent: "--c-accent", accentInk: "--c-accent-ink",
  accent2: "--c-accent-2", accent2Ink: "--c-accent-2-ink", warm: "--c-warm", cool: "--c-cool",
  ok: "--c-ok", warn: "--c-warn"
};
function extract(block, name) {
  const m = block.match(new RegExp(name + "\\s*:\\s*([^;]+);"));
  return m ? m[1].trim().toLowerCase() : null;
}
for (const theme of ["light", "dark"]) {
  check(Object.keys(tokens[theme]).length === 14, theme + " tokens 应为 14 色");
  const block = theme === "light" ? lightBlock : darkBlock;
  for (const key of Object.keys(CSS_NAMES)) {
    const got = extract(block, CSS_NAMES[key]);
    check(got === tokens[theme][key].toLowerCase(), theme + " " + CSS_NAMES[key] + " 应等于 " + tokens[theme][key] + "，实际 " + got);
  }
}
check(extract(lightBlock, "--radius") === tokens.radius + "px", "--radius 应为 " + tokens.radius + "px");
check(extract(lightBlock, "--radius-sm") === tokens.radiusSm + "px", "--radius-sm 应为 " + tokens.radiusSm + "px");
check(extract(lightBlock, "--wrap") === tokens.wrap + "px", "--wrap 应为 " + tokens.wrap + "px");
check(extract(lightBlock, "--tap") === tokens.tap + "px", "--tap 应为 " + tokens.tap + "px");
for (const bp of tokens.breakpoints) check(new RegExp("max-width:\\s*" + bp + "px").test(css), "styles.css 应包含断点 " + bp + "px");

function lum(hex) {
  const c = hex.replace("#", "").match(/../g).map((x) => parseInt(x, 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
function contrast(a, b) {
  const x = lum(a), y = lum(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}
const pairs = [
  ["ink", "bg"], ["ink", "surface"], ["ink", "surface2"],
  ["muted", "bg"], ["muted", "surface"], ["muted", "surface2"],
  ["accentInk", "accent"], ["accent2Ink", "accent2"],
  ["accent", "bg"], ["accent", "surface"], ["accent2", "bg"], ["accent2", "surface"],
  ["ok", "surface"], ["warn", "surface"], ["warn", "bg"], ["warm", "surface"], ["cool", "surface"]
];
for (const theme of ["light", "dark"]) {
  for (const [fg, bg] of pairs) {
    const ratio = contrast(tokens[theme][fg], tokens[theme][bg]);
    check(ratio >= 4.5, theme + " 对比度 " + fg + "/" + bg + " 应 ≥ 4.5，实际 " + ratio.toFixed(2));
  }
}

// ---------- 5. 确定性引擎复算 ----------
console.log("== 5. 确定性粒子引擎复算");
const SEED = rules.lcg.seed;
check(E.SCENES.length === 12, "预设数应为 12");
const s01 = E.SCENES.find((s) => s.id === "s01");
const s03 = E.SCENES.find((s) => s.id === "s03");
const s04 = E.SCENES.find((s) => s.id === "s04");
const s05 = E.SCENES.find((s) => s.id === "s05");
const s11 = E.SCENES.find((s) => s.id === "s11");
const s12 = E.SCENES.find((s) => s.id === "s12");
check(s01.count === 60 && s12.count === 140, "s01 / s12 默认粒子数应为 60 / 140");

check(E.lcgStep(SEED) === 375313056, "lcgStep(seed) 应为 375313056，实际 " + E.lcgStep(SEED));
check(E.lcgStep(375313056) === 3100337535, "lcgStep 第二步应为 3100337535，实际 " + E.lcgStep(375313056));

const first3 = E.initParticles(s01, 3, SEED);
check(first3.state === 682587535, "3 颗粒子后的 LCG 状态应为 682587535，实际 " + first3.state);
const p1 = first3.particles[0], p2 = first3.particles[1], p3 = first3.particles[2];
check(approx(p1.x, 87.384, 0.01) && approx(p1.y, 433.112, 0.01) && approx(p1.vx, -1.0626, 0.001) && approx(p1.vy, -0.522, 0.001) && approx(p1.r, 2.239, 0.01) && p1.colorIdx === 0, "s01 第 1 颗粒子初值不符");
check(approx(p2.x, 152.424, 0.01) && approx(p2.y, 106.349, 0.01) && approx(p2.vx, -1.089, 0.001) && approx(p2.vy, 0.0616, 0.001) && approx(p2.r, 2.775, 0.01) && p2.colorIdx === 1, "s01 第 2 颗粒子初值不符");
check(approx(p3.x, 954.26, 0.01) && approx(p3.y, 32.043, 0.01) && approx(p3.vx, -0.8892, 0.001) && approx(p3.vy, -0.5898, 0.001) && approx(p3.r, 3.551, 0.01) && p3.colorIdx === 0, "s01 第 3 颗粒子初值不符");

const defParams = { speedMul: 1, wind: s01.wind, gravity: s01.gravity, drag: s01.drag, sizeMul: 1 };
const full = E.initParticles(s01, 60, SEED);
const stats0 = E.computeStats(full.particles, 1);
check(stats0.count === 60 && stats0.avgSpeed === 0.8 && stats0.kinetic === 7.46, "s01 初始统计应为 0.80 / 7.46，实际 " + stats0.avgSpeed + " / " + stats0.kinetic);
const stepped = E.stepParticles(full.particles.slice().map((p) => Object.assign({}, p)), s01, defParams, full.state);
const stats1 = E.computeStats(stepped.particles, 1);
check(stats1.count === 60 && stats1.avgSpeed === 0.8 && stats1.kinetic === 7.38, "s01 推进 1 tick 后统计应为 0.80 / 7.38，实际 " + stats1.avgSpeed + " / " + stats1.kinetic);
const sp1 = stepped.particles[0];
check(approx(sp1.x, 86.3311, 0.001) && approx(sp1.y, 432.5928, 0.001) && approx(sp1.vx, -1.0533, 0.001) && approx(sp1.vy, -0.51938, 0.001) && sp1.age === 1, "s01 推进 1 tick 后第 1 颗粒子数值不符");

const op = E.initParticles(s04, 1, SEED).particles[0];
check(approx(op.x, 381.31, 0.01) && approx(op.y, 241.7, 0.01) && approx(op.vx, 0.959, 0.001) && approx(op.vy, -1.953, 0.001) && approx(op.r, 1.66, 0.01), "s04 orbit 第 1 颗粒子初值不符");
const fp = E.initParticles(s03, 1, SEED).particles[0];
check(approx(fp.x, 466.99, 0.01) && fp.y === 560 && approx(fp.vx, 0.302, 0.001) && approx(fp.vy, -6.913, 0.001) && approx(fp.r, 2.2, 0.01), "s03 fountain 第 1 颗粒子初值不符");
const rp = E.initParticles(s05, 1, SEED).particles[0];
const bp = E.initParticles(s11, 1, SEED).particles[0];
check(rp.x === 500 && rp.y === 300, "s05 ripple 应从舞台中心出生");
check(bp.x === 500 && bp.y === 300, "s11 burst 应从舞台中心出生");

// wrap
const wrapP = { x: 999, y: 599, vx: 2, vy: 1, r: 3, age: 0, life: 9999, colorIdx: 0, kind: "base", removed: false };
const wrapped = E.stepParticles([wrapP], s01, { speedMul: 1, wind: 0, gravity: 0, drag: 1 }, 1);
check(approx(wrapped.particles[0].x, 1, 1e-6) && approx(wrapped.particles[0].y, 0, 1e-6), "wrap 边界应把 (999,599)+(2,1) 环绕为 (1,0)");

// respawn
const rpInit = E.initParticles(s05, 2, SEED);
let rpArr = rpInit.particles;
let rpState = rpInit.state;
for (let t = 0; t < 150; t++) {
  const res = E.stepParticles(rpArr, s05, { speedMul: 1, wind: s05.wind, gravity: s05.gravity, drag: s05.drag }, rpState);
  rpArr = res.particles;
  rpState = res.rngState;
}
check(rpArr[0].age === 0 && approx(rpArr[0].x, 500, 1e-6) && approx(rpArr[0].y, 300, 1e-6), "respawn 预设 150 tick 后应回到中心且 age=0");

// kinetic scales with sizeMul
const k2 = E.computeStats(full.particles, 2).kinetic;
check(approx(k2, stats0.kinetic * 2, 0.05), "总动能应随大小倍率线性缩放（×2）");

// determinism
const againInit = E.initParticles(s01, 60, SEED);
check(JSON.stringify(againInit.particles) === JSON.stringify(full.particles) && againInit.state === full.state, "相同种子两次初始化应完全一致");
const snapA = E.stepParticles(full.particles.slice().map((p) => Object.assign({}, p)), s01, defParams, full.state);
const snapB = E.stepParticles(full.particles.slice().map((p) => Object.assign({}, p)), s01, defParams, full.state);
check(JSON.stringify(snapA) === JSON.stringify(snapB), "相同快照两次步进结果应一致");

// parameterized step example
const single = E.initParticles(s01, 1, SEED).particles[0];
const pr = E.stepParticles([single], s01, { speedMul: 2, wind: 0.1, gravity: 0.2, drag: 0.9 }, full.state);
const pp = pr.particles[0];
check(approx(pp.x, 85.6517, 0.01) && approx(pp.y, 432.5326, 0.01) && approx(pp.vx, -0.86633, 0.001) && approx(pp.vy, -0.28979, 0.001), "参数化步进样例（wind=0.1, gravity=0.2, drag=0.9, speedMul=2）不符");

// limits
check(rules.limits.countMin === 20 && rules.limits.countMax === 300 && rules.limits.countStep === 10, "count limits 应为 20 / 300 / 10");

// ---------- 6. 静态约束与 HTML 属性 ----------
console.log("== 6. 纯静态约束与控件属性");
const html = read("stage/index.html");
const js = read("stage/app.js");
const all = html + "\n" + css + "\n" + js;
check(!/https?:\/\//i.test(all), "stage 文件不应出现 http(s):// 外链");
check(!/\bfetch\s*\(/.test(js), "app.js 不应调用 fetch");
check(!/XMLHttpRequest/.test(js), "app.js 不应使用 XMLHttpRequest");
check(!/localStorage|sessionStorage/.test(js), "app.js 不应使用 localStorage / sessionStorage");
check(!/Math\.random/.test(js), "app.js 不应使用 Math.random");
check(!/Date\.now/.test(js), "app.js 不应使用 Date.now");
check(!/\bstyle\s*=/.test(html), "index.html 不应有内联 style 属性");
check(!/\.style\./.test(js), "app.js 不应直接写元素内联 style");
check(!/<style/i.test(html), "index.html 不应有 <style> 块");
check(!/<img\b/i.test(html), "index.html 不应有 <img>");
check(!/<canvas\b/i.test(html), "index.html 不应使用整屏 Canvas 替代 SVG 舞台");
check(!/\.(png|jpe?g|webp|gif)\b/i.test(all), "stage 不应引用位图");
check(!/@import/.test(css), "styles.css 不应使用 @import");
const linkHrefs = [...html.matchAll(/<link[^>]+href="([^"]+)"/g)].map((m) => m[1]);
check(linkHrefs.length === 1 && linkHrefs[0] === "styles.css", "index.html 只应加载 styles.css，实际 " + linkHrefs.join(","));
const scriptSrcs = [...html.matchAll(/<script[^>]+src="([^"]+)"/g)].map((m) => m[1]);
check(scriptSrcs.length === 1 && scriptSrcs[0] === "app.js", "index.html 只应加载 app.js，实际 " + scriptSrcs.join(","));
check(/<html[^>]+lang="zh-CN"/.test(html), "html 应设置 lang=zh-CN");
check((html.match(/<h1\b/g) || []).length === 1, "页面应恰有 1 个 h1");
check(/class="skip"[^>]*href="#main"/.test(html), "应有 skip 链接指向 #main");
check(/aria-live="polite"/.test(html), "应有 aria-live 提示区");
check(/<svg[^>]+id="stage-svg"[^>]+viewBox="0 0 1000 600"/.test(html), "主舞台应为 viewBox 0 0 1000 600 的内联 SVG");
check(/<svg[^>]+role="img"[^>]+aria-label=/.test(html), "舞台 SVG 应有 role=img 与 aria-label");
check(/particle-layer/.test(html), "应有 #particle-layer 粒子图层");
check(/createElementNS\(SVG_NS, "circle"\)/.test(js), "app.js 应为每颗粒子创建 SVG circle 元素");
check(/\.p-c0\s*\{/.test(css) && /\.p-c1\s*\{/.test(css) && /\.p-c2\s*\{/.test(css) && /\.p-c3\s*\{/.test(css), "styles.css 应定义 .p-c0–.p-c3 语义粒子类");
check(/root\[data-theme="dark"\]/.test(css), "styles.css 应包含深色主题变量块");
const cssNoBlocks = css.replace(/:root\s*\{[\s\S]*?\}/, "").replace(/:root\[data-theme="dark"\]\s*\{[\s\S]*?\}/, "");
check(!/#[0-9a-fA-F]{6}\b/.test(cssNoBlocks), "变量声明块之外不应出现六位十六进制颜色");

const sliderSpecs = [
  ["ctl-count", 20, 300, 10],
  ["ctl-speed", 0.25, 2.5, 0.25],
  ["ctl-wind", -0.3, 0.3, 0.05],
  ["ctl-gravity", -0.4, 0.6, 0.05],
  ["ctl-drag", 0.9, 1, 0.01],
  ["ctl-size", 0.5, 2, 0.1]
];
for (const [id, min, max, step] of sliderSpecs) {
  const m = html.match(new RegExp('<input[^>]+id="' + id + '"[^>]+>'));
  check(!!m, "缺少滑块 " + id);
  if (m) {
    const minV = Number((m[0].match(/min="([^"]+)"/) || [])[1]);
    const maxV = Number((m[0].match(/max="([^"]+)"/) || [])[1]);
    const stepV = Number((m[0].match(/step="([^"]+)"/) || [])[1]);
    check(minV === min && maxV === max && stepV === step, id + " 的 min/max/step 应为 " + min + "/" + max + "/" + step + "，实际 " + minV + "/" + maxV + "/" + stepV);
  }
}

// ---------- 汇总 ----------
const total = passed + failed;
console.log("");
if (failed > 0) {
  console.log("FAILED: " + failed + " / " + total);
  for (const f of fails) console.log(" - " + f);
  process.exit(1);
}
console.log("CHECK " + total + "/" + total + " PASS");
process.exit(0);
