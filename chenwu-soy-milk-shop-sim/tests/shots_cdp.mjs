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
const PORT = Number(process.env.CDP_PORT || 9463);
const candidates = [process.env.CHROME_PATH, 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe', '/usr/bin/google-chrome', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].filter(Boolean);
const CHROME = candidates.find((p) => fs.existsSync(p));
if (!CHROME) { console.log('FAIL 找不到 Chrome，可用环境变量 CHROME_PATH 指定'); process.exit(2); }
const UDD = path.join(os.tmpdir(), 'chrome_shots_chenwu_' + process.pid);
fs.rmSync(UDD, { recursive: true, force: true });
const proc = spawn(CHROME, ['--headless=new', '--remote-debugging-port=' + PORT, '--user-data-dir=' + UDD, '--window-size=1440,900', '--no-first-run', '--no-default-browser-check', '--disable-extensions', '--hide-scrollbars', PAGE], { stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let ws, seq = 0; const pending = new Map();
function send(method, params) { return new Promise((resolve, reject) => { const id = ++seq; pending.set(id, (m) => { if (m.error) reject(new Error(method + ': ' + m.error.message)); else resolve(m.result); }); ws.send(JSON.stringify({ id, method, params: params || {} })); }); }
async function ev(expr) { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) throw new Error('EVAL: ' + ((r.exceptionDetails.exception && r.exceptionDetails.exception.description) || r.exceptionDetails.text)); return r.result.value; }
async function snap(name) { const r = await send('Page.captureScreenshot', { format: 'png' }); const f = path.join(SHOTS, name); fs.mkdirSync(SHOTS, { recursive: true }); fs.writeFileSync(f, Buffer.from(r.data, 'base64')); console.log('shot ' + name + ' ' + fs.statSync(f).size + 'B'); }

try {
  let wsUrl = null;
  for (let i = 0; i < 60 && !wsUrl; i++) { try { const arr = await (await fetch('http://127.0.0.1:' + PORT + '/json/list')).json(); const p = arr.find((x) => x.type === 'page' && x.url.indexOf('index.html') >= 0) || arr.find((x) => x.type === 'page'); if (p) wsUrl = p.webSocketDebuggerUrl; } catch (e) {} if (!wsUrl) await sleep(300); }
  if (!wsUrl) throw new Error('Chrome 调试端口未就绪');
  ws = new WebSocket(wsUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = () => rej(new Error('WebSocket 连接失败')); });
  ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id && pending.has(m.id)) { const cb = pending.get(m.id); pending.delete(m.id); cb(m); } };
  await send('Runtime.enable'); await send('Page.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: PAGE }); await sleep(1500);
  for (let i = 0; i < 40; i++) { if ((await ev('document.readyState')) === 'complete') break; await sleep(150); } await sleep(400);

  // 05 帮助弹窗（标题屏上方）
  await ev('document.getElementById("btn-rules").click()'); await sleep(300);
  await snap('shot-05-help-dialog.png');
  await ev('document.getElementById("btn-help-close").click()'); await sleep(200);

  // 06 采购备货（Q12 备货输入后）
  await ev('document.getElementById("btn-start").click()'); await sleep(250);
  await ev('(function(){var q={p01:13,p02:10,p03:10,p04:8,p05:8,p06:10};Object.keys(q).forEach(function(k){var e=document.getElementById("buy-"+k);e.value=String(q[k]);e.dispatchEvent(new Event("input",{bubbles:true}));});window.scrollTo(0,0);})()'); await sleep(300);
  await snap('shot-06-purchase.png');

  // 07 结算明细（含 9 项摘要）
  await ev('document.getElementById("btn-to-price").click()'); await sleep(200);
  await ev('document.getElementById("btn-to-settle").click()'); await sleep(250);
  await ev('document.getElementById("phase-settle").scrollIntoView({block:"start"}); window.scrollBy(0,-90)'); await sleep(300);
  await snap('shot-07-settle.png');

  // 08 深色主题（主屏顶部）
  await ev('document.getElementById("btn-theme").click(); window.scrollTo(0,0)'); await sleep(350);
  await snap('shot-08-dark.png');

  // 09 结束屏（连续 0 备货经营至资金为负）
  await ev('(function(){var n=0;while(document.getElementById("screen-end").hidden&&n<80){if(!document.getElementById("phase-purchase").hidden)document.getElementById("btn-to-price").click();if(!document.getElementById("phase-pricing").hidden&&!document.getElementById("btn-to-settle").disabled)document.getElementById("btn-to-settle").click();if(!document.getElementById("phase-settle").hidden)document.getElementById("btn-next-day").click();n++;}window.scrollTo(0,0);})()'); await sleep(400);
  await snap('shot-09-end.png');
  console.log('DONE 5 shots');
} catch (e) { console.log('ERROR ' + (e && e.message ? e.message : e)); process.exitCode = 1; }
finally { try { ws && ws.close(); } catch (e) {} try { spawnSync('taskkill', ['/PID', String(proc.pid), '/T', '/F'], { stdio: 'ignore' }); } catch (e) {} await sleep(300); process.exit(process.exitCode || 0); }
