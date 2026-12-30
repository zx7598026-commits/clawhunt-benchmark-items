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

// ---------- 1. 文件齐全 ----------
console.log("== 1. 交付文件齐全");
const required = [
  "brief.md", "rubric.md", "README.md", "verify.mjs",
  "assets/products.json", "assets/events.json", "assets/rules.json",
  "assets/design-tokens.json", "assets/design-spec.md",
  "assets/brand-logo.svg", "assets/wireframe.svg",
  "game/index.html", "game/styles.css", "game/app.js"
];
for (const f of required) check(exists(f), "缺少文件 " + f);
const gameFiles = fs.readdirSync(path.join(root, "game")).sort();
check(gameFiles.join(",") === "app.js,index.html,styles.css", "game/ 应只有 index.html / styles.css / app.js，实际 " + gameFiles.join(","));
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
const productsDoc = JSON.parse(read("assets/products.json"));
const eventsDoc = JSON.parse(read("assets/events.json"));
const rules = JSON.parse(read("assets/rules.json"));
const products = productsDoc.products;
const events = eventsDoc.events;
check(products.length >= 10, "商品数应 ≥ 10，实际 " + products.length);
check(products.length === 12, "商品数应为 12");
check(events.length >= 8, "事件数应 ≥ 8，实际 " + events.length);
check(events.length === 12, "事件数应为 12");
for (const p of products) {
  check(Number.isInteger(p.unitCost) && p.unitCost > 0, p.id + " 应有正整数成本");
  check(p.priceMin < p.priceMax, p.id + " 应满足 priceMin < priceMax");
  check(p.prepMin > 0 && p.weight > 0 && Number.isInteger(p.unlockRep), p.id + " 应有耗时/权重/解锁口碑");
}
for (const e of events) {
  check(typeof e.footfallPct === "number" && typeof e.extraCost === "number" && typeof e.repBonus === "number", e.id + " 事件字段完整");
}
check(rules.dayCount === 30 && rules.baseCustomers === 40 && rules.rentPerDay === 30 && rules.capacityMinutes === 180, "核心规则数值应为 30 天 / 40 客流 / 30 租金 / 180 产能");
check(rules.defaultSeed === 20260101, "默认种子应为 20260101");
check(Object.keys(rules.difficulties).length === 3, "应有 3 档难度");
check(rules.ratings.length === 4, "应有 4 档评级");

// ---------- 4. 数据同源、设计变量、对比度 ----------
console.log("== 4. 数据同源与设计变量");
const require = createRequire(import.meta.url);
const Sim = require(path.join(root, "game/app.js"));
check(JSON.stringify(Sim.PRODUCTS) === JSON.stringify(products), "app.js 的 PRODUCTS 应与 products.json 一致");
check(JSON.stringify(Sim.EVENTS) === JSON.stringify(events), "app.js 的 EVENTS 应与 events.json 一致");
check(JSON.stringify(Sim.RULES) === JSON.stringify(rules), "app.js 的 RULES 应与 rules.json 一致");

const tokens = JSON.parse(read("assets/design-tokens.json"));
const css = read("game/styles.css");
const lightBlock = (css.match(/:root\s*\{[\s\S]*?\}/) || [""])[0];
const darkBlock = (css.match(/:root\[data-theme="dark"\]\s*\{[\s\S]*?\}/) || [""])[0];
const CSS_NAMES = {
  bg: "--c-bg", surface: "--c-surface", surface2: "--c-surface2", ink: "--c-ink",
  muted: "--c-muted", line: "--c-line", accent: "--c-accent", accentInk: "--c-accent-ink",
  accent2: "--c-accent-2", accent2Ink: "--c-accent-2-ink", ok: "--c-ok", warn: "--c-warn"
};
function extract(block, name) {
  const m = block.match(new RegExp(name + "\\s*:\\s*([^;]+);"));
  return m ? m[1].trim().toLowerCase() : null;
}
for (const theme of ["light", "dark"]) {
  check(Object.keys(tokens[theme]).length === 12, theme + " tokens 应为 12 色");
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
  ["ok", "surface"], ["warn", "surface"], ["warn", "bg"]
];
for (const theme of ["light", "dark"]) {
  for (const [fg, bg] of pairs) {
    const ratio = contrast(tokens[theme][fg], tokens[theme][bg]);
    check(ratio >= 4.5, theme + " 对比度 " + fg + "/" + bg + " 应 ≥ 4.5，实际 " + ratio.toFixed(2));
  }
}

// ---------- 5. 数值逻辑复算 ----------
console.log("== 5. 经营模拟数值复算");
const SEED = rules.defaultSeed;
const ev1 = Sim.eventForDay(1, SEED);
check(ev1.id === "e03" && ev1.name === "早高峰" && ev1.footfallPct === 130, "第 1 天事件应为 e03 早高峰 130%");
const seq = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((d) => Sim.eventForDay(d, SEED).id).join(",");
check(seq === "e03,e08,e01,e06,e11,e04,e09,e02,e07,e12,e05,e10", "前 12 天事件序列不符：" + seq);
check(new Set(seq.split(",")).size === 12, "前 12 天事件应覆盖全部 12 个且不重复");
check(Sim.customersFor(ev1, 50) === 52, "第 1 天口碑 50 顾客数应为 52");
check(Sim.appealPct(products[0], 3) === 120 && Sim.appealPct(products[0], 4.5) === 90 && Sim.appealPct(products[0], 6) === 60, "p01 吸引力 120/90/60 不符");
check(Sim.unlockedProducts(50).length === 6 && Sim.unlockedProducts(70).length === 12 && Sim.unlockedProducts(0).length === 4, "口碑解锁数量应为 6 / 12 / 4");

const unlocked50 = Sim.unlockedProducts(50);
const prices = {}, onSale = {};
for (const p of unlocked50) { prices[p.id] = p.priceMin; onSale[p.id] = true; }
const bigStocks = {};
for (const p of unlocked50) bigStocks[p.id] = 30;
const probe = Sim.settleDay({ day: 1, seed: SEED, rep: 50, cash: 200, stocks: bigStocks, prices, onSale, purchaseCost: 0 });
check(probe.rows.map((r) => r.potential).join(",") === "13,10,10,8,8,10", "第 1 天潜在需求应为 13,10,10,8,8,10，实际 " + probe.rows.map((r) => r.potential).join(","));
const exactStocks = {};
for (const r of probe.rows) exactStocks[r.id] = r.potential;
const day1 = Sim.settleDay({ day: 1, seed: SEED, rep: 50, cash: 77, stocks: exactStocks, prices, onSale, purchaseCost: 123 });
check(day1.customers === 52 && day1.totalSold === 59, "第 1 天顾客 52 / 销量 59 不符");
check(day1.revenue === 259 && day1.profit === 106, "第 1 天营收 259 / 利润 106 不符");
check(day1.repDelta === 1 && day1.newRep === 51, "第 1 天口碑 +1 → 51 不符");
check(day1.newCash === 306, "第 1 天结算后资金应为 306，实际 " + day1.newCash);
check(day1.rows.map((r) => r.revenue).join(",") === "39,40,40,16,64,60", "第 1 天分项营收不符");

// 缺货场景
const stocks5 = {};
for (const p of unlocked50) stocks5[p.id] = 5;
const short = Sim.settleDay({ day: 1, seed: SEED, rep: 50, cash: 135, stocks: stocks5, prices, onSale, purchaseCost: 65 });
check(short.totalSold === 30 && short.revenue === 135 && short.profit === 40, "缺货场景销量 30 / 营收 135 / 利润 40 不符");
check(short.repDelta === -2 && short.newRep === 48, "缺货口碑应为 -2 → 48");
check(short.rows.every((r) => r.stockout === true), "缺货场景所有商品应标记缺货");

// 无上架场景
const idle = Sim.settleDay({ day: 1, seed: SEED, rep: 50, cash: 100, stocks: {}, prices: {}, onSale: {}, purchaseCost: 0 });
check(idle.repDelta === -1 && idle.revenue === 0 && idle.profit === -30, "无上架场景应为口碑 -1 / 营收 0 / 利润 -30");

// 产能上限 + 事件奖励（第 4 天 网红探店 140%，口碑 100，12 款各备货 30，最低价）
const allPrices = {}, allOn = {}, allStocks = {};
for (const p of products) { allPrices[p.id] = p.priceMin; allOn[p.id] = true; allStocks[p.id] = 30; }
const day4 = Sim.settleDay({ day: 4, seed: SEED, rep: 100, cash: 500, stocks: allStocks, prices: allPrices, onSale: allOn, purchaseCost: 0 });
check(day4.event.id === "e06" && day4.customers === 84, "第 4 天网红探店顾客数应为 84");
const p11 = day4.rows.find((r) => r.id === "p11");
const p12 = day4.rows.find((r) => r.id === "p12");
check(p11.sold === 4 && p12.sold === 1, "产能限制下 p11 应售 4、p12 应售 1，实际 " + p11.sold + " / " + p12.sold);
check(day4.totalSold === 86, "产能场景总销量应为 86，实际 " + day4.totalSold);
check(day4.repDelta === 4 && day4.newRep === 100, "网红探店口碑变化应为 +4 且钳制在 100");

// 确定性 & 不修改入参
const snapStocks = JSON.stringify(exactStocks);
const snapPrices = JSON.stringify(prices);
const again = Sim.settleDay({ day: 1, seed: SEED, rep: 50, cash: 77, stocks: exactStocks, prices, onSale, purchaseCost: 123 });
check(JSON.stringify(again) === JSON.stringify(day1), "相同输入两次调用结果应完全一致");
check(JSON.stringify(exactStocks) === snapStocks && JSON.stringify(prices) === snapPrices, "settleDay 不应修改传入的 stocks / prices");

// 评级
const grades = [1499, 1500, 1799, 1800, 2399, 2400].map((c) => Sim.ratingFor(c, 1500).grade).join(",");
check(grades === "C,B,B,A,A,S", "评级边界不符：" + grades);
const bankrupt = Sim.ratingFor(-5, 1500);
check(bankrupt.bankrupt === true && bankrupt.win === false, "资金为负应判定破产");
check(Sim.ratingFor(1500, 1500).win === true && Sim.ratingFor(1200, 1500).win === false, "胜负判定应按目标线");

// ---------- 6. 静态约束 ----------
console.log("== 6. 纯静态约束");
const html = read("game/index.html");
const js = read("game/app.js");
const all = html + "\n" + css + "\n" + js;
check(!/https?:\/\//i.test(all), "game 文件不应出现 http(s):// 外链");
check(!/\bfetch\s*\(/.test(js), "app.js 不应调用 fetch");
check(!/XMLHttpRequest/.test(js), "app.js 不应使用 XMLHttpRequest");
check(!/localStorage|sessionStorage/.test(js), "app.js 不应使用 localStorage / sessionStorage");
check(!/\bstyle\s*=/.test(html), "index.html 不应有内联 style 属性");
check(!/\.style\./.test(js), "app.js 不应直接写元素内联 style");
check(!/<style/i.test(html), "index.html 不应有 <style> 块");
check(!/<img\b/i.test(html), "index.html 不应有 <img>");
check(!/\.(png|jpe?g|webp|gif)\b/i.test(all), "game 不应引用位图");
check(!/@import/.test(css), "styles.css 不应使用 @import");
const linkHrefs = [...html.matchAll(/<link[^>]+href="([^"]+)"/g)].map((m) => m[1]);
check(linkHrefs.length === 1 && linkHrefs[0] === "styles.css", "index.html 只应加载 styles.css，实际 " + linkHrefs.join(","));
const scriptSrcs = [...html.matchAll(/<script[^>]+src="([^"]+)"/g)].map((m) => m[1]);
check(scriptSrcs.length === 1 && scriptSrcs[0] === "app.js", "index.html 只应加载 app.js，实际 " + scriptSrcs.join(","));
check(/<html[^>]+lang="zh-CN"/.test(html), "html 应设置 lang=zh-CN");
check((html.match(/<h1\b/g) || []).length === 1, "页面应恰有 1 个 h1，实际 " + (html.match(/<h1\b/g) || []).length);
check(/class="skip"[^>]*href="#main"/.test(html), "应有 skip 链接指向 #main");
check(/aria-live="polite"/.test(html), "应有 aria-live 提示区");
check(/<progress[^>]+id="rep-progress"/.test(html), "应有口碑进度条");
check(/<svg[^>]+role="img"[^>]+aria-label=/.test(html), "插画 SVG 应有 role=img 与 aria-label");
check(/root\[data-theme="dark"\]/.test(css), "styles.css 应包含深色主题变量块");
const cssNoBlocks = css.replace(/:root\s*\{[\s\S]*?\}/, "").replace(/:root\[data-theme="dark"\]\s*\{[\s\S]*?\}/, "");
check(!/#[0-9a-fA-F]{6}\b/.test(cssNoBlocks), "变量声明块之外不应出现六位十六进制颜色");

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
