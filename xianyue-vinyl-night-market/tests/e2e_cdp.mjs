// tests/e2e_cdp.mjs — 浏览器端到端验收（零 npm 依赖：Node 22+ 内置 WebSocket/fetch + 本机 Chrome 无头模式）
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
const DATA = engine.DATA;
const PORT = Number(process.env.CDP_PORT || 9481);
const candidates = [process.env.CHROME_PATH, 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe', '/usr/bin/google-chrome', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].filter(Boolean);
const CHROME = candidates.find((p) => fs.existsSync(p));
if (!CHROME) { console.log('FAIL 找不到 Chrome/Edge，可用环境变量 CHROME_PATH 指定'); process.exit(2); }
const UDD = path.join(os.tmpdir(), 'chrome_e2e_xianyue_' + process.pid);
fs.rmSync(UDD, { recursive: true, force: true });
spawn(CHROME, ['--headless=new', '--remote-debugging-port=' + PORT, '--user-data-dir=' + UDD, '--window-size=1440,1000', '--no-first-run', '--no-default-browser-check', '--disable-extensions', '--hide-scrollbars', PAGE], { stdio: 'ignore' });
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
async function load() {
  await send('Page.navigate', { url: PAGE });
  await sleep(900);
  for (let i = 0; i < 40; i++) { if ((await ev('document.readyState')) === 'complete') break; await sleep(150); }
  await sleep(450);
}
async function key(k, code, vk, text) {
  const b = { key: k, code: code, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk };
  if (text) b.text = text;
  await send('Input.dispatchKeyEvent', Object.assign({ type: 'keyDown' }, b));
  await send('Input.dispatchKeyEvent', Object.assign({ type: 'keyUp' }, b));
  await sleep(160);
}
const txt = (id) => ev('document.getElementById(' + JSON.stringify(id) + ').textContent.trim().replace(/\\s+/g, " ")');
const clickSel = async (sel) => { await ev('(function(){var e=document.querySelector(' + JSON.stringify(sel) + ');if(!e)throw new Error("missing element " + ' + JSON.stringify(sel) + ');e.click();})()'); await sleep(170); };
const visCount = (sel) => ev('Array.from(document.querySelectorAll(' + JSON.stringify(sel) + ')).filter(function(e){return !e.hidden && e.offsetParent !== null}).length');
const pressOf = (sel) => ev('document.querySelector(' + JSON.stringify(sel) + ').getAttribute("aria-pressed")');
const rect = (sel) => J('(function(){var e=document.querySelector(' + JSON.stringify(sel) + ');if(!e)return null;var r=e.getBoundingClientRect();return {l:Math.round(r.left*10)/10,t:Math.round(r.top*10)/10,r:Math.round(r.right*10)/10,b:Math.round(r.bottom*10)/10,w:Math.round(r.width*10)/10,h:Math.round(r.height*10)/10}})()');
const scrollTo = async (sel) => { await ev('(function(){var e=document.querySelector(' + JSON.stringify(sel) + ');e.scrollIntoView({block:"start", behavior:"instant"});})()'); await sleep(350); };
const order = async () => J('({count:(document.getElementById("order-count")||{}).textContent,sub:(document.getElementById("order-subtotal")||{}).textContent,disc:(document.getElementById("order-discount")||{}).textContent,total:(document.getElementById("order-total")||{}).textContent})');

async function main() {
  let wsUrl = null;
  for (let i = 0; i < 60; i++) {
    try { const list = await (await fetch('http://127.0.0.1:' + PORT + '/json/list')).json(); const pg = list.find((t) => t.type === 'page' && t.url.indexOf('index.html') >= 0); if (pg) { wsUrl = pg.webSocketDebuggerUrl; break; } } catch (e) {}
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
  await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 1000, deviceScaleFactor: 1, mobile: false });
  await load();

  // ---------- A. 加载与无障碍骨架 ----------
  console.log('== A. 加载与无障碍骨架');
  const meta = await J('({title:document.title,lang:document.documentElement.lang,h1:document.querySelectorAll("h1").length,header:document.querySelectorAll("header").length,nav:document.querySelectorAll("nav").length,main:document.querySelectorAll("main").length,footer:document.querySelectorAll("footer").length,skip:(document.querySelector("a.skip")||{}).getAttribute?(document.querySelector("a.skip").getAttribute("href")):null,h1t:(document.querySelector("h1")||{}).innerText})');
  check('标题含「黑胶夜市 2027 · 弦月唱片行」', meta.title.indexOf('黑胶夜市 2027') >= 0 && meta.title.indexOf('弦月唱片行') >= 0, meta.title);
  check('lang=zh-CN、唯一 h1、header/nav/main/footer 地标、skip 链接指向 #main', meta.lang === 'zh-CN' && meta.h1 === 1 && meta.header >= 1 && meta.nav >= 2 && meta.main === 1 && meta.footer === 1 && meta.skip === '#main', JSON.stringify(meta));
  check('h1 叠排「黑胶 / 夜市 / 2027」', /黑胶/.test(meta.h1t) && /夜市/.test(meta.h1t) && /2027/.test(meta.h1t), meta.h1t.replace(/\n/g, '/'));
  const secs = await J('Array.from(document.querySelectorAll("main section")).map(function(s){return {id:s.id,lb:s.getAttribute("aria-labelledby"),ok:!!document.getElementById(s.getAttribute("aria-labelledby")||"")}})');
  check('hero + 5 个区块 section 均以 aria-labelledby 关联真实标题', secs.length === 6 && secs.every((s) => s.ok), JSON.stringify(secs.map((s) => s.id)));
  const navLinks = await J('Array.from(document.querySelectorAll(".site-nav a")).map(function(a){return a.getAttribute("href")})');
  check('导航 5 个锚点均有对应区块', navLinks.join(',') === '#lineup,#vendors,#schedule,#tickets,#faq' && (await ev('["#lineup","#vendors","#schedule","#tickets","#faq"].every(function(h){return !!document.querySelector(h)})')), navLinks.join(','));
  const heroSvg = await J('(function(){var s=document.querySelector(".hero-art svg");return {role:s.getAttribute("role"),label:s.getAttribute("aria-label"),vb:s.getAttribute("viewBox"),circles:s.querySelectorAll("circle").length}})()');
  check('hero 主视觉 SVG：role=img、有可读 aria-label、viewBox 640×640、17 个圆', heroSvg.role === 'img' && (heroSvg.label || '').indexOf('黑胶') >= 0 && heroSvg.vb === '0 0 640 640' && heroSvg.circles === 17, JSON.stringify(heroSvg).slice(0, 120));
  check('4 个汇总区（阵容计数 / 摊位计数 / 时间表计数 / 票务合计）均在 aria-live=polite 容器内（连同 3 个步进器读数共 7 处）', (await ev('document.querySelectorAll("[aria-live=polite]").length')) === 7 && (await ev('["lineup-count","vendor-count","schedule-count","order-total"].every(function(id){return document.getElementById(id).closest("[aria-live=polite]")!==null})')));

  // ---------- B. 阵容默认与筛选 ----------
  console.log('== B. 阵容筛选（舞台 × 日期）');
  check('默认 8 张阵容卡、计数「显示 8 / 8 组」', (await visCount('#lineup-grid .lineup-card')) === 8 && (await txt('lineup-count')) === '显示 8 / 8 组', await txt('lineup-count'));
  const names = await J('Array.from(document.querySelectorAll("#lineup-grid .lineup-card h3")).map(function(e){return e.textContent.trim()})');
  check('8 组阵容名与 data 一致', names.join(',') === DATA.lineup.map((a) => a.name).join(','), names.join(','));
  await clickSel('#lineup-filters .chip[data-value="main"]');
  check('点「主舞台」→ 5 张、计数 5 / 8、aria-pressed=true', (await visCount('#lineup-grid .lineup-card')) === 5 && (await txt('lineup-count')) === '显示 5 / 8 组' && (await pressOf('#lineup-filters .chip[data-value="main"]')) === 'true' && (await pressOf('#lineup-filters .chip[data-value="all"]')) === 'false', await txt('lineup-count'));
  await clickSel('#lineup-filters .chip[data-group="day"][data-value="sat"]');
  const idsMainSat = await J('Array.from(document.querySelectorAll("#lineup-grid .lineup-card")).filter(function(e){return !e.hidden}).map(function(e){return e.getAttribute("data-id")})');
  check('叠加「周六」→ 3 张（a01 a02 a03），舞台选择保留', idsMainSat.join(',') === 'a01,a02,a03' && (await txt('lineup-count')) === '显示 3 / 8 组' && (await pressOf('#lineup-filters .chip[data-value="main"]')) === 'true', idsMainSat.join(','));
  await clickSel('#lineup-filters .chip[data-value="terrace"]');
  check('换「露台舞台」（周六保留）→ 1 张（a04）', (await visCount('#lineup-grid .lineup-card')) === 1 && (await txt('lineup-count')) === '显示 1 / 8 组' && (await pressOf('#lineup-filters .chip[data-group="day"][data-value="sat"]')) === 'true', await txt('lineup-count'));
  await clickSel('#lineup-filters .chip[data-group="day"][data-value="all"]');
  check('日期回「全部日期」→ 露台 3 张', (await visCount('#lineup-grid .lineup-card')) === 3 && (await txt('lineup-count')) === '显示 3 / 8 组', await txt('lineup-count'));
  await clickSel('#lineup-reset');
  check('点「全部重置」→ 8 张、两枚「全部」chip aria-pressed=true', (await visCount('#lineup-grid .lineup-card')) === 8 && (await txt('lineup-count')) === '显示 8 / 8 组' && (await pressOf('#lineup-filters .chip[data-value="all"]')) === 'true' && (await pressOf('#lineup-filters .chip[data-group="day"][data-value="all"]')) === 'true');
  await clickSel('#lineup-filters .chip[data-group="day"][data-value="sun"]');
  check('点「周日」→ 4 张（a05–a08）', (await visCount('#lineup-grid .lineup-card')) === 4 && (await txt('lineup-count')) === '显示 4 / 8 组', await txt('lineup-count'));
  await clickSel('#lineup-reset');

  // ---------- C. 摊位筛选 ----------
  console.log('== C. 摊位筛选');
  check('默认 12 张摊位卡、计数「显示 12 / 12 个摊位」', (await visCount('#vendor-grid .vendor-card')) === 12 && (await txt('vendor-count')) === '显示 12 / 12 个摊位', await txt('vendor-count'));
  const stallsAll = await J('Array.from(document.querySelectorAll("#vendor-grid .vendor-card")).map(function(e){return e.getAttribute("data-id")})');
  check('摊位顺序 v01–v12（A01–D03）', stallsAll.join(',') === DATA.vendors.map((v) => v.id).join(','));
  for (const cat of ['黑胶', '咖啡', '印刷', '手作']) {
    await clickSel('#vendor-filters .chip[data-value="' + cat + '"]');
    const st = await J('Array.from(document.querySelectorAll("#vendor-grid .vendor-card")).filter(function(e){return !e.hidden}).map(function(e){return e.querySelector(".stall").textContent.trim()})');
    const exp = DATA.vendors.filter((v) => v.category === cat).map((v) => v.stall);
    check('点「' + cat + '」→ 3 张，摊号 ' + exp.join(' ') + '、计数 3 / 12、aria-pressed 正确', st.join(',') === exp.join(',') && (await txt('vendor-count')) === '显示 3 / 12 个摊位' && (await pressOf('#vendor-filters .chip[data-value="' + cat + '"]')) === 'true' && (await pressOf('#vendor-filters .chip[data-value="all"]')) === 'false', st.join(','));
  }
  await clickSel('#vendor-filters .chip[data-value="all"]');
  check('回「全部品类」→ 12 张', (await visCount('#vendor-grid .vendor-card')) === 12 && (await txt('vendor-count')) === '显示 12 / 12 个摊位');

  // ---------- D. 时间表 tab ----------
  console.log('== D. 时间表切换（点击 + 键盘）');
  const sched = async () => J('({rows:Array.from(document.querySelectorAll("#schedule-panel .slot")).map(function(s){return {t:s.querySelector(".slot-time").textContent.trim(),a:s.querySelector(".slot-act").textContent.trim()}}),cols:Array.from(document.querySelectorAll("#schedule-panel .schedule-col")).map(function(c){return {n:c.getAttribute("aria-label"),k:c.querySelectorAll(".slot").length}}),sel:Array.from(document.querySelectorAll("#schedule-tabs [role=tab]")).map(function(t){return t.id+":"+t.getAttribute("aria-selected")+":"+t.tabIndex}),lb:document.getElementById("schedule-panel").getAttribute("aria-labelledby"),cnt:document.getElementById("schedule-count").textContent.trim()})');
  let sc = await sched();
  const satExp = engine.buildSchedule(DATA, 'sat');
  check('默认周六：4 场（主舞台 3、露台 1），顺序 ' + satExp.rows.map((r) => r.act).join(','), sc.rows.length === 4 && sc.cols[0].k === 3 && sc.cols[1].k === 1 && sc.rows.map((r) => r.a).join(',') === satExp.rows.map((r) => r.actName).join(',') && sc.sel.join('|') === 'tab-sat:true:0|tab-sun:false:-1', JSON.stringify(sc.cols) + ' ' + sc.sel.join('|'));
  check('周六计数文案「周六共 4 场：主舞台 3 场，露台舞台 1 场」', sc.cnt === '周六共 4 场：主舞台 3 场，露台舞台 1 场', sc.cnt);
  await clickSel('#tab-sun');
  sc = await sched();
  const sunExp = engine.buildSchedule(DATA, 'sun');
  const sunMain = sunExp.rows.filter((r) => r.stage === 'main').map((r) => r.actName).join(',');
  const sunTerr = sunExp.rows.filter((r) => r.stage === 'terrace').map((r) => r.actName).join(',');
  const sunMainDom = sc.rows.slice(0, sc.cols[0].k).map((r) => r.a).join(',');
  const sunTerrDom = sc.rows.slice(sc.cols[0].k).map((r) => r.a).join(',');
  check('点「周日」→ 4 场（主舞台 2、露台 2），每列内按时间与引擎一致，aria-selected / tabindex / aria-labelledby 同步', sc.rows.length === 4 && sc.cols[0].k === 2 && sc.cols[1].k === 2 && sunMainDom === sunMain && sunTerrDom === sunTerr && sc.sel.join('|') === 'tab-sat:false:-1|tab-sun:true:0' && sc.lb === 'tab-sun', 'main=' + sunMainDom + ' terrace=' + sunTerrDom + ' ' + sc.cnt + ' lb=' + sc.lb);
  await ev('document.getElementById("tab-sun").focus()');
  await key('ArrowLeft', 'ArrowLeft', 37);
  sc = await sched();
  const focus1 = await ev('document.activeElement && document.activeElement.id');
  check('周日 tab 聚焦按 ← → 回周六、焦点落在 tab-sat', sc.rows.length === 4 && sc.cols[0].k === 3 && sc.sel[0] === 'tab-sat:true:0' && focus1 === 'tab-sat', focus1 + ' ' + sc.cnt);
  await key('ArrowRight', 'ArrowRight', 39);
  sc = await sched();
  const focus2 = await ev('document.activeElement && document.activeElement.id');
  check('再按 → 回周日、焦点落在 tab-sun', sc.cols[0].k === 2 && sc.cols[1].k === 2 && sc.sel[1] === 'tab-sun:true:0' && focus2 === 'tab-sun', focus2);
  await clickSel('#tab-sat');

  // ---------- E. 票务步进与合计 ----------
  console.log('== E. 票务步进 / 满减 / 清空');
  let o = await order();
  check('初始 0 张、小计 ¥0、满减 −¥0、合计 ¥0', o.count === '票数 0 张' && o.sub === '¥0' && o.disc === '−¥0' && o.total === '¥0', JSON.stringify(o));
  check('3 张票档卡（¥128 / ¥228 / ¥388，限购 4 张）', (await ev('document.querySelectorAll("#ticket-grid .ticket-card").length')) === 3 && (await J('Array.from(document.querySelectorAll("#ticket-grid .price-num")).map(function(e){return e.textContent.trim()})')).join(',') === '¥128,¥228,¥388');
  const t1 = '#ticket-grid .ticket-card[data-id="t1"]', t2 = '#ticket-grid .ticket-card[data-id="t2"]', t3 = '#ticket-grid .ticket-card[data-id="t3"]';
  check('初始三档「−」均 disabled、「＋」均可用', (await ev('Array.from(document.querySelectorAll("#ticket-grid .step-btn[data-act=dec]")).every(function(b){return b.disabled})')) && (await ev('Array.from(document.querySelectorAll("#ticket-grid .step-btn[data-act=inc]")).every(function(b){return !b.disabled})')));
  await clickSel(t1 + ' .step-btn[data-act="inc"]');
  o = await order();
  check('早鸟 +1 → 票数 1、小计 ¥128、无满减、合计 ¥128、− 可用', o.count === '票数 1 张' && o.sub === '¥128' && o.disc === '−¥0' && o.total === '¥128' && !(await ev('document.querySelector(' + JSON.stringify(t1 + ' .step-btn[data-act="dec"]') + ').disabled')), JSON.stringify(o));
  await clickSel(t2 + ' .step-btn[data-act="inc"]'); await clickSel(t2 + ' .step-btn[data-act="inc"]');
  o = await order();
  check('双日 +2 → 票数 3、小计 ¥584、满减 −¥40、合计 ¥544；各档小计 ¥128 / ¥456', o.count === '票数 3 张' && o.sub === '¥584' && o.disc === '−¥40' && o.total === '¥544' && (await J('Array.from(document.querySelectorAll("#ticket-grid .line-sub")).map(function(e){return e.textContent.trim()})')).join('|') === '小计 ¥128|小计 ¥456|小计 ¥0', JSON.stringify(o));
  await scrollTo('#tickets');
  await snap(path.join(SHOTS, 'shot-05-tickets-584.png'));
  await clickSel(t1 + ' .step-btn[data-act="inc"]'); await clickSel(t1 + ' .step-btn[data-act="inc"]'); await clickSel(t1 + ' .step-btn[data-act="inc"]');
  o = await order();
  check('早鸟加到 4 张（上限）→ 票数 6、小计 ¥968、满减 −¥40、合计 ¥928；早鸟「＋」disabled', o.count === '票数 6 张' && o.sub === '¥968' && o.disc === '−¥40' && o.total === '¥928' && (await ev('document.querySelector(' + JSON.stringify(t1 + ' .step-btn[data-act="inc"]') + ').disabled')) && !(await ev('document.querySelector(' + JSON.stringify(t1 + ' .step-btn[data-act="dec"]') + ').disabled')), JSON.stringify(o));
  await clickSel(t1 + ' .step-btn[data-act="dec"]'); await clickSel(t1 + ' .step-btn[data-act="dec"]'); await clickSel(t1 + ' .step-btn[data-act="dec"]'); await clickSel(t2 + ' .step-btn[data-act="dec"]');
  o = await order();
  check('递减 4 步（早鸟 4→1、双日 2→1）→ 票数 2、小计 ¥356、满减 −¥0、合计 ¥356（低于 500 恢复无满减）', o.count === '票数 2 张' && o.sub === '¥356' && o.disc === '−¥0' && o.total === '¥356' && (await J('Array.from(document.querySelectorAll("#ticket-grid .step-val")).map(function(e){return e.textContent.trim()})')).join(',') === '1,1,0', JSON.stringify(o) + ' vals=' + (await J('Array.from(document.querySelectorAll("#ticket-grid .step-val")).map(function(e){return e.textContent.trim()})')).join(','));
  await clickSel(t3 + ' .step-btn[data-act="inc"]'); await clickSel(t3 + ' .step-btn[data-act="inc"]'); await clickSel(t2 + ' .step-btn[data-act="inc"]');
  o = await order();
  check('再加 2 张黑胶套票 + 1 张双日（早鸟 1 / 双日 2 / 套票 2）→ 票数 5、小计 ¥1360（千分位）、满减 −¥40、合计 ¥1320', o.count === '票数 5 张' && o.sub === '¥1,360' && o.disc === '−¥40' && o.total === '¥1,320', JSON.stringify(o));
  await clickSel('#btn-clear');
  o = await order();
  check('点「清空」→ 全部归零，三档「−」disabled、「＋」可用', o.count === '票数 0 张' && o.sub === '¥0' && o.disc === '−¥0' && o.total === '¥0' && (await ev('Array.from(document.querySelectorAll("#ticket-grid .step-btn[data-act=dec]")).every(function(b){return b.disabled})')) && (await ev('Array.from(document.querySelectorAll("#ticket-grid .step-val")).every(function(e){return e.textContent.trim()==="0"})')), JSON.stringify(o));

  // ---------- F. FAQ 手风琴 ----------
  console.log('== F. FAQ 手风琴');
  const faqBtns = '#faq-list .faq-btn';
  const faqState = () => J('Array.from(document.querySelectorAll(' + JSON.stringify(faqBtns) + ')).map(function(b){return {e:b.getAttribute("aria-expanded"),h:document.getElementById(b.getAttribute("aria-controls")).hidden,t:document.getElementById(b.getAttribute("aria-controls")).textContent.trim().length}})');
  const ctrlOk = await ev('document.querySelectorAll(' + JSON.stringify(faqBtns) + ').length === 6 && Array.from(document.querySelectorAll(' + JSON.stringify(faqBtns) + ')).every(function(b){return b.tagName === "BUTTON" && !!document.getElementById(b.getAttribute("aria-controls"))})');
  let fq = await faqState();
  check('6 条 FAQ 为 button + aria-controls；默认只展开第 1 条（与 brief R10 / rubric F5 一致）', ctrlOk && fq[0].e === 'true' && fq[0].h === false && fq[0].t > 10 && fq.slice(1).every((x) => x.e === 'false' && x.h === true), JSON.stringify(fq.map((x) => x.e)));
  await ev('document.querySelectorAll(' + JSON.stringify(faqBtns) + ')[2].click()'); await sleep(170);
  fq = await faqState();
  check('点第 3 条 → 第 1 条自动收起，仅第 3 条展开（一次只开一条）', fq[0].e === 'false' && fq[0].h === true && fq[2].e === 'true' && fq[2].h === false && fq.filter((x) => x.e === 'true').length === 1, JSON.stringify(fq.map((x) => x.e)));
  await scrollTo('#faq');
  await snap(path.join(SHOTS, 'shot-06-faq-open.png'));
  await ev('document.querySelectorAll(' + JSON.stringify(faqBtns) + ')[2].click()'); await sleep(170);
  fq = await faqState();
  check('再点第 3 条 → 收起，全部 aria-expanded=false 且面板 hidden', fq.every((x) => x.e === 'false' && x.h === true), JSON.stringify(fq.map((x) => x.e)));
  await ev('document.querySelectorAll(' + JSON.stringify(faqBtns) + ')[0].click()'); await sleep(170);
  fq = await faqState();
  check('全部收起后再点第 1 条 → 重新展开第 1 条', fq[0].e === 'true' && fq[0].h === false && fq.filter((x) => x.e === 'true').length === 1, JSON.stringify(fq.map((x) => x.e)));
  await ev('document.querySelectorAll(' + JSON.stringify(faqBtns) + ')[1].focus()');
  await key('Enter', 'Enter', 13, '\r');
  fq = await faqState();
  check('键盘 Enter 展开第 2 条（第 1 条收起）', fq[1].e === 'true' && fq[1].h === false && fq[0].e === 'false' && fq.filter((x) => x.e === 'true').length === 1, JSON.stringify(fq.map((x) => x.e)));
  await key(' ', 'Space', 32, ' ');
  fq = await faqState();
  check('键盘空格再按 → 第 2 条收起（全部收起）', fq.every((x) => x.e === 'false' && x.h === true), JSON.stringify(fq.map((x) => x.e)));

  // ---------- G. 1440 桌面布局与锚点 ----------
  console.log('== G. 1440 桌面布局 / 锚点');
  await ev('window.scrollTo(0,0)'); await sleep(250);
  const lay = await J('({sw:document.documentElement.scrollWidth,iw:window.innerWidth,wrap:(function(){var r=document.querySelector(".hero .wrap").getBoundingClientRect();return {l:Math.round(r.left),w:Math.round(r.width)}})(),hdr:Math.round(document.querySelector(".site-header").getBoundingClientRect().height),heroH:Math.round(document.querySelector(".hero").getBoundingClientRect().height),tick:Math.round(document.querySelector(".ticker").getBoundingClientRect().height)})');
  check('1440 宽：无横向滚动（scrollWidth=' + lay.sw + '）、内容宽 1248、左边距 96', lay.sw === 1440 && lay.wrap.l === 96 && lay.wrap.w === 1248, JSON.stringify(lay));
  const cardsRow = await J('Array.from(document.querySelectorAll("#lineup-grid .lineup-card")).slice(0,8).map(function(e){var r=e.getBoundingClientRect();return {t:Math.round(r.top),l:Math.round(r.left),w:Math.round(r.width),h:Math.round(r.height)}})');
  check('阵容 4×2：前 4 张同一行（top 相同、left 96 起、宽 294），后 4 张下一行', cardsRow[0].l === 96 && cardsRow.every((c, i) => c.t === cardsRow[i < 4 ? 0 : 4].t && c.w === 294) && cardsRow[3].l > cardsRow[0].l && cardsRow[4].t > cardsRow[0].t, JSON.stringify(cardsRow.map((c) => c.l + '@' + c.t + ' w' + c.w)));
  const vRow = await J('Array.from(document.querySelectorAll("#vendor-grid .vendor-card")).map(function(e){var r=e.getBoundingClientRect();return {t:Math.round(r.top),l:Math.round(r.left),w:Math.round(r.width)}})');
  check('摊位 4×3：12 张分 3 行、宽 294、首张 left 96', vRow.length === 12 && new Set(vRow.map((c) => c.t)).size === 3 && vRow.every((c) => c.w === 294) && vRow[0].l === 96, JSON.stringify([...new Set(vRow.map((c) => c.t))]));
  const tkRow = await J('Array.from(document.querySelectorAll("#ticket-grid .ticket-card")).map(function(e){var r=e.getBoundingClientRect();return {t:Math.round(r.top),l:Math.round(r.left),w:Math.round(r.width)}})');
  check('票务 3 张同排：宽 400（跨 4 列）、left 96 / 520 / 944（colX 0 / 4 / 8）', tkRow.length === 3 && tkRow.every((c) => c.w === 400 && c.t === tkRow[0].t) && tkRow.map((c) => c.l).join(',') === '96,520,944', JSON.stringify(tkRow));
  await ev('location.hash = "#tickets"'); await sleep(700);
  const anch = await J('({ht:Math.round(document.querySelector("#tickets-title").getBoundingClientRect().top),hb:Math.round(document.querySelector(".site-header").getBoundingClientRect().bottom)})');
  check('锚点 #tickets：标题顶部不被固定页头遮住（标题 top ' + anch.ht + ' ≥ 页头底 ' + anch.hb + '）', anch.ht >= anch.hb - 1, JSON.stringify(anch));
  await ev('location.hash = ""; window.scrollTo(0,0)'); await sleep(300);
  await snap(path.join(SHOTS, 'shot-01-desktop-hero.png'));
  await snap(path.join(SHOTS, 'shot-02-desktop-full.png'), true);
  await scrollTo('#lineup'); await sleep(200);
  await snap(path.join(SHOTS, 'shot-03-lineup.png'));
  await clickSel('#lineup-filters .chip[data-value="main"]'); await clickSel('#lineup-filters .chip[data-group="day"][data-value="sat"]');
  await sleep(200);
  await snap(path.join(SHOTS, 'e2e-01-lineup-filter-3.png'));
  await scrollTo('#vendors'); await sleep(200);
  await snap(path.join(SHOTS, 'shot-04-vendors.png'));
  await scrollTo('#schedule'); await sleep(200);
  await snap(path.join(SHOTS, 'shot-07-schedule-sat.png'));
  await clickSel('#tab-sun'); await sleep(200);
  await snap(path.join(SHOTS, 'e2e-02-schedule-sun.png'));

  // ---------- H. 390 移动端 ----------
  console.log('== H. 390 移动端布局 / 可点目标');
  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  await ev('window.scrollTo(0,0)'); await sleep(500);
  const mob = await J('({sw:document.documentElement.scrollWidth,iw:window.innerWidth,bodyW:document.body.scrollWidth,wide:Array.from(document.querySelectorAll("body *")).filter(function(e){var r=e.getBoundingClientRect();return r.width>0 && (r.right>window.innerWidth+1||r.left<-1) && !e.closest(".ticker") && !e.closest("svg")}).slice(0,5).map(function(e){return e.tagName+"."+(e.className.baseVal!==undefined?"svg":String(e.className).split(" ")[0])+"@"+Math.round(e.getBoundingClientRect().left)+"-"+Math.round(e.getBoundingClientRect().right)})})');
  check('390 宽：页面无横向滚动（scrollWidth=' + mob.sw + '）、无元素越界（ticker 滚动带除外）', mob.sw <= 390 && mob.iw === 390 && mob.bodyW <= 390 && mob.wide.length === 0, JSON.stringify(mob.wide));
  await ev('window.scrollTo(0,0)'); await sleep(250);
  await snap(path.join(SHOTS, 'shot-08-mobile-hero.png'));
  await clickSel('#lineup-reset');
  const mL = await J('Array.from(document.querySelectorAll("#lineup-grid .lineup-card")).filter(function(e){return !e.hidden}).map(function(e){var r=e.getBoundingClientRect();return {l:Math.round(r.left),w:Math.round(r.width),t:Math.round(r.top)}})');
  const mRows = new Set(mL.map((c) => c.t)).size;
  check('390 阵容卡单列（8 行、宽 ' + mL[0].w + '、left ' + mL[0].l + '）', mRows === 8 && mL.every((c) => c.w === mL[0].w && c.l === mL[0].l) && mL[0].w >= 300, 'rows=' + mRows + ' w=' + mL[0].w);
  const mTK = await J('Array.from(document.querySelectorAll("#ticket-grid .ticket-card")).map(function(e){var r=e.getBoundingClientRect();return {l:Math.round(r.left),w:Math.round(r.width),t:Math.round(r.top)}})');
  check('390 票档卡纵向堆叠（3 行、同一 left/宽）', new Set(mTK.map((c) => c.t)).size === 3 && new Set(mTK.map((c) => c.l)).size === 1 && new Set(mTK.map((c) => c.w)).size === 1, JSON.stringify(mTK));
  const mSched = await J('({cols:Array.from(document.querySelectorAll("#schedule-panel .schedule-col")).map(function(c){var r=c.getBoundingClientRect();return {l:Math.round(r.left),w:Math.round(r.width),t:Math.round(r.top)}}),rows:document.querySelectorAll("#schedule-panel .slot").length})');
  check('390 时间表两舞台上下排列（同 left、不同 top）', mSched.rows === 4 && mSched.cols.length === 2 && mSched.cols[0].l === mSched.cols[1].l && mSched.cols[1].t > mSched.cols[0].t && mSched.cols[0].w === mSched.cols[1].w, JSON.stringify(mSched.cols));
  const small = await J('(function(){var sel=".chip,.btn,.step-btn,.faq-btn,.tab";var out=[];Array.from(document.querySelectorAll(sel)).forEach(function(e){var r=e.getBoundingClientRect();if(r.width>0&&r.height>0&&(r.height<44-0.5||r.width<44-0.5))out.push((e.textContent||"").trim().slice(0,10)+":"+Math.round(r.width)+"x"+Math.round(r.height))});return out})()');
  check('390 可见的 chip / 按钮 / 步进器 / FAQ / tab 全部可点尺寸 ≥ 44px（越界 ' + small.length + ' 个）', small.length === 0, small.join(' | '));
  await scrollTo('#tickets'); await sleep(350);
  await ev('document.querySelectorAll("#ticket-grid .step-btn[data-act=inc]")[0].click(); document.querySelectorAll("#ticket-grid .step-btn[data-act=inc]")[1].click(); document.querySelectorAll("#ticket-grid .step-btn[data-act=inc]")[1].click();'); await sleep(250);
  const mOrder = await order();
  check('390 票务：点早鸟 +1、双日 +2 → 票数 3 张、¥584 − ¥40 = ¥544', mOrder.count === '票数 3 张' && mOrder.sub === '¥584' && mOrder.disc === '−¥40' && mOrder.total === '¥544', JSON.stringify(mOrder));
  await snap(path.join(SHOTS, 'shot-09-mobile-tickets.png'));
  await clickSel('#btn-clear');
  await ev('window.scrollTo(0,0)'); await sleep(250);
  await snap(path.join(SHOTS, 'shot-10-mobile-full.png'), true);

  // ---------- I. 减少动态效果 ----------
  console.log('== I. prefers-reduced-motion');
  await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 1000, deviceScaleFactor: 1, mobile: false });
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'no-preference' }] });
  await sleep(250);
  const animA = await J('(function(){var s=getComputedStyle(document.querySelector(".ticker-track"));var b=getComputedStyle(document.querySelector(".btn"));return {tick:s.animationName,dur:s.animationDuration,trans:b.transitionDuration,scroll:getComputedStyle(document.documentElement).scrollBehavior}})()');
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  await sleep(350);
  const animB = await J('(function(){var s=getComputedStyle(document.querySelector(".ticker-track"));var b=getComputedStyle(document.querySelector(".btn"));return {tick:s.animationName,dur:s.animationDuration,trans:b.transitionDuration,scroll:getComputedStyle(document.documentElement).scrollBehavior}})()');
  check('默认模式 ticker 有滚动动画（' + animA.tick + ' ' + animA.dur + '）', animA.tick !== 'none' && animA.tick.length > 0 && parseFloat(animA.dur) > 0, JSON.stringify(animA));
  check('reduce 模式 ticker 动画关闭、按钮过渡关闭、scroll-behavior auto', animB.tick === 'none' && parseFloat(animB.trans) <= 0.001 && animB.scroll === 'auto', JSON.stringify(animB));
  await clickSel('#lineup-filters .chip[data-value="main"]');
  await clickSel('#lineup-reset');
  await clickSel('#lineup-filters .chip[data-value="main"]');
  check('reduce 模式下交互照常（主舞台筛选 → 5 张）', (await visCount('#lineup-grid .lineup-card')) === 5 && (await txt('lineup-count')) === '显示 5 / 8 组');
  await clickSel('#lineup-reset');
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'no-preference' }] });

  // ---------- J. 控制台 / 网络 / 重载 ----------
  console.log('== J. 控制台错误 / 网络请求');
  await load();
  check('交互后重新加载页面仍正常（8 张阵容卡、无异常）', (await visCount('#lineup-grid .lineup-card')) === 8 && errors.length === 0, errors.join(' ; ').slice(0, 200));
  const ext = netUrls.filter((u) => !u.startsWith('file:') && !u.startsWith('data:'));
  check('全部网络请求为本地 file://（' + [...new Set(netUrls.map((u) => u.split('/').pop()))].join(', ') + '），无外部请求', ext.length === 0 && netUrls.some((u) => u.endsWith('styles.css')) && netUrls.some((u) => u.endsWith('app.js')), ext.join(','));
  check('consoleErrors = 0', errors.length === 0, errors.join(' ; ').slice(0, 200));

  const pass = results.filter((r) => r.ok).length; const fail = results.length - pass;
  console.log('E2E ' + pass + '/' + results.length + ' PASS' + (fail ? ' — ' + fail + ' FAIL' : ''));
  return fail === 0 ? 0 : 1;
}
main().then((code) => { setTimeout(() => process.exit(code), 300); }).catch((e) => { console.log('E2E ERROR ' + (e && e.stack || e)); setTimeout(() => process.exit(2), 300); });
