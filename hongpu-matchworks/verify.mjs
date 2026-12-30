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
const approx = (a, b, eps = 0.05) => Math.abs(a - b) <= eps;

function walk(dir, out = []) {
  for (const name of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, name.name);
    if (name.isDirectory()) walk(full, out);
    else out.push(full);
  }
  return out;
}

// ---------- 1. 交付文件 ----------
console.log("== 1. 交付文件齐全");
const required = [
  "brief.md", "rubric.md", "README.md", "verify.mjs",
  "assets/levels.json", "assets/rules.json", "assets/design-tokens.json",
  "assets/design-spec.md", "assets/brand-logo.svg", "assets/wireframe.svg",
  "game/index.html", "game/styles.css", "game/app.js"
];
for (const f of required) check(exists(f), "缺少文件 " + f);
const gameFiles = fs.readdirSync(abs("game")).sort();
check(gameFiles.join(",") === "app.js,index.html,styles.css", "game/ 应只含 index.html / styles.css / app.js，实际 " + gameFiles.join(","));
const assetFiles = fs.readdirSync(abs("assets")).sort();
const allowedExt = new Set([".json", ".md", ".svg"]);
const badAssets = assetFiles.filter((f) => !allowedExt.has(path.extname(f).toLowerCase()));
check(badAssets.length === 0, "assets/ 只允许文本与 SVG，发现 " + badAssets.join(","));
const allFiles = walk(abs("."));
const deliverableFiles = allFiles.filter((f) => { const rel = path.relative(abs("."), f).split(path.sep).join("/"); return rel.startsWith("assets/") || rel.startsWith("game/"); });
const images = deliverableFiles.filter((f) => /\.(png|jpe?g|webp|gif|bmp|ico|tiff?)$/i.test(f));
check(images.length === 0, "成品与素材目录（assets/、game/）不允许位图文件：" + images.map((f) => path.basename(f)).join(","));

const html = read("game/index.html");
const css = read("game/styles.css");
const app = read("game/app.js");
const brief = read("brief.md");
const rubric = read("rubric.md");
const readme = read("README.md");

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

// ---------- 3. 文档标记与需求轮次 ----------
console.log("== 3. 文档标记与需求轮次");
const forbidden = ["TO" + "DO", "FIX" + "ME", "待" + "补", "占" + "位符", "PEN" + "DING", "未" + "完成"];
for (const doc of ["brief.md", "rubric.md", "README.md", "assets/design-spec.md"]) {
  const text = read(doc);
  for (const w of forbidden) check(!text.includes(w), doc + " 出现禁用词 " + w);
}
check(brief.includes("第一轮") && brief.includes("第二轮"), "brief 应有两轮需求");
for (let i = 1; i <= 12; i++) check(new RegExp("\\bR" + i + "\\b").test(brief), "brief 缺少 R" + i);
check(brief.includes("虹珀棋园") && brief.includes("HONGPU MATCHWORKS"), "brief 应含品牌名");

// ---------- 4. 关卡素材 ----------
console.log("== 4. 关卡数据（12 关）");
const levelsDoc = JSON.parse(read("assets/levels.json"));
const rules = JSON.parse(read("assets/rules.json"));
const tokens = JSON.parse(read("assets/design-tokens.json"));
const levels = levelsDoc.levels;
check(levelsDoc.brand.name === "虹珀棋园", "levels.brand.name 应为 虹珀棋园");
check(Array.isArray(levels) && levels.length === 12, "关卡应为 12 个，实际 " + (levels && levels.length));
const ids = levels.map((l) => l.id);
check(new Set(ids).size === 12, "关卡 id 应唯一");
check(ids.join(",") === Array.from({ length: 12 }, (_, i) => "l" + String(i + 1).padStart(2, "0")).join(","), "关卡 id 应为 l01–l12");
const goalTypes = new Set(["targetScore", "collect", "clear"]);
const seenGoals = new Set();
const seenSeeds = new Set();
const seenColors = new Set();
let stoneLevels = 0;
for (const lv of levels) {
  check(typeof lv.name === "string" && lv.name.length >= 2, lv.id + " 缺少 name");
  check(typeof lv.description === "string" && lv.description.length >= 10, lv.id + " 缺少说明");
  check(Number.isInteger(lv.seed), lv.id + " seed 应为整数");
  check(lv.seed >= 1 && lv.seed <= 4294967295, lv.id + " seed 应在 LCG 模数范围内");
  seenSeeds.add(lv.seed);
  check(lv.colors >= 5 && lv.colors <= 7, lv.id + " colors 应为 5–7");
  seenColors.add(lv.colors);
  check(Number.isInteger(lv.moves) && lv.moves >= 10 && lv.moves <= 40, lv.id + " moves 应在 10–40");
  check(lv.goal && goalTypes.has(lv.goal.type), lv.id + " goal.type 非法");
  check(Number.isInteger(lv.goal.value) && lv.goal.value > 0, lv.id + " goal.value 应为正整数");
  if (lv.goal.type === "collect") check(Number.isInteger(lv.goal.color) && lv.goal.color >= 0 && lv.goal.color < lv.colors, lv.id + " collect 的 color 应在元素范围内");
  seenGoals.add(lv.goal.type);
  check(Array.isArray(lv.stones), lv.id + " stones 应为数组");
  for (const s of lv.stones) {
    check(Number.isInteger(s.r) && Number.isInteger(s.c) && s.r >= 0 && s.r < 8 && s.c >= 0 && s.c < 8, lv.id + " 石头越界");
  }
  if (lv.stones.length) stoneLevels += 1;
  check(typeof lv.difficulty === "string" && lv.difficulty.length > 0, lv.id + " 缺少难度标签");
  check(brief.includes(lv.name), "brief 未提及关卡名 " + lv.name);
}
check(seenGoals.size === 3, "三种目标类型都应出现");
check(seenSeeds.size === 12, "12 关的 seed 应各不相同");
check(seenColors.size >= 3, "元素种类数应有变化（5 / 6 / 7）");
check(stoneLevels >= 3, "至少 3 关带石头障碍");
check(levelsDoc.meta.boardRows === 8 && levelsDoc.meta.boardCols === 8, "meta 棋盘应为 8×8");
check(levelsDoc.elements.length === 7, "应定义 7 种元素");
check(levelsDoc.elements.map((e) => e.index).join(",") === "0,1,2,3,4,5,6", "元素 index 应为 0–6");

// ---------- 5. 规则素材 ----------
console.log("== 5. 规则与手算示例字段");
check(rules.board.rows === 8 && rules.board.cols === 8, "rules.board 应为 8×8");
check(rules.lcg.a === 1664525 && rules.lcg.c === 1013904223 && rules.lcg.m === 4294967296, "rules.lcg 参数应为标准数值");
check(rules.scoring.basePerTile === 10, "rules.scoring.basePerTile 应为 10");
check(rules.scoring.createBonus.line === 30 && rules.scoring.createBonus.bomb === 40 && rules.scoring.createBonus.rainbow === 50, "特殊块生成奖励应为 30 / 40 / 50");
check(rules.scoring.triggerBonus.line === 25 && rules.scoring.triggerBonus.bomb === 35 && rules.scoring.triggerBonus.rainbow === 45, "特殊块引爆奖励应为 25 / 35 / 45");
check(rules.tiles.lineH === "10 + color：横向直线块，被消除时引爆整行" && rules.tiles.lineV.indexOf("20 + color") === 0 && rules.tiles.bomb.indexOf("30 + color") === 0 && rules.tiles.rainbow.indexOf("40") === 0, "特殊块编码应为 10 / 20 / 30 / 40");
for (const k of ["generation", "matching", "swap", "scoring", "gravity", "specials", "reshuffle", "goals", "status"]) {
  check(rules[k] && typeof rules[k] === "object", "rules 缺少小节 " + k);
}
check(rules.handCalc && rules.handCalc.expected && Array.isArray(rules.handCalc.steps) && rules.handCalc.steps.length >= 4, "rules 应有 handCalc 手算示例");
check(rules.specialCases && rules.specialCases.line4 && rules.specialCases.rainbow5 && rules.specialCases.bombLT && rules.specialCases.rainbowSwap, "rules 应有四组 specialCases");
check(rules.sampleSequence && rules.sampleSequence.levelId === "l01" && Array.isArray(rules.sampleSequence.swaps) && rules.sampleSequence.expected, "rules 应有 sampleSequence");

// ---------- 6. 成品常量一致 ----------
console.log("== 6. 成品常量与 assets 一致");
const api = require(abs("game/app.js"));
check(JSON.stringify(api.ASSET_LEVELS) === JSON.stringify(levelsDoc), "app.js 的 ASSET_LEVELS 应与 assets/levels.json 深比较相等");
check(JSON.stringify(api.ASSET_RULES) === JSON.stringify(rules), "app.js 的 ASSET_RULES 应与 assets/rules.json 深比较相等");
check(JSON.stringify(api.ASSET_TOKENS) === JSON.stringify(tokens), "app.js 的 ASSET_TOKENS 应与 assets/design-tokens.json 深比较相等");
check(api.ROWS === 8 && api.COLS === 8, "引擎 BOARD 应为 8×8");
check(api.SCORE.basePerTile === 10, "引擎基础分应为 10");

// ---------- 7. 引擎复算 ----------
console.log("== 7. 引擎复算（手算示例 / 特殊块 / 操作序列）");
function probeGame(rows, seed, moves, colors) {
  const cells = rows.map((row) => row.split("").map((ch) => (ch === "R" ? 40 : ch === "#" ? -2 : Number(ch))));
  return {
    levelId: "probe", colors: colors || 5, cells, stoneList: [], rng: api.makeRng(seed),
    score: 0, movesLeft: moves, cleared: 0, collected: new Array(colors || 5).fill(0),
    maxChain: 0, currentChain: 0, reshuffles: 0, specialsMade: 0, status: "playing"
  };
}
function probeLevel(moves, colors) {
  return { id: "probe", name: "probe", description: "", colors: colors || 5, moves, seed: 1, goal: { type: "targetScore", value: 999999 }, stones: [], difficulty: "probe" };
}
function pairInBounds(cells, r, c) {
  return r >= 0 && r < 8 && c >= 0 && c < 8 && cells[r][c] !== api.STONE && cells[r][c] !== api.EMPTY;
}

// handCalc
const hc = rules.handCalc;
check(api.findMatches(hc.rows.map((r) => r.split("").map(Number))).length === 0, "handCalc 初始棋盘不应有三连");
const hg = probeGame(hc.rows, hc.seed, hc.moves, hc.colors);
const hr = api.trySwap(hg, probeLevel(hc.moves, hc.colors), hc.swap.r1, hc.swap.c1, hc.swap.r2, hc.swap.c2);
check(hr.ok === hc.expected.ok, "handCalc 交换应有效");
check(hg.score === hc.expected.score, "handCalc 得分应为 " + hc.expected.score + "，实际 " + hg.score);
check(hg.movesLeft === hc.expected.movesLeft, "handCalc 剩余步数应为 " + hc.expected.movesLeft + "，实际 " + hg.movesLeft);
check(hg.cleared === hc.expected.cleared, "handCalc 已消除应为 " + hc.expected.cleared + "，实际 " + hg.cleared);
check(hg.maxChain === hc.expected.maxChain, "handCalc 最大连击应为 " + hc.expected.maxChain);
check(JSON.stringify(hg.collected) === JSON.stringify(hc.expected.collected), "handCalc collected 应为 " + JSON.stringify(hc.expected.collected) + "，实际 " + JSON.stringify(hg.collected));
check(hg.rng.state === hc.expected.rngState, "handCalc 结束 LCG 状态应为 " + hc.expected.rngState + "，实际 " + hg.rng.state);
check(api.boardToString(hg.cells) === hc.expected.board, "handCalc 最终棋盘应与 expected.board 一致，实际 " + api.boardToString(hg.cells));

// specialCases
const sc = rules.specialCases;
const s1 = probeGame(sc.line4.rows, 99, 15);
const r1 = api.trySwap(s1, probeLevel(15), sc.line4.swap[0], sc.line4.swap[1], sc.line4.swap[2], sc.line4.swap[3]);
check(r1.ok, "line4 交换应有效");
check(r1.chains[0].created && r1.chains[0].created.kind === sc.line4.expected.createdKind, "line4 应生成 " + sc.line4.expected.createdKind);
check(r1.chains[0].created.kind === "lineH" && r1.chains[0].created.tile === sc.line4.expected.createdTile, "line4 生成块编码应为 " + sc.line4.expected.createdTile);
check(r1.chains[0].created.index === sc.line4.expected.createdIndex, "line4 生成位置应为索引 " + sc.line4.expected.createdIndex);
check(r1.chains[0].gained === sc.line4.expected.chain1Gained && r1.chains[0].cleared === sc.line4.expected.chain1Cleared, "line4 第 1 环应得 70 分并清 4 格，实际 " + r1.chains[0].gained + " / " + r1.chains[0].cleared);
const s2 = probeGame(sc.rainbow5.rows, 99, 15);
const r2 = api.trySwap(s2, probeLevel(15), sc.rainbow5.swap[0], sc.rainbow5.swap[1], sc.rainbow5.swap[2], sc.rainbow5.swap[3]);
check(r2.ok && r2.chains[0].created && r2.chains[0].created.kind === "rainbow", "rainbow5 应生成万能块");
check(r2.chains[0].created.tile === sc.rainbow5.expected.createdTile && r2.chains[0].created.index === sc.rainbow5.expected.createdIndex, "rainbow5 生成位置与编码应为 40 / 28");
check(r2.chains[0].gained === sc.rainbow5.expected.chain1Gained && r2.chains[0].cleared === sc.rainbow5.expected.chain1Cleared, "rainbow5 第 1 环应得 100 分并清 5 格");
const s3 = probeGame(sc.bombLT.rows, 99, 15);
const r3 = api.trySwap(s3, probeLevel(15), sc.bombLT.swap[0], sc.bombLT.swap[1], sc.bombLT.swap[2], sc.bombLT.swap[3]);
check(r3.ok && r3.chains[0].created && r3.chains[0].created.kind === "bomb", "bombLT 应生成爆炸块");
check(r3.chains[0].created.tile === sc.bombLT.expected.createdTile && r3.chains[0].created.index === sc.bombLT.expected.createdIndex, "bombLT 生成位置与编码应为 31 / 27");
check(r3.chains[0].gained === sc.bombLT.expected.chain1Gained && r3.chains[0].cleared === sc.bombLT.expected.chain1Cleared, "bombLT 第 1 环应得 90 分并清 5 格");
const s4 = probeGame(sc.rainbowSwap.rows, 99, 15);
const r4 = api.trySwap(s4, probeLevel(15), sc.rainbowSwap.swap[0], sc.rainbowSwap.swap[1], sc.rainbowSwap.swap[2], sc.rainbowSwap.swap[3]);
check(r4.ok, "rainbowSwap 交换应有效");
check(r4.chains[0].cleared === sc.rainbowSwap.expected.chain1Cleared && r4.chains[0].gained === sc.rainbowSwap.expected.chain1Gained, "rainbowSwap 第 1 环应清 15 格得 150 分");
check(r4.chains.length === sc.rainbowSwap.expected.chainCount && r4.scoreGained === sc.rainbowSwap.expected.totalGained, "rainbowSwap 应为 2 环合计 210 分，实际 " + r4.chains.length + " 环 / " + r4.scoreGained);

// sampleSequence
const ss = rules.sampleSequence;
const lv1 = levels.find((l) => l.id === ss.levelId);
const game1 = api.createGame(lv1);
let allOk = true;
for (const sw of ss.swaps) {
  const res = api.trySwap(game1, lv1, sw[0], sw[1], sw[2], sw[3]);
  if (!res.ok) { allOk = false; break; }
}
check(allOk, "sampleSequence 每一步交换都应有效");
check(game1.score === ss.expected.score, "sampleSequence 最终分数应为 " + ss.expected.score + "，实际 " + game1.score);
check(game1.movesLeft === ss.expected.movesLeft, "sampleSequence 剩余步数应为 " + ss.expected.movesLeft + "，实际 " + game1.movesLeft);
check(game1.cleared === ss.expected.cleared, "sampleSequence 已消除应为 " + ss.expected.cleared + "，实际 " + game1.cleared);
check(game1.maxChain === ss.expected.maxChain, "sampleSequence 最大连击应为 " + ss.expected.maxChain + "，实际 " + game1.maxChain);
check(JSON.stringify(game1.collected) === JSON.stringify(ss.expected.collected), "sampleSequence collected 应为 " + JSON.stringify(ss.expected.collected));
check(game1.specialsMade === ss.expected.specialsMade && game1.reshuffles === ss.expected.reshuffles, "sampleSequence 特殊块数与重排数应为 1 / 0");
check(game1.status === ss.expected.status, "sampleSequence 状态应为 " + ss.expected.status + "，实际 " + game1.status);
check(api.boardToString(game1.cells) === ss.expected.board, "sampleSequence 最终棋盘应与 expected.board 一致");

// 每关初始棋盘
for (const lv of levels) {
  const g = api.createGame(lv);
  check(g.boardOk === true, lv.id + " 初始棋盘应满足无三连且有可行交换");
  check(api.findMatches(g.cells).length === 0, lv.id + " 初始棋盘不应有现成三连");
  const mv = api.findMove(g.cells);
  check(!!mv, lv.id + " 初始棋盘应至少有一个可行交换");
  if (mv) {
    check(pairInBounds(g.cells, mv.r1, mv.c1) && pairInBounds(g.cells, mv.r2, mv.c2), lv.id + " 提示交换不应落在石头或空格上");
    check(Math.abs(mv.r1 - mv.r2) + Math.abs(mv.c1 - mv.c2) === 1, lv.id + " 提示交换应正交相邻");
  }
  const g2 = api.createGame(lv);
  check(api.boardToString(g.cells) === api.boardToString(g2.cells), lv.id + " 两次生成棋盘应逐格相等（确定性）");
  check(g.movesLeft === lv.moves && g.score === 0 && g.cleared === 0 && g.collected.every((v) => v === 0), lv.id + " 初始分数 / 步数 / 计数应为零态");
}

// 无效交换
const gBad = api.createGame(levels[0]);
const before = api.boardToString(gBad.cells);
const badMoves = api.findMove(gBad.cells);
let badTried = false;
for (let r = 0; r < 8 && !badTried; r++) {
  for (let c = 0; c < 7 && !badTried; c++) {
    const isHint = badMoves && badMoves.r1 === r && badMoves.c1 === c && badMoves.r2 === r && badMoves.c2 === c + 1;
    if (isHint) continue;
    if (gBad.cells[r][c] === api.STONE || gBad.cells[r][c + 1] === api.STONE) continue;
    const res = api.trySwap(gBad, levels[0], r, c, r, c + 1);
    if (!res.ok && res.reason === "no-match") {
      badTried = true;
      check(gBad.movesLeft === levels[0].moves, "无效交换不应扣步数");
      check(api.boardToString(gBad.cells) === before, "无效交换应把棋盘原样换回");
    } else if (res.ok) {
      // 该交换其实是有效的，换下一个候选
      gBad.cells = gBad.cells;
    }
  }
}
check(badTried, "应能找到一个无效交换用于验证换回逻辑");
const gAdj = api.createGame(levels[0]);
const notAdj = api.trySwap(gAdj, levels[0], 0, 0, 0, 2);
check(!notAdj.ok && notAdj.reason === "not-adjacent", "非相邻交换应返回 not-adjacent");
const gDiag = api.trySwap(gAdj, levels[0], 0, 0, 1, 1);
check(!gDiag.ok && gDiag.reason === "not-adjacent", "对角交换应返回 not-adjacent");

// 石头不可交换
const lvStone = levels.find((l) => l.stones.length > 0);
const gStone = api.createGame(lvStone);
const st = lvStone.stones[0];
const neighbor = st.c > 0 ? { r: st.r, c: st.c - 1 } : { r: st.r, c: st.c + 1 };
const stoneRes = api.trySwap(gStone, lvStone, st.r, st.c, neighbor.r, neighbor.c);
check(!stoneRes.ok && stoneRes.reason === "stone", "石头格交换应返回 stone");

// 目标进度三类
const gp1 = api.goalProgress(api.createGame(levels.find((l) => l.id === "l01")), levels.find((l) => l.id === "l01"));
check(gp1.cur === 0 && gp1.target === 1000 && gp1.done === false, "l01 目标进度初始应为 0 / 1000");
const fakeCollect = { score: 0, cleared: 0, collected: [0, 20, 0, 0, 0] };
check(api.goalProgress(fakeCollect, levels.find((l) => l.id === "l02")).done === true, "l02 收集 20 颗潮蓝应判定达成");
check(api.goalProgress({ score: 0, cleared: 64, collected: [] }, levels.find((l) => l.id === "l03")).done === false, "l03 消除 64 格不应达成");
check(api.goalProgress({ score: 0, cleared: 65, collected: [] }, levels.find((l) => l.id === "l03")).done === true, "l03 消除 65 格应达成");
const loseLv = { id: "probe-lose", name: "p", description: "", colors: 5, moves: 1, seed: 11001, goal: { type: "targetScore", value: 999999 }, stones: [], difficulty: "p" };
const loseGame = api.createGame(loseLv);
const lm = api.findMove(loseGame.cells);
const lres = api.trySwap(loseGame, loseLv, lm.r1, lm.c1, lm.r2, lm.c2);
check(lres.ok && loseGame.status === "lost" && loseGame.movesLeft === 0, "步数用尽未达成时状态应为 lost，实际 " + loseGame.status);
const blocked = api.trySwap(loseGame, loseLv, lm.r1, lm.c1, lm.r2, lm.c2);
check(!blocked.ok && blocked.reason === "not-playing", "lost 状态下不应再接受交换");
const wonGoal = { id: "probe", name: "p", description: "", colors: 5, moves: 1, seed: 3, goal: { type: "targetScore", value: 10 }, stones: [], difficulty: "p" };
const wonGame = api.createGame(wonGoal);
const wm = api.findMove(wonGame.cells);
const wres = api.trySwap(wonGame, wonGoal, wm.r1, wm.c1, wm.r2, wm.c2);
check(wres.ok && wonGame.status === "won", "目标达成后状态应为 won（优先于步数用尽）");

// ---------- 8. 设计变量与 CSS ----------
console.log("== 8. 设计变量 / CSS 一致性与对比度");
const cssVarMap = {
  bg: "--c-bg", surface: "--c-surface", surface2: "--c-surface2", ink: "--c-ink", muted: "--c-muted",
  line: "--c-line", accent: "--c-accent", accentInk: "--c-accent-ink", accent2: "--c-accent-2",
  accent2Ink: "--c-accent-2-ink", ok: "--c-ok", warn: "--c-warn", cool: "--c-cool"
};
const darkStart = css.indexOf('[data-theme="dark"]');
const rootCss = css.slice(0, darkStart);
const darkCss = css.slice(darkStart, css.indexOf("*, *::before"));
for (const key of Object.keys(cssVarMap)) {
  const v = cssVarMap[key];
  check(new RegExp(v + ":\\s*" + tokens.light[key] + ";", "i").test(rootCss), "CSS 浅色 " + v + " 应为 " + tokens.light[key]);
  check(new RegExp(v + ":\\s*" + tokens.dark[key] + ";", "i").test(darkCss), "CSS 深色 " + v + " 应为 " + tokens.dark[key]);
}
check(Object.keys(tokens.light).length >= 12 && Object.keys(tokens.dark).length >= 12, "tokens 浅 / 深应各有 ≥ 12 个语义色");
check(tokens.elements.length === 7, "tokens 应含 7 种元素配色");
for (const el of tokens.elements) {
  for (const themeName of ["light", "dark"]) {
    check(new RegExp("--el-" + el.index + "-bg:\\s*" + el[themeName].bg + ";", "i").test(themeName === "light" ? rootCss : darkCss), "CSS " + themeName + " --el-" + el.index + "-bg 应为 " + el[themeName].bg);
    check(new RegExp("--el-" + el.index + "-ink:\\s*" + el[themeName].glyph + ";", "i").test(themeName === "light" ? rootCss : darkCss), "CSS " + themeName + " --el-" + el.index + "-ink 应为 " + el[themeName].glyph);
  }
}
check(new RegExp("--radius:\\s*" + tokens.radius + "px;").test(rootCss), "CSS --radius 应为 " + tokens.radius + "px");
check(new RegExp("--radius-sm:\\s*" + tokens.radiusSm + "px;").test(rootCss), "CSS --radius-sm 应为 " + tokens.radiusSm + "px");
check(new RegExp("--wrap:\\s*" + tokens.wrap + "px;").test(rootCss), "CSS --wrap 应为 " + tokens.wrap + "px");
check(new RegExp("--tap:\\s*" + tokens.tap + "px;").test(rootCss), "CSS --tap 应为 " + tokens.tap + "px");
check(new RegExp("--board-max:\\s*" + tokens.board.maxWidth + "px;").test(rootCss), "CSS --board-max 应为 " + tokens.board.maxWidth + "px");
for (const bp of tokens.breakpoints) check(css.includes("max-width: " + bp + "px"), "CSS 缺少断点 " + bp);
check(/\.btn\s*\{[^}]*min-height:\s*var\(--tap\)/.test(css), ".btn 应使用 min-height: var(--tap)");
check(/\.level-btn\s*\{[^}]*min-height:\s*var\(--tap\)/.test(css), ".level-btn 应使用 min-height: var(--tap)");
check(/\.cell\s*\{[^}]*min-height:\s*var\(--tap\)/.test(css), ".cell 应使用 min-height: var(--tap)");
check(css.includes("prefers-reduced-motion: reduce"), "CSS 应有 prefers-reduced-motion 媒体查询");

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
  ["accent", "surface"], ["accent", "surface2"], ["accent2", "surface"],
  ["cool", "surface"], ["cool", "surface2"], ["ok", "surface"], ["ok", "surface2"],
  ["warn", "surface"], ["warn", "surface2"]
];
for (const themeName of ["light", "dark"]) {
  const t = tokens[themeName];
  for (const [fg, bg] of pairs) {
    const ratio = contrast(t[fg], t[bg]);
    check(ratio >= 4.5, themeName + " 主题 " + fg + "/" + bg + " 对比度 " + ratio.toFixed(2) + " 低于 4.5");
    const rec = tokens.contrast[themeName][fg + "/" + bg];
    check(typeof rec === "number" && approx(rec, ratio, 0.05), themeName + " 对比度记录 " + fg + "/" + bg + " 应为 " + ratio + "，记录为 " + rec);
  }
  for (const el of tokens.elements) {
    const rec = contrast(el[themeName].glyph, el[themeName].bg);
    check(rec >= 4.5, themeName + " 元素 " + el.id + " 字形对比度 " + rec.toFixed(2) + " 低于 4.5");
    const list = tokens.elementContrast[themeName];
    const entry = list.find((s) => s.indexOf(el.id + " ") === 0);
    check(!!entry && approx(Number(entry.split(" ")[1]), rec, 0.05), themeName + " 元素对比度记录 " + el.id + " 应为 " + rec);
  }
}

// ---------- 9. 页面结构与无障碍 ----------
console.log("== 9. 页面结构 / 无障碍 / 控件");
check(html.includes('<html lang="zh-CN"'), "html 应有 lang=\"zh-CN\"");
check(html.split("<h1").length - 1 === 1, "页面应有且仅有一个 h1");
check((html.match(/<h1[^>]*>([^<]+)<\/h1>/) || [])[1] === "交换两颗元素，点亮一整片连珠", "h1 文案应为「交换两颗元素，点亮一整片连珠」");
for (const tag of ["<header", "<nav", "<main", "<footer"]) check(html.includes(tag), "缺少地标 " + tag);
check(/class="skip"[^>]*href="#main"/.test(html), "缺少跳到主内容链接");
check(html.includes('role="grid"'), "棋盘容器应有 role=\"grid\"");
check(app.includes('"gridcell"') || app.includes("'gridcell'"), "每格应设置 role=\"gridcell\"");
check(html.includes('aria-live="polite"'), "统计区应有 aria-live");
check(html.includes('role="status"'), "状态条应有 role=\"status\"");
check(html.includes('id="board-help"') && html.includes('aria-describedby="board-help"'), "棋盘应有文字说明 board-help");
check(/<dialog[^>]*id="help-dialog"/.test(html), "应使用 dialog 元素做玩法说明");
for (const id of ["btn-theme", "btn-help", "btn-help-close", "btn-restart", "btn-restart-2", "btn-new", "btn-hint", "btn-pause", "btn-resume", "btn-prev", "btn-next", "btn-next-2", "pause-overlay", "level-list", "level-count", "level-name", "level-desc", "level-chip", "status-bar", "hero-level", "hero-goal", "hero-moves", "stat-level", "stat-score", "stat-moves", "stat-goal", "stat-cleared", "stat-maxchain", "stat-chain", "stat-reshuffles", "goal-progress", "goal-progress-text", "board"]) {
  check(html.includes('id="' + id + '"'), "HTML 缺少元素 #" + id);
}
const refIds = new Set();
for (const m of app.matchAll(/\$\("([a-z0-9-]+)"\)/g)) refIds.add(m[1]);
for (const id of refIds) check(html.includes('id="' + id + '"'), "app.js 引用了 HTML 中不存在的 #" + id);
check(refIds.size >= 32, "app.js 应引用完整的界面元素集合，实际 " + refIds.size);
for (const sym of ["◆", "●", "▲", "✦", "✹", "❋", "◈", "▩", "↔", "↕", "✸"]) check(html.includes(sym) || app.includes(sym), "缺少元素或特殊块符号 " + sym);
for (const name of levelsDoc.elements.map((e) => e.name)) check(html.includes(name) || app.includes(name), "图例缺少元素名 " + name);

// ---------- 10. app.js 行为要点 ----------
console.log("== 10. app.js 行为要点");
check(app.includes("createGame(state") || app.includes("createGame(level)"), "应有 createGame");
check(app.includes("function trySwap"), "应有 trySwap");
check(app.includes("function findMatches"), "应有 findMatches");
check(app.includes("function findMove"), "应有 findMove");
check(app.includes("function expandSpecials"), "应有 expandSpecials");
check(app.includes("function chooseSpecial"), "应有 chooseSpecial");
check(app.includes("function applyGravityRefill"), "应有 applyGravityRefill");
check(app.includes("reshuffles += 1"), "重排应计数");
check(app.includes("module.exports"), "app.js 应导出引擎供自检复算");
check(app.includes("pointerdown") && app.includes("pointerup"), "应支持指针拖动交换");
check(app.includes("ArrowUp") && app.includes("ArrowDown") && app.includes("ArrowLeft") && app.includes("ArrowRight"), "应支持方向键移动焦点");
check(app.includes('"Escape"'), "应处理 Escape");
check(app.includes("closeHelp") && /focus\(\)/.test(app), "关闭帮助后应归还焦点");
check(app.includes("dataset.theme"), "主题应通过 data-theme（dataset.theme）切换");
check(app.includes("togglePause"), "应有暂停 / 继续逻辑");
check(app.includes("aria-label"), "每格应写入 aria-label");
check(app.includes("showModal") || app.includes('setAttribute("open"'), "帮助弹窗应可打开");
check(app.includes("goalProgress"), "应使用目标进度函数");

// ---------- 11. 禁用项扫描 ----------
console.log("== 11. 禁用项扫描（外链 / 请求 / 存储 / 位图 / eval 等）");
const scanned = [
  ["game/index.html", html], ["game/styles.css", css], ["game/app.js", app],
  ["assets/brand-logo.svg", read("assets/brand-logo.svg")], ["assets/wireframe.svg", read("assets/wireframe.svg")]
];
for (const [name, text] of scanned) {
  const stripped = text.replace(/xmlns="http:\/\/www\.w3\.org\/2000\/svg"/g, "").replace(/xmlns="http:\/\/www\.w3\.org\/1999\/xlink"/g, "");
  check(!/https?:\/\//i.test(stripped), name + " 不应出现 http(s):// 引用");
  check(!/\b(fetch|XMLHttpRequest)\b/.test(stripped), name + " 不应使用 fetch / XMLHttpRequest");
  check(!/localStorage|sessionStorage|indexedDB/.test(stripped), name + " 不应使用本地存储");
  check(!/\beval\s*\(|new Function|document\.write/.test(stripped), name + " 不应使用 eval / new Function / document.write");
  check(!/Math\.random|Date\.now/.test(stripped), name + " 不应使用 Math.random / Date.now");
}
check(!/\sstyle\s*=/.test(html), "index.html 不应出现内联 style 属性");
check(!/<style[\s>]/i.test(html), "index.html 不应出现 <style> 块");
check(!/<img\b|<canvas\b/i.test(html), "index.html 不应使用 <img> 或 <canvas>");
check(!/url\(/.test(css), "styles.css 不应引用 url()");
check(!/<style[\s>]/i.test(app), "app.js 不应写入 <style> 块");
check(/<svg[\s\S]*viewBox="0 0 300 64"/.test(read("assets/brand-logo.svg")), "brand-logo.svg 应为 300×64 的内联 SVG 标志");
check(/<svg[\s\S]*viewBox="0 0 1440 1060"/.test(read("assets/wireframe.svg")), "wireframe.svg 应为 1440×1060 的线框图");

// ---------- 12. README ----------
console.log("== 12. README 与授权说明");
check(readme.includes("verify.mjs"), "README 应说明自检脚本");
check(/CHECK\s+\d+\/\d+\s+PASS/.test(readme), "README 应记录自检末行结果");
check(readme.includes("MIT") && readme.includes("CC-BY-4.0"), "README 应写明代码 MIT / 素材 CC-BY-4.0");
check(readme.includes("brief.md") && readme.includes("rubric.md") && readme.includes("assets/") && readme.includes("game/"), "README 应列出四部分文件");
check(readme.includes("index.html"), "README 应写明运行入口 game/index.html");

// ---------- 汇总 ----------
console.log("");
const total = passed + failed;
if (failed > 0) {
  console.log("FAILED: " + failed + " / " + total);
  for (const f of fails) console.log(" - " + f);
  process.exit(1);
}
console.log("CHECK " + total + "/" + total + " PASS");
process.exit(0);
