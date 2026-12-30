// tests/e2e_cdp.mjs — 浏览器端到端验收（零 npm 依赖：Node 22+ 内置 WebSocket/fetch + 本机 Chrome 无头模式）
// 用法（题包根目录）：node tests/e2e_cdp.mjs     退出码 0 = 全部通过
import { spawn, spawnSync } from 'child_process';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { fileURLToPath, pathToFileURL } from 'url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');
const PAGE = pathToFileURL(path.join(ROOT, 'wave', 'index.html')).href;
const SHOTS = path.join(ROOT, 'screenshots');
const PRESETS = JSON.parse(fs.readFileSync(path.join(ROOT, 'assets', 'presets.json'), 'utf8')).presets;
const RULES = JSON.parse(fs.readFileSync(path.join(ROOT, 'assets', 'rules.json'), 'utf8'));
const LIMITS = RULES.limits;
const PORT = Number(process.env.CDP_PORT || 9464);
const candidates = [process.env.CHROME_PATH, 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe', '/usr/bin/google-chrome', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].filter(Boolean);
const CHROME = candidates.find((p) => fs.existsSync(p));
if (!CHROME) { console.log('FAIL 找不到 Chrome/Edge，可用环境变量 CHROME_PATH 指定'); process.exit(2); }
const UDD = path.join(os.tmpdir(), 'chrome_e2e_lantu_' + process.pid);
fs.rmSync(UDD, { recursive: true, force: true });
const proc = spawn(CHROME, ['--headless=new', '--remote-debugging-port=' + PORT, '--user-data-dir=' + UDD, '--window-size=1440,900', '--no-first-run', '--no-default-browser-check', '--disable-extensions', '--hide-scrollbars', PAGE], { stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let ws, seq = 0; const pending = new Map(); const logs = []; const net = []; const results = [];
function check(name, cond, detail) {
  results.push({ name, ok: !!cond });
  console.log((cond ? 'PASS ' : 'FAIL ') + name + (detail ? ' :: ' + String(detail).replace(/\s+/g, ' ').slice(0, 190) : ''));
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
async function key(k, code, vk) {
  await send('Input.dispatchKeyEvent', { type: 'keyDown', key: k, code, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk });
  await send('Input.dispatchKeyEvent', { type: 'keyUp', key: k, code, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk });
  await sleep(90);
}
const txt = (id) => ev('document.getElementById("' + id + '").textContent.trim()');
// 在页面里设置滑块（原生 setter + input 事件）
async function setRange(id, v) {
  await ev('(function(id,v){var el=document.getElementById(id);var d=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,"value");d.set.call(el,String(v));el.dispatchEvent(new Event("input",{bubbles:true}));})(' + JSON.stringify(id) + ',' + JSON.stringify(v) + ')');
  await sleep(60);
}
// 在画布网格 (gx,gy) 格中心派发指针事件；type = down / move / up
async function pointer(type, gx, gy) {
  await ev('(function(t,gx,gy){var c=document.getElementById("wave-canvas");var r=c.getBoundingClientRect();var x=r.left+(gx+0.5)/120*r.width;var y=r.top+(gy+0.5)/80*r.height;var down=t==="down";c.dispatchEvent(new PointerEvent("pointer"+t,{clientX:x,clientY:y,bubbles:true,pointerId:7,isPrimary:true,button:0,buttons:down||t==="move"?1:0}));})(' + JSON.stringify(type) + ',' + gx + ',' + gy + ')');
  await sleep(50);
}
const clickPreset = async (i) => { await ev('document.querySelectorAll("#preset-list .preset-btn")[' + i + '].click()'); await sleep(90); };

try {
  let wsUrl = null;
  for (let i = 0; i < 60 && !wsUrl; i++) {
    try {
      const arr = await (await fetch('http://127.0.0.1:' + PORT + '/json/list')).json();
      const p = arr.find((x) => x.type === 'page' && x.url.indexOf('wave-propagation-lab') >= 0) || arr.find((x) => x.type === 'page' && x.url.indexOf('index.html') >= 0) || arr.find((x) => x.type === 'page');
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

  // ---------- T1 首屏 ----------
  const t1 = await J('(function(){var h=document.querySelectorAll("h1");var dlg=document.getElementById("help-dialog");var cv=document.getElementById("wave-canvas");var pb=document.getElementById("pause-badge");var btns=document.querySelectorAll("#preset-list .preset-btn");return {h1n:h.length,h1t:h[0].textContent.trim(),brand:document.querySelector(".brand").textContent.replace(/\\s+/g," ").trim(),theme:document.documentElement.getAttribute("data-theme"),themeBtn:document.getElementById("btn-theme").textContent,themePressed:document.getElementById("btn-theme").getAttribute("aria-pressed"),play:document.getElementById("btn-play").textContent,playPressed:document.getElementById("btn-play").getAttribute("aria-pressed"),state:document.getElementById("status-state").textContent,status:document.getElementById("status-line").textContent,pbHidden:pb.hidden,pbDisp:getComputedStyle(pb).display,pbText:pb.textContent.trim(),imgs:document.querySelectorAll("img").length,cvW:cv.width,cvH:cv.height,dlgOpen:dlg.hasAttribute("open"),dlgDisp:getComputedStyle(dlg).display,btnN:btns.length,firstTxt:btns[0].textContent,firstPressed:btns[0].getAttribute("aria-pressed"),count:document.getElementById("preset-count").textContent,cur:document.getElementById("cur-name").textContent,step:document.getElementById("stat-step").textContent,energy:document.getElementById("stat-energy").textContent,peak:document.getElementById("stat-peak").textContent,active:document.getElementById("stat-active").textContent,fps:document.getElementById("stat-fps").textContent,frames:document.getElementById("stat-frames").textContent,sw:document.documentElement.scrollWidth};})()');
  check('T1 首屏：唯一 h1 / 品牌「澜图波动实验室 LANTU WAVE LAB」/ 默认浅色 / 开始按钮「开始」aria-pressed=false / 暂停徽章可见 / 12 预设首项 w01 静水单脉冲 / 画布 720×480 / 无 img / 弹窗未打开 / 统计全 0 / 无横向滚动', t1.h1n === 1 && t1.h1t === '把一池水，变成看得见的声波' && /澜图波动实验室/.test(t1.brand) && /LANTU WAVE LAB/.test(t1.brand) && t1.theme === 'light' && t1.themeBtn === '深色' && t1.themePressed === 'false' && t1.play === '开始' && t1.playPressed === 'false' && /已暂停/.test(t1.state) && /当前工况：静水单脉冲/.test(t1.status) && t1.pbHidden === false && t1.pbDisp !== 'none' && /已暂停/.test(t1.pbText) && t1.imgs === 0 && t1.cvW === 720 && t1.cvH === 480 && t1.dlgOpen === false && t1.dlgDisp === 'none' && t1.btnN === 12 && /w01/.test(t1.firstTxt) && /静水单脉冲/.test(t1.firstTxt) && t1.firstPressed === 'true' && t1.count === '12' && t1.cur === '静水单脉冲' && t1.step === '0' && t1.energy === '0.00' && t1.peak === '0.00' && t1.active === '0' && t1.fps === '0' && t1.frames === '0' && t1.sw <= 1440, JSON.stringify(t1).slice(0, 260));

  // ---------- T2 帮助弹窗（按钮开 / 关 + 焦点） ----------
  const t2a = await J('(function(){var d=document.getElementById("help-dialog");document.getElementById("btn-help").click();var o={open:d.open,disp:getComputedStyle(d).display,labelled:d.getAttribute("aria-labelledby"),title:document.getElementById("help-title").textContent,focusIn:d.contains(document.activeElement)};return o;})()');
  await sleep(150);
  const t2b = await J('(function(){var d=document.getElementById("help-dialog");document.getElementById("btn-help-close").click();return {open:d.open,disp:getComputedStyle(d).display,active:document.activeElement.id};})()');
  check('T2 帮助弹窗：点击「玩法说明」open=true 且显示，标题「玩法说明」，aria-labelledby 指向标题；点「明白了」关闭且焦点回到 btn-help', t2a.open === true && t2a.disp !== 'none' && t2a.labelled === 'help-title' && t2a.title === '玩法说明' && t2a.focusIn === true && t2b.open === false && t2b.disp === 'none' && t2b.active === 'btn-help', JSON.stringify(t2a) + ' -> ' + JSON.stringify(t2b));

  // ---------- T3 键盘 H / Esc ----------
  await ev('document.body.focus()');
  await key('h', 'KeyH', 72);
  const t3a = await J('({open:document.getElementById("help-dialog").open})');
  await key('Escape', 'Escape', 27);
  const t3b = await J('(function(){var d=document.getElementById("help-dialog");return {open:d.open,active:document.activeElement.id};})()');
  check('T3 键盘：H 打开玩法说明，Esc 关闭且焦点回到 btn-help', t3a.open === true && t3b.open === false && t3b.active === 'btn-help', JSON.stringify(t3a) + ' -> ' + JSON.stringify(t3b));

  // ---------- T4 深浅主题 ----------
  const t4a = await J('(function(){document.getElementById("btn-theme").click();var cs=getComputedStyle(document.documentElement);var o={theme:document.documentElement.dataset.theme,btn:document.getElementById("btn-theme").textContent,pressed:document.getElementById("btn-theme").getAttribute("aria-pressed"),bg:cs.getPropertyValue("--c-bg").trim(),wave5:cs.getPropertyValue("--wave-5").trim(),secret:document.documentElement.scrollWidth};return o;})()');
  await sleep(120);
  const t4b = await J('(function(){document.getElementById("btn-theme").click();var cs=getComputedStyle(document.documentElement);return {theme:document.documentElement.dataset.theme,btn:document.getElementById("btn-theme").textContent,pressed:document.getElementById("btn-theme").getAttribute("aria-pressed"),bg:cs.getPropertyValue("--c-bg").trim(),wave5:cs.getPropertyValue("--wave-5").trim()};})()');
  check('T4 主题切换：深色 data-theme=dark、按钮「浅色」aria-pressed=true、--c-bg=#0a1420、--wave-5=#ff9a3d；再切回浅色 #f4f7fa / #e08a2e', t4a.theme === 'dark' && t4a.btn === '浅色' && t4a.pressed === 'true' && t4a.bg === '#0a1420' && t4a.wave5 === '#ff9a3d' && t4b.theme === 'light' && t4b.btn === '深色' && t4b.pressed === 'false' && t4b.bg === '#f4f7fa' && t4b.wave5 === '#e08a2e', JSON.stringify(t4a) + ' -> ' + JSON.stringify(t4b));

  // ---------- T5 预设按钮与 presets.json 逐项一致 ----------
  const t5btns = await J('[].slice.call(document.querySelectorAll("#preset-list .preset-btn")).map(function(b){return {pid:b.querySelector(".pid").textContent,pname:b.querySelector(".pname").textContent,pressed:b.getAttribute("aria-pressed")};})');
  const btnOk = t5btns.length === PRESETS.length && t5btns.every((b, i) => b.pid === PRESETS[i].id && b.pname === PRESETS[i].name && b.pressed === (i === 0 ? 'true' : 'false'));
  check('T5 预设区 12 个按钮的 id / 名称与 assets/presets.json 逐项一致，初始仅 w01 aria-pressed=true，计数角标 12', btnOk && (await txt('preset-count')) === '12', t5btns.map((b) => b.pid).join(','));

  // ---------- T6 逐一点击 12 个预设 ----------
  const t6bad = [];
  for (let i = 0; i < PRESETS.length; i++) {
    await clickPreset(i);
    const s = await J('(function(){var bs=document.querySelectorAll("#preset-list .preset-btn");var pressed=0,cur=-1;for(var k=0;k<bs.length;k++){if(bs[k].getAttribute("aria-pressed")==="true"){pressed++;cur=k;}}return {cur:document.getElementById("cur-name").textContent,desc:document.getElementById("cur-desc").textContent,status:document.getElementById("status-preset").textContent,step:document.getElementById("stat-step").textContent,energy:document.getElementById("stat-energy").textContent,peak:document.getElementById("stat-peak").textContent,outC:document.getElementById("out-c").textContent,outD:document.getElementById("out-damping").textContent,outF:document.getElementById("out-freq").textContent,pressed:pressed,curIdx:cur};})()');
    const p = PRESETS[i];
    const ok = s.cur === p.name && s.desc === p.description && s.status === p.name && s.step === '0' && s.energy === '0.00' && s.peak === '0.00' && s.outC === p.c.toFixed(2) && s.outD === p.damping.toFixed(3) && s.outF === String(p.freq) && s.pressed === 1 && s.curIdx === i;
    if (!ok) t6bad.push(p.id + ':' + JSON.stringify(s));
  }
  check('T6 逐一点击 12 个预设：标题 / 说明 / 状态行同步，时间步归 0、能量 0.00，滑块恢复该工况的 C / 阻尼 / 频率，仅当前按钮 aria-pressed=true', t6bad.length === 0, t6bad.join(' | ') || '12/12 ok');

  // ---------- T7 上一个 / 下一个循环 ----------
  await clickPreset(11);
  await ev('document.getElementById("btn-next-preset").click()'); await sleep(90);
  const t7a = await txt('cur-name');
  await ev('document.getElementById("btn-prev-preset").click()'); await sleep(90);
  const t7b = await txt('cur-name');
  check('T7 上一个 / 下一个首尾循环：w12 点「下一个」→ w01 静水单脉冲；w01 点「上一个」→ w12 双脉冲对撞', t7a === PRESETS[0].name && t7b === PRESETS[11].name, t7a + ' / ' + t7b);

  // ---------- T8 开始 / 暂停按钮与徽章 ----------
  await clickPreset(0);
  await ev('document.getElementById("btn-play").click()');
  await sleep(700);
  const t8a = await J('({play:document.getElementById("btn-play").textContent,pressed:document.getElementById("btn-play").getAttribute("aria-pressed"),state:document.getElementById("status-state").textContent,pbHidden:document.getElementById("pause-badge").hidden,pbDisp:getComputedStyle(document.getElementById("pause-badge")).display,step:+document.getElementById("stat-step").textContent,energy:document.getElementById("stat-energy").textContent,aria:document.getElementById("wave-canvas").getAttribute("aria-label"),chart:document.getElementById("energy-line").getAttribute("points")})');
  check('T8 开始运行：按钮变「暂停」aria-pressed=true、状态「运行中」、暂停徽章隐藏（display none）；0.7 秒后时间步 > 0、总能量 > 0、画布 aria-label 含工况与时间步、能量曲线已有折线点', t8a.play === '暂停' && t8a.pressed === 'true' && t8a.state === '运行中' && t8a.pbHidden === true && t8a.pbDisp === 'none' && t8a.step > 0 && parseFloat(t8a.energy) > 0 && /静水单脉冲/.test(t8a.aria) && /时间步 \d+/.test(t8a.aria) && t8a.chart.length > 3, JSON.stringify(t8a).slice(0, 200));

  // ---------- T9 暂停：时间步停住、帧率 0、徽章可见 ----------
  await ev('document.getElementById("btn-play").click()');
  await sleep(500);
  const t9a = await J('({play:document.getElementById("btn-play").textContent,state:document.getElementById("status-state").textContent,pbHidden:document.getElementById("pause-badge").hidden,pbDisp:getComputedStyle(document.getElementById("pause-badge")).display,step:+document.getElementById("stat-step").textContent,fps:document.getElementById("stat-fps").textContent,frames:+document.getElementById("stat-frames").textContent})');
  await sleep(1100);
  const t9b = await J('({step:+document.getElementById("stat-step").textContent,fps:document.getElementById("stat-fps").textContent,frames:+document.getElementById("stat-frames").textContent})');
  check('T9 暂停：按钮回「开始」、状态「已暂停」、徽章可见；0.5 秒与 1.6 秒后时间步不变、帧率显示 0', t9a.play === '开始' && t9a.state === '已暂停' && t9a.pbHidden === false && t9a.pbDisp !== 'none' && t9a.step > 0 && t9a.step === t9b.step && t9a.fps === '0' && t9b.fps === '0', JSON.stringify(t9a) + ' -> ' + JSON.stringify(t9b));
  check('T10 暂停时帧计数不再增加（rubric Q9：暂停时帧率 0 且帧计数不再增加）', t9a.frames === t9b.frames, 'frames ' + t9a.frames + ' -> ' + t9b.frames);

  // ---------- T11 R 键重置、空格切换运行 ----------
  await key('r', 'KeyR', 82);
  const t11a = await J('({step:document.getElementById("stat-step").textContent,energy:document.getElementById("stat-energy").textContent,peak:document.getElementById("stat-peak").textContent,active:document.getElementById("stat-active").textContent,play:document.getElementById("btn-play").textContent,cur:document.getElementById("cur-name").textContent})');
  await ev('(function(){if(document.activeElement&&document.activeElement.blur)document.activeElement.blur();})()');
  await key(' ', 'Space', 32);
  await sleep(450);
  const t11b = await J('({play:document.getElementById("btn-play").textContent,state:document.getElementById("status-state").textContent,step:+document.getElementById("stat-step").textContent})');
  await key(' ', 'Space', 32);
  await sleep(200);
  const t11c = await J('({play:document.getElementById("btn-play").textContent,state:document.getElementById("status-state").textContent,step:+document.getElementById("stat-step").textContent})');
  check('T11 R 键重置：时间步 0、能量 0.00、峰值 0.00、活跃 0、仍暂停且工况不变；空格开始（时间步增长）再按空格暂停（时间步停住）', t11a.step === '0' && t11a.energy === '0.00' && t11a.peak === '0.00' && t11a.active === '0' && t11a.play === '开始' && t11a.cur === PRESETS[0].name && t11b.play === '暂停' && t11b.state === '运行中' && t11b.step > 0 && t11c.play === '开始' && t11c.state === '已暂停' && t11c.step === t11b.step, JSON.stringify(t11a) + ' -> ' + JSON.stringify(t11b) + ' -> ' + JSON.stringify(t11c));

  // ---------- T12 滑块范围 / 步长 / label / output ----------
  const t12 = await J('[].slice.call(document.querySelectorAll(\'input[type="range"]\')).map(function(el){var lab=document.querySelector(\'label[for="\'+el.id+\'"]\');var out=document.querySelector(\'output[for="\'+el.id+\'"]\');return {id:el.id,min:+el.min,max:+el.max,step:+el.step,val:+el.value,lab:lab?lab.textContent.trim():"",out:out?out.textContent.trim():""};})');
  const want = [['rng-c', LIMITS.cMin, LIMITS.cMax, LIMITS.cStep], ['rng-damping', LIMITS.dampingMin, LIMITS.dampingMax, LIMITS.dampingStep], ['rng-amp', LIMITS.ampMulMin, LIMITS.ampMulMax, LIMITS.ampMulStep], ['rng-freq', LIMITS.freqMin, LIMITS.freqMax, LIMITS.freqStep], ['rng-timescale', LIMITS.timeScaleMin, LIMITS.timeScaleMax, LIMITS.timeScaleStep]];
  const rngOk = t12.length === 5 && want.every((w) => { const f = t12.find((x) => x.id === w[0]); return f && f.min === w[1] && f.max === w[2] && Math.abs(f.step - w[3]) < 1e-9 && f.lab.length > 0 && f.out.length > 0; });
  check('T12 五个滑块 min / max / step 与 assets/rules.json limits 逐项一致，每个滑块有 label[for] 与 output[for] 且文字非空', rngOk, t12.map((x) => x.id + ' ' + x.min + '–' + x.max + '/' + x.step + ' = ' + x.out).join(' | ').slice(0, 190));

  // ---------- T13 临界提示 ----------
  await setRange('rng-c', 0.5);
  const h1txt = await txt('hint-line'); const oc = await txt('out-c');
  await setRange('rng-damping', 0.96);
  const h2txt = await txt('hint-line'); const od = await txt('out-damping');
  await setRange('rng-amp', 0.25);
  const h3txt = await txt('hint-line'); const oa = await txt('out-amp');
  check('T13 临界提示：波速系数到 0.50 →「波速系数已到上限 0.50」；阻尼到 0.96 →「阻尼已到最小 0.96」；激励幅度到 0.25 →「激励幅度已到最小 0.25×」；output 同步 0.50 / 0.960 / 0.25×', /波速系数已到上限 0\.50/.test(h1txt) && oc === '0.50' && /阻尼已到最小 0\.96/.test(h2txt) && od === '0.960' && /激励幅度已到最小 0\.25×/.test(h3txt) && oa === '0.25×', [h1txt, h2txt, h3txt].join(' | ').slice(0, 200));

  // ---------- T14 暂停时点击注波（amp=1） ----------
  await setRange('rng-amp', 1); await setRange('rng-c', 0.4); await setRange('rng-damping', 0.998);
  await ev('document.getElementById("btn-reset").click()'); await sleep(120);
  await pointer('down', 30, 20); await pointer('up', 30, 20);
  const t14 = await J('({step:document.getElementById("stat-step").textContent,energy:document.getElementById("stat-energy").textContent,peak:document.getElementById("stat-peak").textContent,active:document.getElementById("stat-active").textContent,hint:document.getElementById("hint-line").textContent})');
  check('T14 暂停时在波场 (30,20) 点击注波：时间步仍 0，总能量 1.00、峰值 1.00、活跃格 1（注入 1.0×幅度），临界提示清空', t14.step === '0' && t14.energy === '1.00' && t14.peak === '1.00' && t14.active === '1' && t14.hint === '', JSON.stringify(t14));

  // ---------- T15 幅度 2.0× 后注波 ----------
  await setRange('rng-amp', 2);
  await ev('document.getElementById("btn-reset").click()'); await sleep(120);
  await pointer('down', 30, 20); await pointer('up', 30, 20);
  const t15 = await J('({amp:document.getElementById("out-amp").textContent,step:document.getElementById("stat-step").textContent,energy:document.getElementById("stat-energy").textContent,peak:document.getElementById("stat-peak").textContent,active:document.getElementById("stat-active").textContent})');
  check('T15 激励幅度调到 2.00× 并重置（重置保留幅度与时间倍率）：注波一格 → 总能量 4.00、峰值 2.00、活跃格 1（u=2 的平方）', t15.amp === '2.00×' && t15.step === '0' && t15.energy === '4.00' && t15.peak === '2.00' && t15.active === '1', JSON.stringify(t15));

  // ---------- T16 拖动注波 ----------
  await setRange('rng-amp', 1);
  await ev('document.getElementById("btn-reset").click()'); await sleep(120);
  await pointer('down', 30, 20); await pointer('move', 40, 20); await pointer('move', 50, 20); await pointer('up', 50, 20);
  const t16 = await J('({energy:document.getElementById("stat-energy").textContent,peak:document.getElementById("stat-peak").textContent,active:document.getElementById("stat-active").textContent,c:document.getElementById("out-c").textContent,d:document.getElementById("out-damping").textContent})');
  check('T16 按住拖动经过 (30,20)→(40,20)→(50,20) 三格：总能量 3.00、峰值 1.00、活跃格 3；重置后 C=0.40 / 阻尼 0.998 恢复预设值', t16.energy === '3.00' && t16.peak === '1.00' && t16.active === '3' && t16.c === '0.40' && t16.d === '0.998', JSON.stringify(t16));

  // ---------- T17 障碍格注波被忽略（w03 平面波遇墙，墙 x=92..95, y=16..63） ----------
  await clickPreset(2);
  await pointer('down', 93, 30); await pointer('up', 93, 30);
  const t17a = await J('({energy:document.getElementById("stat-energy").textContent,active:document.getElementById("stat-active").textContent,name:document.getElementById("cur-name").textContent})');
  await pointer('down', 50, 40); await pointer('up', 50, 40);
  const t17b = await J('({energy:document.getElementById("stat-energy").textContent,peak:document.getElementById("stat-peak").textContent,active:document.getElementById("stat-active").textContent})');
  check('T17 w03 平面波遇墙：点击墙内格 (93,30) 被忽略（能量 0.00、活跃 0）；点击墙外 (50,40) 能量 1.00、活跃 1', t17a.name === PRESETS[2].name && t17a.energy === '0.00' && t17a.active === '0' && t17b.energy === '1.00' && t17b.peak === '1.00' && t17b.active === '1', JSON.stringify(t17a) + ' -> ' + JSON.stringify(t17b));

  // ---------- T18 运行 1.2 秒：能量曲线与 energy-span 更新、12 预设运行无 NaN ----------
  await ev('document.getElementById("btn-play").click()');
  await sleep(1200);
  await ev('document.getElementById("btn-play").click()');
  const t18 = await J('({span:document.getElementById("energy-span").textContent,pts:document.getElementById("energy-line").getAttribute("points").split(" ").length,area:document.getElementById("energy-area").getAttribute("d").length,step:+document.getElementById("stat-step").textContent,energy:document.getElementById("stat-energy").textContent,fps:document.getElementById("stat-fps").textContent})');
  const nanBad = [];
  for (let i = 0; i < PRESETS.length; i++) {
    await clickPreset(i);
    await ev('document.getElementById("btn-play").click()');
    await sleep(260);
    await ev('document.getElementById("btn-play").click()');
    const s = await J('({step:+document.getElementById("stat-step").textContent,energy:document.getElementById("stat-energy").textContent,peak:document.getElementById("stat-peak").textContent,active:document.getElementById("stat-active").textContent,stepTxt:document.getElementById("stat-step").textContent})');
    if (!(s.step > 0) || !isFinite(parseFloat(s.energy)) || !isFinite(parseFloat(s.peak)) || !(s.active > 0) || s.energy === 'NaN' || s.peak === 'NaN') nanBad.push(PRESETS[i].id + ':' + JSON.stringify(s));
  }
  check('T18 运行 1.2 秒：能量曲线折线 ≥ 3 个点、面积路径非空、energy-span 含「最近 N 步」与「峰值」；12 个预设各运行约 0.26 秒后时间步 > 0、能量 / 峰值 / 活跃格为有限正数', /最近 \d+ 步/.test(t18.span) && /峰值/.test(t18.span) && t18.pts >= 3 && t18.area > 10 && t18.step > 0 && nanBad.length === 0, JSON.stringify(t18) + ' bad=' + nanBad.join('|'));

  // ---------- T19 无障碍基线 ----------
  await clickPreset(0);
  const t19 = await J('(function(){var q=function(s){return document.querySelectorAll(s).length;};var st=document.getElementById("stats");var sl=document.getElementById("status-line");var cv=document.getElementById("wave-canvas");var dlg=document.getElementById("help-dialog");var sk=document.querySelector("a.skip");return {lang:document.documentElement.lang,h1:q("h1"),header:q("header"),nav:q("nav"),main:q("main"),footer:q("footer"),skip:sk?sk.getAttribute("href"):"",stLive:st.getAttribute("aria-live"),slLive:sl.getAttribute("aria-live"),cvRole:cv.getAttribute("role"),cvLabel:cv.getAttribute("aria-label"),cvDesc:cv.getAttribute("aria-describedby"),help:document.getElementById("canvas-help")?document.getElementById("canvas-help").textContent.length:0,cvTab:cv.getAttribute("tabindex"),dlgLab:dlg.getAttribute("aria-labelledby"),dialog:dlg.tagName,statDt:st.querySelectorAll("dt").length,statDd:st.querySelectorAll("dd").length};})()');
  check('T19 无障碍：lang=zh-CN、唯一 h1、header/nav/main/footer 各 1、skip 链接指向 #main、状态行与统计区 aria-live=polite、画布 role=img + aria-label + aria-describedby 且说明非空、dialog 有 aria-labelledby、统计 6 项', t19.lang === 'zh-CN' && t19.h1 === 1 && t19.header === 1 && t19.nav === 1 && t19.main === 1 && t19.footer === 1 && t19.skip === '#main' && t19.stLive === 'polite' && t19.slLive === 'polite' && t19.cvRole === 'img' && t19.cvLabel.length > 6 && t19.cvDesc === 'canvas-help' && t19.help > 40 && t19.cvTab === '0' && t19.dlgLab === 'help-title' && t19.dialog === 'DIALOG' && t19.statDt === 6 && t19.statDd === 6, JSON.stringify(t19).slice(0, 200));

  // ---------- T20 无外部请求 ----------
  const ext = net.filter((u) => !u.startsWith('file://') && !u.startsWith('data:') && !u.startsWith('about:'));
  const fileReqs = net.filter((u) => u.startsWith('file://'));
  check('T20 网络请求仅本地 file://（页面 + styles.css + app.js 共 3 个），无任何 http(s) 外链请求', ext.length === 0 && fileReqs.length === 3, 'total ' + net.length + ' file ' + fileReqs.length + ' ext ' + ext.length + ' ' + ext.slice(0, 2).join(','));

  // ---------- T21 控制台零报错 ----------
  check('T21 全流程控制台零错误、零未捕获异常', logs.length === 0, logs.slice(0, 3).join(' | '));

  // ---------- T22 页面隐藏时帧率显示 0 ----------
  await clickPreset(1);
  await ev('document.getElementById("btn-play").click()');
  await sleep(500);
  const fpsRun = await txt('stat-fps');
  await ev('(function(){try{Object.defineProperty(document,"hidden",{configurable:true,get:function(){return true;}});Object.defineProperty(document,"visibilityState",{configurable:true,get:function(){return "hidden";}});}catch(e){}document.dispatchEvent(new Event("visibilitychange"));})()');
  await sleep(450);
  const fpsHidden = await txt('stat-fps');
  await ev('(function(){try{delete document.hidden;delete document.visibilityState;}catch(e){}document.dispatchEvent(new Event("visibilitychange"));})()');
  await ev('document.getElementById("btn-play").click()');
  check('T22 页面隐藏（document.hidden=true 触发 visibilitychange）后帧率显示 0（运行中 ' + fpsRun + ' → 隐藏 ' + fpsHidden + '）', fpsHidden === '0', fpsRun + ' -> ' + fpsHidden);

  // ---------- S1 首屏截图（浅色 · 暂停 · w01） ----------
  await load();
  await ev('window.scrollTo(0,0)'); await sleep(350);
  const s1 = await snap(path.join(SHOTS, 'e2e-01-home.png'));
  check('S1 首屏截图（浅色 · 已暂停 · w01 静水单脉冲）', s1 > 30000, s1 + 'B');

  // ---------- S2 深色 + w02 双源干涉运行 2.2 秒 ----------
  await ev('(function(){document.getElementById("btn-theme").click();document.querySelectorAll("#preset-list .preset-btn")[1].click();document.getElementById("btn-play").click();})()');
  await sleep(2300);
  const s2info = await J('({theme:document.documentElement.dataset.theme,name:document.getElementById("cur-name").textContent,step:+document.getElementById("stat-step").textContent,energy:document.getElementById("stat-energy").textContent})');
  const s2 = await snap(path.join(SHOTS, 'e2e-02-dark-w02-interference.png'));
  check('S2 深色主题 + w02 双源干涉运行截图（时间步 > 30、能量 > 0）', s2info.theme === 'dark' && s2info.name === PRESETS[1].name && s2info.step > 30 && parseFloat(s2info.energy) > 0 && s2 > 30000, JSON.stringify(s2info) + ' ' + s2 + 'B');
  await ev('document.getElementById("btn-play").click()');

  // ---------- S3 浅色 + w04 狭缝衍射运行 1.6 秒后暂停 ----------
  await ev('(function(){document.getElementById("btn-theme").click();document.querySelectorAll("#preset-list .preset-btn")[3].click();document.getElementById("btn-play").click();})()');
  await sleep(1600);
  await ev('document.getElementById("btn-play").click()'); await sleep(200);
  const s3info = await J('({theme:document.documentElement.dataset.theme,name:document.getElementById("cur-name").textContent,step:+document.getElementById("stat-step").textContent,play:document.getElementById("btn-play").textContent})');
  const s3 = await snap(path.join(SHOTS, 'e2e-03-light-w04-diffraction-paused.png'));
  check('S3 浅色主题 + w04 狭缝衍射运行后暂停截图（时间步 > 20、按钮回「开始」）', s3info.theme === 'light' && s3info.name === PRESETS[3].name && s3info.step > 20 && s3info.play === '开始' && s3 > 30000, JSON.stringify(s3info) + ' ' + s3 + 'B');

  // ---------- T23 手机 390×844 ----------
  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  await load();
  const t23 = await J('(function(){var h=function(id){return Math.round(document.getElementById(id).getBoundingClientRect().height)};var presets=[].slice.call(document.querySelectorAll(".preset-btn"));var rng=[].slice.call(document.querySelectorAll(\'input[type="range"]\')).map(function(e){return Math.round(e.getBoundingClientRect().height)});var cv=document.getElementById("wave-canvas").getBoundingClientRect();var stage=document.querySelector(".stage").getBoundingClientRect();var stat=[].slice.call(document.querySelectorAll(".stat dd")).map(function(e){return {sw:e.scrollWidth,cw:e.clientWidth};});return {sw:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth,bsw:document.body.scrollWidth,play:h("btn-play"),reset:h("btn-reset"),help:h("btn-help"),themeH:h("btn-theme"),prev:h("btn-prev-preset"),next:h("btn-next-preset"),presetMin:Math.min.apply(null,presets.map(function(e){return Math.round(e.getBoundingClientRect().height)})),presetN:presets.length,rngMin:Math.min.apply(null,rng),rngN:rng.length,cvW:Math.round(cv.width),cvL:Math.round(cv.left),cvR:Math.round(cv.right),stageR:Math.round(stage.right),vw:window.innerWidth,step:document.getElementById("stat-step").textContent,cur:document.getElementById("cur-name").textContent,overflow:[].slice.call(stat).filter(function(x){return x.sw>x.cw+1}).length};})()');
  check('T23 手机 390×844：scrollWidth=clientWidth=390 无横向滚动；按钮 / 12 预设 / 5 滑块触控高度均 ≥ 44px；画布与舞台不超出视口；默认 w01 时间步 0；6 项统计值不被截断', t23.sw === 390 && t23.cw === 390 && t23.bsw <= 390 && t23.play >= 44 && t23.reset >= 44 && t23.help >= 44 && t23.themeH >= 44 && t23.prev >= 44 && t23.next >= 44 && t23.presetN === 12 && t23.presetMin >= 44 && t23.rngN === 5 && t23.rngMin >= 44 && t23.cvL >= 0 && t23.cvR <= 390 && t23.stageR <= 390 && t23.cur === PRESETS[0].name && t23.step === '0' && t23.overflow === 0, JSON.stringify(t23).slice(0, 230));
  await ev('window.scrollTo(0,0)'); await sleep(300);
  const s4 = await snap(path.join(SHOTS, 'e2e-04-mobile.png'));
  check('S4 手机 390×844 截图', s4 > 25000, s4 + 'B');

  // ---------- T24 prefers-reduced-motion ----------
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  await load();
  const t24a = await J('({play:document.getElementById("btn-play").textContent,state:document.getElementById("status-state").textContent,hint:document.getElementById("hint-line").textContent,step:document.getElementById("stat-step").textContent})');
  await ev('document.body.focus()');
  await key(' ', 'Space', 32);
  await sleep(450);
  const t24b = await J('({play:document.getElementById("btn-play").textContent,state:document.getElementById("status-state").textContent,step:+document.getElementById("stat-step").textContent})');
  await key(' ', 'Space', 32);
  check('T24 prefers-reduced-motion=reduce：刷新后默认暂停（按钮「开始」、状态「已暂停」、时间步 0），提示行含「减少动态效果」；按空格可启动运行', t24a.play === '开始' && t24a.state === '已暂停' && /减少动态效果/.test(t24a.hint) && t24a.step === '0' && t24b.play === '暂停' && t24b.state === '运行中' && t24b.step > 0, JSON.stringify(t24a) + ' -> ' + JSON.stringify(t24b));
  await send('Emulation.setEmulatedMedia', { features: [] });

  // ---------- T25 画布像素：显示增益后波场真实呈现多种色带颜色 ----------
  async function canvasHist() {
    return await J('(function(){var c=document.getElementById("wave-canvas");var d=c.getContext("2d").getImageData(0,0,720,480).data;var m={};for(var i=0;i<d.length;i+=4){var k=d[i]+","+d[i+1]+","+d[i+2];m[k]=(m[k]||0)+1;}var arr=Object.keys(m).map(function(k){return [k,m[k]];}).sort(function(a,b){return b[1]-a[1];});return {distinct:arr.length,top:arr.slice(0,6)};})()');
  }
  await load();
  await ev('document.querySelectorAll("#preset-list .preset-btn")[1].click()');
  await ev('document.getElementById("btn-play").click()'); await sleep(1700);
  await ev('document.getElementById("btn-play").click()'); await sleep(200);
  const h2 = await canvasHist();
  await ev('document.querySelectorAll("#preset-list .preset-btn")[0].click()');
  await ev('document.getElementById("btn-play").click()'); await sleep(1000);
  await ev('document.getElementById("btn-play").click()'); await sleep(200);
  const h1 = await canvasHist();
  check('T25 画布像素：w02 双源干涉运行 1.7 秒后画布出现 ≥ 5 种颜色（色带多档 + 波源点），w01 单脉冲（6× 显示增益）运行 1 秒后 ≥ 4 种颜色', h2.distinct >= 5 && h1.distinct >= 4, 'w02 distinct=' + h2.distinct + ' top=' + JSON.stringify(h2.top) + ' | w01 distinct=' + h1.distinct + ' top=' + JSON.stringify(h1.top));
  // ---------- 汇总 ----------
  const pass = results.filter((r) => r.ok).length;
  console.log('SUMMARY ' + pass + '/' + results.length + ' PASS · consoleErrors=' + logs.length + ' · externalRequests=' + ext.length);
  if (pass !== results.length) { console.log('FAILED: ' + results.filter((r) => !r.ok).map((r) => r.name.slice(0, 14)).join(' | ')); process.exitCode = 1; }
} catch (e) { console.log('ERROR ' + (e && e.stack ? e.stack.split('\n').slice(0, 3).join(' | ') : e)); process.exitCode = 1; }
finally { try { ws && ws.close(); } catch (e) {} try { spawnSync('taskkill', ['/PID', String(proc.pid), '/T', '/F'], { stdio: 'ignore' }); } catch (e) {} await sleep(300); process.exit(process.exitCode || 0); }