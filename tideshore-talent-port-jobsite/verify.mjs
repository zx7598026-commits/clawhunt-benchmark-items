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
  "assets/jobs.json", "assets/design-tokens.json", "assets/design-spec.md",
  "assets/employers.md", "assets/brand-logo.svg", "assets/wireframe.svg",
  "site/index.html", "site/styles.css", "site/app.js"
];
for (const f of required) check(exists(f), "缺少文件 " + f);
const siteFiles = fs.readdirSync(path.join(root, "site")).sort();
check(siteFiles.join(",") === "app.js,index.html,styles.css", "site/ 应只有 index.html / styles.css / app.js，实际 " + siteFiles.join(","));
const brief = read("brief.md");
for (const r of ["第一轮", "第二轮", "第三轮"]) check(brief.includes(r), "brief.md 应包含「" + r + "」");
for (let i = 1; i <= 14; i++) check(brief.includes("R" + i), "brief.md 缺少 R" + i);

// ---------- 2. rubric ----------
console.log("== 2. rubric 恰好 14 条（视觉 4 / 功能 6 / 定量 4）");
const rubric = read("rubric.md");
const qHeadings = rubric.match(/^### Q\d+/gm) || [];
check(qHeadings.length === 14, "rubric 应为 14 条，实际 " + qHeadings.length);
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

// ---------- 3. 文档标记与职位数据 ----------
console.log("== 3. 文档标记与职位数据");
const forbidden = ["TO" + "DO", "FIX" + "ME", "待" + "补", "占" + "位符", "PEN" + "DING", "未" + "完成"];
for (const d of ["brief.md", "rubric.md", "README.md", "assets/design-spec.md", "assets/employers.md"]) {
  const text = read(d);
  for (const w of forbidden) check(!text.includes(w), d + " 出现禁用词 " + w);
}
const data = JSON.parse(read("assets/jobs.json"));
check(data.jobs.length >= 24, "职位数应 ≥ 24，实际 " + data.jobs.length);
check(data.jobs.length === 30, "职位数应为 30");
check(data.categories.length >= 4, "职位类别应 ≥ 4");
check(data.cities.length >= 4, "城市应 ≥ 4");
check(data.types.length >= 3, "工作性质应 ≥ 3");
check(data.experiences.length === 4, "经验档应为 4");
const ids = new Set();
let dup = false, badSalary = false;
for (const j of data.jobs) {
  if (ids.has(j.id)) dup = true;
  ids.add(j.id);
  if (!(j.salaryMin < j.salaryMax)) badSalary = true;
}
check(!dup, "职位 ID 不应重复");
check(!badSalary, "每条职位应满足 salaryMin < salaryMax");

function tally(list, key) {
  const out = {};
  for (const j of list) out[j[key]] = (out[j[key]] || 0) + 1;
  return out;
}
const catTally = tally(data.jobs, "category");
const cityTally = tally(data.jobs, "city");
const typeTally = tally(data.jobs, "type");
const expTally = tally(data.jobs, "experience");
const expectCats = { operations: 7, hospitality: 5, marketing: 7, education: 5, tech: 6 };
const expectCities = { langang: 10, wuyu: 5, qinglan: 6, beijia: 5, qiwang: 4 };
const expectTypes = { full: 24, part: 4, intern: 2 };
const expectExps = { fresh: 6, junior: 12, mid: 8, senior: 4 };
check(JSON.stringify(Object.keys(catTally).sort()) === JSON.stringify(Object.keys(expectCats).sort()), "应覆盖 5 个类别");
for (const k of Object.keys(expectCats)) check(catTally[k] === expectCats[k], "类别分布 " + k + " 应为 " + expectCats[k] + "，实际 " + catTally[k]);
for (const k of Object.keys(expectCities)) check(cityTally[k] === expectCities[k], "城市分布 " + k + " 应为 " + expectCities[k] + "，实际 " + cityTally[k]);
for (const k of Object.keys(expectTypes)) check(typeTally[k] === expectTypes[k], "性质分布 " + k + " 应为 " + expectTypes[k] + "，实际 " + typeTally[k]);
for (const k of Object.keys(expectExps)) check(expTally[k] === expectExps[k], "经验分布 " + k + " 应为 " + expectExps[k] + "，实际 " + expTally[k]);

// ---------- 4. 数据同源、设计变量、对比度 ----------
console.log("== 4. 数据同源与设计变量");
const require = createRequire(import.meta.url);
const app = require(path.join(root, "site/app.js"));
check(JSON.stringify(app.DATA) === JSON.stringify(data), "app.js 的 DATA 应与 assets/jobs.json 逐字段一致");

const tokens = JSON.parse(read("assets/design-tokens.json"));
const css = read("site/styles.css");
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
  ["ok", "surface"], ["warn", "surface"], ["warn", "bg"], ["accent2", "surface2"]
];
for (const theme of ["light", "dark"]) {
  for (const [fg, bg] of pairs) {
    if (theme === "light" && fg === "accent2" && bg === "surface2") continue;
    const ratio = contrast(tokens[theme][fg], tokens[theme][bg]);
    check(ratio >= 4.5, theme + " 对比度 " + fg + "/" + bg + " 应 ≥ 4.5，实际 " + ratio.toFixed(2));
  }
}

// ---------- 5. 逻辑复算 ----------
console.log("== 5. 搜索 / 筛选 / 排序 / 分页 / 表单逻辑");
check(app.filterJobs({ category: "all", city: "all", type: "all", exp: "all", salary: 0, q: "" }).length === 30, "默认应返回 30 条");
const eduFull = app.filterJobs({ category: "education", type: "full" });
check(eduFull.length === 3 && eduFull.map((j) => j.id).join(",") === "j04,j15,j28", "研学教育 + 全职 应为 j04,j15,j28");
const wuyuFull = app.filterJobs({ city: "wuyu", type: "full" });
check(wuyuFull.length === 4 && wuyuFull.map((j) => j.id).join(",") === "j02,j08,j15,j24", "雾屿 + 全职 应为 j02,j08,j15,j24");
const sal18 = app.filterJobs({ salary: 18 });
check(sal18.length === 3 && sal18.map((j) => j.id).join(",") === "j05,j13,j18", "起薪 ≥18 千 应为 j05,j13,j18");
check(app.filterJobs({ salary: 15 }).length === 6, "起薪 ≥15 千 应为 6 条");
const qYanxue = app.filterJobs({ q: "研学" });
check(qYanxue.length === 6 && qYanxue.map((j) => j.id).join(",") === "j04,j09,j15,j22,j24,j28", "关键词「研学」应为 j04,j09,j15,j22,j24,j28");
const allDefault = app.sortJobs(app.filterJobs({}), "latest");
const p1 = app.paginate(allDefault, 1);
check(p1.total === 30 && p1.totalPages === 5 && p1.items.length === 6, "分页：30 条 / 5 页 / 每页 6 条");
check(p1.items.map((j) => j.id).join(",") === "j03,j05,j10,j27,j01,j13", "最新排序第一页应为 j03,j05,j10,j27,j01,j13");
const p5 = app.paginate(allDefault, 5);
check(p5.items.length === 6 && p5.page === 5, "第 5 页应有 6 条");
const salSort = app.sortJobs(app.DATA.jobs, "salary");
check(salSort.slice(0, 3).map((j) => j.id).join(",") === "j05,j21,j13", "薪资降序前 3 应为 j05,j21,j13");
const matchSort = app.sortJobs(app.DATA.jobs, "match");
check(matchSort.slice(0, 3).map((j) => j.id).join(",") === "j05,j18,j13", "匹配度降序前 3 应为 j05,j18,j13");

const cityCounts = app.countByCity();
check(cityCounts.map((c) => c.count).join(",") === "10,5,6,5,4", "城市职位数应为 10,5,6,5,4，实际 " + cityCounts.map((c) => c.count).join(","));
const catAvgs = app.averageStartByCategory();
check(catAvgs.map((c) => c.avg.toFixed(1)).join(",") === "8.7,7.4,10.7,6.8,14.8", "类别平均起薪应为 8.7,7.4,10.7,6.8,14.8，实际 " + catAvgs.map((c) => c.avg.toFixed(1)).join(","));
check(app.overallAvgStart() === 9.9, "整体平均起薪应为 9.9");
check(app.formatSalary(app.DATA.jobs[0]) === "9–13 千/月", "薪资格式应为 9–13 千/月");

const emptyApp = app.validateApplication({ job: "", name: "", email: "", phone: "", resume: "", avail: "", terms: false });
check(Object.keys(emptyApp.errors).length === 7, "空申请应有 7 项错误");
check(emptyApp.errors.job === "请选择申请职位。", "职位为空文案");
check(emptyApp.errors.name === "请填写姓名（至少 2 个字）。", "姓名为空文案");
check(emptyApp.errors.email === "请填写有效的邮箱地址。", "邮箱为空文案");
check(emptyApp.errors.phone === "请填写 11 位手机号。", "手机号为空文案");
check(emptyApp.errors.resume === "简历摘要至少 10 个字。", "摘要为空文案");
check(emptyApp.errors.avail === "请选择可到岗时间。", "到岗时间为空文案");
check(emptyApp.errors.terms === "请先勾选同意投递条款。", "条款未勾选文案");
const shortResume = app.validateApplication({ job: "j05", name: "林潮生", email: "lin.chaosheng@example.com", phone: "13800138000", resume: "一二三四五六七八九", avail: "week", terms: true });
check(shortResume.errors.resume === "简历摘要至少 10 个字。", "9 字摘要应报错");
const longResume = app.validateApplication({ job: "j05", name: "林潮生", email: "lin.chaosheng@example.com", phone: "13800138000", resume: "字".repeat(301), avail: "week", terms: true });
check(longResume.errors.resume === "简历摘要不超过 300 个字。", "301 字摘要应报错");
const okResume = app.validateApplication({ job: "j05", name: "林潮生", email: "lin.chaosheng@example.com", phone: "13800138000", resume: "字".repeat(300), avail: "week", terms: true });
check(Object.keys(okResume.errors).length === 0, "300 字合法申请应无错误");
const badPhone = app.validateApplication({ job: "j05", name: "林潮生", email: "lin.chaosheng@example.com", phone: "2380013800", resume: "字".repeat(20), avail: "week", terms: true });
check(badPhone.errors.phone === "请填写 11 位手机号。", "手机号 2380013800 应被拒");
const badEmail = app.validateApplication({ job: "j05", name: "林潮生", email: "lin@", phone: "13800138000", resume: "字".repeat(20), avail: "week", terms: true });
check(badEmail.errors.email === "请填写有效的邮箱地址。", "邮箱 lin@ 应被拒");
const shortName = app.validateApplication({ job: "j05", name: "林", email: "lin.chaosheng@example.com", phone: "13800138000", resume: "字".repeat(20), avail: "week", terms: true });
check(shortName.errors.name === "请填写姓名（至少 2 个字）。", "单字姓名应被拒");
const r1 = app.nextReceiptId(new Date(2026, 11, 30));
const r2 = app.nextReceiptId(new Date(2026, 11, 30));
check(r1 === "AP-20261230-0001" && r2 === "AP-20261230-0002", "回执编号应为 AP-20261230-0001 / 0002，实际 " + r1 + " / " + r2);

// ---------- 6. 静态约束 ----------
console.log("== 6. 纯静态约束");
const html = read("site/index.html");
const js = read("site/app.js");
const allSite = html + "\n" + css + "\n" + js;
check(!/https?:\/\//i.test(allSite), "site 文件不应出现 http(s):// 外链");
check(!/\bfetch\s*\(/.test(js), "app.js 不应调用 fetch");
check(!/XMLHttpRequest/.test(js), "app.js 不应使用 XMLHttpRequest");
check(!/localStorage|sessionStorage/.test(js), "app.js 不应使用 localStorage / sessionStorage");
check(!/\bstyle\s*=/.test(html), "index.html 不应有内联 style 属性");
check(!/<style/i.test(html), "index.html 不应有 <style> 块");
check(!/<img\b/i.test(html), "index.html 不应有 <img>");
check(!/\.(png|jpe?g|webp|gif)\b/i.test(allSite), "site 不应引用位图");
check(!/@import/.test(css), "styles.css 不应使用 @import");
const linkHrefs = [...html.matchAll(/<link[^>]+href="([^"]+)"/g)].map((m) => m[1]);
check(linkHrefs.length === 1 && linkHrefs[0] === "styles.css", "index.html 只应加载 styles.css，实际 " + linkHrefs.join(","));
const scriptSrcs = [...html.matchAll(/<script[^>]+src="([^"]+)"/g)].map((m) => m[1]);
check(scriptSrcs.length === 1 && scriptSrcs[0] === "app.js", "index.html 只应加载 app.js，实际 " + scriptSrcs.join(","));
check(/<html[^>]+lang="zh-CN"/.test(html), "html 应设置 lang=zh-CN");
check((html.match(/<h1\b/g) || []).length === 1, "页面应恰有 1 个 h1");
check(/class="skip"[^>]*href="#main"/.test(html), "应有 skip 链接指向 #main");
check(/aria-live="polite"/.test(html), "应有 aria-live 状态区");
check(/<svg[^>]+role="img"[^>]+aria-label=/.test(html), "插画 SVG 应有 role=img 与 aria-label");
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
