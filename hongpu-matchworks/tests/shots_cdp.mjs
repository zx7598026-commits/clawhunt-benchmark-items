// tests/shots_cdp.mjs — 归档截图（无头 Chrome + CDP，零 npm 依赖）
// 用法（题包根目录）：node tests/shots_cdp.mjs   输出 screenshots/shot-*.png
import { spawn, spawnSync } from 'child_process';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { fileURLToPath, pathToFileURL } from 'url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');
const PAGE = pathToFileURL(path.join(ROOT, 'game', 'index.html')).href;
const SHOTS = path.join(ROOT, 'screenshots');
const PORT = Number(process.env.CDP_PORT || 9466);
const candidates = [process.env.CHROME_PATH, 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe', '/usr/bin/google-chrome', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].filter(Boolean);
const CHROME = candidates.find((p) => fs.existsSync(p));
if (!CHROME) { console.log('FAIL 找不到 Chrome，可用环境变量 CHROME_PATH 指定'); process.exit(2); }
const UDD = path.join(os.tmpdir(), 'chrome_shots_hongpu_' + process.pid);
fs.rmSync(UDD, { recursive: true, force: true });
const proc = spawn(CHROME, ['--headless=new', '--remote-debugging-port=' + PORT, '--user-data-dir=' + UDD, '--window-size=1440,900', '--no-first-run', '--no-default-browser-check', '--disable-extensions', '--hide-scrollbars', PAGE], { stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let ws, seq = 0; const pending = new Map();
function send(method, params) { return new Promise((resolve, reject) => { const id = ++seq; pending.set(id, (m) => { if (m.error) reject(new Error(method + ': ' + m.error.message)); else resolve(m.result); }); ws.send(JSON.stringify({ id, method, params: params || {} })); }); }
async function ev(expr) { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) throw new Error('EVAL: ' + ((r.exceptionDetails.exception && r.exceptionDetails.exception.description) || r.exceptionDetails.text)); return r.result.value; }
async function snap(name) { const r = await send('Page.captureScreenshot', { format: 'png' }); const f = path.join(SHOTS, name); fs.mkdirSync(SHOTS, { recursive: true }); fs.writeFileSync(f, Buffer.from(r.data, 'base64')); console.log('shot ' + name + ' ' + fs.statSync(f).size + 'B'); }
async function waitReady() { for (let i = 0; i < 40; i++) { if ((await ev('document.readyState')) === 'complete') break; await sleep(150); } await sleep(600); }
const pickLevel = (i) => 'document.querySelectorAll("#level-list .level-btn")[' + i + '].click()';
// 点一次提示，再依次点高亮的两格完成这次确定性交换
async function hintStep() {
  await ev('document.getElementById("btn-hint").click()'); await sleep(160);
  await ev('(function(){var h=document.querySelectorAll("#board .cell.hint");for(var i=0;i<h.length;i++)h[i].click();})()');
  await sleep(420);
}

try {
  let wsUrl = null;
  for (let i = 0; i < 60 && !wsUrl; i++) { try { const arr = await (await fetch('http://127.0.0.1:' + PORT + '/json/list')).json(); const p = arr.find((x) => x.type === 'page' && x.url.indexOf('hongpu-matchworks') >= 0) || arr.find((x) => x.type === 'page' && x.url.indexOf('index.html') >= 0) || arr.find((x) => x.type === 'page'); if (p) wsUrl = p.webSocketDebuggerUrl; } catch (e) {} if (!wsUrl) await sleep(300); }
  if (!wsUrl) throw new Error('Chrome 调试端口未就绪');
  ws = new WebSocket(wsUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = () => rej(new Error('WebSocket 连接失败')); });
  ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id && pending.has(m.id)) { const cb = pending.get(m.id); pending.delete(m.id); cb(m); } };
  await send('Runtime.enable'); await send('Page.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: PAGE }); await sleep(1600);
  await waitReady();

  // 01 首屏（浅色默认 · l01 初见虹珀）
  await ev('window.scrollTo(0,0)'); await sleep(500);
  await snap('shot-01-home.png');

  // 02 玩法说明弹窗
  await ev('document.getElementById("btn-help").click()'); await sleep(400);
  await snap('shot-02-help-dialog.png');
  await ev('document.getElementById("btn-help-close").click()'); await sleep(300);

  // 03 深色主题 + l05 霜白与石（两块石头）+ 提示高亮
  await ev('(function(){' + pickLevel(4) + ';document.getElementById("btn-theme").click();})()');
  await sleep(600);
  await ev('document.getElementById("btn-hint").click()'); await sleep(500);
  await ev('window.scrollTo(0,0)'); await sleep(200);
  await snap('shot-03-dark-l05-stones-hint.png');

  // 04 浅色主题 + l07 双石回廊走 3 步后的进度 + 再点一次提示
  await ev('(function(){' + pickLevel(6) + ';document.getElementById("btn-theme").click();})()');
  await sleep(700);
  for (let k = 0; k < 3; k++) await hintStep();
  await ev('document.getElementById("btn-hint").click()'); await sleep(500);
  await ev('window.scrollTo(0,0)'); await sleep(200);
  await snap('shot-04-light-l07-progress.png');

  // 05 手机 390×844（刷新回默认 l01 浅色）
  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  await send('Page.navigate', { url: PAGE }); await sleep(1600);
  await waitReady();
  await ev('window.scrollTo(0,0)'); await sleep(500);
  await snap('shot-05-mobile.png');
  console.log('DONE 5 shots');
} catch (e) { console.log('ERROR ' + (e && e.message ? e.message : e)); process.exitCode = 1; }
finally { try { ws && ws.close(); } catch (e) {} try { spawnSync('taskkill', ['/PID', String(proc.pid), '/T', '/F'], { stdio: 'ignore' }); } catch (e) {} await sleep(300); process.exit(process.exitCode || 0); }
