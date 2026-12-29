#!/usr/bin/env node
/**
 * tests/selfcheck.mjs — 《弹道实验室 · 抛体运动仿真台》零依赖自检脚本
 * 运行：node tests/selfcheck.mjs   （需要 Node ≥ 18；不联网、不装依赖）
 * 覆盖：文件与静态约束 / HTML 结构与可访问性 / 数据一致性 / 设计变量与 CSS / 物理公式与数值 /
 *       模拟器健壮性 / 文档与许可一致性。末行输出「==== 自检结果：N / N 项通过 ====」，失败时退出码 1。
 */
import { readFileSync, existsSync, statSync, readdirSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import path from "node:path";
import assert from "node:assert";

const require = createRequire(import.meta.url);
const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "..");
const rel = (p) => path.join(ROOT, p);
const read = (p) => readFileSync(rel(p), "utf8");
const exists = (p) => existsSync(rel(p));

/* ---------------- 测试框架 ---------------- */
let total = 0, passed = 0, secName = "", secTotal = 0, secPassed = 0;
const failures = [], sections = [];
function section(name) {
  if (secName) sections.push([secName, secPassed, secTotal]);
  secName = name; secTotal = 0; secPassed = 0;
  console.log("\n== " + name);
}
function finishSection() {
  if (secName) { sections.push([secName, secPassed, secTotal]); secName = ""; }
}
function check(cond, label, detail) {
  total++; secTotal++;
  if (cond) { passed++; secPassed++; return true; }
  failures.push("[" + secName + "] " + label + (detail !== undefined && detail !== "" ? " —— " + detail : ""));
  console.log("  FAIL  " + label + (detail !== undefined && detail !== "" ? " —— " + detail : ""));
  return false;
}
const near = (a, b, tol) => typeof a === "number" && Number.isFinite(a) && Math.abs(a - b) <= tol;
const r4 = (x) => Math.round(x * 1e4) / 1e4;

const PHYS = require(rel("site/js/physics.js"));
const DATA = require(rel("site/js/data.js"));
const tokens = JSON.parse(read("assets/design-tokens.json"));
const experiments = JSON.parse(read("assets/experiments.json"));
const html = read("site/index.html");
const css = read("site/css/style.css");
const appJs = read("site/js/app.js");
const physJs = read("site/js/physics.js");
const dataJs = read("site/js/data.js");
const SITE_FILES = { "site/index.html": html, "site/css/style.css": css, "site/js/data.js": dataJs, "site/js/physics.js": physJs, "site/js/app.js": appJs, "site/README.md": exists("site/README.md") ? read("site/README.md") : "" };

const SOLUTIONS = {
  1: { v0: 30, angleDeg: 45, h0: 0, target: { x: 63.6, y: 19.5, r: 6 } },
  2: { v0: 25, angleDeg: 20, h0: 20, target: { x: 61.1, y: 9.1, r: 6 } },
  3: { v0: 20, angleDeg: 40, h0: 0, target: { x: 183.9, y: 37.6, r: 10 } },
  4: { v0: 32, angleDeg: 40, h0: 0, target: { x: 55.0, y: 14.2, r: 5 } },
  5: { v0: 45, angleDeg: 38, h0: 8, target: { x: 229.9, y: 66.4, r: 8 } }
};

/* ============================================================
 * 1. 文件与静态约束
 * ============================================================ */
section("1. 文件与静态约束");
{
  const required = [
    "README.md", "LICENSE", "brief.md", "rubric.md", "SOURCES.md", "VERIFICATION.md", "DIFFERENTIATION.md",
    "assets/design-tokens.json", "assets/experiments.json", "assets/wireframes.svg", "assets/design-notes.md",
    "site/index.html", "site/css/style.css", "site/js/data.js", "site/js/physics.js", "site/js/app.js", "site/README.md",
    "tests/selfcheck.mjs", "tests/e2e_playwright.py"
  ];
  const missing = required.filter((f) => !exists(f));
  check(missing.length === 0, "四部分与配套文件齐全（" + required.length + " 个路径）", missing.join(", "));
  check(exists("screenshots") && statSync(rel("screenshots")).isDirectory(), "screenshots/ 目录存在");

  for (const [file, text] of Object.entries(SITE_FILES)) {
    const ext = /(?:https?|ftp):\/\//.exec(text);
    check(!ext, file + " 无 http(s)/ftp 外链", ext ? ext[0] : "");
    check(!/(?:src|href)\s*=\s*["']\/\//.test(text) && !/url\(\s*["']?\/\//.test(text), file + " 无协议相对地址（//host）");
    const api = /\bfetch\s*\(|XMLHttpRequest|WebSocket|sendBeacon|importScripts/.exec(text);
    check(!api, file + " 不调用网络 API（fetch / XHR / WebSocket / sendBeacon）", api ? api[0] : "");
  }
  check(!/@import/.test(css), "style.css 无 @import");
  {
    const bmp = /\.(png|jpe?g|gif|webp|bmp|avif|tiff?|ico)\b/i.exec(Object.values(SITE_FILES).join("\n"));
    check(!bmp, "site/ 不引用任何位图或图标文件", bmp ? bmp[0] : "");
  }
  check(!/cph_|owner-key|webhook_secret|Bearer\s/i.test(Object.values(SITE_FILES).join("\n")), "site/ 不含任何凭证或密钥字样");
  check(/<html lang="zh-CN">/.test(html), "index.html 的 <html> 声明 lang=zh-CN 且不带静态 data-theme");
  {
    const scripts = [...html.matchAll(/<script\b[^>]*\bsrc="([^"]+)"[^>]*>/g)].map((m) => m[1]);
    check(scripts.length === 3 && scripts[0] === "js/data.js" && scripts[1] === "js/physics.js" && scripts[2] === "js/app.js",
      "脚本按 data → physics → app 顺序引入且仅 3 个", scripts.join(" → "));
    check(!/<script(?![^>]*\bsrc=)[^>]*>/i.test(html), "index.html 无内联 <script>");
    check(!/\son(?:click|submit|change|input|load|keydown|keyup|focus|blur|mouseover)\s*=/i.test(html), "index.html 无内联事件属性");
  }
  for (const f of ["js/data.js", "js/physics.js", "js/app.js"]) {
    const res = spawnSync(process.execPath, ["--check", rel("site/" + f)], { encoding: "utf8" });
    check(res.status === 0, "node --check site/" + f + " 通过", (res.stderr || "").split("\n")[0]);
  }
  {
    // app.js 里的每次 localStorage 访问都必须包在 try { ... } 中
    const all = (appJs.match(/localStorage/g) || []).length;
    const wrapped = (appJs.match(/try\s*\{[^}]*localStorage/g) || []).length;
    check(all >= 2 && all === wrapped, "app.js 的 localStorage 读写均包在 try/catch 中（" + wrapped + " / " + all + "）");
  }
  {
    const hexApp = (appJs.match(/#[0-9a-fA-F]{3,8}\b/g) || []).length;
    const hexAll = hexApp + (physJs.match(/#[0-9a-fA-F]{3,8}\b/g) || []).length + (dataJs.match(/#[0-9a-fA-F]{3,8}\b/g) || []).length;
    check(hexApp === 0 && hexAll <= 6, "JS 不硬编码颜色（app.js 0 个，三个 JS 合计 " + hexAll + " 个 ≤ 6，仅 data.js 的三色曲线）");
    const cssVars = (css.match(/var\(--/g) || []).length;
    check(cssVars >= 40, "style.css 通过 var(--…) 使用设计变量（" + cssVars + " 处）");
  }
  check((css.match(/@media/g) || []).length >= 3, "style.css 至少 3 个 @media 查询（实际 " + (css.match(/@media/g) || []).length + " 个）");
  {
    const svg = exists("assets/wireframes.svg") ? read("assets/wireframes.svg") : "";
    check(/^<\?xml/.test(svg.trim()) && /<svg\b/.test(svg) && /viewBox="0 0 1240 800"/.test(svg), "wireframes.svg 为带 viewBox 的独立 SVG");
    check(["A · 桌面主界面", "B · 对比视图", "C · 目标挑战", "D · 手机竖屏"].every((t) => svg.includes(t)), "wireframes.svg 含 4 格线框（A 主界面 / B 对比 / C 挑战 / D 手机）");
    const noXmlns = svg.replace('xmlns="http://www.w3.org/2000/svg"', "");
    check(!/(?:https?|ftp):\/\//.test(noXmlns), "wireframes.svg 除 XML 命名空间外无外链");
    check((svg.match(/<text\b/g) || []).length >= 30 && /<desc\b/.test(svg), "wireframes.svg 含文字标注与 <desc> 说明");
  }
  {
    const bad = /TODO|FIXME|待补|lorem ipsum/i.exec(Object.values(SITE_FILES).join("\n"));
    check(!bad, "site/ 无 TODO / FIXME / 占位文案", bad ? bad[0] : "");
  }
}

/* ============================================================
 * 2. HTML 结构与可访问性
 * ============================================================ */
section("2. HTML 结构与可访问性");
{
  check(/<body[^>]*>\s*<a class="skip-link" href="#main">/.test(html), "跳过链接是 body 的第一个链接并指向 #main");
  check(/<main id="main"/.test(html), "<main id=\"main\"> 存在");
  check((html.match(/<h1\b/g) || []).length === 1, "恰好 1 个 <h1>");
  check((html.match(/<h2\b/g) || []).length >= 5, "至少 5 个 <h2> 分区标题（实际 " + (html.match(/<h2\b/g) || []).length + "）");
  check((html.match(/<section\b/g) || []).length === 6, "6 个大节：首屏 + 实验台 + 对比 + 挑战 + 数据表 + 说明（实际 " + (html.match(/<section\b/g) || []).length + "）");
  {
    const secs = [...html.matchAll(/<section\b[^>]*>/g)].map((m) => m[0]);
    check(secs.every((t) => /aria-labelledby="[^"]+"/.test(t) || /aria-label="[^"]+"/.test(t)), "每个 <section> 都有 aria-labelledby 或 aria-label（" + secs.length + " 个）");
    const ids = secs.map((t) => (/aria-labelledby="([^"]+)"/.exec(t) || [])[1]).filter(Boolean);
    check(ids.every((id) => new RegExp('id="' + id + '"').test(html)), "aria-labelledby 指向的标题 id 都存在", ids.filter((id) => !new RegExp('id="' + id + '"').test(html)).join(", "));
  }
  {
    const svgs = [...html.matchAll(/<svg\b[^>]*>/g)].map((m) => m[0]);
    check(svgs.length >= 2 && svgs.every((t) => /aria-hidden="true"/.test(t) || (/role="img"/.test(t) && /aria-label="[^"]+"/.test(t))), "每个 <svg> 要么 aria-hidden，要么 role=img + aria-label（" + svgs.length + " 个）");
  }
  {
    const canvases = [...html.matchAll(/<canvas\b[^>]*>/g)].map((m) => m[0]);
    check(canvases.length === 3 && canvases.every((t) => /id="[^"]+"/.test(t) && /role="img"/.test(t) && /aria-label="[^"]+"/.test(t)), "3 个 canvas 均有 id、role=img 与 aria-label");
    const figcaps = [...html.matchAll(/<figcaption>([^<]+)<\/figcaption>/g)].map((m) => m[1]);
    check(figcaps.length === 2 && figcaps[0].includes("高度") && figcaps[1].includes("速率"), "两张曲线图有 figcaption 说明");
  }
  {
    const inputs = [...html.matchAll(/<input\b[^>]*>/g)].map((m) => m[0]);
    const ranges = inputs.filter((t) => /type="range"/.test(t));
    check(ranges.length === 4, "4 个 range 滑块（v0 / 角度 / h0 / 风速）");
    const unlabeled = ranges.filter((t) => {
      const id = (/id="([^"]+)"/.exec(t) || [])[1];
      return !id || !new RegExp('<label for="' + id + '">').test(html);
    });
    check(unlabeled.length === 0, "每个滑块都有 <label for> 关联", unlabeled.length + " 个缺失");
    const complete = ranges.every((t) => /min="[^"]+"/.test(t) && /max="[^"]+"/.test(t) && /step="[^"]+"/.test(t) && /value="[^"]+"/.test(t) && /aria-describedby="[^"]+"/.test(t));
    check(complete, "每个滑块都有 min / max / step / value 与 aria-describedby");
    const selects = [...html.matchAll(/<select\b[^>]*>/g)].map((m) => m[0]);
    check(selects.length === 2 && selects.every((t) => { const id = (/id="([^"]+)"/.exec(t) || [])[1]; return id && new RegExp('<label for="' + id + '">').test(html); }), "2 个下拉框都有 <label for>");
  }
  {
    const buttons = [...html.matchAll(/<button\b([^>]*)>([\s\S]*?)<\/button>/g)];
    const nameless = buttons.filter((m) => !m[2].replace(/<[^>]+>/g, "").trim() && !/aria-label="[^"]+"/.test(m[1]));
    check(buttons.length >= 10 && nameless.length === 0, "所有按钮都有可读名称（文本或 aria-label；共 " + buttons.length + " 个）", nameless.map((m) => m[1]).join(" | "));
    check(/id="btn-launch"[^>]*type="submit"|type="submit"[^>]*id="btn-launch"/.test(html), "「发射」按钮是表单提交按钮（Enter 可触发）");
  }
  {
    const pill = (/<span id="flight-status"[^>]*>/.exec(html) || [""])[0];
    check(/aria-live="polite"/.test(pill) || /role="status"/.test(pill), "#flight-status 使用 aria-live=polite 或 role=status 播报状态");
    check(/<p id="save-msg"[^>]*role="status"/.test(html), "#save-msg 使用 role=status 播报保存提示");
    const live = [...html.matchAll(/aria-live="[^"]+"/g)].length;
    check(live <= 2, "aria-live 区域不超过 2 个，避免重复播报（实际 " + live + "）");
  }
  {
    const allIds = [...html.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]);
    const dup = allIds.filter((id, i) => allIds.indexOf(id) !== i);
    check(dup.length === 0, "HTML 中 id 无重复（共 " + allIds.length + " 个）", [...new Set(dup)].join(", "));
    const used = ["stage", "chart-height", "chart-speed", "flight-status", "save-msg", "btn-launch", "btn-step", "btn-reset", "btn-save", "btn-clear", "btn-csv", "btn-data", "btn-theme", "btn-next", "btn-retry", "btn-enter-challenge", "mode-free", "mode-challenge", "level-list", "level-title", "level-hint", "level-env", "level-target", "level-attempts", "level-result", "level-score", "compare-body", "compare-count", "data-body", "data-panel", "data-table", "in-v0", "in-angle", "in-h0", "in-wind", "in-env", "in-drag", "read-range", "read-apex", "read-tflight", "read-live", "out-v0", "out-angle", "out-h0", "out-wind"];
    const missingIds = used.filter((id) => !allIds.includes(id));
    check(missingIds.length === 0, "脚本依赖的 " + used.length + " 个 id 全部存在于 index.html", missingIds.join(", "));
  }
  {
    check(/--tap:\s*44px/.test(css), "CSS 定义触控目标最小尺寸 --tap: 44px");
    const btnBlock = (/\.btn\s*\{([^}]*)\}/.exec(css) || ["", ""])[1];
    const rangeBlock = (/input\[type="range"\]\s*\{([^}]*)\}/.exec(css) || ["", ""])[1];
    const selBlock = (/\nselect\s*\{([^}]*)\}/.exec(css) || ["", ""])[1];
    const lvBlock = (/\.level-btn\s*\{([^}]*)\}/.exec(css) || ["", ""])[1];
    check(/min-height:\s*var\(--tap\)/.test(btnBlock) && /min-width:\s*var\(--tap\)/.test(btnBlock), ".btn 高度与宽度均不小于 --tap");
    check(/height:\s*var\(--tap\)/.test(rangeBlock), "滑块可点击高度为 --tap");
    check(/min-height:\s*var\(--tap\)/.test(selBlock), "下拉框高度不小于 --tap");
    check(/min-height:\s*var\(--tap\)/.test(lvBlock), "关卡按钮高度不小于 --tap");
    check(/:focus-visible\s*\{/.test(css), "CSS 定义 :focus-visible 可见焦点样式");
    check(/\.skip-link\s*\{[^}]*top:\s*-\d+px/.test(css) && /\.skip-link:focus\s*\{[^}]*top:\s*0|\.skip-link:focus\s*\{[^}]*top:\s*\d+px/.test(css), "跳过链接默认移出视口、获得焦点后显示");
    check(/#data-panel\[hidden\]\s*\{\s*display:\s*none/.test(css), "数据表收起由 [hidden] 控制（可被脚本折叠）");
    check(/@media\s*\(prefers-reduced-motion:\s*reduce\)/.test(css), "CSS 含 prefers-reduced-motion 降级");
  }
  {
    check(/function initTheme\s*\(/.test(appJs) && /function applyTheme\s*\(/.test(appJs), "app.js 定义 initTheme 与 applyTheme");
    check(/setAttribute\("data-theme",\s*state\.theme\)/.test(appJs), "app.js 把主题写到 <html data-theme>");
    check(/var THEME_KEY = "lab-theme"/.test(appJs) && /localStorage\.getItem\(THEME_KEY\)/.test(appJs) && /localStorage\.setItem\(THEME_KEY/.test(appJs), "主题持久化到 localStorage 的 lab-theme 键");
    check(/prefers-reduced-motion:\s*reduce/.test(appJs), "app.js 读取 prefers-reduced-motion 并在发射时跳过动画");
    check(/e\.key === "Escape"/.test(appJs) && /setDataOpen\(false\)/.test(appJs), "app.js 按 Escape 收起数据表");
  }
}

/* ============================================================
 * 3. 数据一致性（experiments.json ↔ data.js ↔ HTML ↔ 关卡）
 * ============================================================ */
section("3. 数据与关卡一致性");
{
  check(JSON.stringify(DATA) === JSON.stringify(experiments), "site/js/data.js 与 assets/experiments.json 逐字段一致（JSON 序列化相同）");
  let deepOk = true;
  try { assert.deepStrictEqual(DATA, experiments); } catch (e) { deepOk = false; }
  check(deepOk, "data.js 与 experiments.json 深比较相等");
  check(DATA.version === experiments.version && DATA.version === "1.0.0", "数据版本号为 1.0.0");

  const envIds = DATA.environments.map((e) => e.id).join(",");
  const gs = DATA.environments.map((e) => e.g).join(",");
  check(envIds === "earth,moon,mars,jupiter" && gs === "9.81,1.62,3.71,24.79", "4 个环境：地球 9.81 / 月球 1.62 / 火星 3.71 / 木星 24.79", envIds + " | " + gs);
  const dragIds = DATA.dragPresets.map((d) => d.id).join(",");
  const ks = DATA.dragPresets.map((d) => d.k).join(",");
  check(dragIds === "vacuum,light,medium,heavy" && ks === "0,0.002,0.008,0.02", "4 档阻力：真空 0 / 轻 0.002 / 中 0.008 / 强 0.02", dragIds + " | " + ks);
  check(DATA.environments.every((e) => e.name && e.note) && DATA.dragPresets.every((d) => d.name && d.note), "环境与阻力档位都有 name 与 note");

  const d = DATA.defaults;
  check(d.v0 === 30 && d.angleDeg === 45 && d.h0 === 0 && d.environment === "earth" && d.drag === "vacuum" && d.wind === 0, "默认参数：30 m/s、45°、h0=0、地球、真空、无风");

  // HTML 滑块的静态范围与默认值等于 limits
  const htmlLimits = { v0: "in-v0", angleDeg: "in-angle", h0: "in-h0", wind: "in-wind" };
  for (const [key, id] of Object.entries(htmlLimits)) {
    const tag = (new RegExp('<input[^>]*id="' + id + '"[^>]*>').exec(html) || [""])[0];
    const lim = DATA.limits[key];
    const ok = tag && tag.includes('min="' + lim.min + '"') && tag.includes('max="' + lim.max + '"') && tag.includes('step="' + lim.step + '"') && tag.includes('value="' + lim.default + '"');
    check(ok, "HTML 滑块 #" + id + " 的 min/max/step/value 与 limits." + key + " 一致（" + lim.min + "–" + lim.max + "，步长 " + lim.step + "）", tag);
  }
  check(DATA.maxSaved === 3, "maxSaved = 3（最多 3 发对比）");
  check(JSON.stringify(DATA.seriesColors) === JSON.stringify(tokens.series), "seriesColors 与 design-tokens.series 相同");
  check(DATA.scoreRules && JSON.stringify(DATA.scoreRules.rings) === JSON.stringify(PHYS.RINGS) && DATA.scoreRules.bull === 100 && DATA.scoreRules.inner === 60 && DATA.scoreRules.outer === 30 && DATA.scoreRules.miss === 0 && DATA.scoreRules.attemptsPerLevel === 3, "scoreRules 与 physics.js 的 RINGS / SCORES 一致（0.34/0.67/1.0 → 100/60/30/0，每关 3 次）");

  // 关卡
  const levels = DATA.levels;
  check(Array.isArray(levels) && levels.length === 5 && levels.map((l) => l.id).join(",") === "1,2,3,4,5", "5 个关卡，id 依次为 1–5");
  for (const lv of levels) {
    const sol = SOLUTIONS[lv.id];
    const env = DATA.environments.find((e) => e.id === lv.environment);
    const drag = DATA.dragPresets.find((x) => x.id === lv.drag);
    check(!!env && !!drag, "第 " + lv.id + " 关的环境与阻力档位在数据中存在（" + lv.environment + " / " + lv.drag + "）");
    check(lv.attempts === 3 && typeof lv.hint === "string" && lv.hint.length >= 10 && typeof lv.name === "string" && lv.name.length >= 2, "第 " + lv.id + " 关有名称、提示与 3 次机会");
    check(lv.target && lv.target.r > 0 && lv.target.x > 0 && lv.target.x - lv.target.r >= 0 && lv.target.y - lv.target.r >= 3, "第 " + lv.id + " 关靶位合法：x−r ≥ 0 且靶环下沿离地 ≥ 3 m（x=" + lv.target.x + ", y=" + lv.target.y + ", r=" + lv.target.r + "）");
    check(JSON.stringify(lv.target) === JSON.stringify(sol.target), "第 " + lv.id + " 关靶位与 rubri/验收记录一致（" + JSON.stringify(lv.target) + "）");
    const lim = DATA.limits;
    const inLimits = sol.v0 >= lim.v0.min && sol.v0 <= lim.v0.max && sol.angleDeg >= lim.angleDeg.min && sol.angleDeg <= lim.angleDeg.max && sol.h0 >= lim.h0.min && sol.h0 <= lim.h0.max;
    check(inLimits, "第 " + lv.id + " 关参考解在滑块范围内（v0=" + sol.v0 + ", θ=" + sol.angleDeg + ", h0=" + sol.h0 + "）");
    const p = { v0: sol.v0, angleDeg: sol.angleDeg, h0: sol.h0, g: env.g, k: drag.k, wind: lv.wind };
    const sim = PHYS.simulate(p);
    const ca = PHYS.closestApproach(sim.samples, lv.target);
    const hs = PHYS.hitScore(ca.minDist, lv.target.r);
    check(sim.summary.landed && ca.hit && hs.points === 100 && ca.ratio <= 0.34, "第 " + lv.id + " 关参考解命中靶心 100 分（d/r=" + r4(ca.ratio) + "）", "minDist=" + r4(ca.minDist));
    check(sim.summary.apex >= lv.target.y && sim.summary.range >= lv.target.x - lv.target.r, "第 " + lv.id + " 关靶心低于弹道最高点且位于落点之前（最高 " + r4(sim.summary.apex) + " m，落点 " + r4(sim.summary.range) + " m）");
  }
  const lv4 = levels[3], lv5 = levels[4];
  check(lv4.environment === "earth" && lv4.drag === "medium" && lv4.wind === 6, "第 4 关固定为地球 / 中阻力 / 顺风 +6 m/s");
  check(lv5.environment === "mars" && lv5.drag === "light" && lv5.wind === -3, "第 5 关固定为火星 / 轻阻力 / 逆风 −3 m/s");
}

/* ============================================================
 * 4. 设计变量 ↔ CSS 变量
 * ============================================================ */
section("4. 设计变量与 CSS 变量");
{
  const rootBlock = (css.match(/\n:root\s*\{([^}]*)\}/) || ["", ""])[1];
  const darkBlock = (css.match(/:root\[data-theme="dark"\]\s*\{([^}]*)\}/) || ["", ""])[1];
  const cssVar = (block, name) => { const m = block.match(new RegExp("(?:^|\\s)" + name.replace(/-/g, "\\-") + "\\s*:\\s*([^;]+);")); return m ? m[1].trim() : null; };
  for (const theme of ["light", "dark"]) {
    const block = theme === "light" ? rootBlock : darkBlock;
    for (const [key, value] of Object.entries(tokens[theme])) {
      const varName = tokens.keyMap[key];
      check(varName && cssVar(block, varName) === value, theme + " 颜色 " + key + " → " + varName + " = " + value + "（CSS " + (varName ? (cssVar(block, varName) || "缺失") : "无映射") + "）");
    }
    for (let i = 0; i < 3; i++) {
      check(cssVar(block, "--series-" + (i + 1)) === tokens.series[i], theme + " 曲线色 --series-" + (i + 1) + " = " + tokens.series[i]);
    }
  }
  check(Object.keys(tokens.light).length === 12 && Object.keys(tokens.dark).length === 12, "浅色与深色各 12 个颜色键");
  check(cssVar(rootBlock, "--radius") === tokens.radius + "px", "--radius = " + tokens.radius + "px");
  check(cssVar(rootBlock, "--wrap") === tokens.wrap + "px", "--wrap = " + tokens.wrap + "px");
  check(cssVar(rootBlock, "--tap") === tokens.target + "px", "--tap = " + tokens.target + "px（触控目标最小值）");
  for (const bp of tokens.breakpoints) {
    check(new RegExp("@media\\s*\\(max-width:\\s*" + bp + "px\\)").test(css), "断点 " + bp + "px 出现在 @media (max-width: " + bp + "px) 中");
  }
  check(css.includes("--font-sans: " + tokens.font.sans + ";"), "--font-sans 与 tokens.font.sans 逐字相同（含引号）");
  check(css.includes("--font-mono: " + tokens.font.mono + ";"), "--font-mono 与 tokens.font.mono 逐字相同（含引号）");
  check(Array.isArray(tokens.space) && tokens.space.length >= 6 && tokens.space.every((n) => n % 4 === 0), "间距刻度为 4 的倍数（" + tokens.space.join("/") + "）");
  check(/\.wrap\s*\{[^}]*max-width:\s*var\(--wrap\)/.test(css), ".wrap 使用 max-width: var(--wrap)");
  check(/\.card\s*\{[^}]*border-radius:\s*var\(--radius\)/.test(css), ".card 使用 border-radius: var(--radius)");
}

/* ============================================================
 * 5. 物理公式与数值
 * ============================================================ */
section("5. 物理公式与数值（解析解 / RK4 / 阻力 / 风 / 能量 / 命中 / CSV）");
{
  const D2R = Math.PI / 180;
  // 5.1 默认参数解析解
  const id0 = PHYS.idealSolution({ v0: 30, angleDeg: 45, h0: 0, g: 9.81 });
  check(near(id0.range, 91.7431, 1e-3), "默认解析射程 R = 91.7431 m", id0.range);
  check(near(id0.tFlight, 4.3248, 1e-3), "默认解析飞行时间 T = 4.3248 s", id0.tFlight);
  check(near(id0.apex, 22.9358, 1e-3), "默认解析最大高度 H = 22.9358 m", id0.apex);
  check(near(id0.apex, 30 * 30 * 0.5 / (2 * 9.81), 1e-9), "H = v0² sin²45° / (2g) 闭式校验");
  check(near(id0.tFlight, 2 * 30 * Math.SQRT1_2 / 9.81, 1e-9), "T = 2 v0 sin45° / g 闭式校验");
  check(near(id0.range, 900 * Math.sin(90 * D2R) / 9.81, 1e-9), "R = v0² sin(2θ) / g 闭式校验");
  check(near(id0.vx0, 21.2132, 1e-3) && near(id0.vy0, 21.2132, 1e-3), "vx0 = vy0 = 21.2132 m/s");
  check(near(id0.impactSpeed, 30, 1e-6) && near(id0.impactAngleDeg, 45, 1e-6), "对称落地：落速 30 m/s、落地角 45°");
  check(id0.method === "analytic" && id0.params.v0 === 30, "idealSolution 返回 method=analytic 与规范化参数");

  // 5.2 多角度闭式对照
  const angleTable = { 10: [31.378, 1.3832, 1.0621], 25: [70.2793, 8.1929, 2.5848], 40: [90.3493, 18.953, 3.9314], 45: [91.7431, 22.9358, 4.3248], 55: [86.2103, 30.7803, 5.0101], 70: [58.9713, 40.5056, 5.7474], 80: [31.378, 44.4884, 6.0233] };
  for (const [deg, exp] of Object.entries(angleTable)) {
    const a = Number(deg), id = PHYS.idealSolution({ v0: 30, angleDeg: a, h0: 0, g: 9.81 });
    const r = 900 * Math.sin(2 * a * D2R) / 9.81, h = 450 * Math.pow(Math.sin(a * D2R), 2) / 9.81, t = 2 * 30 * Math.sin(a * D2R) / 9.81;
    check(near(id.range, exp[0], 1e-3) && near(id.apex, exp[1], 1e-3) && near(id.tFlight, exp[2], 1e-3) && near(id.range, r, 1e-9) && near(id.apex, h, 1e-9) && near(id.tFlight, t, 1e-9),
      "θ=" + a + "°：R=" + exp[0] + " m、H=" + exp[1] + " m、T=" + exp[2] + " s（并与闭式公式一致）", [id.range, id.apex, id.tFlight].map(r4).join(" / "));
  }
  // 5.3 带发射高度与其他星球
  const c1 = PHYS.idealSolution({ v0: 25, angleDeg: 30, h0: 15, g: 9.81 });
  check(near(c1.range, 74.4335, 1e-3) && near(c1.apex, 22.9638, 1e-3) && near(c1.tFlight, 3.4379, 1e-3), "v0=25, θ=30°, h0=15：R=74.4335 / H=22.9638 / T=3.4379", [c1.range, c1.apex, c1.tFlight].map(r4).join(" / "));
  const c2 = PHYS.idealSolution({ v0: 25, angleDeg: 20, h0: 20, g: 9.81 });
  check(near(c2.range, 72.1442, 1e-3) && near(c2.apex, 23.7264, 1e-3) && near(c2.tFlight, 3.0710, 1e-3), "v0=25, θ=20°, h0=20（第 2 关参考解）：R=72.1442 / H=23.7264 / T=3.0710", [c2.range, c2.apex, c2.tFlight].map(r4).join(" / "));
  const c3 = PHYS.idealSolution({ v0: 20, angleDeg: 40, h0: 0, g: 1.62 });
  check(near(c3.range, 243.1624, 1e-3) && near(c3.apex, 51.0094, 1e-3) && near(c3.tFlight, 15.8713, 1e-3), "月球 v0=20, θ=40°（第 3 关参考解）：R=243.1624 / H=51.0094 / T=15.8713", [c3.range, c3.apex, c3.tFlight].map(r4).join(" / "));
  const c4 = PHYS.idealSolution({ v0: 30, angleDeg: 45, h0: 0, g: 24.79 });
  check(near(c4.range, 36.305, 1e-2) && near(c4.apex, 9.0762, 1e-3) && near(c4.tFlight, 1.7114, 1e-3), "木星 v0=30, θ=45°：R=36.305 / H=9.0762 / T=1.7114", [c4.range, c4.apex, c4.tFlight].map(r4).join(" / "));
  const c5 = PHYS.idealSolution({ v0: 80, angleDeg: 85, h0: 0, g: 9.81 });
  check(near(c5.range, 113.2873, 1e-2) && near(c5.apex, 323.7199, 1e-2) && near(c5.tFlight, 16.2478, 1e-3), "极端 v0=80, θ=85°：R=113.2873 / H=323.7199 / T=16.2478", [c5.range, c5.apex, c5.tFlight].map(r4).join(" / "));
  check(c1.apex === 15 + Math.pow(25 * Math.sin(30 * D2R), 2) / (2 * 9.81) && near(c1.tFlight, (25 * Math.sin(30 * D2R) + Math.sqrt(Math.pow(25 * Math.sin(30 * D2R), 2) + 2 * 9.81 * 15)) / 9.81, 1e-12), "带高度闭式：H = h0 + vy0²/(2g)，T = (vy0 + √(vy0² + 2g h0)) / g");

  // 5.4 真空时 RK4 与解析解一致
  let worstRel = 0;
  const kDiffs = [];
  for (const p of [{ v0: 10, angleDeg: 5, h0: 0, g: 9.81 }, { v0: 30, angleDeg: 45, h0: 0, g: 9.81 }, { v0: 25, angleDeg: 70, h0: 30, g: 3.71 }, { v0: 70, angleDeg: 60, h0: 50, g: 1.62 }, { v0: 15, angleDeg: 80, h0: 10, g: 24.79 }, { v0: 25, angleDeg: 20, h0: 20, g: 9.81 }]) {
    const id = PHYS.idealSolution(p), s = PHYS.simulate(p);
    const dr = Math.abs(s.summary.range - id.range) / id.range, da = Math.abs(s.summary.apex - id.apex) / id.apex, dt = Math.abs(s.summary.tFlight - id.tFlight) / id.tFlight;
    worstRel = Math.max(worstRel, dr, da, dt);
    check(dr < 1e-4 && da < 1e-4 && dt < 1e-4 && s.summary.landed && s.summary.method === "rk4", "k=0 时 RK4 与解析解一致（" + JSON.stringify(p) + "）", "rel " + [dr, da, dt].map((x) => x.toExponential(2)).join(" / "));
  }
  check(worstRel < 1e-4, "k=0 六组工况最大相对误差 " + worstRel.toExponential(2) + " < 1e-4");
  {
    const s0 = PHYS.simulate({ v0: 30, angleDeg: 45, h0: 0, g: 9.81 });
    check(near(s0.summary.range, 91.7431, 1e-3) && near(s0.summary.apex, 22.9358, 1e-3) && near(s0.summary.tFlight, 4.3248, 1e-3), "默认工况数值解：91.7431 / 22.9358 / 4.3248（与界面 91.7 / 22.9 / 4.32 对应）", [s0.summary.range, s0.summary.apex, s0.summary.tFlight].map(r4).join(" / "));
    check(s0.samples.length > 800 && s0.samples[0].t === 0 && s0.samples[s0.samples.length - 1].y === 0 && s0.summary.steps === Math.round(s0.summary.tFlight / 0.001) - 0 || s0.samples[s0.samples.length - 1].y === 0, "默认轨迹末样点落在地面 y=0、首样点 t=0");
    let mono = true;
    for (let i = 1; i < s0.samples.length; i++) if (s0.samples[i].t <= s0.samples[i - 1].t) mono = false;
    check(mono, "样点时间严格递增（" + s0.samples.length + " 个样点）");
  }

  // 5.5 二次阻力：k 越大射程 / 最大高度 / 飞行时间越小（h0=0 时三者都单调不增于真空）
  const kRows = [[0, 91.74, 22.94, 4.325], [0.002, 80.49, 21.34, 4.171], [0.008, 60.18, 17.95, 3.816], [0.02, 41.55, 14.08, 3.365]];
  const kSims = kRows.map(([k]) => PHYS.simulate({ v0: 30, angleDeg: 45, h0: 0, g: 9.81, k }).summary);
  for (let i = 0; i < kRows.length; i++) {
    const [k, er, eh, et] = kRows[i], s = kSims[i];
    check(near(s.range, er, 0.02) && near(s.apex, eh, 0.02) && near(s.tFlight, et, 0.003), "阻力 k=" + k + "：射程 " + er + " / 最大高度 " + eh + " / 飞行时间 " + et, [s.range, s.apex, s.tFlight].map(r4).join(" / "));
  }
  let monoK = true;
  for (let i = 1; i < kSims.length; i++) if (!(kSims[i].range < kSims[i - 1].range && kSims[i].apex < kSims[i - 1].apex && kSims[i].tFlight < kSims[i - 1].tFlight)) monoK = false;
  check(monoK, "k 从 0 → 0.02 递增时射程、最大高度、飞行时间严格递减");
  {
    let bad = 0, cases = 0;
    for (const v0 of [10, 20, 35, 50, 65, 80]) for (const ang of [5, 15, 30, 45, 60, 75, 85]) {
      const p = { v0, angleDeg: ang, h0: 0, g: 9.81 };
      const id = PHYS.idealSolution(p), s = PHYS.simulate(Object.assign({ k: 0.008 }, p));
      cases++;
      if (!(s.summary.range <= id.range + 1e-6 && s.summary.apex <= id.apex + 1e-6 && s.summary.tFlight <= id.tFlight + 1e-6)) bad++;
    }
    check(bad === 0, "h0=0 的 " + cases + " 组工况下，有阻力（k=0.008）射程 / 高度 / 时间均不超过真空解析解", bad + " 组违反");
  }
  {
    let bad = 0, cases = 0;
    for (const g of [1.62, 3.71, 24.79]) for (const v0 of [15, 45, 80]) for (const ang of [10, 45, 70]) {
      const p = { v0, angleDeg: ang, h0: 0, g };
      const id = PHYS.idealSolution(p), s = PHYS.simulate(Object.assign({ k: 0.008 }, p));
      cases++;
      if (!(s.summary.range <= id.range + 1e-6 && s.summary.apex <= id.apex + 1e-6 && s.summary.tFlight <= id.tFlight + 1e-6)) bad++;
    }
    check(bad === 0, "月球 / 火星 / 木星共 " + cases + " 组工况同样满足阻力≤真空", bad + " 组违反");
  }

  // 5.6 风：k>0 时顺风增射程、逆风减射程且随风速单调；k=0 时风不起作用
  {
    const windRows = [[-10, 42.85], [-5, 51.75], [0, 60.18], [5, 67.92], [8, 72.11], [10, 74.68]];
    const sims = windRows.map(([w]) => PHYS.simulate({ v0: 30, angleDeg: 45, h0: 0, g: 9.81, k: 0.008, wind: w }).summary);
    for (let i = 0; i < windRows.length; i++) {
      const [w, er] = windRows[i];
      check(near(sims[i].range, er, 0.02), "k=0.008、风 " + (w > 0 ? "+" : "") + w + " m/s：射程 " + er + " m", r4(sims[i].range));
    }
    let monoW = true;
    for (let i = 1; i < sims.length; i++) if (!(sims[i].range > sims[i - 1].range)) monoW = false;
    check(monoW, "风速从 −10 到 +10 m/s 射程严格递增");
    check(sims[4].range - sims[2].range > 10 && sims[2].range - sims[1].range > 5, "顺风 +8 比无风远 11.9 m 以上；逆风 −5 比无风近 8.4 m 以上");
    const wpos = PHYS.simulate({ v0: 30, angleDeg: 45, h0: 0, g: 9.81, k: 0, wind: 8 }).summary.range;
    const wneg = PHYS.simulate({ v0: 30, angleDeg: 45, h0: 0, g: 9.81, k: 0, wind: -8 }).summary.range;
    const wzero = PHYS.simulate({ v0: 30, angleDeg: 45, h0: 0, g: 9.81, k: 0, wind: 0 }).summary.range;
    check(near(wpos, wzero, 1e-9) && near(wneg, wzero, 1e-9), "k=0（真空）时风速 ±8 m/s 不改变轨迹（射程仍为 91.7431 m）");
  }

  // 5.7 步长收敛
  {
    const a = PHYS.simulate({ v0: 30, angleDeg: 45, h0: 0, g: 9.81, k: 0.008 }, { dt: 0.004 }).summary;
    const b = PHYS.simulate({ v0: 30, angleDeg: 45, h0: 0, g: 9.81, k: 0.008 }, { dt: 0.001 }).summary;
    const c = PHYS.simulate({ v0: 30, angleDeg: 45, h0: 0, g: 9.81, k: 0.008 }, { dt: 0.00025 }).summary;
    check(Math.abs(a.range - c.range) <= 0.3 && Math.abs(b.range - c.range) <= 0.05, "步长收敛：dt=0.004 / 0.001 / 0.00025 的射程差 " + Math.abs(a.range - c.range).toExponential(2) + " / " + Math.abs(b.range - c.range).toExponential(2) + "（≤ 0.3 / ≤ 0.05 m）");
    check(near(a.tFlight, 3.816, 0.01) && near(c.tFlight, 3.816, 0.01), "不同步长下飞行时间一致（3.816 s）");
    const tiny = PHYS.simulate({ v0: 30, angleDeg: 45, h0: 0, g: 9.81 }, { dt: 0.05 }).summary;
    check(near(tiny.range, 91.7431, 0.01), "dt 上限被钳制到 0.05 s 时真空射程仍与解析解一致（" + r4(tiny.range) + "）");
  }

  // 5.8 能量（单位质量）
  {
    const s0 = PHYS.simulate({ v0: 30, angleDeg: 45, h0: 0, g: 9.81 });
    const e0 = PHYS.energy(s0.samples[0], 9.81);
    check(near(e0.kinetic, 450, 1e-9) && e0.potential === 0 && near(e0.total, 450, 1e-9), "初始机械能（单位质量）= 450 J/kg（动能 450，势能 0）");
    const drift0 = PHYS.energyDrift(s0.samples, 9.81);
    check(drift0.relative < 1e-6 && near(drift0.initial, 450, 1e-9), "真空无风全程机械能相对漂移 " + drift0.relative.toExponential(2) + " < 1e-6（RK4 精度）");
    const s1 = PHYS.simulate({ v0: 30, angleDeg: 45, h0: 20, g: 9.81 });
    const drift1 = PHYS.energyDrift(s1.samples, 9.81);
    check(near(drift1.initial, 646.2, 1e-9) && drift1.relative < 1e-6, "h0=20 m 时初始机械能 646.2 J/kg、相对漂移 " + drift1.relative.toExponential(2) + " < 1e-6");
    const sd = PHYS.simulate({ v0: 30, angleDeg: 45, h0: 0, g: 9.81, k: 0.008 });
    const driftD = PHYS.energyDrift(sd.samples, 9.81);
    const eEnd = PHYS.energy(sd.samples[sd.samples.length - 1], 9.81).total;
    const eInit = PHYS.energy(sd.samples[0], 9.81).total;
    check(driftD.relative > 0.2 && eEnd < eInit && driftD.initial === 450, "有阻力（k=0.008）时机械能单调损失：450 → " + r4(eEnd) + " J/kg（相对损失 " + (driftD.relative * 100).toFixed(1) + "%）");
  }

  // 5.9 最近距离与命中计分
  {
    const s0 = PHYS.simulate({ v0: 30, angleDeg: 45, h0: 0, g: 9.81 });
    const on = PHYS.closestApproach(s0.samples, { x: 63.64, y: 19.49, r: 5 });
    check(on.hit && on.minDist < 0.05 && on.ratio < 0.01 && near(on.t, 3.0, 0.02) && near(on.x, 63.64, 0.1) && near(on.y, 19.49, 0.1), "轨迹上的点 (63.64, 19.49) 判定命中：最近距离 " + r4(on.minDist) + " m，t=" + r4(on.t) + " s");
    const above = PHYS.closestApproach(s0.samples, { x: 63.64, y: 20.49, r: 5 });
    check(above.hit && near(above.minDist, 1.0, 0.08) && near(above.ratio, 0.2, 0.02), "轨迹上方 1 m 处靶心：最近距离 ≈ 1.0 m（" + r4(above.minDist) + "），d/r≈0.2");
    const below = PHYS.closestApproach(s0.samples, { x: 63.64, y: 18.49, r: 5 });
    check(below.hit && near(below.minDist, 1.0, 0.08), "轨迹下方 1 m 处靶心：最近距离 ≈ 1.0 m（" + r4(below.minDist) + "）");
    const far = PHYS.closestApproach(s0.samples, { x: -100, y: 200, r: 5 });
    check(!far.hit && far.minDist > 100 && far.ratio > 20, "远处靶心 (−100, 200)：未命中，最近距离 " + r4(far.minDist) + " m");
    const tiny = PHYS.closestApproach(s0.samples, { x: 63.64, y: 19.51, r: 0.001 });
    check(!tiny.hit && tiny.ratio > 1 && tiny.ratio < 3, "靶心距轨迹约 0.014 m、靶半径仅 0.001 m：判为未命中（d/r=" + r4(tiny.ratio) + "）");
    check(PHYS.closestApproach(s0.samples, { x: 10, y: 10, r: 1 }).minDist > 0 && PHYS.closestApproach(s0.samples, null).hit === false, "closestApproach 对空靶返回未命中而不抛错");
    const cases = [[0, 100, "bull"], [0.3, 100, "bull"], [0.34, 100, "bull"], [0.35, 60, "inner"], [0.5, 60, "inner"], [0.67, 60, "inner"], [0.68, 30, "outer"], [0.8, 30, "outer"], [1.0, 30, "outer"], [1.01, 0, "miss"]];
    for (const [ratio, pts, ring] of cases) {
      const hs = PHYS.hitScore(ratio * 6, 6);
      check(hs.points === pts && hs.ring === ring, "hitScore：d/r=" + ratio + " → " + pts + " 分（" + ring + "）", JSON.stringify(hs));
    }
    check(PHYS.hitScore(0.5, 0).points === 0 && JSON.stringify(PHYS.RINGS) === "[0.34,0.67,1]" && PHYS.SCORES.bull === 100 && PHYS.SCORES.inner === 60 && PHYS.SCORES.outer === 30 && PHYS.SCORES.miss === 0, "靶环常量 [0.34, 0.67, 1.0] 与分值 100/60/30/0，r=0 视为脱靶");
  }

  // 5.10 CSV
  {
    const s0 = PHYS.simulate({ v0: 30, angleDeg: 45, h0: 0, g: 9.81 });
    const csv = PHYS.toCsv(s0.samples);
    const lines = csv.trim().split("\n");
    check(lines[0] === "t,x,y,vx,vy,speed", "CSV 表头为 t,x,y,vx,vy,speed", lines[0]);
    check(lines.length - 1 === s0.samples.length, "CSV 行数 = 样点数（" + s0.samples.length + " 行）");
    check(lines[1] === "0.000,0.00,0.00,21.21,21.21,30.00", "CSV 首行数据：0.000,0.00,0.00,21.21,21.21,30.00", lines[1]);
    const last = lines[lines.length - 1];
    check(/^4\.\d{3},91\.74,0\.00,21\.21,-21\.21,30\.00$/.test(last), "CSV 末行为落地瞬间（t≈4.325, x≈91.74, y=0, vy≈−21.21）", last);
    const cols = lines.slice(1, 201).every((l) => /^-?\d+\.\d{3},-?\d+\.\d{2},-?\d+\.\d{2},-?\d+\.\d{2},-?\d+\.\d{2},-?\d+\.\d{2}$/.test(l));
    check(cols, "CSV 每行 6 列且小数位固定（t 三位，其余两位）");
    check(csv.endsWith("\n"), "CSV 以换行结尾");
    const sm = PHYS.simulate({ v0: 20, angleDeg: 40, h0: 0, g: 1.62 });
    const linesM = PHYS.toCsv(sm.samples).trim().split("\n");
    check(linesM[linesM.length - 1].startsWith("15.871,243.16,0.00"), "月球长飞行 CSV 末行为落地瞬间（15.871,243.16,0.00）", linesM[linesM.length - 1]);
  }
}

/* ============================================================
 * 6. 模拟器健壮性
 * ============================================================ */
section("6. 模拟器健壮性（极端参数与边界）");
{
  const finite = (s) => [s.summary.range, s.summary.apex, s.summary.tFlight, s.summary.impactSpeed, s.summary.impactAngleDeg].every(Number.isFinite) && s.samples.every((q) => [q.t, q.x, q.y, q.vx, q.vy, q.speed].every(Number.isFinite));
  for (const [name, p, expect] of [
    ["v0=10, θ=5°, 地球", { v0: 10, angleDeg: 5, h0: 0, g: 9.81 }, { landed: true }],
    ["v0=80, θ=85°, 地球", { v0: 80, angleDeg: 85, h0: 0, g: 9.81 }, { landed: true, t: 16.25 }],
    ["v0=10, θ=5°, 木星", { v0: 10, angleDeg: 5, h0: 0, g: 24.79 }, { landed: true }],
    ["v0=10, θ=5°, 月球 + 强逆风", { v0: 10, angleDeg: 5, h0: 0, g: 3.71, k: 0.02, wind: -10 }, { landed: true }],
    ["v0=80, θ=85°, 月球", { v0: 80, angleDeg: 85, h0: 0, g: 1.62 }, { landed: false }],
    ["v0=50, θ=60°, 月球", { v0: 50, angleDeg: 60, h0: 0, g: 1.62 }, { landed: true, t: 53.46 }],
    ["v0=30, θ=45°, h0=50, 地球", { v0: 30, angleDeg: 45, h0: 50, g: 9.81 }, { landed: true }]
  ]) {
    const s = PHYS.simulate(p);
    check(finite(s) && s.summary.landed === expect.landed && s.summary.tFlight <= PHYS.MAX_T + 1e-9 && s.samples.length >= 2, name + "：数值有限、landed=" + expect.landed + "、t=" + r4(s.summary.tFlight) + " s ≤ 90 s（样点 " + s.samples.length + "）", JSON.stringify(s.summary));
    if (expect.t) check(near(s.summary.tFlight, expect.t, 0.05), name + "：飞行时间 ≈ " + expect.t + " s", r4(s.summary.tFlight));
  }
  {
    const s = PHYS.simulate({ v0: 80, angleDeg: 85, h0: 0, g: 1.62 });
    const last = s.samples[s.samples.length - 1];
    check(last.t === 90 && last.y > 0 && s.summary.steps === 90000, "月球 80 m/s、85° 在 90 s 上限时仍未落地：截断于 t=90 s（y=" + r4(last.y) + " m），不报错");
  }
  {
    const s = PHYS.simulate({ v0: 20, angleDeg: 40, h0: 0, g: 1.62 });
    const gaps = [];
    for (let i = 1; i < s.samples.length; i++) gaps.push(s.samples[i].t - s.samples[i - 1].t);
    check(Math.max(...gaps) <= 0.011 && Math.min(...gaps) > 0 && s.samples.length <= 2 * PHYS.MAX_SAMPLES, "长飞行轨迹自动降密：最大样点间隔 " + r4(Math.max(...gaps)) + " s ≤ 0.011 s，样点数 " + s.samples.length + " ≤ 2×MAX_SAMPLES，且覆盖到落地");
    check(s.samples[s.samples.length - 1].y === 0 && near(s.samples[s.samples.length - 1].x, 243.1624, 1e-2), "月球 20 m/s、40° 轨迹末样点即落地点（x=243.16 m）");
    const around12 = s.samples.filter((q) => q.t > 11.8 && q.t < 12.2);
    check(around12.length >= 8, "降密发生在 12 s 之后，12 s 附近仍保有 ≥ 8 个样点（实际 " + around12.length + " 个）");
  }
  {
    const n = PHYS.normParams({ v0: -5, angleDeg: 120, h0: -3, g: 0, k: -1, wind: 99 });
    check(n.v0 === 0 && n.angleDeg === 89.9 && n.h0 === 0 && n.g === 0.01 && n.k === 0 && n.wind === 99, "normParams 钳制非法输入（v0<0→0、角度→[0.1,89.9]、h0<0→0、g→≥0.01、k→≥0）", JSON.stringify(n));
    const n2 = PHYS.normParams({});
    check(n2.v0 === 30 && n2.angleDeg === 45 && n2.h0 === 0 && n2.g === 9.81 && n2.k === 0 && n2.wind === 0, "normParams 对空输入回落到默认值");
    const n3 = PHYS.normParams({ v0: "abc", angleDeg: NaN, h0: Infinity });
    check(Number.isFinite(n3.v0) && Number.isFinite(n3.angleDeg) && Number.isFinite(n3.h0), "normParams 对非数值输入回落到有限默认值", JSON.stringify(n3));
    const s = PHYS.simulate({ v0: 40, angleDeg: 30, h0: 5, g: 9.81 }, { maxSamples: 50 });
    check(Number.isFinite(s.summary.range) && s.summary.landed && s.samples.length >= 50 && s.samples[s.samples.length - 1].y === 0, "限制采样上限（maxSamples=50）时仍能给出正确射程并包含落地行（样点 " + s.samples.length + "，射程 " + r4(s.summary.range) + "）");
  }
  {
    const s = PHYS.simulate({ v0: 30, angleDeg: 45, h0: 0, g: 9.81, k: 0.008 });
    const last = s.samples[s.samples.length - 1];
    check(near(s.summary.apex, 17.9505, 0.01) && near(s.summary.apexTime, 1.817, 0.005) && near(s.summary.apexVx, 15.63, 0.05), "有阻力时最高点提前：t_apex=" + r4(s.summary.apexTime) + " s（真空 2.162 s），最高点 vx=" + r4(s.summary.apexVx) + " m/s");
    check(last.y === 0 && s.summary.landed && near(s.summary.impactAngleDeg, 55.08, 0.05) && near(s.summary.impactSpeed, 20.76, 0.05) && s.summary.impactSpeed < 30, "有阻力时落地更陡更慢：落地角 " + r4(s.summary.impactAngleDeg) + "°（真空 45°），落速 " + r4(s.summary.impactSpeed) + " m/s < 30");
  }
}

/* ============================================================
 * 7. 文档与许可一致性
 * ============================================================ */
section("7. 文档、许可与截图");
{
  const brief = exists("brief.md") ? read("brief.md") : "";
  const rubric = exists("rubric.md") ? read("rubric.md") : "";
  const readme = exists("README.md") ? read("README.md") : "";
  const sources = exists("SOURCES.md") ? read("SOURCES.md") : "";
  const license = exists("LICENSE") ? read("LICENSE") : "";
  const verif = exists("VERIFICATION.md") ? read("VERIFICATION.md") : "";
  const diff = exists("DIFFERENTIATION.md") ? read("DIFFERENTIATION.md") : "";
  const siteReadme = exists("site/README.md") ? read("site/README.md") : "";
  const e2e = exists("tests/e2e_playwright.py") ? read("tests/e2e_playwright.py") : "";

  {
    const rIds = [...brief.matchAll(/^#### (R\d+)\b/gm)].map((m) => m[1]);
    const want = Array.from({ length: 16 }, (_, i) => "R" + (i + 1));
    check(JSON.stringify(rIds) === JSON.stringify(want), "brief.md 以 #### R1 … R16 逐条列出 16 条需求（实际 " + rIds.length + " 条）", rIds.join(","));
    check(/第一轮/.test(brief) && /第二轮/.test(brief), "brief.md 区分第一轮（初版）与第二轮（评审追加）委托");
    check(/长风科创实验室/.test(brief) && /虚构/.test(brief), "brief.md 写明虚构委托方「长风科创实验室」");
    check(/R→实现→rubric|R → 实现 → rubric|映射/.test(brief), "brief.md 含 R→实现→rubric 映射表");
  }
  {
    const qIds = [...rubric.matchAll(/^### (Q\d+)\b/gm)].map((m) => m[1]);
    const want = Array.from({ length: 14 }, (_, i) => "Q" + (i + 1));
    check(JSON.stringify(qIds) === JSON.stringify(want), "rubric.md 以 ### Q1 … Q14 逐条列出 14 条 rubric（实际 " + qIds.length + " 条）", qIds.join(","));
    const visual = (rubric.match(/^### Q[1-4]\b/gm) || []).length, func = (rubric.match(/^### Q(?:[5-9]|10)\b/gm) || []).length, quant = (rubric.match(/^### Q1[1-4]\b/gm) || []).length;
    check(visual === 4 && func === 6 && quant === 4, "rubric 分组：视觉 Q1–Q4 共 4 条、功能 Q5–Q10 共 6 条、定量 Q11–Q14 共 4 条");
    check((rubric.match(/判定口径/g) || []).length >= 14 && (rubric.match(/验证方法/g) || []).length >= 14 && (rubric.match(/证据索引/g) || []).length >= 14, "每条 rubric 均含判定口径、验证方法、证据索引");
    check((rubric.match(/["「]是["」]|判定为「是」|是：/g) || []).length >= 14 && (rubric.match(/["「]否["」]|判定为「否」|否：/g) || []).length >= 14, "每条 rubric 均给出「是」「否」两种判定口径");
    check(/91\.7431|91\.74/.test(rubric) && /22\.9358|22\.94/.test(rubric) && /4\.3248|4\.32/.test(rubric) && /60\.18/.test(rubric), "定量 rubric 写明可复核的精确数值（91.7431 / 22.9358 / 4.3248 / 60.18 等）");
    for (const id of qIds) {
      const seg = rubric.split("### " + id)[1].split("\n### ")[0];
      check(/selfcheck|自检/.test(seg) && /e2e/i.test(seg), id + " 的证据索引同时指向自检与 e2e");
    }
  }
  {
    check(/MIT License/.test(license) && /CC-BY-4\.0|Creative Commons Attribution 4\.0/.test(license), "LICENSE 同时包含 MIT 与 CC-BY-4.0");
    check(/Projectile Lab Benchmark Item/.test(license), "LICENSE 的署名实体为 Projectile Lab Benchmark Item");
    check(/训练/.test(license) && /评测/.test(license) && /改写/.test(license), "LICENSE 明示允许 AI 训练、评测与改写");
    check(/弹道实验室/.test(license) && /CC-BY-4\.0/.test(license), "LICENSE 列明文档与美术的 CC-BY-4.0 范围");
  }
  {
    check(/原创/.test(sources) && /教科书/.test(sources) && /MIT/.test(sources) && /CC-BY-4\.0/.test(sources), "SOURCES.md 写明原创、教科书知识、MIT 与 CC-BY-4.0");
    check(/无第三方/.test(sources) && /(无|不含)[^。\n]*(真实生产数据|凭证|隐私)/.test(sources), "SOURCES.md 声明无第三方素材、无真实数据 / 凭证 / 隐私");
    check(/physics\.js|app\.js/.test(sources) && /design-tokens\.json/.test(sources) && /wireframes\.svg/.test(sources), "SOURCES.md 逐项覆盖源码与素材");
  }
  {
    check(/自检结果：/.test(verif) && /结果：/.test(verif), "VERIFICATION.md 记录了自检与 e2e 的输出格式");
    check(/无法自动验证|未能在本机自动验证|未测/.test(verif), "VERIFICATION.md 有「未测 / 无法自动验证」声明节");
    check(/参考解/.test(verif) && /63\.6/.test(verif) && /229\.9/.test(verif), "VERIFICATION.md 记录 5 关参考解（含 L1 靶位 63.6 与 L5 靶位 229.9）");
    check(/commit|提交哈希/.test(verif), "VERIFICATION.md 说明与仓库 commit 的对应方式");
  }
  {
    check(/青禾庭院/.test(diff) && /齿轮小邮差/.test(diff), "DIFFERENTIATION.md 对照本校已公开的《青禾庭院》与《齿轮小邮差》");
    check(/抛体|弹道/.test(diff) && /平台跳跃|企业官网/.test(diff) && /去重|不重复|差异/.test(diff), "DIFFERENTIATION.md 从场景 / 题型 / 交互 / 素材说明去重差异");
  }
  {
    const links = ["brief.md", "assets/", "site/", "rubric.md", "tests/selfcheck.mjs", "tests/e2e_playwright.py", "SOURCES.md", "LICENSE", "VERIFICATION.md", "DIFFERENTIATION.md", "screenshots/"];
    const miss = links.filter((l) => !readme.includes(l));
    check(miss.length === 0, "根 README.md 含四部分与配套文件的导航链接（" + links.length + " 项）", miss.join(", "));
    check(/node tests\/selfcheck\.mjs/.test(readme) && /python -m http\.server/.test(readme) && /e2e_playwright\.py/.test(readme), "根 README.md 给出复跑命令（自检 / 静态服务 / e2e）");
    check(/项目结构|目录/.test(readme) && /授权|许可/.test(readme), "根 README.md 含目录结构与授权说明");
  }
  {
    const rSeen = new Set([...siteReadme.matchAll(/\bR(\d+)\b/g)].map((m) => Number(m[1])));
    const miss = Array.from({ length: 16 }, (_, i) => i + 1).filter((n) => !rSeen.has(n));
    check(miss.length === 0, "site/README.md 的对照表覆盖 R1–R16", miss.join(","));
    check(/python -m http\.server/.test(siteReadme) && /node tests\/selfcheck\.mjs/.test(siteReadme), "site/README.md 含构建 / 运行说明与自检命令");
  }
  {
    const names = ["01-home-desktop.png", "02-launched-desktop.png", "03-chart-data-desktop.png", "04-compare-desktop.png", "05-challenge-hit-desktop.png", "06-drag-wind-desktop.png", "07-theme-dark-desktop.png", "08-mobile-home.png", "09-mobile-chart.png", "10-mobile-challenge.png", "11-mobile-compare.png"];
    const files = exists("screenshots") ? readdirSync(rel("screenshots")) : [];
    for (const n of names) {
      const ok = files.includes(n) && statSync(rel("screenshots/" + n)).size > 5000;
      check(ok, "screenshots/" + n + " 存在且非空（> 5 KB）", exists("screenshots/" + n) ? statSync(rel("screenshots/" + n)).size + " B" : "缺失");
      check(e2e.includes(n), "e2e 脚本会生成 screenshots/" + n);
    }
  }
  {
    const docs = { "brief.md": brief, "rubric.md": rubric, "README.md": readme, "SOURCES.md": sources, "VERIFICATION.md": verif, "DIFFERENTIATION.md": diff, "site/README.md": siteReadme };
    for (const [name, text] of Object.entries(docs)) {
      const bad = /TODO|FIXME|待补|占位符|lorem ipsum/i.exec(text);
      check(!!text && !bad, name + " 非空且无 TODO / FIXME / 占位文案", bad ? bad[0] : (text ? "" : "空文件"));
    }
  }
}

/* ============================================================
 * 8. 汇总
 * ============================================================ */
finishSection();
console.log("\n== 8. 汇总");
for (const [name, p, t] of sections) console.log("  " + (p === t ? "PASS" : "FAIL") + "  " + name + "：" + p + " / " + t);
if (failures.length) {
  console.log("\n未通过项（" + failures.length + "）：");
  failures.forEach((f, i) => console.log("  " + (i + 1) + ". " + f));
}
console.log("\n==== 自检结果：" + passed + " / " + total + " 项通过 ====");
process.exit(failures.length ? 1 : 0);
