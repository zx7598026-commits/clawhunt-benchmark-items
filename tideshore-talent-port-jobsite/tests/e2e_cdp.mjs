// tests/e2e_cdp.mjs — 浏览器端到端验收（零 npm 依赖：Node 22+ 内置 WebSocket/fetch + 本机 Chrome 无头模式）
// 用法（题包根目录）：node tests/e2e_cdp.mjs     退出码 0 = 全部通过
import { spawn, spawnSync } from 'child_process';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { fileURLToPath, pathToFileURL } from 'url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');
const PAGE = pathToFileURL(path.join(ROOT, 'site', 'index.html')).href;
const SHOTS = path.join(ROOT, 'screenshots');
const PORT = Number(process.env.CDP_PORT || 9461);
const candidates = [process.env.CHROME_PATH, 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe', '/usr/bin/google-chrome', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].filter(Boolean);
const CHROME = candidates.find((p) => fs.existsSync(p));
if (!CHROME) { console.log('FAIL 找不到 Chrome/Edge，可用环境变量 CHROME_PATH 指定'); process.exit(2); }
const UDD = path.join(os.tmpdir(), 'chrome_e2e_tideshore_' + process.pid);
fs.rmSync(UDD, { recursive: true, force: true });
const proc = spawn(CHROME, ['--headless=new', '--remote-debugging-port=' + PORT, '--user-data-dir=' + UDD, '--window-size=1440,900', '--no-first-run', '--no-default-browser-check', '--disable-extensions', '--hide-scrollbars', PAGE], { stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let ws, seq = 0; const pending = new Map(); const logs = []; const results = [];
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
async function snap(file, full) {
  const params = { format: 'png' };
  if (full) { const m = await send('Page.getLayoutMetrics'); const cs = m.cssContentSize || m.contentSize; params.clip = { x: 0, y: 0, width: cs.width, height: cs.height, scale: 1 }; params.captureBeyondViewport = true; }
  const r = await send('Page.captureScreenshot', params);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, Buffer.from(r.data, 'base64'));
  return fs.statSync(file).size;
}
const resetJs = '(function(){document.getElementById("btn-reset").click(); return true;})()';
async function countCards() { return JSON.parse(await ev('JSON.stringify({n:document.querySelectorAll("#job-list .job-card").length, r:(document.getElementById("result-count")||{}).textContent, first:(document.querySelector("#job-list .job-title-btn")||{}).textContent})')); }

try {
  let wsUrl = null;
  for (let i = 0; i < 60 && !wsUrl; i++) {
    try {
      const resp = await fetch('http://127.0.0.1:' + PORT + '/json/list');
      const arr = await resp.json();
      const p = arr.find((x) => x.type === 'page' && x.url.indexOf('t3_jobsite') >= 0) || arr.find((x) => x.type === 'page' && x.url.indexOf('index.html') >= 0) || arr.find((x) => x.type === 'page');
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
    if (m.method === 'Runtime.exceptionThrown') logs.push('EXC ' + String(m.params.exceptionDetails.text).slice(0, 140));
    if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') logs.push('CONSOLE ' + m.params.args.map((a) => a.value || a.description || '').join(' ').slice(0, 140));
  };
  await send('Runtime.enable'); await send('Page.enable'); await send('Log.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: PAGE });
  await sleep(1500);
  for (let i = 0; i < 40; i++) { if ((await ev('document.readyState')) === 'complete') break; await sleep(150); }
  await sleep(500);

  const s1 = JSON.parse(await ev('JSON.stringify({title:document.title, theme:document.documentElement.getAttribute("data-theme"), jobs:(document.getElementById("stat-jobs")||{}).textContent, cities:(document.getElementById("stat-cities")||{}).textContent, cats:(document.getElementById("stat-cats")||{}).textContent, salary:(document.getElementById("stat-salary")||{}).textContent})'));
  check('T1 首屏统计 30/5/5/9.9', /30/.test(s1.jobs||'') && /5/.test(s1.cities||'') && /5/.test(s1.cats||'') && /9\.9/.test(s1.salary||''), JSON.stringify(s1));
  const c0 = await countCards();
  check('T2 初始列表 6 条/页', c0.n === 6, JSON.stringify(c0));

  const ch = JSON.parse(await ev('JSON.stringify({city:[...document.querySelectorAll("#chart-city .chart-value")].map(function(e){return e.textContent}), sal:[...document.querySelectorAll("#chart-salary .chart-value")].map(function(e){return e.textContent})})'));
  check('T3 图表数值 10/5/6/5/4 与 8.7/7.4/10.7/6.8/14.8', JSON.stringify(ch.city) === JSON.stringify(['10','5','6','5','4']) && JSON.stringify(ch.sal) === JSON.stringify(['8.7','7.4','10.7','6.8','14.8']), JSON.stringify(ch));

  await snap(path.join(SHOTS, 'e2e-01-desktop-hero.png'), false);
  check('S1 桌面首屏截图', fs.statSync(path.join(SHOTS, 'e2e-01-desktop-hero.png')).size > 20000, 'ok');

  await ev('document.getElementById("btn-theme").click()'); await sleep(200);
  const th = JSON.parse(await ev('JSON.stringify({t:document.documentElement.getAttribute("data-theme"), p:document.getElementById("btn-theme").getAttribute("aria-pressed"), bg:getComputedStyle(document.documentElement).getPropertyValue("--c-bg").trim()})'));
  check('T4 深色主题', th.t === 'dark' && th.p === 'true' && th.bg === '#0c1a20', JSON.stringify(th));
  await snap(path.join(SHOTS, 'e2e-02-dark-hero.png'), false);
  await ev('document.getElementById("btn-theme").click()'); await sleep(200);
  const th2 = JSON.parse(await ev('JSON.stringify({t:document.documentElement.getAttribute("data-theme"), bg:getComputedStyle(document.documentElement).getPropertyValue("--c-bg").trim()})'));
  check('T5 回到浅色', th2.t === 'light' && th2.bg === '#f4f7f8', JSON.stringify(th2));

  await ev('(function(){var el=document.getElementById("q"); el.value="酒店"; el.dispatchEvent(new Event("input",{bubbles:true})); return true;})()'); await sleep(250);
  const sr = JSON.parse(await ev('JSON.stringify({n:document.querySelectorAll("#job-list .job-card").length, r:(document.getElementById("result-count")||{}).textContent, texts:[...document.querySelectorAll("#job-list .job-card")].map(function(c){return c.textContent})})'));
  check('T6 搜索"酒店"', sr.n >= 1 && sr.n <= 6 && sr.texts.every((t) => t.indexOf('酒店') >= 0), 'n=' + sr.n + ' r=' + sr.r);
  await ev(resetJs); await sleep(150);

  const cat = await ev('(function(){var el=document.getElementById("f-category"); var v=el.options[1].value; el.value=v; el.dispatchEvent(new Event("change",{bubbles:true})); return v;})()');
  await sleep(200);
  const cf = await countCards();
  check('T7 类别筛选', cf.n >= 1 && cf.n <= 6 && cf.r !== c0.r, 'v=' + cat + ' ' + JSON.stringify(cf));
  await ev(resetJs); await sleep(150);

  await ev('(function(){var el=document.getElementById("sort"); el.value="salary"; el.dispatchEvent(new Event("change",{bubbles:true})); return true;})()'); await sleep(200);
  const salT = JSON.parse(await ev('JSON.stringify([...document.querySelectorAll("#job-list .job-salary")].map(function(e){return e.textContent}))'));
  const maxs = salT.map((t) => { const m = String(t).match(/(\d+(?:\.\d+)?)\D+(\d+(?:\.\d+)?)/); return m ? parseFloat(m[2]) : NaN; });
  let desc = maxs.length === 6 && maxs.every((x) => !isNaN(x));
  for (let i = 1; i < maxs.length && desc; i++) if (maxs[i] > maxs[i-1]) desc = false;
  check('T8 薪资从高到低（按薪资上限降序，前三 30/28/26）', desc && maxs[0] === 30 && maxs[1] === 28 && maxs[2] === 26, JSON.stringify(salT).slice(0, 160));
  await ev(resetJs); await sleep(150);

  const before = await countCards();
  const pg = await ev('(function(){var b=document.querySelector("#pager [data-page=\\"2\\"]"); if(!b) return false; b.click(); return true;})()'); await sleep(200);
  const after = await countCards();
  check('T9 分页第 2 页', pg === true && after.n >= 1 && after.first !== before.first, 'before=' + before.first + ' after=' + after.first);
  await ev(resetJs); await sleep(150);

  await ev('(function(){var b=document.querySelector("#job-list [data-fav]"); b.click(); return b.getAttribute("data-fav");})()'); await sleep(200);
  const fv = JSON.parse(await ev('JSON.stringify({c:(document.getElementById("fav-count")||{}).textContent, pressed:document.querySelector("#job-list [data-fav]").getAttribute("aria-pressed")})'));
  check('T10 收藏 +1', /1/.test(fv.c || '') && fv.pressed === 'true', JSON.stringify(fv));
  await ev('(function(){var c=document.getElementById("only-fav"); c.checked=true; c.dispatchEvent(new Event("change",{bubbles:true})); return true;})()'); await sleep(200);
  const of = await countCards();
  check('T11 仅看收藏 = 1 条', of.n === 1, JSON.stringify(of));
  await ev('(function(){var c=document.getElementById("only-fav"); c.checked=false; c.dispatchEvent(new Event("change",{bubbles:true})); return true;})()'); await sleep(150);

  const openOk = await ev('(function(){var b=document.querySelector("#job-list [data-open]"); if(!b) b=document.querySelector("#job-list .job-title-btn"); if(!b) return false; b.click(); return true;})()'); await sleep(250);
  const d = JSON.parse(await ev('JSON.stringify({hidden:document.getElementById("job-detail").hidden, disp:getComputedStyle(document.getElementById("job-detail")).display, len:((document.getElementById("detail-body")||{}).textContent||"").length, head:(document.querySelector("#job-detail h2, #job-detail h3")||{}).textContent})'));
  check('T12 职位详情打开', openOk === true && !d.hidden && d.disp !== 'none' && d.len > 50, JSON.stringify(d).slice(0, 200));
  const apOk = await ev('(function(){var b=document.querySelector("#job-detail [data-detail-apply]"); if(!b) return false; b.click(); return true;})()'); await sleep(250);
  const ap = JSON.parse(await ev('JSON.stringify({job:document.getElementById("ap-job").value, opts:document.getElementById("ap-job").options.length})'));
  check('T13 详情→申请带出职位', apOk === true && !!ap.job, JSON.stringify(ap));

  await ev('(function(){var f=document.getElementById("apply-form"); if(f.requestSubmit) f.requestSubmit(); else f.dispatchEvent(new Event("submit",{cancelable:true,bubbles:true})); return true;})()'); await sleep(250);
  const fe = JSON.parse(await ev('JSON.stringify({errs:["ap-job-err","ap-name-err","ap-email-err","ap-phone-err","ap-resume-err","ap-avail-err","ap-terms-err"].map(function(id){var e=document.getElementById(id);return {id:id,t:e?e.textContent.trim().slice(0,24):"MISSING"}}), recHidden:document.getElementById("apply-receipt").hidden})'));
  const errN = fe.errs.filter((x) => x.t && x.t !== 'MISSING').length;
  check('T14 空/缺项表单校验', errN >= 4 && fe.recHidden !== false, 'errs=' + errN + ' recHidden=' + fe.recHidden);

  await ev('(function(){function set(id,v){var e=document.getElementById(id); e.value=v; e.dispatchEvent(new Event("input",{bubbles:true})); e.dispatchEvent(new Event("change",{bubbles:true}));} set("ap-name","林小汐"); set("ap-email","lin.xiaoxi@example.com"); set("ap-phone","13800001234"); set("ap-resume","三年滨海文旅园区活动策划与新媒体运营经验，擅长内容策划、社群运营与数据复盘，可独立完成方案撰写与落地执行。"); var a=document.getElementById("ap-avail"); a.value="week"; a.dispatchEvent(new Event("change",{bubbles:true})); var t=document.getElementById("ap-terms"); t.checked=true; t.dispatchEvent(new Event("change",{bubbles:true})); return document.getElementById("ap-job").value;})()');
  await sleep(200);
  await ev('(function(){var f=document.getElementById("apply-form"); if(f.requestSubmit) f.requestSubmit(); else f.dispatchEvent(new Event("submit",{cancelable:true,bubbles:true})); return true;})()'); await sleep(300);
  const rc = JSON.parse(await ev('JSON.stringify({hidden:document.getElementById("apply-receipt").hidden, code:((document.getElementById("rc-code")||{}).textContent||"").trim(), left:["ap-job-err","ap-name-err","ap-email-err","ap-phone-err","ap-resume-err","ap-avail-err","ap-terms-err"].map(function(id){var e=document.getElementById(id);return e?e.textContent.trim().slice(0,30):"MISSING"}).filter(function(x){return x&&x!=="MISSING"})})'));
  check('T15 有效申请提交回执', rc.hidden === false && rc.code.length >= 4 && rc.left.length === 0, JSON.stringify(rc).slice(0, 260));
  await ev('document.getElementById("btn-again").click()'); await sleep(250);
  const ag = JSON.parse(await ev('JSON.stringify({hidden:document.getElementById("apply-receipt").hidden})'));
  check('T16 再投一份复位', ag.hidden === true, JSON.stringify(ag));

  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true }); await sleep(600);
  const mv = JSON.parse(await ev('JSON.stringify({sw:document.documentElement.scrollWidth, cw:document.documentElement.clientWidth, menuDisp:getComputedStyle(document.getElementById("btn-menu")).display, menuH:Math.round(document.getElementById("btn-menu").getBoundingClientRect().height), open:document.getElementById("site-nav").classList.contains("open")})'));
  check('T17 手机 390 无横向滚动', mv.sw === mv.cw && mv.sw === 390 && mv.menuDisp !== 'none' && mv.menuH >= 44, JSON.stringify(mv));
  await ev('window.scrollTo(0,0)'); await sleep(300);
  await snap(path.join(SHOTS, 'e2e-03-mobile.png'), false);
  check('S2 手机首屏截图', fs.statSync(path.join(SHOTS, 'e2e-03-mobile.png')).size > 10000, 'ok');
  await ev('document.getElementById("btn-menu").click()'); await sleep(300);
  const mv2 = JSON.parse(await ev('JSON.stringify({open:document.getElementById("site-nav").classList.contains("open"), exp:document.getElementById("btn-menu").getAttribute("aria-expanded")})'));
  check('T18 手机菜单展开', mv2.open === true && mv2.exp === 'true', JSON.stringify(mv2));
  await ev('document.dispatchEvent(new KeyboardEvent("keydown",{key:"Escape",bubbles:true})); window.dispatchEvent(new KeyboardEvent("keydown",{key:"Escape",bubbles:true}));'); await sleep(250);
  const mv3 = JSON.parse(await ev('JSON.stringify({open:document.getElementById("site-nav").classList.contains("open"), exp:document.getElementById("btn-menu").getAttribute("aria-expanded"), focus:document.activeElement.id})'));
  check('T19 Esc 收起菜单并还焦点', mv3.open === false && mv3.exp === 'false' && mv3.focus === 'btn-menu', JSON.stringify(mv3));
  check('T20 控制台零报错', logs.length === 0, logs.slice(0, 4).join(' || '));
} catch (e) {
  console.log('ERROR ' + (e && e.message ? e.message : e));
  results.push({ name: 'exception', ok: false });
} finally {
  const pass = results.filter((r) => r.ok).length;
  console.log('SUMMARY ' + pass + '/' + results.length + ' PASS | consoleErrors=' + logs.length);
  try { ws && ws.close(); } catch (e) {}
  try { spawnSync('taskkill', ['/PID', String(proc.pid), '/T', '/F'], { stdio: 'ignore' }); } catch (e) {}
  await sleep(400);
  process.exit(pass === results.length && results.length > 0 ? 0 : 1);
}
