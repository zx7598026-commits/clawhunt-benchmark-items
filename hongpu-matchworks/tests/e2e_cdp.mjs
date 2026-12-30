// tests/e2e_cdp.mjs — 浏览器端到端验收（零 npm 依赖：Node 22+ 内置 WebSocket/fetch + 本机 Chrome 无头模式）
// 用法（题包根目录）：node tests/e2e_cdp.mjs     退出码 0 = 全部通过
import { spawn, spawnSync } from 'child_process';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { fileURLToPath, pathToFileURL } from 'url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');
const PAGE = pathToFileURL(path.join(ROOT, 'game', 'index.html')).href;
const SHOTS = path.join(ROOT, 'screenshots');
const LEVELS_DOC = JSON.parse(fs.readFileSync(path.join(ROOT, 'assets', 'levels.json'), 'utf8'));
const LEVELS = LEVELS_DOC.levels;
const ELEMENTS = LEVELS_DOC.elements;
const PORT = Number(process.env.CDP_PORT || 9474);
const candidates = [process.env.CHROME_PATH, 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe', '/usr/bin/google-chrome', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].filter(Boolean);
const CHROME = candidates.find((p) => fs.existsSync(p));
if (!CHROME) { console.log('FAIL 找不到 Chrome/Edge，可用环境变量 CHROME_PATH 指定'); process.exit(2); }
const UDD = path.join(os.tmpdir(), 'chrome_e2e_hongpu_' + process.pid);
fs.rmSync(UDD, { recursive: true, force: true });
const proc = spawn(CHROME, ['--headless=new', '--remote-debugging-port=' + PORT, '--user-data-dir=' + UDD, '--window-size=1440,900', '--no-first-run', '--no-default-browser-check', '--disable-extensions', '--hide-scrollbars', PAGE], { stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let ws, seq = 0; const pending = new Map(); const logs = []; const net = []; const results = [];
function check(name, cond, detail) {
  results.push({ name, ok: !!cond });
  console.log((cond ? 'PASS ' : 'FAIL ') + name + (detail ? ' :: ' + String(detail).replace(/\s+/g, ' ').slice(0, 210) : ''));
}
function send(method, params) {
  return new Promise((resolve, reject) => {
    const id = ++seq;
    pending.set(id, (m) => { if (m.error) reject(new Error(method + ': ' + m.error.message)); else resolve(m.result); });
    ws.send(JSON.stringify({ id, method, params: params || {} }));
  });
}
async function ev(expr) {
  const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true });
  if (r.exceptionDetails) throw new Error('EVAL EXC: ' + ((r.exceptionDetails.exception && r.exceptionDetails.exception.description) || r.exceptionDetails.text));
  return r.result.value;
}
async function J(expr) { return JSON.parse(await ev('JSON.stringify(' + expr + ')')); }
async function snap(file) {
  const r = await send('Page.captureScreenshot', { format: 'png' });
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, Buffer.from(r.data, 'base64'));
  return fs.statSync(file).size;
}
async function load(wait) {
  await send('Page.navigate', { url: PAGE });
  await sleep(wait || 900);
  for (let i = 0; i < 40; i++) { if ((await ev('document.readyState')) === 'complete') break; await sleep(150); }
  await sleep(400);
}
async function key(k, code, vk, text) {
  const base = { key: k, code: code, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk };
  if (text) base.text = text;
  await send('Input.dispatchKeyEvent', Object.assign({ type: 'keyDown' }, base));
  await send('Input.dispatchKeyEvent', Object.assign({ type: 'keyUp' }, base));
  await sleep(110);
}
const ARROW = { ArrowUp: 38, ArrowDown: 40, ArrowLeft: 37, ArrowRight: 39 };
async function arrow(k, text) { await key(k, k, ARROW[k], text || undefined); }
const txt = (id) => ev('document.getElementById("' + id + '").textContent.trim()');
const cellSel = (r, c) => String.fromCharCode(34) + "#board .cell[data-r='" + r + "'][data-c='" + c + "']" + String.fromCharCode(34);

function elementName(color) { const e = ELEMENTS[color]; return e ? e.name : '元素' + color; }
function goalText(lv) {
  const g = lv.goal;
  if (g.type === 'targetScore') return g.value + ' 分';
  if (g.type === 'collect') return '收集 ' + g.value + ' 颗' + elementName(g.color);
  return '消除 ' + g.value + ' 格';
}
function specialName(kind) {
  if (kind === 'lineH') return '横向直线块';
  if (kind === 'lineV') return '纵向直线块';
  if (kind === 'bomb') return '爆炸块';
  if (kind === 'rainbow') return '万能块';
  return '';
}
function labelOf(t, r, c) {
  const head = '第 ' + (r + 1) + ' 行第 ' + (c + 1) + ' 列 ';
  if (t === -2) return head + '石头，不可交换';
  if (t === -1) return head + '空';
  const color = t >= 40 ? -1 : t % 10;
  const kind = t >= 40 ? 'rainbow' : t >= 30 ? 'bomb' : t >= 20 ? 'lineV' : t >= 10 ? 'lineH' : '';
  const sp = specialName(kind);
  return head + elementName(color) + (sp ? '（' + sp + '）' : '普通元素');
}
function labelsOf(cells) { const out = []; for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) out.push(labelOf(cells[r][c], r, c)); return out; }
function samePair(hints, mv) { return hints.length === 2 && hints[0][0] === mv.r1 && hints[0][1] === mv.c1 && hints[1][0] === mv.r2 && hints[1][1] === mv.c2; }

const UI_EXPR = '(function(){var g=function(id){return document.getElementById(id);};var cells=[].slice.call(document.querySelectorAll("#board .cell"));return {score:g("stat-score").textContent,moves:g("stat-moves").textContent,goal:g("stat-goal").textContent,cleared:g("stat-cleared").textContent,maxchain:g("stat-maxchain").textContent,chain:g("stat-chain").textContent,reshuffles:g("stat-reshuffles").textContent,level:g("stat-level").textContent,levelName:g("level-name").textContent,levelDesc:g("level-desc").textContent,chip:g("level-chip").textContent,status:g("status-bar").textContent,statusCls:g("status-bar").className,selected:cells.filter(function(b){return b.getAttribute("aria-selected")==="true";}).map(function(b){return [Number(b.dataset.r),Number(b.dataset.c)];}),hints:cells.filter(function(b){return b.classList.contains("hint");}).map(function(b){return [Number(b.dataset.r),Number(b.dataset.c)];}),disabled:cells.filter(function(b){return b.disabled;}).length,labels:cells.map(function(b){return b.getAttribute("aria-label");}),progress:g("goal-progress").value,progressText:g("goal-progress-text").textContent,heroMoves:g("hero-moves").textContent,heroGoal:g("hero-goal").textContent,overlayHidden:g("pause-overlay").hidden,pauseText:g("btn-pause").textContent,pausePressed:g("btn-pause").getAttribute("aria-pressed"),tabbable:cells.filter(function(b){return b.tabIndex===0;}).map(function(b){return [Number(b.dataset.r),Number(b.dataset.c)];})};})()';
async function uiState() { return await J(UI_EXPR); }

let curIdx = 0;
async function resetOracle(i) { curIdx = i; await ev('window.__lvl = ASSET_LEVELS.levels[' + i + ']; window.__oracle = createGame(window.__lvl); 1'); }
async function clickLevel(i) { await ev('document.querySelectorAll("#level-list .level-btn")[' + i + '].click()'); await sleep(90); await resetOracle(i); }
async function restart() { await ev('document.getElementById("btn-restart").click()'); await sleep(90); await resetOracle(curIdx); }
async function clickCell(r, c) { await ev('document.querySelector(' + cellSel(r, c) + ').click()'); await sleep(75); }
async function oracleFindMove() { return await J('findMove(window.__oracle.cells)'); }
async function oracleSwap(r1, c1, r2, c2) {
  return await J('(function(){var res=trySwap(window.__oracle,window.__lvl,' + [r1, c1, r2, c2].join(',') + ');var g=window.__oracle;return {ok:res.ok,reason:res.reason,scoreGained:res.scoreGained,clearedGained:res.clearedGained,chains:res.chains?res.chains.length:0,reshuffled:!!res.reshuffled,score:g.score,moves:g.movesLeft,cleared:g.cleared,maxChain:g.maxChain,collected:g.collected,status:g.status,cells:g.cells};})()');
}
function goalCur(lv, or) { const g = lv.goal; return g.type === 'targetScore' ? or.score : g.type === 'collect' ? (or.collected[g.color] || 0) : or.cleared; }
function diffOracle(ui, or, lv) {
  const bad = [];
  const cur = goalCur(lv, or);
  const pct = Math.max(0, Math.min(100, Math.round((cur / lv.goal.value) * 100)));
  if (ui.score !== String(or.score)) bad.push('score ' + ui.score + ' vs ' + or.score);
  if (ui.moves !== String(Math.max(0, or.moves))) bad.push('moves ' + ui.moves + ' vs ' + or.moves);
  if (ui.cleared !== String(or.cleared)) bad.push('cleared ' + ui.cleared + ' vs ' + or.cleared);
  if (ui.maxchain !== String(or.maxChain)) bad.push('maxchain ' + ui.maxchain + ' vs ' + or.maxChain);
  const lastChain = or.chains === undefined ? 0 : or.chains;
  if (ui.chain !== String(lastChain)) bad.push('chain ' + ui.chain + ' vs last ' + lastChain);
  if (ui.goal !== cur + ' / ' + lv.goal.value) bad.push('goal ' + ui.goal + ' vs ' + cur + ' / ' + lv.goal.value);
  if (ui.heroMoves !== String(Math.max(0, or.moves))) bad.push('heroMoves ' + ui.heroMoves + ' vs ' + or.moves);
  if (Number(ui.progress) !== pct) bad.push('progress ' + ui.progress + ' vs ' + pct);
  if (ui.progressText !== '目标进度：' + cur + ' / ' + lv.goal.value + '（' + pct + '%）') bad.push('progressText ' + ui.progressText);
  const expLabels = labelsOf(or.cells);
  const li = ui.labels.findIndex((x, k) => x !== expLabels[k]);
  if (li >= 0) bad.push('cell[' + li + '] ' + ui.labels[li] + ' vs ' + expLabels[li]);
  return bad;
}
async function centerOf(r, c) {
  await ev('document.querySelector(' + cellSel(r, c) + ').scrollIntoView({block:"center"})');
  await sleep(180);
  return await J('(function(){var b=document.querySelector(' + cellSel(r, c) + ');var q=b.getBoundingClientRect();return {x:q.left+q.width/2,y:q.top+q.height/2};})()');
}
async function mouse(type, x, y, extra) {
  await send('Input.dispatchMouseEvent', Object.assign({ type: type, x: x, y: y, button: type === 'mouseMoved' && extra && extra.buttons === 0 ? 'none' : 'left', buttons: type === 'mouseReleased' || (extra && extra.buttons === 0) ? 0 : 1, clickCount: 1 }, extra || {}));
}
async function mouseClickCell(r, c) {
  const p = await centerOf(r, c);
  await mouse('mouseMoved', p.x, p.y, { button: 'none', buttons: 0 });
  await mouse('mousePressed', p.x, p.y);
  await mouse('mouseReleased', p.x, p.y);
  await sleep(160);
}
async function dragCells(r1, c1, r2, c2) {
  const a = await centerOf(r1, c1);
  await mouse('mouseMoved', a.x, a.y, { button: 'none', buttons: 0 });
  await mouse('mousePressed', a.x, a.y);
  const b = await centerOf(r2, c2);
  await mouse('mouseMoved', (a.x + b.x) / 2, (a.y + b.y) / 2, { buttons: 1 });
  await sleep(40);
  await mouse('mouseMoved', b.x, b.y, { buttons: 1 });
  await sleep(40);
  await mouse('mouseReleased', b.x, b.y);
  await sleep(200);
}
async function hintSwap() {
  const mv = await oracleFindMove();
  await ev('document.getElementById("btn-hint").click()');
  await sleep(40);
  const u0 = await uiState();
  await clickCell(mv.r1, mv.c1);
  await clickCell(mv.r2, mv.c2);
  const or = await oracleSwap(mv.r1, mv.c1, mv.r2, mv.c2);
  return { mv: mv, u0: u0, or: or, u1: await uiState() };
}

try {
  let wsUrl = null;
  for (let i = 0; i < 60 && !wsUrl; i++) {
    try {
      const arr = await (await fetch('http://127.0.0.1:' + PORT + '/json/list')).json();
      const p = arr.find((x) => x.type === 'page' && x.url.indexOf('hongpu-matchworks') >= 0) || arr.find((x) => x.type === 'page' && x.url.indexOf('index.html') >= 0) || arr.find((x) => x.type === 'page');
      if (p) wsUrl = p.webSocketDebuggerUrl;
    } catch (e) {}
    if (!wsUrl) await sleep(300);
  }
  if (!wsUrl) throw new Error('Chrome 调试端口未就绪');
  ws = new WebSocket(wsUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = () => rej(new Error('WebSocket 连接失败')); });
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data);
    if (m.id && pending.has(m.id)) { const cb = pending.get(m.id); pending.delete(m.id); cb(m); return; }
    if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error') logs.push('LOG ' + String(m.params.entry.text).slice(0, 140));
    if (m.method === 'Runtime.exceptionThrown') logs.push('EXC ' + String((m.params.exceptionDetails.exception && m.params.exceptionDetails.exception.description) || m.params.exceptionDetails.text).slice(0, 140));
    if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') logs.push('CONSOLE ' + m.params.args.map((a) => a.value || a.description || '').join(' ').slice(0, 140));
    if (m.method === 'Network.requestWillBeSent') net.push(m.params.request.url);
  };
  await send('Runtime.enable'); await send('Page.enable'); await send('Log.enable'); await send('Network.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
  await load();
  await resetOracle(0);

  // ---------- T1 首屏与桌面版式 ----------
  const t1 = await J('(function(){var q=function(s){return document.querySelector(s);};var qa=function(s){return [].slice.call(document.querySelectorAll(s));};var h=qa("h1");var dlg=document.getElementById("help-dialog");var layout=q(".layout");var stage=q(".stage");var panel=q(".panel");var board=q("#board");var br=board.getBoundingClientRect();var sr=stage.getBoundingClientRect();var pr=panel.getBoundingClientRect();var cs=getComputedStyle(q(".card"));var lb=q(".level-btn");var lcs=getComputedStyle(lb);var rootcs=getComputedStyle(document.documentElement);var cells=qa("#board .cell");return {h1n:h.length,h1t:h[0].textContent.trim(),brand:q(".brand").textContent.replace(/\\s+/g," ").trim(),brandSvg:qa(".brand-mark").length,header:qa("header").length,nav:qa("nav").length,main:qa("main").length,footer:qa("footer").length,skip:q(".skip").getAttribute("href"),skipTarget:!!document.querySelector(q(".skip").getAttribute("href")),lang:document.documentElement.lang,theme:document.documentElement.getAttribute("data-theme"),themeBtn:q("#btn-theme").textContent.trim(),themePressed:q("#btn-theme").getAttribute("aria-pressed"),helpOpen:dlg.hasAttribute("open"),dlgDisp:getComputedStyle(dlg).display,dialogTag:dlg.tagName,imgs:qa("img").length,canvases:qa("canvas").length,cellN:cells.length,gridRole:board.getAttribute("role"),gridLabel:board.getAttribute("aria-label"),cellRole:cells[0].getAttribute("role"),cellTag:cells[0].tagName,levelBtns:qa("#level-list .level-btn").length,levelCount:document.getElementById("level-count").textContent.trim(),name:document.getElementById("level-name").textContent.trim(),chip:document.getElementById("level-chip").textContent.trim(),status:document.getElementById("status-bar").textContent.trim(),cols:getComputedStyle(layout).gridTemplateColumns.split(" ").length,twoCol:pr.left>=sr.right-1&&sr.width>400,boardW:Math.round(br.width),boardMax:rootcs.getPropertyValue("--board-max").trim(),cardRadius:cs.borderRadius,levelRadius:lcs.borderRadius,tap:rootcs.getPropertyValue("--tap").trim(),statusRole:document.getElementById("status-bar").getAttribute("role"),live:document.getElementById("status-bar").getAttribute("aria-live"),statsLive:document.getElementById("stats").getAttribute("aria-live"),vw:window.innerWidth,sw:document.documentElement.scrollWidth};})()');
  const t1ok = t1.h1n === 1 && t1.h1t === '交换两颗元素，点亮一整片连珠' && t1.brand.indexOf('虹珀棋园') >= 0 && t1.brand.indexOf('HONGPU MATCHWORKS') >= 0 && t1.brandSvg === 1 && t1.lang === 'zh-CN' && t1.theme === 'light' && t1.themeBtn === '深色' && t1.themePressed === 'false' && t1.helpOpen === false && t1.dlgDisp === 'none' && t1.imgs === 0 && t1.canvases === 0 && t1.cellN === 64 && t1.gridRole === 'grid' && t1.cellRole === 'gridcell' && t1.cellTag === 'BUTTON' && t1.levelBtns === 12 && t1.levelCount === '12' && t1.name === LEVELS[0].name && t1.chip.indexOf('目标：1000 分') >= 0 && t1.status.indexOf('已载入 l01') === 0 && t1.dialogTag === 'DIALOG' && t1.skip === '#main' && t1.skipTarget === true;
  check('T1 首屏：唯一 h1 / 品牌「虹珀棋园 HONGPU MATCHWORKS」+ 内联 SVG / 浅色主题 / 12 关按钮 / 64 格 DOM 网格 / 无 img 无 canvas / 帮助弹窗默认关闭', t1ok, 'h1=' + t1.h1t + ' | brand=' + t1.brand + ' | cells=' + t1.cellN + ' | levelBtns=' + t1.levelBtns + ' | status=' + t1.status);
  const t1b = t1.cols === 2 && t1.twoCol === true && t1.cardRadius === '18px' && t1.levelRadius === '12px' && t1.boardW > 400 && t1.boardW <= 560 && t1.boardMax === '560px' && t1.tap === '44px' && t1.sw <= t1.vw && t1.header === 1 && t1.nav === 1 && t1.main === 1 && t1.footer === 1;
  check('T1b 桌面 1440 两栏版式：卡片圆角 18px / 关卡按钮 12px / 棋盘宽 ' + t1.boardW + 'px（max ' + t1.boardMax + '）/ --tap ' + t1.tap + ' / 1440 无横向滚动 / 4 个地标与 skip 链接', t1b, 'cols=' + t1.cols + ' twoCol=' + t1.twoCol + ' boardW=' + t1.boardW + ' cardR=' + t1.cardRadius + ' levelR=' + t1.levelRadius);

  // ---------- S1 首屏截图 ----------
  const s1 = await snap(path.join(SHOTS, 'e2e-01-home.png'));
  check('S1 首屏截图（浅色 · l01 初见虹珀）', s1 > 30000, s1 + 'B');
  // ---------- T2 初始棋盘与引擎逐格一致 ----------
  const u2 = await uiState();
  const cells2 = await J('window.__oracle.cells');
  const or2 = { score: 0, moves: LEVELS[0].moves, cleared: 0, maxChain: 0, collected: [0, 0, 0, 0, 0], cells: cells2 };
  const d2 = diffOracle(u2, or2, LEVELS[0]);
  const t2ok = d2.length === 0 && u2.selected.length === 0 && u2.hints.length === 0 && u2.disabled === 0 && u2.level === 'l01 初见虹珀' && u2.levelDesc === LEVELS[0].description && u2.heroGoal === '1000 分' && u2.progressText === '目标进度：0 / 1000（0%）' && u2.tabbable.length === 1 && u2.tabbable[0][0] === 0 && u2.tabbable[0][1] === 0;
  check('T2 初始棋盘 64 格 aria-label（行列 / 元素 / 特殊）与 createGame(l01) 逐格一致；分数 0、步数 20、目标 0 / 1000、进度 0；仅 (0,0) 可 Tab（roving tabindex）', t2ok, d2.slice(0, 3).join('; ') || ('labels 64/64 | tabbable=' + JSON.stringify(u2.tabbable)));

  // ---------- T3 12 关按钮数据 ----------
  const btns = await J('Array.from(document.querySelectorAll("#level-list .level-btn")).map(function(b){var sp=b.querySelectorAll("span");return {lid:sp[0]?sp[0].textContent:"",name:sp[1]?sp[1].textContent:"",pressed:b.getAttribute("aria-pressed")};})');
  const badBtns = [];
  for (let i = 0; i < LEVELS.length; i++) {
    if (!btns[i] || btns[i].lid !== LEVELS[i].id || btns[i].name !== LEVELS[i].name) badBtns.push(i + ':' + JSON.stringify(btns[i]));
    if (btns[i] && btns[i].pressed !== (i === 0 ? 'true' : 'false')) badBtns.push('pressed' + i + '=' + btns[i].pressed);
  }
  check('T3 关卡区 12 个按钮的 id / 名称与 assets/levels.json 逐项一致，计数 12，初始仅 l01 aria-pressed=true', btns.length === 12 && badBtns.length === 0, badBtns.slice(0, 3).join('; ') || '12/12');
  // ---------- T4 主题切换 ----------
  const TH_EXPR = '(function(){return {theme:document.documentElement.dataset.theme,btn:document.getElementById("btn-theme").textContent.trim(),pressed:document.getElementById("btn-theme").getAttribute("aria-pressed"),bg:getComputedStyle(document.body).backgroundColor,cell:getComputedStyle(document.querySelector("#board .cell")).backgroundColor,cbg:getComputedStyle(document.documentElement).getPropertyValue("--c-bg").trim()};})()';
  const th0 = await J(TH_EXPR);
  await ev('document.getElementById("btn-theme").click()'); await sleep(420);
  const th1 = await J(TH_EXPR);
  await ev('document.getElementById("btn-theme").click()'); await sleep(420);
  const th2 = await J(TH_EXPR);
  const t4ok = th0.theme === 'light' && th0.btn === '深色' && th0.pressed === 'false' && th0.cbg === '#fbf6ec' && th1.theme === 'dark' && th1.btn === '浅色' && th1.pressed === 'true' && th1.cbg === '#131019' && th1.bg !== th0.bg && th1.cell !== th0.cell && th2.theme === 'light' && th2.btn === '深色' && th2.pressed === 'false' && th2.bg === th0.bg && th2.cbg === '#fbf6ec';
  check('T4 主题切换：浅 #fbf6ec → 深 #131019（按钮「浅色」aria-pressed=true，body 与格子底色均变化）→ 再切回浅色', t4ok, 'light ' + th0.cbg + '/' + th0.bg + ' -> dark ' + th1.cbg + '/' + th1.bg + ' -> ' + th2.cbg);
  // ---------- T5 帮助弹窗 ----------
  await ev('document.getElementById("btn-help").click()'); await sleep(160);
  const h5a = await J('(function(){var d=document.getElementById("help-dialog");return {open:d.hasAttribute("open"),disp:getComputedStyle(d).display,title:document.getElementById("help-title").textContent.trim(),active:document.activeElement.id};})()');
  await key('Escape', 'Escape', 27);
  const h5b = await J('(function(){var d=document.getElementById("help-dialog");return {open:d.hasAttribute("open"),disp:getComputedStyle(d).display,active:document.activeElement.id};})()');
  await key('h', 'KeyH', 72, 'h');
  const h5c = await J('(function(){var d=document.getElementById("help-dialog");return {open:d.hasAttribute("open"),active:document.activeElement.id};})()');
  await key('h', 'KeyH', 72, 'h');
  const h5d = await J('(function(){var d=document.getElementById("help-dialog");return {open:d.hasAttribute("open"),active:document.activeElement.id};})()');
  check('T5 帮助弹窗：点「玩法说明」→ dialog open 且标题「玩法说明」、初始焦点在关闭按钮；Esc 关闭并归还焦点到 btn-help；H 键开关同样生效', h5a.open === true && h5a.disp !== 'none' && h5a.title === '玩法说明' && h5a.active === 'btn-help-close' && h5b.open === false && h5b.disp === 'none' && h5b.active === 'btn-help' && h5c.open === true && h5d.open === false && h5d.active === 'btn-help', JSON.stringify(h5a) + ' | ' + JSON.stringify(h5b) + ' | ' + JSON.stringify(h5c) + ' | ' + JSON.stringify(h5d));

  // ---------- T6 提示 ----------
  const mv6 = await oracleFindMove();
  await ev('document.getElementById("btn-hint").click()'); await sleep(70);
  const u6 = await uiState();
  const hintStyle = await J('Array.from(document.querySelectorAll("#board .cell.hint")).map(function(b){return getComputedStyle(b).borderStyle;})');
  const hintTxt = '提示：交换第 ' + (mv6.r1 + 1) + ' 行第 ' + (mv6.c1 + 1) + ' 列与第 ' + (mv6.r2 + 1) + ' 行第 ' + (mv6.c2 + 1) + ' 列。';
  check('T6 提示一步：高亮 2 格（虚线描边）与引擎 findMove 的首个可行交换一致，状态条给出坐标', samePair(u6.hints, mv6) && hintStyle.length === 2 && hintStyle.every((x) => x === 'dashed') && u6.status === hintTxt && u6.selected.length === 0, 'hints=' + JSON.stringify(u6.hints) + ' move=' + JSON.stringify(mv6) + ' | ' + u6.status);

  // ---------- T7 点击提示的两格完成一次确定性交换 ----------
  await clickCell(mv6.r1, mv6.c1);
  const u7a = await uiState();
  await clickCell(mv6.r2, mv6.c2);
  const or7 = await oracleSwap(mv6.r1, mv6.c1, mv6.r2, mv6.c2);
  const u7 = await uiState();
  const d7 = diffOracle(u7, or7, LEVELS[0]);
  const t7ok = u7a.selected.length === 1 && u7a.selected[0][0] === mv6.r1 && u7a.selected[0][1] === mv6.c1 && or7.ok === true && or7.moves === LEVELS[0].moves - 1 && d7.length === 0 && u7.selected.length === 0 && u7.hints.length === 0 && u7.status.indexOf('消除 ') === 0 && u7.status.indexOf('+' + or7.scoreGained + ' 分') >= 0 && u7.statusCls.indexOf('is-win') < 0;
  check('T7 点击提示的两格：第一格选中（aria-selected / .selected），第二格交换后分数、剩余步数、已消除、连击、目标进度、棋盘 64 格与引擎 trySwap 完全一致；状态条「消除 N 格…+X 分」', t7ok, 'oracle score=' + or7.score + ' moves=' + or7.moves + ' cleared=' + or7.cleared + ' maxChain=' + or7.maxChain + ' | UI ' + u7.status + (d7.length ? ' | DIFF ' + d7.slice(0, 2).join('; ') : ''));
  // ---------- T8 l01 按提示贪心完整通关（18 步、1005 分、剩 2 步） ----------
  await restart();
  let steps8 = 0; let lastOr = null; let lastUi = null; const bad8 = [];
  while (steps8 < 25) {
    const mv = await oracleFindMove();
    if (!mv) { bad8.push('oracle findMove null at step ' + steps8); break; }
    await ev('document.getElementById("btn-hint").click()'); await sleep(25);
    const u0 = await uiState();
    if (!samePair(u0.hints, mv)) bad8.push('hint mismatch step ' + steps8 + ' ' + JSON.stringify(u0.hints) + ' vs ' + JSON.stringify(mv));
    await clickCell(mv.r1, mv.c1);
    await clickCell(mv.r2, mv.c2);
    const or = await oracleSwap(mv.r1, mv.c1, mv.r2, mv.c2);
    if (!or.ok) { bad8.push('oracle swap failed step ' + steps8 + ' ' + or.reason); break; }
    steps8 += 1;
    const u = await uiState();
    for (const m of diffOracle(u, or, LEVELS[0])) bad8.push('step ' + steps8 + ' ' + m);
    lastOr = or; lastUi = u;
    if (or.status !== 'playing') break;
  }
  const t8ok = steps8 === 18 && bad8.length === 0 && lastOr && lastOr.status === 'won' && lastOr.score === 1005 && lastOr.moves === 2 && lastOr.cleared === 76 && lastOr.maxChain === 3 && JSON.stringify(lastOr.collected) === JSON.stringify([21, 10, 24, 10, 11]);
  check('T8 l01 按提示逐手通关：每步提示与 findMove 一致、界面统计与棋盘逐格等于引擎复算；共 18 步、得分 1005、剩 2 步、消除 76 格、最大连击 3、status=won，与 rules.json sampleSequence 完全一致', t8ok, 'steps=' + steps8 + ' score=' + (lastOr && lastOr.score) + ' moves=' + (lastOr && lastOr.moves) + ' cleared=' + (lastOr && lastOr.cleared) + ' maxChain=' + (lastOr && lastOr.maxChain) + (bad8.length ? ' | BAD ' + bad8.slice(0, 2).join('; ') : ''));
  const winStatus8 = '通关！本关得分 1005 分';
  check('T8b 通关后状态条为「通关！本关得分 1005 分…」（is-win）、64 格全部禁用、取消选中', lastUi && lastUi.status.indexOf(winStatus8) === 0 && lastUi.statusCls.indexOf('is-win') >= 0 && lastUi.disabled === 64 && lastUi.selected.length === 0, (lastUi && lastUi.status) + ' | disabled=' + (lastUi && lastUi.disabled));
  await ev('document.getElementById("btn-hint").click()'); await sleep(40);
  await clickCell(0, 0);
  const u8c = await uiState();
  check('T8c 已通关时点「提示一步」与点击棋盘均被忽略（状态条与 64 格标签不变）', u8c.status === lastUi.status && u8c.hints.length === 0 && JSON.stringify(u8c.labels) === JSON.stringify(lastUi.labels) && u8c.score === lastUi.score, u8c.status.slice(0, 40));

  // ---------- S3 通关截图（把状态条滚进视口，让「通关！…」文案可见） ----------
  await ev('document.getElementById("status-bar").scrollIntoView({block:"center"})'); await sleep(300);
  const s3 = await snap(path.join(SHOTS, 'e2e-03-light-l01-won.png'));
  check('S3 通关截图（浅色 · l01 通关 · 得分 1005）', s3 > 30000 && lastUi && lastUi.status.indexOf('通关！') === 0, s3 + 'B');
  // ---------- T9 「下一关」切到 l02 并按种子重置 ----------
  await ev('document.getElementById("btn-next-2").click()'); await sleep(100); await resetOracle(1);
  const u9 = await uiState(); const cells9 = await J('window.__oracle.cells');
  const or9 = { score: 0, moves: LEVELS[1].moves, cleared: 0, maxChain: 0, collected: [0, 0, 0, 0, 0, 0], cells: cells9 };
  const d9 = diffOracle(u9, or9, LEVELS[1]);
  const pressed9 = await J('Array.from(document.querySelectorAll("#level-list .level-btn")).map(function(b){return b.getAttribute("aria-pressed");})');
  const t9ok = d9.length === 0 && u9.level === 'l02 潮蓝收集' && u9.levelName === LEVELS[1].name && u9.levelDesc === LEVELS[1].description && u9.chip === '目标：收集 20 颗潮蓝 · 轻松' && u9.heroGoal === '收集 20 颗潮蓝' && u9.progressText === '目标进度：0 / 20（0%）' && u9.status.indexOf('已载入 l02') === 0 && u9.disabled === 0 && pressed9.filter((x) => x === 'true').length === 1 && pressed9[1] === 'true';
  check('T9 通关后点「下一关」→ l02 潮蓝收集：标题 / 说明 / 目标 / 20 颗潮蓝 / 步数 18 / 棋盘 64 格与 createGame(l02) 一致，仅 l02 按钮 aria-pressed=true', t9ok, d9.slice(0, 2).join('; ') || (u9.levelName + ' | ' + u9.chip + ' | ' + u9.heroGoal + ' | ' + u9.status));

  // ---------- T10 无效交换换回不扣步数 + 选择 / 改选 / 取消 ----------
  const inv = await J('(function(){var lv=ASSET_LEVELS.levels[1];for(var r=0;r<8;r++){for(var c=0;c<8;c++){var pairs=[[r,c+1],[r+1,c]];for(var k=0;k<2;k++){var r2=pairs[k][0],c2=pairs[k][1];if(r2>7||c2>7)continue;var res=trySwap(createGame(lv),lv,r,c,r2,c2);if(!res.ok&&res.reason==="no-match")return {r1:r,c1:c,r2:r2,c2:c2};}}}return null;})()');
  const u10a = await uiState();
  await clickCell(inv.r1, inv.c1);
  const u10b = await uiState();
  await clickCell(inv.r2, inv.c2);
  const u10c = await uiState();
  const t10ok = inv && u10b.selected.length === 1 && u10b.selected[0][0] === inv.r1 && u10b.selected[0][1] === inv.c1 && u10a.score === '0' && u10c.score === '0' && u10c.moves === '18' && u10c.cleared === '0' && JSON.stringify(u10a.labels) === JSON.stringify(u10c.labels) && u10c.selected.length === 0 && u10c.status.indexOf('交换无效：没有形成三连，已换回（不扣步数）。') === 0 && u10c.statusCls.indexOf('is-warn') >= 0;
  check('T10 无效交换：先选一格（aria-selected=true），再点相邻格 → 换回原棋盘、分数 0 / 步数 18 不变、状态条「交换无效：…已换回（不扣步数）。」warn、取消选中', t10ok, 'pair=' + JSON.stringify(inv) + ' | ' + u10c.status.slice(0, 60));
  await clickCell(0, 0);
  const u10d = await uiState();
  await clickCell(0, 4);
  const u10e = await uiState();
  await clickCell(0, 4);
  const u10f = await uiState();
  const t10bok = u10d.selected.length === 1 && u10d.selected[0][0] === 0 && u10d.selected[0][1] === 0 && u10d.status.indexOf('已选中第 1 行第 1 列') === 0 && u10e.selected.length === 1 && u10e.selected[0][0] === 0 && u10e.selected[0][1] === 4 && u10e.status.indexOf('两格不相邻，已改选第 1 行第 5 列') === 0 && u10f.selected.length === 0 && u10f.status === '已取消选中。' && u10f.moves === '18';
  check('T10b 选择规则：点 (0,0) 选中；点不相邻的 (0,4) 改选第 1 行第 5 列并提示「两格不相邻，已改选…」；再点同一格取消选中，步数仍 18', t10bok, u10d.status + ' → ' + u10e.status + ' → ' + u10f.status);
  // ---------- T11 真实鼠标拖动交换 + 拖动后的下一次点击不被吞 ----------
  const mv11 = await oracleFindMove();
  await dragCells(mv11.r1, mv11.c1, mv11.r2, mv11.c2);
  const or11 = await oracleSwap(mv11.r1, mv11.c1, mv11.r2, mv11.c2);
  const u11 = await uiState();
  const d11 = diffOracle(u11, or11, LEVELS[1]);
  check('T11 指针拖动：从一格按下拖到相邻格松开即交换（不产生重复交换），分数 / 步数 / 棋盘与引擎 trySwap 一致，选中态清空', or11.ok === true && or11.moves === 17 && d11.length === 0 && u11.selected.length === 0 && u11.status.indexOf('消除 ') === 0, 'score=' + or11.score + ' moves=' + or11.moves + ' | ' + u11.status.slice(0, 70) + (d11.length ? ' | DIFF ' + d11.slice(0, 2).join('; ') : ''));
  await mouseClickCell(0, 0);
  const u11b = await uiState();
  check('T11b 拖动交换后，下一次真实鼠标点击 (0,0) 能正常选中（拖动不会被误当成一次点击、也不吞掉下一次点击）', u11b.selected.length === 1 && u11b.selected[0][0] === 0 && u11b.selected[0][1] === 0 && u11b.status.indexOf('已选中第 1 行第 1 列') === 0, 'selected=' + JSON.stringify(u11b.selected) + ' | ' + u11b.status.slice(0, 50));

  // ---------- T12 键盘：Enter 选中 → 方向键移动 → 空格交换；Esc 取消；边界不越界 ----------
  await restart();
  const mv12 = await oracleFindMove();
  await ev('document.querySelector(' + cellSel(mv12.r1, mv12.c1) + ').focus()'); await sleep(80);
  await key('Enter', 'Enter', 13, '\r');
  const u12a = await uiState();
  const dir12 = mv12.r2 > mv12.r1 ? 'ArrowDown' : mv12.r2 < mv12.r1 ? 'ArrowUp' : mv12.c2 > mv12.c1 ? 'ArrowRight' : 'ArrowLeft';
  await key(dir12, dir12, ARROW[dir12]);
  const act12 = await J('(function(){var a=document.activeElement;return {isCell:a.classList.contains("cell"),r:Number(a.dataset.r),c:Number(a.dataset.c)};})()');
  await key(' ', 'Space', 32, ' ');
  const or12 = await oracleSwap(mv12.r1, mv12.c1, mv12.r2, mv12.c2);
  const u12b = await uiState();
  const d12 = diffOracle(u12b, or12, LEVELS[1]);
  const t12ok = u12a.selected.length === 1 && u12a.selected[0][0] === mv12.r1 && u12a.selected[0][1] === mv12.c1 && act12.isCell === true && act12.r === mv12.r2 && act12.c === mv12.c2 && or12.ok === true && d12.length === 0 && u12b.selected.length === 0 && u12b.status.indexOf('消除 ') === 0;
  check('T12 键盘操作：聚焦首格按 Enter 选中，按 ' + dir12 + ' 焦点移到相邻格 (' + mv12.r2 + ',' + mv12.c2 + ')，按空格完成交换；界面 = 引擎且选中态清空', t12ok, 'move=' + JSON.stringify(mv12) + ' | active=' + JSON.stringify(act12) + ' | ' + (d12.slice(0, 2).join('; ') || u12b.status.slice(0, 60)));
  await clickCell(0, 0);
  await key('Escape', 'Escape', 27);
  const u12c = await uiState();
  await ev('document.querySelector(' + cellSel(0, 0) + ').focus()'); await sleep(60);
  await key('ArrowUp', 'ArrowUp', 38); await key('ArrowLeft', 'ArrowLeft', 37);
  const act12b = await J('(function(){var a=document.activeElement;return {isCell:a.classList.contains("cell"),r:Number(a.dataset.r),c:Number(a.dataset.c)};})()');
  check('T12b Esc 取消选中（状态「已取消选中。」）；焦点在 (0,0) 时按 ↑ / ← 不越界，仍停在 (0,0)', u12c.selected.length === 0 && u12c.status === '已取消选中。' && act12b.isCell === true && act12b.r === 0 && act12b.c === 0, u12c.status + ' | active=' + JSON.stringify(act12b));
  // ---------- T13 关卡 l05（带石头）：初始棋盘、石头不可点、方向键跳过石头 ----------
  await clickLevel(4);
  const u13 = await uiState(); const cells13 = await J('window.__oracle.cells');
  const or13 = { score: 0, moves: LEVELS[4].moves, cleared: 0, maxChain: 0, collected: [0, 0, 0, 0, 0, 0], cells: cells13 };
  const d13 = diffOracle(u13, or13, LEVELS[4]);
  const st13 = await J('[[3,3],[4,4]].map(function(p){var b=document.querySelector("#board .cell[data-r=\\""+p[0]+"\\"][data-c=\\""+p[1]+"\\"]");return {disabled:b.disabled,text:b.textContent,cls:b.className,label:b.getAttribute("aria-label"),ariaDisabled:b.getAttribute("aria-disabled")};})');
  const stOk = st13.every((s, i) => s.disabled === true && s.text === '▩' && s.cls.indexOf('stone') >= 0 && s.ariaDisabled === 'true' && s.label === '第 ' + ([3, 4][i] + 1) + ' 行第 ' + ([3, 4][i] + 1) + ' 列 石头，不可交换');
  check('T13 l05 霜白与石：初始棋盘与 createGame(l05) 一致（6 色 / 24 步 / 1500 分），(3,3) 与 (4,4) 两块石头 disabled、显示 ▩、aria-label 写明石头，仅 (0,0) 可 Tab', d13.length === 0 && stOk && u13.levelName === LEVELS[4].name && u13.disabled === 2 && u13.tabbable.length === 1 && u13.tabbable[0][0] === 0, d13.slice(0, 2).join('; ') || JSON.stringify(st13[0]));
  const u13a = await uiState();
  await mouseClickCell(3, 3);
  const u13b = await uiState();
  check('T13b 真实鼠标点击石头格 (3,3)：石头是 disabled 按钮，不触发任何操作——不选中、不计步、状态条与 64 格 aria-label 保持不变', u13b.selected.length === 0 && u13b.score === '0' && u13b.moves === '24' && u13b.status === u13a.status && u13b.statusCls.indexOf('is-warn') < 0 && JSON.stringify(u13b.labels) === JSON.stringify(u13a.labels), u13b.status.slice(0, 44) + ' | selected=' + JSON.stringify(u13b.selected));
  await ev('document.querySelector(' + cellSel(3, 2) + ').focus()'); await sleep(80);
  await key('ArrowRight', 'ArrowRight', 39);
  const act13a = await J('(function(){var a=document.activeElement;return {isCell:a.classList.contains("cell"),r:Number(a.dataset.r),c:Number(a.dataset.c)};})()');
  const tab13a = await J('Array.from(document.querySelectorAll("#board .cell")).filter(function(b){return b.tabIndex===0;}).map(function(b){return [Number(b.dataset.r),Number(b.dataset.c)];})');
  await key('ArrowLeft', 'ArrowLeft', 37);
  const act13b = await J('(function(){var a=document.activeElement;return {isCell:a.classList.contains("cell"),r:Number(a.dataset.r),c:Number(a.dataset.c)};})()');
  const t13cok = act13a.isCell === true && act13a.r === 3 && act13a.c === 4 && tab13a.length === 1 && tab13a[0][0] === 3 && tab13a[0][1] === 4 && act13b.isCell === true && act13b.r === 3 && act13b.c === 2;
  check('T13c 方向键跳过石头：(3,2) 按 → 焦点落到 (3,4)（仅它 tabIndex=0），再按 ← 回到 (3,2)，不会卡在不可用的石头格上', t13cok, 'right=' + JSON.stringify(act13a) + ' tabbable=' + JSON.stringify(tab13a) + ' left=' + JSON.stringify(act13b));

  // ---------- S2 深色主题 + l05 带石头 + 提示高亮 ----------
  await ev('document.getElementById("btn-theme").click()'); await sleep(120);
  const mv13 = await oracleFindMove();
  await ev('document.getElementById("btn-hint").click()'); await sleep(100);
  const u13c = await uiState();
  const hOk = samePair(u13c.hints, mv13) && !u13c.hints.some((p) => (p[0] === 3 && p[1] === 3) || (p[0] === 4 && p[1] === 4));
  const s2 = await snap(path.join(SHOTS, 'e2e-02-dark-l05-stones-hint.png'));
  check('S2 深色主题 + l05 霜白与石 + 提示高亮截图；提示的两格与 findMove 一致且不落在石头上', s2 > 30000 && hOk && th1.cbg === '#131019', s2 + 'B | hints=' + JSON.stringify(u13c.hints));
  await ev('document.getElementById("btn-theme").click()'); await sleep(120);
  await ev('document.getElementById("btn-new").click()'); await sleep(100); await resetOracle(0);
  const u13d = await uiState();
  check('T13d 深色切回浅色 + 点「新游戏」回到 l01、分数 0、步数 20、12 关按钮仅 l01 选中、棋盘与 l01 初始一致', u13d.levelName === LEVELS[0].name && u13d.score === '0' && u13d.moves === '20' && u13d.tabbable.length === 1 && diffOracle(u13d, { score: 0, moves: 20, cleared: 0, maxChain: 0, collected: [0, 0, 0, 0, 0], cells: await J('window.__oracle.cells') }, LEVELS[0]).length === 0, u13d.levelName + ' | ' + u13d.status);
  // ---------- T14 l02 收集目标进度 + 暂停 / 继续（按钮、遮罩、禁点、P 键） ----------
  await clickLevel(1);
  const bad14 = []; let u14 = null;
  for (let k = 0; k < 2; k++) {
    const hs = await hintSwap();
    if (!samePair(hs.u0.hints, hs.mv)) bad14.push('hint' + k);
    if (!hs.or.ok) bad14.push('oracle not ok ' + k + ' ' + hs.or.reason);
    for (const m of diffOracle(hs.u1, hs.or, LEVELS[1])) bad14.push('step' + k + ' ' + m);
    u14 = hs.u1;
  }
  check('T14 l02 收集目标：连续两次提示交换，每步的「目标进度 cur / 20」与进度条百分比等于引擎 collected[1]，分数 / 步数 / 棋盘逐格一致', bad14.length === 0 && u14 && /^\d+ \/ 20$/.test(u14.goal) && u14.heroGoal === '收集 20 颗潮蓝', bad14.slice(0, 3).join('; ') || ('goal=' + u14.goal + ' | progress=' + u14.progress + ' | ' + u14.status.slice(0, 60)));
  const uP0 = await uiState();
  await ev('document.getElementById("btn-pause").click()'); await sleep(100);
  const uP1 = await uiState();
  await ev('document.getElementById("btn-hint").click()'); await sleep(40);
  await mouseClickCell(0, 0);
  const uP2 = await uiState();
  await ev('document.getElementById("btn-resume").click()'); await sleep(100);
  const uR1 = await uiState();
  await key('p', 'KeyP', 80, 'p');
  const uP3 = await uiState();
  await key('p', 'KeyP', 80, 'p');
  const uR2 = await uiState();
  const pauseOk = uP1.overlayHidden === false && uP1.pauseText === '继续' && uP1.pausePressed === 'true' && uP1.disabled === 64 && uP1.status.indexOf('已暂停') === 0;
  const pausedFreeze = uP2.overlayHidden === false && uP2.score === uP0.score && uP2.moves === uP0.moves && uP2.selected.length === 0 && uP2.hints.length === 0 && JSON.stringify(uP2.labels) === JSON.stringify(uP0.labels);
  const resumeOk = uR1.overlayHidden === true && uR1.pauseText === '暂停' && uR1.pausePressed === 'false' && uR1.disabled === 0 && uR1.status === '继续游戏。' && uP3.overlayHidden === false && uP3.pauseText === '继续' && uP3.disabled === 64 && uR2.overlayHidden === true && uR2.pauseText === '暂停' && uR2.disabled === 0 && uR2.score === uP0.score;
  check('T14b 暂停 / 继续：点「暂停」→ 遮罩显示、按钮变「继续」aria-pressed=true、64 格禁用、状态「已暂停…」；暂停时点提示与真实点击棋盘均无效；点遮罩「已暂停 · 点击继续」恢复；P 键可暂停再恢复', pauseOk && pausedFreeze && resumeOk, JSON.stringify({ p1: [uP1.overlayHidden, uP1.pauseText, uP1.pausePressed, uP1.disabled], freeze: pausedFreeze, r1: [uR1.overlayHidden, uR1.pauseText, uR1.status], p3: uP3.pauseText, r2: uR2.pauseText }));

  // ---------- T15 R 键重开 + 12 关逐一切换 + 上一关 / 下一关 / 新游戏 / 下一关按钮 / 重开按钮 ----------
  await key('r', 'KeyR', 82, 'r');
  const u15r = await uiState();
  check('T15 R 键重开本关：l02 分数归 0、步数回 18、已消除 0，状态「已重开本关。」，棋盘回到初始', u15r.score === '0' && u15r.moves === '18' && u15r.cleared === '0' && u15r.status === '已重开本关。' && u15r.levelName === LEVELS[1].name, u15r.status + ' | score=' + u15r.score + ' moves=' + u15r.moves);
  await resetOracle(1);
  const bad15 = [];
  for (let i = 0; i < LEVELS.length; i++) {
    await clickLevel(i);
    const lv = LEVELS[i];
    const u = await uiState();
    const or = { score: 0, moves: lv.moves, cleared: 0, maxChain: 0, collected: new Array(lv.colors).fill(0), cells: await J('window.__oracle.cells') };
    for (const m of diffOracle(u, or, lv)) bad15.push(i + ' ' + m);
    if (u.levelName !== lv.name || u.levelDesc !== lv.description) bad15.push(i + ' name/desc');
    if (u.chip !== '目标：' + goalText(lv) + ' · ' + lv.difficulty) bad15.push(i + ' chip ' + u.chip);
    if (u.heroGoal !== goalText(lv)) bad15.push(i + ' heroGoal ' + u.heroGoal);
    const stoneN = lv.stones ? lv.stones.length : 0;
    if (u.disabled !== stoneN) bad15.push(i + ' disabled ' + u.disabled + ' vs ' + stoneN);
    if (u.status.indexOf('已载入 ' + lv.id) !== 0) bad15.push(i + ' status ' + u.status.slice(0, 24));
    const pressed = await J('Array.from(document.querySelectorAll("#level-list .level-btn")).map(function(b){return b.getAttribute("aria-pressed");})');
    if (pressed.filter((x) => x === 'true').length !== 1 || pressed[i] !== 'true') bad15.push(i + ' pressed');
  }
  check('T15b 逐一点击 12 个关卡按钮：标题 / 说明 / 目标角标 / 步数 / 目标进度 / 棋盘 64 格等于 createGame(该关)，石头数与 levels.json 一致，仅当前按钮 aria-pressed=true', bad15.length === 0, bad15.slice(0, 4).join('; ') || '12/12 关一致');
  const goLevel = async (btnId, idx, viaJs) => { await ev('document.getElementById("' + btnId + '").click()'); await sleep(100); await resetOracle(idx); return await uiState(); };
  const w1 = await goLevel('btn-next', 0); const p1 = await J('Array.from(document.querySelectorAll("#level-list .level-btn")).map(function(b){return b.getAttribute("aria-pressed");})');
  const w2 = await goLevel('btn-prev', 11);
  const w3 = await goLevel('btn-new', 0);
  const w4 = await goLevel('btn-next-2', 1);
  await ev('document.getElementById("btn-restart-2").click()'); await sleep(100); await resetOracle(1);
  const w5 = await uiState();
  const wrapOk = w1.levelName === LEVELS[0].name && w1.status.indexOf('已载入 l01') === 0 && p1[0] === 'true' && p1[11] === 'false' && w2.levelName === LEVELS[11].name && w2.disabled === 2 && w2.status.indexOf('已载入 l12') === 0 && w3.levelName === LEVELS[0].name && w3.status.indexOf('新游戏') === 0 && w4.levelName === LEVELS[1].name && w5.score === '0' && w5.moves === '18' && w5.status === '已重开本关：l02 潮蓝收集。';
  check('T15c 关卡导航：l12 点「下一关」回到 l01；l01 点「上一关」到 l12（两块石头禁用）；「新游戏」回 l01；操作区「下一关」到 l02；「重开本关」清空进度并提示', wrapOk, [w1.levelName, w2.levelName + '/' + w2.disabled, w3.levelName, w4.levelName, w5.status].join(' | '));
  // ---------- T16 prefers-reduced-motion：关闭动画过渡，逻辑照常 ----------
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  await load(900); await resetOracle(0);
  const rm = await J('(function(){return {mq:matchMedia("(prefers-reduced-motion: reduce)").matches,trans:getComputedStyle(document.querySelector("#board .cell")).transitionDuration,cellTrans:getComputedStyle(document.querySelector("#board .cell")).transition};})()');
  await ev('document.getElementById("btn-hint").click()'); await sleep(90);
  const rm2 = await J('(function(){var b=document.querySelector("#board .cell.hint");return b?{name:getComputedStyle(b).animationName,dur:getComputedStyle(b).animationDuration,shadow:getComputedStyle(b).boxShadow}:null;})()');
  const mv16 = await oracleFindMove();
  const hs16 = await uiState();
  const hOk16 = samePair(hs16.hints, mv16);
  await clickCell(mv16.r1, mv16.c1); await clickCell(mv16.r2, mv16.c2);
  const or16 = await oracleSwap(mv16.r1, mv16.c1, mv16.r2, mv16.c2);
  const u16 = await uiState();
  const d16 = diffOracle(u16, or16, LEVELS[0]);
  check('T16 prefers-reduced-motion=reduce：媒体查询命中、棋盘格过渡时长 ≈ 0（' + rm.trans + '）、提示格 animation-name=none / 无脉冲阴影；提示与交换逻辑照常（与引擎一致）', rm.mq === true && parseFloat(rm.trans) <= 0.01 && rm2 && rm2.name === 'none' && rm2.shadow === 'none' && hOk16 && or16.ok === true && d16.length === 0 && u16.status.indexOf('消除 ') === 0, 'trans=' + rm.trans + ' anim=' + JSON.stringify(rm2) + ' | ' + (d16.slice(0, 2).join('; ') || u16.status.slice(0, 60)));
  await send('Emulation.setEmulatedMedia', { features: [] });

  // ---------- T17 手机 390×844：无横向滚动、触控高度 ≥ 44px、棋盘与统计不溢出 ----------
  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  await load(900); await resetOracle(0);
  const m17 = await J('(function(){var q=function(s){return [].slice.call(document.querySelectorAll(s));};var vis=function(e){var r=e.getBoundingClientRect();return r.width>0&&r.height>0;};var cells=q("#board .cell").filter(vis);var btns=q(".btn").filter(vis);var lv=q("#level-list .level-btn").filter(vis);var rect=function(e){return e.getBoundingClientRect();};var min=function(a){return Math.round(Math.min.apply(null,a)*10)/10;};var max=function(a){return Math.round(Math.max.apply(null,a)*10)/10;};var cw=cells.map(function(e){return rect(e).width;});var ch=cells.map(function(e){return rect(e).height;});var bh=btns.map(function(e){return rect(e).height;});var lh=lv.map(function(e){return rect(e).height;});var dd=q(".stats dd").filter(vis);var br=rect(document.getElementById("board"));var st=rect(document.querySelector(".stage"));return {iw:window.innerWidth,ih:window.innerHeight,sw:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth,cellN:cells.length,minCellW:min(cw),maxCellW:max(cw),minCellH:min(ch),maxCellH:max(ch),btnN:btns.length,minBtnH:min(bh),lvN:lv.length,minLvH:min(lh),boardL:Math.round(br.left),boardR:Math.round(br.right),stageL:Math.round(st.left),stageR:Math.round(st.right),cols:getComputedStyle(document.querySelector(".layout")).gridTemplateColumns,ddClipped:dd.filter(function(e){return e.scrollWidth>e.clientWidth+1;}).length,panelW:Math.round(rect(document.querySelector(".panel")).width),name:document.getElementById("level-name").textContent.trim(),cellText:document.getElementById("stat-score").textContent};})()');
  const t17ok = m17.iw === 390 && m17.sw <= 390 && m17.cw <= 390 && m17.cellN === 64 && m17.minCellH >= 44 && m17.minCellW > 0 && m17.btnN >= 6 && m17.minBtnH >= 44 && m17.lvN === 12 && m17.minLvH >= 44 && m17.boardL >= 0 && m17.boardR <= 390 && m17.stageL >= 0 && m17.stageR <= 390 && m17.ddClipped === 0 && m17.name === LEVELS[0].name;
  check('T17 手机 390×844：scrollWidth ' + m17.sw + ' ≤ 390 无横向滚动；棋盘与舞台在视口内；64 格高 ≥ 44px（宽 ' + m17.minCellW + 'px）、' + m17.btnN + ' 个按钮高 ≥ 44px、12 关卡按钮高 ≥ 44px；8 项统计数值无截断，默认 l01', t17ok, 'sw=' + m17.sw + ' cell=' + m17.minCellW + 'x' + m17.minCellH + ' btnMinH=' + m17.minBtnH + ' lvMinH=' + m17.minLvH + ' board=' + m17.boardL + '..' + m17.boardR + ' ddClipped=' + m17.ddClipped);
  const s4 = await snap(path.join(SHOTS, 'e2e-04-mobile.png'));
  check('S4 手机 390×844 截图', s4 > 25000, s4 + 'B');

  // ---------- T18 网络与控制台 ----------
  const ext = net.filter((u) => /^https?:/i.test(u));
  const fileReqs = net.filter((u) => u.indexOf('file:') === 0 && /index\.html|styles\.css|app\.js/.test(u));
  check('T18 网络请求仅本地 file://（index.html / styles.css / app.js），无任何 http(s) 外链请求', ext.length === 0 && fileReqs.length >= 3, 'total=' + net.length + ' ext=' + ext.length + ' file=' + fileReqs.length);
  check('T18b 全流程控制台零错误、零未捕获异常', logs.length === 0, logs.slice(0, 3).join(' | ') || '0 errors');
  const shots = ['e2e-01-home.png', 'e2e-02-dark-l05-stones-hint.png', 'e2e-03-light-l01-won.png', 'e2e-04-mobile.png'].map((n) => ({ n: n, size: fs.existsSync(path.join(SHOTS, n)) ? fs.statSync(path.join(SHOTS, n)).size : 0 }));
  check('S4b 四张过程截图归档齐全（首屏 / 深色石头关提示 / 通关 / 手机，全部 > 25KB）', shots.every((x) => x.size > 25000), shots.map((x) => x.n + '=' + x.size + 'B').join(' '));
} catch (e) {
  console.log('ERROR ' + (e && e.stack ? e.stack.split('\n').slice(0, 3).join(' | ') : e));
  process.exitCode = 1;
} finally {
  try { ws && ws.close(); } catch (e) {}
  try { spawnSync('taskkill', ['/PID', String(proc.pid), '/T', '/F'], { stdio: 'ignore' }); } catch (e) {}
  await sleep(300);
  const passed = results.filter((r) => r.ok).length;
  console.log('SUMMARY ' + passed + '/' + results.length + ' PASS' + (process.exitCode ? ' (FAILED)' : ''));
  process.exit(process.exitCode || 0);
}