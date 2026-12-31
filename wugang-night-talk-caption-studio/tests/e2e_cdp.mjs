// tests/e2e_cdp.mjs — 《雾港夜话》字幕条动效工作台 浏览器端到端验收（零 npm 依赖：Node 22+ 内置 WebSocket/fetch + 本机 Chrome 无头）
// 用法（题包根目录）：node tests/e2e_cdp.mjs     退出码 0 = 全部通过
import { spawn } from 'child_process';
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
const PORT = Number(process.env.CDP_PORT || 9487);
const candidates = [process.env.CHROME_PATH, 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe', '/usr/bin/google-chrome'].filter(Boolean);
const CHROME = candidates.find((p) => fs.existsSync(p));
if (!CHROME) { console.log('FAIL 找不到 Chrome/Edge，可用环境变量 CHROME_PATH 指定'); process.exit(2); }
const UDD = path.join(os.tmpdir(), 'chrome_e2e_wugang_' + process.pid);
fs.rmSync(UDD, { recursive: true, force: true });
const child = spawn(CHROME, ['--headless=new', '--remote-debugging-port=' + PORT, '--user-data-dir=' + UDD, '--window-size=1440,1000', '--no-first-run', '--no-default-browser-check', '--disable-extensions', '--hide-scrollbars', 'about:blank'], { stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let ws, seq = 0; const pending = new Map(); const errors = []; const netUrls = []; const results = [];
function check(name, cond, detail) {
  results.push({ name, ok: !!cond });
  console.log((cond ? 'PASS ' : 'FAIL ') + name + (detail ? ' :: ' + String(detail).replace(/\s+/g, ' ').slice(0, 180) : ''));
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
async function snap(file, full) {
  let params = { format: 'png' };
  if (full) {
    const m = await send('Page.getLayoutMetrics');
    const cs = m.cssContentSize || m.contentSize;
    params = { format: 'png', captureBeyondViewport: true, clip: { x: 0, y: 0, width: Math.ceil(cs.width), height: Math.ceil(cs.height), scale: 1 } };
  }
  const r = await send('Page.captureScreenshot', params);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, Buffer.from(r.data, 'base64'));
  return fs.statSync(file).size;
}
async function load(url) {
  await send('Page.navigate', { url: url || PAGE });
  await sleep(900);
  for (let i = 0; i < 40; i++) { if ((await ev('document.readyState')) === 'complete') break; await sleep(150); }
  await sleep(400);
}
async function key(k, code, vk, mods) {
  const b = { key: k, code: code, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk, modifiers: mods || 0 };
  await send('Input.dispatchKeyEvent', Object.assign({ type: 'keyDown' }, b));
  await send('Input.dispatchKeyEvent', Object.assign({ type: 'keyUp' }, b));
  await sleep(140);
}
const txt = (id) => ev('document.getElementById(' + JSON.stringify(id) + ').textContent.trim().replace(/\\s+/g, " ")');
const T = () => ev('window.__captionbar.getTime()');
const clickId = async (id) => { await ev('document.getElementById(' + JSON.stringify(id) + ').click()'); await sleep(120); };
const blur = () => ev('(document.activeElement && document.activeElement.blur) ? document.activeElement.blur() : 0');
const rect = (sel) => J('(function(){var e=document.querySelector(' + JSON.stringify(sel) + ');if(!e)return null;var r=e.getBoundingClientRect();return {l:Math.round(r.left*10)/10,t:Math.round(r.top*10)/10,r:Math.round(r.right*10)/10,b:Math.round(r.bottom*10)/10,w:Math.round(r.width*10)/10,h:Math.round(r.height*10)/10}})()');
const near = (a, b, e) => Math.abs(a - b) <= (e || 0.011);
const setSelect = async (id, v) => { await ev('(function(){var s=document.getElementById(' + JSON.stringify(id) + ');s.value=' + JSON.stringify(v) + ';s.dispatchEvent(new Event("change",{bubbles:true}));})()'); await sleep(140); };
const rowCount = () => ev('document.querySelectorAll("#caption-list .caption-row").length');

async function main() {
  let wsUrl = null;
  for (let i = 0; i < 80; i++) {
    try { const list = await (await fetch('http://127.0.0.1:' + PORT + '/json/list')).json(); const pg = list.find((t) => t.type === 'page'); if (pg) { wsUrl = pg.webSocketDebuggerUrl; break; } } catch (e) {}
    await sleep(250);
  }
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
  await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
  await load();

  // ---------- A. 初始骨架 ----------
  console.log('== A. 加载与初始状态');
  const meta = await J('({title:document.title,lang:document.documentElement.lang,h1:document.querySelectorAll("h1").length,main:document.querySelectorAll("main").length,footer:document.querySelectorAll("footer").length,skip:(document.querySelector("a.skip")||{}).getAttribute?(document.querySelector("a.skip").getAttribute("href")):null,stageW:document.getElementById("stage").width,stageH:document.getElementById("stage").height,tlW:document.getElementById("timeline").width,tlH:document.getElementById("timeline").height})');
  check('标题含「雾港夜话」与「字幕条」', meta.title.indexOf('雾港夜话') >= 0 && meta.title.indexOf('字幕条') >= 0, meta.title);
  check('lang=zh-CN、唯一 h1、main/footer 地标、skip 链接指向 #main', meta.lang === 'zh-CN' && meta.h1 === 1 && meta.main === 1 && meta.footer === 1 && meta.skip === '#main', JSON.stringify(meta));
  check('舞台 Canvas 逻辑尺寸 960×540、时间轴 960×64', meta.stageW === 960 && meta.stageH === 540 && meta.tlW === 960 && meta.tlH === 64, meta.stageW + 'x' + meta.stageH + ' / ' + meta.tlW + 'x' + meta.tlH);
  check('初始 t=0：时间 00:00.0 / 01:10.0，激活 c01（章节角标）', (await txt('time-current')) === '00:00.0' && (await txt('time-total')) === '01:10.0' && (await txt('status-ids')) === '激活字幕：c01', await txt('status-ids'));
  check('列表初始 19 行、计数「19 / 19 条」', (await rowCount()) === 19 && (await txt('list-count')) === '19 / 19 条', await txt('list-count'));
  const allIds = await J('Array.from(document.querySelectorAll("#caption-list .caption-row")).map(function(e){return e.getAttribute("data-id")})');
  check('列表顺序与 captions.json 一致（c01…c19）', allIds.join(',') === engine.CAPTIONS.map((c) => c.id).join(','), allIds.slice(0, 5).join(','));
  const a11y = await J('({live:document.querySelectorAll("[aria-live]").length,statusRole:(document.getElementById("status-now")||{}).getAttribute?document.getElementById("status-now").getAttribute("role"):null,slider:(document.getElementById("timeline")||{}).getAttribute?document.getElementById("timeline").getAttribute("role"):null,sliderTab:(document.getElementById("timeline")||{}).getAttribute?document.getElementById("timeline").getAttribute("tabindex"):null,btnNoName:Array.from(document.querySelectorAll("button")).filter(function(b){return !(b.getAttribute("aria-label")||b.textContent.trim())}).length,warnRole:(document.getElementById("editor-warn")||{}).getAttribute?document.getElementById("editor-warn").getAttribute("role"):null})');
  check('无障碍：有 aria-live 区域、status role=status、时间轴 role=slider+tabindex=0、所有按钮有可读名、警告条 role=alert', a11y.live >= 1 && a11y.statusRole === 'status' && a11y.slider === 'slider' && a11y.sliderTab === '0' && a11y.btnNoName === 0 && a11y.warnRole === 'alert', JSON.stringify(a11y));
  check('本地页面无任何外部网络请求（只有 file:// 资源）', netUrls.every((u) => u.indexOf('file://') === 0), netUrls.length + ' urls');

  // ---------- B. 播放控制 ----------
  console.log('== B. 播放 / 暂停 / 步进 / Home / End / 重播');
  await clickId('btn-fwd01');
  check('点 +0.1s → t=0.1', near(await T(), 0.1), await T());
  await clickId('btn-fwd1');
  check('点 +1s → t=1.1', near(await T(), 1.1), await T());
  await clickId('btn-back01');
  check('点 −0.1s → t=1.0', near(await T(), 1.0), await T());
  await clickId('btn-back1');
  check('点 −1s → t=0.0', near(await T(), 0.0), await T());
  await blur();
  await key('ArrowRight', 'ArrowRight', 39); await key('ArrowRight', 'ArrowRight', 39);
  check('键盘 → 两次 → t=0.2', near(await T(), 0.2), await T());
  await key('ArrowRight', 'ArrowRight', 39, 8);
  check('Shift+→ → t=1.2', near(await T(), 1.2), await T());
  await key('ArrowLeft', 'ArrowLeft', 37, 8);
  check('Shift+← → t=0.2', near(await T(), 0.2), await T());
  await key('End', 'End', 35);
  check('End → t=70.0、状态显示空档', near(await T(), 70) && (await txt('status-ids')) === '激活字幕：无' && (await txt('status-now')).indexOf('空档') >= 0, await txt('status-ids'));
  await key('Home', 'Home', 36);
  check('Home → t=0.0', near(await T(), 0.0), await T());
  await clickId('btn-pause');
  const p1 = await ev('document.getElementById("btn-pause").getAttribute("aria-pressed")');
  await sleep(650);
  const tPlaying = await T();
  await clickId('btn-pause');
  const p2 = await ev('document.getElementById("btn-pause").getAttribute("aria-pressed")');
  const tPaused = await T();
  await sleep(300);
  const tPaused2 = await T();
  check('点播放 → aria-pressed=true、时间前进；再点暂停 → false 且时间不再走', p1 === 'true' && p2 === 'false' && tPlaying > 0.25 && tPaused >= tPlaying - 0.0011 && near(tPaused2, tPaused, 0.0011), 'tPlay=' + tPlaying.toFixed(2) + ' tPause=' + tPaused.toFixed(2) + ' later=' + tPaused2.toFixed(2));
  await blur();
  await key(' ', 'Space', 32);
  const p3 = await ev('document.getElementById("btn-pause").getAttribute("aria-pressed")');
  await sleep(350);
  await key(' ', 'Space', 32);
  const p4 = await ev('document.getElementById("btn-pause").getAttribute("aria-pressed")');
  check('空格 播放 / 再按暂停（aria-pressed true → false）', p3 === 'true' && p4 === 'false', p3 + ' → ' + p4);
  await clickId('btn-end');
  check('末尾按钮 → 70.0', near(await T(), 70), await T());
  await clickId('btn-replay');
  await sleep(500);
  const tReplay = await T();
  const pReplay = await ev('document.getElementById("btn-pause").getAttribute("aria-pressed")');
  await clickId('btn-pause');
  check('重播 → 回到 0 并开始播放（aria-pressed=true、t 在前进）', pReplay === 'true' && tReplay > 0 && tReplay < 3, 'tReplay=' + tReplay.toFixed(2));

  // ---------- C. URL 参数与跳转 ----------
  console.log('== C. ?t= 定位与输入框跳转');
  await load(PAGE + '?t=12.6');
  check('?t=12.6 → 时间 00:12.6、激活 c04（引语条）', (await txt('time-current')) === '00:12.6' && (await txt('status-ids')) === '激活字幕：c04' && (await txt('status-now')).indexOf('引语条') >= 0, await txt('status-now'));
  const actRows = await J('Array.from(document.querySelectorAll("#caption-list .caption-row")).filter(function(e){return e.classList.contains("is-active")}).map(function(e){return e.getAttribute("data-id")})');
  check('列表激活高亮仅 c04 一行', actRows.join(',') === 'c04', actRows.join(','));
  await ev('(function(){var i=document.getElementById("jump-input");i.value="27";i.dispatchEvent(new Event("input",{bubbles:true}));})()');
  await clickId('btn-jump');
  check('输入 27 点跳转 → t=27.0、激活 c08（章节角标）', near(await T(), 27) && (await txt('status-ids')) === '激活字幕：c08' && (await txt('status-now')).indexOf('章节角标') >= 0, await txt('status-ids'));
  await ev('(function(){var i=document.getElementById("jump-input");i.value="99";i.dispatchEvent(new Event("input",{bubbles:true}));})()');
  await clickId('btn-jump');
  check('跳转输入越界 99 → 夹到 70.0', near(await T(), 70), await T());

  // ---------- D. 时间轴 ----------
  console.log('== D. 时间轴点击 / 拖动 seek');
  const tlr = await rect('#timeline');
  check('时间轴可见且宽度 > 300', tlr && tlr.w > 300 && tlr.h > 30, JSON.stringify(tlr));
  const mx = (frac) => tlr.l + tlr.w * frac, my = tlr.t + tlr.h / 2;
  await send('Input.dispatchMouseEvent', { type: 'mousePressed', x: mx(0.5), y: my, button: 'left', clickCount: 1 });
  await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: mx(0.5), y: my, button: 'left', clickCount: 1 });
  await sleep(160);
  const tMid = await T();
  check('点击时间轴中点 → t≈35.0（±0.8）', Math.abs(tMid - 35) <= 0.8, tMid);
  await send('Input.dispatchMouseEvent', { type: 'mousePressed', x: mx(0.3), y: my, button: 'left', clickCount: 1 });
  await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: mx(0.6), y: my, button: 'left', buttons: 1 });
  await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: mx(0.99), y: my, button: 'left', buttons: 1 });
  await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: mx(0.99), y: my, button: 'left', clickCount: 1 });
  await sleep(160);
  const tDrag = await T();
  check('从 30% 拖到最右 → t≈70.0（±0.8）', Math.abs(tDrag - 70) <= 0.8, tDrag);
  const ariaTl = await J('({now:document.getElementById("timeline").getAttribute("aria-valuenow"),text:document.getElementById("timeline").getAttribute("aria-valuetext"),max:document.getElementById("timeline").getAttribute("aria-valuemax")})');
  check('时间轴 aria-valuenow / aria-valuetext / aria-valuemax 随 t 更新', Math.abs(Number(ariaTl.now) - tDrag) < 0.11 && ariaTl.max === '70' && ariaTl.text.indexOf(engine.formatTime(tDrag)) === 0, JSON.stringify(ariaTl));

  // ---------- E. 列表联动 ----------
  console.log('== E. 列表点击跳转 / 激活高亮');
  await ev('document.querySelector(".caption-row[data-id=c06]").click()');
  await sleep(180);
  check('点击 c06 行 → t=17.6（该条 start），c06 行 is-selected', near(await T(), 17.6) && (await ev('document.querySelector(".caption-row[data-id=c06]").classList.contains("is-selected")')), await T());
  check('t=17.6 时 c06 为激活行（is-active）', await ev('document.querySelector(".caption-row[data-id=c06]").classList.contains("is-active")'));
  await ev('document.querySelector(".caption-row[data-id=c04]").click()');
  await sleep(180);
  check('点击 c04 行 → t=10.4', near(await T(), 10.4), await T());

  // ---------- F. 筛选 ----------
  console.log('== F. 筛选（样式 × 说话人）');
  await setSelect('filter-style', 'quote');
  check('按样式「引语条」→ 5 行、计数「5 / 19 条」', (await rowCount()) === 5 && (await txt('list-count')) === '5 / 19 条', await txt('list-count'));
  await setSelect('filter-speaker', '老秦');
  const qinQ = await J('Array.from(document.querySelectorAll("#caption-list .caption-row")).map(function(e){return e.getAttribute("data-id")})');
  check('叠加说话人「老秦」→ 仅 c04', qinQ.join(',') === 'c04' && (await txt('list-count')) === '1 / 19 条', qinQ.join(',') + ' / ' + await txt('list-count'));
  await ev('window.__captionbar.setTime(27)'); await sleep(150);
  check('筛选不影响舞台：t=27.0 仍显示 c08', (await txt('status-ids')) === '激活字幕：c08', await txt('status-ids'));
  await setSelect('filter-style', 'all'); await setSelect('filter-speaker', 'all');
  check('两筛选回「全部」→ 19 行', (await rowCount()) === 19 && (await txt('list-count')) === '19 / 19 条');

  // ---------- G. 编辑与超长 ----------
  console.log('== G. 编辑台词 / 超长警告 / 还原');
  await ev('document.querySelector(".caption-row[data-id=c06]").click()');
  await sleep(160);
  const ed0 = await J('({hidden:document.getElementById("editor-body").hidden,val:document.getElementById("editor-text").value,meta:document.getElementById("editor-meta").textContent})');
  check('选中 c06 后编辑器显示原文、上限 34、警告隐藏', ed0.hidden === false && ed0.val === '您把话筒递近一点，浪声太大会盖过人声。' && ed0.meta.indexOf('上限 34') >= 0 && (await ev('document.getElementById("editor-warn").hidden')), ed0.meta);
  const long40 = '末班船十一点半开，风大就再晚一刻，雨大就再等等，等不到人也要开船回家，再等一等吧';
  await ev('(function(){var t=document.getElementById("editor-text");t.value=' + JSON.stringify(long40) + ';t.dispatchEvent(new Event("input",{bubbles:true}));})()');
  await sleep(200);
  const ed1 = await J('({warnHidden:document.getElementById("editor-warn").hidden,warn:document.getElementById("editor-warn").textContent,rowOver:document.querySelector(".caption-row[data-id=c06]").classList.contains("is-over"),rowText:document.querySelector(".caption-row[data-id=c06]\\ .row-text").textContent,live:window.__captionbar.live.filter(function(x){return x.id==="c06"})[0].text,meta:document.getElementById("editor-meta").textContent})');
  check('改成 40 字 → 超长警告条出现且文案为「当前 40 字，超过对话条上限 34 字（超出 6 字）」', ed1.warnHidden === false && ed1.warn.indexOf('当前 40 字') >= 0 && ed1.warn.indexOf('上限 34 字') >= 0 && ed1.warn.indexOf('超出 6 字') >= 0, ed1.warn);
  check('列表该行文本实时变化并带 is-over 警示标记；内存数据同步', ed1.rowOver === true && ed1.rowText === long40 && ed1.live === long40 && ed1.meta.indexOf('40') >= 0, ed1.meta);
  await clickId('btn-revert');
  await sleep(150);
  const ed2 = await J('({val:document.getElementById("editor-text").value,warnHidden:document.getElementById("editor-warn").hidden,rowOver:document.querySelector(".caption-row[data-id=c06]").classList.contains("is-over"),rowText:document.querySelector(".caption-row[data-id=c06]\\ .row-text").textContent})');
  check('点「还原这一条」→ 恢复原文、警告消失、is-over 移除', ed2.val === '您把话筒递近一点，浪声太大会盖过人声。' && ed2.warnHidden === true && ed2.rowOver === false && ed2.rowText === ed2.val, ed2.val);
  await ev('(function(){var t=document.getElementById("editor-text");t.value="短句";t.dispatchEvent(new Event("input",{bubbles:true}));})()');
  await sleep(120);
  await load();
  check('刷新页面 → 编辑改动消失（不用本地存储）', (await ev('document.querySelector(".caption-row[data-id=c06]\\ .row-text").textContent')) === '您把话筒递近一点，浪声太大会盖过人声。');

  // ---------- H. 导出 ----------
  console.log('== H. 导出当前帧 PNG / WebM 分支');
  await load(PAGE + '?t=27');
  await ev('window.__dl=[];window.__oldClick=HTMLAnchorElement.prototype.click;HTMLAnchorElement.prototype.click=function(){if(this.download){window.__dl.push({name:this.download,href:(this.getAttribute("href")||"").slice(0,30),len:(this.getAttribute("href")||"").length});}else{window.__oldClick.apply(this,arguments);}};');
  await clickId('btn-png');
  await sleep(250);
  const dl = await J('window.__dl');
  const note = await txt('export-note');
  check('点「导出当前帧 PNG」→ 触发下载，文件名含时间码 wugang-ep7-00-27-0.png，dataURL 为 PNG 且非空', dl.length === 1 && dl[0].name === 'wugang-ep7-00-27-0.png' && dl[0].href.indexOf('data:image/png') === 0 && dl[0].len > 50000, JSON.stringify(dl));
  check('导出说明更新为「已导出当前帧 PNG：00:27.0（文件名含时间码）」', note.indexOf('已导出当前帧 PNG') >= 0 && note.indexOf('00:27.0') >= 0 && note.indexOf('文件名含时间码') >= 0, note);
  await ev('HTMLAnchorElement.prototype.click=window.__oldClick;');
  const webm = await J('({supported:!!(document.getElementById("stage").captureStream&&typeof MediaRecorder!=="undefined"),disabled:document.getElementById("btn-webm").disabled,label:document.getElementById("btn-webm").getAttribute("aria-label")})');
  check('WebM 按钮启用/禁用与浏览器能力一致（有 captureStream+MediaRecorder → enabled，否则 disabled）', webm.supported ? webm.disabled === false : webm.disabled === true, JSON.stringify(webm));
  const canvasData = await ev('document.getElementById("stage").toDataURL("image/png").length');
  check('舞台 Canvas 画面非空白（toDataURL > 50000 字符）', canvasData > 50000, canvasData);

  // ---------- I. 1440 两栏布局与截图 ----------
  console.log('== I. 1440 两栏布局 + 截图');
  await load();
  const at = async (t, file) => { await ev('window.__captionbar.setTime(' + t + ')'); await sleep(220); if (file) await snap(path.join(SHOTS, file), false); };
  for (const item of [[0.2, 'desktop-1440-t00.2-chapter-enter.png'], [6.9, 'desktop-1440-t06.9-dialogue-enter.png'], [12.6, 'desktop-1440-t12.6-quote.png'], [17.45, 'desktop-1440-t17.45-nameplate-exit.png'], [27.0, 'desktop-1440-t27.0-chapter.png'], [6.5, 'desktop-1440-t06.5-gap.png']]) {
    await at(item[0], item[1]);
  }
  const d1440 = await J('({sw:document.documentElement.scrollWidth,iw:window.innerWidth,stage:(function(){var r=document.querySelector(".stage-card").getBoundingClientRect();return {l:r.left,r:r.right,t:r.top,b:r.bottom,w:r.width}})(),panel:(function(){var r=document.querySelector(".panel").getBoundingClientRect();return {l:r.left,r:r.right,t:r.top,b:r.bottom,w:r.width}})()})');
  check('1440 宽：无横向溢出（scrollWidth ≤ innerWidth）', d1440.sw <= d1440.iw, d1440.sw + ' / ' + d1440.iw);
  check('1440 宽：左舞台卡 + 右面板两栏并排（面板在舞台右侧且顶部大致对齐）', d1440.panel.l >= d1440.stage.r - 2 && Math.abs(d1440.panel.t - d1440.stage.t) < 40, JSON.stringify({ stage: [Math.round(d1440.stage.l), Math.round(d1440.stage.r), Math.round(d1440.stage.t)], panel: [Math.round(d1440.panel.l), Math.round(d1440.panel.r), Math.round(d1440.panel.t)] }));
  await at(17.45, null);
  await snap(path.join(SHOTS, 'desktop-1440-full.png'), true);

  // ---------- J. 390 单列 ----------
  console.log('== J. 390 单列 + 触控尺寸 + 截图');
  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  await sleep(300);
  await load(PAGE + '?t=17.45');
  await sleep(300);
  const d390 = await J('({sw:document.documentElement.scrollWidth,iw:window.innerWidth,stage:(function(){var r=document.querySelector(".stage-card").getBoundingClientRect();return {l:r.left,r:r.right,t:r.top,b:r.bottom,w:r.width}})(),panel:(function(){var r=document.querySelector(".panel").getBoundingClientRect();return {l:r.left,r:r.right,t:r.top,b:r.bottom,w:r.width}})(),smallBtn:Array.from(document.querySelectorAll("button")).filter(function(b){var r=b.getBoundingClientRect();return r.width>0&&r.height<40}).map(function(b){return b.id+":"+Math.round(b.getBoundingClientRect().height)}),minH:Math.min.apply(null,Array.from(document.querySelectorAll("button")).filter(function(b){return b.getBoundingClientRect().height>0}).map(function(b){return b.getBoundingClientRect().height}))})');
  check('390 宽：无横向溢出（scrollWidth ≤ innerWidth）', d390.sw <= d390.iw, d390.sw + ' / ' + d390.iw);
  check('390 宽：单列（面板在舞台下方）', d390.panel.t >= d390.stage.b - 2, 'stageB=' + Math.round(d390.stage.b) + ' panelT=' + Math.round(d390.panel.t));
  check('390 宽：所有可见按钮高度 ≥ 40px', d390.smallBtn.length === 0 && d390.minH >= 40, 'minH=' + Math.round(d390.minH) + ' small=' + d390.smallBtn.join(','));
  await snap(path.join(SHOTS, 'mobile-390-t17.45.png'), false);
  await ev('window.__captionbar.setTime(12.6)'); await sleep(220);
  await snap(path.join(SHOTS, 'mobile-390-full.png'), true);

  // ---------- K. reduced motion ----------
  console.log('== K. prefers-reduced-motion');
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
  await load(PAGE + '?t=12.6');
  check('reduced-motion 下页面正常加载并显示 c04', (await txt('status-ids')) === '激活字幕：c04' && errors.length === 0, errors.join(' | ').slice(0, 200));
  await send('Emulation.setEmulatedMedia', { features: [] });

  // ---------- 汇总 ----------
  check('全程无 console error / 未捕获异常', errors.length === 0, errors.join(' | ').slice(0, 300));
  const pass = results.filter((r) => r.ok).length;
  console.log('E2E ' + pass + '/' + results.length + (pass === results.length ? ' PASS' : ' FAIL'));
  try { ws.close(); } catch (e) {}
  try { child.kill(); } catch (e) {}
  await sleep(300);
  try { fs.rmSync(UDD, { recursive: true, force: true }); } catch (e) {}
  process.exit(pass === results.length ? 0 : 1);
}
main().catch((e) => { console.log('E2E ERROR ' + (e && e.stack || e)); try { child.kill(); } catch (_) {} process.exit(2); });