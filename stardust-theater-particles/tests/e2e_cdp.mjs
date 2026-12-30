// tests/e2e_cdp.mjs — 浏览器端到端验收（零 npm 依赖：Node 22+ 内置 WebSocket/fetch + 本机 Chrome 无头模式）
// 用法（题包根目录）：node tests/e2e_cdp.mjs     退出码 0 = 全部通过
import { spawn, spawnSync } from 'child_process';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { fileURLToPath, pathToFileURL } from 'url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');
const PAGE = pathToFileURL(path.join(ROOT, 'stage', 'index.html')).href;
const SHOTS = path.join(ROOT, 'screenshots');
const PORT = Number(process.env.CDP_PORT || 9462);
const candidates = [process.env.CHROME_PATH, 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe', '/usr/bin/google-chrome', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].filter(Boolean);
const CHROME = candidates.find((p) => fs.existsSync(p));
if (!CHROME) { console.log('FAIL 找不到 Chrome/Edge，可用环境变量 CHROME_PATH 指定'); process.exit(2); }
const UDD = path.join(os.tmpdir(), 'chrome_e2e_stardust_' + process.pid);
fs.rmSync(UDD, { recursive: true, force: true });
const proc = spawn(CHROME, ['--headless=new', '--remote-debugging-port=' + PORT, '--user-data-dir=' + UDD, '--window-size=1440,900', '--no-first-run', '--no-default-browser-check', '--disable-extensions', '--hide-scrollbars', PAGE], { stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let ws, seq = 0; const pending = new Map(); const logs = []; const net = []; const results = [];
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
  await sleep(1100);
  for (let i = 0; i < 40; i++) { if ((await ev('document.readyState')) === 'complete') break; await sleep(150); }
  await sleep(450);
}
const frames = async () => Number(await ev('Number(document.getElementById("stat-frames").textContent)'));

try {
  let wsUrl = null;
  for (let i = 0; i < 60 && !wsUrl; i++) {
    try {
      const resp = await fetch('http://127.0.0.1:' + PORT + '/json/list');
      const arr = await resp.json();
      const p = arr.find((x) => x.type === 'page' && x.url.indexOf('stardust-theater-particles') >= 0) || arr.find((x) => x.type === 'page' && x.url.indexOf('index.html') >= 0) || arr.find((x) => x.type === 'page');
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
    if (m.method === 'Network.requestWillBeSent') net.push(m.params.request.url);
  };
  await send('Runtime.enable'); await send('Page.enable'); await send('Log.enable'); await send('Network.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
  await load();

  // ---------- T1 首屏与 SVG 舞台 ----------
  const t1 = JSON.parse(await ev('JSON.stringify((function(){var h=document.querySelectorAll("h1");var svg=document.getElementById("stage-svg");var kids=[].slice.call(document.getElementById("particle-layer").children);var dlg=document.getElementById("help-dialog");return {h1n:h.length,h1t:h[0].textContent.trim(),brand:document.querySelector(".brand").textContent.replace(/\\s+/g," ").trim(),theme:document.documentElement.getAttribute("data-theme"),themeBtn:document.getElementById("btn-theme").textContent,themePressed:document.getElementById("btn-theme").getAttribute("aria-pressed"),play:document.getElementById("btn-play").textContent,playPressed:document.getElementById("btn-play").getAttribute("aria-pressed"),imgs:document.querySelectorAll("img").length,canvas:document.querySelectorAll("canvas").length,vb:svg.getAttribute("viewBox"),circles:kids.length,allCircle:kids.every(function(e){return e.tagName.toLowerCase()==="circle"&&/particle/.test(e.getAttribute("class")||"")}),dlgHidden:dlg.hidden,dlgDisplay:getComputedStyle(dlg).display,pausedCls:document.getElementById("stage-paused").getAttribute("class"),status:document.getElementById("status-line").textContent,scene:document.getElementById("scene-name").textContent,desc:document.getElementById("scene-desc").textContent};})())'));
  check('T1 首屏：唯一 h1/品牌/深色默认/内联 SVG 舞台 60 颗 circle/无位图无 canvas/帮助弹窗隐藏', t1.h1n === 1 && /把一束光，拆成会呼吸的星屑/.test(t1.h1t) && /星屑剧场/.test(t1.brand) && /STARDUST THEATER/.test(t1.brand) && t1.theme === 'dark' && t1.themeBtn === '浅色' && t1.themePressed === 'true' && t1.play === '暂停展演' && t1.playPressed === 'true' && t1.imgs === 0 && t1.canvas === 0 && t1.vb === '0 0 1000 600' && t1.circles === 60 && t1.allCircle === true && t1.dlgHidden === true && t1.dlgDisplay === 'none' && /is-hidden/.test(t1.pausedCls) && /运行中/.test(t1.status) && /当前预设：萤火夜航/.test(t1.status) && /粒子 60 颗/.test(t1.status) && /空格暂停/.test(t1.status) && t1.scene === '萤火夜航' && /萤火/.test(t1.desc), JSON.stringify(t1).slice(0, 230));

  // ---------- T2 帮助弹窗 ----------
  const h1 = JSON.parse(await ev('JSON.stringify((function(){var d=document.getElementById("help-dialog");var o={};document.getElementById("btn-help").click();o.open=!d.hidden;o.disp=getComputedStyle(d).display;o.focus=document.activeElement.id;o.role=d.getAttribute("role");o.modal=d.getAttribute("aria-modal");o.title=document.getElementById("help-title").textContent.length>0;document.dispatchEvent(new KeyboardEvent("keydown",{key:"Escape",bubbles:true}));o.closed=d.hidden;o.disp2=getComputedStyle(d).display;o.focus2=document.activeElement.id;document.getElementById("btn-rules").click();o.open2=!d.hidden;o.focus3=document.activeElement.id;document.getElementById("btn-help-close").click();o.closed2=d.hidden;o.focus4=document.activeElement.id;return o;})())'));
  check('T2 帮助弹窗：打开焦点进关闭按钮/再按关闭；Esc 与关闭按钮都把焦点还给触发按钮；hidden 真正隐藏', h1.open === true && h1.disp === 'flex' && h1.focus === 'btn-help-close' && h1.role === 'dialog' && h1.modal === 'true' && h1.title === true && h1.closed === true && h1.disp2 === 'none' && h1.focus2 === 'btn-help' && h1.open2 === true && h1.focus3 === 'btn-help-close' && h1.closed2 === true && h1.focus4 === 'btn-rules', JSON.stringify(h1));

  // ---------- T3 深浅主题 ----------
  const th = JSON.parse(await ev('JSON.stringify((function(){var b=document.getElementById("btn-theme");var cs=function(){return getComputedStyle(document.documentElement)};var o={};o.t=document.documentElement.getAttribute("data-theme");o.bg=cs().getPropertyValue("--c-bg").trim();o.ac=cs().getPropertyValue("--c-accent").trim();b.click();o.t1=document.documentElement.getAttribute("data-theme");o.bg1=cs().getPropertyValue("--c-bg").trim();o.ac1=cs().getPropertyValue("--c-accent").trim();o.p1=b.getAttribute("aria-pressed");o.x1=b.textContent;o.l1=b.getAttribute("aria-label");b.click();o.t2=document.documentElement.getAttribute("data-theme");o.bg2=cs().getPropertyValue("--c-bg").trim();o.ac2=cs().getPropertyValue("--c-accent").trim();o.p2=b.getAttribute("aria-pressed");o.x2=b.textContent;o.l2=b.getAttribute("aria-label");return o;})())'));
  check('T3 深浅主题：#070b1c/#ff7a59 ↔ #f7f4fb/#c13b20，aria-pressed/文字/aria-label 同步', th.t === 'dark' && th.bg === '#070b1c' && th.ac === '#ff7a59' && th.t1 === 'light' && th.bg1 === '#f7f4fb' && th.ac1 === '#c13b20' && th.p1 === 'false' && th.x1 === '深色' && th.l1 === '切换到深色主题' && th.t2 === 'dark' && th.bg2 === '#070b1c' && th.ac2 === '#ff7a59' && th.p2 === 'true' && th.x2 === '浅色' && th.l2 === '切换到浅色主题', JSON.stringify(th).slice(0, 240));

  await sleep(350);
  await snap(path.join(SHOTS, 'e2e-01-home.png'));
  check('S1 桌面首屏截图（深色默认）', fs.statSync(path.join(SHOTS, 'e2e-01-home.png')).size > 20000, fs.statSync(path.join(SHOTS, 'e2e-01-home.png')).size + 'B');

  // ---------- T4 12 个预设 ----------
  const t4 = JSON.parse(await ev('JSON.stringify((function(){var btns=[].slice.call(document.querySelectorAll("#preset-list [data-scene]"));var rows=btns.map(function(b){b.click();var pressed=[].slice.call(document.querySelectorAll("#preset-list [data-scene]")).filter(function(x){return x.getAttribute("aria-pressed")==="true"}).map(function(x){return x.getAttribute("data-scene")});return {id:b.getAttribute("data-scene"),name:document.getElementById("scene-name").textContent,stat:document.getElementById("stat-scene").textContent,circles:document.querySelectorAll("#particle-layer circle").length,statCount:document.getElementById("stat-count").textContent,frames:document.getElementById("stat-frames").textContent,desc:document.getElementById("scene-desc").textContent.length,pressed:pressed.join(",")};});btns[0].click();return {n:btns.length,rows:rows,after:{name:document.getElementById("scene-name").textContent,circles:document.querySelectorAll("#particle-layer circle").length,count:document.getElementById("stat-count").textContent,frames:document.getElementById("stat-frames").textContent,status:document.getElementById("status-line").textContent}};})())'));
  const expIds = ['s01','s02','s03','s04','s05','s06','s07','s08','s09','s10','s11','s12'];
  const expNames = ['萤火夜航','流星坠落','节拍喷泉','星环轨道','涟漪回声','极光绸带','樱花飘落','金粉旋涡','霓虹爆点','深海气泡','纸屑庆典','星尘微风'];
  const expCounts = [60,80,100,90,70,120,70,80,60,50,90,140];
  const t4ok = t4.n === 12 && t4.rows.length === 12 && t4.rows.every((r, i) => r.id === expIds[i] && r.name === expNames[i] && r.stat === expNames[i] && r.circles === expCounts[i] && r.statCount === String(expCounts[i]) && r.frames === '0' && r.desc > 4 && r.pressed === expIds[i]);
  check('T4 12 个预设逐一点击：名称/统计/粒子数 60,80,100,90,70,120,70,80,60,50,90,140/aria-pressed 唯一/帧计数归 0', t4ok && t4.after.name === '萤火夜航' && t4.after.circles === 60 && t4.after.count === '60' && t4.after.frames === '0' && /当前预设：萤火夜航/.test(t4.after.status), JSON.stringify(t4.rows.map((r) => r.circles)).slice(0, 120) + ' after=' + JSON.stringify(t4.after).slice(0, 100));

  // ---------- T5 上一个 / 下一个 循环 ----------
  const t5 = JSON.parse(await ev('JSON.stringify((function(){var o={};function s(){return {name:document.getElementById("scene-name").textContent,circles:document.querySelectorAll("#particle-layer circle").length,pressed:[].slice.call(document.querySelectorAll("#preset-list [aria-pressed=true]")).map(function(x){return x.getAttribute("data-scene")}).join(","),stat:document.getElementById("stat-scene").textContent}}document.getElementById("btn-prev").click();o.p1=s();document.getElementById("btn-next").click();o.p2=s();document.getElementById("btn-next").click();o.p3=s();document.getElementById("btn-prev").click();o.p4=s();return o;})())'));
  check('T5 上一个/下一个：s01 上一个→s12 星尘微风(140)，下一个→s01；s01 下一个→s02 流星坠落(80)', t5.p1.name === '星尘微风' && t5.p1.circles === 140 && t5.p1.pressed === 's12' && t5.p1.stat === '星尘微风' && t5.p2.name === '萤火夜航' && t5.p2.circles === 60 && t5.p2.pressed === 's01' && t5.p3.name === '流星坠落' && t5.p3.circles === 80 && t5.p3.pressed === 's02' && t5.p4.name === '萤火夜航' && t5.p4.circles === 60, JSON.stringify(t5).slice(0, 220));

  // ---------- T6 暂停/恢复 + 统计 6 项初值 ----------
  const t6a = JSON.parse(await ev('JSON.stringify((function(){var o={};document.getElementById("btn-play").click();o.text=document.getElementById("btn-play").textContent;o.pressed=document.getElementById("btn-play").getAttribute("aria-pressed");o.pausedCls=document.getElementById("stage-paused").getAttribute("class");o.status=document.getElementById("status-line").textContent;document.getElementById("btn-reset").click();o.count=document.getElementById("stat-count").textContent;o.scene=document.getElementById("stat-scene").textContent;o.speed=document.getElementById("stat-speed").textContent;o.kinetic=document.getElementById("stat-kinetic").textContent;o.fps=document.getElementById("stat-fps").textContent;o.frames=document.getElementById("stat-frames").textContent;o.stats=document.querySelectorAll(".stats-grid .stat").length;o.ids=["stat-count","stat-scene","stat-speed","stat-kinetic","stat-fps","stat-frames"].filter(function(id){return !!document.getElementById(id)}).length;return o;})())'));
  check('T6 暂停：按钮文字/aria-pressed/暂停徽章/状态行同步；重置后统计初值 60 · 萤火夜航 · 0.80 · 7.46 · FPS 0 · 帧 0', t6a.text === '开始展演' && t6a.pressed === 'false' && !/is-hidden/.test(t6a.pausedCls) && /已暂停/.test(t6a.status) && /当前预设：萤火夜航/.test(t6a.status) && /粒子 60 颗/.test(t6a.status) && t6a.count === '60' && t6a.scene === '萤火夜航' && t6a.speed === '0.80' && t6a.kinetic === '7.46' && t6a.fps === '0' && t6a.frames === '0' && t6a.stats === 6 && t6a.ids === 6, JSON.stringify(t6a).slice(0, 240));
  await sleep(350);
  const f6b = await frames();
  check('T6b 暂停 350ms 后帧计数仍为 0（不推进）', f6b === 0, 'frames=' + f6b);
  const t6c = JSON.parse(await ev('JSON.stringify((function(){var o={};document.getElementById("btn-play").click();o.text=document.getElementById("btn-play").textContent;o.pressed=document.getElementById("btn-play").getAttribute("aria-pressed");o.pausedCls=document.getElementById("stage-paused").getAttribute("class");o.status=document.getElementById("status-line").textContent;return o;})())'));
  await sleep(500);
  const f6d = await frames();
  check('T6c 恢复展演：按钮回到 暂停展演/aria-pressed true/徽章 is-hidden/状态行 运行中，帧计数开始增长', t6c.text === '暂停展演' && t6c.pressed === 'true' && /is-hidden/.test(t6c.pausedCls) && /运行中/.test(t6c.status) && f6d > 0, 'frames=' + f6d + ' ' + JSON.stringify(t6c).slice(0, 120));

  // ---------- T7 运行推进 / 暂停冻结 / FPS ----------
  const f7a = await frames(); await sleep(320); const f7b = await frames();
  const t7 = JSON.parse(await ev('JSON.stringify((function(){var o={};document.getElementById("btn-play").click();o.f=Number(document.getElementById("stat-frames").textContent);o.fps=document.getElementById("stat-fps").textContent;return o;})())'));
  await sleep(380);
  const f7c = await frames();
  const t7d = JSON.parse(await ev('JSON.stringify((function(){var o={};o.fps=document.getElementById("stat-fps").textContent;o.status=document.getElementById("status-line").textContent;document.getElementById("btn-play").click();return o;})())'));
  check('T7 运行中帧计数持续增长；暂停后冻结且 FPS 归 0；状态行显示已暂停', f7b > f7a && f7c === t7.f && t7.fps === '0' && t7d.fps === '0' && /已暂停/.test(t7d.status), 'a=' + f7a + ' b=' + f7b + ' pauseF=' + t7.f + ' after380=' + f7c + ' fps=' + t7.fps);

  // ---------- T8 重置（按钮 + R 键）归种归帧 ----------
  const t8 = JSON.parse(await ev('JSON.stringify((function(){var o={};var set=function(id,v){var e=document.getElementById(id);e.value=String(v);e.dispatchEvent(new Event("input",{bubbles:true}));};set("ctl-count",140);set("ctl-size",2);set("ctl-speed",1.5);set("ctl-wind",0.2);set("ctl-gravity",0.3);set("ctl-drag",0.92);o.dirty={c:document.getElementById("ctl-count").value,s:document.getElementById("out-size").textContent};document.getElementById("btn-reset2").click();o.c=document.getElementById("ctl-count").value;o.oc=document.getElementById("out-count").textContent;o.s=document.getElementById("ctl-speed").value;o.os=document.getElementById("out-speed").textContent;o.w=document.getElementById("out-wind").textContent;o.g=document.getElementById("out-gravity").textContent;o.z=document.getElementById("out-size").textContent;o.sc=document.querySelectorAll("#particle-layer circle").length;o.count=document.getElementById("stat-count").textContent;o.frames=document.getElementById("stat-frames").textContent;o.kinetic=document.getElementById("stat-kinetic").textContent;o.speed=document.getElementById("stat-speed").textContent;o.note=document.getElementById("note-count").textContent;return o;})())'));
  await sleep(320);
  const t8b = JSON.parse(await ev('JSON.stringify((function(){var o={};o.before=Number(document.getElementById("stat-frames").textContent);document.dispatchEvent(new KeyboardEvent("keydown",{key:"r",code:"KeyR",bubbles:true}));o.frames=document.getElementById("stat-frames").textContent;o.kinetic=document.getElementById("stat-kinetic").textContent;o.speed=document.getElementById("stat-speed").textContent;o.count=document.getElementById("stat-count").textContent;return o;})())'));
  check('T8 恢复默认/重置：滑块与粒子回到 s01 默认（60 颗、1.00×、大小 1.0×、风力 0.00、重力 0.00），帧计数归 0、动能 7.46、速度 0.80', t8.s === '1' && t8.os === '1.00×' && t8.w === '0.00' && t8.g === '0.00' && t8.z === '1.0×' && t8.sc === 60 && t8.count === '60' && t8.frames === '0' && t8.kinetic === '7.46' && t8.speed === '0.80' && /固定种子/.test(t8.note), JSON.stringify(t8).slice(0, 240));
  check('T8b R 键重置：运行中按 R → 帧计数 0、动能 7.46、速度 0.80、粒子 60', t8b.before > 5 && t8b.frames === '0' && t8b.kinetic === '7.46' && t8b.speed === '0.80' && t8b.count === '60', JSON.stringify(t8b));

  // ---------- T9 滑块属性 ----------
  const t9 = JSON.parse(await ev('JSON.stringify(["ctl-count","ctl-speed","ctl-wind","ctl-gravity","ctl-drag","ctl-size"].map(function(id){var e=document.getElementById(id);return [id,e.getAttribute("min"),e.getAttribute("max"),e.getAttribute("step"),e.type].join("|")}))'));
  check('T9 六个滑块 min/max/step：count 20–300/10、speed 0.25–2.5/0.25、wind −0.3–0.3/0.05、gravity −0.4–0.6/0.05、drag 0.9–1/0.01、size 0.5–2/0.1', t9.join(',') === 'ctl-count|20|300|10|range,ctl-speed|0.25|2.5|0.25|range,ctl-wind|-0.3|0.3|0.05|range,ctl-gravity|-0.4|0.6|0.05|range,ctl-drag|0.9|1|0.01|range,ctl-size|0.5|2|0.1|range', t9.join(','));

  // ---------- T10 粒子数量滑块 ----------
  const t10a = JSON.parse(await ev('JSON.stringify((function(){var o={};var set=function(v){var e=document.getElementById("ctl-count");e.value=String(v);e.dispatchEvent(new Event("input",{bubbles:true}));};set(120);o.out=document.getElementById("out-count").textContent;o.count=document.getElementById("stat-count").textContent;o.circles=document.querySelectorAll("#particle-layer circle").length;o.frames=document.getElementById("stat-frames").textContent;o.note=document.getElementById("note-count").textContent;return o;})())'));
  await sleep(280);
  const t10b = JSON.parse(await ev('JSON.stringify((function(){var o={};o.framesAfter=Number(document.getElementById("stat-frames").textContent);var e=document.getElementById("ctl-count");e.value="20";e.dispatchEvent(new Event("input",{bubbles:true}));o.out=document.getElementById("out-count").textContent;o.count=document.getElementById("stat-count").textContent;o.circles=document.querySelectorAll("#particle-layer circle").length;o.frames=document.getElementById("stat-frames").textContent;o.note=document.getElementById("note-count").textContent;o.kinetic=document.getElementById("stat-kinetic").textContent;e.value="300";e.dispatchEvent(new Event("input",{bubbles:true}));o.out2=document.getElementById("out-count").textContent;o.count2=document.getElementById("stat-count").textContent;o.circles2=document.querySelectorAll("#particle-layer circle").length;o.note2=document.getElementById("note-count").textContent;o.frames2=document.getElementById("stat-frames").textContent;e.value="60";e.dispatchEvent(new Event("input",{bubbles:true}));return o;})())'));
  check('T10 粒子数量滑块：120 → 输出/统计/圆点 120 且帧计数归 0 后继续推进；20 显示最小提示且帧归 0；300 → 300 颗且提示恢复', t10a.out === '120' && t10a.count === '120' && t10a.circles === 120 && t10a.frames === '0' && !/最小/.test(t10a.note) && t10b.framesAfter > 0 && t10b.out === '20' && t10b.count === '20' && t10b.circles === 20 && t10b.frames === '0' && /已到最小粒子数 20/.test(t10b.note) && t10b.out2 === '300' && t10b.count2 === '300' && t10b.circles2 === 300 && !/最小/.test(t10b.note2) && t10b.frames2 === '0', JSON.stringify(t10a).slice(0, 120) + ' | ' + JSON.stringify(t10b).slice(0, 170));

  // ---------- T11 其他滑块：输出格式、不重置帧计数、大小倍率影响动能 ----------
  const t11a = JSON.parse(await ev('JSON.stringify((function(){var o={};document.getElementById("btn-play").click();document.getElementById("btn-reset").click();o.k0=document.getElementById("stat-kinetic").textContent;var e=document.getElementById("ctl-size");e.value="2";e.dispatchEvent(new Event("input",{bubbles:true}));o.out=document.getElementById("out-size").textContent;o.k1=document.getElementById("stat-kinetic").textContent;o.r=document.querySelectorAll("#particle-layer circle")[0];return o;})())'));
  const ratio11 = Number(t11a.k1) / Number(t11a.k0);
  const t11b = JSON.parse(await ev('JSON.stringify((function(){var o={};document.getElementById("btn-play").click();document.getElementById("btn-reset").click();return o;})())'));
  await sleep(420);
  const t11c = JSON.parse(await ev('JSON.stringify((function(){var o={};var f=function(){return Number(document.getElementById("stat-frames").textContent)};var set=function(id,v){var e=document.getElementById(id);e.value=String(v);e.dispatchEvent(new Event("input",{bubbles:true}));};o.f0=f();set("ctl-speed",1.5);set("ctl-wind",0.1);set("ctl-gravity",0.2);set("ctl-drag",0.95);set("ctl-size",1.5);o.f1=f();o.os=document.getElementById("out-speed").textContent;o.ow=document.getElementById("out-wind").textContent;o.og=document.getElementById("out-gravity").textContent;o.od=document.getElementById("out-drag").textContent;o.oz=document.getElementById("out-size").textContent;o.circles=document.querySelectorAll("#particle-layer circle").length;set("ctl-wind",-0.2);o.ow2=document.getElementById("out-wind").textContent;o.f2=f();return o;})())'));
  await sleep(260);
  const f11d = await frames();
  check('T11 大小倍率 2 → 输出 2.0×、总动能线性翻倍（≈2.00×）；其余滑块输出 1.50×/0.10/0.20/0.95/1.5×/−0.20 且不重置帧计数', t11a.out === '2.0×' && Math.abs(ratio11 - 2) < 0.01 && t11c.os === '1.50×' && t11c.ow === '0.10' && t11c.og === '0.20' && t11c.od === '0.95' && t11c.oz === '1.5×' && t11c.ow2 === '-0.20' && t11c.f0 > 5 && t11c.f1 >= t11c.f0 && t11c.f2 >= t11c.f1 && f11d > t11c.f2 && t11c.circles === 60, 'k0=' + t11a.k0 + ' k1=' + t11a.k1 + ' ratio=' + ratio11.toFixed(3) + ' f0=' + t11c.f0 + ' f1=' + t11c.f1 + ' f2=' + t11c.f2 + ' fLater=' + f11d);

  // ---------- T12 点击 / 拖动舞台爆发 ----------
  await ev('document.getElementById("btn-reset").click()');
  await sleep(120);
  const t12a = JSON.parse(await ev('JSON.stringify((function(){var svg=document.getElementById("stage-svg");var r=svg.getBoundingClientRect();var o={rect:[Math.round(r.left),Math.round(r.top),Math.round(r.width),Math.round(r.height)]};function pe(type,x,y,buttons){svg.dispatchEvent(new PointerEvent(type,{clientX:x,clientY:y,bubbles:true,pointerId:1,isPrimary:true,button:0,buttons:buttons}));}var cx=r.left+r.width*0.5,cy=r.top+r.height*0.5;pe("pointerdown",cx,cy,1);o.count=document.getElementById("stat-count").textContent;o.circles=document.querySelectorAll("#particle-layer circle").length;pe("pointermove",cx+40,cy+20,1);o.count2=document.getElementById("stat-count").textContent;o.circles2=document.querySelectorAll("#particle-layer circle").length;pe("pointerup",cx+40,cy+20,0);pe("pointermove",cx+80,cy+40,0);o.count3=document.getElementById("stat-count").textContent;return o;})())'));
  await sleep(2600);
  const t12b = JSON.parse(await ev('JSON.stringify({count:document.getElementById("stat-count").textContent,circles:document.querySelectorAll("#particle-layer circle").length,kinds:[].slice.call(document.querySelectorAll("#particle-layer circle")).filter(function(c){return /p-c/.test(c.getAttribute("class"))}).length})'));
  check('T12 点击舞台爆发：60→84；拖动 pointermove（buttons>0）再 +24 → 108；松开后移动不再增加；约 80 tick 后爆发粒子全部消散回到 60', t12a.count === '84' && t12a.circles === 84 && t12a.count2 === '108' && t12a.circles2 === 108 && t12a.count3 === '108' && t12b.count === '60' && t12b.circles === 60 && t12b.kinds === 60, JSON.stringify(t12a).slice(0, 160) + ' | ' + JSON.stringify(t12b));

  // ---------- T13 键盘：空格 / H / Esc / R ----------
  const t13 = JSON.parse(await ev('JSON.stringify((function(){var o={};var key=function(k,c){document.dispatchEvent(new KeyboardEvent("keydown",{key:k,code:c,bubbles:true}));};document.getElementById("btn-reset").click();key(" ","Space");o.p1=document.getElementById("btn-play").textContent;o.s1=/已暂停/.test(document.getElementById("status-line").textContent);key(" ","Space");o.p2=document.getElementById("btn-play").textContent;o.s2=/运行中/.test(document.getElementById("status-line").textContent);document.getElementById("btn-next").focus();key("h","KeyH");o.open=!document.getElementById("help-dialog").hidden;o.focus=document.activeElement.id;key("Escape","Escape");o.closed=document.getElementById("help-dialog").hidden;o.focus2=document.activeElement.id;return o;})())'));
  await sleep(300);
  const t13b = JSON.parse(await ev('JSON.stringify((function(){var o={};o.before=Number(document.getElementById("stat-frames").textContent);document.dispatchEvent(new KeyboardEvent("keydown",{key:"R",code:"KeyR",bubbles:true}));o.frames=document.getElementById("stat-frames").textContent;return o;})())'));
  check('T13 键盘：空格切换运行/暂停；H 打开帮助且焦点进关闭按钮；Esc 关闭并把焦点还给原按钮；R 重置帧计数', t13.p1 === '开始展演' && t13.s1 === true && t13.p2 === '暂停展演' && t13.s2 === true && t13.open === true && t13.focus === 'btn-help-close' && t13.closed === true && t13.focus2 === 'btn-next' && t13b.before > 3 && t13b.frames === '0', JSON.stringify(t13) + ' | ' + JSON.stringify(t13b));

  // ---------- S2 浅色 + 节拍喷泉 + 点击爆发 ----------
  await ev('(function(){document.getElementById("btn-theme").click();document.querySelector(\'#preset-list [data-scene="s03"]\').click();})()');
  await sleep(650);
  const s2info = JSON.parse(await ev('JSON.stringify((function(){var svg=document.getElementById("stage-svg");var r=svg.getBoundingClientRect();svg.dispatchEvent(new PointerEvent("pointerdown",{clientX:r.left+r.width*0.46,clientY:r.top+r.height*0.52,bubbles:true,pointerId:1,isPrimary:true,button:0,buttons:1}));svg.dispatchEvent(new PointerEvent("pointerup",{clientX:r.left+r.width*0.46,clientY:r.top+r.height*0.52,bubbles:true,pointerId:1,isPrimary:true,button:0,buttons:0}));return {theme:document.documentElement.getAttribute("data-theme"),name:document.getElementById("scene-name").textContent,count:document.getElementById("stat-count").textContent};})())'));
  await sleep(280);
  await snap(path.join(SHOTS, 'e2e-02-burst-light.png'));
  check('S2 浅色主题 + 节拍喷泉 + 点击爆发截图（粒子 124 颗）', s2info.theme === 'light' && s2info.name === '节拍喷泉' && s2info.count === '124' && fs.statSync(path.join(SHOTS, 'e2e-02-burst-light.png')).size > 20000, s2info.count + ' ' + fs.statSync(path.join(SHOTS, 'e2e-02-burst-light.png')).size + 'B');

  // ---------- S3 深色 + 星环轨道 + 暂停 ----------
  await ev('(function(){document.getElementById("btn-theme").click();document.querySelector(\'#preset-list [data-scene="s04"]\').click();})()');
  await sleep(500);
  await ev('document.getElementById("btn-play").click()');
  await sleep(350);
  const s3info = JSON.parse(await ev('JSON.stringify({theme:document.documentElement.getAttribute("data-theme"),name:document.getElementById("scene-name").textContent,count:document.getElementById("stat-count").textContent,play:document.getElementById("btn-play").textContent,pausedCls:document.getElementById("stage-paused").getAttribute("class"),frames:document.getElementById("stat-frames").textContent})'));
  await snap(path.join(SHOTS, 'e2e-03-paused-orbit.png'));
  check('S3 深色 + 星环轨道(90 颗) + 暂停徽章截图', s3info.theme === 'dark' && s3info.name === '星环轨道' && s3info.count === '90' && s3info.play === '开始展演' && !/is-hidden/.test(s3info.pausedCls) && fs.statSync(path.join(SHOTS, 'e2e-03-paused-orbit.png')).size > 20000, JSON.stringify(s3info) + ' ' + fs.statSync(path.join(SHOTS, 'e2e-03-paused-orbit.png')).size + 'B');
  await ev('document.getElementById("btn-play").click()');

  // ---------- T14 手机 390×844 ----------
  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  await load();
  const t14 = JSON.parse(await ev('JSON.stringify((function(){var h=function(id){return Math.round(document.getElementById(id).getBoundingClientRect().height)};var presets=[].slice.call(document.querySelectorAll(".preset-btn"));var rng=[].slice.call(document.querySelectorAll(\'input[type="range"]\')).map(function(e){return Math.round(e.getBoundingClientRect().height)});var svg=document.getElementById("stage-svg").getBoundingClientRect();return {sw:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth,bsw:document.body.scrollWidth,theme:document.documentElement.getAttribute("data-theme"),scene:document.getElementById("scene-name").textContent,circles:document.querySelectorAll("#particle-layer circle").length,play:h("btn-play"),reset:h("btn-reset"),rules:h("btn-rules"),help:h("btn-help"),themeH:h("btn-theme"),prev:h("btn-prev"),next:h("btn-next"),presetMin:Math.min.apply(null,presets.map(function(e){return Math.round(e.getBoundingClientRect().height)})),presetN:presets.length,rngMin:Math.min.apply(null,rng),rngN:rng.length,svgW:Math.round(svg.width),svgL:Math.round(svg.left),svgR:Math.round(svg.right)};})())'));
  check('T14 手机 390×844：无横向滚动（scrollWidth=clientWidth=390）；按钮/预设/滑块触控高度均 ≥44px；舞台不超出视口；默认深色 s01 60 颗', t14.sw === 390 && t14.cw === 390 && t14.bsw <= 390 && t14.theme === 'dark' && t14.scene === '萤火夜航' && t14.circles === 60 && t14.play >= 44 && t14.reset >= 44 && t14.rules >= 44 && t14.help >= 44 && t14.themeH >= 44 && t14.prev >= 44 && t14.next >= 44 && t14.presetN === 12 && t14.presetMin >= 44 && t14.rngN === 6 && t14.rngMin >= 44 && t14.svgL >= 0 && t14.svgR <= 390 && t14.svgW > 200, JSON.stringify(t14).slice(0, 250));
  await ev('window.scrollTo(0,0)'); await sleep(300);
  await snap(path.join(SHOTS, 'e2e-04-mobile.png'));
  check('S4 手机首屏截图', fs.statSync(path.join(SHOTS, 'e2e-04-mobile.png')).size > 12000, fs.statSync(path.join(SHOTS, 'e2e-04-mobile.png')).size + 'B');
  const t14b = JSON.parse(await ev('JSON.stringify((function(){var o={};document.getElementById("btn-help").click();var d=document.getElementById("help-dialog");var r=d.querySelector(".dialog-card").getBoundingClientRect();o.open=!d.hidden;o.disp=getComputedStyle(d).display;o.w=Math.round(r.width);o.h=Math.round(r.height);o.top=Math.round(r.top);o.focus=document.activeElement.id;o.sw=document.documentElement.scrollWidth;document.dispatchEvent(new KeyboardEvent("keydown",{key:"Escape",bubbles:true}));o.closed=d.hidden;o.disp2=getComputedStyle(d).display;return o;})())'));
  check('T14b 手机端帮助弹窗：打开可见、卡片宽 ≤390 且完整落在视口高度内、焦点进关闭按钮、Esc 后 display none', t14b.open === true && t14b.disp === 'flex' && t14b.w <= 390 && t14b.h <= 844 && t14b.top >= 0 && t14b.focus === 'btn-help-close' && t14b.closed === true && t14b.disp2 === 'none', JSON.stringify(t14b));

  // ---------- T15 reduced-motion ----------
  await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  await load();
  const t15 = JSON.parse(await ev('JSON.stringify((function(){var o={};o.status=document.getElementById("status-line").textContent;o.play=document.getElementById("btn-play").textContent;o.pressed=document.getElementById("btn-play").getAttribute("aria-pressed");o.pausedCls=document.getElementById("stage-paused").getAttribute("class");o.frames=document.getElementById("stat-frames").textContent;o.fps=document.getElementById("stat-fps").textContent;return o;})())'));
  await sleep(350);
  const f15 = await frames();
  const t15b = JSON.parse(await ev('JSON.stringify((function(){var o={};document.dispatchEvent(new KeyboardEvent("keydown",{key:" ",code:"Space",bubbles:true}));o.play=document.getElementById("btn-play").textContent;o.pressed=document.getElementById("btn-play").getAttribute("aria-pressed");o.pausedCls=document.getElementById("stage-paused").getAttribute("class");o.status=document.getElementById("status-line").textContent;return o;})())'));
  await sleep(420);
  const f15b = await frames();
  check('T15 prefers-reduced-motion：载入即暂停（按钮 开始展演/aria-pressed false/徽章可见/状态行含 减少动态效果/帧计数 0 不推进），按空格后开始展演', /减少动态效果/.test(t15.status) && t15.play === '开始展演' && t15.pressed === 'false' && !/is-hidden/.test(t15.pausedCls) && t15.frames === '0' && t15.fps === '0' && f15 === 0 && t15b.play === '暂停展演' && t15b.pressed === 'true' && /is-hidden/.test(t15b.pausedCls) && /运行中/.test(t15b.status) && f15b > 0, JSON.stringify(t15).slice(0, 160) + ' framesAfter=' + f15 + ' afterSpace=' + f15b);
  await send('Emulation.setEmulatedMedia', { features: [] });
  await load();
  const t15c = JSON.parse(await ev('JSON.stringify({theme:document.documentElement.getAttribute("data-theme"),play:document.getElementById("btn-play").textContent,status:document.getElementById("status-line").textContent,local:localStorage.length,session:sessionStorage.length})'));
  check('T15b 常规偏好刷新后恢复默认：深色、运行中（不写任何存储）', t15c.theme === 'dark' && t15c.play === '暂停展演' && /运行中/.test(t15c.status) && t15c.local === 0 && t15c.session === 0, JSON.stringify(t15c));

  // ---------- T16 纯静态（无外部请求、无外部资源）----------
  const ext = net.filter((u) => !u.startsWith('file:') && !u.startsWith('data:'));
  const files = net.filter((u) => u.startsWith('file:')).map((u) => u.split('/').pop().split('?')[0]);
  const allow = ['index.html', 'styles.css', 'app.js'];
  check('T16 纯静态：全程只请求本目录 index.html / styles.css / app.js，无任何 http(s) 外部请求', ext.length === 0 && files.length >= 3 && files.every((f) => allow.indexOf(f) >= 0) && allow.every((a) => files.indexOf(a) >= 0), 'net=' + net.length + ' ext=' + ext.length + ' files=' + Array.from(new Set(files)).join(','));

  // ---------- T17 控制台零报错 ----------
  check('T17 控制台零报错（Log error / exception / console.error 均 0）', logs.length === 0, logs.slice(0, 4).join(' || '));
} catch (e) {
  console.log('ERROR ' + (e && e.stack ? e.stack.split('\n').slice(0, 3).join(' | ') : e));
  results.push({ name: 'exception', ok: false });
} finally {
  const pass = results.filter((r) => r.ok).length;
  console.log('SUMMARY ' + pass + '/' + results.length + ' PASS | consoleErrors=' + logs.length);
  try { ws && ws.close(); } catch (e) {}
  try { spawnSync('taskkill', ['/PID', String(proc.pid), '/T', '/F'], { stdio: 'ignore' }); } catch (e) {}
  await sleep(400);
  process.exit(pass === results.length && results.length > 0 ? 0 : 1);
}