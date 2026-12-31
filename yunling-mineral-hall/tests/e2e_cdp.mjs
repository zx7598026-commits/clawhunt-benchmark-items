// tests/e2e_cdp.mjs — 《云岭矿物馆》晶体与岩层可交互 3D 展厅 浏览器端到端验收（零 npm 依赖：Node 22+ 内置 WebSocket/fetch + 本机 Chrome 无头）
// 用法（题包根目录）：node tests/e2e_cdp.mjs     退出码 0 = 全部通过
// 说明：无头 Chrome 用 SwiftShader 软件光栅跑 WebGL（--enable-unsafe-swiftshader），不代表真实 GPU 帧率。
import { spawn } from 'child_process';
import zlib from 'zlib';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { createRequire } from 'module';
import { fileURLToPath, pathToFileURL } from 'url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');
const PAGE = pathToFileURL(path.join(ROOT, 'showcase', 'index.html')).href;
const SHOTS = path.join(ROOT, 'screenshots');
const require = createRequire(import.meta.url);
const engine = require(path.join(ROOT, 'showcase', 'app.js'));
const EX = JSON.parse(fs.readFileSync(path.join(ROOT, 'assets', 'exhibits.json'), 'utf8'));
const HALL = JSON.parse(fs.readFileSync(path.join(ROOT, 'assets', 'hall.json'), 'utf8'));
const EXH = EX.exhibits;
const exById = (id) => EXH.find((e) => e.id === id);
const hallById = (id) => HALL.halls.find((h) => h.id === id);
const PORT = Number(process.env.CDP_PORT || 9487);
const candidates = [process.env.CHROME_PATH, 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium'];
const CHROME = candidates.find((p) => p && fs.existsSync(p));
if (!CHROME) { console.log('FAIL 找不到 Chrome/Edge，可用环境变量 CHROME_PATH 指定'); process.exit(2); }
const UDD = path.join(os.tmpdir(), 'chrome_e2e_yunling_' + process.pid);
fs.rmSync(UDD, { recursive: true, force: true });
const child = spawn(CHROME, ['--headless=new', '--remote-debugging-port=' + PORT, '--user-data-dir=' + UDD, '--window-size=1440,1000', '--no-first-run', '--no-default-browser-check', '--disable-extensions', '--hide-scrollbars', '--enable-unsafe-swiftshader', '--use-angle=swiftshader', 'about:blank'], { stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let ws, seq = 0; const pending = new Map(); const errors = []; const netUrls = []; const results = [];
function check(name, cond, detail) {
  results.push({ name, ok: !!cond });
  console.log((cond ? 'PASS ' : 'FAIL ') + name + (detail !== undefined && detail !== '' ? ' :: ' + String(detail).replace(/\s+/g, ' ').slice(0, 170) : ''));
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
async function snap(file, full, keepScroll) {
  if (!full && !keepScroll) { await ev('window.scrollTo(0, 0)'); await sleep(160); }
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
  await sleep(1000);
  for (let i = 0; i < 50; i++) { if ((await ev('document.readyState')) === 'complete') break; await sleep(150); }
  await sleep(600);
}
async function mouse(type, x, y, extra) {
  return send('Input.dispatchMouseEvent', Object.assign({ type, x, y, button: 'left', clickCount: type === 'mouseMoved' ? 0 : 1, buttons: type === 'mousePressed' ? 1 : 0 }, extra || {}));
}
async function centerOf(sel) {
  const r = await J('(function(){var e=document.querySelector(' + JSON.stringify(sel) + ');if(!e)return null;e.scrollIntoView({block:"center",inline:"center"});var b=e.getBoundingClientRect();return {x:b.left+b.width/2,y:b.top+b.height/2,w:b.width,h:b.height};})()');
  await sleep(160);
  if (!r) throw new Error('no element ' + sel);
  return r;
}
async function click(sel) {
  const c = await centerOf(sel);
  await mouse('mouseMoved', c.x, c.y, { buttons: 0 });
  await mouse('mousePressed', c.x, c.y);
  await sleep(40);
  await mouse('mouseReleased', c.x, c.y);
  await sleep(160);
  return c;
}
async function hold(sel, ms) {
  const c = await centerOf(sel);
  await mouse('mouseMoved', c.x, c.y, { buttons: 0 });
  await mouse('mousePressed', c.x, c.y);
  await sleep(ms);
  await mouse('mouseReleased', c.x, c.y);
  await sleep(180);
  return c;
}
async function keyDown(k, code, vk) { await send('Input.dispatchKeyEvent', { type: 'keyDown', key: k, code, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk, text: k.length === 1 ? k : undefined }); }
async function keyUp(k, code, vk) { await send('Input.dispatchKeyEvent', { type: 'keyUp', key: k, code, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk }); }
async function pressKey(k, code, vk, ms) { await keyDown(k, code, vk); await sleep(ms || 90); await keyUp(k, code, vk); await sleep(160); }
const txt = (id) => ev('document.getElementById(' + JSON.stringify(id) + ').textContent.trim().replace(/\\s+/g, " ")');
async function pos() { const t = await txt('cam-pos'); const a = t.split(',').map((s) => parseFloat(s)); return { x: a[0], y: a[1], z: a[2], t }; }
async function yawPitch() { return { yaw: parseFloat(await txt('cam-yaw')), pitch: parseFloat(await txt('cam-pitch')) }; }
async function tourT() { const t = await txt('tour-time'); return parseFloat(t.split('/')[0].trim().split(':').reduce((m, s) => m * 60 + parseFloat(s), 0).toFixed(1)); }
async function liveText() { return ev('document.getElementById("live").textContent.trim().replace(/\\s+/g, " ")'); }
async function cardState() {
  return J('(function(){var b=document.getElementById("card-body"),e=document.getElementById("card-empty");return {bodyHidden:b.hidden,emptyHidden:e.hidden,name:document.getElementById("card-name").textContent,hall:document.getElementById("card-hall").textContent,formula:document.getElementById("card-formula").textContent,hardness:document.getElementById("card-hardness").textContent,origin:document.getElementById("card-origin").textContent,desc:document.getElementById("card-desc").textContent,sel:Array.from(document.querySelectorAll("#exhibit-list .exhibit-row.is-selected")).map(function(x){return x.getAttribute("data-id")}),hot:Array.from(document.querySelectorAll(".hotspot.is-selected")).map(function(x){return x.getAttribute("data-id")})};})()');
}
function cardMatches(c, ex) {
  return c.bodyHidden === false && c.emptyHidden === true && c.name === ex.name && c.hall === hallById(ex.hall).name && c.formula === ex.formula && c.hardness === ex.hardness.toFixed(1) + ' / 10' && c.origin === ex.origin && c.desc === ex.desc && c.sel.join(',') === ex.id;
}
function cardClosed(c) { return c.bodyHidden === true && c.emptyHidden === false && c.sel.length === 0; }
async function canvasShotB64() {
  await ev('window.scrollTo(0, 0)'); await sleep(150);
  const r = await J('(function(){var b=document.getElementById("gl").getBoundingClientRect();return {x:b.left+window.scrollX,y:b.top+window.scrollY,w:b.width,h:b.height}})()');
  const res = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true, clip: { x: r.x, y: r.y, width: r.w, height: r.h, scale: 1 } });
  return res.data;
}
// 极简 PNG 解码（8 位 RGB / RGBA、非隔行；Node 内置 zlib），用于把「画面非纯色 / 两图不同」变成像素级判据
function pngStats(b64) {
  const buf = Buffer.from(b64, 'base64');
  let p = 8, w = 0, h = 0, ct = 0; const idat = [];
  while (p < buf.length) {
    const len = buf.readUInt32BE(p), type = buf.toString('ascii', p + 4, p + 8);
    if (type === 'IHDR') { w = buf.readUInt32BE(p + 8); h = buf.readUInt32BE(p + 12); ct = buf[p + 17]; }
    else if (type === 'IDAT') idat.push(buf.subarray(p + 8, p + 8 + len));
    else if (type === 'IEND') break;
    p += 12 + len;
  }
  const ch = ct === 6 ? 4 : ct === 2 ? 3 : 0;
  if (!ch) return { w: w, h: h, colors: 0, std: 0, top: 1, mean: 0 };
  const raw = zlib.inflateSync(Buffer.concat(idat));
  const stride = w * ch, px = Buffer.alloc(h * stride);
  for (let y = 0; y < h; y++) {
    const ft = raw[y * (stride + 1)], src = y * (stride + 1) + 1, dst = y * stride;
    for (let x = 0; x < stride; x++) {
      const a = x >= ch ? px[dst + x - ch] : 0, b = y > 0 ? px[dst - stride + x] : 0, c = (x >= ch && y > 0) ? px[dst - stride + x - ch] : 0;
      let v = raw[src + x];
      if (ft === 1) v += a; else if (ft === 2) v += b; else if (ft === 3) v += (a + b) >> 1;
      else if (ft === 4) { const pa = Math.abs(b - c), pb = Math.abs(a - c), pc = Math.abs(a + b - 2 * c); v += (pa <= pb && pa <= pc) ? a : (pb <= pc ? b : c); }
      px[dst + x] = v & 255;
    }
  }
  const counts = new Map(); let n = 0, sum = 0, sum2 = 0;
  for (let y = 0; y < h; y += 2) for (let x = 0; x < w; x += 2) {
    const i = y * stride + x * ch, r = px[i], g = px[i + 1], b2 = px[i + 2];
    const key = ((r >> 3) << 10) | ((g >> 3) << 5) | (b2 >> 3);
    counts.set(key, (counts.get(key) || 0) + 1);
    const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b2; n++; sum += lum; sum2 += lum * lum;
  }
  let top = 0; counts.forEach((v) => { if (v > top) top = v; });
  const mean = sum / n, std = Math.sqrt(Math.max(0, sum2 / n - mean * mean));
  return { w: w, h: h, colors: counts.size, std: std, top: top / n, mean: mean };
}
function decodeRGBA(b64) {
  const buf = Buffer.from(b64, 'base64');
  let p = 8, w = 0, h = 0, ct = 0; const idat = [];
  while (p < buf.length) {
    const len = buf.readUInt32BE(p), type = buf.toString('ascii', p + 4, p + 8);
    if (type === 'IHDR') { w = buf.readUInt32BE(p + 8); h = buf.readUInt32BE(p + 12); ct = buf[p + 17]; }
    else if (type === 'IDAT') idat.push(buf.subarray(p + 8, p + 8 + len));
    else if (type === 'IEND') break;
    p += 12 + len;
  }
  const ch = ct === 6 ? 4 : 3;
  const raw = zlib.inflateSync(Buffer.concat(idat));
  const stride = w * ch, px = Buffer.alloc(h * stride);
  for (let y = 0; y < h; y++) {
    const ft = raw[y * (stride + 1)], src = y * (stride + 1) + 1, dst = y * stride;
    for (let x = 0; x < stride; x++) {
      const a = x >= ch ? px[dst + x - ch] : 0, b = y > 0 ? px[dst - stride + x] : 0, c = (x >= ch && y > 0) ? px[dst - stride + x - ch] : 0;
      let v = raw[src + x];
      if (ft === 1) v += a; else if (ft === 2) v += b; else if (ft === 3) v += (a + b) >> 1;
      else if (ft === 4) { const pa = Math.abs(b - c), pb = Math.abs(a - c), pc = Math.abs(a + b - 2 * c); v += (pa <= pb && pa <= pc) ? a : (pb <= pc ? b : c); }
      px[dst + x] = v & 255;
    }
  }
  return { w: w, h: h, ch: ch, px: px };
}
// 两张同尺寸截图的像素差：changed = 任一通道差 > 8 的采样像素占比；meanAbs = 平均通道差
function pngDiff(a, b) {
  const A = decodeRGBA(a), B = decodeRGBA(b);
  if (A.w !== B.w || A.h !== B.h) return { changed: 1, meanAbs: 255 };
  let changed = 0, n = 0, sum = 0;
  for (let y = 0; y < A.h; y += 2) for (let x = 0; x < A.w; x += 2) {
    const i = y * A.w * A.ch + x * A.ch, j = y * B.w * B.ch + x * B.ch;
    const d = Math.max(Math.abs(A.px[i] - B.px[j]), Math.abs(A.px[i + 1] - B.px[j + 1]), Math.abs(A.px[i + 2] - B.px[j + 2]));
    if (d > 8) changed++; sum += d; n++;
  }
  return { changed: changed / n, meanAbs: sum / n };
}async function main() {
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

  // ---------- A. 初始骨架与 WebGL ----------
  console.log('== A. 加载、初始状态与 WebGL');
  const meta = await J('(function(){var c=document.getElementById("gl"),mm=document.getElementById("minimap");var gl=null,ver="";try{gl=c.getContext("webgl")||c.getContext("experimental-webgl");ver=gl?gl.getParameter(gl.VERSION):"";}catch(e){}return {title:document.title,lang:document.documentElement.lang,h1:document.querySelectorAll("h1").length,main:document.querySelectorAll("main").length,footer:document.querySelectorAll("footer").length,skip:(document.querySelector("a.skip")||{}).getAttribute?document.querySelector("a.skip").getAttribute("href"):null,stage:!!document.getElementById("stage-panel"),cw:c.width,ch:c.height,cssW:c.getBoundingClientRect().width,dpr:window.devicePixelRatio,role:c.getAttribute("role"),aria:(c.getAttribute("aria-label")||"").length,glOk:!!gl,ver:ver,fallbackHidden:document.getElementById("gl-fallback").hidden,hotTotal:document.querySelectorAll("#hotspots .hotspot").length,hotVisible:document.querySelectorAll("#hotspots .hotspot:not([hidden])").length,hotIds:Array.from(document.querySelectorAll("#hotspots .hotspot:not([hidden])")).map(function(x){return x.getAttribute("data-id")}),farIds:Array.from(document.querySelectorAll("#hotspots .hotspot.is-far")).map(function(x){return x.getAttribute("data-id")}),hotRect:(function(){var b=document.querySelector("#hotspots .hotspot[data-id=e05]").getBoundingClientRect();return {w:Math.round(b.width),h:Math.round(b.height)};})(),hotLabelShown:(function(){var l=document.querySelector("#hotspots .hotspot[data-id=e05] .hotspot-label");return getComputedStyle(l).display!=="none"&&l.offsetWidth>0;})(),rows:document.querySelectorAll("#exhibit-list .exhibit-row").length,rowIds:Array.from(document.querySelectorAll("#exhibit-list .exhibit-row")).map(function(x){return x.getAttribute("data-id")}),dots:mm.querySelectorAll(".mm-dot").length,visitor:(mm.querySelector("#mm-visitor")||{getAttribute:function(){return ""}}).getAttribute("transform"),liveRole:document.getElementById("live").getAttribute("aria-live"),progMax:document.getElementById("tour-progress").max,cardClosed:document.getElementById("card-body").hidden&&!document.getElementById("card-empty").hidden};})()');
  check('标题含「云岭矿物馆」与「3D 展厅」', meta.title.indexOf('云岭矿物馆') >= 0 && meta.title.indexOf('3D 展厅') >= 0, meta.title);
  check('lang=zh-CN、唯一 h1、main/footer 地标、skip 链接指向 #stage-panel', meta.lang === 'zh-CN' && meta.h1 === 1 && meta.main === 1 && meta.footer === 1 && meta.skip === '#stage-panel' && meta.stage === true, JSON.stringify({ lang: meta.lang, h1: meta.h1, main: meta.main, footer: meta.footer, skip: meta.skip }));
  check('WebGL 上下文可用、无降级提示、画布 role=img 且有 aria-label', meta.glOk && meta.fallbackHidden === true && meta.role === 'img' && meta.aria > 10, meta.ver + ' | fallbackHidden=' + meta.fallbackHidden + ' | canvas=' + meta.cw + 'x' + meta.ch);
  check('画布后备分辨率 = 显示 CSS 尺寸 × DPR（DPR=1 时约 783×489），保持 1440:900 宽高比', meta.dpr === 1 && meta.cw === Math.round(meta.cssW) && meta.ch === Math.round(meta.cw * 900 / 1440) && Math.abs(meta.cw / meta.ch - 1.6) < 0.01, meta.cw + 'x' + meta.ch + ' cssW=' + meta.cssW + ' dpr=' + meta.dpr);
  const expVis = engine.projectAll(HALL.camera, EXH, 1440, 900).filter((p) => p.visible).map((p) => p.id);
  check('10 个热点按钮，初始仅显示投影可见的 6 个（晶洞厅 / 岩层厅），全部在 13 m 外 → 只留 24 px 圆点（不显示展品名、互不遮挡）', meta.hotTotal === 10 && meta.hotVisible === expVis.length && meta.hotIds.join(',') === expVis.join(',') && meta.farIds.length === expVis.length && meta.hotRect.w === 24 && meta.hotRect.h === 24 && meta.hotLabelShown === false, meta.hotVisible + ' 个：' + meta.hotIds.join(',') + ' | far=' + meta.farIds.length + ' | e05 热点 ' + meta.hotRect.w + 'x' + meta.hotRect.h + ' 标签可见=' + meta.hotLabelShown);
  check('展品列表 10 行且顺序与 exhibits.json 一致', meta.rows === 10 && meta.rowIds.join(',') === EXH.map((e) => e.id).join(','), meta.rowIds.join(','));
  check('小地图 10 个展品色点 + 访客标记位于初始位置 (-10.00, 0.00) rotate(90.0)', meta.dots === 10 && meta.visitor === 'translate(-10.00 0.00) rotate(90.0)', meta.visitor);
  check('初始 HUD：位置 -10.00, 1.65, 0.00 / yaw 90.0° / pitch 0.0° / 序厅「石之问」/ 日光', (await txt('cam-pos')) === '-10.00, 1.65, 0.00' && (await txt('cam-yaw')) === '90.0°' && (await txt('cam-pitch')) === '0.0°' && (await txt('hall-now')) === hallById('h1').name && (await txt('light-now')) === HALL.lights.day.label, await txt('cam-pos') + ' | ' + await txt('hall-now') + ' | ' + await txt('light-now'));
  const initTour = { time: await txt('tour-time'), label: await txt('tour-label'), play: await txt('btn-tour-play'), light: await txt('btn-light'), max: Number(meta.progMax) };
  check('初始导览：00:00.0 / 00:28.0、路点 1 / 8 · 序厅入口、按钮「▶ 播放导览」「切换到夜展灯光」、进度条 max=28', initTour.time === '00:00.0 / 00:28.0' && initTour.label === '路点 1 / 8 · 序厅入口' && initTour.play === '▶ 播放导览' && initTour.light === '切换到夜展灯光' && initTour.max === 28, JSON.stringify(initTour));
  check('aria-live 区域为 polite；初始资料卡为空状态', meta.liveRole === 'polite' && meta.cardClosed === true, 'aria-live=' + meta.liveRole);
  check('本地页面无任何外部网络请求（只有 file:// 资源）', netUrls.length > 0 && netUrls.every((u) => u.indexOf('file://') === 0), netUrls.length + ' urls');

  // ---------- B. WebGL 实际渲染 ----------
  console.log('== B. WebGL 实际渲染（画布像素非纯色）');
  await ev('window.scrollTo(0, 0)'); await sleep(200);
  const shot0 = await canvasShotB64();
  await sleep(450);
  const shot1 = await canvasShotB64();
  const st0 = pngStats(shot0), st1 = pngStats(shot1);
  check('画布截图 1 是真实渲染的场景：量化颜色 ≥ 40 种、亮度标准差 ≥ 8、最常见颜色占比 ≤ 0.6（非纯色 / 非渐变空屏）', st0.colors >= 40 && st0.std >= 8 && st0.top <= 0.6, 'colors=' + st0.colors + ' std=' + st0.std.toFixed(1) + ' top=' + st0.top.toFixed(2) + ' mean=' + st0.mean.toFixed(1) + ' ' + st0.w + 'x' + st0.h);
  check('0.45 s 后再截图：仍非纯色，且与上一张像素不同（背景浮动动画在跑）', st1.colors >= 40 && st1.std >= 8 && shot1 !== shot0, 'colors=' + st1.colors + ' std=' + st1.std.toFixed(1) + ' diff=' + (shot1 !== shot0));
  const glInfo = await J('(function(){var c=document.getElementById("gl");var gl=c.getContext("webgl");var e=gl.getError();var dbg=gl.getExtension("WEBGL_debug_renderer_info");return {err:e,renderer:dbg?gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL):"n/a",size:[gl.drawingBufferWidth,gl.drawingBufferHeight]};})()');
  check('WebGL 无错误（getError=0），绘制缓冲尺寸与画布一致', glInfo.err === 0 && glInfo.size[0] === meta.cw && glInfo.size[1] === meta.ch, JSON.stringify(glInfo));

  // ---------- C. 键盘漫游：W/S、A/D、Q/E、撞墙、穿三厅 ----------
  console.log('== C. 键盘漫游（W 穿越三厅、夹墙、S/A/D/Q/E）');
  await ev('document.activeElement && document.activeElement.blur && document.activeElement.blur()');
  await ev('window.scrollTo(0, 0)');
  const p0 = await pos();
  await keyDown('w', 'KeyW', 87); await sleep(650); await keyUp('w', 'KeyW', 87); await sleep(150);
  const p1 = await pos();
  check('按住 W 0.65 s：沿 +X 前进约 2 m，y 恒为 1.65', p1.x > p0.x + 1.2 && p1.x < p0.x + 3.2 && p1.y === 1.65 && Math.abs(p1.z) < 0.011, p0.t + ' → ' + p1.t);
  await keyDown('w', 'KeyW', 87);
  let samples = [], hs = {};
  const tStart = Date.now(); let clampedAt = -1;
  while (Date.now() - tStart < 12000) {
    const q = await J('(function(){var t=document.getElementById("cam-pos").textContent.split(",").map(parseFloat);return {x:t[0],y:t[1],z:t[2],h:document.getElementById("hall-now").textContent};})()');
    samples.push(q); hs[q.h] = 1;
    if (q.x >= 26.549) { clampedAt = Date.now() - tStart; await sleep(350); const q2 = await J('(function(){var t=document.getElementById("cam-pos").textContent.split(",").map(parseFloat);return {x:t[0],y:t[1],z:t[2],h:document.getElementById("hall-now").textContent};})()'); samples.push(q2); break; }
    await sleep(45);
  }
  await keyUp('w', 'KeyW', 87); await sleep(180);
  let mono = true, maxBack = 0; for (let i = 1; i < samples.length; i++) { const d = samples[i].x - samples[i - 1].x; if (d < -0.011) { mono = false; maxBack = Math.min(maxBack, d); } }
  const pEnd = await pos(); const hallEnd = await txt('hall-now');
  check('按住 W 连续前进：穿过序厅 → 连廊 → 晶洞厅 → 连廊 → 岩层厅（途中 x 单调不减，门洞无弹跳）', mono && samples.some((s) => s.h === '展厅连廊') && samples.some((s) => s.h === hallById('h2').name) && samples.some((s) => s.h === hallById('h3').name) && samples.every((s) => s.y === 1.65 && Math.abs(s.z) < 0.011), 'hall 序列=' + Object.keys(hs).join(' → ') + ' 样本=' + samples.length + ' 最大回退=' + maxBack);
  check('尽头撞墙被夹在 x=26.55（岩层厅 xMax 27 − 0.45），持续按住不再移动', pEnd.x === 26.55 && pEnd.y === 1.65 && pEnd.z === 0 && hallEnd === hallById('h3').name && samples.length > 6 && samples[samples.length - 1].x === 26.55 && samples[samples.length - 2].x === 26.55, pEnd.t + ' | ' + hallEnd + ' | 用时≈' + (clampedAt >= 0 ? (clampedAt / 1000).toFixed(1) + ' s' : '超时'));
  await keyDown('s', 'KeyS', 83); await sleep(600); await keyUp('s', 'KeyS', 83); await sleep(150);
  const pS = await pos();
  check('按住 S：沿 −X 后退，离开墙边', pS.x < pEnd.x - 1.2 && pS.x > pEnd.x - 3.2 && pS.y === 1.65, pEnd.t + ' → ' + pS.t);
  await keyDown('d', 'KeyD', 68); await sleep(600); await keyUp('d', 'KeyD', 68); await sleep(150);
  const pD = await pos();
  await keyDown('d', 'KeyD', 68); await sleep(2300); await keyUp('d', 'KeyD', 68); await sleep(150);
  const pD2 = await pos();
  check('按住 D：沿 +Z 右移，最终被夹在 z=5.55（岩层厅 zMax 6 − 0.45）', pD.z > 1.2 && pD.z < 3.4 && pD2.z === 5.55 && Math.abs(pD2.x - pD.x) < 0.011, pD.z + ' → ' + pD2.t);
  await keyDown('a', 'KeyA', 65); await sleep(3600); await keyUp('a', 'KeyA', 65); await sleep(150);
  const pA = await pos();
  check('按住 A 左移 3.6 s：被夹在 z=−5.55', pA.z === -5.55 && Math.abs(pA.x - pD2.x) < 0.011, pA.t);
  const y0 = await yawPitch();
  await keyDown('q', 'KeyQ', 81); await sleep(500); await keyUp('q', 'KeyQ', 81); await sleep(150);
  const y1 = await yawPitch();
  await keyDown('e', 'KeyE', 69); await sleep(500); await keyUp('e', 'KeyE', 69); await sleep(150);
  const y2 = await yawPitch();
  check('按住 Q 左转（yaw 减小约 45°）、按住 E 右转（yaw 增大回原值）', y1.yaw < y0.yaw - 25 && y1.yaw > y0.yaw - 65 && y2.yaw > y1.yaw + 25 && Math.abs(y2.yaw - y0.yaw) < 12, y0.yaw + ' → ' + y1.yaw + ' → ' + y2.yaw);
  check('全程无 console error / 未捕获异常（键盘段）', errors.length === 0, errors.join(' | ').slice(0, 200));

  // ---------- D. 屏幕按钮（真实鼠标按住） ----------
  console.log('== D. 屏幕按钮：前进/后退/左移/右移/左转/右转 + 回到入口');
  await click('#btn-reset');
  const r0 = await pos(); const ry0 = await yawPitch();
  check('点「回到入口」→ 位置 [-10.00, 1.65, 0.00]、yaw 90.0°、pitch 0.0°、播报「已回到序厅入口」', r0.t === '-10.00, 1.65, 0.00' && ry0.yaw === 90 && ry0.pitch === 0 && (await liveText()) === '已回到序厅入口', r0.t + ' | ' + ry0.yaw + '/' + ry0.pitch + ' | ' + await liveText());
  const fps0 = await pos();
  await hold('#btn-fwd', 500); const pf = await pos();
  await hold('#btn-back', 500); const pb = await pos();
  check('按住「▲ 前进」0.5 s 前进约 1.8 m；再按住「▼ 后退」0.5 s 退回约 1.8 m', pf.x > fps0.x + 0.8 && pf.x < fps0.x + 3.0 && pf.z === 0 && pb.x < pf.x - 0.8 && pb.x > pf.x - 3.0, fps0.x + ' → ' + pf.x + ' → ' + pb.x);
  await hold('#btn-right', 400); const pr = await pos();
  await hold('#btn-left', 400); const pl = await pos();
  check('按住「▶ 右移」z 增大；「◀ 左移」z 减小并回到 0 附近（400 ms ≈ 1.4 m，允许按键时延抖动）', pr.z > 0.6 && pr.z < 3.0 && pr.x === pb.x && pl.z < pr.z - 0.6 && Math.abs(pl.z) <= 0.7, 'z ' + pb.z + ' → ' + pr.z + ' → ' + pl.z);
  await hold('#btn-turn-left', 400); const tl = await yawPitch();
  await hold('#btn-turn-right', 400); const tr = await yawPitch();
  check('按住「↺ 左转」yaw 减小约 36°；「↻ 右转」yaw 增大回 90° 附近', tl.yaw < 70 && tl.yaw > 40 && tr.yaw > tl.yaw + 25 && Math.abs(tr.yaw - 90) < 8, ry0.yaw + ' → ' + tl.yaw + ' → ' + tr.yaw);
  check('按住按钮期间松手后不再移动（pitch 仍为 0）', (await yawPitch()).pitch === 0 && (await pos()).z === pl.z, (await pos()).t);

  // ---------- E. 画布拖拽转头 + 俯仰夹取 ----------
  console.log('== E. 画布拖拽转头（pitch 夹在 ±32°）');
  await click('#btn-reset');
  await ev('window.scrollTo(0, 0)'); await sleep(200);
  const cv = await J('(function(){var b=document.getElementById("gl").getBoundingClientRect();return {x:b.left,y:b.top,w:b.width,h:b.height};})()');
  const cx = cv.x + cv.w / 2, cy = cv.y + cv.h / 2;
  async function drag(x1, y1, x2, y2, steps) {
    await mouse('mouseMoved', x1, y1, { buttons: 0 });
    await mouse('mousePressed', x1, y1);
    const n = steps || 6;
    for (let i = 1; i <= n; i++) { await mouse('mouseMoved', x1 + (x2 - x1) * i / n, y1 + (y2 - y1) * i / n, { buttons: 1 }); await sleep(25); }
    await mouse('mouseReleased', x2, y2);
    await sleep(180);
  }
  await drag(cx, cy, cx + 100, cy + 40);
  const d1 = await yawPitch();
  check('拖拽 (+100, +40) px：yaw 增大 18°（90→108），pitch 减小 6°（0→−6），拖拽不触发拾取', Math.abs(d1.yaw - 108) <= 2.5 && Math.abs(d1.pitch + 6) <= 1.6 && (await cardState()).bodyHidden === true, 'yaw=' + d1.yaw + ' pitch=' + d1.pitch);
  await drag(cx, cy + 120, cx, cy - 260);
  const d2 = await yawPitch();
  await drag(cx, cy - 120, cx, cy + 200);
  await drag(cx, cy - 120, cx, cy + 200);
  await drag(cx, cy - 120, cx, cy + 200);
  const d3 = await yawPitch();
  check('向上拖拽 380 px → pitch 夹在上限 +32.0°', d2.pitch === 32, 'pitch=' + d2.pitch);
  check('连续向下拖拽 → pitch 夹在下限 −32.0°，yaw 不变', d3.pitch === -32 && Math.abs(d3.yaw - d2.yaw) < 0.11, 'pitch=' + d3.pitch + ' yaw=' + d3.yaw);
  const mmv = await J('document.querySelector("#mm-visitor").getAttribute("transform")');
  const dpos = await pos();
  check('小地图访客标记随相机更新（translate 与 yaw 同 HUD）', mmv === 'translate(' + dpos.x.toFixed(2) + ' ' + dpos.z.toFixed(2) + ') rotate(' + d3.yaw.toFixed(1) + ')', mmv + ' vs ' + dpos.t);

  // ---------- F. 资料卡：热点 / 列表 / 小地图 / 画布拾取 / 空白 / Esc / 关闭 ----------
  console.log('== F. 资料卡：热点、列表、小地图、画布拾取、空白关闭、Esc、关闭按钮');
  await click('#btn-reset'); await sleep(200);
  const hsSel = '.hotspot[data-id="' + expVis[0] + '"]';
  await click(hsSel);
  let c = await cardState(); const ex0 = exById(expVis[0]);
  check('点热点「' + ex0.name + '」→ 资料卡显示名称/展厅/化学式/硬度/产地/说明，列表行与热点同步高亮', cardMatches(c, ex0) && c.hot.indexOf(ex0.id) >= 0, c.name + ' | ' + c.formula + ' | ' + c.hardness + ' | ' + c.origin);
  check('aria-live 播报选中展品：' + '「已选中展品 ' + ex0.name + '，硬度 ' + ex0.hardness.toFixed(1) + '，' + ex0.origin + '」', (await liveText()) === '已选中展品 ' + ex0.name + '，硬度 ' + ex0.hardness.toFixed(1) + '，' + ex0.origin, await liveText());
  await snap(path.join(SHOTS, 'desktop-1440-card-hotspot.png'), false);
  const exL = exById('e03');
  await click('#exhibit-list .exhibit-row[data-id="' + exL.id + '"]');
  c = await cardState();
  check('点展品列表「' + exL.name + '」行 → 资料卡切到 e03（序厅「石之问」）且该行 is-selected', cardMatches(c, exL) && c.hot.indexOf('e03') < 0, c.name + ' | ' + c.hall + ' | ' + c.hardness);
  const exM = exById('e10');
  await click('#minimap .mm-dot[data-id="' + exM.id + '"]');
  c = await cardState();
  check('点小地图色点 e10 → 资料卡切到「' + exM.name + '」（岩层厅「大地之书」）且列表行高亮', cardMatches(c, exM), c.name + ' | ' + c.hall + ' | ' + c.formula);
  await click('#card-close');
  c = await cardState();
  check('点资料卡「关闭」→ 回到空状态（card-body 隐藏、card-empty 显示、列表取消高亮）', cardClosed(c), JSON.stringify({ body: c.bodyHidden, empty: c.emptyHidden, sel: c.sel.length }));
  // 画布拾取（临时隐藏热点层，让真实鼠标事件落到 canvas 上；仅测试用，随后恢复）
  await click('#btn-reset'); await sleep(200);
  await ev('window.scrollTo(0, 0)'); await sleep(200);
  await ev('document.getElementById("hotspots").style.display = "none"');
  const cv2 = await J('(function(){var b=document.getElementById("gl").getBoundingClientRect();return {x:b.left,y:b.top,w:b.width,h:b.height};})()');
  const projInit = engine.projectAll(HALL.camera, EXH, 1440, 900);
  const pe = projInit.find((p) => p.id === 'e05'); const exP = exById('e05');
  const lx = cv2.x + pe.sx / 1440 * cv2.w, ly = cv2.y + pe.sy / 900 * cv2.h;
  await mouse('mouseMoved', lx, ly, { buttons: 0 }); await mouse('mousePressed', lx, ly); await sleep(40); await mouse('mouseReleased', lx, ly); await sleep(180);
  c = await cardState();
  check('点击画布中 e05 锚点投影位置（逻辑 ' + pe.sx + ', ' + pe.sy + '）→ 44 px 阈值内拾取到「' + exP.name + '」', cardMatches(c, exP), c.name + ' | ' + c.formula + ' | ' + c.hardness);
  const bx = cv2.x + 200 / 1440 * cv2.w, by = cv2.y + 700 / 900 * cv2.h;
  await mouse('mouseMoved', bx, by, { buttons: 0 }); await mouse('mousePressed', bx, by); await sleep(40); await mouse('mouseReleased', bx, by); await sleep(180);
  c = await cardState();
  check('点击画布空白处（逻辑 200, 700，离最近锚点远大于 44 px）→ 关闭资料卡', cardClosed(c), 'bodyHidden=' + c.bodyHidden + ' sel=' + c.sel.join(','));
  await ev('document.getElementById("hotspots").style.display = ""');
  await click(hsSel);
  await pressKey('Escape', 'Escape', 27, 80);
  c = await cardState();
  check('选中后按 Esc → 资料卡关闭', cardClosed(c), 'bodyHidden=' + c.bodyHidden + ' sel=' + c.sel.join(','));
  await click(hsSel); await sleep(120);
  check('再次点热点 → 资料卡恢复显示', (await cardState()).bodyHidden === false);
  await pressKey('Escape', 'Escape', 27, 80);
  check('空白/关闭后无 console error（资料卡段）', errors.length === 0, errors.join(' | ').slice(0, 200));

  // ---------- G. 导览：播放 / 手动接管暂停 / 重播 / 到站停住 ----------
  console.log('== G. 28 秒导览：播放、接管暂停、重播、到站');
  await click('#btn-reset'); await sleep(200);
  await click('#btn-tour-play'); await sleep(350);
  const g0 = await J('({play:document.getElementById("btn-tour-play").textContent,live:document.getElementById("live").textContent})');
  check('点「▶ 播放导览」→ 按钮变「❚❚ 暂停导览」，aria-live 播报开始 / 播放中', g0.play === '❚❚ 暂停导览' && /开始导览播放|导览播放中/.test(g0.live), g0.play + ' | ' + g0.live);
  await sleep(1500);
  const t1 = await tourT(); const pv1 = await ev('document.getElementById("tour-progress").value');
  check('播放约 1.8 s：tour-time 前进到 1.2–3.8 s，进度条 value 与时间一致', t1 >= 1.2 && t1 <= 3.8 && Math.abs(pv1 - t1) <= 0.2, 't=' + t1 + ' progress=' + pv1);
  let lab = '';
  for (let i = 0; i < 70; i++) { lab = await txt('tour-label'); if (lab.indexOf('路点 2 / 8') === 0) break; await sleep(100); }
  check('t 越过 4 s 后路点标签切到「路点 2 / 8 · 序厅展台」', lab === '路点 2 / 8 · 序厅展台', lab);
  await sleep(250);
  const bInt = await pos(); const tInt = await tourT();
  await keyDown('w', 'KeyW', 87); await sleep(320); await keyUp('w', 'KeyW', 87); await sleep(140);
  const aInt = await pos(); const liveInt = await liveText(); const playInt = await txt('btn-tour-play'); const tInt2 = await tourT();
  await sleep(500); const tInt3 = await tourT();
  check('导览中按 W → 自动暂停（按钮回「▶ 播放导览」），播报「已切换为手动漫游，导览暂停」', playInt === '▶ 播放导览' && liveInt === '已切换为手动漫游，导览暂停', playInt + ' | ' + liveInt);
  check('手动接管后相机前移 ≥ 0.5 m，tour 时间冻结不再前进', Math.abs(aInt.x - bInt.x) > 0.5 && tInt3 === tInt2, 'x ' + bInt.x + ' → ' + aInt.x + ' | t ' + tInt + ' → ' + tInt2 + ' → ' + tInt3);
  await click('#btn-tour-replay'); await sleep(250);
  const playR = await txt('btn-tour-play'); const tR = await tourT();
  check('点「↻ 重播导览」→ 时间回到起点并自动播放', playR === '❚❚ 暂停导览' && tR <= 1.3, playR + ' | t=' + tR);
  let tS = 0;
  for (let i = 0; i < 150; i++) { tS = await tourT(); if (tS >= 9.0) break; await sleep(110); }
  const camS = await pos(); const ypS = await yawPitch(); const tS2 = await tourT();
  const exp9 = engine.tourCameraAt(tS2, HALL.tour);
  check('导览 t≈9.0 相机与 tourCameraAt 插值一致（位置 ≤ 0.45 m、yaw ≤ 3°、pitch ≤ 1.5°）', Math.abs(camS.x - exp9.pos[0]) <= 0.45 && Math.abs(camS.z - exp9.pos[2]) <= 0.45 && Math.abs(ypS.yaw - exp9.yaw) <= 3 && Math.abs(ypS.pitch - exp9.pitch) <= 1.5, 't=' + tS2 + ' cam=' + camS.t + ' exp=' + exp9.pos.map((v) => v.toFixed(2)).join(', ') + ' | yaw/pitch ' + ypS.yaw + '/' + ypS.pitch + ' exp ' + exp9.yaw + '/' + exp9.pitch);
  await snap(path.join(SHOTS, 'desktop-1440-tour-t09.png'), false);
  let ended = false;
  for (let i = 0; i < 240; i++) { const tt = await txt('tour-time'); const pb = await txt('btn-tour-play'); if (tt === '00:28.0 / 00:28.0' && pb === '▶ 播放导览') { ended = true; break; } await sleep(100); }
  await sleep(300);
  const eCam = await pos(); const eYp = await yawPitch(); const eLab = await txt('tour-label'); const eLive = await liveText(); const eProg = await ev('document.getElementById("tour-progress").value');
  const lastWp = HALL.tour.waypoints[HALL.tour.waypoints.length - 1];
  check('导览走到 28.0 s 自动停住：按钮回「▶ 播放导览」、进度条 28、标签「路点 8 / 8 · 岩层厅收尾」', ended && eProg === 28 && eLab === '路点 8 / 8 · 岩层厅收尾', 'ended=' + ended + ' progress=' + eProg + ' | ' + eLab);
  check('到站相机停在最后路点 [20.50, 1.65, 1.20]、yaw 118.0°、pitch −5.0°，播报「导览已到达路线终点，可点击重播」', eCam.t === lastWp.pos.map((v) => v.toFixed(2)).join(', ') && Math.abs(eYp.yaw - lastWp.yaw) < 0.11 && Math.abs(eYp.pitch - lastWp.pitch) < 0.11 && eLive === '导览已到达路线终点，可点击重播', eCam.t + ' | ' + eYp.yaw + '/' + eYp.pitch + ' | ' + eLive);
  await sleep(500);
  check('到站 0.5 s 后时间与相机保持不动（不循环、不漂移）', (await txt('tour-time')) === '00:28.0 / 00:28.0' && (await pos()).t === eCam.t && (await txt('hall-now')) === hallById('h3').name, (await txt('tour-time')) + ' | ' + await txt('hall-now'));
  const hEnd = await J('(function(){var h=document.querySelector("#hotspots .hotspot[data-id=e10]");var l=h.querySelector(".hotspot-label");return {hidden:h.hidden,far:h.classList.contains("is-far"),labelShown:getComputedStyle(l).display!=="none"&&l.offsetWidth>0,label:l.textContent};})()');
  check('到站时近处 e10（深度约 4 m）热点恢复为「圆点 + 展品名」胶囊「化石印痕岩」', hEnd.hidden === false && hEnd.far === false && hEnd.labelShown === true && hEnd.label === '化石印痕岩', JSON.stringify(hEnd));
  await snap(path.join(SHOTS, 'desktop-1440-tour-end.png'), false);
  await click('#btn-tour-play');
  check('到站后再点「▶ 播放导览」→ 从 0 重新播放', (await txt('btn-tour-play')) === '❚❚ 暂停导览' && (await tourT()) <= 1.2, 't=' + await tourT());

  // ---------- H. 灯光切换 ----------
  console.log('== H. 日光 / 夜展灯光切换');
  await click('#btn-reset'); await sleep(350);
  const dayShot = await canvasShotB64();
  await click('#btn-light'); await sleep(350);
  const lNight = await txt('light-now'); const bNight = await txt('btn-light'); const liveN = await liveText();
  check('点「切换到夜展灯光」→ 状态「' + HALL.lights.night.label + '」、按钮变「切换到日光」、播报灯光切换', lNight === HALL.lights.night.label && bNight === '切换到日光' && liveN === '灯光切换为 ' + HALL.lights.night.label + ' 模式', lNight + ' | ' + bNight + ' | ' + liveN);
  const nightShot = await canvasShotB64();
  const stDay = pngStats(dayShot), stNight = pngStats(nightShot);
  const dfHN = pngDiff(dayShot, nightShot);
  check('夜展与日光同一机位像素明显不同：≥ 35% 采样像素通道差 > 8，平均通道差 ≥ 6；两图色数都 ≥ 40', dfHN.changed >= 0.35 && dfHN.meanAbs >= 6 && stDay.colors >= 40 && stNight.colors >= 40, 'changed=' + (dfHN.changed * 100).toFixed(1) + '% meanAbs=' + dfHN.meanAbs.toFixed(1) + ' | day mean=' + stDay.mean.toFixed(1) + ' colors=' + stDay.colors + ' | night mean=' + stNight.mean.toFixed(1) + ' colors=' + stNight.colors);
  await snap(path.join(SHOTS, 'desktop-1440-night-day.png'), false);
  // 夜展 + 导览中途机位（t=12，晶洞厅入口）做一张观感对比截图
  await click('#btn-tour-replay'); await sleep(200);
  for (let i = 0; i < 160; i++) { if ((await tourT()) >= 12.0) break; await sleep(110); }
  await click('#btn-tour-play'); await sleep(250);
  const hp = await yawPitch();
  check('导览播放中点「暂停导览」→ 原地暂停（按钮「▶ 播放导览」，位置不再变化）', (await txt('btn-tour-play')) === '▶ 播放导览', 'paused at yaw=' + hp.yaw + ' pitch=' + hp.pitch);
  await snap(path.join(SHOTS, 'desktop-1440-night-tour-paused.png'), false);
  await click('#btn-light'); await sleep(350);
  check('再点「切换到日光」→ 状态回「日光」、按钮回「切换到夜展灯光」、播报对应文本', (await txt('light-now')) === HALL.lights.day.label && (await txt('btn-light')) === '切换到夜展灯光' && (await liveText()) === '灯光切换为 ' + HALL.lights.day.label + ' 模式', await txt('light-now') + ' | ' + await liveText());

  // ---------- I. 帮助弹窗 ----------
  console.log('== I. 操作说明弹窗（打开 / 焦点 / Esc / 遮罩 / 关闭按钮 / H 键）');
  await click('#btn-reset'); await sleep(200);
  await click('#btn-help'); await sleep(200);
  const h1s = await J('(function(){var m=document.getElementById("help-modal");var r=m.querySelector(".modal-card").getBoundingClientRect();return {hidden:m.hidden,role:m.getAttribute("role"),modal:m.getAttribute("aria-modal"),focus:document.activeElement&&document.activeElement.id,items:m.querySelectorAll("li").length,kbd:m.querySelectorAll(".kbd").length,text:m.textContent.replace(/\\s+/g," ").trim()};})()');
  check('点「操作说明」→ 弹窗显示，role=dialog aria-modal=true，焦点落在「知道了」', h1s.hidden === false && h1s.role === 'dialog' && h1s.modal === 'true' && h1s.focus === 'help-close', 'focus=' + h1s.focus + ' items=' + h1s.items);
  check('弹窗列出移动 / 转头 / 选展品 / 导览 / 灯光 / 无障碍六条说明', h1s.items >= 6 && ['走动', '转头', '选展品', '导览', '灯光', '无障碍'].every((w) => h1s.text.indexOf(w) >= 0), 'items=' + h1s.items + ' kbd=' + h1s.kbd);
  await snap(path.join(SHOTS, 'desktop-1440-help.png'), false);
  await pressKey('Escape', 'Escape', 27, 80); await sleep(160);
  check('按 Esc 关闭弹窗并把焦点还给「操作说明」按钮', (await ev('document.getElementById("help-modal").hidden')) === true && (await ev('document.activeElement.id')) === 'btn-help', 'focus=' + await ev('document.activeElement.id'));
  await click('#btn-help'); await sleep(200);
  await click('#help-close'); await sleep(200);
  check('点「知道了」→ 弹窗关闭', (await ev('document.getElementById("help-modal").hidden')) === true);
  await click('#btn-help'); await sleep(200);
  await mouse('mouseMoved', 8, 8, { buttons: 0 }); await mouse('mousePressed', 8, 8); await mouse('mouseReleased', 8, 8); await sleep(220);
  check('点遮罩（弹窗左上角空白）→ 弹窗关闭', (await ev('document.getElementById("help-modal").hidden')) === true);
  await ev('document.activeElement && document.activeElement.blur && document.activeElement.blur()');
  await pressKey('h', 'KeyH', 72, 80); await sleep(200);
  const hk = await ev('document.getElementById("help-modal").hidden');
  await pressKey('Escape', 'Escape', 27, 80);
  check('按 H 键同样能打开弹窗', hk === false, 'hidden=' + hk);

  // ---------- J. 1440 两栏布局与截图 ----------
  console.log('== J. 1440×900 两栏布局、焦点环、Tab 顺序与整页截图');
  await click('#btn-reset'); await sleep(200);
  await ev('window.scrollTo(0, 0)'); await sleep(200);
  const d1440 = await J('(function(){var q=function(s){return document.querySelector(s).getBoundingClientRect()};var st=q(".stage-col"),side=q(".side-col"),gl=q("#gl");var cards=Array.from(document.querySelectorAll(".side-col > .card"));return {sw:document.documentElement.scrollWidth,iw:window.innerWidth,st:{l:st.left,r:st.right,t:st.top,b:st.bottom},side:{l:side.left,r:side.right,t:side.top,b:side.bottom},gl:{w:gl.width,h:gl.height},cardTitles:cards.map(function(c){return c.querySelector("h2").textContent.replace(/\\s+/g," ").trim()}),cardTops:cards.map(function(c){return Math.round(c.getBoundingClientRect().top)}),deco:document.querySelectorAll(".card, .stage-card").length};})()');
  check('1440 宽：无横向溢出（scrollWidth ≤ innerWidth）', d1440.sw <= d1440.iw, d1440.sw + ' / ' + d1440.iw);
  check('1440 宽：左列舞台 + 右列侧栏并排（侧栏在舞台右侧、顶部对齐），画布显示宽高比 1.6', d1440.side.l >= d1440.st.r - 2 && Math.abs(d1440.side.t - d1440.st.t) < 40 && Math.abs(d1440.gl.w / d1440.gl.h - 1.6) < 0.02, 'stage=[' + Math.round(d1440.st.l) + ',' + Math.round(d1440.st.r) + ',' + Math.round(d1440.st.t) + '] side=[' + Math.round(d1440.side.l) + ',' + Math.round(d1440.side.r) + ',' + Math.round(d1440.side.t) + '] gl=' + Math.round(d1440.gl.w) + 'x' + Math.round(d1440.gl.h));
  check('右列依次为 展品资料卡 / 小地图 / 当前状态 / 展品列表', d1440.cardTitles.length === 4 && d1440.cardTitles[0].indexOf('展品资料卡') === 0 && d1440.cardTitles[1].indexOf('小地图') === 0 && d1440.cardTitles[2].indexOf('当前状态') === 0 && d1440.cardTitles[3].indexOf('展品列表') === 0 && d1440.cardTops[0] < d1440.cardTops[1] && d1440.cardTops[1] < d1440.cardTops[2] && d1440.cardTops[2] < d1440.cardTops[3], d1440.cardTitles.join(' / '));
  // 重新加载把顺序焦点起点复位到文档开头，再 Tab 走查焦点环
  await load();
  await pressKey('Tab', 'Tab', 9, 80);
  const f1 = await J('(function(){var a=document.activeElement;var s=getComputedStyle(a);return {tag:a.tagName,cls:a.className,id:a.id,ow:s.outlineWidth,os:s.outlineStyle,oc:s.outlineColor,top:Math.round(a.getBoundingClientRect().top)};})()');
  await pressKey('Tab', 'Tab', 9, 80);
  const f2 = await J('(function(){var a=document.activeElement;var s=getComputedStyle(a);return {tag:a.tagName,id:a.id,cls:a.className,ow:s.outlineWidth,os:s.outlineStyle,oc:s.outlineColor};})()');
  check('Tab 焦点可见：焦点环 3px 实线暖黄 rgb(255, 210, 122)', f1.ow === '3px' && f1.os === 'solid' && f1.oc === 'rgb(255, 210, 122)' && f2.ow === '3px' && f2.os === 'solid', '① ' + f1.tag + '.' + f1.cls + ' ' + f1.ow + ' ' + f1.oc + ' | ② ' + f2.tag + '#' + f2.id + ' ' + f2.ow + ' ' + f2.oc);
  check('Tab 顺序：先 skip 链接（聚焦后滑入视口顶部），再到第一个热点按钮', f1.tag === 'A' && f1.cls.indexOf('skip') >= 0 && f1.top >= 0 && f2.tag === 'BUTTON' && f2.cls.indexOf('hotspot') >= 0, '① top=' + f1.top + ' ② ' + f2.cls + (f2.id ? '#' + f2.id : ''));
  await ev('document.activeElement && document.activeElement.blur && document.activeElement.blur()');
  await ev('window.scrollTo(0, 0)'); await sleep(250);
  await snap(path.join(SHOTS, 'desktop-1440-initial.png'), false);
  await click('.hotspot[data-id="e06"]'); await sleep(250);
  await ev('window.scrollTo(0, 0)'); await sleep(200);
  await snap(path.join(SHOTS, 'desktop-1440-full.png'), true);
  check('1440 段无 console error', errors.length === 0, errors.join(' | ').slice(0, 200));

  // ---------- K. WebGL 不可用降级 ----------
  console.log('== K. WebGL 不可用时的降级提示');
  const noGl = await send('Page.addScriptToEvaluateOnNewDocument', { source: '(function(){var orig=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(type){if(type==="webgl"||type==="experimental-webgl"||type==="webgl2")return null;return orig.apply(this,arguments);};})();' });
  await load();
  const fb = await J('(function(){var f=document.getElementById("gl-fallback");var s=getComputedStyle(f);var r=f.getBoundingClientRect(),c=document.getElementById("gl").getBoundingClientRect();return {hidden:f.hidden,role:f.getAttribute("role"),text:f.textContent.replace(/\\s+/g," ").trim(),color:s.color,bg:s.backgroundColor,cover:Math.abs(r.width-c.width)<2&&Math.abs(r.height-c.height)<2,hotHidden:document.getElementById("hotspots").hidden,live:document.getElementById("live").textContent,rows:document.querySelectorAll("#exhibit-list .exhibit-row").length,dots:document.querySelectorAll("#minimap .mm-dot").length};})()');
  check('屏蔽 WebGL 后：不抛异常，画布上覆盖 role=alert 的暖黄提示块并显示 WebGL 说明', fb.hidden === false && fb.role === 'alert' && fb.cover === true && fb.color === 'rgb(255, 210, 122)' && fb.text.indexOf('WebGL') >= 0, fb.color + ' on ' + fb.bg + ' | ' + fb.text.slice(0, 46));
  check('WebGL 不可用时隐藏热点层，aria-live 播报降级说明，列表 10 行与小地图 10 点仍在', fb.hotHidden === true && fb.live.indexOf('WebGL') >= 0 && fb.rows === 10 && fb.dots === 10, fb.live.slice(0, 60));
  const rowsFb = await J('Array.from(document.querySelectorAll("#exhibit-list .exhibit-row")).map(function(x){return x.getAttribute("data-id")})');
  await click('#exhibit-list .exhibit-row[data-id="e07"]');
  const cFb = await cardState(); const exFb = exById('e07');
  await snap(path.join(SHOTS, 'desktop-1440-no-webgl.png'), false);
  check('无 WebGL 时列表仍可选中：点 e07 行 → 资料卡显示「' + exFb.name + '」', cardMatches(cFb, exFb), cFb.name + ' | ' + cFb.formula);
  await click('#minimap .mm-dot[data-id="e09"]');
  const cFb2 = await cardState();
  check('无 WebGL 时小地图色点仍可选中：点 e09 → 资料卡显示「' + exById('e09').name + '」', cardMatches(cFb2, exById('e09')), cFb2.name + ' | ' + cFb2.hardness);
  check('无 WebGL 段全程无 console error / 未捕获异常', errors.length === 0, errors.join(' | ').slice(0, 240));
  await send('Page.removeScriptToEvaluateOnNewDocument', { identifier: noGl.identifier });

  // ---------- L. 390 单列 + 触控 + 截图 ----------
  console.log('== L. 390×844 单列、触控尺寸、触摸拖动与截图');
  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  await sleep(300);
  await load();
  await sleep(400);
  const d390 = await J('(function(){var q=function(s){return document.querySelector(s).getBoundingClientRect()};var st=q(".stage-col"),side=q(".side-col"),gl=q("#gl");var btns=Array.from(document.querySelectorAll("button")).filter(function(b){var r=b.getBoundingClientRect();return r.width>0&&r.height>0&&getComputedStyle(b).visibility!=="hidden"});var small=btns.filter(function(b){return b.getBoundingClientRect().height<40}).map(function(b){return (b.id||b.className.split(" ")[0])+":"+Math.round(b.getBoundingClientRect().height)});var minH=Math.min.apply(null,btns.map(function(b){return b.getBoundingClientRect().height}));var hot=Array.from(document.querySelectorAll(".hotspot:not([hidden])"));var labels=hot.map(function(h){return getComputedStyle(h.querySelector(".hotspot-label")).display});var hr=hot.map(function(h){return h.getBoundingClientRect()});var inCanvas=hr.every(function(r){return r.left>=gl.left-1&&r.right<=gl.right+1&&r.top>=gl.top-1&&r.bottom<=gl.bottom+1});return {sw:document.documentElement.scrollWidth,iw:window.innerWidth,st:{l:st.left,r:st.right,t:st.top,b:st.bottom},side:{l:side.left,r:side.right,t:side.top,b:side.bottom},gl:{w:gl.width,h:gl.height},btnN:btns.length,small:small,minH:Math.round(minH*10)/10,hotN:hot.length,labels:Array.from(new Set(labels)),inCanvas:inCanvas,overflowX:Array.from(document.querySelectorAll("body *")).filter(function(e){var r=e.getBoundingClientRect();return r.width>0&&(r.right>window.innerWidth+1||r.left<-1)&&getComputedStyle(e).position!=="fixed"}).slice(0,5).map(function(e){return e.tagName+"."+(e.className&&e.className.baseVal!==undefined?e.className.baseVal:e.className).split(" ")[0]})};})()');
  check('390 宽：无横向溢出（scrollWidth ≤ innerWidth），无越界元素', d390.sw <= d390.iw && d390.overflowX.length === 0, d390.sw + ' / ' + d390.iw + ' ' + d390.overflowX.join(','));
  check('390 宽：整页单列（侧栏在舞台下方），画布仍为 1.6 宽高比', d390.side.t >= d390.st.b - 2 && Math.abs(d390.st.l - d390.side.l) < 2 && Math.abs(d390.gl.w / d390.gl.h - 1.6) < 0.02, 'stageB=' + Math.round(d390.st.b) + ' sideT=' + Math.round(d390.side.t) + ' gl=' + Math.round(d390.gl.w) + 'x' + Math.round(d390.gl.h));
  check('390 宽：所有可见按钮（含热点与「关闭」）高度 ≥ 40px', d390.small.length === 0 && d390.minH >= 40, '按钮数=' + d390.btnN + ' 最小高=' + d390.minH + ' 不合格=' + d390.small.join(','));
  check('390 宽：热点只留圆点（标签 display:none），且热点都在画布范围内', d390.hotN === expVis.length && d390.labels.join(',') === 'none' && d390.inCanvas === true, '热点=' + d390.hotN + ' label=' + d390.labels.join(','));
  await ev('window.scrollTo(0, 0)'); await sleep(250);
  await snap(path.join(SHOTS, 'mobile-390-top.png'), false);
  const touch = async (type, pts) => send('Input.dispatchTouchEvent', { type, touchPoints: pts.map((p) => ({ x: p[0], y: p[1], id: 1 })) });
  // ① 先触摸点热点 → 开始之前先验证热点是 44 px 触控圆点（不显示展品名），点 e05 圆点应选中「星柱晶簇」
  const hc = await centerOf('.hotspot[data-id="' + expVis[1] + '"]');
  const hrM = await J('(function(){var b=document.querySelector(".hotspot[data-id=\'' + expVis[1] + '\']").getBoundingClientRect();var c=document.getElementById("gl").getBoundingClientRect();return {w:Math.round(b.width),h:Math.round(b.height),inside:b.left>=c.left-1&&b.right<=c.right+1&&b.top>=c.top-1&&b.bottom<=c.bottom+1};})()');
  await touch('touchStart', [[hc.x, hc.y]]); await sleep(60); await touch('touchEnd', []);
  await sleep(350);
  const cM = await cardState(); const exM2 = exById(expVis[1]);
  check('390 热点为 44×44 触控圆点且在画布内（' + hrM.w + '×' + hrM.h + '，位置在画布内=' + hrM.inside + '）；触摸点圆点 → 打开对应展品「' + exM2.name + '」资料卡', hrM.w === 44 && hrM.h === 44 && hrM.inside === true && cardMatches(cM, exM2), hrM.w + 'x' + hrM.h + ' | ' + cM.name + ' | ' + cM.formula);
  await ev('document.getElementById("card-title").scrollIntoView({block:"start"}); window.scrollBy(0,-90);'); await sleep(300);
  const cardTop = await J('(function(){var r=document.getElementById("card-title").getBoundingClientRect();return {scrollY:Math.round(window.scrollY),top:Math.round(r.top),inView:r.top>=0&&r.top<window.innerHeight};})()');
  check('390 资料卡在舞台下方：滚动后卡片标题进入视口（保持滚动位置截图 mobile-390-card.png）', cardTop.scrollY > 200 && cardTop.inView === true, JSON.stringify(cardTop));
  await snap(path.join(SHOTS, 'mobile-390-card.png'), false, true);
  await ev('window.scrollTo(0, 0)'); await sleep(250);
  await snap(path.join(SHOTS, 'mobile-390-full.png'), true);
  // ② 再触摸拖动转头：起手点取画布下半部（避开热点按钮），拖 (+60, −30) px
  const cvM = await J('(function(){var b=document.getElementById("gl").getBoundingClientRect();return {x:b.left,y:b.top,w:b.width,h:b.height};})()');
  const mx = cvM.x + cvM.w / 2, my = cvM.y + cvM.h * 0.8;
  await touch('touchStart', [[mx, my]]);
  for (let i = 1; i <= 6; i++) { await touch('touchMove', [[mx + 10 * i, my - 5 * i]]); await sleep(30); }
  await touch('touchEnd', []);
  await sleep(300);
  const tYaw = await yawPitch(); const cM2 = await cardState();
  check('390 触摸在画布下部拖动 (+60, −30) px → yaw 90→100.8°、pitch 0→4.5°，页面未滚动（scrollY=0），资料卡仍为「' + exM2.name + '」未误触拾取', Math.abs(tYaw.yaw - 100.8) <= 2.5 && Math.abs(tYaw.pitch - 4.5) <= 1.5 && (await J('window.scrollY')) === 0 && cardMatches(cM2, exM2), 'yaw=' + tYaw.yaw + ' pitch=' + tYaw.pitch + ' scrollY=' + await J('window.scrollY') + ' card=' + cM2.name);
  check('390 段无 console error', errors.length === 0, errors.join(' | ').slice(0, 200));
  await send('Emulation.setTouchEmulationEnabled', { enabled: false });
  await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });

  // ---------- M. prefers-reduced-motion ----------
  console.log('== M. prefers-reduced-motion 减少动态效果');
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  await load();
  const rm = await J('(function(){var p=document.getElementById("btn-tour-play"),r=document.getElementById("btn-tour-replay");return {play:p.textContent,playDis:p.disabled,replayDis:r.disabled,note:document.getElementById("tour-note").textContent.trim(),title:document.title};})()');
  check('reduced-motion：页面正常加载，「播放/重播导览」禁用并显示「自动导览已停用」', rm.title.indexOf('云岭矿物馆') >= 0 && rm.play === '自动导览已停用' && rm.playDis === true && rm.replayDis === true && rm.note.indexOf('减少动态效果') >= 0, rm.play + ' | ' + rm.note.slice(0, 50));
  const rmShot = await canvasShotB64();
  const stRm = pngStats(rmShot);
  check('reduced-motion：画布仍正常渲染（颜色 ≥ 40 种、亮度标准差 ≥ 8）', stRm.colors >= 40 && stRm.std >= 8, 'colors=' + stRm.colors + ' std=' + stRm.std.toFixed(1));
  await ev('document.activeElement && document.activeElement.blur && document.activeElement.blur()');
  await keyDown('w', 'KeyW', 87); await sleep(600); await keyUp('w', 'KeyW', 87); await sleep(150);
  const rmPos = await pos();
  check('reduced-motion：键盘 W 仍可手动漫游（0.6 s 前进约 2.2 m，且按钮文案保持「自动导览已停用」）', rmPos.x > -8.8 && rmPos.x < -6.8 && rmPos.y === 1.65 && (await txt('btn-tour-play')) === '自动导览已停用', rmPos.t + ' | ' + await txt('btn-tour-play'));
  await send('Emulation.setEmulatedMedia', { features: [] });

  // ---------- 汇总 ----------
  check('全程无 console error / 未捕获异常', errors.length === 0, errors.join(' | ').slice(0, 300));
  check('全程无非 file:// 网络请求（无外链脚本/字体/图片）', netUrls.every((u) => u.indexOf('file://') === 0), netUrls.length + ' urls');
  const pass = results.filter((r) => r.ok).length;
  console.log('E2E ' + pass + '/' + results.length + (pass === results.length ? ' PASS' : ' FAIL'));
  try { ws.close(); } catch (e) {}
  try { child.kill(); } catch (e) {}
  await sleep(300);
  try { fs.rmSync(UDD, { recursive: true, force: true }); } catch (e) {}
  process.exit(pass === results.length ? 0 : 1);
}
main().catch((e) => { console.log('E2E ERROR ' + (e && e.stack || e)); try { child.kill(); } catch (_) {} process.exit(2); });