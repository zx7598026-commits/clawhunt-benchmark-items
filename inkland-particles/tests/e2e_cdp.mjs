/* 墨岭 · 粒子山水台 —— 端到端验收（CDP 驱动无头 Chrome，零依赖，Node 22+）
   用法：node tests/e2e_cdp.mjs [indexHtml 路径]
   覆盖：真实 WebGL 渲染与读数、播放/暂停/重播、形态/色板/档位切换与 aria-live、滑杆、笔触模式、自转、
         真实鼠标拖动环绕 + 滚轮缩放 + 悬停笔触、相机复位、键盘、帮助弹窗、手机 390 布局、reduced-motion、WebGL 禁用降级。 */
import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const INDEX = process.argv[2] ? path.resolve(process.argv[2]) : path.resolve(HERE, "..", "inkland", "index.html");
const URL = pathToFileURL(INDEX).href;
const CHROME = process.env.CHROME_PATH || "C:/Program Files/Google/Chrome/Application/chrome.exe";
const sleep = ms => new Promise(r => setTimeout(r, ms));
let pass = 0, fail = 0; const fails = [];
function ok(name, cond, detail) { if (cond) { pass++; console.log("ok   " + name); } else { fail++; fails.push(name + (detail ? " → " + String(detail).slice(0, 200) : "")); console.log("FAIL " + name + (detail ? " → " + String(detail).slice(0, 200) : "")); } }

async function launch(extraArgs, initScript) {
  const PORT = 9700 + Number(process.hrtime.bigint() % 200n);
  const udd = fs.mkdtempSync(path.join(os.tmpdir(), "ink_e2e_"));
  const chrome = spawn(CHROME, ["--headless=new", "--hide-scrollbars", "--no-first-run", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--remote-debugging-port=" + PORT, "--user-data-dir=" + udd, ...extraArgs, "about:blank"], { stdio: "ignore" });
  let target = null;
  for (let i = 0; i < 80 && !target; i++) {
    try { const list = await (await fetch("http://127.0.0.1:" + PORT + "/json/list")).json(); target = list.find(x => x.type === "page" && x.webSocketDebuggerUrl); } catch (e) {}
    if (!target) await sleep(250);
  }
  if (!target) throw new Error("CDP target not ready");
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  let seq = 0; const pending = new Map(); const events = []; const errors = [];
  ws.onmessage = ev => {
    const m = JSON.parse(ev.data);
    if (m.id && pending.has(m.id)) { const p = pending.get(m.id); pending.delete(m.id); m.error ? p.rej(new Error(JSON.stringify(m.error))) : p.res(m.result); return; }
    if (m.method === "Runtime.exceptionThrown") errors.push("EXC " + JSON.stringify(m.params.exceptionDetails).slice(0, 300));
    if (m.method === "Runtime.consoleAPICalled" && m.params.type === "error") errors.push("ERR " + (m.params.args || []).map(a => a.value != null ? String(a.value) : (a.description || "")).join(" ").slice(0, 240));
    if (m.method) events.push(m.method);
  };
  const send = (method, params = {}) => new Promise((res, rej) => { const id = ++seq; pending.set(id, { res, rej }); ws.send(JSON.stringify({ id, method, params })); });
  await send("Page.enable"); await send("Runtime.enable");
  if (initScript) await send("Page.addScriptToEvaluateOnNewDocument", { source: initScript });
  const evaluate = async expr => { const r = await send("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error("eval: " + JSON.stringify(r.exceptionDetails).slice(0, 200)); return r.result ? r.result.value : undefined; };
  const goto = async (w, h, caf) => { events.length = 0; errors.length = 0; await send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: caf || 1, mobile: w < 500 }); await send("Page.navigate", { url: URL }); for (let i = 0; i < 80 && !events.includes("Page.loadEventFired"); i++) await sleep(100); };
  const mouse = (type, x, y, o) => send("Input.dispatchMouseEvent", { type, x, y, button: "left", buttons: type === "mouseMoved" && !o ? 0 : 1, clickCount: 1, ...(o || {}) });
  const key = async (k, code, keyCode) => { await send("Input.dispatchKeyEvent", { type: "keyDown", key: k, code, windowsVirtualKeyCode: keyCode, nativeVirtualKeyCode: keyCode }); await send("Input.dispatchKeyEvent", { type: "keyUp", key: k, code, windowsVirtualKeyCode: keyCode, nativeVirtualKeyCode: keyCode }); };
  const click = async id => { await evaluate("document.getElementById('" + id + "').scrollIntoView({block:'center'}); 1"); await sleep(60); const r = await evaluate("(()=>{const e=document.getElementById('" + id + "');const b=e.getBoundingClientRect();return {x:b.left+b.width/2,y:b.top+b.height/2,w:b.width,h:b.height};})()"); await mouse("mousePressed", r.x, r.y, { buttons: 1 }); await mouse("mouseReleased", r.x, r.y, { buttons: 0 }); await sleep(220); return r; };
  const close = async () => { try { await send("Browser.close"); } catch (e) {} ws.close(); await sleep(300); try { chrome.kill(); } catch (e) {} };
  return { send, evaluate, goto, mouse, key, click, close, errors, events };
}
const T = id => "document.getElementById('" + id + "')";
const txt = id => "document.getElementById('" + id + "').textContent.trim()";

console.log("== A. 桌面 1440×900 真实渲染与交互（index: " + INDEX + "）");
const A = await launch([]);
await A.goto(1440, 900, 1);
await sleep(3200);
const st0 = await A.evaluate("(()=>{const t=id=>document.getElementById(id);return {status:t('status-line').textContent,fps:t('fps').textContent,count:t('particle-count').textContent,shape:t('cur-shape').textContent,pal:t('cur-palette').textContent,beat:t('cur-beat').textContent,fbHidden:t('gl-fallback').hidden,cw:t('gl').width,ch:t('gl').height,sw:document.documentElement.scrollWidth,iw:innerWidth};})()");
ok("WebGL 真实渲染：画布非空、gl-fallback 隐藏", st0.fbHidden === true && st0.cw > 800 && st0.ch > 500, JSON.stringify(st0));
ok("默认读数：12000 颗 / 远山叠嶂 / 墨色 / 节拍 1", st0.count === "12000" && st0.shape === "远山叠嶂" && st0.pal === "墨色" && /^1 \/ 9$/.test(st0.beat), JSON.stringify([st0.count, st0.shape, st0.pal, st0.beat]));
ok("FPS 读数在运行（含 fps 字样）", /\d+ fps/.test(st0.fps), st0.fps);
ok("1440 无横向滚动", st0.sw <= st0.iw, st0.sw + " vs " + st0.iw);
// 播放 / 暂停冻结
const s1 = await A.evaluate(txt("status-line")); await sleep(900); const s2 = await A.evaluate(txt("status-line"));
ok("播放中步数推进", s1 !== s2, s1 + " → " + s2);
await A.click("btn-play");
const p1 = await A.evaluate("document.getElementById('status-line').textContent + '|' + document.getElementById('seq-time').textContent");
await sleep(1200);
const p2 = await A.evaluate("document.getElementById('status-line').textContent + '|' + document.getElementById('seq-time').textContent");
ok("暂停后时间、步数、相机冻结", p1 === p2 && /暂停/.test(p1), p1.slice(0, 90) + " vs " + p2.slice(0, 90));
ok("暂停按钮文案切换", /播放|继续/.test(await A.evaluate(txt("btn-play"))), await A.evaluate(txt("btn-play")));
const gYaw = s => { const m = /yaw (-?[0-9.]+)/.exec(s); return m ? Number(m[1]) : NaN; };
const gDist = s => { const m = /dist ([0-9.]+)/.exec(s); return m ? Number(m[1]) : NaN; };
// 形态切换（手动）
await A.click("btn-shape-plum");
const sh1 = await A.evaluate("[" + txt("cur-shape") + "," + txt("live") + "]");
ok("点「墨梅疏影」即时生效并 aria-live 播报", sh1[0] === "墨梅疏影" && /墨梅/.test(sh1[1]), sh1.join(" | "));
await A.click("btn-shape-drift"); ok("点「云气散锋」生效", (await A.evaluate(txt("cur-shape"))) === "云气散锋", await A.evaluate(txt("cur-shape")));
await A.click("btn-shape-fall"); ok("点「飞瀑流泉」生效", (await A.evaluate(txt("cur-shape"))) === "飞瀑流泉", await A.evaluate(txt("cur-shape")));
await A.click("btn-shape-ridge"); ok("点「远山叠嶂」生效", (await A.evaluate(txt("cur-shape"))) === "远山叠嶂", await A.evaluate(txt("cur-shape")));
// 色板
await A.click("btn-pal-dai"); ok("切「黛青」色板生效", (await A.evaluate(txt("cur-palette"))) === "黛青", await A.evaluate(txt("cur-palette")));
await A.click("btn-pal-zhe"); ok("切「赭石」色板生效", (await A.evaluate(txt("cur-palette"))) === "赭石", await A.evaluate(txt("cur-palette")));
await A.click("btn-pal-mo"); ok("切回「墨色」色板", (await A.evaluate(txt("cur-palette"))) === "墨色", await A.evaluate(txt("cur-palette")));
// 档位
await A.click("btn-tier-6000"); ok("档位 6000 生效", (await A.evaluate(txt("particle-count"))) === "6000", await A.evaluate(txt("particle-count")));
await A.click("btn-tier-20000"); ok("档位 20000 生效", (await A.evaluate(txt("particle-count"))) === "20000", await A.evaluate(txt("particle-count")));
await sleep(1500); const fps20 = await A.evaluate(txt("fps")); console.log("     info: 20000 档 FPS 读数 =", fps20);
await A.click("btn-tier-12000"); ok("回到 12000 档", (await A.evaluate(txt("particle-count"))) === "12000", await A.evaluate(txt("particle-count")));
// 滑杆
const setRange = async (id, v) => { await A.evaluate("(()=>{const e=document.getElementById('" + id + "');e.value='" + v + "';e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}));})()"); await sleep(150); };
await setRange("range-flow", 1.5); ok("流场滑杆读数同步", /1\.5/.test(await A.evaluate(txt("flow-value"))), await A.evaluate(txt("flow-value")));
await setRange("range-pointer", 3.1); ok("笔触强度滑杆读数同步", /3\.1/.test(await A.evaluate(txt("pointer-value"))), await A.evaluate(txt("pointer-value")));
await setRange("range-radius", 6); ok("笔触半径滑杆读数同步", /6/.test(await A.evaluate(txt("radius-value"))), await A.evaluate(txt("radius-value")));
// 笔触模式
const m0 = await A.evaluate(txt("btn-mode")); await A.click("btn-mode"); const m1 = await A.evaluate(txt("btn-mode"));
ok("笔触模式在聚墨 / 飞白间切换", m0 !== m1 && /聚墨|飞白/.test(m0) && /聚墨|飞白/.test(m1), m0 + " → " + m1);
// 自转（默认关：暂停即冻结；开启后在暂停状态缓慢绕转；再关即静止）
const o0 = await A.evaluate(txt("btn-orbit"));
ok("自转默认关闭（自转：关）", o0 === "自转：关", o0);
await A.click("btn-orbit"); await sleep(200);
const o1 = await A.evaluate(T("btn-orbit") + ".textContent + '|' + " + T("status-line") + ".textContent");
await sleep(1300);
const o2 = await A.evaluate(T("btn-orbit") + ".textContent + '|' + " + T("status-line") + ".textContent");
ok("自转开启：文案切为「自转：开」且相机 yaw 缓慢绕转", o1.split("|")[0] === "自转：开" && Math.abs(gYaw(o2.split("|")[1]) - gYaw(o1.split("|")[1])) > 2, o1 + " → " + o2);
await A.click("btn-orbit"); await sleep(300);
const o3 = await A.evaluate(T("btn-orbit") + ".textContent + '|' + " + T("status-line") + ".textContent");
await sleep(900);
const o4 = await A.evaluate(T("btn-orbit") + ".textContent + '|' + " + T("status-line") + ".textContent");
ok("自转关闭：文案切回「自转：关」且相机静止", o3.split("|")[0] === "自转：关" && gYaw(o4.split("|")[1]) === gYaw(o3.split("|")[1]), o3 + " → " + o4);
// 真实鼠标：悬停笔触 → 拖动环绕 → 滚轮缩放（先把页面滚回顶部，保证画布在视口内）
await A.evaluate("window.scrollTo(0, 0); 1"); await sleep(200);
const cv = await A.evaluate("(()=>{const b=document.getElementById('gl').getBoundingClientRect();return {x:b.left,y:b.top,w:b.width,h:b.height};})()");
const cx = cv.x + cv.w / 2, cy = cv.y + cv.h / 2;
const yaw0 = await A.evaluate("document.getElementById('status-line').textContent");
await A.mouse("mouseMoved", cx - 120, cy - 40, { buttons: 0 }); await sleep(120); await A.mouse("mouseMoved", cx + 90, cy + 30, { buttons: 0 }); await sleep(450);
const yawHover = await A.evaluate("document.getElementById('status-line').textContent");
ok("悬停移动笔触（不按下）不改变相机 yaw/pitch/dist", yawHover.replace(/步数 \d+/, "") === yaw0.replace(/步数 \d+/, ""), yaw0.slice(0, 80) + " → " + yawHover.slice(0, 80));
await A.mouse("mousePressed", cx, cy, { buttons: 1 }); await sleep(60);
for (let i = 1; i <= 10; i++) { await A.mouse("mouseMoved", cx - i * 14, cy, { buttons: 1 }); await sleep(20); }
await A.mouse("mouseReleased", cx - 140, cy, { buttons: 0 }); await sleep(250);
const yaw1 = await A.evaluate(txt("status-line"));
ok("拖动 140px → 相机 yaw 改变（环绕）", Math.abs(gYaw(yaw1) - gYaw(yawHover)) > 5, gYaw(yawHover) + " → " + gYaw(yaw1));
const dist0 = gDist(yaw1);
await A.send("Input.dispatchMouseEvent", { type: "mouseWheel", x: cx, y: cy, deltaX: 0, deltaY: 240 }); await sleep(300);
const dist1 = gDist(await A.evaluate(txt("status-line")));
ok("滚轮 → dist 改变（缩放）", Number.isFinite(dist1) && Math.abs(dist1 - dist0) > 0.5, dist0 + " → " + dist1);
// 相机复位
await A.click("btn-camreset"); await sleep(200);
const afterReset = await A.evaluate(txt("status-line"));
ok("相机复位回 yaw 18° / pitch 14° / dist 26", /yaw 18\.0° \/ pitch 14\.0° \/ dist 26\.0/.test(afterReset), afterReset.slice(0, 90));
// 键盘 1-4 / 空格 / H / Esc
await A.evaluate("document.activeElement && document.activeElement.blur && document.activeElement.blur(); 1");
await A.key("3", "Digit3", 51); await sleep(200); ok("键盘 3 → 墨梅疏影", (await A.evaluate(txt("cur-shape"))) === "墨梅疏影", await A.evaluate(txt("cur-shape")));
await A.key("4", "Digit4", 52); await sleep(200); ok("键盘 4 → 云气散锋", (await A.evaluate(txt("cur-shape"))) === "云气散锋", await A.evaluate(txt("cur-shape")));
await A.key("1", "Digit1", 49); await sleep(200); ok("键盘 1 → 远山叠嶂", (await A.evaluate(txt("cur-shape"))) === "远山叠嶂", await A.evaluate(txt("cur-shape")));
const wasPaused = /暂停/.test(await A.evaluate(txt("status-line")));
await A.key(" ", "Space", 32); await sleep(700); const stSpace = await A.evaluate(txt("status-line"));
ok("键盘空格切换播放 / 暂停", /暂停/.test(stSpace) !== wasPaused, (wasPaused ? "暂停→" : "播放→") + stSpace.slice(-20));
if (/播放中/.test(await A.evaluate(txt("status-line")))) { await A.click("btn-play"); await sleep(250); }
await A.key("r", "KeyR", 82); await sleep(200); ok("键盘 R → 相机复位", /yaw 18\.0° \/ pitch 14\.0° \/ dist 26\.0/.test(await A.evaluate(txt("status-line"))), (await A.evaluate(txt("status-line"))).slice(0, 80));
await A.key("h", "KeyH", 72); await sleep(250);
ok("键盘 H → 打开帮助弹窗（role=dialog aria-modal）", (await A.evaluate("(()=>{const m=document.getElementById('help-modal');return !m.hidden && m.getAttribute('aria-modal')==='true' && m.getAttribute('role')==='dialog';})()")) === true);
const helpTxt = await A.evaluate("document.getElementById('help-modal').textContent");
ok("帮助弹窗说明毛笔 / 镜头 / 键盘 / 展演 / 无障碍", ["毛笔", "镜头", "键盘", "展演", "无障碍"].every(k => helpTxt.includes(k)), helpTxt.length);
await A.key("Escape", "Escape", 27); await sleep(250);
ok("Esc 关闭帮助弹窗", (await A.evaluate("document.getElementById('help-modal').hidden")) === true);
await A.click("btn-help"); ok("点「帮助」按钮打开弹窗", (await A.evaluate("document.getElementById('help-modal').hidden")) === false);
await A.click("help-close"); ok("点「知道了」关闭弹窗", (await A.evaluate("document.getElementById('help-modal').hidden")) === true);
// 重播
await A.click("btn-replay"); await sleep(500);
const rp = await A.evaluate("[" + txt("seq-time") + "," + txt("cur-beat") + "," + txt("btn-play") + "]");
ok("重播：时间回到开头并重新播放", /^00:0[0-2]\./.test(rp[0]) && /^1 \/ 9$/.test(rp[1]) && /暂停/.test(rp[2]), rp.join(" | "));
ok("以上交互过程控制台无错误 / 未捕获异常", A.errors.length === 0, A.errors.slice(0, 2).join(" || "));
await A.click("btn-play"); // 暂停，便于下一段
// 手机 390×844
await A.goto(390, 844, 2);
await sleep(2600);
const mob = await A.evaluate("(()=>{const sw=document.documentElement.scrollWidth,iw=innerWidth;const bs=[...document.querySelectorAll('button')].filter(b=>b.offsetParent!==null).map(b=>Math.round(b.getBoundingClientRect().height));return {sw,iw,minBtn:Math.min(...bs),nBtn:bs.length,cw:document.getElementById('gl').width,fb:document.getElementById('gl-fallback').hidden};})()");
ok("390 单列：无横向溢出（scrollWidth ≤ innerWidth）", mob.sw <= mob.iw, mob.sw + " vs " + mob.iw);
ok("390：可见按钮高度均 ≥ 44px", mob.minBtn >= 44 && mob.nBtn >= 10, "min " + mob.minBtn + " / " + mob.nBtn + " 个按钮");
ok("390：画面仍在真实渲染（canvas 宽 > 300）", mob.cw > 300 && mob.fb === true, "cw " + mob.cw);
const mobShot = await A.send("Page.captureScreenshot", { format: "png", captureBeyondViewport: true, clip: await (async () => { const m = await A.send("Page.getLayoutMetrics"); const cs = m.cssContentSize || m.contentSize; return { x: 0, y: 0, width: Math.ceil(cs.width), height: Math.min(Math.ceil(cs.height), 6000), scale: 1 }; })() });
if (process.env.E2E_SHOTS) { fs.mkdirSync(process.env.E2E_SHOTS, { recursive: true }); fs.writeFileSync(path.join(process.env.E2E_SHOTS, "e2e-mobile-390-full.png"), Buffer.from(mobShot.data, "base64")); }
ok("390 页面无控制台错误", A.errors.length === 0, A.errors.slice(0, 2).join(" || "));
await A.close();

console.log("== B. prefers-reduced-motion: reduce");
const B = await launch([], "");
await B.send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
await B.goto(1440, 900, 1); await sleep(2600);
const rm = await B.evaluate("(()=>{const t=id=>document.getElementById(id);return {play:t('btn-play').disabled,replay:t('btn-replay').disabled,time:t('seq-time').textContent,status:t('status-line').textContent,note:t('seq-note')?t('seq-note').textContent:''};})()");
ok("reduced-motion：不自动播放（时间停在 00:00.0）且播放/重播按钮禁用并说明", /^00:00\.0/.test(rm.time) && rm.play && rm.replay && /减少动态|reduced|暂停|已停|禁用/.test(rm.note + rm.status), JSON.stringify(rm).slice(0, 220));
await B.click("btn-shape-plum"); ok("reduced-motion：仍可手动切形态", (await B.evaluate(txt("cur-shape"))) === "墨梅疏影", await B.evaluate(txt("cur-shape")));
ok("reduced-motion 过程无控制台错误", B.errors.length === 0, B.errors.slice(0, 2).join(" || "));
await B.close();

console.log("== C. WebGL 不可用降级（getContext 返回 null）");
const C = await launch([], "(()=>{const orig=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(type){if(/webgl/i.test(String(type)))return null;return orig.apply(this,arguments);};})();");
await C.goto(1440, 900, 1); await sleep(2200);
const fb = await C.evaluate("(()=>{const t=id=>document.getElementById(id);return {hidden:t('gl-fallback').hidden,text:t('gl-fallback').textContent.trim().slice(0,80),canvasDisplay:getComputedStyle(t('gl')).display,fbH:Math.round(t('gl-fallback').getBoundingClientRect().height),status:t('status-line').textContent.slice(0,60)};})()");
ok("WebGL 不可用：显示 #gl-fallback 友好提示（可见、有高度）且隐藏画布", fb.hidden === false && fb.text.length > 6 && fb.canvasDisplay === "none" && fb.fbH > 40, JSON.stringify(fb).slice(0, 240));
const fbShot = await C.send("Page.captureScreenshot", { format: "png" });
if (process.env.E2E_SHOTS) { fs.mkdirSync(process.env.E2E_SHOTS, { recursive: true }); fs.writeFileSync(path.join(process.env.E2E_SHOTS, "e2e-no-webgl-fallback.png"), Buffer.from(fbShot.data, "base64")); }
await C.click("btn-shape-fall"); ok("WebGL 不可用：侧栏按钮仍可点（切形态生效）", (await C.evaluate(txt("cur-shape"))) === "飞瀑流泉", await C.evaluate(txt("cur-shape")));
ok("WebGL 不可用：无未捕获异常 / 控制台错误", C.errors.length === 0, C.errors.slice(0, 2).join(" || "));
await C.close();

console.log("");
if (fail) console.log("E2E " + pass + "/" + (pass + fail) + " FAIL\n  - " + fails.join("\n  - ")); else console.log("E2E " + pass + "/" + pass + " PASS");
process.exit(fail ? 1 : 0);
