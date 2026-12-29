#!/usr/bin/env node
/* 青禾庭院官网评测题 · 零依赖自检（Node 18+，无第三方包；不联网、不启动浏览器）
 * 用法：node tests/selfcheck.mjs   （在交付包任意目录执行均可；退出码 0 = 全部通过，1 = 有失败项）
 */
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "..");
const require = createRequire(import.meta.url);
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), "utf8");
const has = (rel) => fs.existsSync(path.join(ROOT, rel));
const raw = (rel) => (has(rel) ? read(rel) : "");

let pass = 0;
let fail = 0;
const failed = [];
function check(name, cond, detail) {
  if (cond) { pass += 1; console.log("  [PASS] " + name + (detail ? " — " + detail : "")); }
  else { fail += 1; failed.push(name); console.log("  [FAIL] " + name + (detail ? " — " + detail : "")); }
}
function section(title) { console.log("\n" + title); }

const PAGES = ["index.html", "cases.html", "pricing.html", "about.html", "contact.html", "404.html"];
const NAV_CURRENT = { "index.html": "index.html", "cases.html": "cases.html", "pricing.html": "pricing.html", "about.html": "about.html", "contact.html": "contact.html", "404.html": null };
const JS_FILES = ["site/js/data.js", "site/js/budget.js", "site/js/main.js"];
const SITE_TEXT_FILES = PAGES.map((p) => "site/" + p).concat(["site/css/style.css"], JS_FILES, ["site/assets/favicon.svg"]);
const SVG_NS = "http://www.w3.org/2000/svg";
const page = (p) => raw("site/" + p);
const stripNs = (t) => t.split(SVG_NS).join("");

/* ================= §1 交付文件齐全 ================= */
section("§1 交付文件齐全");
const REQUIRED = [
  "README.md", "brief.md", "rubric.md", "SOURCES.md", "LICENSE", "VERIFICATION.md", "DIFFERENTIATION.md",
  "assets/design-tokens.json", "assets/site-data.json", "assets/wireframes.svg", "assets/design-notes.md",
  "site/index.html", "site/cases.html", "site/pricing.html", "site/about.html", "site/contact.html", "site/404.html",
  "site/css/style.css", "site/js/data.js", "site/js/budget.js", "site/js/main.js", "site/assets/favicon.svg", "site/README.md",
  "tests/selfcheck.mjs", "tests/e2e_playwright.py"
];
for (const rel of REQUIRED) check("存在 " + rel, has(rel), has(rel) ? "" : "缺失");

const SHOTS = ["01-home-desktop.png", "02-home-dark.png", "03-cases-filter.png", "04-pricing-estimator.png", "05-contact-success.png", "06-mobile-home.png", "07-mobile-menu.png", "08-mobile-cases.png", "09-about-desktop.png", "10-mobile-pricing.png", "11-mobile-contact-success.png"];
const PNG_SIG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
let shotOk = 0;
for (const s of SHOTS) {
  const fp = path.join(ROOT, "screenshots", s);
  if (fs.existsSync(fp)) {
    const buf = fs.readFileSync(fp);
    if (buf.length > 8192 && buf.subarray(0, 8).equals(PNG_SIG)) shotOk += 1;
  }
}
check("screenshots/ 含 11 张有效 PNG 截图（> 8KB）", shotOk === SHOTS.length, shotOk + " / " + SHOTS.length);

/* ================= §2 零外链、零网络、零凭证、经典脚本、语法 ================= */
section("§2 零外链、零网络、零凭证、经典脚本、语法");
for (const p of PAGES) {
  const m = stripNs(page(p)).match(/https?:\/\/[^\s"'<>)]+/g) || [];
  check(p + " 无 http(s) 外链或资源引用", m.length === 0, m.slice(0, 3).join(" "));
}
{
  const css = stripNs(raw("site/css/style.css"));
  const m = css.match(/https?:\/\/[^\s"'<>)]+/g) || [];
  check("style.css 无 http(s) 外链、无 @import", m.length === 0 && !css.includes("@import"), m.slice(0, 3).join(" "));
}
const NET_WORDS = ["fetch", "XMLHttpRequest", "WebSocket", "sendBeacon", "EventSource"];
for (const rel of JS_FILES) {
  const t = raw(rel).replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
  const hits = NET_WORDS.filter((w) => t.includes(w));
  const esm = /\bimport\b|\bexport\b/.test(t);
  check(rel + " 无 fetch / XHR / import / export / WebSocket / sendBeacon", hits.length === 0 && !esm, hits.concat(esm ? ["import/export"] : []).join(" "));
}
{
  const bad = PAGES.filter((p) => /type\s*=\s*["']module["']/.test(page(p)) || /\bimport\s*\(/.test(page(p)));
  check("6 个页面均无 ES Module 写法（type=\"module\" / import()）", bad.length === 0, bad.join(" "));
}
for (const p of PAGES) {
  const srcs = (page(p).match(/<script[^>]*\bsrc="[^"]+"/g) || []).map((s) => (s.match(/src="([^"]+)"/) || [])[1]);
  const ok = srcs.length === 3 && srcs[0] === "js/data.js" && srcs[1] === "js/budget.js" && srcs[2] === "js/main.js";
  check(p + " 按 data.js → budget.js → main.js 顺序加载 3 个经典脚本", ok, srcs.join(" → "));
}
{
  const CRED = /(api[_-]?key|client[_-]?secret|password\s*[:=]|Bearer\s+[A-Za-z0-9]|sk-[A-Za-z0-9]{8,}|cph_[A-Za-z0-9])/i;
  const hits = SITE_TEXT_FILES.filter((rel) => CRED.test(raw(rel)));
  check("站点源码无凭证字样（api key / secret / password / Bearer / 平台 key 前缀）", hits.length === 0, hits.join(" "));
}
{
  const hits = [];
  for (const rel of PAGES.map((p) => "site/" + p).concat(["site/css/style.css"], JS_FILES)) {
    const m = raw(rel).match(/[\w./-]+\.(?:png|jpe?g|webp|gif|bmp|avif|ico)\b/gi) || [];
    if (m.length) hits.push(rel + ": " + m[0]);
  }
  check("站点源码不引用任何位图文件，插画全部为内联 SVG", hits.length === 0, hits.join(" "));
}
for (const rel of JS_FILES) {
  let ok = true;
  let msg = "";
  try { execFileSync(process.execPath, ["--check", path.join(ROOT, rel)], { stdio: "pipe" }); }
  catch (e) { ok = false; msg = String((e.stderr && e.stderr.toString()) || e.message).slice(0, 140); }
  check(rel + " 通过 node --check 语法检查", ok, msg);
}

/* ================= §3 内容数据规模与同源一致 ================= */
section("§3 内容数据规模与同源一致");
let DATA = null;
let SITE_DATA = null;
try { const ctx = { window: {} }; vm.runInNewContext(raw("site/js/data.js"), ctx, { timeout: 2000 }); DATA = ctx.window.QH_DATA || null; }
catch (e) { console.log("  data.js 运行失败：" + e.message); }
try { SITE_DATA = JSON.parse(raw("assets/site-data.json")); } catch (e) { SITE_DATA = null; }
check("assets/site-data.json 是合法 JSON", !!SITE_DATA);
check("data.js 可在 vm 中运行并挂出 window.QH_DATA", !!DATA);
if (DATA && SITE_DATA) {
  check("site-data.json 与 data.js 的 QH_DATA 逐字段深一致", JSON.stringify(SITE_DATA) === JSON.stringify(DATA));
  check("cases 恰 8 个", DATA.cases.length === 8, String(DATA.cases.length));
  const cats = ["courtyard", "terrace", "commercial", "wellness"];
  const per = cats.map((c) => DATA.cases.filter((x) => x.category === c).length);
  check("4 个类型各恰 2 个案例", per.every((n) => n === 2), cats.map((c, i) => c + "=" + per[i]).join(" "));
  const badCase = DATA.cases.filter((c) => !(c.id && c.title && c.category && c.city && Number.isFinite(c.area) && Number.isFinite(c.duration) && c.budget && c.summary && Array.isArray(c.tags) && c.tags.length === 3 && c.art && Array.isArray(c.palette) && c.palette.length === 4));
  check("8 个案例字段完整（tags 3 个、palette 4 色、art 存在）", badCase.length === 0, badCase.map((c) => c.id).join(" "));
  check("categories 恰 5 个且首项为「全部」", DATA.categories.length === 5 && DATA.categories[0].id === "all" && DATA.categories[0].label === "全部");
  const featured = DATA.packages.filter((p) => p.best === true);
  check("packages 恰 3 个且恰 1 个 best（全案设计）", DATA.packages.length === 3 && featured.length === 1 && featured[0].name === "全案设计");
  check("process 恰 4 步", DATA.process.length === 4, String(DATA.process.length));
  check("testimonials 恰 3 条", DATA.testimonials.length === 3, String(DATA.testimonials.length));
  check("faq 恰 4 条", DATA.faq.length === 4, String(DATA.faq.length));
  const st = DATA.studio || {};
  check("studio 字段完整且邮箱为 .example 虚构域名", !!(st.name && st.short && st.tagline && st.phone && st.email && st.address && st.hours) && /@[^@]+\.example$/.test(st.email), st.email || "");
}

/* ================= §4 设计变量、常量与存储键一致 ================= */
section("§4 设计变量、常量与存储键一致");
let TOKENS = null;
try { TOKENS = JSON.parse(raw("assets/design-tokens.json")); } catch (e) { TOKENS = null; }
check("assets/design-tokens.json 是合法 JSON", !!TOKENS);
if (TOKENS) {
  const css = raw("site/css/style.css");
  const lightBlock = (css.match(/:root\s*\{([\s\S]*?)\}/) || [])[1] || "";
  const darkBlock = (css.match(/:root\[data-theme="dark"\]\s*\{([\s\S]*?)\}/) || [])[1] || "";
  const cssVar = (block, v) => { const m = block.match(new RegExp("--" + v + "\\s*:\\s*([^;]+);")); return m ? m[1].trim().toLowerCase() : ""; };
  const MAP = [["bg", "bg"], ["surface", "surface"], ["surface2", "surface-2"], ["ink", "ink"], ["muted", "muted"], ["brand", "brand"], ["brand2", "brand-2"], ["onBrand", "on-brand"], ["accent", "accent"], ["accentSoft", "accent-soft"], ["line", "line"], ["danger", "danger"], ["ok", "ok"]];
  const badLight = MAP.filter((m) => cssVar(lightBlock, m[1]) !== String(TOKENS.colors.light[m[0]]).toLowerCase()).map((m) => m[0]);
  check("浅色 13 个颜色变量与 tokens.colors.light 逐一相等", badLight.length === 0, badLight.join(" "));
  const badDark = MAP.filter((m) => cssVar(darkBlock, m[1]) !== String(TOKENS.colors.dark[m[0]]).toLowerCase()).map((m) => m[0]);
  check("深色 13 个颜色变量与 tokens.colors.dark 逐一相等", badDark.length === 0, badDark.join(" "));
  check("--radius 与 tokens.layout.radius 一致（" + TOKENS.layout.radius + "px）", cssVar(lightBlock, "radius") === TOKENS.layout.radius + "px");
  check("--wrap 与 tokens.layout.wrap 一致（" + TOKENS.layout.wrap + "px）", cssVar(lightBlock, "wrap") === TOKENS.layout.wrap + "px");
  for (const bp of ["tablet", "nav", "mobile", "small"]) {
    const px = TOKENS.layout.breakpoints[bp];
    check("样式表含断点 @media (max-width: " + px + "px)（" + bp + "）", css.includes("@media (max-width: " + px + "px)"));
  }
  check("样式表含 :focus-visible 与 prefers-reduced-motion 规则", css.includes(":focus-visible") && css.includes("prefers-reduced-motion"));
  check("tokens.estimator 含 4 个单价、4 个风格系数、4 个选配项", Object.keys(TOKENS.estimator.rates).length === 4 && Object.keys(TOKENS.estimator.styles).length === 4 && Object.keys(TOKENS.estimator.extras).length === 4);
}
const BUDGET = require(path.join(ROOT, "site/js/budget.js"));
if (TOKENS && BUDGET) {
  const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  check("budget.js 的 RATES 与 tokens.estimator.rates 一致", eq(BUDGET.RATES, TOKENS.estimator.rates), JSON.stringify(BUDGET.RATES));
  check("budget.js 的 STYLES 与 tokens.estimator.styles 一致", eq(BUDGET.STYLES, TOKENS.estimator.styles), JSON.stringify(BUDGET.STYLES));
  check("budget.js 的 EXTRAS 与 tokens.estimator.extras 一致", eq(BUDGET.EXTRAS, TOKENS.estimator.extras), JSON.stringify(BUDGET.EXTRAS));
}
{
  const main = raw("site/js/main.js");
  const need = ["initTheme", "initNav", "initCases", "renderFeatured", "initEstimator", "initLeadForm", "window.QH"];
  const miss = need.filter((k) => !main.includes(k));
  check("main.js 含 6 个初始化函数并导出 window.QH", miss.length === 0, miss.join(" "));
  check("main.js 使用主题存储键 qinghe-theme（与 tokens.storageKeys.theme 一致）", main.includes('"' + (TOKENS ? TOKENS.storageKeys.theme : "qinghe-theme") + '"'));
  check("main.js 使用表单存储键 qinghe-leads-v1（与 tokens.storageKeys.leads 一致）", main.includes('"' + (TOKENS ? TOKENS.storageKeys.leads : "qinghe-leads-v1") + '"'));
  check("main.js 全部 localStorage 访问均包在 try/catch 中（至少 3 处）", (main.match(/try\s*\{/g) || []).length >= 3 && !/localStorage[^\n]*\n[^\n]*localStorage/.test(main), "try 块 " + (main.match(/try\s*\{/g) || []).length + " 个");
}

/* ================= §5 估算公式（纯函数实测） ================= */
section("§5 估算公式（budget.js 纯函数实测）");
{
  const r = BUDGET.calc({ type: "courtyard", area: 80, style: "natural", extras: [] });
  check("默认（私家庭院 80㎡ 自然野趣 无选配）low = 44600", r.low === 44600, String(r.low));
  check("默认 high = 54600", r.high === 54600, String(r.high));
  check("默认 mid = 49600", r.mid === 49600, String(r.mid));
  check("默认 designFee = 3000", r.designFee === 3000, String(r.designFee));
  check("默认 days = 25", r.days === 25, String(r.days));
}
{
  const r = BUDGET.calc({ type: "commercial", area: 200, style: "chinese", extras: ["irrigation", "rain"] });
  check("商业景观 200㎡ 新中式 + 灌溉 + 雨水 low = 202300", r.low === 202300, String(r.low));
  check("商业景观 200㎡ 新中式 + 灌溉 + 雨水 high = 247300", r.high === 247300, String(r.high));
  check("商业景观 200㎡ 新中式 + 灌溉 + 雨水 mid = 224800", r.mid === 224800, String(r.mid));
  check("商业景观 200㎡ 新中式 + 灌溉 + 雨水 designFee = 13500", r.designFee === 13500, String(r.designFee));
  check("商业景观 200㎡ 新中式 + 灌溉 + 雨水 days = 35", r.days === 35, String(r.days));
}
{
  check("area = 5（低于下限）按 10 计算", BUDGET.calc({ area: 5 }).area === 10 && BUDGET.calc({ area: 5 }).mid === 6200, "area=" + BUDGET.calc({ area: 5 }).area + " mid=" + BUDGET.calc({ area: 5 }).mid);
  check("area = 9999（高于上限）按 2000 计算", BUDGET.calc({ area: 9999 }).area === 2000, String(BUDGET.calc({ area: 9999 }).area));
  check("area = \"abc\"（非数字）按 80 计算", BUDGET.calc({ area: "abc" }).area === 80, String(BUDGET.calc({ area: "abc" }).area));
  check("area = 80.6 四舍五入为 81", BUDGET.calc({ area: 80.6 }).area === 81, String(BUDGET.calc({ area: 80.6 }).area));
  check("area 缺失按 80 计算", BUDGET.calc({}).area === 80, String(BUDGET.calc({}).area));
  const dup = BUDGET.calc({ extras: ["rain", "rain", "irrigation", "nope"] });
  check("重复选配去重、未知选配忽略（extras = [rain, irrigation]，mid = 76600）", dup.extras.length === 2 && dup.extras[0] === "rain" && dup.extras[1] === "irrigation" && dup.mid === 76600, dup.extras.join(",") + " mid=" + dup.mid);
  const fb = BUDGET.calc({ type: "unknown", style: "unknown" });
  check("未知类型回落 courtyard、未知风格回落 natural", fb.type === "courtyard" && fb.style === "natural" && fb.typeName === "私家庭院", fb.type + "/" + fb.style);
  const t = BUDGET.calc({ type: "terrace", area: 60, style: "modern" });
  check("露台 60㎡ 现代简约：mid = 50500、low = 45500、high = 55600（区间按未取整中值 ×0.9 / ×1.1）", t.mid === 50500 && t.low === 45500 && t.high === 55600, [t.low, t.mid, t.high].join("/"));
  check("区间恒为 mid 的 ±10%（四舍五入到百元）", BUDGET.calc({ type: "wellness", area: 300, style: "wabi" }).low === Math.round(BUDGET.calc({ type: "wellness", area: 300, style: "wabi" }).mid * 0.9 / 100) * 100);
  check("yuan(49600) 格式化为 ¥49,600", BUDGET.yuan(49600) === "¥49,600", BUDGET.yuan(49600));
}

/* ================= §6 编号闭合（R1–R16 / Q1–Q14） ================= */
section("§6 编号闭合（R1–R16 / Q1–Q14）");
{
  const brief = raw("brief.md");
  const missR = [];
  for (let i = 1; i <= 16; i++) if (!new RegExp("\\bR" + i + "\\b").test(brief)) missR.push("R" + i);
  check("brief.md 覆盖 R1–R16 全部编号", missR.length === 0, missR.join(" "));
  const siteReadme = raw("site/README.md");
  const missS = [];
  for (let i = 1; i <= 16; i++) if (!new RegExp("\\bR" + i + "\\b").test(siteReadme)) missS.push("R" + i);
  check("site/README.md 对照表覆盖 R1–R16 全部编号", missS.length === 0, missS.join(" "));

  const rows = raw("rubric.md").split(/\r?\n/).map((l) => {
    const m = l.match(/^\|\s*(Q\d+)\s*\|\s*(视觉|功能|定量)\s*\|/);
    return m ? { id: m[1], cat: m[2], line: l } : null;
  }).filter(Boolean);
  check("rubric.md 判定表恰 14 行（Q1–Q14）", rows.length === 14, String(rows.length));
  check("rubric.md 的 Q 编号连续且顺序为 Q1–Q14", rows.every((r, i) => r.id === "Q" + (i + 1)), rows.map((r) => r.id).join(","));
  const badBool = rows.filter((r) => !(r.line.includes("**是**") && r.line.includes("**否**"))).map((r) => r.id);
  check("rubric.md 每行都给出「是」与「否」两种判定口径", badBool.length === 0, badBool.join(" "));
  const cnt = (c) => rows.filter((r) => r.cat === c).length;
  check("rubric.md 视觉类 4 条（Q1–Q4）", cnt("视觉") === 4 && rows[0].cat === "视觉" && rows[3].cat === "视觉", String(cnt("视觉")));
  check("rubric.md 功能类 6 条（Q5–Q10）", cnt("功能") === 6, String(cnt("功能")));
  check("rubric.md 定量类 4 条（Q11–Q14）", cnt("定量") === 4, String(cnt("定量")));
  const missQ = [];
  for (let i = 1; i <= 14; i++) if (!new RegExp("\\bQ" + i + "\\b").test(brief)) missQ.push("Q" + i);
  check("brief.md 映射表引用全部 Q1–Q14", missQ.length === 0, missQ.join(" "));
}

/* ================= §7 静态结构、站内链接与素材自包含 ================= */
section("§7 静态结构、站内链接与素材自包含");
for (const p of PAGES) {
  const t = page(p);
  const hrefs = (t.match(/href="([^"]+)"/g) || []).map((h) => h.slice(6, -1));
  const bad = [];
  for (const h of hrefs) {
    if (h.startsWith("#") || h.startsWith("http") || h.startsWith("mailto:") || h.startsWith("tel:") || h.startsWith("data:")) continue;
    const clean = h.split("#")[0].split("?")[0];
    if (clean && !fs.existsSync(path.join(ROOT, "site", clean))) bad.push(h);
  }
  check(p + " 的所有站内 href 均指向存在的文件", bad.length === 0, bad.join(" "));
}
for (const p of PAGES) {
  const t = page(p);
  const mainN = (t.match(/<main[ >]/g) || []).length;
  const h1N = (t.match(/<h1[ >]/g) || []).length;
  const ok = mainN === 1 && h1N === 1 && /<html[^>]*\blang="zh-CN"/.test(t) && /<title>[^<]+<\/title>/.test(t) && /<meta name="description" content="[^"]+"/.test(t) && /<main id="main">/.test(t) && t.includes('class="skip-link" href="#main"') && t.indexOf('class="skip-link"') < t.indexOf("<header");
  check(p + " 结构：lang=zh-CN、唯一 main#main 与 h1、title、description、首个可聚焦 skip-link", ok, "main=" + mainN + " h1=" + h1N);
}
for (const p of PAGES) {
  const m = page(p).match(/<nav id="site-nav"[\s\S]*?<\/nav>/);
  const nav = m ? m[0] : "";
  const links = nav.match(/<a [^>]*>[^<]*<\/a>/g) || [];
  const cur = (nav.match(/<a href="([^"]+)" aria-current="page">/g) || []).map((s) => s.slice(9, s.indexOf('"', 9)));
  const want = NAV_CURRENT[p];
  const ok = links.length === 5 && (want === null ? cur.length === 0 : cur.length === 1 && cur[0] === want);
  check(p + " 主导航 5 项，aria-current=\"page\" " + (want ? "唯一指向 " + want : "不出现（404 页）"), ok, "links=" + links.length + " current=" + (cur.join(",") || "无"));
}
{
  const bad = [];
  let total = 0;
  for (const p of PAGES) {
    const svgs = page(p).match(/<svg\b[^>]*>/g) || [];
    total += svgs.length;
    for (const s of svgs) if (!(s.includes('aria-hidden="true"') || (s.includes('role="img"') && /aria-label="[^"]+"/.test(s)))) bad.push(p);
  }
  check("静态 HTML 中 " + total + " 个内联 <svg> 均有 aria-hidden 或 role=img + aria-label（不合规 0 个）", bad.length === 0, bad.join(" "));
}
{
  const svg = raw("assets/wireframes.svg");
  const ok = svg.trimStart().startsWith("<svg") && svg.includes('xmlns="' + SVG_NS + '"') && svg.includes("viewBox=") && svg.includes("</svg>") && (svg.match(/<g\b/g) || []).length === (svg.match(/<\/g>/g) || []).length && (svg.match(/<g\b/g) || []).length === 6 && (svg.match(/<text\b/g) || []).length === (svg.match(/<\/text>/g) || []).length && (svg.match(/<text\b/g) || []).length >= 12;
  check("wireframes.svg 自包含：svg 根、xmlns、viewBox、6 组 <g> 与 </g>、<text> 成对", ok, "g=" + (svg.match(/<g\b/g) || []).length + " text=" + (svg.match(/<text\b/g) || []).length);
  const labels = ["①", "②", "③", "④", "⑤", "⑥"];
  check("wireframes.svg 含 ①–⑥ 六张线框标签", labels.every((l) => svg.includes(l)));
  const ext = stripNs(svg).match(/https?:\/\//g) || [];
  check("wireframes.svg 无外链资源（href / url(http…) 0 处）", ext.length === 0 && !/href\s*=\s*"http/.test(svg));
}
{
  const dn = raw("assets/design-notes.md");
  const need = ["design-tokens.json", "site-data.json", "wireframes.svg", "budget.js", "CC-BY-4.0", "训练"];
  const miss = need.filter((k) => !dn.includes(k));
  check("assets/design-notes.md 说明四份素材用途并含授权/训练关键词", miss.length === 0, miss.join(" "));
}

/* ================= §8 许可、来源、验证与去重文档 ================= */
section("§8 许可、来源、验证与去重文档");
{
  const lic = raw("LICENSE");
  check("LICENSE 含 MIT License 全文标题", lic.includes("MIT License"));
  check("LICENSE 含 CC-BY-4.0 非代码内容许可", lic.includes("CC-BY-4.0"));
  check("LICENSE 含建议署名 Qinghe Courtyard Corporate Site Benchmark Item", lic.includes("Qinghe Courtyard Corporate Site Benchmark Item"));
}
{
  const src = raw("SOURCES.md");
  const need = ["site-data.json", "design-tokens.json", "wireframes.svg", "budget.js", "原创", "CC-BY-4.0", "训练", "凭证"];
  for (const k of need) check("SOURCES.md 含关键词「" + k + "」", src.includes(k));
  check("SOURCES.md 声明不含真实生产数据 / 个人隐私", /真实生产数据|个人隐私/.test(src));
  check("SOURCES.md 说明可改写且无第三方受限素材", /改写/.test(src) && /第三方/.test(src));
}
{
  const v = raw("VERIFICATION.md");
  check("VERIFICATION.md 含零依赖自检命令 node tests/selfcheck.mjs", v.includes("node tests/selfcheck.mjs"));
  check("VERIFICATION.md 含浏览器验收脚本 e2e_playwright.py", v.includes("e2e_playwright.py"));
  check("VERIFICATION.md 记录 e2e 实测 62 / 62 通过", v.includes("62 / 62"));
  check("VERIFICATION.md 说明 04 号截图为商业 200㎡ 估算状态而非初始值", v.includes("04-pricing-estimator.png") && v.includes("商业景观") && v.includes("200"));
  check("VERIFICATION.md 列出本机无法自动验证的环境（Safari / Firefox / 真机）", /Safari/.test(v) && /Firefox/.test(v) && /(真机|真实手机|真实设备)/.test(v));
  check("VERIFICATION.md 给出 11 张截图清单", ["01-home-desktop.png", "05-contact-success.png", "07-mobile-menu.png", "11-mobile-contact-success.png"].every((s) => v.includes(s)));
}
{
  const d = raw("DIFFERENTIATION.md");
  check("DIFFERENTIATION.md 与同门题 #9943（齿轮小邮差，Canvas 游戏）区分", d.includes("9943") && d.includes("齿轮小邮差"));
  check("DIFFERENTIATION.md 声明双许可（MIT + CC-BY-4.0）", d.includes("MIT") && d.includes("CC-BY-4.0"));
  check("DIFFERENTIATION.md 声明全部内容为原创虚构、无真实主体", /虚构/.test(d) && /原创/.test(d));
  check("DIFFERENTIATION.md 列出与常见企业官网题的差异点（≥ 3 条）", (d.match(/^\s*[-*] |^\d+\. /gm) || []).length >= 3, String((d.match(/^\s*[-*] |^\d+\. /gm) || []).length));
}
{
  const rd = raw("README.md");
  check("README.md 含 30 秒上手命令（http.server 8792 / selfcheck / e2e）", rd.includes("python -m http.server 8792") && rd.includes("node tests/selfcheck.mjs") && rd.includes("e2e_playwright.py"));
  check("README.md 导航到四部分（brief.md / assets/ / site/ / rubric.md）", ["brief.md", "assets/", "site/", "rubric.md"].every((k) => rd.includes(k)));
}

/* ---- 以下两项依赖本次运行的总项数（含本两项） ---- */
const TOTAL = pass + fail + 2;
check("VERIFICATION.md 记录的自检通过与本次实际总项数一致（" + TOTAL + " / " + TOTAL + "）", raw("VERIFICATION.md").includes(TOTAL + " / " + TOTAL));
check("README.md 记录的自检通过与本次实际总项数一致（" + TOTAL + " / " + TOTAL + "）", raw("README.md").includes(TOTAL + " / " + TOTAL));

/* ================= 汇总 ================= */
const total = pass + fail;
console.log("\n==== 自检结果：" + pass + " / " + total + " 项通过 ====");
if (fail > 0) {
  console.log("失败项（" + fail + "）：");
  for (const f of failed) console.log("  - " + f);
  process.exit(1);
}
process.exit(0);
