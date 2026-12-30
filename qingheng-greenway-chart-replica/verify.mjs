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
const num = (v) => Number(v);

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
  "assets/design-tokens.json", "assets/brand-logo.svg", "assets/wireframe.svg",
  "site/index.html", "site/styles.css", "site/app.js"
];
for (const f of required) check(exists(f), "缺少文件 " + f);
const siteFiles = fs.readdirSync(abs("site")).sort();
check(siteFiles.join(",") === "app.js,index.html,styles.css", "site/ 应只含 index.html / styles.css / app.js，实际 " + siteFiles.join(","));
const assetFiles = fs.readdirSync(abs("assets")).sort();
const allowed = new Set([".json", ".md", ".svg", ".csv"]);
const badAssets = assetFiles.filter((f) => !allowed.has(path.extname(f).toLowerCase()));
check(badAssets.length === 0, "assets/ 只允许文本、JSON 与 SVG，发现 " + badAssets.join(","));
const images = [...walk(abs("assets")), ...walk(abs("site"))].filter((f) => /\.(png|jpe?g|webp|gif|bmp|ico|tiff?)$/i.test(f));
check(images.length === 0, "交付目录不允许位图：" + images.map((f) => path.basename(f)).join(","));

const html = read("site/index.html");
const css = read("site/styles.css");
const app = read("site/app.js");
const brief = read("brief.md");
const rubric = read("rubric.md");
const readme = read("README.md");
const refSvg = read("assets/reference.svg");

// ---------- 2. rubric ----------
console.log("== 2. rubric 恰好 14 条（视觉 4 / 功能 6 / 定量 4）");
check((rubric.match(/^### Q\d+/gm) || []).length === 14, "rubric 应为 14 条");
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

// ---------- 3. docs ----------
console.log("== 3. 文档标记与需求轮次");
const forbidden = ["TO" + "DO", "FIX" + "ME", "待" + "补", "占" + "位符", "PEN" + "DING", "未" + "完成"];
for (const doc of ["brief.md", "rubric.md", "README.md", "assets/design-spec.md"]) {
  const text = read(doc);
  for (const w of forbidden) check(!text.includes(w), doc + " 出现禁用词 " + w);
}
check(brief.includes("第一轮") && brief.includes("第二轮"), "brief 应有两轮需求");
for (let i = 1; i <= 12; i++) check(new RegExp("\\bR" + i + "\\b").test(brief), "brief 缺少 R" + i);
check(brief.includes("青桁数据社") && brief.includes("一城绿道，十二个月的夜骑曲线"), "brief 应含品牌与作品名");

// ---------- 4. data ----------
console.log("== 4. 数据底稿（48 条记录）");
const data = JSON.parse(read("assets/data.json"));
const tokens = JSON.parse(read("assets/design-tokens.json"));
const worked = JSON.parse(read("assets/worked.json"));
check(data.corridors.length === 4, "应定义 4 条绿道");
check(data.months.length === 12, "应定义 12 个月");
check(data.records.length === 48, "应有 48 条记录，实际 " + data.records.length);
const corrIds = data.corridors.map((c) => c.id);
const seen = new Set();
for (const r of data.records) {
  const key = r.month + "/" + r.corridor;
  check(!seen.has(key), "记录重复 " + key);
  seen.add(key);
  check(r.month >= 1 && r.month <= 12, "month 越界 " + r.month);
  check(corrIds.includes(r.corridor), "corridor 非法 " + r.corridor);
  check(typeof r.rides === "number" && r.rides > 0, "rides 应为正数");
  check(typeof r.nightShare === "number" && r.nightShare >= 0 && r.nightShare < 1, "nightShare 应在 [0,1)");
  check(typeof r.durationMin === "number" && r.durationMin > 0, "durationMin 应为正数");
}
check(seen.size === 48, "12 月 × 4 线路应恰好 48 个组合");
check(data.brand.name === "青桁数据社", "brand.name 应为 青桁数据社");
check(data.meta.unitRides === "千次", "单位应为 千次");

// ---------- 5. tokens ----------
console.log("== 5. 设计变量与对比度");
check(Object.keys(tokens.light).length >= 12, "tokens 语义色应 ≥ 12");
check(tokens.series.length === 4, "tokens 应有 4 个系列色");
check(tokens.heatBins.length === 5, "tokens 应有 5 档热力格配色");
function srgb(c) { const v = c / 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }
function lum(hex) {
  const n = parseInt(hex.slice(1), 16);
  return 0.2126 * srgb((n >> 16) & 255) + 0.7152 * srgb((n >> 8) & 255) + 0.0722 * srgb(n & 255);
}
function contrast(a, b) { const la = lum(a), lb = lum(b); const hi = Math.max(la, lb), lo = Math.min(la, lb); return Math.round(((hi + 0.05) / (lo + 0.05)) * 100) / 100; }
const pairs = [
  ["ink", "bg"], ["ink", "surface"], ["ink", "surface2"],
  ["muted", "bg"], ["muted", "surface"], ["muted", "surface2"],
  ["accentInk", "accent"], ["accent2Ink", "accent2"],
  ["accent", "surface"], ["accent", "surface2"], ["accent2", "surface"], ["accent2", "surface2"],
  ["cool", "surface"], ["cool", "surface2"], ["ok", "surface"], ["ok", "surface2"],
  ["warn", "surface"], ["warn", "surface2"]
];
const tLight = tokens.light;
let recCount = 0;
for (const [fg, bg] of pairs) {
  const ratio = contrast(tLight[fg], tLight[bg]);
  check(ratio >= 4.5, fg + "/" + bg + " 对比度 " + ratio.toFixed(2) + " 低于 4.5");
  const rec = tokens.contrast[fg + "/" + bg];
  check(typeof rec === "number" && approx(rec, ratio, 0.05), "对比度记录 " + fg + "/" + bg + " 应为 " + ratio + "，记录为 " + rec);
  recCount += 1;
}
check(recCount === 18, "语义对比度记录应为 18 组");
for (const s of tokens.series) {
  const ratio = contrast(s.color, tLight.surface);
  check(ratio >= 3.5, "系列色 " + s.id + " 对 surface 对比度 " + ratio.toFixed(2) + " 低于 3.5");
}
for (const b of tokens.heatBins) {
  const ratio = contrast(b.text, b.color);
  check(ratio >= 4.5, "热力格第 " + b.bin + " 档文字对比度 " + ratio.toFixed(2) + " 低于 4.5");
  check(b.bin === 0 || b.from === tokens.heatBins[b.bin - 1].to, "热力格分档区间应首尾相接");
}
const cssVarMap = {
  bg: "--c-bg", surface: "--c-surface", surface2: "--c-surface2", ink: "--c-ink", muted: "--c-muted",
  line: "--c-line", accent: "--c-accent", accentInk: "--c-accent-ink", accent2: "--c-accent-2",
  accent2Ink: "--c-accent-2-ink", ok: "--c-ok", warn: "--c-warn", cool: "--c-cool"
};
for (const key of Object.keys(cssVarMap)) {
  const v = cssVarMap[key];
  check(new RegExp(v + ":\\s*" + tokens.light[key] + ";", "i").test(css), "CSS " + v + " 应为 " + tokens.light[key]);
}
for (const s of tokens.series) {
  check(new RegExp("--s-" + s.id + ":\\s*" + s.color + ";", "i").test(css), "CSS 系列色 --s-" + s.id + " 应为 " + s.color);
}
for (const b of tokens.heatBins) {
  check(new RegExp("--heat-" + b.bin + ":\\s*" + b.color + ";", "i").test(css), "CSS 热力格色 --heat-" + b.bin + " 应为 " + b.color);
  check(refSvg.includes(b.color), "reference.svg 应使用热力格色 " + b.color);
}
for (const s of tokens.series) check(refSvg.includes(s.color), "reference.svg 应使用系列色 " + s.color);
check(new RegExp("--radius:\\s*" + tokens.radius + "px;").test(css), "CSS --radius 应为 " + tokens.radius + "px");
check(new RegExp("--radius-sm:\\s*" + tokens.radiusSm + "px;").test(css), "CSS --radius-sm 应为 " + tokens.radiusSm + "px");
check(new RegExp("--wrap:\\s*" + tokens.wrap + "px;").test(css), "CSS --wrap 应为 " + tokens.wrap + "px");
check(new RegExp("--tap:\\s*" + tokens.tap + "px;").test(css), "CSS --tap 应为 " + tokens.tap + "px");
for (const bp of tokens.breakpoints) check(css.includes("max-width: " + bp + "px"), "CSS 缺少断点 " + bp);
check(/\.btn\s*\{[^}]*min-height:\s*var\(--tap\)/.test(css), ".btn 应使用 min-height: var(--tap)");
check(/\.legend-btn\s*\{[^}]*min-height:\s*var\(--tap\)/.test(css), ".legend-btn 应使用 min-height: var(--tap)");
check(/\.field select\s*\{[^}]*min-height:\s*var\(--tap\)/.test(css), "下拉框应使用 min-height: var(--tap)");
check(css.includes("prefers-reduced-motion: reduce"), "CSS 应有 prefers-reduced-motion 媒体查询");

// ---------- 6. engine constants & worked ----------
console.log("== 6. 引擎常量与 worked 手算样例");
const api = require(abs("site/app.js"));
check(JSON.stringify(api.DATA) === JSON.stringify(data), "app.js 的 DATA 应与 assets/data.json 深比较相等");
check(JSON.stringify(api.GEOM) === JSON.stringify(worked.spec), "app.js 的 GEOM 应与 worked.json 的 spec 深比较相等");
check(api.GEOM.trend.x0 === 72 && api.GEOM.trend.x1 === 1096 && api.GEOM.trend.y0 === 36 && api.GEOM.trend.y1 === 284, "trend GEOM 应为 72/1096/36/284");
check(api.GEOM.ranking.x0 === 104 && api.GEOM.ranking.x1 === 520 && api.GEOM.ranking.barY0 === 64 && api.GEOM.ranking.rowPitch === 60 && api.GEOM.ranking.barH === 30, "ranking GEOM 应为 104/520/64/60/30");
check(api.GEOM.stacked.x0 === 56 && api.GEOM.stacked.x1 === 530 && api.GEOM.stacked.y0 === 48 && api.GEOM.stacked.y1 === 272 && api.GEOM.stacked.barW === 24, "stacked GEOM 应为 56/530/48/272/24");
check(api.GEOM.heat.x0 === 72 && api.GEOM.heat.x1 === 1096 && api.GEOM.heat.y0 === 56 && api.GEOM.heat.cellH === 44 && api.GEOM.heat.gap === 4 && api.GEOM.heat.binMin === 0.25 && api.GEOM.heat.binStep === 0.04, "heat GEOM 应为 72/1096/56/44/4/0.25/0.04");

// niceTicks
for (const ex of worked.tickExamples) {
  const got = api.niceTicks(ex.maxValue, ex.targetTicks);
  check(got.max === ex.expected.max, "niceTicks(" + ex.maxValue + "," + ex.targetTicks + ") max 应为 " + ex.expected.max + "，实际 " + got.max);
  check(got.step === ex.expected.step, "niceTicks(" + ex.maxValue + "," + ex.targetTicks + ") step 应为 " + ex.expected.step + "，实际 " + got.step);
  check(JSON.stringify(got.ticks) === JSON.stringify(ex.expected.ticks), "niceTicks(" + ex.maxValue + "," + ex.targetTicks + ") ticks 应为 " + JSON.stringify(ex.expected.ticks) + "，实际 " + JSON.stringify(got.ticks));
}
const ntCheck = api.niceTicks(100, 5);
check(ntCheck.max === 100 && ntCheck.step === 20 && ntCheck.ticks.length === 6, "niceTicks(100,5) 应为 max 100 / step 20 / 6 个刻度");
const ntSmall = api.niceTicks(0.37, 4);
check(ntSmall.max === 0.4 && ntSmall.step === 0.1, "niceTicks(0.37,4) 应为 max 0.4 / step 0.1");

// KPI & aggregates
const all = data.records;
const kpi = api.computeKpis(all);
check(kpi.total === 1990.0, "总骑行量应为 1990.0，实际 " + kpi.total);
check(kpi.peakMonth === 7 && kpi.peakValue === 220.7, "峰值应为 7 月 220.7，实际 " + kpi.peakMonth + " / " + kpi.peakValue);
check(kpi.nightShare === 0.341, "加权夜骑占比应为 0.341，实际 " + kpi.nightShare);
check(kpi.duration === 35.6, "加权平均时长应为 35.6，实际 " + kpi.duration);
check(kpi.recordCount === 48, "记录数应为 48");
check(JSON.stringify(kpi) === JSON.stringify(worked.kpiExpected), "computeKpis 应与 worked.kpiExpected 完全一致");
const monthTotals = api.totalByMonth(all).map((m) => m.value);
check(JSON.stringify(monthTotals) === JSON.stringify([110.4, 117.5, 146.0, 169.1, 192.2, 210.0, 220.7, 213.6, 188.7, 169.1, 138.8, 113.9]), "月度合计数组应为 worked 记录值，实际 " + JSON.stringify(monthTotals));
check(JSON.stringify(monthTotals) === JSON.stringify(worked.aggregates.monthlyTotals.map((m) => m.value)), "月度合计应与 worked.aggregates 一致");
const corrTotals = api.totalByCorridor(all);
check(corrTotals.river === 648.4 && corrTotals.wutong === 514.3 && corrTotals.harbor === 380.1 && corrTotals.station === 447.2, "线路合计应为 648.4 / 514.3 / 380.1 / 447.2");
check(approx(corrTotals.river + corrTotals.wutong + corrTotals.harbor + corrTotals.station, 1990.0, 0.001), "四条线路合计之和应等于总量 1990.0");
check(JSON.stringify(corrTotals) === JSON.stringify(worked.aggregates.corridorTotals), "线路合计应与 worked.aggregates 一致");

// geometry samples
const trend = api.trendGeometry(all);
const rank = api.rankingGeometry(all, "rides-desc");
const stacked = api.stackedGeometry(all);
const heat = api.heatGeometry(all);
check(trend.points.length === 12 && trend.points[0].x === 72 && trend.points[11].x === 1096, "趋势图应有 12 点且首尾 x 为 72 / 1096");
check(trend.max === 250 && trend.step === 50 && JSON.stringify(trend.ticks) === "[0,50,100,150,200,250]", "趋势图刻度应为 0–250 步长 50");
check(trend.linePath.startsWith("M72 ") && trend.areaPath.endsWith(" Z"), "趋势图折线与面积路径应正确闭合");
const S = worked.samples;
check(trend.points[2].x === S[0].expected.x && trend.points[2].y === S[0].expected.y && trend.points[2].value === S[0].expected.value, "趋势 3 月点应为 " + JSON.stringify(S[0].expected));
check(trend.points[6].x === S[1].expected.x && trend.points[6].y === S[1].expected.y && trend.points[6].value === S[1].expected.value, "趋势 7 月点应为 " + JSON.stringify(S[1].expected));
check(approx(trend.points[2].x, 258.18, 0.01) && approx(trend.points[2].y, 139.17, 0.01), "趋势 3 月点手算应为 (258.18, 139.17)");
check(approx(trend.points[6].x, 630.55, 0.01) && approx(trend.points[6].y, 65.07, 0.01), "趋势 7 月点手算应为 (630.55, 65.07)");
check(rank.rows.length === 4 && rank.max === 800 && rank.step === 200, "排名图应有 4 行，刻度 max 800 / step 200");
check(rank.rows[0].id === "river" && rank.rows[0].x === 104 && rank.rows[0].y === 64 && approx(rank.rows[0].width, 337.17, 0.01) && approx(rank.rows[0].labelX, 449.17, 0.01), "江堤线柱应为 x 104 / y 64 / w 337.17 / labelX 449.17");
check(rank.rows[1].id === "wutong" && approx(rank.rows[1].width, 267.44, 0.01), "梧桐环线柱宽应为 267.44");
check(rank.rows[2].id === "station" && approx(rank.rows[2].width, 232.54, 0.01), "车站线柱宽应为 232.54");
check(rank.rows[3].id === "harbor" && approx(rank.rows[3].width, 197.65, 0.01), "旧港线柱宽应为 197.65");
check(JSON.stringify(rank.rows[0]) === JSON.stringify(S[2].expected), "排名图江堤线样例应与 worked 一致");
check(stacked.segments.length === 48 && stacked.columns.length === 12, "堆叠图应有 48 段与 12 列");
check(stacked.max === 250 && stacked.step === 50, "堆叠图刻度应为 max 250 / step 50");
const seg7 = stacked.segments.find((s) => s.month === 7 && s.corridor === "river");
check(seg7 && approx(seg7.x, 300.75, 0.01) && approx(seg7.y, 207.58, 0.01) && approx(seg7.height, 64.42, 0.01) && seg7.width === 24, "堆叠 7 月江堤线段应为 x 300.75 / y 207.58 / h 64.42");
check(JSON.stringify(seg7) === JSON.stringify(S[3].expected), "堆叠图样例应与 worked 一致");
for (const col of stacked.columns) {
  const segs = stacked.segments.filter((s) => s.month === col.month);
  const sum = segs.reduce((a, s) => a + s.value, 0);
  check(approx(sum, col.total, 0.11), col.month + " 月堆叠段之和应等于当月合计 " + col.total);
  const last = segs[segs.length - 1];
  check(approx(last.y, col.top, 0.02), col.month + " 月最顶段 y 应等于柱顶 " + col.top);
}
check(heat.cells.length === 48, "热力格应有 48 格");
const binsUsed = new Set(heat.cells.map((c) => c.bin));
check(binsUsed.size === 5, "热力格应覆盖全部 5 档");
const h7 = heat.cells.find((c) => c.month === 7 && c.corridor === "river");
check(h7 && h7.bin === 1 && h7.x === 586 && h7.y === 58 && approx(h7.width, 81.33, 0.01) && h7.height === 40, "热力格 7 月江堤线应为 (586,58) 81.33×40 bin 1");
check(JSON.stringify(h7) === JSON.stringify(S[4].expected), "热力格样例应与 worked 一致");
check(api.heatBin(0.25) === 0 && api.heatBin(0.289) === 0 && api.heatBin(0.29) === 1 && api.heatBin(0.41) === 4 && api.heatBin(0.99) === 4 && api.heatBin(0.1) === 0, "heatBin 分档边界应为 0.25/0.29/0.33/0.37/0.41");

// filter / sort
const harbor = api.recordsFor({ corridor: "harbor", hidden: [] });
const hideHarbor = api.recordsFor({ corridor: "all", hidden: ["harbor"] });
check(JSON.stringify(api.computeKpis(harbor)) === JSON.stringify(worked.filterSortAgg.filterHarbor), "筛选 harbor 的 KPI 应与 worked 一致");
check(api.computeKpis(harbor).total === 380.1 && api.computeKpis(harbor).nightShare === 0.418 && api.computeKpis(harbor).duration === 28 && api.computeKpis(harbor).recordCount === 12, "筛选 harbor 应为 380.1 / 0.418 / 28 / 12 条");
check(JSON.stringify(api.computeKpis(hideHarbor)) === JSON.stringify(worked.filterSortAgg.hideHarbor), "隐藏 harbor 的 KPI 应与 worked 一致");
check(api.computeKpis(hideHarbor).total === 1609.9 && api.computeKpis(hideHarbor).nightShare === 0.322 && api.computeKpis(hideHarbor).duration === 37.4, "隐藏 harbor 应为 1609.9 / 0.322 / 37.4");
check(JSON.stringify(api.rankingGeometry(all, "night-desc").rows.map((r) => r.id)) === JSON.stringify(["harbor", "station", "wutong", "river"]), "夜骑占比降序应为 harbor / station / wutong / river");
check(JSON.stringify(api.rankingGeometry(all, "rides-asc").rows.map((r) => r.id)) === JSON.stringify(["harbor", "station", "wutong", "river"]), "骑行量升序应为 harbor / station / wutong / river");
check(JSON.stringify(api.rankingGeometry(harbor, "rides-desc").rows.map((r) => r.id)) === JSON.stringify(["harbor"]), "筛选 harbor 后排名图应只剩 1 条");
check(JSON.stringify(api.rankingGeometry(all, "night-desc").rows.map((r) => r.id)) === JSON.stringify(worked.filterSortAgg.sortNightDesc), "night-desc 排序应与 worked 一致");
check(JSON.stringify(api.rankingGeometry(all, "rides-asc").rows.map((r) => r.id)) === JSON.stringify(worked.filterSortAgg.sortRidesAsc), "rides-asc 排序应与 worked 一致");
const rows = api.tableRows(all);
check(rows.length === 48, "数据表应为 48 行");
check(rows[0].month === 1 && rows[0].corridor === "river" && rows[0].rides === 36 && rows[0].nightLabel === "26%" && rows[0].durationMin === 41.2, "数据表首行应为 1月 江堤线 36.0 26% 41.2");
check(JSON.stringify(rows[0]) === JSON.stringify(worked.filterSortAgg.firstTableRow), "数据表首行应与 worked 一致");
check(api.tableRows(harbor).length === 12, "筛选后数据表应为 12 行");
// determinism
check(JSON.stringify(api.trendGeometry(all)) === JSON.stringify(api.trendGeometry(all)), "趋势几何两次计算应完全相等");
check(JSON.stringify(api.computeKpis(all)) === JSON.stringify(api.computeKpis(all)), "KPI 两次计算应完全相等");

// ---------- 7. reference.svg ----------
console.log("== 7. 参考设计稿一致");
check(/viewBox="0 0 1200 1600"/.test(refSvg), "reference.svg 画布应为 1200 × 1600");
check(refSvg.includes("一城绿道，十二个月的夜骑曲线"), "reference.svg 应含标题");
check(refSvg.includes("青桁数据社"), "reference.svg 应含品牌名");
check(refSvg.includes("QH-2025-07") && refSvg.includes("数据来源"), "reference.svg 应含信息图编号与数据来源");
const kpiAttrs = [...refSvg.matchAll(/data-kpi="([a-z]+)" data-value="([^"]+)"/g)].map((m) => ({ k: m[1], v: num(m[2]) }));
check(kpiAttrs.length === 4, "reference.svg 应有 4 个 KPI 数据点");
const kpiMap = Object.fromEntries(kpiAttrs.map((o) => [o.k, o.v]));
check(kpiMap.total === 1990 && kpiMap.peak === 220.7 && kpiMap.night === 0.341 && kpiMap.duration === 35.6, "reference.svg 的 KPI 数值应与 computeKpis 一致");
const refTrend = [...refSvg.matchAll(/<circle[^>]*data-chart="trend" data-month="(\d+)" data-value="([^"]+)" data-x="([^"]+)" data-y="([^"]+)"/g)]
  .map((m) => ({ month: num(m[1]), value: num(m[2]), x: num(m[3]), y: num(m[4]) }));
check(refTrend.length === 12, "reference.svg 趋势图应有 12 个数据点，实际 " + refTrend.length);
for (const p of trend.points) {
  const ref = refTrend.find((r) => r.month === p.month);
  check(!!ref && ref.value === p.value && approx(ref.x, p.x, 0.01) && approx(ref.y, p.y, 0.01), "reference.svg 趋势点 " + p.month + " 月应与复算一致");
}
const refRank = [...refSvg.matchAll(/data-chart="ranking" data-corridor="([a-z]+)" data-value="([^"]+)" data-width="([^"]+)"/g)]
  .map((m) => ({ corridor: m[1], value: num(m[2]), width: num(m[3]) }));
check(refRank.length === 4, "reference.svg 排名图应有 4 条，实际 " + refRank.length);
for (const r of rank.rows) {
  const ref = refRank.find((x) => x.corridor === r.id);
  check(!!ref && ref.value === r.value && approx(ref.width, r.width, 0.01), "reference.svg 排名条 " + r.id + " 应与复算一致");
}
const refStack = [...refSvg.matchAll(/data-chart="stacked" data-month="(\d+)" data-corridor="([a-z]+)" data-value="([^"]+)" data-y="([^"]+)" data-height="([^"]+)"/g)]
  .map((m) => ({ month: num(m[1]), corridor: m[2], value: num(m[3]), y: num(m[4]), height: num(m[5]) }));
check(refStack.length === 48, "reference.svg 堆叠图应有 48 段，实际 " + refStack.length);
let stackOk = true;
for (const s of stacked.segments) {
  const ref = refStack.find((x) => x.month === s.month && x.corridor === s.corridor);
  if (!ref || ref.value !== s.value || !approx(ref.y, s.y, 0.02) || !approx(ref.height, s.height, 0.02)) stackOk = false;
}
check(stackOk, "reference.svg 堆叠段的数值 / y / 高度应与复算逐段一致");
const refHeat = [...refSvg.matchAll(/data-chart="heat" data-month="(\d+)" data-corridor="([a-z]+)" data-bin="(\d)" data-value="([^"]+)"/g)]
  .map((m) => ({ month: num(m[1]), corridor: m[2], bin: num(m[3]), value: num(m[4]) }));
check(refHeat.length === 48, "reference.svg 热力格应有 48 格，实际 " + refHeat.length);
let heatOk = true;
for (const c of heat.cells) {
  const ref = refHeat.find((x) => x.month === c.month && x.corridor === c.corridor);
  if (!ref || ref.bin !== c.bin || ref.value !== c.value) heatOk = false;
}
check(heatOk, "reference.svg 热力格的档位与数值应与复算逐格一致");
check(refSvg.includes("读图说明") && refSvg.includes("数据来源"), "reference.svg 页脚应有读图说明与数据来源");

// ---------- 8. HTML / CSS ----------
console.log("== 8. 页面结构与无障碍");
check(html.includes('<html lang="zh-CN"'), "html 应有 lang=\"zh-CN\"");
check(html.split("<h1").length - 1 === 1, "页面应有且仅有一个 h1");
check((html.match(/<h1[^>]*>([^<]+)<\/h1>/) || [])[1] === "一城绿道，十二个月的夜骑曲线", "h1 应为作品名");
for (const tag of ["<header", "<nav", "<main", "<footer"]) check(html.includes(tag), "缺少地标 " + tag);
check(/class="skip"[^>]*href="#main"/.test(html), "缺少跳到主内容链接");
check(html.includes('aria-live="polite"'), "读数区应有 aria-live");
check(html.includes('role="status"'), "读数区应有 role=\"status\"");
check(/<dialog[^>]*id="help-dialog"/.test(html), "应使用 dialog 说明弹窗");
check(html.includes("<caption") && html.includes('scope="col"'), "数据表应有 caption 与 th scope");
check(!/<img\b|<canvas\b/i.test(html), "不应使用 <img> 或 <canvas>");
for (const id of ["btn-view", "btn-reset", "btn-help", "btn-help-close", "sel-corridor", "sel-sort", "condition-line", "readout", "charts", "table-view", "table-body", "table-caption", "table-note", "legend-stacked", "wrap-trend", "wrap-ranking", "wrap-stacked", "wrap-heat", "kpi-total", "kpi-peak", "kpi-night", "kpi-duration", "kpi-total-note", "kpi-peak-note", "kpi-night-note", "kpi-duration-note", "note-trend", "note-ranking", "note-stacked", "extra-trend"]) {
  check(html.includes('id="' + id + '"'), "HTML 缺少元素 #" + id);
}
const refIds = new Set();
for (const m of app.matchAll(/\$\("([a-z0-9-]+)"\)/g)) refIds.add(m[1]);
for (const id of refIds) check(html.includes('id="' + id + '"'), "app.js 引用了 HTML 中不存在的 #" + id);
check(refIds.size >= 30, "app.js 应引用完整的界面元素集合，实际 " + refIds.size);
for (const c of data.corridors) check(html.includes(c.name), "图例 / 下拉框缺线路名 " + c.name);
check(html.includes("annual") || html.includes("年报") || html.includes("数据来源"), "页面应有来源说明");

// ---------- 9. app.js behaviour ----------
console.log("== 9. app.js 行为要点");
check(app.includes('typeof module !== "undefined" && module.exports'), "导出必须判断 module 是否存在");
check(app.includes('typeof document !== "undefined"'), "界面初始化必须放在 document 存在判断内");
check(app.includes("function niceTicks"), "应有 niceTicks");
check(app.includes("function trendGeometry"), "应有 trendGeometry");
check(app.includes("function rankingGeometry"), "应有 rankingGeometry");
check(app.includes("function stackedGeometry"), "应有 stackedGeometry");
check(app.includes("function heatGeometry"), "应有 heatGeometry");
check(app.includes("function computeKpis"), "应有 computeKpis");
check(app.includes("function recordsFor"), "应有 recordsFor");
check(app.includes("function tableRows"), "应有 tableRows");
check(app.includes('tabindex="0"'), "图形元素应可聚焦（tabindex=\"0\"）");
check(app.includes("data-tip"), "图形元素应带 data-tip 读数文本");
check(app.includes("mouseover") && app.includes("mouseout") && app.includes("focusin") && app.includes("focusout"), "应有悬停与聚焦读数委托事件");
check(app.includes("resetReadout"), "应有读数复位逻辑");
check(app.includes('aria-pressed'), "图例按钮应维护 aria-pressed");
check(app.includes('role="img"'), "每个图表 SVG 应带 role=\"img\" 与 aria-label");
check(app.includes("aria-label"), "图表应带 aria-label");
check(html.includes("btn-view") && app.includes("toggleView"), "应有图表 / 数据表切换");
check(app.includes('"Escape"') && app.includes("closeHelp") && /focus\(\)/.test(app), "应支持 Esc 关闭说明并归还焦点");
check(app.includes("keydown"), "应有键盘快捷键处理");
check(app.includes('k === "t"') && app.includes('k === "r"'), "应支持 T / R 快捷键");
check(app.includes("innerHTML"), "应由 JS 现场生成 SVG 与表格");
check(app.includes("prefers-reduced-motion") || css.includes("prefers-reduced-motion"), "应有减少动态效果处理");

// ---------- 10. forbidden scan ----------
console.log("== 10. 禁用项扫描");
const scanned = [
  ["site/index.html", html], ["site/styles.css", css], ["site/app.js", app],
  ["assets/reference.svg", refSvg], ["assets/brand-logo.svg", read("assets/brand-logo.svg")], ["assets/wireframe.svg", read("assets/wireframe.svg")]
];
for (const [name, text] of scanned) {
  const stripped = text.replace(/xmlns="http:\/\/www\.w3\.org\/2000\/svg"/g, "").replace(/xmlns="http:\/\/www\.w3\.org\/1999\/xlink"/g, "");
  check(!/https?:\/\//i.test(stripped), name + " 不应出现 http(s):// 引用");
  check(!/\b(fetch|XMLHttpRequest)\b/.test(stripped), name + " 不应使用 fetch / XMLHttpRequest");
  check(!/localStorage|sessionStorage|indexedDB/.test(stripped), name + " 不应使用本地存储");
  check(!/\beval\s*\(|new Function|document\.write/.test(stripped), name + " 不应使用 eval / new Function / document.write");
  check(!/Math\.random|Date\.now/.test(stripped), name + " 不应使用 Math.random / Date.now");
  check(!/\sstyle\s*=/.test(stripped), name + " 不应出现内联 style 属性");
  check(!/<style[\s>]/i.test(stripped), name + " 不应出现 <style> 块");
}
check(!/url\(/.test(css), "styles.css 不应引用 url()");
check(/<svg[\s\S]*viewBox="0 0 300 64"/.test(read("assets/brand-logo.svg")), "brand-logo.svg 应为 300×64 的内联 SVG 标志");
check(/<svg[\s\S]*viewBox="0 0 1440 980"/.test(read("assets/wireframe.svg")), "wireframe.svg 应为 1440×980 的线框图");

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
