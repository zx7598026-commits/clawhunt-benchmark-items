#!/usr/bin/env node
/**
 * 齿轮小邮差 · 交付包自检（零依赖，只用 Node 内置模块）
 *
 * 用法：在交付包任意位置执行
 *     node tests/selfcheck.mjs
 * 退出码：0 = 全部通过；1 = 有失败项（会列出失败项名称与原因）。
 *
 * 检查内容：四部分交付齐全；游戏零外部依赖；脚本语法可解析；
 * 关卡数据 assets/levels.json 与 game/src/levels.js 同源一致；
 * brief.md / game/README.md / rubric.md 的编号互相闭合；SVG 素材自包含；
 * 关键数值与需求一致；截图存在且为有效 PNG；不含任何凭证字样。
 */
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "..");
const results = [];
let current = "";
function section(name) { current = name; }
function check(name, ok, detail = "") {
  results.push({ section: current, name, ok: !!ok, detail: String(detail) });
  console.log((ok ? "  [PASS] " : "  [FAIL] ") + name + (detail !== "" ? " — " + detail : ""));
}
const exists = (rel) => fs.existsSync(path.join(ROOT, rel));
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), "utf8");
const size = (rel) => fs.statSync(path.join(ROOT, rel)).size;

// ---------------------------------------------------------------- 1. 四部分齐全
section("1. 四部分交付是否齐全");
const REQUIRED = [
  "README.md", "brief.md", "rubric.md", "SOURCES.md", "LICENSE", "VERIFICATION.md", "DIFFERENTIATION.md",
  "assets/styleboard.svg", "assets/wireframes.svg", "assets/levels.json", "assets/design-notes.md",
  "game/index.html", "game/style.css", "game/src/levels.js", "game/src/audio.js", "game/src/game.js", "game/README.md",
  "tests/selfcheck.mjs", "tests/e2e_playwright.py", "tests/pilot.js",
];
for (const rel of REQUIRED) check("文件存在：" + rel, exists(rel) && size(rel) > 0, exists(rel) ? size(rel) + " 字节" : "缺失");

const shotsDir = path.join(ROOT, "game", "screenshots");
const shots = fs.existsSync(shotsDir) ? fs.readdirSync(shotsDir).filter((f) => f.toLowerCase().endsWith(".png")).sort() : [];
check("实机截图 ≥ 10 张", shots.length >= 10, shots.length + " 张");
let badPng = 0;
for (const f of shots) {
  const buf = fs.readFileSync(path.join(shotsDir, f));
  const sig = buf.subarray(0, 8).toString("hex");
  if (sig !== "89504e470d0a1a0a" || buf.length < 8000) badPng++;
}
check("所有截图为有效 PNG 且非空白（> 8KB）", shots.length > 0 && badPng === 0, badPng ? badPng + " 张异常" : "全部有效");

// ---------------------------------------------------------------- 2. 零外部依赖
section("2. 参考成品是否纯静态、零外部依赖");
const html = read("game/index.html");
const css = read("game/style.css");
const jsFiles = ["game/src/levels.js", "game/src/audio.js", "game/src/game.js"];
const jsText = jsFiles.map(read).join("\n");
const allGameText = html + "\n" + css + "\n" + jsText;
check("index.html 不引用任何 http(s) 外链（script/link/img）", !/(src|href)\s*=\s*["']\s*(https?:)?\/\//i.test(html) && !/url\(\s*["']?https?:/i.test(html + css), "本地相对路径 + data: URI favicon");
check("CSS 不引用外链或网络字体（@import / url(http）", !/@import/i.test(css) && !/url\(\s*["']?https?:/i.test(css), "");
const noNet = [/\bfetch\s*\(/, /XMLHttpRequest/, /\bimport\s*\(/, /\bimport\s+[\w{*]/, /type\s*=\s*["']module["']/, /WebSocket/, /sendBeacon/];
const hits = noNet.filter((re) => re.test(jsText) || re.test(html));
check("游戏 JS/HTML 不含 fetch / XHR / import / module / WebSocket", hits.length === 0, hits.map(String).join(" "));
check("index.html 以经典脚本方式按顺序加载 levels.js → audio.js → game.js",
  /<script src="src\/levels\.js"><\/script>\s*<script src="src\/audio\.js"><\/script>\s*<script src="src\/game\.js"><\/script>/.test(html));
check("不出现任何凭证 / 密钥字样", !/cph_|Bearer\s+[A-Za-z0-9]|api[_-]?key\s*[:=]/i.test(allGameText), "");

for (const rel of jsFiles) {
  let ok = true, msg = "";
  try { execFileSync(process.execPath, ["--check", path.join(ROOT, rel)], { stdio: "pipe" }); }
  catch (e) { ok = false; msg = String(e.stderr || e).split("\n").slice(0, 2).join(" "); }
  check("脚本语法可解析：node --check " + rel, ok, msg);
}

// ---------------------------------------------------------------- 3. 关卡数据同源
section("3. 关卡数据（assets/levels.json ↔ game/src/levels.js）");
let levels = null;
try { levels = JSON.parse(read("assets/levels.json")); check("assets/levels.json 是合法 JSON", true, "TILE=" + levels.TILE); }
catch (e) { check("assets/levels.json 是合法 JSON", false, e.message); }
const sandbox = { window: {} };
try {
  vm.runInNewContext(read("game/src/levels.js"), sandbox, { filename: "levels.js" });
  check("game/src/levels.js 可在无 DOM 环境下执行并导出 GP_DATA", !!(sandbox.window.GP_DATA && sandbox.window.GP_DATA.WORLDS), "");
} catch (e) { check("game/src/levels.js 可在无 DOM 环境下执行并导出 GP_DATA", false, e.message); }
const gw = sandbox.window.GP_DATA ? sandbox.window.GP_DATA : { TILE: 0, WORLDS: [] };
if (levels) {
  check("levels.json 的 TILE 与 game/src/levels.js 一致（32）", levels.TILE === gw.TILE && levels.TILE === 32, "TILE=" + levels.TILE);
  check("levels.json 的 WORLDS 与 game/src/levels.js 完全一致（逐字段深比较）", JSON.stringify(levels.WORLDS) === JSON.stringify(gw.WORLDS), "三关 " + levels.WORLDS.length + " 个");
  const ids = levels.WORLDS.map((w) => w.id).join(",");
  check("三关 id 为 bell-street → clockwork-factory → clocktower-heart", ids === "bell-street,clockwork-factory,clocktower-heart", ids);
  const gearN = levels.WORLDS.map((w) => w.gears.length).join("/");
  const parN = levels.WORLDS.map((w) => w.parTime).join("/");
  check("齿轮数 16/22/12、达标时间 60/95/90s", gearN === "16/22/12" && parN === "60/95/90", "齿轮 " + gearN + "，达标 " + parN);
  const b = levels.WORLDS[2].boss;
  check("第三关含 Boss 配置（hp=6、triggerX=21）且前两关无 Boss", b && b.hp === 6 && b.triggerX === 21 && !levels.WORLDS[0].boss && !levels.WORLDS[1].boss, b ? JSON.stringify(b) : "无");
  let bad = [];
  for (const w of levels.WORLDS) {
    if (!Array.isArray(w.solids) || w.solids.length < 2) bad.push(w.id + ":solids");
    if (!Array.isArray(w.spikes) || !Array.isArray(w.gears) || !Array.isArray(w.enemies) || !Array.isArray(w.movers)) bad.push(w.id + ":arrays");
    if (!w.theme || Object.keys(w.theme).length < 9) bad.push(w.id + ":theme");
  }
  check("每关都有 solids / spikes / gears / enemies / movers / theme 数据", bad.length === 0, bad.join(" "));
}

// ---------------------------------------------------------------- 4. 关键数值与需求一致
section("4. 关键数值（brief.md ↔ game.js CFG）");
const game = read("game/src/game.js");
const NUMS = [
  ["RUN", "235"], ["ACCEL", "2600"], ["AIR_ACCEL", "1900"], ["FRICTION", "2500"], ["GRAVITY", "2100"], ["MAX_FALL", "780"],
  ["JUMP_V", "690"], ["DOUBLE_V", "610"], ["JUMP_CUT", "240"], ["COYOTE", "0.10"], ["JUMP_BUFFER", "0.12"],
  ["DASH_SPEED", "640"], ["DASH_TIME", "0.16"], ["DASH_COOLDOWN", "0.70"], ["DASH_KEEP", "0.09"],
  ["STOMP_BOUNCE", "430"], ["HURT_FREEZE", "0.35"], ["INVINCIBLE_TIME", "1.25"], ["BOSS_W", "86"], ["BOSS_H", "64"],
  ["BOSS_INVULN", "0.65"],
];
for (const [key, val] of NUMS) {
  const re = new RegExp("\\b" + key + ":\\s*" + val.replace(".", "\\.") + "\\b");
  check("CFG." + key + " = " + val, re.test(game), "");
}
check("CFG 含 BOSS_DIVE_SPEED [430, 520] / BOSS_DIVE_TIME 0.55 / BOSS_HOVER_TIME [1.15, 0.8]", /BOSS_DIVE_SPEED:\s*\[430,\s*520\]/.test(game) && /BOSS_DIVE_TIME:\s*0\.55/.test(game) && /BOSS_HOVER_TIME:\s*\[1\.15,\s*0\.8\]/.test(game), "");
check("localStorage 记录键为 gear-postman-best-v1", /STORE_KEY\s*=\s*"gear-postman-best-v1"/.test(game), "");
check("固定步长 STEP = 1/120 秒", /STEP\s*=\s*1\s*\/\s*120/.test(game), "");
check("WebAudio 音效在独立文件 audio.js 中合成（无音频文件引用）", /AudioContext/.test(read("game/src/audio.js")) && !/\.(mp3|wav|ogg|m4a)\b/i.test(allGameText), "");

// ---------------------------------------------------------------- 5. 需求编号闭合
section("5. 需求编号闭合（brief.md ↔ game/README.md ↔ rubric.md）");
const brief = read("brief.md");
const greadme = read("game/README.md");
const rubric = read("rubric.md");
const rset = (t) => new Set([...t.matchAll(/\bR(\d+)\b/g)].map((m) => Number(m[1])));
const rb = rset(brief), rr = rset(greadme);
const missB = [], missR = [];
for (let i = 1; i <= 20; i++) { if (!rb.has(i)) missB.push("R" + i); if (!rr.has(i)) missR.push("R" + i); }
check("brief.md 覆盖 R1–R20", missB.length === 0, missB.join(",") || "20 条齐全");
check("game/README.md 对照表覆盖 R1–R20（无缺项）", missR.length === 0, missR.join(",") || "20 条齐全");
const qRows = [...rubric.matchAll(/^\|\s*Q(\d+)\s*\|([^\n]*)$/gm)].map((m) => ({ id: Number(m[1]), rest: m[2] }));
const qIds = qRows.map((r) => r.id).sort((a, b) => a - b);
check("rubric.md 含 Q1–Q14 共 14 条判定项", qIds.length === 14 && qIds.every((v, i) => v === i + 1), "实际 " + qIds.length + " 条：" + qIds.join(","));
const qb = new Set([...brief.matchAll(/\bQ(\d+)\b/g)].map((m) => Number(m[1])));
const qMissing = qIds.filter((i) => !qb.has(i));
check("brief.md 的“需求 → rubric”映射引用了全部 Q1–Q14", qMissing.length === 0, qMissing.join(",") || "全部引用");
const badRows = qRows.filter((r) => !/是|否/.test(r.rest) || !/(视觉|功能|定量)/.test(r.rest));
check("每条 rubric 均标注类别（视觉/功能/定量）并含可判定的“是/否”口径", qRows.length === 14 && badRows.length === 0, badRows.map((r) => "Q" + r.id).join(",") || "14/14");
const cats = { 视觉: 0, 功能: 0, 定量: 0 };
for (const r of qRows) for (const k of Object.keys(cats)) if (new RegExp("\\|\\s*" + k + "\\s*\\|").test("|" + r.rest)) cats[k]++;
check("rubric 三类（视觉 / 功能 / 定量）各有 ≥ 2 条", cats.视觉 >= 2 && cats.功能 >= 2 && cats.定量 >= 2, JSON.stringify(cats));

// ---------------------------------------------------------------- 6. 素材自包含
section("6. SVG 素材自包含、可追溯");
for (const rel of ["assets/styleboard.svg", "assets/wireframes.svg"]) {
  const s = read(rel);
  const ok = /^<svg\b[^>]*xmlns="http:\/\/www\.w3\.org\/2000\/svg"/.test(s.trim()) && /<\/svg>\s*$/.test(s.trim()) && /viewBox="0 0 \d+ \d+"/.test(s);
  const ext = /(href|src)\s*=\s*["']https?:/i.test(s) || /url\(\s*["']?https?:/i.test(s) || /@import/i.test(s);
  const tags = ["<svg", "</svg>", "<text", "</text>", "<g", "</g>", "<rect"];
  const counts = Object.fromEntries(tags.map((t) => [t, s.split(t).length - 1]));
  check(rel + " 为自包含 SVG（xmlns / viewBox / 闭合 / 无外链）", ok && !ext, "text 成对 " + counts["<text"] + "/" + counts["</text>"] + "，g 成对 " + counts["<g"] + "/" + counts["</g>"] + "，rect " + counts["<rect"]);
  const openG = counts["<g"] - counts["</g>"], openT = counts["<text"] - counts["</text>"];
  check(rel + " 的 <g> 与 <text> 标签数量成对", openG === 0 && openT === 0, openG || openT ? "g 差 " + openG + "，text 差 " + openT : "");
}
check("assets/design-notes.md 说明了各素材的用途与授权", /CC-BY-4\.0/.test(read("assets/design-notes.md")) && /styleboard\.svg/.test(read("assets/design-notes.md")) && /wireframes\.svg/.test(read("assets/design-notes.md")) && /levels\.json/.test(read("assets/design-notes.md")), "");

// ---------------------------------------------------------------- 7. 授权与来源
section("7. 来源与授权说明");
const lic = read("LICENSE"), src = read("SOURCES.md");
check("LICENSE 同时包含 MIT（代码）与 CC-BY-4.0（非代码内容）", /MIT License/.test(lic) && /CC-BY-4\.0|Creative Commons Attribution 4\.0/.test(lic), "");
for (const kw of ["styleboard.svg", "wireframes.svg", "levels.json", "audio.js", "原创", "CC-BY-4.0", "训练"]) {
  check("SOURCES.md 提及「" + kw + "」", src.includes(kw), "");
}
check("SOURCES.md 声明不含真实生产数据 / 凭证 / 个人隐私 / 第三方受限内容", /真实生产数据|个人隐私/.test(src) && /凭证/.test(src), "");
check("VERIFICATION.md 记录了可复跑命令与最近一次结果", /node tests\/selfcheck\.mjs/.test(read("VERIFICATION.md")) && /e2e_playwright\.py/.test(read("VERIFICATION.md")) && /39\s*\/\s*39|通过/.test(read("VERIFICATION.md")), "");

// ---------------------------------------------------------------- 汇总
const passed = results.filter((r) => r.ok).length;
const failed = results.filter((r) => !r.ok);
console.log("\n==== 自检结果：" + passed + " / " + results.length + " 项通过 ====");
if (failed.length) {
  console.log("失败项：");
  for (const f of failed) console.log("  - [" + f.section + "] " + f.name + (f.detail ? " — " + f.detail : ""));
  process.exit(1);
}
console.log("全部通过 ✔  交付包四部分齐全、数据同源、编号闭合。");
process.exit(0);
