#!/usr/bin/env node
/**
 * tests/selfcheck.mjs — 《澄川储能 · 工商业储能系统官网》零依赖自检脚本
 * 运行：node tests/selfcheck.mjs   （需要 Node ≥ 18；不联网、不装依赖）
 * 覆盖：交付文件与静态约束 / HTML 结构与可访问性 / 数据与同源一致性 / 设计变量与 CSS 变量 /
 *       calc.js 纯函数数值 / 文档、许可与截图。末行输出「==== 自检结果：N / N 项通过 ====」，失败时退出码 1。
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

const Calc = require(rel("site/js/calc.js"));
const DATA = require(rel("site/js/data.js"));
const tokens = JSON.parse(read("assets/design-tokens.json"));
const rawData = JSON.parse(read("assets/site-data.json"));
const PAGES = ["index.html", "products.html", "calculator.html", "cases.html", "contact.html", "404.html"];
const PAGE_KEY = { "index.html": "home", "products.html": "products", "calculator.html": "calculator", "cases.html": "cases", "contact.html": "contact", "404.html": "notfound" };
const htmlOf = {};
for (const p of PAGES) htmlOf[p] = exists("site/" + p) ? read("site/" + p) : "";
const html = htmlOf["index.html"];
const css = exists("site/css/style.css") ? read("site/css/style.css") : "";
const appJs = exists("site/js/app.js") ? read("site/js/app.js") : "";
const calcJs = exists("site/js/calc.js") ? read("site/js/calc.js") : "";
const dataJs = exists("site/js/data.js") ? read("site/js/data.js") : "";

/* ============================================================
 * 1. 交付文件齐全与静态约束
 * ============================================================ */
section("1. 交付文件齐全与静态约束");
{
  const required = [
    "README.md", "LICENSE", "brief.md", "rubric.md", "SOURCES.md", "VERIFICATION.md", "DIFFERENTIATION.md",
    "assets/design-tokens.json", "assets/site-data.json", "assets/wireframes.svg", "assets/design-notes.md",
    "site/index.html", "site/products.html", "site/calculator.html", "site/cases.html", "site/contact.html", "site/404.html",
    "site/css/style.css", "site/js/data.js", "site/js/calc.js", "site/js/app.js", "site/README.md",
    "tests/selfcheck.mjs", "tests/e2e_playwright.py"
  ];
  const missing = required.filter((f) => !exists(f));
  check(missing.length === 0, "四部分与配套文件齐全（" + required.length + " 个路径）", missing.join(", "));
  check(exists("screenshots") && statSync(rel("screenshots")).isDirectory(), "screenshots/ 目录存在");
  check(exists("assets/wireframes.svg") && read("assets/wireframes.svg").startsWith("<?xml"), "assets/wireframes.svg 以 XML 声明开头");
  {
    const wf = exists("assets/wireframes.svg") ? read("assets/wireframes.svg") : "";
    const noXmlns = wf.replace('xmlns="http://www.w3.org/2000/svg"', "");
    check(wf.includes("xmlns=\"http://www.w3.org/2000/svg\"") && wf.includes('viewBox="0 0 1440 1020"'), "wireframes.svg 带 SVG 命名空间与 viewBox");
    check(!/(?:https?|ftp):\/\//.test(noXmlns), "wireframes.svg 除 XML 命名空间外无外链");
    check(/<desc[^>]*>[^<]{10,}<\/desc>/.test(wf), "wireframes.svg 含 <desc> 文字说明");
    const textCount = (wf.match(/<text\b/g) || []).length;
    check(textCount >= 60, "wireframes.svg 的文字标注数量 ≥ 60（实际 " + textCount + "）");
    check(["A · 首页", "B · 产品与选型", "C · 收益测算", "D · 手机竖屏"].every((s) => wf.includes(s)), "wireframes.svg 含 A/B/C/D 四格线框（首页 / 产品与选型 / 收益测算 / 手机竖屏）");
    const tags = wf.match(/<[a-zA-Z][^>]*>/g) || [];
    const dupAttr = tags.filter((t) => { const a = [...t.matchAll(/([a-zA-Z:-]+)="/g)].map((m) => m[1]); return new Set(a).size !== a.length; });
    check(dupAttr.length === 0, "wireframes.svg 无重复属性（XML 合法）", dupAttr.slice(0, 2).join(" | "));
  }

  const SITE_FILES = {
    "site/index.html": htmlOf["index.html"], "site/products.html": htmlOf["products.html"], "site/calculator.html": htmlOf["calculator.html"],
    "site/cases.html": htmlOf["cases.html"], "site/contact.html": htmlOf["contact.html"], "site/404.html": htmlOf["404.html"],
    "site/css/style.css": css, "site/js/data.js": dataJs, "site/js/calc.js": calcJs, "site/js/app.js": appJs,
    "site/README.md": exists("site/README.md") ? read("site/README.md") : ""
  };
  for (const [file, text] of Object.entries(SITE_FILES)) {
    const ext = /(?:https?|ftp):\/\//.exec(text);
    check(!ext, file + " 无 http(s)/ftp 外链", ext ? ext[0] : "");
    check(!/(?:src|href)\s*=\s*["']\/\//.test(text) && !/url\(\s*["']?\/\//.test(text), file + " 无协议相对地址（//host）");
    const api = /\bfetch\s*\(|XMLHttpRequest|WebSocket|sendBeacon|importScripts|EventSource/.exec(text);
    check(!api, file + " 不调用网络 API", api ? api[0] : "");
  }
  check(!/@import/.test(css), "style.css 无 @import");
  check(!/@font-face/.test(css), "style.css 不引用任何外部字体文件");
  {
    const bmp = /\.(png|jpe?g|gif|webp|bmp|avif|tiff?|ico|woff2?|ttf|eot)\b/i.exec(Object.values(SITE_FILES).join("\n"));
    check(!bmp, "site/ 不引用任何位图、图标或字体文件", bmp ? bmp[0] : "");
  }
  {
    const cred = /cph_|owner-key|webhook_secret|Bearer\s|api[_-]?key|password/i.exec(Object.values(SITE_FILES).join("\n"));
    check(!cred, "site/ 不含任何凭证或密钥字样", cred ? cred[0] : "");
  }
  for (const js of ["site/js/data.js", "site/js/calc.js", "site/js/app.js"]) {
    const r = spawnSync(process.execPath, ["--check", rel(js)], { encoding: "utf8" });
    check(r.status === 0, js + " 通过 node --check 语法检查", (r.stderr || "").split("\n").slice(0, 2).join(" "));
  }
  check(/\bmodule\.exports\b/.test(calcJs) && /root\.Calc\s*=/.test(calcJs), "calc.js 为 UMD（Node module.exports + 浏览器 window.Calc）");
  check(/\bmodule\.exports\b/.test(dataJs) && /root\.CC_DATA\s*=/.test(dataJs), "data.js 为 UMD（Node module.exports + 浏览器 window.CC_DATA）");
  check(!/\bimport\s|\bexport\s+(default|const|function)/.test(calcJs + appJs), "浏览器脚本使用经典脚本语法（无 ESM import/export）");
  check(/由 assets\/site-data\.json 原样生成/.test(dataJs), "data.js 头部说明由 assets/site-data.json 生成");
  const scriptOrder = /<script src="js\/data\.js"><\/script>\s*<script src="js\/calc\.js"><\/script>\s*<script src="js\/app\.js"><\/script>/;
  for (const p of PAGES) check(scriptOrder.test(htmlOf[p]), p + " 以经典脚本顺序加载 data.js → calc.js → app.js");
  for (const p of PAGES) check(!/\sstyle="/.test(htmlOf[p]), p + " 无内联 style 属性（样式全部走 style.css）");
}

/* ============================================================
 * 2. HTML 结构与可访问性
 * ============================================================ */
section("2. HTML 结构与可访问性");
{
  for (const p of PAGES) {
    const h = htmlOf[p];
    const tag = "（" + p + "）";
    check(/^<!DOCTYPE html>\s*<html lang="zh-CN">/.test(h), p + " 以 <!DOCTYPE html> 与 <html lang=\"zh-CN\"> 开头");
    check(/<html lang="zh-CN">/.test(h) && !/<html[^>]*data-theme/.test(h), p + " 的 <html> 不带静态 data-theme（由内联脚本与按钮切换）");
    check(/<meta charset="utf-8">/i.test(h) && /<meta name="viewport" content="width=device-width, initial-scale=1">/.test(h), p + " 声明 UTF-8 与响应式 viewport");
    check(/<title>[^<]{6,}<\/title>/.test(h) && /<meta name="description" content="[^"]{20,}">/.test(h), p + " 有唯一标题与描述");
    check((h.match(/<h1[\s>]/g) || []).length === 1, p + " 恰有一个 <h1>");
    check((h.match(/<main id="main" tabindex="-1">/g) || []).length === 1, p + " 有 <main id=\"main\" tabindex=\"-1\">");
    check(/<body data-page="[a-z]+">/.test(h) && h.includes('<body data-page="' + PAGE_KEY[p] + '">'), p + " 的 body[data-page] 为 " + PAGE_KEY[p]);
    check((h.match(/<a class="skip" href="#main">跳到主要内容<\/a>/g) || []).length === 1, p + " 第一个链接是跳到主内容的 skip link");
    check(h.indexOf('class="skip"') < h.indexOf('class="site-header"'), p + " skip link 位于页头之前");
    check(/<link rel="icon" href="data:image\/svg\+xml,[^"]+"/.test(h), p + " 使用 data:image/svg+xml 内联图标（无图标文件请求）");
    check(/<script>\(function\(\)\{try\{var t=localStorage\.getItem\("cc-theme"\)/.test(h) && h.indexOf('localStorage.getItem("cc-theme")') < h.indexOf('css/style.css'), p + " 在样式表之前同步读取 cc-theme（避免主题闪烁）");
    check(/<link rel="stylesheet" href="css\/style\.css">/.test(h), p + " 只引用 css/style.css 一个样式表");
    const cssLinks = (h.match(/rel="stylesheet"/g) || []).length;
    check(cssLinks === 1, p + " 只有一个 stylesheet 链接");
    check((h.match(/id="btn-theme"/g) || []).length === 1 && (h.match(/id="btn-nav"/g) || []).length === 1, p + " 含唯一的 #btn-theme 与 #btn-nav");
    check(/id="btn-nav" type="button" aria-expanded="false" aria-controls="site-nav"/.test(h), p + " 的 #btn-nav 带 aria-expanded=false 与 aria-controls=site-nav");
    check(/<nav class="site-nav" id="site-nav" aria-label="主导航">/.test(h), p + " 有 aria-label=主导航 的 #site-nav");
    const current = [...h.matchAll(/<a href="([a-z0-9]+\.html)" data-nav="[a-z]+" aria-current="page">/g)].map((m) => m[1]);
    const wantCurrent = PAGE_KEY[p] === "notfound" ? [] : [p];
    check(JSON.stringify(current) === JSON.stringify(wantCurrent), p + " 的 aria-current=page 恰好标在当前导航项", current.join(","));
    const navLinks = [...h.matchAll(/<a href="([a-z0-9]+\.html)" data-nav="([a-z]+)"/g)].map((m) => m[2]);
    check(JSON.stringify(navLinks) === JSON.stringify(["home", "products", "calculator", "cases", "contact"]), p + " 导航 5 项顺序为 首页 / 产品与选型 / 收益测算 / 项目案例 / 获取报价");
    check((h.match(/<footer class="site-footer">/g) || []).length === 1 && h.includes("虚构品牌"), p + " 有统一页脚并声明虚构品牌");
    check(/<a class="brand" href="index\.html" aria-label="澄川储能 首页">/.test(h), p + " 品牌链接回首页并有 aria-label");

    /* id 唯一性 */
    const ids = [...h.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
    const dup = ids.filter((id, i) => ids.indexOf(id) !== i);
    check(dup.length === 0, p + " 页面内 id 不重复（共 " + ids.length + " 个）", [...new Set(dup)].join(","));

    /* 站内引用可解析 */
    const refs = [...h.matchAll(/(?:href|src)="([^"]+)"/g)].map((m) => m[1]).filter((u) => !/^(?:#|data:|mailto:|tel:)/.test(u));
    const broken = refs.filter((u) => { const f = u.split("#")[0].split("?")[0]; return f && !exists("site/" + f); });
    check(broken.length === 0, p + " 的站内 href/src 全部指向存在的文件（" + refs.length + " 处）", broken.join(","));

    /* 表单控件：id + label + 错误区关联 */
    const controls = [...h.matchAll(/<(input|select|textarea)\b([^>]*)>/g)].filter((m) => !/type="(?:hidden|submit|reset)"/.test(m[2]));
    const badControls = controls.filter((m) => {
      const attrs = m[2];
      const id = (/\sid="([^"]+)"/.exec(attrs) || [])[1];
      if (!id) return true;
      return !new RegExp('<label[^>]*for="' + id + '"').test(h);
    });
    check(badControls.length === 0, p + " 的 " + controls.length + " 个表单控件都有 id 且被 <label for> 关联", badControls.map((m) => (/\sid="([^"]+)"/.exec(m[2]) || [])[1]).join(","));
    const buttons = [...h.matchAll(/<button\b([^>]*)>/g)];
    const noType = buttons.filter((m) => !/\stype="(?:button|submit|reset)"/.test(m[1]));
    check(noType.length === 0, p + " 的 " + buttons.length + " 个 <button> 均显式声明 type", String(noType.length));
    const svgsNoLabel = [...h.matchAll(/<svg\b([^>]*)>/g)].filter((m) => !/aria-hidden="true"/.test(m[1]) && !/role="img"/.test(m[1]));
    check(svgsNoLabel.length === 0, p + " 的内联 SVG 要么 aria-hidden 要么 role=img", String(svgsNoLabel.length));
  }

  /* 首页内容结构 */
  {
    const h = htmlOf["index.html"];
    check(/<h1 id="hero-title">让每一度峰谷价差，<br>都变成企业的利润<\/h1>/.test(h), "首页 h1 为主张「让每一度峰谷价差，都变成企业的利润」");
    check((h.match(/class="stat-card"/g) || []).length === 4, "首页 4 张数据卡（heroStats）");
    check((h.match(/class="pain-card"/g) || []).length === 3, "首页 3 张痛点卡");
    check((h.match(/class="product-card" data-model="/g) || []).length === 3, "首页 3 张产品卡（data-model 驱动色带）");
    check((h.match(/class="step-card"/g) || []).length === 4, "首页 4 步服务流程");
    check((h.match(/class="case-card" data-model="/g) || []).length === 3, "首页 3 个精选案例");
    check((h.match(/<details class="faq-item">/g) || []).length === 4, "首页 4 条 FAQ（details/summary）");
    check(/<figure class="hero-art">/.test(h) && /<svg viewBox="0 0 560 420" role="img" aria-label="[^"]{15,}"/.test(h), "首屏插画为带 aria-label 的内联 SVG");
    check((h.match(/<section class="hero" aria-labelledby="hero-title">/g) || []).length === 1, "首屏为 <section class=hero> 并由 h1 标注");
    check(h.includes('id="quick"') && h.includes('href="calculator.html"') && h.includes('href="products.html#sizer"'), "首页含速算入口并链接测算页与选型向导");
    check(!/<img\b/i.test(h), "首页不使用 <img>");
    const h2s = [...h.matchAll(/<h2[^>]*>([^<]+)</g)].map((m) => m[1]);
    check(h2s.length >= 5, "首页 h2 小节标题 ≥ 5（实际 " + h2s.length + "）");
  }
  /* 产品页 */
  {
    const h = htmlOf["products.html"];
    for (const id of ["compare-table", "sizer", "sz-kva", "sz-kva-out", "sz-power", "sz-capacity", "sz-model", "sz-note", "sz-go"]) {
      check((h.match(new RegExp('id="' + id + '"', "g")) || []).length === 1, "products.html 含唯一 #" + id);
    }
    check(/<table class="compare" id="compare-table">/.test(h) && /<caption>[^<]+<\/caption>/.test(h), "对比表带 caption 说明");
    check(/class="table-scroll" tabindex="0" role="region" aria-label="[^"]+"/.test(h), "对比表外层可横向滚动且可键盘聚焦（tabindex=0 role=region）");
    const kva = /<input type="range" id="sz-kva" min="([0-9]+)" max="([0-9]+)" step="([0-9]+)" value="([0-9]+)"/.exec(h);
    check(!!kva && kva[1] === "315" && kva[2] === "2500" && kva[3] === "5" && kva[4] === "630", "选型滑块范围 315–2500、步长 5、默认 630");
    check(/<output class="range-value" id="sz-kva-out" for="sz-kva">630 kVA<\/output>/.test(h), "选型滑块有 for 关联的 output 读数（630 kVA）");
    const chips = [...h.matchAll(/data-kva="([0-9]+)"/g)].map((m) => m[1]);
    check(JSON.stringify(chips) === JSON.stringify(["630", "800", "1600", "1670", "2500"]), "常用档位 5 个：630 / 800 / 1600 / 1670 / 2500", chips.join(","));
    check(h.includes('id="sz-power">94.5 kW<') && h.includes('id="sz-capacity">189 kWh<') && h.includes('id="sz-model">澄川 C100 液冷一体柜<'), "选型初始读数 94.5 kW / 189 kWh / 澄川 C100 液冷一体柜");
    check(/id="sz-note" role="status" aria-live="polite"/.test(h) && /id="sizer-out" aria-live="polite"/.test(h), "选型读数区与说明区为实时播报（aria-live=polite）");
    check(/id="sz-go" href="calculator\.html\?model=c100"/.test(h), "选型结果带「去测算」链接（calculator.html?model=c100）");
  }
  /* 测算页 */
  {
    const h = htmlOf["calculator.html"];
    for (const id of ["calc-form", "cf-model", "cf-spread", "cf-spread-out", "cf-days", "cf-days-out", "cf-reset", "cf-apply", "calc-out", "out-revenue", "out-invest", "out-om", "out-net", "out-payback", "out-co2", "out-lifetime", "out-discharge", "out-unit", "cf-chart", "cf-model-hint"]) {
      check((h.match(new RegExp('id="' + id + '"', "g")) || []).length === 1, "calculator.html 含唯一 #" + id);
    }
    const sp = /<input type="range" id="cf-spread" name="spread" min="([0-9.]+)" max="([0-9.]+)" step="([0-9.]+)" value="([0-9.]+)"/.exec(h);
    check(!!sp && sp[1] === "0.30" && sp[2] === "1.20" && sp[3] === "0.05" && sp[4] === "0.70", "价差滑块 0.30–1.20、步长 0.05、默认 0.70");
    const dy = /<input type="range" id="cf-days" name="days" min="([0-9]+)" max="([0-9]+)" step="([0-9]+)" value="([0-9]+)"/.exec(h);
    check(!!dy && dy[1] === "300" && dy[2] === "365" && dy[3] === "5" && dy[4] === "330", "天数滑块 300–365、步长 5、默认 330");
    const cycles = [...h.matchAll(/<input\b[^>]*type="radio"[^>]*>/g)].filter((m) => /name="cycles"/.test(m[0]) && /value="[12]"/.test(m[0])).map((m) => (/value="([12])"/.exec(m[0]) || [])[1] + (/\schecked\b/.test(m[0]) ? "*" : ""));
    check(JSON.stringify(cycles) === JSON.stringify(["1*", "2"]), "循环次数为 1 / 2 两个单选，默认 1", cycles.join(","));
    const opts = [...h.matchAll(/<option value="(c[0-9]+)"/g)].map((m) => m[1]);
    check(JSON.stringify(opts) === JSON.stringify(["c100", "c250", "c500"]) && /<option value="c100" selected>/.test(h), "型号下拉含 c100 / c250 / c500 且默认 c100");
    check(h.includes('id="out-revenue">4.37 万元<') && h.includes('id="out-invest">20.43 万元<') && h.includes('id="out-om">0.31 万元<') && h.includes('id="out-net">4.06 万元<'), "测算默认静态读数：年收益 4.37 万元、投资 20.43 万元、年运维 0.31 万元、年净收益 4.06 万元");
    check(h.includes('id="out-payback">5.03 年<') && h.includes('id="out-co2">35.6 t/年<') && h.includes('id="out-lifetime">20.22 万元<') && h.includes('id="out-discharge">62,436 kWh<'), "测算默认静态读数：回收期 5.03 年、减碳 35.6 t/年、10 年累计 20.22 万元、年放电量 62,436 kWh");
    check(/<canvas id="cf-chart" class="chart" role="img" aria-label="[^"]{15,}"><\/canvas>/.test(h), "canvas#cf-chart 带 role=img 与 aria-label");
    check(/<noscript>/.test(h) && h.includes("不构成合同报价"), "测算页含 noscript 提示与「不构成合同报价」声明");
    check(/<fieldset class="field fieldset">\s*<legend class="field-label">每日循环次数<\/legend>/.test(h), "循环次数使用 fieldset/legend 分组");
    check(/reactor|React|vue|angular|jquery/i.test(h + appJs) === false, "不使用任何第三方前端框架");
  }
  /* 案例页 */
  {
    const h = htmlOf["cases.html"];
    for (const id of ["case-filters", "cs-industry", "cs-region", "cs-model", "cs-search", "cs-sort", "cs-reset", "cs-summary", "cs-list", "cs-empty", "cs-empty-reset"]) {
      check((h.match(new RegExp('id="' + id + '"', "g")) || []).length === 1, "cases.html 含唯一 #" + id);
    }
    const sorts = [...h.matchAll(/<option value="(saving|payback|capacity)"/g)].map((m) => m[1]);
    check(JSON.stringify(sorts) === JSON.stringify(["saving", "payback", "capacity"]), "排序选项：saving / payback / capacity");
    check(/id="cs-summary" role="status" aria-live="polite"/.test(h) && /<div class="empty panel" id="cs-empty" hidden>/.test(h), "汇总条 role=status；空态默认 hidden");
    check(/<div class="case-grid" id="cs-list"><\/div>/.test(h), "#cs-list 为空容器，由脚本按数据渲染");
    check(/<noscript>/.test(h), "案例页含 noscript 提示");
  }
  /* 询价页 */
  {
    const h = htmlOf["contact.html"];
    for (const id of ["quote-form", "q-name", "q-company", "q-phone", "q-region", "q-model", "q-message", "q-consent", "q-msg-count", "q-submit", "q-status", "quote-success", "quote-success-title", "quote-id", "quote-summary", "quote-again", "lead-list", "lead-empty"]) {
      check((h.match(new RegExp('id="' + id + '"', "g")) || []).length === 1, "contact.html 含唯一 #" + id);
    }
    const errs = ["name", "company", "phone", "region", "model", "message", "consent"].map((k) => (h.includes('id="err-' + k + '"') ? 1 : 0)).reduce((a, b) => a + b, 0);
    check(errs === 7, "七个错误提示位 #err-name/company/phone/region/model/message/consent 齐全");
    for (const k of ["name", "company", "phone", "region", "model", "message", "consent"]) {
      check(new RegExp('id="q-' + k + '"[^>]*aria-describedby="[^"]*err-' + k).test(h), "#q-" + k + " 通过 aria-describedby 关联到 #err-" + k);
    }
    check(/<form class="panel quote-form" id="quote-form" novalidate/.test(h), "询价表单加 novalidate（校验由脚本统一完成）");
    check(/id="q-status" role="status" aria-live="polite"/.test(h) && /<div class="panel success-panel" id="quote-success" hidden tabindex="-1" role="region" aria-labelledby="quote-success-title">/.test(h), "状态区 role=status；成功面板默认 hidden、可聚焦、由标题标注");
    const regionOpts = [...(/<select id="q-region"[^>]*>([\s\S]*?)<\/select>/.exec(h) || ["", ""])[1].matchAll(/<option/g)].length;
    const modelOpts = [...(/<select id="q-model"[^>]*>([\s\S]*?)<\/select>/.exec(h) || ["", ""])[1].matchAll(/<option/g)].length;
    check(regionOpts === 1 && modelOpts === 1, "地区与型号下拉初始只有 1 个提示项，其余选项由脚本从数据文件填充");
    check(h.includes("cc-leads-v1") && h.includes("最多保留 20 条"), "页面说明 localStorage 键 cc-leads-v1 与 20 条上限");
  }
  /* 404 */
  {
    const h = htmlOf["404.html"];
    check(/class="notfound-code" aria-hidden="true">404</.test(h) && /<h1 id="nf-title">这条线路没有并网<\/h1>/.test(h), "404 页有 404 标识与 h1");
    check(h.includes('href="index.html"') && h.includes('href="calculator.html"') && h.includes('href="cases.html"'), "404 页提供首页 / 测算 / 案例三个入口");
  }
}

/* ============================================================
 * 3. 数据与同源一致性
 * ============================================================ */
section("3. 数据与同源一致性");
{
  let deep = false, deepMsg = "";
  try { assert.deepStrictEqual(JSON.parse(JSON.stringify(DATA)), rawData); deep = true; } catch (e) { deepMsg = String(e.message).slice(0, 160); }
  check(deep, "site/js/data.js 与 assets/site-data.json 深比较相等", deepMsg);
  check(rawData.version === "1.0.0" && DATA.version === "1.0.0", "数据版本 1.0.0");
  check(DATA.brand.name === "澄川储能" && DATA.brand.latin === "CHENGCHUAN ENERGY" && DATA.brand.tagline === "让每一度峰谷价差，都变成企业的利润", "品牌名 / 拉丁名 / 主张与需求一致");
  check(/example$/.test(DATA.brand.email) && /虚构/.test(DATA.brand.address), "联系方式为虚构占位域名与虚构地址");
  check(/^400-\d{3}-\d{4}$/.test(DATA.brand.phone), "服务热线为虚构 400 号码格式");

  check(DATA.heroStats.length === 4 && DATA.heroStats.map((s) => s.value).join(",") === "3,10,8000,90", "heroStats 4 项：3 / 10 / 8000 / 90");
  check(DATA.models.length === 3 && DATA.models.map((m) => m.id).join(",") === "c100,c250,c500", "3 个型号：c100 / c250 / c500");
  const M = Object.fromEntries(DATA.models.map((m) => [m.id, m]));
  check(M.c100.powerKw === 100 && M.c100.capacityKwh === 215 && M.c100.efficiency === 0.88 && M.c100.pricePerWh === 0.95 && M.c100.cycleLife === 8000 && M.c100.warrantyYears === 5, "C100：100 kW / 215 kWh / 0.88 / 0.95 元·Wh⁻¹ / 8000 次 / 5 年");
  check(M.c250.powerKw === 250 && M.c250.capacityKwh === 522 && M.c250.efficiency === 0.89 && M.c250.pricePerWh === 0.88, "C250：250 kW / 522 kWh / 0.89 / 0.88 元·Wh⁻¹");
  check(M.c500.powerKw === 500 && M.c500.capacityKwh === 1044 && M.c500.efficiency === 0.90 && M.c500.pricePerWh === 0.82, "C500：500 kW / 1044 kWh / 0.90 / 0.82 元·Wh⁻¹");
  check(DATA.models.every((m) => Array.isArray(m.features) && m.features.length === 3 && m.fit && m.sub && m.badge), "每个型号有副标题、定位标签、适用配变与 3 条特点");
  check(JSON.stringify(DATA.calc.cyclesOptions) === JSON.stringify([1, 2]) && DATA.calc.spread.min === 0.30 && DATA.calc.spread.max === 1.20 && DATA.calc.spread.step === 0.05, "calc 配置：循环 [1,2]、价差 0.30–1.20 步长 0.05");
  check(DATA.calc.days.min === 300 && DATA.calc.days.max === 365 && DATA.calc.days.step === 5 && DATA.calc.sizerKva.min === 315 && DATA.calc.sizerKva.max === 2500 && DATA.calc.sizerKva.step === 5, "calc 配置：天数 300–365 步长 5、kVA 315–2500 步长 5");
  check(DATA.calc.sizerPowerRatio === 0.15 && DATA.calc.sizerHours === 2 && DATA.calc.co2FactorKgPerKwh === 0.5703 && DATA.calc.lifetimeYears === 10 && DATA.calc.omRatePerYear === 0.015, "calc 配置：选型 0.15 × 配变 / 2 小时、CO₂ 因子 0.5703、10 年、运维率 1.5%");
  check(DATA.calc.defaults.model === "c100" && DATA.calc.defaults.spread === 0.70 && DATA.calc.defaults.cycles === 1 && DATA.calc.defaults.days === 330 && DATA.calc.defaults.sizerKva === 630, "calc.defaults：c100 / 0.70 / 1 / 330 / 630");

  check(DATA.industries.length === 7 && DATA.industries[0].id === "all", "7 个行业选项（含 all）");
  check(DATA.regions.length === 6 && DATA.regions[0].id === "all", "6 个地区选项（含 all）");
  check(DATA.cases.length === 10 && new Set(DATA.cases.map((c) => c.id)).size === 10, "10 条案例且 id 唯一");
  const indIds = new Set(DATA.industries.map((i) => i.id)), regIds = new Set(DATA.regions.map((r) => r.id));
  check(DATA.cases.every((c) => indIds.has(c.industry) && c.industry !== "all"), "每条案例的行业都在 industries 中");
  check(DATA.cases.every((c) => regIds.has(c.region) && c.region !== "all"), "每条案例的地区都在 regions 中");
  check(DATA.cases.every((c) => !!M[c.model]), "每条案例的型号都在 models 中");
  check(DATA.cases.every((c) => Number.isInteger(c.year) && c.year >= 2023 && c.year <= 2025), "案例年份均在 2023–2025");
  check(DATA.cases.every((c) => typeof c.annualSavingWan === "number" && c.annualSavingWan > 0 && c.annualSavingWan < 50 && c.paybackYears >= 3 && c.paybackYears <= 5), "案例年节省在 (0,50) 万元、回收期在 3–5 年");
  check(DATA.cases.every((c) => typeof c.highlight === "string" && c.highlight.length >= 12), "每条案例有亮点说明");
  const savingSum = Math.round(DATA.cases.reduce((a, c) => a + c.annualSavingWan, 0) * 10) / 10;
  check(savingSum === 150.2, "10 条案例年节省合计 150.2 万元（实际 " + savingSum + "）");
  check(DATA.process.length === 4 && DATA.process.map((p) => p.step).join(",") === "01,02,03,04", "服务流程 4 步（01–04）");
  check(DATA.faq.length === 4 && DATA.faq.every((f) => f.q && f.a), "FAQ 4 条且问答非空");
  const caseIdsInIndustry = (id) => DATA.cases.filter((c) => c.industry === id).map((c) => c.id).join(",");
  check(caseIdsInIndustry("electronics") === "c03,c04,c10" && caseIdsInIndustry("logistics") === "c07,c09" && caseIdsInIndustry("auto") === "c01,c02", "行业分布：电子 c03/c04/c10、物流 c07/c09、汽车 c01/c02");

  /* 静态 HTML 与数据同步 */
  for (const m of DATA.models) {
    const seg = new RegExp('<article class="product-card" data-model="' + m.id + '">([\\s\\S]*?)</article>').exec(html);
    const body = seg ? seg[1] : "";
    check(!!seg && body.includes("<h3>" + m.name + "</h3>") && body.includes(m.sub) && body.includes(m.badge), "index.html 产品卡 " + m.id + " 与数据一致（名称 / 副标题 / 标签）");
    check(body.includes(m.powerKw + " kW") && body.includes(m.capacityKwh + " kWh") && body.includes(m.efficiency.toFixed(2)) && body.includes(m.pricePerWh.toFixed(2) + " 元/Wh"), "index.html 产品卡 " + m.id + " 的功率 / 容量 / 效率 / 单价与 JSON 一致");
    check(m.features.every((f) => body.includes(f)), "index.html 产品卡 " + m.id + " 的 3 条特点与 JSON 逐字一致");
    check(body.includes('href="calculator.html?model=' + m.id + '"'), "index.html 产品卡 " + m.id + " 链接到 calculator.html?model=" + m.id);
    const opt = new RegExp('<option value="' + m.id + '"[^>]*>([^<]+)</option>').exec(htmlOf["calculator.html"]);
    check(!!opt && opt[1].includes(m.name) && opt[1].includes(m.powerKw + " kW") && opt[1].includes(m.capacityKwh + " kWh"), "calculator.html 下拉项 " + m.id + " 的文案与数据一致");
  }
  check(["3", "10", "8000", "90"].every((v) => html.includes(v)) && html.includes("标准化储能产品") && html.includes("行业样板案例") && html.includes("电芯循环寿命") && html.includes("并网调试时长（内）"), "index.html 数据卡数字与标签同 heroStats 一致");
  const top3 = DATA.cases.slice().sort((a, b) => b.annualSavingWan - a.annualSavingWan).slice(0, 3);
  const previewTitles = [...html.matchAll(/<article class="case-card" data-model="(c[0-9]+)">[\s\S]*?<h3>([^<]+)<\/h3>/g)].map((m) => m[2]);
  check(JSON.stringify(previewTitles) === JSON.stringify(top3.map((c) => c.title)), "index.html 精选 3 案例 = 年节省最高的 3 条（c04 / c10 / c03）", previewTitles.join(","));
  check(top3.every((c) => html.includes(c.annualSavingWan.toFixed(1)) && html.includes(c.paybackYears.toFixed(1))), "精选案例的年节省与回收期数字与 JSON 一致");
  check(DATA.faq.every((f) => html.includes(f.q) && html.includes(f.a)), "index.html 的 4 条 FAQ 问答与 JSON 逐字一致");
  check(DATA.process.every((p) => html.includes(p.title) && html.includes(p.text)), "index.html 的 4 步流程与 JSON 逐字一致");
  check(["m.powerKw", "m.capacityKwh", "m.efficiency", "m.pricePerWh", "m.cycleLife", "m.warrantyYears", "m.fit", "m.features"].every((k) => appJs.includes(k)), "app.js 的对比表从 CC_DATA.models 读取功率 / 容量 / 效率 / 单价 / 寿命 / 质保 / 配变 / 特点");
  check(/DATA\.industries/.test(appJs) && /DATA\.regions/.test(appJs) && /DATA\.models/.test(appJs) && /DATA\.cases/.test(appJs), "app.js 的筛选下拉与案例列表全部来自 CC_DATA");
  check(/Calc\.recommend\(DATA/.test(appJs) && /Calc\.arbitrageForModel\(DATA/.test(appJs) && /Calc\.validateLead\(/.test(appJs) && /Calc\.filterCases\(/.test(appJs) && /Calc\.sortCases\(/.test(appJs) && /Calc\.summarizeCases\(/.test(appJs), "app.js 的选型 / 测算 / 校验 / 筛选 / 排序 / 汇总全部调用 Calc 纯函数");
  check(!/function\s+(arbitrage|recommend|validateLead|filterCases)\b/.test(appJs), "app.js 不重复实现公式（没有与 calc.js 同名的本地函数）");
}

/* ============================================================
 * 4. 设计变量与 CSS 变量
 * ============================================================ */
section("4. 设计变量与 CSS 变量");
{
  const kebab = (k) => k.replace(/([a-z0-9])([A-Z])/g, "$1-$2").replace(/([a-z])([0-9])/g, "$1-$2").toLowerCase();
  const block = (re) => { const m = re.exec(css); return m ? m[1] : ""; };
  const lightBlock = block(/\n:root\s*\{([^}]*)\}/);
  const darkBlock = block(/\n:root\[data-theme="dark"\]\s*\{([^}]*)\}/);
  const mediaDark = block(/@media \(prefers-color-scheme: dark\)\s*\{\s*:root:not\(\[data-theme="light"\]\)\s*\{([^}]*)\}/);
  check(lightBlock.length > 200, ":root 浅色变量块可解析");
  check(darkBlock.length > 200 && /:root:not\(\[data-theme="light"\]\)/.test(css), ":root[data-theme=dark] 与 prefers-color-scheme 兜底块可解析");
  const decl = (blk, name) => { const m = new RegExp("--" + name.replace(/[-/\\^$*+?.()|[\]{}]/g, "\\$&") + ":\\s*([^;]+);").exec(blk); return m ? m[1].trim() : null; };
  const lightKeys = Object.keys(tokens.light), darkKeys = Object.keys(tokens.dark);
  check(lightKeys.length === 13 && darkKeys.length === 13, "tokens.light / tokens.dark 各 13 个语义色");
  const badLight = lightKeys.filter((k) => decl(lightBlock, "c-" + kebab(k)) !== tokens.light[k]);
  check(badLight.length === 0, "浅色 13 个 --c-* 变量与 tokens.light 逐项相等", badLight.map((k) => k + "=" + decl(lightBlock, "c-" + kebab(k)) + "≠" + tokens.light[k]).join("; "));
  const badDark = darkKeys.filter((k) => decl(darkBlock, "c-" + kebab(k)) !== tokens.dark[k]);
  check(badDark.length === 0, "深色 13 个 --c-* 变量与 tokens.dark 逐项相等", badDark.join(","));
  const badMedia = darkKeys.filter((k) => decl(mediaDark, "c-" + kebab(k)) !== tokens.dark[k]);
  check(badMedia.length === 0, "prefers-color-scheme 兜底块与 tokens.dark 逐项相等", badMedia.join(","));
  check(["#07756e", "#e8a100", "#7c5cd6"].every((c, i) => decl(lightBlock, "chart-" + (i + 1)) === tokens.series[i] && tokens.series[i] === c), "图表系列色 --chart-1/2/3 = " + tokens.series.join(" / "));
  check(decl(lightBlock, "radius") === tokens.radius + "px" && decl(lightBlock, "wrap") === tokens.wrap + "px" && decl(lightBlock, "tap") === tokens.target + "px", "--radius / --wrap / --tap 与 tokens 一致（" + tokens.radius + "px / " + tokens.wrap + "px / " + tokens.target + "px）");
  check(decl(lightBlock, "header-h") === tokens.headerHeight + "px" && decl(lightBlock, "hero-min") === tokens.heroMinHeight + "px", "--header-h / --hero-min 与 tokens 一致");
  check(["sm", "md", "lg", "pill"].every((k) => decl(lightBlock, "r-" + k) === tokens.radii[k] + "px"), "--r-sm / --r-md / --r-lg / --r-pill 与 tokens.radii 一致");
  check(decl(lightBlock, "font-sans") === tokens.font.sans && decl(lightBlock, "font-mono") === tokens.font.mono, "--font-sans / --font-mono 与 tokens.font 逐字一致");
  check(tokens.space.every((v, i) => decl(lightBlock, "space-" + (i + 1)) === v + "px"), "--space-1 … --space-8 = " + tokens.space.join(" / ") + " px");
  check(decl(lightBlock, "shadow-card") === tokens.shadow.card, "--shadow-card 与 tokens.shadow.card 一致");
  check(tokens.breakpoints.every((b) => new RegExp("@media \\(max-width: " + b + "px\\)").test(css)), "断点 " + tokens.breakpoints.join(" / ") + " px 均出现在 @media (max-width) 中");
  {
    const outside = css.replace(/\n:root\s*\{[^}]*\}/, "").replace(/@media \(prefers-color-scheme: dark\)\s*\{\s*:root:not\(\[data-theme="light"\]\)\s*\{[^}]*\}\s*\}/, "").replace(/\n:root\[data-theme="dark"\]\s*\{[^}]*\}/, "");
    const color = /#[0-9a-fA-F]{3,8}\b|\brgba?\(|\bhsla?\(/.exec(outside);
    check(!color, "style.css 在变量定义块之外没有颜色字面量（全部走 var(--c-*) 等变量）", color ? color[0] : "");
    const varUse = (outside.match(/var\(--[a-z0-9-]+\)/g) || []).length;
    check(varUse >= 150, "style.css 变量引用 ≥ 150 处（实际 " + varUse + "）");
  }
  {
    const hex = appJs.match(/#[0-9a-fA-F]{6}\b/g) || [];
    check(hex.length === 0, "app.js 不含六位十六进制颜色字面量（0 个，实际 " + hex.length + "）", hex.slice(0, 3).join(","));
    check(/cssVar\("--chart-1"\)/.test(appJs) && /cssVar\("--c-grid"\)/.test(appJs) && /cssVar\("--c-ink"\)/.test(appJs) && /cssVar\("--c-muted"\)/.test(appJs), "canvas 曲线从 CSS 变量读取 --chart-1 / --c-grid / --c-ink / --c-muted");
    check(/withAlpha\(cLine, 0\.12\)/.test(appJs) && /setLineDash\(\[5, 5\]\)/.test(appJs), "曲线面积用 12% 透明主色、回收期用虚线标注");
  }
  check(/prefers-reduced-motion: reduce/.test(css) && /prefers-reduced-motion: reduce/.test(appJs), "CSS 与 app.js 均处理 prefers-reduced-motion: reduce");
  check(/:focus-visible\s*\{[^}]*outline: 3px solid var\(--c-accent\)/.test(css), ":focus-visible 为 3px 实线外框");
  check(/overflow-x: hidden/.test(css) && /html \{ -webkit-text-size-adjust: 100%; scroll-behavior: smooth;/.test(css), "body 禁止横向溢出；平滑滚动在减少动效时关闭");
  check(/\.site-nav\.open \{ display: flex; \}/.test(css) && /@media \(max-width: 880px\)[\s\S]*?\.nav-toggle \{ display: inline-flex; \}/.test(css), "≤880px 显示菜单按钮，#btn-nav 通过 .site-nav.open 控制展开");
  check(/\.skip:focus \{ top: var\(--space-2\); \}/.test(css), "skip link 默认移出视口、聚焦时回到顶部");

  /* 对比度（WCAG 相对亮度） */
  const lum = (hex) => {
    const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)));
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  };
  const contrast = (a, b) => { const la = lum(a), lb = lum(b); return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05); };
  const pairs = [
    ["light", "ink", "bg", 7], ["light", "ink", "surface", 7], ["light", "ink", "surface2", 7],
    ["light", "muted", "surface", 4.5], ["light", "muted", "bg", 4.5], ["light", "accent", "surface", 4.5], ["light", "accent", "bg", 4.5],
    ["light", "accentInk", "accent", 4.5], ["light", "accent2Ink", "accent2", 4.5],
    ["dark", "ink", "bg", 7], ["dark", "ink", "surface", 7], ["dark", "ink", "surface2", 7],
    ["dark", "muted", "surface", 4.5], ["dark", "muted", "bg", 4.5], ["dark", "accent", "surface", 4.5], ["dark", "accent", "bg", 4.5],
    ["dark", "accentInk", "accent", 4.5], ["dark", "accent2Ink", "accent2", 4.5]
  ];
  const fails = pairs.filter(([t, a, b, min]) => contrast(tokens[t][a], tokens[t][b]) < min);
  check(/\.readout-accent \.readout-label, \.readout-accent \.readout-sub \{ color: var\(--c-accent-2-ink\); opacity: 1; \}/.test(css), "琥珀读数卡（readout-accent）的标签与副标题均用 accent-2-ink 实色、不降透明度（accent-2 底上不出现 muted 辅助文字）");
  check(/\.readout-good \.readout-label, \.readout-good \.readout-sub \{ color: var\(--c-accent-ink\); opacity: 1; \}/.test(css), "绿色读数卡（readout-good）的标签与副标题均用 accent-ink 实色、不降透明度");
  check(/\.calc-form select \{ padding-right: 2\.4rem; text-overflow: ellipsis; \}/.test(css), "测算页型号下拉预留右侧箭头空间（padding-right 2.4rem，文字不再被裁切）");
  check(fails.length === 0, "深浅两套配色的 18 组文字 / 背景对比度全部达标（正文与数字 ≥ 7:1 或 4.5:1）", fails.map(([t, a, b, min]) => t + "." + a + "/" + b + "=" + contrast(tokens[t][a], tokens[t][b]).toFixed(2) + "<" + min).join("; "));
  const sample = [contrast(tokens.light.accent, tokens.light.surface), contrast(tokens.light.muted, tokens.light.surface), contrast(tokens.dark.ink, tokens.dark.surface)];
  console.log("  （参考对比度：light accent/白 " + r4(sample[0]) + "，light muted/白 " + r4(sample[1]) + "，dark ink/surface " + r4(sample[2]) + "）");
}

/* ============================================================
 * 5. calc.js 纯函数数值
 * ============================================================ */
section("5. calc.js 纯函数数值");
{
  /* 5.1 默认参数：三款型号 */
  const d100 = Calc.arbitrageForModel(DATA, "c100");
  check(d100 && near(d100.annualDischargeKwh, 62436, 1e-6), "C100 默认年放电量 = 215 × 0.88 × 1 × 330 = 62,436 kWh（实际 " + r4(d100.annualDischargeKwh) + "）");
  check(near(d100.annualRevenue, 43705.2, 1e-6) && near(d100.investment, 204250, 1e-6) && near(d100.annualOm, 3063.75, 1e-6), "C100 年收益 43,705.2 元、投资 204,250 元、年运维 3,063.75 元");
  check(near(d100.annualNet, 40641.45, 1e-6) && near(d100.paybackYears, 204250 / 40641.45, 1e-9), "C100 年净收益 40,641.45 元、回收期 = 204250 ÷ 40641.45 = " + r4(d100.paybackYears) + " 年");
  check(near(d100.co2TonsPerYear, 62436 * 0.5703 / 1000, 1e-9) && near(d100.co2TonsPerYear, 35.6073, 0.00005), "C100 年减碳 = 年放电量 × 0.5703 kg/kWh = " + r4(d100.co2TonsPerYear) + " 吨");
  check(near(d100.lifetimeNet, 40641.45 * 10 - 204250, 1e-6) && d100.yearly.length === 11, "C100 10 年累计净收益 = 年净收益 × 10 − 投资 = " + r4(d100.lifetimeNet) + " 元；yearly 有 11 个点（第 0–10 年）");
  check(near(d100.yearly[0], -204250, 0.01) && near(d100.yearly[10], 202164.5, 0.01) && near(d100.yearly[5], -204250 + 40641.45 * 5, 0.01), "yearly：第 0 年 −204,250，第 5 年 −1,042.75，第 10 年 +202,164.5");
  check(d100.yearly[4] < 0 && d100.yearly[5] < 0 && d100.yearly[6] > 0, "累计净收益在第 5 年仍略为负、第 6 年转正（与回收期 5.03 年一致）");
  check(d100.input.pricePerKwh === 950 && d100.input.capacityKwh === 215 && d100.input.lifetimeYears === 10 && d100.input.omRatePerYear === 0.015, "arbitrageForModel 组装的输入：单价 950 元/kWh、容量 215 kWh、10 年、1.5%");
  check(Calc.arbitrageForModel(DATA, "nope") === null, "未知型号返回 null");

  const d250 = Calc.arbitrageForModel(DATA, "c250"), d500 = Calc.arbitrageForModel(DATA, "c500");
  check(near(d250.annualDischargeKwh, 153311.4, 1e-6) && near(d250.investment, 459360, 1e-6) && near(d250.paybackYears, 4.5740, 0.0005) && near(d250.co2TonsPerYear, 87.4335, 0.0006), "C250 默认：年放电 153,311.4 kWh、投资 459,360 元、回收期 4.57 年、减碳 87.4 吨");
  check(near(d500.annualDischargeKwh, 310068, 1e-6) && near(d500.investment, 856080, 1e-6) && near(d500.paybackYears, 4.1924, 0.0005) && near(d500.co2TonsPerYear, 176.8318, 0.0006), "C500 默认：年放电 310,068 kWh、投资 856,080 元、回收期 4.19 年、减碳 176.8 吨");
  check(d500.paybackYears < d250.paybackYears && d250.paybackYears < d100.paybackYears, "型号越大单价越低：回收期 C500 < C250 < C100");
  check(near(d250.lifetimeNet, 544915.8, 0.01) && near(d500.lifetimeNet, 1185984, 0.01), "C250 / C500 的 10 年累计净收益 544,915.8 / 1,185,984 元");

  /* 5.2 其它工况 */
  const boost = Calc.arbitrageForModel(DATA, "c100", { spread: 1.0, cycles: 2, days: 300 });
  check(near(boost.annualDischargeKwh, 113520, 1e-6) && near(boost.annualRevenue, 113520, 1e-6) && near(boost.annualNet, 110456.25, 1e-6), "C100 价差 1.00、2 循环、300 天：年放电 113,520 kWh、年收益 113,520 元、年净收益 110,456.25 元");
  check(near(boost.paybackYears, 1.8492, 0.0005) && near(boost.co2TonsPerYear, 64.7405, 0.0006) && near(boost.lifetimeNet, 900312.5, 0.01), "该工况：回收期 1.85 年、减碳 64.7 吨、10 年累计 900,312.5 元");
  const low = Calc.arbitrageForModel(DATA, "c100", { spread: 0.30, cycles: 1, days: 300 });
  check(near(low.paybackYears, 14.63, 0.005) && low.lifetimeNet < 0 && near(low.lifetimeNet, -64607.5, 0.01), "C100 价差 0.30、1 循环、300 天：回收期 14.63 年，10 年累计为负（−64,607.5 元）");
  const flat = Calc.arbitrage({ capacityKwh: 215, efficiency: 0.88, spread: 0, cycles: 1, days: 330, pricePerKwh: 950, co2FactorKgPerKwh: 0.5703, lifetimeYears: 10, omRatePerYear: 0.015 });
  check(flat.paybackYears === Infinity && flat.annualNet === -3063.75 && Calc.formatPayback(flat.paybackYears) === "无法回收", "零价差：年净收益为负、回收期 Infinity、格式化为「无法回收」");
  check(Calc.arbitrageForModel(DATA, "c100", { spread: 0.9 }).paybackYears < Calc.arbitrageForModel(DATA, "c100", { spread: 0.8 }).paybackYears, "价差越大回收期越短（单调）");
  check(Calc.arbitrageForModel(DATA, "c100", { cycles: 2 }).paybackYears < Calc.arbitrageForModel(DATA, "c100", { cycles: 1 }).paybackYears, "每日 2 次循环的回收期短于 1 次");
  check(near(Calc.arbitrageForModel(DATA, "c100", { cycles: 2 }).co2TonsPerYear, 2 * d100.co2TonsPerYear, 1e-9), "减碳量与循环次数成正比：2 循环 = 2 × 1 循环");
  check(Calc.arbitrageForModel(DATA, "c100", { days: 365 }).annualRevenue > Calc.arbitrageForModel(DATA, "c100", { days: 330 }).annualRevenue, "年运行天数越多，年收益越高");
  check(Calc.arbitrageForModel(DATA, "c100", {}).paybackYears === d100.paybackYears && Calc.arbitrageForModel(DATA, "c100", { spread: 0.70, cycles: 1, days: 330 }).annualNet === d100.annualNet, "空参数与显式默认参数结果一致");

  /* 5.3 格式化 */
  check(Calc.formatWan(43705.2) === "4.37 万元" && Calc.formatWan(204250) === "20.43 万元" && Calc.formatWan(3063.75) === "0.31 万元" && Calc.formatWan(40641.45) === "4.06 万元", "formatWan：4.37 / 20.43 / 0.31 / 4.06 万元");
  check(Calc.formatWan(202164.5) === "20.22 万元" && Calc.formatWan(-64607.5) === "-6.46 万元" && Calc.formatWan(0) === "0.00 万元", "formatWan：20.22 万元、负数 −6.46 万元、0.00 万元");
  check(Calc.formatPayback(d100.paybackYears) === "5.03 年" && Calc.formatPayback(d250.paybackYears) === "4.57 年" && Calc.formatPayback(d500.paybackYears) === "4.19 年" && Calc.formatPayback(boost.paybackYears) === "1.85 年", "formatPayback：5.03 / 4.57 / 4.19 / 1.85 年");
  check(Calc.formatTons(d100.co2TonsPerYear) === "35.6 t/年" && Calc.formatTons(d250.co2TonsPerYear) === "87.4 t/年" && Calc.formatTons(d500.co2TonsPerYear) === "176.8 t/年" && Calc.formatTons(boost.co2TonsPerYear) === "64.7 t/年", "formatTons：35.6 / 87.4 / 176.8 / 64.7 t/年");
  check(Calc.formatKwh(62436) === "62,436 kWh" && Calc.formatKwh(153311.4) === "153,311 kWh" && Calc.formatKwh(113520) === "113,520 kWh" && Calc.formatKwh(310068) === "310,068 kWh" && Calc.formatKwh(999) === "999 kWh", "formatKwh：千分位分隔且四舍五入（62,436 / 153,311 / 113,520 / 310,068 / 999 kWh）");

  /* 5.4 选型向导 */
  const R = (k) => Calc.recommend(DATA, k);
  check(R(630).powerKw === 94.5 && R(630).capacityKwh === 189 && R(630).modelId === "c100" && R(630).enough === true, "选型 630 kVA → 94.5 kW / 189 kWh / c100");
  check(R(630).modelName === "澄川 C100" && R(630).modelSub === "液冷一体柜" && R(630).note === "按配变容量的 15% 取建议功率、按 2 小时取建议容量；澄川 C100 额定 100 kW / 215 kWh，满足 94.5 kW / 189 kWh 需求。", "选型 630 kVA 的型号名与说明文案");
  check(R(315).powerKw === 47.3 && R(315).capacityKwh === 94.6 && R(315).modelId === "c100", "选型下界 315 kVA → 47.3 kW / 94.6 kWh / c100");
  check(R(800).powerKw === 120 && R(800).capacityKwh === 240 && R(800).modelId === "c250", "选型 800 kVA → 120 kW / 240 kWh / c250（C100 功率 100 kW 不够）");
  check(R(1600).powerKw === 240 && R(1600).capacityKwh === 480 && R(1600).modelId === "c250", "选型 1600 kVA → 240 kW / 480 kWh / c250");
  check(R(1665).powerKw === 249.8 && R(1665).capacityKwh === 499.6 && R(1665).modelId === "c250", "选型边界 1665 kVA → 249.8 kW / 499.6 kWh 仍为 c250");
  check(R(1670).powerKw === 250.5 && R(1670).capacityKwh === 501 && R(1670).modelId === "c500", "选型边界 1670 kVA → 250.5 kW / 501 kWh 跳到 c500");
  check(R(2500).powerKw === 375 && R(2500).capacityKwh === 750 && R(2500).modelId === "c500" && R(2500).enough === true, "选型上界 2500 kVA → 375 kW / 750 kWh / c500");
  check(R(100).kva === 315 && R(99999).kva === 2500 && R("abc") === null && R(NaN) === null, "超出范围时钳制到 315 / 2500；非数字返回 null");
  let first250 = 0, first500 = 0, switches = 0, prev = "";
  for (let k = 315; k <= 2500; k += 5) {
    const m = R(k).modelId;
    if (m === "c250" && !first250) first250 = k;
    if (m === "c500" && !first500) first500 = k;
    if (m !== prev) { switches++; prev = m; }
  }
  check(first250 === 670 && first500 === 1670 && switches === 3, "全量扫描 315–2500（步长 5）：c250 首次出现在 670 kVA（100.5 kW 超出 C100）、c500 首次出现在 1670 kVA（250.5 kW 超出 C250），型号只切换 2 次（单调不回头）");
  check(DATA.models.every((m) => R(m.powerKw / 0.15 - 1e-9).modelId === m.id || R(m.powerKw / 0.15 - 1e-9).enough), "每个型号在其额定功率对应的 kVA 处都被选中或由更大型号接住");
  check(R(1670).note.includes("澄川 C500") && R(1670).note.includes("250.5 kW / 501 kWh"), "1670 kVA 的说明引用 澄川 C500 与 250.5 kW / 501 kWh");

  /* 5.5 案例筛选 / 排序 / 汇总 */
  const ids = (arr) => arr.map((c) => c.id).join(",");
  check(ids(Calc.filterCases(DATA.cases, {})) === "c01,c02,c03,c04,c05,c06,c07,c08,c09,c10", "无筛选返回全部 10 条（原顺序）");
  check(ids(Calc.filterCases(DATA.cases, { industry: "electronics" })) === "c03,c04,c10", "行业 electronics → c03,c04,c10");
  check(ids(Calc.filterCases(DATA.cases, { region: "east" })) === "c01,c02,c03,c05", "地区 east → c01,c02,c03,c05");
  check(ids(Calc.filterCases(DATA.cases, { model: "c250" })) === "c01,c05,c07,c09", "型号 c250 → c01,c05,c07,c09");
  check(ids(Calc.filterCases(DATA.cases, { keyword: "电子" })) === "c02,c03,c04,c10", "关键词「电子」→ 4 条（c02,c03,c04,c10）");
  check(ids(Calc.filterCases(DATA.cases, { keyword: "物流" })) === "c07,c09" && ids(Calc.filterCases(DATA.cases, { keyword: "汽车" })) === "c01,c02", "关键词「物流」→ 2 条、「汽车」→ 2 条");
  check(ids(Calc.filterCases(DATA.cases, { keyword: "  冷链  " })) === "c07" && ids(Calc.filterCases(DATA.cases, { keyword: "zzz不存在" })) === "", "关键词两端空格被忽略；无匹配返回空数组");
  check(ids(Calc.filterCases(DATA.cases, { industry: "electronics", region: "east" })) === "c03", "组合筛选：electronics + east → c03");
  check(ids(Calc.filterCases(DATA.cases, { industry: "all", region: "all", model: "all", keyword: "" })) === ids(DATA.cases), "全为 all / 空串时等于不筛选");
  check(Calc.filterCases(DATA.cases, { industry: "electronics" }).length === 3 && DATA.cases.length === 10, "filterCases 不修改入参数组");
  const S = (q) => Calc.summarizeCases(Calc.filterCases(DATA.cases, q));
  check(S({}).count === 10 && S({}).savingWan === 150.2 && S({}).paybackAvg === 3.9, "汇总（全部）：10 个 · 150.2 万元 · 平均 3.90 年");
  check(S({ industry: "electronics" }).count === 3 && S({ industry: "electronics" }).savingWan === 70.9 && S({ industry: "electronics" }).paybackAvg === 3.7, "汇总（electronics）：3 个 · 70.9 万元 · 平均 3.70 年");
  check(S({ region: "east" }).count === 4 && S({ region: "east" }).savingWan === 52.3 && S({ region: "east" }).paybackAvg === 3.9, "汇总（east）：4 个 · 52.3 万元 · 平均 3.90 年");
  check(S({ model: "c250" }).count === 4 && S({ model: "c250" }).savingWan === 46.4 && S({ model: "c250" }).paybackAvg === 3.95, "汇总（c250）：4 个 · 46.4 万元 · 平均 3.95 年");
  check(JSON.stringify(S({ keyword: "zzz" })) === JSON.stringify({ count: 0, savingWan: 0, paybackAvg: 0 }), "空结果汇总为 0 / 0 / 0");
  const before = ids(DATA.cases);
  check(ids(Calc.sortCases(DATA.cases, "saving", DATA.models)) === "c04,c10,c03,c08,c05,c01,c07,c09,c06,c02", "按年节省高→低：c04,c10,c03,c08,c05,c01,c07,c09,c06,c02");
  check(ids(Calc.sortCases(DATA.cases, "payback", DATA.models)) === "c05,c04,c10,c03,c08,c06,c01,c07,c09,c02", "按回收期短→长：c05,c04,c10,c03,c08,c06,c01,c07,c09,c02");
  check(ids(Calc.sortCases(DATA.cases, "capacity", DATA.models)) === "c04,c10,c03,c08,c05,c01,c07,c09,c06,c02", "按容量大→小：C500 四条在前、C100 两条在后");
  check(ids(DATA.cases) === before && ids(Calc.sortCases(DATA.cases, "unknown-key", DATA.models)) === ids(Calc.sortCases(DATA.cases, "saving", DATA.models)), "sortCases 不修改入参；未知排序键按 saving 处理");
  check(Calc.sortCases(Calc.filterCases(DATA.cases, { industry: "logistics" }), "payback", DATA.models).map((c) => c.id).join(",") === "c07,c09", "筛选后排序：logistics 按回收期 → c07(4.1), c09(4.2)");

  /* 5.6 标签与型号名 */
  check(Calc.modelLabel(DATA.models, "c250") === "澄川 C250 集装箱式" && Calc.modelLabel(DATA.models, "undecided") === "暂不确定，请顾问推荐" && Calc.modelLabel(DATA.models, "zzz") === "", "modelLabel：c250 / undecided / 未知");
  check(Calc.industryLabel(DATA, "electronics") === "电子制造" && Calc.industryLabel(DATA, "nope") === "" && Calc.regionLabel(DATA, "west") === "西部" && Calc.regionLabel(DATA, "nope") === "", "industryLabel / regionLabel：已知返回中文名、未知返回空串");
  check(Calc.industryLabel(DATA, "all") === "全部行业" && Calc.regionLabel(DATA, "all") === "全部地区", "all 的标签为「全部行业」「全部地区」");

  /* 5.7 询价校验 */
  const V = (lead) => Calc.validateLead(lead, DATA);
  const good = { name: "王工", company: "杭州澄川测试有限公司", phone: "13800138000", region: "east", model: "c250", message: "配变 800 kVA，两班制生产。", consent: true };
  check(V(good).ok === true && Object.keys(V(good).errors).length === 0, "完整合法询价单通过校验");
  const empty = V({});
  check(empty.ok === false && JSON.stringify(Object.keys(empty.errors).sort()) === JSON.stringify(["company", "consent", "model", "name", "phone", "region"]), "空表单报 6 个字段错误（姓名 / 公司 / 手机号 / 地区 / 型号 / 隐私勾选），备注选填不报错");
  check(empty.errors.name === "请填写联系人姓名（至少 2 个字）。" && empty.errors.company === "请填写公司名称（至少 2 个字）。" && empty.errors.phone === "请填写 11 位手机号。", "空表单文案：姓名 / 公司 / 手机号与需求逐字一致");
  check(empty.errors.region === "请选择所在地区。" && empty.errors.model === "请选择意向型号。" && empty.errors.consent === "请先阅读并勾选同意隐私说明。", "空表单文案：地区 / 型号 / 隐私勾选与需求逐字一致");
  check(V({ ...good, phone: "2380013800" }).errors.phone === "手机号格式不正确，应为 1 开头的 11 位数字。", "手机号非 1 开头 → 格式错误文案");
  check(!V({ ...good, phone: "1380013800" }).ok && !V({ ...good, phone: "138001380001" }).ok && !V({ ...good, phone: "1380013800a" }).ok && !V({ ...good, phone: "138 0013 8000" }).ok, "10 位、12 位、含字母、含空格的手机号都被拒绝");
  check(V({ ...good, phone: " 13800138000 " }).ok === true, "手机号两端空格被裁剪后可通过");
  check(V({ ...good, name: " 王 " }).errors.name && V({ ...good, name: "  王工  " }).ok === true, "姓名裁剪后不足 2 字报错、足够 2 字通过");
  check(V({ ...good, company: "A" }).errors.company && V({ ...good, company: "  " }).errors.company, "公司名不足 2 字报错");
  check(V({ ...good, region: "all" }).errors.region && V({ ...good, region: "mars" }).errors.region, "地区为 all 或未知值时报错");
  check(V({ ...good, model: "undecided" }).ok === true && V({ ...good, model: "c999" }).errors.model, "型号允许 undecided；未知型号报错");
  check(V({ ...good, consent: "yes" }).errors.consent && V({ ...good, consent: 1 }).errors.consent && V({ ...good, consent: false }).errors.consent, "同意隐私说明必须为布尔 true（字符串 / 数字 / false 均报错）");
  const msg200 = "字".repeat(200), msg201 = "字".repeat(201);
  check(V({ ...good, message: msg200 }).ok === true && V({ ...good, message: "  " + msg200 + "  " }).ok === true, "备注 200 字（裁剪后）通过");
  check(V({ ...good, message: msg201 }).errors.message === "备注不超过 200 字。" && V({ ...good, message: msg201 }).ok === false, "备注 201 字 → 备注不超过 200 字。");
  check(Calc.MAX_MESSAGE === 200 && Calc.MODEL_UNDECIDED === "undecided", "常量 MAX_MESSAGE = 200、MODEL_UNDECIDED = undecided");
  const multi = V({ name: "", company: "", phone: "123", region: "", model: "", consent: false, message: msg201 });
  check(multi.ok === false && Object.keys(multi.errors).length === 7, "多个字段同时错误时一次返回全部 7 条错误");

  /* 5.8 编号与最近记录 */
  check(Calc.makeQuoteId(new Date(2026, 11, 29), 1) === "CC-20261229-0001", "makeQuoteId(2026-12-29, 1) = CC-20261229-0001");
  check(Calc.makeQuoteId(new Date(2027, 0, 5), 7) === "CC-20270105-0007" && Calc.makeQuoteId(new Date(2027, 0, 5), 12345) === "CC-20270105-2345" && Calc.makeQuoteId(new Date(2027, 0, 5), 0) === "CC-20270105-0000", "makeQuoteId：月日补零、序号 4 位补零、超过 9999 回绕");
  check(Calc.makeQuoteId(new Date(2026, 9, 3), -3) === "CC-20261003-9997", "makeQuoteId：负数序号回绕为正");
  const seed = Array.from({ length: 20 }, (_, i) => ({ id: "CC-20261229-" + String(i + 1).padStart(4, "0") }));
  const pushed = Calc.pushLead(seed, { id: "CC-20261229-0021" }, 20);
  check(pushed.length === 20 && pushed[0].id === "CC-20261229-0021" && pushed[19].id === "CC-20261229-0019" && seed[0].id === "CC-20261229-0001" && seed.length === 20, "pushLead：新记录插到最前、最多 20 条、不修改原数组");
  check(Calc.pushLead([], { id: "x" }, 20).length === 1 && Calc.pushLead([{ id: "a" }], { id: "b" }, 1).length === 1, "pushLead：空列表与上限为 1 的边界");
  check(/localStorage\.setItem\(LEADS_KEY/.test(appJs) && /localStorage\.getItem\(LEADS_KEY/.test(appJs) && /MAX_LEADS = 20/.test(appJs) && /Calc\.pushLead\(leads, record, MAX_LEADS\)/.test(appJs), "app.js 用 cc-leads-v1 读写最近记录并交给 Calc.pushLead 截断到 20 条");
  check(/Calc\.makeQuoteId\(now, seq\)/.test(appJs) && appJs.includes("/-(\\d{4})$/."), "app.js 用 Calc.makeQuoteId 生成编号并按已有编号的最大序号 + 1 递增");
}

/* ============================================================
 * 6. 文档、许可与截图
 * ============================================================ */
section("6. 文档、许可与截图");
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
    check(/澄川储能/.test(brief) && /虚构/.test(brief) && /工商业储能/.test(brief), "brief.md 写明虚构委托方与行业（澄川储能 · 工商业储能）");
    check(/R→实现→rubric|R → 实现 → rubric|映射/.test(brief), "brief.md 含 R→实现→rubric 映射表");
    const rows = (brief.match(/^\|\s*R\d+\s*\|/gm) || []).length;
    check(rows >= 16, "brief.md 映射表至少 16 行（R1–R16 各一行，实际 " + rows + "）");
    check(/约束/.test(brief) && /非目标/.test(brief) && /纯静态/.test(brief) && /不联网/.test(brief), "brief.md 写明约束（纯静态、不联网）与非目标");
  }
  {
    const qIds = [...rubric.matchAll(/^### (Q\d+)\b/gm)].map((m) => m[1]);
    const want = Array.from({ length: 14 }, (_, i) => "Q" + (i + 1));
    check(JSON.stringify(qIds) === JSON.stringify(want), "rubric.md 以 ### Q1 … Q14 逐条列出 14 条 rubric（实际 " + qIds.length + " 条）", qIds.join(","));
    const visual = (rubric.match(/^### Q[1-4]\b/gm) || []).length, func = (rubric.match(/^### Q(?:[5-9]|10)\b/gm) || []).length, quant = (rubric.match(/^### Q1[1-4]\b/gm) || []).length;
    check(visual === 4 && func === 6 && quant === 4, "rubric 分组：视觉 Q1–Q4 共 4 条、功能 Q5–Q10 共 6 条、定量 Q11–Q14 共 4 条");
    check((rubric.match(/判定口径/g) || []).length >= 14 && (rubric.match(/验证方法/g) || []).length >= 14 && (rubric.match(/证据索引/g) || []).length >= 14, "每条 rubric 均含判定口径、验证方法、证据索引");
    check((rubric.match(/判定为「是」|是：/g) || []).length >= 14 && (rubric.match(/判定为「否」|否：/g) || []).length >= 14, "每条 rubric 均给出「是」「否」两种判定口径");
    check(rubric.includes("末条（最旧保留）`-0002`") && !/末条 `-0022`/.test(rubric) && rubric.includes("首条（最新）编号后缀 `-0021`"), "rubric Q9 的编号后缀示例与实现 / e2e 一致（首条 -0021、末条 -0002，不再出现 -0022 笔误）");
    check(/4\.37 万元/.test(rubric) && /5\.03 年/.test(rubric) && /35\.6 t\/年/.test(rubric) && /20\.22 万元/.test(rubric) && /4\.57 年/.test(rubric) && /4\.19 年/.test(rubric) && /1\.85 年/.test(rubric), "定量 rubric 写明默认与其它工况的关键数值（4.37 万元 / 5.03 年 / 35.6 t/年 / 20.22 万元 / 4.57 年 / 4.19 年 / 1.85 年）");
    check(/94\.5 kW/.test(rubric) && /189 kWh/.test(rubric) && /250\.5 kW/.test(rubric) && /501 kWh/.test(rubric) && /150\.2 万元/.test(rubric) && /70\.9 万元/.test(rubric), "定量 rubric 写明选型与案例汇总数值（94.5 kW / 189 kWh / 250.5 kW / 501 kWh / 150.2 万元 / 70.9 万元）");
    for (const id of qIds) {
      const seg = rubric.split("### " + id)[1].split("\n### ")[0];
      check(/selfcheck|自检/.test(seg) && /e2e/i.test(seg), id + " 的证据索引同时指向自检与 e2e");
    }
  }
  {
    check(/MIT License/.test(license) && /CC-BY-4\.0|Creative Commons Attribution 4\.0/.test(license), "LICENSE 同时包含 MIT 与 CC-BY-4.0");
    check(/Chengchuan Energy Corporate Site Benchmark Item/.test(license), "LICENSE 的署名实体为 Chengchuan Energy Corporate Site Benchmark Item");
    check(/训练/.test(license) && /评测/.test(license) && /改写/.test(license), "LICENSE 明示允许 AI 训练、评测与改写");
    check(/澄川储能/.test(license) && /CC-BY-4\.0/.test(license), "LICENSE 列明文档与素材的 CC-BY-4.0 范围");
    check(/不含|不包含|无/.test(license) && /(真实|第三方)/.test(license), "LICENSE 声明不含真实数据或第三方受限内容");
  }
  {
    check(/原创/.test(sources) && /MIT/.test(sources) && /CC-BY-4\.0/.test(sources), "SOURCES.md 写明原创、MIT 与 CC-BY-4.0");
    check(/无第三方/.test(sources) && /(无|不含)[^。\n]*(真实生产数据|真实客户|凭证|隐私)/.test(sources), "SOURCES.md 声明无第三方素材、无真实数据 / 凭证 / 隐私");
    check(["site-data.json", "design-tokens.json", "wireframes.svg", "calc.js", "app.js", "data.js", "style.css"].every((f) => sources.includes(f)), "SOURCES.md 逐项覆盖数据、素材与源码文件");
    check(/0\.5703/.test(sources) && /(电网|排放因子|公开)[^。\n]*/.test(sources), "SOURCES.md 说明 CO₂ 因子 0.5703 kg/kWh 的口径来源");
  }
  {
    check(/自检结果：/.test(verif) && /结果：/.test(verif), "VERIFICATION.md 记录了自检与 e2e 的输出格式");
    check(/无法自动验证|未能在本机自动验证|未测/.test(verif), "VERIFICATION.md 有「未测 / 无法自动验证」声明节");
    check(/4\.37 万元/.test(verif) && /5\.03 年/.test(verif) && /1\.85 年/.test(verif) && /150\.2 万元/.test(verif), "VERIFICATION.md 记录了关键参考数值（4.37 万元 / 5.03 年 / 1.85 年 / 150.2 万元）");
    check(/commit|提交哈希/.test(verif) && /[0-9a-f]{7,40}/.test(verif), "VERIFICATION.md 说明与仓库 commit 的对应方式并给出提交哈希");
    check(/node tests\/selfcheck\.mjs/.test(verif) && /e2e_playwright\.py/.test(verif), "VERIFICATION.md 给出两条复跑命令");
  }
  {
    check(/青禾庭院/.test(diff) && /齿轮小邮差/.test(diff) && /弹道实验室/.test(diff), "DIFFERENTIATION.md 对照本校已公开的《青禾庭院》《齿轮小邮差》《弹道实验室》");
    check(/企业官网/.test(diff) && /工商业储能|储能/.test(diff) && /去重|不重复|差异/.test(diff), "DIFFERENTIATION.md 从行业 / 结构 / 交互 / 素材说明与已公开题目的差异");
    check(/青禾/.test(diff) && /(预算|插画|SVG)[^。\n]*/.test(diff), "DIFFERENTIATION.md 逐项说明与《青禾庭院》的差异点");
  }
  {
    const links = ["brief.md", "assets/", "site/", "rubric.md", "tests/selfcheck.mjs", "tests/e2e_playwright.py", "SOURCES.md", "LICENSE", "VERIFICATION.md", "DIFFERENTIATION.md", "screenshots/"];
    const miss = links.filter((l) => !readme.includes(l));
    check(miss.length === 0, "根 README.md 含四部分与配套文件的导航链接（" + links.length + " 项）", miss.join(", "));
    check(/node tests\/selfcheck\.mjs/.test(readme) && /python -m http\.server/.test(readme) && /e2e_playwright\.py/.test(readme), "根 README.md 给出复跑命令（自检 / 静态服务 / e2e）");
    check(/项目结构|目录/.test(readme) && /授权|许可/.test(readme), "根 README.md 含目录结构与授权说明");
    check(/3 款|三款|C100/.test(readme) && /150\.2|10 个/.test(readme) && /4\.37|5\.03/.test(readme), "根 README.md 概述了作品规模与关键数值");
  }
  {
    const rSeen = new Set([...siteReadme.matchAll(/\bR(\d+)\b/g)].map((m) => Number(m[1])));
    const miss = Array.from({ length: 16 }, (_, i) => i + 1).filter((n) => !rSeen.has(n));
    check(miss.length === 0, "site/README.md 的对照表覆盖 R1–R16", miss.join(","));
    check(/python -m http\.server/.test(siteReadme) && /node tests\/selfcheck\.mjs/.test(siteReadme), "site/README.md 含运行说明与自检命令");
    check(/calc\.js/.test(siteReadme) && /CC_DATA/.test(siteReadme) && /Calc/.test(siteReadme), "site/README.md 说明数据 / 纯函数 / 页面的分层");
  }
  {
    const names = ["01-home-desktop.png", "02-home-dark-desktop.png", "03-products-table-desktop.png", "04-sizer-1670-desktop.png", "05-calculator-default-desktop.png", "06-calculator-c100-boost-desktop.png", "07-calculator-c500-dark-desktop.png", "08-cases-filter-desktop.png", "09-contact-success-desktop.png", "10-mobile-home.png", "11-mobile-contact-success.png"];
    const files = exists("screenshots") ? readdirSync(rel("screenshots")) : [];
    for (const n of names) {
      const ok = files.includes(n) && statSync(rel("screenshots/" + n)).size > 5000;
      check(ok, "screenshots/" + n + " 存在且非空（> 5 KB）", exists("screenshots/" + n) ? statSync(rel("screenshots/" + n)).size + " B" : "缺失");
      check(e2e.includes(n), "e2e 脚本会生成 screenshots/" + n);
    }
    const extra = files.filter((f) => /\.png$/.test(f) && !names.includes(f));
    check(extra.length === 0, "screenshots/ 下没有清单之外的 PNG（实际 " + files.length + " 个文件）", extra.join(","));
  }
  {
    const docs = { "brief.md": brief, "rubric.md": rubric, "README.md": readme, "SOURCES.md": sources, "VERIFICATION.md": verif, "DIFFERENTIATION.md": diff, "site/README.md": siteReadme, "assets/design-notes.md": exists("assets/design-notes.md") ? read("assets/design-notes.md") : "" };
    for (const [name, text] of Object.entries(docs)) {
      const bad = /TODO|FIXME|待补|占位符|lorem ipsum/i.exec(text);
      check(!!text && !bad, name + " 非空且无 TODO / FIXME / 占位文案", bad ? bad[0] : (text ? "" : "空文件"));
    }
    check(/e2e/i.test(e2e) && /playwright/i.test(e2e) && /screenshots/.test(e2e) && /==== 结果：/.test(e2e), "tests/e2e_playwright.py 存在且包含截图输出与结果行");
  }
  {
    const readme2 = readme.match(/自检[^\n]{0,20}?(\d+)\s*\/\s*(\d+)/);
    const readme3 = readme.match(/e2e[^\n]{0,30}?(\d+)\s*\/\s*(\d+)/i);
    const verif2 = verif.match(/自检[^\n]{0,24}?(\d+)\s*\/\s*(\d+)/);
    check(!!readme2, "README.md 写明自检通过数（N / N）", readme2 ? readme2[0] : "未找到");
    check(!!readme3, "README.md 写明 e2e 通过数（N / N）", readme3 ? readme3[0] : "未找到");
    if (readme2 && readme3) check(Number(readme2[1]) === Number(readme2[2]) && Number(readme3[1]) === Number(readme3[2]), "README 中自检与 e2e 均为全通过（N / N）");
    // 说明：以下两项必须始终是本文件的最后两项检查（与最终总数比对）。
    // 参数在 check() 自增 total 之前求值：README 比对时还差 2 项（它自己与 VERIFICATION 比对），故用 total + 2；VERIFICATION 比对时还差 1 项（它自己），故用 total + 1。
    check(!!readme2 && Number(readme2[1]) === total + 2 && Number(readme2[2]) === total + 2, "README.md 的自检通过数与最终总数一致（README " + (readme2 ? readme2[1] + " / " + readme2[2] : "未找到") + "，最终总数 " + (total + 2) + "）");
    check(!!verif2 && Number(verif2[1]) === total + 1 && Number(verif2[2]) === total + 1, "VERIFICATION.md 记录的自检总数与本次一致（" + (verif2 ? verif2[1] + " / " + verif2[2] : "未找到") + "，最终总数 " + (total + 1) + "）");
  }
}

/* ============================================================
 * 7. 汇总
 * ============================================================ */
finishSection();
console.log("\n== 7. 汇总");
for (const [name, p, t] of sections) console.log("  " + (p === t ? "PASS" : "FAIL") + "  " + name + "：" + p + " / " + t);
if (failures.length) {
  console.log("\n未通过项（" + failures.length + "）：");
  failures.forEach((f, i) => console.log("  " + (i + 1) + ". " + f));
}
console.log("\n==== 自检结果：" + passed + " / " + total + " 项通过 ====");
process.exit(failures.length ? 1 : 0);
