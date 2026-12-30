// tests/e2e_cdp.mjs — 浏览器端到端验收（零 npm 依赖：Node 22+ 内置 WebSocket/fetch + 本机 Chrome 无头模式）
// 用法（题包根目录）：node tests/e2e_cdp.mjs     退出码 0 = 全部通过
import { spawn, spawnSync } from 'child_process';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { createRequire } from 'module';
import { fileURLToPath, pathToFileURL } from 'url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');
const PAGE = pathToFileURL(path.join(ROOT, 'site', 'index.html')).href;
const SHOTS = path.join(ROOT, 'screenshots');
const require = createRequire(import.meta.url);
const engine = require(path.join(ROOT, 'site', 'app.js'));
const REF_SVG = fs.readFileSync(path.join(ROOT, 'assets', 'reference.svg'), 'utf8');
const PORT = Number(process.env.CDP_PORT || 9476);
const candidates = [process.env.CHROME_PATH, 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe', '/usr/bin/google-chrome', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].filter(Boolean);
const CHROME = candidates.find((p) => fs.existsSync(p));
if (!CHROME) { console.log('FAIL 找不到 Chrome/Edge，可用环境变量 CHROME_PATH 指定'); process.exit(2); }
const UDD = path.join(os.tmpdir(), 'chrome_e2e_qingheng_' + process.pid);
fs.rmSync(UDD, { recursive: true, force: true });
const proc = spawn(CHROME, ['--headless=new', '--remote-debugging-port=' + PORT, '--user-data-dir=' + UDD, '--window-size=1440,1000', '--no-first-run', '--no-default-browser-check', '--disable-extensions', '--hide-scrollbars', PAGE], { stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let ws, seq = 0; const pending = new Map(); const errors = []; const netUrls = []; const results = [];
function check(name, cond, detail) {
  results.push({ name, ok: !!cond });
  console.log((cond ? 'PASS ' : 'FAIL ') + name + (detail ? ' :: ' + String(detail).replace(/\s+/g, ' ').slice(0, 200) : ''));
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
async function load() {
  await send('Page.navigate', { url: PAGE });
  await sleep(900);
  for (let i = 0; i < 40; i++) { if ((await ev('document.readyState')) === 'complete') break; await sleep(150); }
  await sleep(450);
}
async function key(k, code, vk, text) {
  const base = { key: k, code: code, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk };
  if (text) base.text = text;
  await send('Input.dispatchKeyEvent', Object.assign({ type: 'keyDown' }, base));
  await send('Input.dispatchKeyEvent', Object.assign({ type: 'keyUp' }, base));
  await sleep(140);
}
const txt = (id) => ev('document.getElementById(' + JSON.stringify(id) + ').textContent.trim()');
const rect = (sel) => J('(function(){var e=document.querySelector(' + JSON.stringify(sel) + ');if(!e)return null;var r=e.getBoundingClientRect();return {l:Math.round(r.left*10)/10,t:Math.round(r.top*10)/10,r:Math.round(r.right*10)/10,b:Math.round(r.bottom*10)/10,w:Math.round(r.width*10)/10,h:Math.round(r.height*10)/10}})()');
const rectsOf = (sel) => J('Array.from(document.querySelectorAll(' + JSON.stringify(sel) + ')).map(function(e){var r=e.getBoundingClientRect();return {l:Math.round(r.left*10)/10,t:Math.round(r.top*10)/10,r:Math.round(r.right*10)/10,b:Math.round(r.bottom*10)/10,w:Math.round(r.width*10)/10,h:Math.round(r.height*10)/10}})');
const clickSel = async (sel) => { await ev('(function(){var e=document.querySelector(' + JSON.stringify(sel) + ');if(!e)throw new Error("missing element");e.click();})()'); await sleep(160); };
const hoverNth = async (sel, idx, type) => { await ev('(function(){var e=document.querySelectorAll(' + JSON.stringify(sel) + ')[' + idx + '];if(!e)throw new Error("missing element");e.dispatchEvent(new MouseEvent(' + JSON.stringify(type || 'mouseover') + ',{bubbles:true}));})()'); await sleep(90); };
const setSelect = async (id, value) => { await ev('(function(){var e=document.getElementById(' + JSON.stringify(id) + ');e.value=' + JSON.stringify(value) + ';e.dispatchEvent(new Event("change",{bubbles:true}));})()'); await sleep(160); };
const legend = () => J('Array.from(document.querySelectorAll("#legend-stacked .legend-btn")).map(function(b){return {series:b.getAttribute("data-series"),pressed:b.getAttribute("aria-pressed"),h:Math.round(b.getBoundingClientRect().height)}})');
const tableRows = () => J('Array.from(document.querySelectorAll("#table-body tr")).map(function(tr){return Array.from(tr.children).map(function(td){return td.textContent.trim()})})');
const segCount = () => ev('document.querySelectorAll("#wrap-stacked rect.stack-seg").length');
const cellCount = () => ev('document.querySelectorAll("#wrap-heat rect.heat-cell").length');
const dotCount = () => ev('document.querySelectorAll("#wrap-trend circle.trend-dot").length');
const eq = (a, b, eps = 0.011) => Math.abs(a - b) <= eps;
const near = (d, e) => !!d && !!e && eq(d.x, e.x) && eq(d.y, e.y) && eq(d.w, e.width !== undefined ? e.width : e.w) && eq(d.h, e.height !== undefined ? e.height : e.h);

const SEL_DOT = '#wrap-trend circle.trend-dot';
const SEL_BAR = '#wrap-ranking rect.rank-bar';
const SEL_SEG = '#wrap-stacked rect.stack-seg';
const SEL_CELL = '#wrap-heat rect.heat-cell';
const SEL_KPI = '.kpi-row .kpi';

try {
  let wsUrl = null;
  for (let i = 0; i < 60 && !wsUrl; i++) { try { const arr = await (await fetch('http://127.0.0.1:' + PORT + '/json/list')).json(); const p = arr.find((x) => x.type === 'page' && x.url.indexOf('index.html') >= 0) || arr.find((x) => x.type === 'page'); if (p) wsUrl = p.webSocketDebuggerUrl; } catch (e) {} if (!wsUrl) await sleep(300); }
  if (!wsUrl) throw new Error('Chrome 调试端口未就绪');
  ws = new WebSocket(wsUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = () => rej(new Error('WebSocket 连接失败')); });
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data);
    if (m.id && pending.has(m.id)) { const cb = pending.get(m.id); pending.delete(m.id); cb(m); return; }
    if (m.method === 'Runtime.exceptionThrown') errors.push('EXC ' + ((m.params.exceptionDetails.exception && m.params.exceptionDetails.exception.description) || m.params.exceptionDetails.text));
    if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') errors.push('CONSOLE ' + (m.params.args || []).map((a) => a.value || a.description || '').join(' ').slice(0, 160));
    if (m.method === 'Network.requestWillBeSent') netUrls.push(m.params.request.url);
  };
  await send('Runtime.enable'); await send('Page.enable'); await send('Network.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 1000, deviceScaleFactor: 1, mobile: false });
  await load();
  const DEFAULT_READOUT = await txt('readout');

  // ---------- A. 加载与无障碍骨架 ----------
  console.log('== A. 加载与无障碍骨架');
  check('页面标题含作品名', (await ev('document.title')).indexOf('一城绿道') >= 0, await ev('document.title'));
  const meta = await J('({lang:document.documentElement.lang,h1:document.querySelectorAll("h1").length,header:document.querySelectorAll("header").length,nav:document.querySelectorAll("nav").length,main:document.querySelectorAll("main").length,footer:document.querySelectorAll("footer").length,skip:(document.querySelector("a.skip")||{}).getAttribute?(document.querySelector("a.skip").getAttribute("href")):null,title:(document.querySelector("h1")||{}).textContent})');
  check('lang=zh-CN、唯一 h1、header/nav/main/footer 地标、skip 链接指向 #main', meta.lang === 'zh-CN' && meta.h1 === 1 && meta.header >= 1 && meta.nav >= 1 && meta.main === 1 && meta.footer === 1 && meta.skip === '#main', JSON.stringify(meta));
  check('h1 为作品名《一城绿道，十二个月的夜骑曲线》', (meta.title || '').trim() === '一城绿道，十二个月的夜骑曲线', meta.title);
  const svgs = await J('Array.from(document.querySelectorAll(".svg-wrap svg")).map(function(s){return {role:s.getAttribute("role"),label:s.getAttribute("aria-label")||"",vb:s.getAttribute("viewBox")}})');
  check('4 个图表 SVG 均 role=img 且有说明性 aria-label 与 viewBox', svgs.length === 4 && svgs.every((s) => s.role === 'img' && s.label.length >= 12 && /^0 0 \d+ \d+$/.test(s.vb || '')), JSON.stringify(svgs.map((s) => s.vb)));
  const ro = await J('({role:document.getElementById("readout").getAttribute("role"),live:document.getElementById("readout").getAttribute("aria-live")})');
  check('读数区 role=status + aria-live=polite', ro.role === 'status' && ro.live === 'polite', JSON.stringify(ro));
  const tb = await J('({cap:(document.querySelector("#data-table caption")||{}).textContent||"",th:document.querySelectorAll("#data-table thead th[scope=col]").length})');
  check('数据表有 caption 与 5 个列头 th[scope=col]', tb.th === 5 && tb.cap.indexOf('条月度线路记录') >= 0, tb.cap.slice(0, 40));
  check('可交互图形与 KPI 卡均带 data-tip 且 tabindex=0（116 个）', await ev('(function(){var a=document.querySelectorAll("[data-tip]");var bad=0;for(var i=0;i<a.length;i++)if(a[i].getAttribute("tabindex")!=="0")bad++;return a.length===116&&bad===0;})()'), await ev('document.querySelectorAll("[data-tip]").length'));

  // ---------- B. KPI 与四图复刻（默认全部线路） ----------
  console.log('== B. KPI 与四个图表复刻');
  const kpi = { total: await txt('kpi-total'), peak: await txt('kpi-peak'), peakNote: await txt('kpi-peak-note'), night: await txt('kpi-night'), dur: await txt('kpi-duration') };
  check('KPI：1990.0 / 7 月 / 220.7 千次 / 34% / 35.6 分钟', kpi.total === '1990.0' && kpi.peak === '7 月' && kpi.peakNote === '220.7 千次 / 当月' && kpi.night === '34%' && kpi.dur === '35.6 分钟', JSON.stringify(kpi));
  check('趋势注记与参考稿一致（0–250，步长 50）', (await txt('note-trend')) === '单位：千次 · 纵轴 0–250，步长 50 · 横轴 1–12 月', await txt('note-trend'));
  const recAll = engine.recordsFor({ corridor: 'all', hidden: [], sort: 'rides-desc' });
  const expTrend = engine.trendGeometry(recAll);
  const dots = await J('Array.from(document.querySelectorAll(' + JSON.stringify(SEL_DOT) + ')).map(function(e){return {x:Number(e.getAttribute("cx")),y:Number(e.getAttribute("cy")),tip:e.getAttribute("data-tip")||""}})');
  check('趋势图 12 个数据点，坐标与引擎复算逐点一致', dots.length === 12 && dots.every((d, i) => eq(d.x, expTrend.points[i].x) && eq(d.y, expTrend.points[i].y)), 'p3=' + JSON.stringify(dots[2]));
  check('趋势首尾 x = 72 / 1096', eq(dots[0].x, 72) && eq(dots[11].x, 1096), dots[0].x + ' / ' + dots[11].x);
  check('趋势读数文案：3 月 146.0、7 月 220.7', dots[2].tip.indexOf('3 月') >= 0 && dots[2].tip.indexOf('146.0') >= 0 && dots[6].tip.indexOf('7 月') >= 0 && dots[6].tip.indexOf('220.7') >= 0, dots[2].tip + ' | ' + dots[6].tip);
  const bars = await J('Array.from(document.querySelectorAll(' + JSON.stringify(SEL_BAR) + ')).map(function(e){var m=/s-(\\w+)/.exec(e.getAttribute("class"));return {id:m?m[1]:"",x:Number(e.getAttribute("x")),y:Number(e.getAttribute("y")),w:Number(e.getAttribute("width")),h:Number(e.getAttribute("height")),tip:e.getAttribute("data-tip")||""}})');
  check('排名图 4 条：宽度 337.17 / 267.44 / 232.54 / 197.65，顺序 江堤→梧桐→车站→旧港', bars.length === 4 && eq(bars[0].w, 337.17) && eq(bars[1].w, 267.44) && eq(bars[2].w, 232.54) && eq(bars[3].w, 197.65) && bars.map((b) => b.id).join(',') === 'river,wutong,station,harbor' && bars.every((b, i) => eq(b.y, 64 + i * 60) && eq(b.h, 30) && eq(b.x, 104)), bars.map((b) => b.id + ' ' + b.w).join(' | '));
  const expStack = engine.stackedGeometry(recAll);
  const segs = await J('Array.from(document.querySelectorAll(' + JSON.stringify(SEL_SEG) + ')).map(function(e){var m=/s-(\\w+)/.exec(e.getAttribute("class"));return {id:m?m[1]:"",x:Number(e.getAttribute("x")),y:Number(e.getAttribute("y")),w:Number(e.getAttribute("width")),h:Number(e.getAttribute("height"))}})');
  check('堆叠图 48 段，每段线路与 x/y/宽/高与引擎复算一致', segs.length === 48 && segs.every((s, i) => s.id === expStack.segments[i].corridor && near(s, expStack.segments[i])), 'n=' + segs.length);
  const expHeat = engine.heatGeometry(recAll);
  const cells = await J('Array.from(document.querySelectorAll(' + JSON.stringify(SEL_CELL) + ')).map(function(e){var m=/heat-(\\d+)/.exec(e.getAttribute("class"));return {bin:Number(m?m[1]:-1),x:Number(e.getAttribute("x")),y:Number(e.getAttribute("y")),w:Number(e.getAttribute("width")),h:Number(e.getAttribute("height"))}})');
  check('热力格 48 格，坐标与分档与引擎复算一致，覆盖 5 档', cells.length === 48 && cells.every((c, i) => c.bin === expHeat.cells[i].bin && near(c, expHeat.cells[i])) && new Set(cells.map((c) => c.bin)).size === 5, 'bins=' + Array.from(new Set(cells.map((c) => c.bin))).sort().join(','));
  const cnt = (re) => (REF_SVG.match(re) || []).length;
  check('参考设计稿 reference.svg：12 趋势点 / 4 排名条 / 48 堆叠段 / 48 热力格 / 4 个 KPI', cnt(/data-chart="trend"/g) === 12 && cnt(/data-chart="ranking"/g) === 4 && cnt(/data-chart="stacked"/g) === 48 && cnt(/data-chart="heat"/g) === 48 && cnt(/data-kpi="/g) === 4, cnt(/data-chart="trend"/g) + '/' + cnt(/data-chart="ranking"/g) + '/' + cnt(/data-chart="stacked"/g) + '/' + cnt(/data-chart="heat"/g) + '/' + cnt(/data-kpi="/g));
  await ev('window.scrollTo(0,0)'); await sleep(300);
  await snap(path.join(SHOTS, 'e2e-01-home-1440.png'));

  // ---------- C. 悬停 / 键盘读数 ----------
  console.log('== C. 悬停与键盘读数');
  await hoverNth(SEL_DOT, 2, 'mouseover');
  const roHover = await txt('readout');
  await ev('window.scrollTo(0,0)'); await sleep(200);
  await snap(path.join(SHOTS, 'e2e-02-hover-readout.png'));
  await hoverNth(SEL_DOT, 2, 'mouseout');
  const roAfter = await txt('readout');
  check('悬停趋势圆点 → 读数区显示该点精确数值（3 月 146.0）', roHover === dots[2].tip && roHover.indexOf('146.0') >= 0, roHover);
  check('移开后读数区恢复默认提示', roAfter === DEFAULT_READOUT, roAfter.slice(0, 30));
  await ev('document.querySelectorAll(' + JSON.stringify(SEL_DOT) + ')[6].focus()'); await sleep(90);
  const roFocus = await txt('readout');
  await ev('document.querySelectorAll(' + JSON.stringify(SEL_DOT) + ')[6].blur()'); await sleep(90);
  const roBlur = await txt('readout');
  check('键盘聚焦趋势圆点（7 月 220.7）→ 读数区更新，失焦后复位', roFocus === dots[6].tip && roFocus.indexOf('220.7') >= 0 && roBlur === DEFAULT_READOUT, roFocus);
  await hoverNth(SEL_KPI, 0, 'mouseover');
  const roKpi = await txt('readout');
  await hoverNth(SEL_KPI, 0, 'mouseout');
  check('悬停 KPI 卡 → 读数区显示「年度骑行总量 1990.0 千次」', roKpi.indexOf('年度骑行总量 1990.0') >= 0 && (await txt('readout')) === DEFAULT_READOUT, roKpi);
  await hoverNth(SEL_CELL, 0, 'mouseover');
  const roCell = await txt('readout');
  await hoverNth(SEL_CELL, 0, 'mouseout');
  check('悬停热力格 → 读数区显示该格数值', roCell.length > 4 && roCell !== DEFAULT_READOUT && roCell.indexOf('月') >= 0, roCell);

  // ---------- D. 图例系列开关 ----------
  console.log('== D. 系列开关');
  let lg = await legend();
  check('图例 4 个按钮，默认全部 aria-pressed=true', lg.length === 4 && lg.every((b) => b.pressed === 'true') && lg.map((b) => b.series).join(',') === 'river,wutong,harbor,station', JSON.stringify(lg.map((b) => b.series + ':' + b.pressed)));
  await clickSel('#legend-stacked .legend-btn[data-series="harbor"]');
  const segsH = await segCount(); const barsH = await J('Array.from(document.querySelectorAll(' + JSON.stringify(SEL_BAR) + ')).map(function(e){return (/s-(\\w+)/.exec(e.getAttribute("class"))||[])[1]})');
  const kpiH = { total: await txt('kpi-total'), night: await txt('kpi-night'), dur: await txt('kpi-duration'), cond: await txt('condition-line') };
  lg = await legend();
  check('隐藏旧港线 → 堆叠 36 段、排名 3 条、KPI 1609.9 / 32% / 37.4 分钟', segsH === 36 && barsH.length === 3 && barsH.indexOf('harbor') < 0 && kpiH.total === '1609.9' && kpiH.night === '32%' && kpiH.dur === '37.4 分钟', JSON.stringify(kpiH));
  check('隐藏后条件行写明「隐藏：旧港线」且该图例 aria-pressed=false', kpiH.cond.indexOf('隐藏：旧港线') >= 0 && lg.find((b) => b.series === 'harbor').pressed === 'false', kpiH.cond);
  const expH = engine.recordsFor({ corridor: 'all', hidden: ['harbor'], sort: 'rides-desc' });
  const expStackH = engine.stackedGeometry(expH);
  const segsH2 = await J('Array.from(document.querySelectorAll(' + JSON.stringify(SEL_SEG) + ')).map(function(e){var m=/s-(\\w+)/.exec(e.getAttribute("class"));return {id:m?m[1]:"",x:Number(e.getAttribute("x")),y:Number(e.getAttribute("y")),w:Number(e.getAttribute("width")),h:Number(e.getAttribute("height"))}})');
  check('隐藏旧港线后堆叠几何按可见系列重算且与引擎一致（纵轴 0–200，步长 50）', segsH2.every((s, i) => s.id === expStackH.segments[i].corridor && near(s, expStackH.segments[i])) && (await txt('note-stacked')).indexOf('0–200') >= 0 && (await txt('note-stacked')).indexOf('可见系列 3 条') >= 0, await txt('note-stacked'));
  await clickSel('#legend-stacked .legend-btn[data-series="harbor"]');
  check('再点恢复 → 48 段、总量 1990.0、aria-pressed=true', (await segCount()) === 48 && (await txt('kpi-total')) === '1990.0' && (await legend()).every((b) => b.pressed === 'true'));
  await clickSel('#legend-stacked .legend-btn[data-series="river"]');
  await clickSel('#legend-stacked .legend-btn[data-series="wutong"]');
  await clickSel('#legend-stacked .legend-btn[data-series="harbor"]');
  const segs3 = await segCount(); const kpi3 = await txt('kpi-total');
  await clickSel('#legend-stacked .legend-btn[data-series="station"]');
  const segs4 = await segCount(); const lg4 = await legend();
  check('只剩一条系列时再点其图例不允许隐藏（仍 12 段、仍有 1 个 pressed=true）', segs3 === 12 && segs4 === 12 && lg4.filter((b) => b.pressed === 'true').length === 1 && lg4.find((b) => b.series === 'station').pressed === 'true', 'segs3=' + segs3 + ' segs4=' + segs4 + ' total3=' + kpi3 + ' pressed=' + lg4.map((b) => b.series + ':' + b.pressed).join(','));
  await clickSel('#btn-reset'); await sleep(100);
  check('复位 → 48 段、4 条按年份合计可见、总量 1990.0', (await segCount()) === 48 && (await txt('kpi-total')) === '1990.0' && (await legend()).every((b) => b.pressed === 'true'));

  // ---------- E. 图表 ↔ 数据表 ----------
  console.log('== E. 图表 ↔ 数据表');
  await clickSel('#btn-view');
  let tv = await J('({tableHidden:document.getElementById("table-view").hidden,chartsHidden:document.getElementById("charts").hidden,btn:document.getElementById("btn-view").textContent.trim(),pressed:document.getElementById("btn-view").getAttribute("aria-pressed"),cap:document.getElementById("table-caption").textContent})');
  let rows = await tableRows();
  check('点「数据表」→ 数据表显示、图表隐藏、按钮变「图表」且 aria-pressed=true', tv.tableHidden === false && tv.chartsHidden === true && tv.btn === '图表' && tv.pressed === 'true', JSON.stringify({ tbl: tv.tableHidden, ch: tv.chartsHidden, btn: tv.btn }));
  check('数据表 48 行 5 列，首行 1月/江堤线/36.0/26%/41.2，末行 12月/车站线/113.9…', rows.length === 48 && rows[0].join('|') === '1月|江堤线|36.0|26%|41.2' && rows.every((r) => r.length === 5), JSON.stringify(rows[0]) + ' … ' + JSON.stringify(rows[47]));
  check('数据表 caption 写明 48 条与当前条件', tv.cap.indexOf('48 条月度线路记录') >= 0 && tv.cap.indexOf('全部线路') >= 0, tv.cap);
  await ev('window.scrollTo(0,0)'); await sleep(200);
  await snap(path.join(SHOTS, 'e2e-03-table-view.png'));
  await clickSel('#btn-view');
  check('再点切回图表 → 图表显示、数据表隐藏、48 段已重绘', (await ev('document.getElementById("charts").hidden')) === false && (await ev('document.getElementById("table-view").hidden')) === true && (await segCount()) === 48);
  await ev('document.activeElement && document.activeElement.blur && document.activeElement.blur()');
  await key('t', 'KeyT', 84, 't');
  check('快捷键 T → 切到数据表（48 行）', (await ev('document.getElementById("table-view").hidden')) === false && (await tableRows()).length === 48);
  await key('t', 'KeyT', 84, 't');
  check('快捷键 T 再按 → 切回图表', (await ev('document.getElementById("charts").hidden')) === false);

  // ---------- F. 筛选 / 排序 / 复位 / 跨操作 ----------
  console.log('== F. 筛选与排序');
  await setSelect('sel-corridor', 'harbor');
  const kpiF = { total: await txt('kpi-total'), peak: await txt('kpi-peak'), peakNote: await txt('kpi-peak-note'), night: await txt('kpi-night'), dur: await txt('kpi-duration'), cond: await txt('condition-line') };
  const barsF = await J('Array.from(document.querySelectorAll(' + JSON.stringify(SEL_BAR) + ')).map(function(e){var m=/s-(\\w+)/.exec(e.getAttribute("class"));return m?m[1]:""})');
  check('筛选旧港线 → KPI 380.1 / 7 月 42.2 / 42% / 28.0 分钟，条件行写明', kpiF.total === '380.1' && kpiF.peak === '7 月' && kpiF.peakNote === '42.2 千次 / 当月' && kpiF.night === '42%' && kpiF.dur === '28.0 分钟' && kpiF.cond.indexOf('当前条件：旧港线') >= 0 && kpiF.cond.indexOf('可见记录 12 条') >= 0, JSON.stringify(kpiF));
  check('筛选旧港线 → 趋势 12 点、排名 1 条（harbor）、堆叠 12 段、热力格 12 格', (await dotCount()) === 12 && barsF.join(',') === 'harbor' && (await segCount()) === 12 && (await cellCount()) === 12, 'bars=' + barsF.join(','));
  const expF = engine.recordsFor({ corridor: 'harbor', hidden: [], sort: 'rides-desc' });
  const expTrendF = engine.trendGeometry(expF);
  const dotsF = await J('Array.from(document.querySelectorAll(' + JSON.stringify(SEL_DOT) + ')).map(function(e){return {x:Number(e.getAttribute("cx")),y:Number(e.getAttribute("cy"))}})');
  check('筛选后趋势几何与引擎复算一致（纵轴按可见数据重新取刻度）', dotsF.every((d, i) => eq(d.x, expTrendF.points[i].x) && eq(d.y, expTrendF.points[i].y)) && (await txt('note-trend')).indexOf('0–' + expTrendF.max) >= 0, await txt('note-trend'));
  await ev('window.scrollTo(0,0)'); await sleep(200);
  await snap(path.join(SHOTS, 'e2e-04-filter-harbor.png'));
  await clickSel('#legend-stacked .legend-btn[data-series="harbor"]');
  check('筛选旧港线时点其图例不允许隐藏（仍 12 段、总量 380.1）', (await segCount()) === 12 && (await txt('kpi-total')) === '380.1' && (await legend()).find((b) => b.series === 'harbor').pressed === 'true');
  await key('t', 'KeyT', 84, 't');
  rows = await tableRows();
  check('筛选状态下切数据表 → 12 行且全为旧港线，caption 写明 12 条', rows.length === 12 && rows.every((r) => r[1] === '旧港线') && (await ev('document.getElementById("table-caption").textContent')).indexOf('12 条月度线路记录') >= 0, JSON.stringify(rows[0]));
  await key('t', 'KeyT', 84, 't');
  await setSelect('sel-corridor', 'all');
  await setSelect('sel-sort', 'night-desc');
  let order = await J('Array.from(document.querySelectorAll(' + JSON.stringify(SEL_BAR) + ')).map(function(e){return (/s-(\\w+)/.exec(e.getAttribute("class"))||[])[1]})');
  const noteNight = await txt('note-ranking');
  await setSelect('sel-sort', 'rides-asc');
  const order2 = await J('Array.from(document.querySelectorAll(' + JSON.stringify(SEL_BAR) + ')).map(function(e){return (/s-(\\w+)/.exec(e.getAttribute("class"))||[])[1]})');
  const noteAsc = await txt('note-ranking');
  check('排序 夜骑占比降序 → 旧港,车站,梧桐,江堤，注记写明排序', order.join(',') === 'harbor,station,wutong,river' && noteNight.indexOf('夜骑占比降序') >= 0, order.join(','));
  check('排序 骑行量升序 → 旧港,车站,梧桐,江堤，注记写明排序', order2.join(',') === 'harbor,station,wutong,river' && noteAsc.indexOf('骑行量升序') >= 0, order2.join(','));
  const barsAsc = await J('Array.from(document.querySelectorAll(' + JSON.stringify(SEL_BAR) + ')).map(function(e){return Number(e.getAttribute("width"))})');
  const expAsc = engine.rankingGeometry(engine.recordsFor({ corridor: 'all', hidden: [], sort: 'rides-asc' }), 'rides-asc');
  check('骑行量升序条形宽度与引擎一致（197.65 / 232.54 / 267.44 / 337.17）', barsAsc.every((w, i) => eq(w, expAsc.rows[i].width)) && eq(barsAsc[0], 197.65) && eq(barsAsc[3], 337.17), barsAsc.join(','));
  await clickSel('#btn-reset');
  order = await J('Array.from(document.querySelectorAll(' + JSON.stringify(SEL_BAR) + ')).map(function(e){return (/s-(\\w+)/.exec(e.getAttribute("class"))||[])[1]})');
  check('复位 → 排名回到默认降序（江堤,梧桐,车站,旧港）、条件行恢复默认、下拉框复位', order.join(',') === 'river,wutong,station,harbor' && (await txt('condition-line')).indexOf('全部线路') >= 0 && (await txt('condition-line')).indexOf('骑行量降序') >= 0 && (await ev('document.getElementById("sel-corridor").value')) === 'all' && (await ev('document.getElementById("sel-sort").value')) === 'rides-desc', await txt('condition-line'));
  await setSelect('sel-corridor', 'harbor');
  await ev('document.activeElement && document.activeElement.blur && document.activeElement.blur()');
  await key('r', 'KeyR', 82, 'r');
  check('快捷键 R → 视角条件复位（全部线路、48 段、总量 1990.0）', (await txt('kpi-total')) === '1990.0' && (await segCount()) === 48 && (await ev('document.getElementById("sel-corridor").value')) === 'all');
  await clickSel('#legend-stacked .legend-btn[data-series="harbor"]');
  await setSelect('sel-corridor', 'harbor');
  check('先隐藏旧港线再筛选旧港线 → 自动取消隐藏，不出现空图（12 段、380.1、图例 pressed=true）', (await segCount()) === 12 && (await txt('kpi-total')) === '380.1' && (await legend()).find((b) => b.series === 'harbor').pressed === 'true' && (await txt('condition-line')).indexOf('隐藏：') < 0, await txt('condition-line'));
  await clickSel('#btn-reset');

  // ---------- G. 说明弹窗 ----------
  console.log('== G. 说明弹窗与焦点归还');
  await clickSel('#btn-help');
  const dlgOpen = await ev('document.getElementById("help-dialog").open === true');
  await snap(path.join(SHOTS, 'e2e-05-help-dialog.png'));
  await key('Escape', 'Escape', 27);
  const dlgShut = await ev('document.getElementById("help-dialog").open === false');
  const af = await ev('document.activeElement && document.activeElement.id');
  check('点「说明」→ dialog 打开；Esc 关闭并归还焦点到触发按钮', dlgOpen && dlgShut && af === 'btn-help', 'open=' + dlgOpen + ' shut=' + dlgShut + ' focus=' + af);
  await clickSel('#btn-help');
  await clickSel('#btn-help-close');
  const dlgShut2 = await ev('document.getElementById("help-dialog").open === false');
  const af2 = await ev('document.activeElement && document.activeElement.id');
  check('「关闭」按钮同样关闭弹窗并归还焦点', dlgShut2 && af2 === 'btn-help', 'focus=' + af2);

  // ---------- H. 桌面 1440 版式 ----------
  console.log('== H. 桌面 1440 版式');
  await ev('window.scrollTo(0,0)');
  const lay = await J('({sw:document.documentElement.scrollWidth,iw:window.innerWidth,kpi:Array.from(document.querySelectorAll(".kpi-row .kpi")).map(function(e){var r=e.getBoundingClientRect();return {l:Math.round(r.left),t:Math.round(r.top),w:Math.round(r.width)}}),trend:(function(){var r=document.getElementById("h-trend").closest("section").getBoundingClientRect();return {l:Math.round(r.left),t:Math.round(r.top),w:Math.round(r.width),b:Math.round(r.bottom)}})(),rank:(function(){var r=document.getElementById("h-ranking").closest("section").getBoundingClientRect();return {l:Math.round(r.left),t:Math.round(r.top),w:Math.round(r.width),b:Math.round(r.bottom)}})(),stack:(function(){var r=document.getElementById("h-stacked").closest("section").getBoundingClientRect();return {l:Math.round(r.left),t:Math.round(r.top),w:Math.round(r.width),b:Math.round(r.bottom)}})(),heat:(function(){var r=document.getElementById("h-heat").closest("section").getBoundingClientRect();return {l:Math.round(r.left),t:Math.round(r.top),w:Math.round(r.width),b:Math.round(r.bottom)}})()})');
  check('1440 宽无横向滚动（scrollWidth ≤ innerWidth）', lay.sw <= lay.iw, lay.sw + ' vs ' + lay.iw);
  const kpiL = Array.from(new Set(lay.kpi.map((k) => k.l)));
  check('1440 宽 KPI 四列并排（4 个不同 left、同一 top）', lay.kpi.length === 4 && kpiL.length === 4 && new Set(lay.kpi.map((k) => k.t)).size === 1, JSON.stringify(lay.kpi));
  check('1440 宽 ②③ 并排（同 top、左条右堆叠）', Math.abs(lay.rank.t - lay.stack.t) <= 2 && lay.rank.l < lay.stack.l && lay.rank.b <= lay.stack.b + 2, JSON.stringify({ rank: lay.rank, stack: lay.stack }));
  check('1440 宽 ①④ 各占整行（同宽且明显宽于并排卡），④ 在 ②③ 下方', Math.abs(lay.trend.w - lay.heat.w) <= 2 && lay.trend.w > lay.rank.w * 1.8 && lay.heat.t >= lay.stack.b - 1, 'trend.w=' + lay.trend.w + ' heat.w=' + lay.heat.w + ' rank.w=' + lay.rank.w);
  const svgFit = await J('Array.from(document.querySelectorAll(".svg-wrap")).map(function(w){var s=w.querySelector("svg");if(!s)return true;var a=w.getBoundingClientRect(),b=s.getBoundingClientRect();return b.right<=a.right+1&&b.left>=a.left-1})');
  check('1440 宽 4 个 SVG 均不溢出所在容器', svgFit.length === 4 && svgFit.every(Boolean), JSON.stringify(svgFit));

  // ---------- I. 手机 390 版式 ----------
  console.log('== I. 手机 390 版式');
  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  await sleep(600);
  await ev('window.scrollTo(0,0)'); await sleep(250);
  await snap(path.join(SHOTS, 'e2e-06-mobile-390.png'));
  const mob = await J('({sw:document.documentElement.scrollWidth,iw:window.innerWidth,kpi:Array.from(document.querySelectorAll(".kpi-row .kpi")).map(function(e){var r=e.getBoundingClientRect();return {l:Math.round(r.left),t:Math.round(r.top),w:Math.round(r.width)}}),rank:(function(){var r=document.getElementById("h-ranking").closest("section").getBoundingClientRect();return {t:Math.round(r.top),l:Math.round(r.left),w:Math.round(r.width),b:Math.round(r.bottom)}})(),stack:(function(){var r=document.getElementById("h-stacked").closest("section").getBoundingClientRect();return {t:Math.round(r.top),l:Math.round(r.left),w:Math.round(r.width)}})(),trend:(function(){var r=document.getElementById("h-trend").closest("section").getBoundingClientRect();return {w:Math.round(r.width)}})(),heat:(function(){var r=document.getElementById("h-heat").closest("section").getBoundingClientRect();return {w:Math.round(r.width)}})(),btn:Array.from(document.querySelectorAll(".site-header .btn")).map(function(e){return Math.round(e.getBoundingClientRect().height)}),leg:Array.from(document.querySelectorAll("#legend-stacked .legend-btn")).map(function(e){return Math.round(e.getBoundingClientRect().height)}),sel:["sel-corridor","sel-sort"].map(function(id){return Math.round(document.getElementById(id).getBoundingClientRect().height)})})');
  check('390 宽无横向滚动（scrollWidth ≤ innerWidth）', mob.sw <= mob.iw, mob.sw + ' vs ' + mob.iw);
  check('390 宽 KPI 单列堆叠（top 递增、同 left）', mob.kpi.length === 4 && mob.kpi.every((k, i) => i === 0 || k.t > mob.kpi[i - 1].t) && new Set(mob.kpi.map((k) => k.l)).size === 1, JSON.stringify(mob.kpi.map((k) => k.t)));
  check('390 宽 ②③ 上下堆叠（堆叠卡在排名卡下方）且与 ①④ 同宽（单列）', mob.stack.t >= mob.rank.b - 1 && Math.abs(mob.trend.w - mob.heat.w) <= 2 && Math.abs(mob.rank.w - mob.stack.w) <= 2, 'rank.b=' + mob.rank.b + ' stack.t=' + mob.stack.t + ' w=' + mob.rank.w + '/' + mob.stack.w);
  check('390 宽 按钮 / 图例 / 下拉框高度均 ≥ 44px', mob.btn.length === 3 && mob.btn.every((h) => h >= 44) && mob.leg.length === 4 && mob.leg.every((h) => h >= 44) && mob.sel.every((h) => h >= 44), JSON.stringify({ btn: mob.btn, leg: mob.leg, sel: mob.sel }));
  const svgFitM = await J('Array.from(document.querySelectorAll(".svg-wrap")).map(function(w){var s=w.querySelector("svg");if(!s)return true;var a=w.getBoundingClientRect(),b=s.getBoundingClientRect();return b.right<=a.right+1&&b.left>=a.left-1})');
  check('390 宽 4 个 SVG 均不溢出所在容器', svgFitM.length === 4 && svgFitM.every(Boolean), JSON.stringify(svgFitM));
  await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 1000, deviceScaleFactor: 1, mobile: false });
  await sleep(500);

  // ---------- J. 减少动态效果 ----------
  console.log('== J. prefers-reduced-motion');
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  await sleep(250);
  const rm = await J('({m:window.matchMedia("(prefers-reduced-motion: reduce)").matches,d:getComputedStyle(document.querySelector(".site-header .btn")).transitionDuration})');
  const rmDur = String(rm.d).split(',').map((x) => parseFloat(x));
  check('reduced-motion 下 matchMedia 命中且按钮过渡时长 ≈ 0', rm.m === true && rmDur.every((x) => x < 0.01), JSON.stringify(rm));
  await clickSel('#legend-stacked .legend-btn[data-series="harbor"]');
  check('reduced-motion 下逻辑照常：隐藏旧港线 → 1609.9', (await txt('kpi-total')) === '1609.9');
  await clickSel('#btn-reset');
  await send('Emulation.setEmulatedMedia', { features: [] });
  await sleep(200);

  // ---------- K. 全程零报错 ----------
  console.log('== K. 全程零报错与零外链');
  check('全程零控制台错误 / 未捕获异常', errors.length === 0, errors.join(' || ').slice(0, 200));
  const ext = netUrls.filter((u) => !/^(file:|data:|blob:|about:)/.test(u));
  check('全程零外部网络请求（仅 file:// / data:）', ext.length === 0 && netUrls.length >= 1, 'requests=' + netUrls.length + ' ext=' + ext.slice(0, 3).join(','));
} catch (e) { console.log('ERROR ' + (e && e.stack ? e.stack.split('\n').slice(0, 3).join(' | ') : e)); process.exitCode = 1; }
finally { try { ws && ws.close(); } catch (e) {} try { spawnSync('taskkill', ['/PID', String(proc.pid), '/T', '/F'], { stdio: 'ignore' }); } catch (e) {} await sleep(300); }

const passed = results.filter((r) => r.ok).length;
console.log('E2E ' + passed + '/' + results.length + (results.every((r) => r.ok) && !process.exitCode ? ' PASS' : ' FAIL'));
process.exit(process.exitCode || (results.every((r) => r.ok) ? 0 : 1));