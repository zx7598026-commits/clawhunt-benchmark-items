// tests/shots_cdp.mjs — 归档截图（无头 Chrome + CDP，零 npm 依赖）
// 用法（题包根目录）：node tests/shots_cdp.mjs   输出 screenshots/shot-*.png
import { spawn, spawnSync } from 'child_process';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { fileURLToPath, pathToFileURL } from 'url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');
const PAGE = pathToFileURL(path.join(ROOT, 'site', 'index.html')).href;
const SHOTS = path.join(ROOT, 'screenshots');
const PORT = Number(process.env.CDP_PORT || 9478);
const candidates = [process.env.CHROME_PATH, 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe', '/usr/bin/google-chrome', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].filter(Boolean);
const CHROME = candidates.find((p) => fs.existsSync(p));
if (!CHROME) { console.log('FAIL 找不到 Chrome，可用环境变量 CHROME_PATH 指定'); process.exit(2); }
const UDD = path.join(os.tmpdir(), 'chrome_shots_qingheng_' + process.pid);
fs.rmSync(UDD, { recursive: true, force: true });
const proc = spawn(CHROME, ['--headless=new', '--remote-debugging-port=' + PORT, '--user-data-dir=' + UDD, '--window-size=1440,1000', '--no-first-run', '--no-default-browser-check', '--disable-extensions', '--hide-scrollbars', PAGE], { stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let ws, seq = 0; const pending = new Map();
function send(method, params) { return new Promise((resolve, reject) => { const id = ++seq; pending.set(id, (m) => { if (m.error) reject(new Error(method + ': ' + m.error.message)); else resolve(m.result); }); ws.send(JSON.stringify({ id, method, params: params || {} })); }); }
async function ev(expr) { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) throw new Error('EVAL: ' + ((r.exceptionDetails.exception && r.exceptionDetails.exception.description) || r.exceptionDetails.text)); return r.result.value; }
async function snapView(name) { const r = await send('Page.captureScreenshot', { format: 'png' }); const f = path.join(SHOTS, name); fs.mkdirSync(SHOTS, { recursive: true }); fs.writeFileSync(f, Buffer.from(r.data, 'base64')); console.log('shot ' + name + ' ' + fs.statSync(f).size + 'B'); }
async function snapFull(name) {
  const m = await send('Page.getLayoutMetrics');
  const w = Math.ceil(m.cssContentSize.width), h = Math.ceil(m.cssContentSize.height);
  const r = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true, clip: { x: 0, y: 0, width: w, height: h, scale: 1 } });
  const f = path.join(SHOTS, name); fs.mkdirSync(SHOTS, { recursive: true }); fs.writeFileSync(f, Buffer.from(r.data, 'base64')); console.log('shot ' + name + ' ' + w + 'x' + h + ' ' + fs.statSync(f).size + 'B');
}
async function waitReady() { for (let i = 0; i < 40; i++) { if ((await ev('document.readyState')) === 'complete') break; await sleep(150); } await sleep(600); }
const scrollTo = (sel) => ev('document.querySelector(' + JSON.stringify(sel) + ').scrollIntoView({block:"start"}); window.scrollBy(0,-12);');

try {
  let wsUrl = null;
  for (let i = 0; i < 60 && !wsUrl; i++) { try { const arr = await (await fetch('http://127.0.0.1:' + PORT + '/json/list')).json(); const p = arr.find((x) => x.type === 'page' && x.url.indexOf('index.html') >= 0) || arr.find((x) => x.type === 'page'); if (p) wsUrl = p.webSocketDebuggerUrl; } catch (e) {} if (!wsUrl) await sleep(300); }
  if (!wsUrl) throw new Error('Chrome 调试端口未就绪');
  ws = new WebSocket(wsUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = () => rej(new Error('WebSocket 连接失败')); });
  ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id && pending.has(m.id)) { const cb = pending.get(m.id); pending.delete(m.id); cb(m); } };
  await send('Runtime.enable'); await send('Page.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 1000, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: PAGE }); await sleep(1600); await waitReady();

  // 01 桌面 1440 整页（默认视图：页头 + 工具栏 + KPI 行 + 4 个图表 + 读图说明 + 页脚）
  await snapFull('shot-01-home-1440-full.png');

  // 02 悬停读数（7 月趋势点 → 顶部读数条高亮显示精确数值）
  await ev('(function(){var e=document.querySelectorAll("#wrap-trend circle.trend-dot")[6];e.dispatchEvent(new MouseEvent("mouseover",{bubbles:true}));})()');
  await ev('window.scrollTo(0,0)');
  await sleep(350);
  await snapView('shot-02-hover-readout.png');

  // 03 隐藏旧港线后的堆叠图（纵轴重算 0–200、图例删除线）
  await ev('(function(){var e=document.querySelectorAll("#wrap-trend circle.trend-dot")[6];e.dispatchEvent(new MouseEvent("mouseout",{bubbles:true}));})()');
  await ev('document.querySelector("#legend-stacked .legend-btn[data-series=harbor]").click()');
  await sleep(300);
  await scrollTo('#h-stacked');
  await sleep(250);
  await snapView('shot-03-hide-harbor.png');
  await ev('document.getElementById("btn-reset").click()'); await sleep(250);

  // 04 数据表视图（48 行）
  await ev('document.getElementById("btn-view").click()'); await sleep(300);
  await ev('window.scrollTo(0,0)'); await sleep(250);
  await snapView('shot-04-table-view.png');
  await ev('document.getElementById("btn-view").click()'); await sleep(250);

  // 05 筛选旧港线 + 夜骑占比降序
  await ev('(function(){var c=document.getElementById("sel-corridor");c.value="harbor";c.dispatchEvent(new Event("change",{bubbles:true}));var s=document.getElementById("sel-sort");s.value="night-desc";s.dispatchEvent(new Event("change",{bubbles:true}));})()');
  await sleep(300);
  await ev('window.scrollTo(0,0)'); await sleep(250);
  await snapView('shot-05-filter-harbor.png');
  await ev('document.getElementById("btn-reset").click()'); await sleep(250);

  // 06 说明弹窗
  await ev('document.getElementById("btn-help").click()'); await sleep(350);
  await snapView('shot-06-help-dialog.png');
  await ev('document.getElementById("btn-help-close").click()'); await sleep(250);

  // 07 手机 390 整页（单列）
  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  await send('Page.navigate', { url: PAGE }); await sleep(1600); await waitReady();
  await ev('window.scrollTo(0,0)'); await sleep(300);
  await snapFull('shot-07-mobile-390-full.png');
  console.log('DONE 7 shots');
} catch (e) { console.log('ERROR ' + (e && e.message ? e.message : e)); process.exitCode = 1; }
finally { try { ws && ws.close(); } catch (e) {} try { spawnSync('taskkill', ['/PID', String(proc.pid), '/T', '/F'], { stdio: 'ignore' }); } catch (e) {} await sleep(300); process.exit(process.exitCode || 0); }