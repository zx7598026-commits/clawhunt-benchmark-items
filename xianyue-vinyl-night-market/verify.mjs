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
const abs = (p) => path.join(root, p);
const approx = (a, b, eps = 0.011) => Math.abs(a - b) <= eps;
function walk(dir, out = []) {
  for (const name of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, name.name);
    if (name.isDirectory()) walk(full, out);
    else out.push(full);
  }
  return out;
}

// ---------- 1. files ----------
console.log("== 1. 交付文件齐全");
const required = [
  "brief.md", "rubric.md", "README.md", "verify.mjs",
  "assets/reference.svg", "assets/design-spec.md", "assets/data.json", "assets/worked.json",
  "assets/design-tokens.json", "assets/brand-logo.svg",
  "site/index.html", "site/styles.css", "site/app.js"
];
for (const f of required) check(exists(f), "缺少文件 " + f);
const siteFiles = fs.readdirSync(abs("site")).sort();
check(siteFiles.join(",") === "app.js,index.html,styles.css", "site/ 应只含 index.html / styles.css / app.js，实际 " + siteFiles.join(","));
const assetFiles = fs.readdirSync(abs("assets")).sort();
const allowed = new Set([".json", ".md", ".svg"]);
const badAssets = assetFiles.filter((f) => !allowed.has(path.extname(f).toLowerCase()));
check(badAssets.length === 0, "assets/ 只允许 JSON / MD / SVG，发现 " + badAssets.join(","));
// 位图扫描收窄为交付内容目录 assets/ 与 site/（screenshots/ 与 tests/ 中的归档截图 / 测试产物不计入）
const images = [...walk(abs("assets")), ...walk(abs("site"))].filter((f) => /\.(png|jpe?g|webp|gif|bmp|ico|tiff?)$/i.test(f));
check(images.length === 0, "assets/ 与 site/ 不允许位图：" + images.map((f) => path.basename(f)).join(","));

const html = read("site/index.html");
const css = read("site/styles.css");
const app = read("site/app.js");
const brief = read("brief.md");
const rubric = read("rubric.md");
const readme = read("README.md");
const refSvg = read("assets/reference.svg");

// ---------- 2. rubric ----------
console.log("== 2. rubric 恰好 14 条（V4 / F6 / Q4）");
const vHead = rubric.match(/^### V\d+/gm) || [];
const fHead = rubric.match(/^### F\d+/gm) || [];
const qHead = rubric.match(/^### Q\d+/gm) || [];
check(vHead.length === 4, "视觉条数应为 4，实际 " + vHead.length);
check(fHead.length === 6, "功能条数应为 6，实际 " + fHead.length);
check(qHead.length === 4, "定量条数应为 4，实际 " + qHead.length);
check(vHead.length + fHead.length + qHead.length === 14, "rubric 应恰好 14 条");
const iV = rubric.indexOf("## 一、视觉");
const iF = rubric.indexOf("## 二、功能");
const iQ = rubric.indexOf("## 三、定量");
check(iV >= 0 && iF > iV && iQ > iF, "rubric 应含 视觉 / 功能 / 定量 三节且顺序正确");
check((rubric.match(/\*\*判定（是\/否）\*\*/g) || []).length === 14, "每条应有 判定（是/否）");
check((rubric.match(/\*\*验证方法\*\*/g) || []).length === 14, "每条应有 验证方法");
for (const k of ["V1", "V2", "V3", "V4", "F1", "F2", "F3", "F4", "F5", "F6", "Q1", "Q2", "Q3", "Q4"]) {
  check(rubric.includes("### " + k + " "), "rubric 缺少 " + k);
}

// ---------- 3. docs ----------
console.log("== 3. 文档标记与需求轮次");
const forbidden = ["TO" + "DO", "FIX" + "ME", "待" + "补", "占" + "位符", "PEN" + "DING", "未" + "完成"];
for (const doc of ["brief.md", "rubric.md", "README.md", "assets/design-spec.md"]) {
  const text = read(doc);
  for (const w of forbidden) check(!text.includes(w), doc + " 出现禁用词 " + w);
}
check(brief.includes("第一轮") && brief.includes("第二轮"), "brief 应有两轮需求");
for (let i = 1; i <= 12; i++) check(new RegExp("\\bR" + i + "\\b").test(brief), "brief 缺少 R" + i);
check(brief.includes("弦月唱片行") && brief.includes("黑胶夜市 2027") && brief.includes("折线事务所"), "brief 应含客户品牌、活动名与承接工作室");

// ---------- 4. data ----------
console.log("== 4. 数据（8 阵容 / 12 摊位 / 3 票档 / 6 FAQ）");
const data = JSON.parse(read("assets/data.json"));
const tokens = JSON.parse(read("assets/design-tokens.json"));
const worked = JSON.parse(read("assets/worked.json"));
check(data.meta.event === "黑胶夜市 2027", "活动名应为 黑胶夜市 2027");
check(data.meta.dates === "2027.05.15 — 05.16", "日期应为 2027.05.15 — 05.16");
check(data.meta.venue === "滨江旧纱厂 3 号仓", "场地应为 滨江旧纱厂 3 号仓");
check(data.meta.hours === "每日 13:00 – 22:00", "开放时间应为 每日 13:00 – 22:00");
check(data.stages.length === 2 && data.stages.map((s) => s.id).join(",") === "main,terrace", "舞台应为 main / terrace 两个");
check(data.stages[0].name === "主舞台" && data.stages[1].name === "露台舞台", "舞台中文名应为主舞台 / 露台舞台");
check(data.days.length === 2 && data.days[0].date === "2027-05-15" && data.days[1].date === "2027-05-16", "两天应为 2027-05-15 与 2027-05-16");
check(data.lineup.length === 8, "阵容应为 8 组，实际 " + data.lineup.length);
const lineupNames = data.lineup.map((a) => a.name).join(",");
check(lineupNames === "雾岛电台,蓝盐三重奏,月台十四,慢车司机,北纬三十度,猫眼石小组,珊瑚噪点,夜航船", "阵容名单应为约定的 8 组虚构名，实际 " + lineupNames);
check(new Set(data.lineup.map((a) => a.id)).size === 8, "阵容 id 应唯一");
for (const a of data.lineup) {
  check(["main", "terrace"].includes(a.stage), a.id + " stage 非法");
  check(["sat", "sun"].includes(a.day), a.id + " day 非法");
  check(/^\d{2}:\d{2}$/.test(a.start) && /^\d{2}:\d{2}$/.test(a.end), a.id + " 时间格式应为 HH:MM");
  check(a.start >= "13:00" && a.end <= "22:00" && a.start < a.end, a.id + " 时间应在 13:00–22:00 内且起止合法");
  check(typeof a.genre === "string" && a.genre.length > 0 && typeof a.origin === "string" && a.origin.length > 0, a.id + " 缺少 genre / origin");
  check(typeof a.blurb === "string" && a.blurb.length >= 8, a.id + " 缺少 blurb");
  check(["coral", "yellow", "violet", "mint"].includes(a.colorKey), a.id + " colorKey 非法");
}
const countBy = (fn) => data.lineup.filter(fn).length;
check(countBy((a) => a.day === "sat") === 4 && countBy((a) => a.day === "sun") === 4, "日期分布应为 周六 4 / 周日 4");
check(countBy((a) => a.stage === "main") === 5 && countBy((a) => a.stage === "terrace") === 3, "舞台分布应为 主舞台 5 / 露台 3");
check(countBy((a) => a.stage === "main" && a.day === "sat") === 3 && countBy((a) => a.stage === "terrace" && a.day === "sat") === 1, "周六应为主舞台 3 / 露台 1");
check(countBy((a) => a.stage === "main" && a.day === "sun") === 2 && countBy((a) => a.stage === "terrace" && a.day === "sun") === 2, "周日应为主舞台 2 / 露台 2");
// 时间不冲突（同一舞台同一天）
for (const st of ["main", "terrace"]) {
  for (const d of ["sat", "sun"]) {
    const sets = data.lineup.filter((a) => a.stage === st && a.day === d).sort((x, y) => x.start.localeCompare(y.start));
    for (let i = 1; i < sets.length; i++) {
      check(sets[i].start >= sets[i - 1].end, st + "/" + d + " 的演出时间不应重叠：" + sets[i - 1].name + " 与 " + sets[i].name);
    }
  }
}
check(data.vendors.length === 12, "摊位应为 12 个，实际 " + data.vendors.length);
check(new Set(data.vendors.map((v) => v.id)).size === 12 && new Set(data.vendors.map((v) => v.stall)).size === 12, "摊位 id 与摊位号应唯一");
const stalls = data.vendors.map((v) => v.stall).join(",");
check(stalls === "A01,A02,A03,B01,B02,B03,C01,C02,C03,D01,D02,D03", "摊位号应为 A01–D03，实际 " + stalls);
const catOf = { A: "黑胶", B: "咖啡", C: "印刷", D: "手作" };
for (const v of data.vendors) {
  check(catOf[v.stall[0]] === v.category, v.stall + " 的品类应为 " + catOf[v.stall[0]] + "，实际 " + v.category);
  check(typeof v.name === "string" && v.name.length >= 2 && typeof v.specialty === "string" && v.specialty.length >= 4, v.stall + " 缺少 name / specialty");
}
for (const c of ["黑胶", "咖啡", "印刷", "手作"]) check(data.vendors.filter((v) => v.category === c).length === 3, "品类 " + c + " 应有 3 个摊位");
check(data.tickets.length === 3, "票档应为 3 个");
check(data.tickets.map((t) => t.price).join(",") === "128,228,388", "票价应为 128 / 228 / 388");
check(data.tickets.map((t) => t.name).join(",") === "早鸟单日票,双日通票,黑胶收藏套票", "票档名称应与需求一致");
for (const t of data.tickets) {
  check(t.perTier === 4, t.name + " 限购应为 4 张");
  check(Array.isArray(t.perks) && t.perks.length >= 2, t.name + " 应有权益列表");
}
check(data.orderRules.minPerTier === 0 && data.orderRules.maxPerTier === 4, "orderRules 上下限应为 0–4");
check(data.orderRules.discountThreshold === 500 && data.orderRules.discountAmount === 40, "满减规则应为满 500 减 40");
check(data.faq.length === 6, "FAQ 应为 6 条，实际 " + data.faq.length);
for (const f of data.faq) {
  check(typeof f.q === "string" && f.q.length >= 4 && typeof f.a === "string" && f.a.length >= 20, "FAQ 条目应含问题与较长回答");
}
// 时间表与阵容一致
for (const d of ["sat", "sun"]) {
  check(Array.isArray(data.schedule[d]), "schedule." + d + " 应为数组");
  for (const row of data.schedule[d]) {
    const act = data.lineup.find((a) => a.id === row.act);
    check(!!act, d + " 时间表引用了不存在的演出 " + row.act);
    if (act) {
      check(act.day === d && act.stage === row.stage, d + " 时间表行 " + row.act + " 的日期 / 舞台应与阵容一致");
      check(act.start === row.start && act.end === row.end, d + " 时间表行 " + row.act + " 的时间应与阵容一致");
    }
  }
  check(data.schedule[d].length === 4, d + " 日时间表应有 4 行");
}

// ---------- 5. engine & worked ----------
console.log("== 5. 引擎复算与 worked 样例");
const api = require(abs("site/app.js"));
check(JSON.stringify(api.DATA) === JSON.stringify(data), "app.js 的 DATA 应与 data.json 深比较相等");
check(api.colX(0) === 96 && api.colX(3) === 414 && api.colX(11) === 1262, "colX 应为 96 / 414 / 1262");
check(api.spanW(3) === 294 && api.spanW(4) === 400 && api.spanW(6) === 612 && api.spanW(12) === 1248, "spanW 应为 294 / 400 / 612 / 1248");
check(api.colX(11) + 82 === 1344 && 96 + api.spanW(12) === 1344, "网格右边界应为 1344");
for (const g of worked.grid) {
  const fn = g.expr.startsWith("colX") ? api.colX : api.spanW;
  const arg = Number(g.expr.match(/\((\d+)\)/)[1]);
  check(fn(arg) === g.value, "worked 网格 " + g.expr + " 应为 " + g.value + "，实际 " + fn(arg));
}
for (const f of worked.lineupFilters) {
  const got = api.filterLineup(data.lineup, { stage: f.stage, day: f.day });
  check(got.length === f.count, "filterLineup(" + f.stage + "," + f.day + ") 数量应为 " + f.count + "，实际 " + got.length);
  check(got.map((a) => a.id).join(",") === f.ids.join(","), "filterLineup(" + f.stage + "," + f.day + ") id 列表应为 " + f.ids.join(","));
  check(f.count === f.ids.length, "worked.lineupFilters 计数应与 id 数一致");
}
check(worked.lineupFilters.map((f) => f.count).join(",") === "8,5,3,4,4,3", "worked 六组阵容计数应为 8,5,3,4,4,3");
for (const v of worked.vendorFilters) {
  const got = api.filterVendors(data.vendors, v.category);
  check(got.length === v.count, "filterVendors(" + v.category + ") 数量应为 " + v.count);
  check(got.map((x) => x.stall).join(",") === v.stalls.join(","), "filterVendors(" + v.category + ") 摊位号应为 " + v.stalls.join(","));
}
check(worked.vendorFilters.map((v) => v.count).join(",") === "12,3,3,3,3", "worked 五组摊位计数应为 12,3,3,3,3");
const orderCases = [[1, 0, 0], [1, 2, 0], [0, 1, 1], [1, 1, 1]];
const orderExpected = [[1, 128, 0, 128], [3, 584, 40, 544], [2, 616, 40, 576], [3, 744, 40, 704]];
orderCases.forEach((q, i) => {
  const o = api.computeOrder(data.tickets, q, data.orderRules);
  const e = orderExpected[i];
  check(o.count === e[0] && o.subtotal === e[1] && o.discount === e[2] && o.total === e[3], "票务组合 " + q.join("/") + " 应为 '" + e.join("/") + "'，实际 " + [o.count, o.subtotal, o.discount, o.total].join("/"));
  const w = worked.orders[i];
  check(JSON.stringify(w.quantities) === JSON.stringify(q), "worked.orders[" + i + "] 数量应为 " + q.join("/"));
  check(w.expected.count === o.count && w.expected.subtotal === o.subtotal && w.expected.discount === o.discount && w.expected.total === o.total, "worked.orders[" + i + "] 应与复算一致");
  check(o.lines.length === 3 && o.lines.every((l, k) => l.subtotal === data.tickets[k].price * l.qty), "每档小计应等于单价 × 数量");
});
check(api.computeOrder(data.tickets, [2, 1, 0], data.orderRules).subtotal === 484 && api.computeOrder(data.tickets, [2, 1, 0], data.orderRules).discount === 0, "小计 484 不应触发满减");
check(api.computeOrder(data.tickets, [1, 0, 1], data.orderRules).subtotal === 516 && api.computeOrder(data.tickets, [1, 0, 1], data.orderRules).discount === 40, "小计 516 应满减 40");
check(api.clampQty(-3, data.orderRules) === 0 && api.clampQty(9, data.orderRules) === 4 && api.clampQty(2, data.orderRules) === 2, "clampQty 应把数量限制在 0–4");
check(api.formatMoney(128) === "¥128" && api.formatMoney(1200) === "¥1,200" && api.formatMoney(0) === "¥0" && api.formatMoney(744) === "¥744", "formatMoney 格式应为 ¥128 / ¥1,200 / ¥0");
check(api.formatMoney(1200000) === "¥1,200,000", "formatMoney 百万应为 ¥1,200,000");
const satS = api.buildSchedule(data, "sat");
const sunS = api.buildSchedule(data, "sun");
check(satS.count === 4 && satS.main === 3 && satS.terrace === 1, "周六时间表应为 4 行（主 3 / 露 1），实际 " + satS.count + "/" + satS.main + "/" + satS.terrace);
check(sunS.count === 4 && sunS.main === 2 && sunS.terrace === 2, "周日时间表应为 4 行（主 2 / 露 2），实际 " + sunS.count + "/" + sunS.main + "/" + sunS.terrace);
check(satS.rows[0].start === "13:30" && satS.rows[satS.rows.length - 1].start === "20:30", "周六首末行开始时间应为 13:30 / 20:30");
check(satS.rows.every((r, i) => i === 0 || r.start >= satS.rows[i - 1].start), "周六时间表应按开始时间升序");
check(satS.rows[0].actName === "雾岛电台" && satS.rows[0].stageName === "主舞台", "周六首行应为 主舞台 雾岛电台");
for (const w of worked.schedules) {
  const s = api.buildSchedule(data, w.day);
  check(s.count === w.count && s.main === w.main && s.terrace === w.terrace, "worked 时间表 " + w.day + " 应一致");
  check(s.rows.map((r) => r.start + r.stage + r.act).join("|") === w.rows.map((r) => r.start + r.stage + r.act).join("|"), "worked 时间表 " + w.day + " 行内容应一致");
}
// hero geometry
const G = api.HERO_GEOM;
const outer = api.vinylOuter(G);
check(outer.cx === 248 && outer.cy === 320 && outer.r === 232 && outer.left === 16 && outer.top === 88 && outer.right === 480 && outer.bottom === 552, "黑胶外圆应为 (248,320) r232，外接框 16/88/480/552");
check(JSON.stringify(outer) === JSON.stringify(worked.heroGeometry[0].expected), "黑胶外圆应与 worked.heroGeometry 一致");
const orbit = api.orbitPoint(G, 24);
check(approx(orbit.x, 518.41, 0.01) && approx(orbit.y, 199.61, 0.01), "轨道点 (24°) 应为 (518.41, 199.61)，实际 " + orbit.x + "," + orbit.y);
check(JSON.stringify(orbit) === JSON.stringify(worked.heroGeometry[1].expected), "轨道点应与 worked 一致");
check(G.moon.cx === 486 && G.moon.cy === 142 && G.moon.r === 58 && G.moon.maskCx === 504 && G.moon.maskCy === 132 && G.moon.maskR === 46, "月相与掩膜圆应为 (486,142) r58 / (504,132) r46");
check(G.vinyl.grooveRings.join(",") === "200,172,144,116" && G.vinyl.rLabel === 74 && G.vinyl.holeR === 7 && G.orbit.r === 296, "音轨半径 200/172/144/116、标贴 74、中心孔 7、轨道 296");
check(JSON.stringify(api.filterLineup(data.lineup, { stage: "main", day: "sat" })) === JSON.stringify(api.filterLineup(data.lineup, { stage: "main", day: "sat" })), "筛选两次计算结果应完全相等");
check(JSON.stringify(api.computeOrder(data.tickets, [1, 2, 0], data.orderRules)) === JSON.stringify(api.computeOrder(data.tickets, [1, 2, 0], data.orderRules)), "票务两次计算结果应完全相等");

// ---------- 6. tokens & CSS ----------
console.log("== 6. 设计变量 / CSS 一致性与对比度");
const cssColorMap = {
  ink: "--c-ink", ink2: "--c-ink2", ink3: "--c-ink3", paper: "--c-paper", paper2: "--c-paper2", paper3: "--c-paper3",
  mutedDark: "--c-muted-dark", mutedLight: "--c-muted-light", coral: "--c-coral", coralInk: "--c-coral-ink",
  coralText: "--c-coral-text", yellow: "--c-yellow", yellowInk: "--c-yellow-ink", violet: "--c-violet",
  violetInk: "--c-violet-ink", violetText: "--c-violet-text", mint: "--c-mint", mintInk: "--c-mint-ink"
};
check(Object.keys(tokens.colors).length >= 12, "tokens 语义色应 ≥ 12");
for (const key of Object.keys(cssColorMap)) {
  check(new RegExp(cssColorMap[key] + ":\\s*" + tokens.colors[key] + ";", "i").test(css), "CSS " + cssColorMap[key] + " 应为 " + tokens.colors[key]);
}
check(tokens.accents.coral === "#FF5A3C" && tokens.accents.yellow === "#E8FF59" && tokens.accents.violet === "#6C4CE0" && tokens.accents.mint === "#58D6B0", "四个强调色应为指定值");
function srgb(c) { const v = c / 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }
function lum(hex) {
  const n = parseInt(hex.slice(1), 16);
  return 0.2126 * srgb((n >> 16) & 255) + 0.7152 * srgb((n >> 8) & 255) + 0.0722 * srgb(n & 255);
}
function contrast(a, b) { const la = lum(a), lb = lum(b); const hi = Math.max(la, lb), lo = Math.min(la, lb); return Math.round(((hi + 0.05) / (lo + 0.05)) * 100) / 100; }
check(tokens.contrast.length >= 18, "对比度记录应 ≥ 18 组，实际 " + tokens.contrast.length);
for (const rec of tokens.contrast) {
  const fg = tokens.colors[rec.fg];
  const bg = tokens.colors[rec.bg];
  check(!!fg && !!bg, "对比度记录引用了不存在的令牌：" + rec.fg + "/" + rec.bg);
  if (fg && bg) {
    const ratio = contrast(fg, bg);
    check(ratio >= rec.need, rec.fg + "/" + rec.bg + " 对比度 " + ratio.toFixed(2) + " 未达到 " + rec.need);
    check(approx(ratio, rec.ratio, 0.05), "对比度记录 " + rec.fg + "/" + rec.bg + " 应为 " + ratio + "，记录为 " + rec.ratio);
    check(rec.pass === true, "对比度记录 " + rec.fg + "/" + rec.bg + " 的 pass 应为 true");
  }
}
check(tokens.type.display.size === 176 && tokens.type.h2.size === 56 && tokens.type.h3.size === 24 && tokens.type.body.size === 16, "字阶应为 176 / 56 / 24 / 16");
check(tokens.type.eyebrow.size === 12 && tokens.type.mono.size === 14 && tokens.type.small.size === 13 && tokens.type.lead.size === 20, "字阶应为 12 / 14 / 13 / 20");
check(tokens.grid.margin === 96 && tokens.grid.content === 1248 && tokens.grid.col === 82 && tokens.grid.gutter === 24 && tokens.grid.pitch === 106, "栅格常量应为 96 / 1248 / 82 / 24 / 106");
check(css.includes("--content: 1248px") && css.includes("--gutter: 24px") && css.includes("--tap: 44px"), "CSS 应有 --content 1248px / --gutter 24px / --tap 44px");
check(css.includes("--radius-card: 20px") && css.includes("--radius-ticket: 24px") && css.includes("--radius-chip: 12px"), "CSS 圆角应为 20 / 24 / 12");
check(css.includes("176px") && css.includes("88px") && css.includes("56px"), "CSS 应含 display 176px、手机 88px 与 h2 56px");
check(css.includes("max-width: 1024px") && css.includes("max-width: 900px") && css.includes("max-width: 640px"), "CSS 应含 1024 / 900 / 640 三个断点");
check(css.includes("scroll-margin-top: 104px"), "锚点区块应设 scroll-margin-top: 104px");
check(css.includes(":focus-visible"), "CSS 应有 focus-visible 样式");
check(!/outline:\s*none/.test(css), "CSS 不应出现 outline: none");
check(/\[disabled\][^{]*\{[^}]*opacity/.test(css), "应有 disabled 态样式");
check(css.includes(":active"), "应有 active 态样式");
check(css.includes("prefers-reduced-motion: reduce"), "CSS 应有 prefers-reduced-motion 媒体查询");
check(/prefers-reduced-motion: reduce[\s\S]*\.ticker-track\s*\{\s*animation:\s*none;/.test(css), "减少动态效果下应关闭 ticker 动画");
check(css.includes("overflow-x: hidden"), "页面应防止横向溢出");
check(/\.card-grid\s*\{[^}]*grid-template-columns:\s*repeat\(4/.test(css), "卡片网格桌面应为 4 列");
check(/\.ticket-grid\s*\{[^}]*grid-template-columns:\s*repeat\(3/.test(css), "票档网格桌面应为 3 列");
check(/\.site-header\s*\{[^}]*position:\s*sticky/.test(css), "页头应为 sticky");

// ---------- 7. HTML / 无障碍 ----------
console.log("== 7. 页面结构与无障碍");
check(html.includes('<html lang="zh-CN"'), "html 应有 lang=\"zh-CN\"");
check(html.split("<h1").length - 1 === 1, "页面应有且仅有一个 h1");
check(/<h1[^>]*id="hero-title"/.test(html) && html.includes("黑胶") && html.includes("夜市") && html.includes("2027"), "h1 应为 hero 标题（黑胶 / 夜市 / 2027）");
for (const tag of ["<header", "<nav", "<main", "<footer"]) check(html.includes(tag), "缺少地标 " + tag);
check(/class="skip"[^>]*href="#main"/.test(html), "缺少跳到主内容链接");
check(html.includes('id="main"'), "缺少主内容 id=\"main\"");
for (const id of ["lineup", "vendors", "schedule", "tickets", "faq"]) {
  check(html.includes('id="' + id + '"'), "缺少区块 #" + id);
  check(html.includes('href="#' + id + '"'), "缺少指向 #" + id + " 的锚点");
  check(new RegExp('aria-labelledby="' + id + '-title"').test(html) && html.includes('id="' + id + '-title"'), "区块 " + id + " 应有 aria-labelledby 指向标题");
}
check(html.includes('href="#top"'), "页脚应有回到顶部链接");
check(html.includes('id="top"'), "页头应有 id=\"top\"");
check(html.includes('role="status"') && html.includes('aria-live="polite"'), "计数与合计区应有 role=status / aria-live");
check(html.includes('role="tablist"') && html.includes('role="tab"') && html.includes('aria-selected="true"'), "时间表应有 tablist / tab / aria-selected");
check(html.includes('aria-controls="schedule-panel"'), "tab 应指向 schedule-panel");
check(html.includes('role="tabpanel"'), "时间表面板应有 role=tabpanel");
check(html.includes('role="img"') && /主视觉/.test(html), "主视觉 SVG 应有 role=img 与说明");
check(html.includes('aria-hidden="true"'), "装饰 SVG 应 aria-hidden");
check(html.includes('id="lineup-filters"') && html.includes('id="vendor-filters"'), "应有两组筛选容器");
check((html.match(/class="chip" data-group="stage"/g) || []).length === 3, "舞台 chips 应为 3 个");
check((html.match(/class="chip" data-group="day"/g) || []).length === 3, "日期 chips 应为 3 个");
check((html.match(/class="chip chip-dark"/g) || []).length === 5, "品类 chips 应为 5 个");
for (const id of ["lineup-grid", "lineup-count", "lineup-empty", "lineup-reset", "vendor-grid", "vendor-count", "vendor-empty", "schedule-tabs", "schedule-panel", "schedule-count", "ticket-grid", "order-count", "order-subtotal", "order-discount", "order-total", "btn-clear", "faq-list"]) {
  check(html.includes('id="' + id + '"'), "HTML 缺少元素 #" + id);
}
const refIds = new Set();
for (const m of app.matchAll(/\$\("([a-z0-9-]+)"\)/g)) refIds.add(m[1]);
for (const id of refIds) check(html.includes('id="' + id + '"'), "app.js 引用了 HTML 中不存在的 #" + id);
check(refIds.size >= 16, "app.js 应引用完整的界面元素集合，实际 " + refIds.size);
// hero SVG 几何
const svgPart = html.slice(html.indexOf("hero-art"), html.indexOf("</section>", html.indexOf("hero-art")));
check(svgPart.includes('r="232"') && svgPart.includes('cx="248" cy="320"'), "hero SVG 应含黑胶外圆 cx248 cy320 r232");
check(svgPart.includes('cx="518.41" cy="199.61"'), "hero SVG 应含轨道点 (518.41, 199.61)");
check(svgPart.includes('r="296"') && svgPart.includes('r="74"') && svgPart.includes('r="7"'), "hero SVG 应含轨道 296、标贴 74、中心孔 7");
check(svgPart.includes('cx="486" cy="142" r="58"') && svgPart.includes('cx="504" cy="132" r="46"'), "hero SVG 应含月相圆与掩膜圆");
for (const r of ["200", "172", "144", "116"]) check(svgPart.includes('r="' + r + '"'), "hero SVG 应含音轨半径 " + r);
check(svgPart.includes("#FF5A3C") && svgPart.includes("#E8FF59") && svgPart.includes("#6C4CE0") && svgPart.includes("#F3EBDD"), "hero SVG 应使用设计稿配色");
// 呈现区块文案
for (const t of ["黑胶", "夜市", "2027.05.15 — 05.16", "滨江旧纱厂 3 号仓", "把唱针放下去，让夜市转起来", "查看阵容", "购票", "8 组演出", "12 个摊位"]) check(html.includes(t), "页面缺少文案：" + t);
for (const t of ["两天，两个舞台，八组声音", "十二个摊位，四类怪东西", "周六与周日，各四场", "三种票，满 ¥500 立减 ¥40", "来之前，你可能想问"]) check(html.includes(t), "页面缺少区块标题：" + t);

// ---------- 8. app.js behaviour ----------
console.log("== 8. app.js 行为要点");
check(app.includes('typeof module !== "undefined" && module.exports'), "导出必须判断 module 是否存在");
check(app.includes('typeof document !== "undefined"'), "界面初始化必须放在 document 存在判断内");
for (const fn of ["function colX", "function spanW", "function filterLineup", "function filterVendors", "function buildSchedule", "function computeOrder", "function formatMoney", "function clampQty", "function orbitPoint", "function vinylOuter"]) {
  check(app.includes(fn), "缺少函数 " + fn);
}
check(app.includes('"aria-pressed"'), "chips 应维护 aria-pressed");
check(app.includes('"aria-selected"'), "tab 应维护 aria-selected");
check(app.includes("ArrowLeft") && app.includes("ArrowRight"), "tab 应支持左右方向键");
check(app.includes('aria-expanded="false"') && app.includes('aria-controls="') && app.includes('"aria-expanded", open'), "FAQ 应维护 aria-expanded / aria-controls");
check(app.includes('role="region"'), "FAQ 面板应标注 role=region");
check(app.includes("faqOpen"), "FAQ 应只允许一条展开");
check(app.includes("disabled"), "步进器应维护 disabled 边界");
check(app.includes("aria-live"), "步进器数值应有 aria-live");
check(app.includes("order-total") && app.includes("btn-clear"), "票务汇总与清空应被驱动");
check(app.includes("innerHTML"), "卡片与时间表应由 JS 现场生成");

// ---------- 9. reference.svg ----------
console.log("== 9. 参考设计稿一致");
check(/viewBox="0 0 1440 4820"/.test(refSvg), "reference.svg 画布应为 1440 × 4820");
check(refSvg.startsWith("<svg"), "reference.svg 应为 SVG 文档");
for (const sec of ["header", "hero", "ticker", "lineup", "vendors", "schedule", "tickets", "faq", "footer"]) {
  check(refSvg.includes('data-section="' + sec + '"'), "reference.svg 缺少区块 data-section=" + sec + '"');
}
const refLineup = [...refSvg.matchAll(/data-card="lineup" data-id="([a-z0-9]+)" data-stage="([a-z]+)" data-day="([a-z]+)"/g)].map((m) => ({ id: m[1], stage: m[2], day: m[3] }));
check(refLineup.length === 8, "reference.svg 阵容卡应为 8 张，实际 " + refLineup.length);
for (const a of data.lineup) {
  const r = refLineup.find((x) => x.id === a.id);
  check(!!r && r.stage === a.stage && r.day === a.day, "reference.svg 阵容卡 " + a.id + " 应与 data.json 一致");
}
const refVendors = [...refSvg.matchAll(/data-card="vendor" data-id="([a-z0-9]+)" data-category="([^"]+)" data-stall="([A-D]\d{2})"/g)].map((m) => ({ id: m[1], category: m[2], stall: m[3] }));
check(refVendors.length === 12, "reference.svg 摊位卡应为 12 张，实际 " + refVendors.length);
for (const v of data.vendors) {
  const r = refVendors.find((x) => x.id === v.id);
  check(!!r && r.stall === v.stall && r.category === v.category, "reference.svg 摊位卡 " + v.id + " 应与 data.json 一致");
}
const refTickets = [...refSvg.matchAll(/data-ticket="([a-z0-9]+)" data-price="(\d+)"/g)].map((m) => ({ id: m[1], price: Number(m[2]) }));
check(refTickets.length === 3, "reference.svg 票档卡应为 3 张");
check(refTickets.map((t) => t.price).join(",") === "128,228,388", "reference.svg 票价应为 128 / 228 / 388");
check(refSvg.includes('data-summary="order"') && refSvg.includes("小计 ¥584 · 满减 −¥40 · 合计 ¥544"), "reference.svg 汇总条应展示 584 → 544 的示例");
const refFaq = [...refSvg.matchAll(/data-faq="(\d)" data-expanded="(true|false)"/g)].map((m) => ({ n: Number(m[1]), expanded: m[2] === "true" }));
check(refFaq.length === 6, "reference.svg FAQ 应为 6 条");
check(refFaq.filter((f) => f.expanded).length === 1 && refFaq[0].expanded, "reference.svg FAQ 应只展开第 1 条");
const refSat = [...refSvg.matchAll(/data-schedule="sat" data-stage="([a-z]+)" data-act="([a-z0-9]+)"/g)].map((m) => ({ stage: m[1], act: m[2] }));
check(refSat.length === 4, "reference.svg 周六时间表应为 4 行");
check(refSat.filter((r) => r.stage === "main").length === 3 && refSat.filter((r) => r.stage === "terrace").length === 1, "reference.svg 周六应为主舞台 3 / 露台 1");
for (const key of ["#101014", "#F3EBDD", "#FF5A3C", "#E8FF59", "#6C4CE0", "#58D6B0", "#1B1B22", "#E9DFCC", "#D9CDB6", "#B93A20", "#5B3AC4"]) {
  check(refSvg.includes(key), "reference.svg 缺少关键颜色 " + key);
}
for (const t of ["黑胶", "夜市", "2027", "弦月唱片行", "雾岛电台", "夜航船", "A01", "D03", "早鸟单日票", "黑胶收藏套票", "¥128", "¥228", "¥388"]) check(refSvg.includes(t), "reference.svg 缺少内容：" + t);
for (const a of data.lineup) check(refSvg.includes(a.name), "reference.svg 缺少阵容名 " + a.name);
for (const v of data.vendors) check(refSvg.includes(v.name), "reference.svg 缺少摊位名 " + v.name);
check(refSvg.includes('data-geom="vinyl-outer" data-r="232"') && refSvg.includes('data-geom="orbit-dot" data-x="518.41" data-y="199.61"'), "reference.svg 主视觉应带几何锚点");
check(refSvg.includes("读图") || refSvg.includes("04 / TICKETS"), "reference.svg 应有区块标识");

// ---------- 10. forbidden ----------
console.log("== 10. 禁用项扫描");
const scanned = [
  ["site/index.html", html], ["site/styles.css", css], ["site/app.js", app],
  ["assets/reference.svg", refSvg], ["assets/brand-logo.svg", read("assets/brand-logo.svg")]
];
for (const [name, text] of scanned) {
  const stripped = text.replace(/xmlns="http:\/\/www\.w3\.org\/2000\/svg"/g, "").replace(/xmlns="http:\/\/www\.w3\.org\/1999\/xlink"/g, "");
  check(!/https?:\/\//i.test(stripped), name + " 不应出现 http(s):// 引用");
  check(!/\b(fetch|XMLHttpRequest)\b/.test(stripped), name + " 不应使用 fetch / XMLHttpRequest");
  check(!/localStorage|sessionStorage|indexedDB/.test(stripped), name + " 不应使用本地存储");
  check(!/\beval\s*\(|new Function|document\.write/.test(stripped), name + " 不应使用 eval / new Function / document.write");
  check(!/Math\.random|Date\.now|new Date\b/.test(stripped), name + " 不应使用 Math.random / Date.now / new Date");
  check(!/\sstyle\s*=/.test(stripped), name + " 不应出现内联 style 属性");
  check(!/<style[\s>]/i.test(stripped), name + " 不应出现 <style> 块");
}
check(!/url\(/.test(css), "styles.css 不应引用 url()");
check(!/<img\b|<canvas\b/i.test(html), "index.html 不应使用 <img> 或 <canvas>");
check(!/<link[^>]+href="http/.test(html), "link 只能引用本地文件");
check((html.match(/<script/g) || []).length === 1 && html.includes('<script src="app.js"></script>'), "script 只能引用本地 app.js");
check(html.includes('<link rel="stylesheet" href="styles.css">'), "应只引用本地 styles.css");
check(/<svg[\s\S]*viewBox="0 0 320 64"/.test(read("assets/brand-logo.svg")), "brand-logo.svg 应为 320×64 的内联 SVG 标志");

// ---------- 11. README ----------
console.log("== 11. README 与授权说明");
check(readme.includes("verify.mjs"), "README 应说明自检脚本");
check(/CHECK\s+\d+\/\d+\s+PASS/.test(readme), "README 应记录自检末行结果");
check(readme.includes("MIT") && readme.includes("CC-BY-4.0"), "README 应写明代码 MIT / 素材 CC-BY-4.0");
check(readme.includes("brief.md") && readme.includes("rubric.md") && readme.includes("assets/") && readme.includes("site/"), "README 应列出四部分文件");
check(readme.includes("index.html"), "README 应写明运行入口 site/index.html");

// ---------- summary ----------
console.log("");
const total = passed + failed;
if (failed > 0) {
  console.log("FAILED: " + failed + " / " + total);
  for (const f of fails) console.log(" - " + f);
  process.exit(1);
}
console.log("CHECK " + total + "/" + total + " PASS");
process.exit(0);
