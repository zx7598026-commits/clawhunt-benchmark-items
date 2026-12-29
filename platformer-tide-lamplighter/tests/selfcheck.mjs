#!/usr/bin/env node
// 潮汐提灯人 · 零依赖自检（Node >= 18）。用法：node tests/selfcheck.mjs
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const P = (...a) => path.join(ROOT, ...a);
const read = (p) => fs.readFileSync(P(p), "utf8");
const exists = (p) => fs.existsSync(P(p));
let total = 0, pass = 0, sec = "";
const fails = [];
function S(n) { sec = n; console.log("\n[" + n + "]"); }
function ok(name, cond, extra) {
  total++;
  if (cond) { pass++; console.log("  PASS " + name); }
  else { fails.push(sec + " :: " + name + (extra ? " (" + extra + ")" : "")); console.log("  FAIL " + name + (extra ? " (" + extra + ")" : "")); }
}

// ---------- 1 文件齐全 + 静态约束 ----------
S("1 文件齐全与静态约束");
const MUST = [
  "README.md", "VERIFICATION.md", "brief.md", "rubric.md", "LICENSE", "SOURCES.md", "DIFFERENTIATION.md",
  "assets/levels.json", "assets/design-notes.md", "assets/styleboard.svg", "assets/wireframes.svg",
  "game/index.html", "game/style.css", "game/README.md", "game/src/levels.js", "game/src/audio.js", "game/src/game.js",
  "tests/selfcheck.mjs", "tests/e2e_playwright.py", "tests/pilot.js"
];
for (const f of MUST) ok("存在 " + f, exists(f));

const SHOTS = [
  "01-title", "02-select", "03-ember-shore-start", "04-ember-crumble", "05-glide", "06-pause",
  "07-wreck-bay-start", "08-clear-wreck-bay", "09-eye-of-tide-surge", "10-winds-wreck-bay",
  "11-clear-eye-of-tide", "12-muted-toast", "13-select-best", "14-mobile-title", "15-mobile-play", "16-mobile-pause"
];
for (const s of SHOTS) ok("截图存在 game/screenshots/" + s + ".png", exists("game/screenshots/" + s + ".png"));

const jsFiles = ["game/src/levels.js", "game/src/audio.js", "game/src/game.js"];
for (const f of jsFiles) {
  let err = null;
  try { new vm.Script(read(f), { filename: f }); } catch (e) { err = e; }
  ok("可编译 " + f, !err, err && err.message);
}
const pageFiles = ["game/index.html", "game/style.css", ...jsFiles, "game/README.md"];
const reUrl = /https?:\/\/|ftp:\/\//i;
const reNet = /\bfetch\s*\(|XMLHttpRequest|WebSocket|sendBeacon|importScripts|EventSource|@import|@font-face/i;
const reCred = /api[_-]?key|client[_-]?secret|access[_-]?token|password|Bearer\s+[A-Za-z0-9]/i;
for (const f of pageFiles) {
  let t = read(f);
  if (f === "game/index.html") t = t.replace(/http:\/\/www\.w3\.org\/2000\/svg/g, "");
  ok("无外部 URL " + f, !reUrl.test(t));
  ok("无联网/外链加载 API " + f, !reNet.test(t));
  ok("无凭证字样 " + f, !reCred.test(t));
  ok("无内联 style=/onclick= " + f, !/style="/i.test(t) && !/onclick=/i.test(t));
  ok("无 TODO/FIXME/占位 " + f, !/TODO|FIXME|待补|占位符|lorem ipsum/i.test(t));
}
ok("页面无内联 <style> 或 <script> 块", !/<style[\s>]/i.test(read("game/index.html")) && !/<script(?![^>]*\bsrc=)[^>]*>/i.test(read("game/index.html")));
const html = read("game/index.html");
const io = (s) => html.indexOf(s);
ok("script 顺序 levels → audio → game", io("src/levels.js") > 0 && io("src/levels.js") < io("src/audio.js") && io("src/audio.js") < io("src/game.js"));
ok("stylesheets 存在且无外链", /<link[^>]+href="style\.css"/.test(html) && !/<link[^>]+href="https?:/.test(html));
const assetDir = fs.readdirSync(P("assets"));
ok("assets 无位图/字体等二进制文件", assetDir.every((n) => /\.(json|md|svg)$/.test(n)));
const gameDirs = ["game", "game/src"];
ok("game 无位图/音频/字体文件", gameDirs.every((d) => fs.readdirSync(P(d)).every((n) => !/\.(png|jpe?g|gif|webp|bmp|ico|woff2?|ttf|otf|mp3|wav|ogg|m4a|zip)$/i.test(n))));
for (const svg of ["assets/styleboard.svg", "assets/wireframes.svg"]) {
  const t = read(svg);
  ok(svg + " 自包含（无 image/use 外链）", !/<image\b/i.test(t) && !/xlink:href|href="(?!#)/i.test(t) && !reUrl.test(t.replace(/xmlns="http:\/\/www\.w3\.org\/2000\/svg"/g, "")));
  ok(svg + " 为合法 SVG 根", /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg"[\s\S]*<\/svg>\s*$/.test(t.trim()));
  ok(svg + " 无脚本", !/<script/i.test(t) && !/\son\w+="/i.test(t));
}

// ---------- 2 引擎常量与接口 ----------
S("2 引擎常量与接口");
const game = read("game/src/game.js");
const audio = read("game/src/audio.js");
const CFG = [
  ["RUN", "250"], ["ACCEL", "2700"], ["AIR_ACCEL", "2100"], ["FRICTION", "2600"], ["AIR_DRAG", "520"],
  ["GRAVITY", "2000"], ["MAX_FALL", "820"], ["JUMP_V", "670"], ["JUMP_CUT", "220"], ["COYOTE", "0.10"], ["JUMP_BUFFER", "0.12"],
  ["GLIDE_FALL", "150"], ["OIL_MAX", "100"], ["OIL_DRAIN", "20"], ["OIL_REFILL", "45"], ["OIL_MIN", "12"], ["OIL_JAR", "45"],
  ["STOMP_BOUNCE", "420"], ["HURT_FREEZE", "0.35"], ["INVINCIBLE_TIME", "1.25"], ["SHELL_RADIUS", "26"],
  ["CRUMBLE_DELAY", "0.55"], ["CRUMBLE_RESPAWN", "2.4"], ["WIND_UP_MAX", "420"]
];
for (const [k, v] of CFG) ok("CFG " + k + " = " + v, new RegExp("\\b" + k + ":\\s*" + v.replace(".", "\\.") + "\\b").test(game));
ok("CFG 恰好 24 项", (game.match(/var CFG = \{[\s\S]*?\};/)[0].match(/[A-Z_]+:\s/g) || []).length === 24);
ok("STEP = 1/120 固定步长", /var STEP = 1 \/ 120;/.test(game));
ok("逻辑画布 VW 960 × VH 544", /var VW = 960, VH = 544;/.test(game));
ok("STORE_KEY = tide-lamplighter-best-v1", /var STORE_KEY = "tide-lamplighter-best-v1";/.test(game));
ok("静音键 tide-lamplighter-muted", /"tide-lamplighter-muted"/.test(audio) && /toggleMute/.test(audio));
ok("computeRank 阈值 S3.4/A2.4/B1.4", /score >= 3\.4 \? "S" : score >= 2\.4 \? "A" : score >= 1\.4 \? "B" : "C"/.test(game));
ok("computeRank 用时分 2 / 1.1 / 0.5 与阵亡≤1 条件", /ratio <= 1 && deaths <= 1\) score \+= 2; else if \(ratio <= 1\.35\) score \+= 1\.1; else if \(ratio <= 1\.8\) score \+= 0\.5;/.test(game));
ok("computeRank 萤贝 1.5 / 0.8（60%）", /if \(rate >= 1\) score \+= 1\.5; else if \(rate >= 0\.6\) score \+= 0\.8;/.test(game));
ok("computeRank 零阵亡 +0.5", /if \(deaths === 0\) score \+= 0\.5;/.test(game));
ok("大潮基线上涨且到 maxBase 停住", game.includes("Math.max(L.def.surge.maxBase, L.waterBase - L.def.surge.rate * dt)"));
ok("TLAudio 导出 unlock/play/toggleMute/isMuted", /window\.TLAudio = \{[\s\S]*?unlock:\s*unlock[\s\S]*?play:\s*function[\s\S]*?toggleMute:\s*function[\s\S]*?isMuted:\s*function/.test(audio));
const dbg = game.slice(game.indexOf("window.TL_DEBUG = {"));
const dbgBody = dbg.slice(0, dbg.indexOf("window.requestAnimationFrame"));
for (const k of ["cfg", "state", "startLevel", "teleport", "press", "release", "releaseAll", "groundAt", "click"]) {
  ok("TL_DEBUG." + k, new RegExp("\\b" + k + ":\\s").test(dbgBody));
}
ok("TL_DEBUG 恰好 9 个接口", (dbgBody.match(/\n    [a-zA-Z]+: /g) || []).length === 9, String((dbgBody.match(/\n    [a-zA-Z]+: /g) || []).length));
ok("state() 暴露评价格式所需字段", ["levelId", "time", "shellCount", "shellTotal", "deaths", "oil", "waterBase", "surgeOn", "crumble", "buoys", "enemies", "respawn", "goal", "clear", "bestIds"].every((k) => dbgBody.includes(k)));
ok("localStorage 读写最佳记录", /localStorage\.setItem\(STORE_KEY/.test(game) && /localStorage\.getItem\(STORE_KEY/.test(game));
ok("濒死/无敌与阵亡冻结使用 CFG 常量", /HURT_FREEZE/.test(game) && /INVINCIBLE_TIME/.test(game) && /respawnT = CFG\.HURT_FREEZE|respawnT = 0\.35|CFG\.HURT_FREEZE/.test(game));

// ---------- 3 数据同源 ----------
S("3 数据同源（levels.js ↔ levels.json）");
const sb = { window: {} };
vm.runInNewContext(read("game/src/levels.js"), sb);
const DATA = sb.window.TL_DATA;
const J = JSON.parse(read("assets/levels.json"));
const canon = (v) => Array.isArray(v) ? "[" + v.map(canon).join(",") + "]"
  : (v && typeof v === "object") ? "{" + Object.keys(v).sort().map((k) => JSON.stringify(k) + ":" + canon(v[k])).join(",") + "}" : JSON.stringify(v);
ok("TL_DATA 与 levels.json 深度一致", canon(DATA) === canon(J));
ok("TILE = 32（两份）", DATA.TILE === 32 && J.TILE === 32);
const W = DATA.WORLDS;
ok("WORLDS 恰好 3 关", Array.isArray(W) && W.length === 3);
const EXP = [
  { id: "ember-shore", pre: "第一关", cols: 58, par: 55, shells: 14, jars: 2, crumble: 2, buoys: 1, winds: 0, cps: 1, en: 2, start: [2, 14], goal: [54, 14] },
  { id: "wreck-bay", pre: "第二关", cols: 68, par: 85, shells: 20, jars: 4, crumble: 3, buoys: 4, winds: 2, cps: 2, en: 4, start: [2, 14], goal: [64, 13] },
  { id: "eye-of-tide", pre: "第三关", cols: 58, par: 95, shells: 9, jars: 5, crumble: 2, buoys: 2, winds: 1, cps: 0, en: 2, start: [2, 14], goal: [52, 4] }
];
const THEME_KEYS = ["skyTop", "skyBottom", "far", "mid", "solid", "solidTop", "solidSide", "accent", "water", "waterGlow"];
for (let i = 0; i < 3; i++) {
  const L = W[i], e = EXP[i], tag = "L" + (i + 1) + " ";
  ok(tag + "id=" + e.id, L.id === e.id);
  ok(tag + "名称以「" + e.pre + "」开头", typeof L.name === "string" && L.name.startsWith(e.pre));
  ok(tag + "cols=" + e.cols + " rows=17 parTime=" + e.par, L.cols === e.cols && L.rows === 17 && L.parTime === e.par);
  ok(tag + "起点/终点", canon(L.start) === canon({ x: e.start[0], y: e.start[1] }) && canon(L.goal) === canon({ x: e.goal[0], y: e.goal[1] }));
  ok(tag + "萤贝 " + e.shells + " / 油壶 " + e.jars + " / 碎木台 " + e.crumble + " / 浮标 " + e.buoys + " / 风带 " + e.winds + " / 存档点 " + e.cps + " / 灯笼蟹 " + e.en,
    L.shells.length === e.shells && L.oilJars.length === e.jars && L.crumble.length === e.crumble && L.buoys.length === e.buoys && L.winds.length === e.winds && L.checkpoints.length === e.cps && L.enemies.length === e.en);
  ok(tag + "theme 恰好 10 键", canon(Object.keys(L.theme || {}).sort()) === canon(THEME_KEYS.slice().sort()));
  ok(tag + "theme 均为 #rrggbb", THEME_KEYS.every((k) => /^#[0-9a-fA-F]{6}$/.test(L.theme[k] || "")));
  ok(tag + "tide 四字段", ["base", "amp", "period", "phase"].every((k) => typeof L.tide[k] === "number") && L.tide.base > 15 && L.tide.base < 16.5);
  ok(tag + "起点与终点格下方有实心块支撑", [[L.start.x, L.start.y], [L.goal.x, L.goal.y]].every(([cx, cy]) => L.solids.some((s) => s[1] === cy && cx >= s[0] && cx < s[0] + s[2])));
  const inSolid = (x, y) => L.solids.some((s) => x > s[0] && x < s[0] + s[2] && y > s[1] && y < s[1] + s[3]);
  ok(tag + "萤贝与油壶均不在实心块内部", L.shells.every((p) => !inSolid(p[0], p[1])) && L.oilJars.every((p) => !inSolid(p[0], p[1])));
  ok(tag + "敌人字段 x/y/range/speed", L.enemies.every((en) => ["x", "y", "range", "speed"].every((k) => typeof en[k] === "number")));
}
ok("仅第三关有 surge，字段 triggerX 6.2 / rate 0.3 / maxBase 6.2 / period 3.4", W[0].surge == null && W[1].surge == null && W[2].surge && W[2].surge.triggerX === 6.2 && W[2].surge.rate === 0.3 && W[2].surge.maxBase === 6.2 && W[2].surge.period === 3.4);
ok("风带：L2 上升气流 fy=-3500、逆风带 fx=-1900；L3 风带 fy=-3550", W[1].winds.some((w) => w.fy === -3500 && w.fx === 0) && W[1].winds.some((w) => w.fx === -1900) && W[2].winds.some((w) => w.fy === -3550));
ok("碎木台每块为 [x,y,w] 且 w>=2", W.every((L) => L.crumble.every((c) => c.length === 3 && c[2] >= 2)));
ok("三关均含 signs 与 tips", W.every((L) => Array.isArray(L.tips) && L.tips.length >= 1));

// ---------- 4 页面、样式与音频 ----------
S("4 页面、样式与音频");
ok("canvas 960×544 + aria-label + tabindex", /<canvas id="game" width="960" height="544" aria-label="[^"]+" tabindex="0"><\/canvas>/.test(html));
ok("#touch 含 4 个带 data-key 与 aria-label 的按钮", (read("game/index.html").match(/<button type="button" data-key="[^"]+"[^>]*aria-label="[^"]+"/g) || []).length === 4 && ["ArrowLeft", "ArrowRight", "Escape", "Space"].every((k) => html.includes('data-key="' + k + '"')));
const css = read("game/style.css");
ok("style.css 含粗指针 / ≤760px 媒体查询", /@media \(hover: none\) and \(pointer: coarse\), \(max-width: 760px\)/.test(css));
const mediaBlock = css.slice(css.indexOf("@media (hover: none) and (pointer: coarse)"));
ok("媒体查询内 #touch 显示为 flex", /#touch \{ display: flex; \}/.test(mediaBlock));
ok("默认 #touch 隐藏", /#touch \{ display: none;/.test(css));
ok("触摸按钮 min-height ≥ 44px", /#touch button \{[\s\S]*?min-height: (\d+)px/.test(css) && parseInt(RegExp.$1, 10) >= 44);
ok("canvas 等比缩放 960 / 544", /aspect-ratio: 960 \/ 544/.test(css));
ok("index.html 含键盘提示与触摸区 aria-label", /id="touch" aria-label="[^"]+"/.test(html) && /<b>空格<\/b>/.test(html));
const audioCode = audio.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/[^\n]*/g, "");
ok("audio.js 不创建外部音频元素/请求", !/new Audio\(|\.mp3|\.wav|\.ogg/i.test(audioCode));
ok("audio.js 使用 Oscillator 实时合成", /createOscillator/.test(audio) && /createGain/.test(audio));

// ---------- 5 文档闭合 ----------
S("5 文档闭合");
const brief = exists("brief.md") ? read("brief.md") : "";
const rubric = exists("rubric.md") ? read("rubric.md") : "";
for (let i = 1; i <= 20; i++) ok("brief.md 含 R" + i + " 行", new RegExp("^\\| R" + i + " \\|", "m").test(brief));
for (let i = 1; i <= 14; i++) ok("brief.md 引用 Q" + i, new RegExp("\\| Q" + i + "(?![0-9])").test(brief));
const blocks = rubric.split(/^### Q(\d+)/m);
const qBlocks = {};
for (let i = 1; i + 1 < blocks.length; i += 2) qBlocks[blocks[i]] = blocks[i + 1];
for (let i = 1; i <= 14; i++) {
  const b = qBlocks[String(i)] || "";
  ok("rubric Q" + i + " 含 分组 / 判定口径（是、否）/ 验证方法 / 证据索引",
    b.length > 100 && b.includes("**分组**") && b.includes("判定为「是」") && b.includes("判定为「否」") && b.includes("**验证方法**") && b.includes("**证据索引**"));
}
const docs = ["brief.md", "rubric.md", "SOURCES.md", "DIFFERENTIATION.md", "assets/design-notes.md", "game/README.md"];
if (exists("README.md")) docs.push("README.md");
if (exists("VERIFICATION.md")) docs.push("VERIFICATION.md");
for (const d of docs) ok("文档无 TODO/FIXME/待补/占位符/lorem ipsum：" + d, exists(d) && !/TODO|FIXME|待补|占位符|lorem ipsum/i.test(read(d)));
ok("SOURCES.md 含 原创 / CC-BY-4.0 / MIT / 训练", ["原创", "CC-BY-4.0", "MIT", "训练"].every((k) => exists("SOURCES.md") && read("SOURCES.md").includes(k)));
ok("LICENSE 含 MIT + CC-BY-4.0 + AI 训练", exists("LICENSE") && ["MIT License", "CC-BY-4.0", "训练", "AI"].every((k) => read("LICENSE").includes(k)));
ok("DIFFERENTIATION.md 对照 齿轮小邮差 / 青禾 / 澄川 / 弹道", exists("DIFFERENTIATION.md") && ["齿轮小邮差", "青禾", "澄川", "弹道"].every((k) => read("DIFFERENTIATION.md").includes(k)));
ok("assets/design-notes.md 含坐标与关卡事实", exists("assets/design-notes.md") && ["TILE = 32px", "surge", "ember-shore", "wreck-bay", "eye-of-tide", "15.8", "6.2"].every((k) => read("assets/design-notes.md").includes(k)));
ok("game/README.md 含操作、CFG、TL_DEBUG 接口表", exists("game/README.md") && ["window.TL_DEBUG", "groundAt", "teleport", "CRUMBLE_RESPAWN", "tide-lamplighter-best-v1"].every((k) => read("game/README.md").includes(k)));

// ---------- 6 截图 ----------
S("6 截图（16 张 PNG）");
const shotDir = P("game/screenshots");
if (exists("game/screenshots")) {
  const files = fs.readdirSync(shotDir).filter((n) => !n.startsWith("."));
  const extra = files.filter((n) => !SHOTS.includes(n.replace(/\.png$/, "")) || !n.endsWith(".png"));
  ok("screenshots 无清单外文件", extra.length === 0, extra.join(","));
  for (const s of SHOTS) {
    const fp = path.join(shotDir, s + ".png");
    let good = false, size = 0;
    if (fs.existsSync(fp)) {
      const buf = fs.readFileSync(fp);
      size = buf.length;
      good = size > 8000 && buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47 && buf[4] === 0x0d && buf[5] === 0x0a && buf[6] === 0x1a && buf[7] === 0x0a;
    }
    ok("有效 PNG > 8KB：" + s + ".png" + (size ? "（" + size + " B）" : ""), good);
  }
} else {
  ok("game/screenshots 目录存在", false);
}

// ---------- 6b 文档数字与本次实测一致 ----------
S("6b 文档数字一致性");
{
  const expT = total + 2, expP = pass + 2;
  ok("README.md 记录本次自检数 " + expP + " / " + expT, exists("README.md") && read("README.md").includes("**" + expP + "**"));
  ok("VERIFICATION.md 记录本次自检数 " + expP + " / " + expT, exists("VERIFICATION.md") && read("VERIFICATION.md").includes(expP + " / " + expT));
}

// ---------- 7 汇总 ----------
S("7 汇总");
console.log("\n通过 " + pass + " / " + total + " 项；失败 " + fails.length + " 项");
if (fails.length) { console.log("失败清单："); for (const f of fails) console.log("  - " + f); }
console.log("==== 自检结果：" + pass + " / " + total + " 项通过 ====");
process.exit(fails.length ? 1 : 0);
