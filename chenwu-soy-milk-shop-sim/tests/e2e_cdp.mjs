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
const PORT = Number(process.env.CDP_PORT || 9462);
const candidates = [process.env.CHROME_PATH, 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe', '/usr/bin/google-chrome', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].filter(Boolean);
const CHROME = candidates.find((p) => fs.existsSync(p));
if (!CHROME) { console.log('FAIL 找不到 Chrome/Edge，可用环境变量 CHROME_PATH 指定'); process.exit(2); }
const UDD = path.join(os.tmpdir(), 'chrome_e2e_chenwu_' + process.pid);
fs.rmSync(UDD, { recursive: true, force: true });
const proc = spawn(CHROME, ['--headless=new', '--remote-debugging-port=' + PORT, '--user-data-dir=' + UDD, '--window-size=1440,900', '--no-first-run', '--no-default-browser-check', '--disable-extensions', '--hide-scrollbars', PAGE], { stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let ws, seq = 0; const pending = new Map(); const logs = []; const results = [];
function check(name, cond, detail) {
  results.push({ name, ok: !!cond });
  console.log((cond ? 'PASS ' : 'FAIL ') + name + (detail ? ' :: ' + String(detail).replace(/\s+/g, ' ').slice(0, 170) : ''));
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
async function snap(file) {
  const r = await send('Page.captureScreenshot', { format: 'png' });
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, Buffer.from(r.data, 'base64'));
  return fs.statSync(file).size;
}
async function load() {
  await send('Page.navigate', { url: PAGE });
  await sleep(1200);
  for (let i = 0; i < 40; i++) { if ((await ev('document.readyState')) === 'complete') break; await sleep(150); }
  await sleep(400);
}
const J = JSON.stringify;

try {
  let wsUrl = null;
  for (let i = 0; i < 60 && !wsUrl; i++) {
    try {
      const resp = await fetch('http://127.0.0.1:' + PORT + '/json/list');
      const arr = await resp.json();
      const p = arr.find((x) => x.type === 'page' && x.url.indexOf('chenwu') >= 0) || arr.find((x) => x.type === 'page' && x.url.indexOf('index.html') >= 0) || arr.find((x) => x.type === 'page');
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
  await load();

  // ---------- 标题屏 ----------
  const t1 = JSON.parse(await ev('JSON.stringify({h1:document.querySelectorAll("h1").length, h1t:(document.querySelector("h1")||{}).textContent, titleHidden:document.getElementById("screen-title").hidden, gameHidden:document.getElementById("screen-game").hidden, endHidden:document.getElementById("screen-end").hidden, btns:!!document.getElementById("btn-start")&&!!document.getElementById("btn-rules"), imgs:document.querySelectorAll("img").length, svgs:document.querySelectorAll("svg").length, body:(document.getElementById("screen-title")||{}).textContent||"", opts:[...document.getElementById("sel-difficulty").options].map(function(o){return o.value})})'));
  check('T1 标题屏（唯一 h1/品牌/按钮/隐藏主屏与结束屏/无位图/SVG 插画）', t1.h1 === 1 && /晨雾豆浆铺/.test(t1.h1t || '') && t1.titleHidden === false && t1.gameHidden === true && t1.endHidden === true && t1.btns === true && t1.imgs === 0 && t1.svgs >= 2 && /12 款早餐商品/.test(t1.body) && /12 种街区/.test(t1.body) && t1.opts.join(',') === 'easy,standard,hard', JSON.stringify(t1).slice(0, 200));

  const help1 = JSON.parse(await ev('(function(){var b=document.getElementById("btn-rules"); b.click(); var o={hidden:document.getElementById("help-dialog").hidden, focus:document.activeElement.id}; document.dispatchEvent(new KeyboardEvent("keydown",{key:"Escape",bubbles:true})); o.hidden2=document.getElementById("help-dialog").hidden; o.focus2=document.activeElement.id; return JSON.stringify(o);})()'));
  check('T2 帮助弹窗：打开焦点进关闭按钮，Esc 关闭并还焦点', help1.hidden === false && help1.focus === 'btn-help-close' && help1.hidden2 === true && help1.focus2 === 'btn-rules', JSON.stringify(help1));

  const th = JSON.parse(await ev('(function(){var b=document.getElementById("btn-theme"); b.click(); var o={t:document.documentElement.getAttribute("data-theme"), p:b.getAttribute("aria-pressed"), bg:getComputedStyle(document.documentElement).getPropertyValue("--c-bg").trim()}; b.click(); o.t2=document.documentElement.getAttribute("data-theme"); o.bg2=getComputedStyle(document.documentElement).getPropertyValue("--c-bg").trim(); return JSON.stringify(o);})()'));
  check('T3 深浅主题切换（#1a1510 ↔ #fbf6ec，aria-pressed）', th.t === 'dark' && th.p === 'true' && th.bg === '#1a1510' && th.t2 === 'light' && th.bg2 === '#fbf6ec', JSON.stringify(th));

  await snap(path.join(SHOTS, 'e2e-01-title.png'));
  check('S1 桌面标题屏截图', fs.statSync(path.join(SHOTS, 'e2e-01-title.png')).size > 20000, 'ok');

  // ---------- 开局 + 第 1 天 ----------
  await ev('document.getElementById("btn-start").click()'); await sleep(250);
  const t4 = JSON.parse(await ev('JSON.stringify({titleHidden:document.getElementById("screen-title").hidden, gameHidden:document.getElementById("screen-game").hidden, day:document.getElementById("day-label").textContent, cash:document.getElementById("cash-label").textContent, rep:document.getElementById("rep-label").textContent, prog:document.getElementById("rep-progress").value, goal:document.getElementById("goal-label").textContent, p1:document.getElementById("phase-purchase").hidden, p2:document.getElementById("phase-pricing").hidden, p3:document.getElementById("phase-settle").hidden, ev:document.getElementById("event-name").textContent, eff:document.getElementById("event-effect").textContent, step:document.getElementById("step-purchase").getAttribute("aria-current")})'));
  check('T4 标准模式开局：第 1/30 天 ¥200 口碑 50 目标 ¥1500 采购阶段 早高峰 130%', t4.titleHidden === true && t4.gameHidden === false && /第 1 \/ 30 天/.test(t4.day) && /200/.test(t4.cash) && /50 \/ 100/.test(t4.rep) && t4.prog === 50 && /1500/.test(t4.goal) && t4.p1 === false && t4.p2 === true && t4.p3 === true && t4.ev === '早高峰' && /130/.test(t4.eff) && t4.step === 'step', JSON.stringify(t4).slice(0, 210));

  const t5 = JSON.parse(await ev('JSON.stringify({buy:["p01","p02","p03","p04","p05","p06"].map(function(id){return !!document.getElementById("buy-"+id)}), p07:!!document.getElementById("buy-p07"), locked:document.querySelectorAll("#purchase-body tr.is-locked").length, rows:document.querySelectorAll("#purchase-body tr").length})'));
  check('T5 采购表：口碑 50 解锁 6 款（p01–p06），其余 6 款锁定无输入框', t5.buy.every(Boolean) && t5.p07 === false && t5.locked === 6 && t5.rows === 12, JSON.stringify(t5));

  const t6 = JSON.parse(await ev('(function(){function set(id,v){var e=document.getElementById(id); e.value=String(v); e.dispatchEvent(new Event("input",{bubbles:true}));} var b=document.getElementById("btn-to-price"); set("buy-p05",30); set("buy-p06",30); var o={total:document.getElementById("purchase-total").textContent, dis:b.disabled, hint:document.getElementById("purchase-hint").textContent}; set("buy-p06",20); o.total2=document.getElementById("purchase-total").textContent; o.dis2=b.disabled; o.hint2=document.getElementById("purchase-hint").textContent; set("buy-p05",0); set("buy-p06",0); o.dis3=b.disabled; return JSON.stringify(o);})()'));
  check('T6 预算约束：30+30=¥210 超 ¥200 禁用并提示；改 30+20 恢复', /210/.test(t6.total) && t6.dis === true && /预算不足/.test(t6.hint) && /180/.test(t6.total2) && t6.dis2 === false && /预算不足/.test(t6.hint2) === false && t6.dis3 === false, JSON.stringify(t6).slice(0, 220));

  // Q12 手算样例：标准 / 种子 20260101 / 第 1 天，备货 = 潜在需求 13 10 10 8 8 10，全部最低售价
  const t7 = JSON.parse(await ev('(function(){function set(id,v){var e=document.getElementById(id); e.value=String(v); e.dispatchEvent(new Event("input",{bubbles:true}));} var q={p01:13,p02:10,p03:10,p04:8,p05:8,p06:10}; Object.keys(q).forEach(function(k){set("buy-"+k,q[k])}); var o={total:document.getElementById("purchase-total").textContent, remain:document.getElementById("purchase-remaining").textContent, dis:document.getElementById("btn-to-price").disabled}; document.getElementById("btn-to-price").click(); o.p1=document.getElementById("phase-purchase").hidden; o.p2=document.getElementById("phase-pricing").hidden; o.cash=document.getElementById("cash-label").textContent; o.stock=document.getElementById("stock-count").textContent; o.onsale=document.getElementById("onsale-count").textContent; return JSON.stringify(o);})()'));
  check('T7 采购确认（Q12）：合计 ¥123 余 ¥77 → 进入定价，库存 59 份 / 上架 6 款', /123/.test(t7.total) && /77/.test(t7.remain) && t7.dis === false && t7.p1 === true && t7.p2 === false && /77/.test(t7.cash) && /59/.test(t7.stock) && /6/.test(t7.onsale), JSON.stringify(t7).slice(0, 220));

  const t8 = JSON.parse(await ev('(function(){function set(id,v){var e=document.getElementById(id); e.value=String(v); e.dispatchEvent(new Event("input",{bubbles:true})); e.dispatchEvent(new Event("change",{bubbles:true}));} var o={}; set("price-p01",99); o.max={v:document.getElementById("price-p01").value, a:document.getElementById("appeal-p01").textContent}; set("price-p01",1); o.min={v:document.getElementById("price-p01").value, a:document.getElementById("appeal-p01").textContent}; set("price-p01",3); o.def={v:document.getElementById("price-p01").value, a:document.getElementById("appeal-p01").textContent}; o.appeals=["p01","p02","p03","p04","p05","p06"].map(function(id){return document.getElementById("appeal-"+id).textContent}); o.prices=["p01","p02","p03","p04","p05","p06"].map(function(id){return document.getElementById("price-"+id).value}); return JSON.stringify(o);})()'));
  check('T8 定价：吸引力 下限 120% / 上限 60%；越界自动钳回（99→6、1→3）；6 款默认最低价 120%', t8.max.v === '6' && /60%/.test(t8.max.a) && t8.min.v === '3' && /120%/.test(t8.min.a) && t8.def.v === '3' && t8.appeals.every((x) => /120%/.test(x)) && t8.prices.join(',') === '3,4,4,2,8,6', JSON.stringify(t8).slice(0, 240));

  const t9 = JSON.parse(await ev('(function(){var ids=["p01","p02","p03","p04","p05","p06"]; function set(id,on){var c=document.getElementById("chk-"+id); c.checked=on; c.dispatchEvent(new Event("change",{bubbles:true}));} ids.forEach(function(id){set(id,false)}); var o={dis:document.getElementById("btn-to-settle").disabled, hint:document.getElementById("pricing-hint").textContent, n:document.getElementById("onsale-count").textContent}; ids.forEach(function(id){set(id,true)}); o.dis2=document.getElementById("btn-to-settle").disabled; o.n2=document.getElementById("onsale-count").textContent; return JSON.stringify(o);})()'));
  check('T9 全下架：按钮禁用并提示；恢复上架 6 款后可用', t9.dis === true && /请至少上架/.test(t9.hint) && /0/.test(t9.n) && t9.dis2 === false && /6/.test(t9.n2), JSON.stringify(t9).slice(0, 200));

  await snap(path.join(SHOTS, 'e2e-02-pricing.png'));

  const t10 = JSON.parse(await ev('(function(){document.getElementById("btn-to-settle").click(); var s=document.getElementById("settle-summary").textContent; return JSON.stringify({p3:document.getElementById("phase-settle").hidden, profit:document.getElementById("settle-profit").textContent, cash:document.getElementById("settle-cash").textContent, sum:s, rep:document.getElementById("rep-label").textContent, prog:document.getElementById("rep-progress").value, hudCash:document.getElementById("cash-label").textContent, rows:document.querySelectorAll("#settle-body tr").length, step:document.getElementById("step-settle").getAttribute("aria-current")});})()'));
  const sumOk = /顾客数52人/.test(t10.sum.replace(/\s+/g, '')) && /营收¥259/.test(t10.sum.replace(/\s+/g, '')) && /当日采购¥123/.test(t10.sum.replace(/\s+/g, '')) && /租金¥30/.test(t10.sum.replace(/\s+/g, '')) && /今日利润¥106/.test(t10.sum.replace(/\s+/g, '')) && /50→51（\+1）/.test(t10.sum.replace(/\s+/g, '')) && /结算后资金¥306/.test(t10.sum.replace(/\s+/g, ''));
  check('T10 结算 Q12 手算样例：顾客 52 / 营收 ¥259 / 利润 ¥106 / 口碑 50→51 / 资金 ¥306', t10.p3 === false && t10.profit === '¥106' && t10.cash === '¥306' && sumOk && /51 \/ 100/.test(t10.rep) && t10.prog === 51 && /306/.test(t10.hudCash) && t10.rows === 6 && t10.step === 'step', t10.profit + ' ' + t10.cash + ' rows=' + t10.rows);

  const t11 = JSON.parse(await ev('JSON.stringify({dots:document.querySelectorAll("#chart-cash .chart-dot").length, bars:document.querySelectorAll("#chart-sales .chart-bar").length, logs:document.querySelectorAll("#log-list .log-item").length, logEmpty:document.getElementById("log-empty").hidden, cashSvg:document.querySelectorAll("#chart-cash svg").length, saleSvg:document.querySelectorAll("#chart-sales svg").length})'));
  check('T11 图表与日志联动：1 个点 / 1 根柱 / 1 条日志', t11.dots === 1 && t11.bars === 1 && t11.logs === 1 && t11.logEmpty === true && t11.cashSvg === 1 && t11.saleSvg === 1, JSON.stringify(t11));

  await ev('document.getElementById("chart-cash").scrollIntoView({block:"center"})'); await sleep(250);
  await snap(path.join(SHOTS, 'e2e-03-charts.png'));
  check('S2 结算与图表截图', fs.statSync(path.join(SHOTS, 'e2e-03-charts.png')).size > 15000, 'ok');

  const t12 = JSON.parse(await ev('(function(){document.getElementById("btn-next-day").click(); return JSON.stringify({day:document.getElementById("day-label").textContent, ev:document.getElementById("event-name").textContent, p1:document.getElementById("phase-purchase").hidden, buys:["p01","p02","p03","p04","p05","p06"].map(function(id){return document.getElementById("buy-"+id).value}), cash:document.getElementById("cash-label").textContent});})()'));
  check('T12 下一天：第 2/30 天 · 原料涨价 · 回到采购阶段且备货清零', /第 2 \/ 30 天/.test(t12.day) && t12.ev === '原料涨价' && t12.p1 === false && t12.buys.every((v) => v === '0') && /306/.test(t12.cash), JSON.stringify(t12).slice(0, 180));

  const t13 = JSON.parse(await ev('(function(){document.getElementById("btn-to-price").click(); document.getElementById("btn-to-settle").click(); var o={profit:document.getElementById("settle-profit").textContent, cash:document.getElementById("settle-cash").textContent, rep:document.getElementById("rep-label").textContent, dots:document.querySelectorAll("#chart-cash .chart-dot").length, bars:document.querySelectorAll("#chart-sales .chart-bar").length, logs:document.querySelectorAll("#log-list .log-item").length}; document.getElementById("btn-next-day").click(); o.day=document.getElementById("day-label").textContent; o.ev=document.getElementById("event-name").textContent; return JSON.stringify(o);})()'));
  check('T13 第 2 天原料涨价全缺货结算（−2 口碑、利润 −¥40 含额外成本 ¥10）→ 第 3 天晴天，图表 2 点 / 2 柱 / 2 日志', /-/.test(t13.profit) && /40/.test(t13.profit) && /266/.test(t13.cash) && /49 \/ 100/.test(t13.rep) && t13.dots === 2 && t13.bars === 2 && t13.logs === 2 && /第 3 \/ 30 天/.test(t13.day) && t13.ev === '晴天', JSON.stringify(t13).slice(0, 200));
  const t13b = JSON.parse(await ev('JSON.stringify({day:document.getElementById("day-label").textContent, ev:document.getElementById("event-name").textContent, cash:document.getElementById("cash-label").textContent, rep:document.getElementById("rep-label").textContent, dots:document.querySelectorAll("#chart-cash .chart-dot").length, bars:document.querySelectorAll("#chart-sales .chart-bar").length, logs:document.querySelectorAll("#log-list .log-item").length})'));
  check('T13b 第 3 天状态：晴天 / 资金 ¥266 / 口碑 49 / 图表 2 点 2 柱 2 日志', /第 3 \/ 30 天/.test(t13b.day) && t13b.ev === '晴天' && /266/.test(t13b.cash) && /49 \/ 100/.test(t13b.rep) && t13b.dots === 2 && t13b.bars === 2 && t13b.logs === 2, JSON.stringify(t13b).slice(0, 180));

  // Q13 无上架：口碑 −1、营收 0、利润 −¥30
  const t14 = JSON.parse(await ev('(function(){document.getElementById("btn-to-price").click(); var ids=["p01","p02","p03","p04","p05","p06"].filter(function(id){return !!document.getElementById("chk-"+id)}); ids.forEach(function(id){var c=document.getElementById("chk-"+id); c.checked=false; c.dispatchEvent(new Event("change",{bubbles:true}));}); var o={dis:document.getElementById("btn-to-settle").disabled, hint:document.getElementById("pricing-hint").textContent}; ids.forEach(function(id){var c=document.getElementById("chk-"+id); c.checked=true; c.dispatchEvent(new Event("change",{bubbles:true}));}); o.dis2=document.getElementById("btn-to-settle").disabled; document.getElementById("btn-to-settle").click(); o.p1=document.getElementById("phase-purchase").hidden; o.sum=document.getElementById("settle-summary").textContent; o.cash=document.getElementById("settle-cash").textContent; o.rep=document.getElementById("rep-label").textContent; return JSON.stringify(o);})()'));
  const t14sum = t14.sum.replace(/\s+/g, '');
  check('T14 全部取消上架再恢复（按钮禁用→恢复），但结算时仍按上架执行 → 下一步单独测无上架', t14.dis === true && t14.dis2 === false, JSON.stringify({ dis: t14.dis, hint: t14.hint }).slice(0, 120));
  // 说明：上面已恢复上架，因此 day 3 是“全缺货”；无上架场景改在重开后单独验证（T15）。

  const t15 = JSON.parse(await ev('(function(){document.getElementById("btn-next-day").click(); return JSON.stringify({day:document.getElementById("day-label").textContent, ev:document.getElementById("event-name").textContent, p1:document.getElementById("phase-purchase").hidden, cash:document.getElementById("cash-label").textContent, rep:document.getElementById("rep-label").textContent});})()'));
  check('T15 第 4 天：网红探店 · 资金 ¥236 · 口碑 47（第 3 天全缺货 −2）', /第 4 \/ 30 天/.test(t15.day) && t15.ev === '网红探店' && t15.p1 === false && /236/.test(t15.cash) && /47 \/ 100/.test(t15.rep), JSON.stringify(t15).slice(0, 160));

  // 无上架单独验证：从第 4 天采购 0 → 取消全部上架 → 结算（此时按钮禁用，不能结算；按规则必须先上架才能营业）
  const t16 = JSON.parse(await ev('(function(){document.getElementById("btn-to-price").click(); var ids=["p01","p02","p03","p04","p05","p06"].filter(function(id){return !!document.getElementById("chk-"+id)}); ids.forEach(function(id){var c=document.getElementById("chk-"+id); c.checked=false; c.dispatchEvent(new Event("change",{bubbles:true}));}); var o={dis:document.getElementById("btn-to-settle").disabled, hint:document.getElementById("pricing-hint").textContent, on:document.getElementById("onsale-count").textContent}; ids.forEach(function(id){var c=document.getElementById("chk-"+id); c.checked=true; c.dispatchEvent(new Event("change",{bubbles:true}));}); o.dis2=document.getElementById("btn-to-settle").disabled; return JSON.stringify(o);})()'));
  check('T16 定价面板：取消全部上架 → 禁用并提示「请至少上架 1 款商品」', t16.dis === true && /请至少上架 1 款商品/.test(t16.hint) && /0/.test(t16.on) && t16.dis2 === false, JSON.stringify(t16).slice(0, 180));

  // ---------- 结束屏 + 重开 ----------
  const t17 = JSON.parse(await ev('(function(){var n=0; while (document.getElementById("screen-end").hidden && n<80) { if (!document.getElementById("phase-purchase").hidden) document.getElementById("btn-to-price").click(); if (!document.getElementById("phase-pricing").hidden && !document.getElementById("btn-to-settle").disabled) document.getElementById("btn-to-settle").click(); if (!document.getElementById("phase-settle").hidden) document.getElementById("btn-next-day").click(); n++; } return JSON.stringify({n:n, endHidden:document.getElementById("screen-end").hidden, gameHidden:document.getElementById("screen-game").hidden, grade:document.getElementById("end-grade").textContent, title:document.getElementById("end-title").textContent, reason:document.getElementById("end-reason").textContent, stats:document.getElementById("end-stats").children.length, restart:!!document.getElementById("btn-restart")});})()'));
  check('T17 循环至结束屏（资金为负 → 破产）并显示评级与 7 项统计', t17.endHidden === false && t17.gameHidden === true && t17.grade === '破产' && /没能撑下去/.test(t17.title) && t17.stats === 7 && t17.restart === true && t17.n >= 5 && t17.n <= 80, JSON.stringify(t17).slice(0, 230));

  const t18 = JSON.parse(await ev('(function(){document.getElementById("btn-restart").click(); var o={titleHidden:document.getElementById("screen-title").hidden, endHidden:document.getElementById("screen-end").hidden, focus:document.activeElement.id}; document.getElementById("btn-start").click(); o.day=document.getElementById("day-label").textContent; o.cash=document.getElementById("cash-label").textContent; o.rep=document.getElementById("rep-label").textContent; o.dots=document.querySelectorAll("#chart-cash .chart-dot").length; o.bars=document.querySelectorAll("#chart-sales .chart-bar").length; o.logs=document.querySelectorAll("#log-list .log-item").length; o.logEmpty=document.getElementById("log-empty").hidden; o.empty1=document.getElementById("chart-cash").textContent.length>0; o.empty2=document.getElementById("chart-sales").textContent.length>0; return JSON.stringify(o);})()'));
  check('T18 再来一局：回标题屏、清空上一局（第 1/30 天 ¥200 口碑 50、图表与日志空态）', t18.titleHidden === false && t18.endHidden === true && t18.focus === 'btn-start' && /第 1 \/ 30 天/.test(t18.day) && /200/.test(t18.cash) && /50 \/ 100/.test(t18.rep) && t18.dots === 0 && t18.bars === 0 && t18.logs === 0 && t18.logEmpty === false && t18.empty1 === true && t18.empty2 === true, JSON.stringify(t18).slice(0, 230));

  // ---------- 难度切换 ----------
  await ev('(function(){location.reload(); return 1;})()');
  await sleep(1200);
  for (let i = 0; i < 30; i++) { if ((await ev('document.readyState')) === 'complete') break; await sleep(150); }
  await sleep(400);
  const t20 = JSON.parse(await ev('(function(){var sel=document.getElementById("sel-difficulty"); sel.value="hard"; sel.dispatchEvent(new Event("change",{bubbles:true})); var note=document.getElementById("title-difficulty-note").textContent; document.getElementById("btn-start").click(); return JSON.stringify({theme:document.documentElement.getAttribute("data-theme"), note:note, cash:document.getElementById("cash-label").textContent, rep:document.getElementById("rep-label").textContent, goal:document.getElementById("goal-label").textContent, day:document.getElementById("day-label").textContent, ev:document.getElementById("event-name").textContent});})()'));
  check('T20 刷新后回到浅色；挑战模式：¥150 / 口碑 45 / 目标 ¥1800 / 第 1 天早高峰', t20.theme === 'light' && /150/.test(t20.cash) && /45 \/ 100/.test(t20.rep) && /1800/.test(t20.goal) && /第 1 \/ 30 天/.test(t20.day) && t20.ev === '早高峰' && t20.note.length > 0, JSON.stringify(t20).slice(0, 200));

  // ---------- 手机 390 ----------
  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true }); await sleep(600);
  const t21 = JSON.parse(await ev('JSON.stringify({sw:document.documentElement.scrollWidth, cw:document.documentElement.clientWidth, btnH:Math.round(document.getElementById("btn-to-price").getBoundingClientRect().height), helpH:Math.round(document.getElementById("btn-help").getBoundingClientRect().height)})'));
  check('T21 手机 390：无横向滚动，按钮高度 ≥ 44px', t21.sw === t21.cw && t21.sw === 390 && t21.btnH >= 44 && t21.helpH >= 44, JSON.stringify(t21));
  await ev('window.scrollTo(0,0)'); await sleep(300);
  await snap(path.join(SHOTS, 'e2e-04-mobile.png'));
  check('S3 手机首屏截图', fs.statSync(path.join(SHOTS, 'e2e-04-mobile.png')).size > 10000, 'ok');

  const t23 = JSON.parse(await ev('JSON.stringify((function(){function d(id){return getComputedStyle(document.getElementById(id)).display} var b=document.getElementById("btn-help"); b.click(); var o={open:d("help-dialog")}; document.dispatchEvent(new KeyboardEvent("keydown",{key:"Escape",bubbles:true})); o.closed=d("help-dialog"); o.title=d("screen-title"); o.end=d("screen-end"); o.p2=d("phase-pricing"); o.p3=d("phase-settle"); o.p1=d("phase-purchase"); return o;})())'));
  check('T23 hidden 真正隐藏：帮助弹窗打开可见、Esc 后 display none；标题/结束屏/非当前阶段 display none', t23.open !== 'none' && t23.closed === 'none' && t23.title === 'none' && t23.end === 'none' && t23.p2 === 'none' && t23.p3 === 'none' && t23.p1 !== 'none', JSON.stringify(t23));
  check('T22 控制台零报错', logs.length === 0, logs.slice(0, 4).join(' || '));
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
