#!/usr/bin/env node
/* 零依赖端到端脚本：本机无头 Chrome + CDP（Node 22+ 内置 WebSocket），真实点击 / 键盘 / 拖动滑杆。
 * 运行：node tests/e2e_cdp.mjs        （可用环境变量 CHROME_PATH 覆盖浏览器路径）
 * 输出：逐行 ok / FAIL，末行 E2E n/n PASS 或 E2E n/n FAIL（失败时退出码 1）。
 */
import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import http from "node:http";
import { createRequire } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";

const CHROME = process.env.CHROME_PATH || "C:/Program Files/Google/Chrome/Application/chrome.exe";
const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "..");
const pagePath = path.join(root, "site", "index.html");
const fileUrl = pathToFileURL(pagePath).href;
const require = createRequire(import.meta.url);
const engine = require(path.join(root, "site", "app.js"));
const DATA = {
  scenarios: JSON.parse(fs.readFileSync(path.join(root, "assets", "scenarios.json"), "utf8")),
  plans: JSON.parse(fs.readFileSync(path.join(root, "assets", "plans.json"), "utf8")),
  vehicles: JSON.parse(fs.readFileSync(path.join(root, "assets", "vehicles.json"), "utf8"))
};
const VEH = DATA.vehicles;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let total = 0, failed = 0;
const fails = [];
function check(name, cond, detail) {
  total += 1;
  if (cond) console.log("ok   " + name + (detail !== undefined ? "  → " + detail : ""));
  else { failed += 1; fails.push(name); console.log("FAIL " + name + (detail !== undefined ? "  → " + detail : "")); }
}
function expected(scenarioId, planId, t) {
  const sim = engine.createSim(engine.resolveScenario(scenarioId, DATA), engine.resolvePlan(planId, DATA), VEH);
  engine.advanceTo(sim, t, VEH);
  return { metrics: engine.metrics(sim), sim };
}
function worldPos(approach, lane, p) {
  const off = [1.75, 5.25][lane % 2];
  const d = VEH.road.stopLineDist;
  if (approach === "N") return [-off, -(d + p)];
  if (approach === "S") return [off, d + p];
  if (approach === "E") return [d + p, off];
  return [-(d + p), -off];
}

function fetchJson(url) {
  return new Promise((resolve, reject) => {
    http.get(url, (res) => {
      let data = "";
      res.on("data", (c) => (data += c));
      res.on("end", () => { try { resolve(JSON.parse(data)); } catch (e) { reject(e); } });
    }).on("error", reject);
  });
}

class CDP {
  constructor(ws) {
    this.ws = ws;
    this.id = 0;
    this.pending = new Map();
    this.handlers = [];
    ws.addEventListener("message", (ev) => {
      const msg = JSON.parse(ev.data);
      if (msg.id && this.pending.has(msg.id)) {
        const p = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) p.reject(new Error(JSON.stringify(msg.error)));
        else p.resolve(msg.result);
      } else if (msg.method) {
        for (const h of this.handlers) h(msg);
      }
    });
  }
  on(fn) { this.handlers.push(fn); }
  send(method, params = {}) {
    const id = ++this.id;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }
}

async function main() {
  if (!fs.existsSync(CHROME)) {
    console.log("FAIL 找不到浏览器：" + CHROME + "（可用 CHROME_PATH 指定）");
    console.log("E2E 0/1 FAIL");
    process.exit(1);
  }
  const userDir = fs.mkdtempSync(path.join(os.tmpdir(), "trafficflow-e2e-"));
  const args = [
    "--headless=new", "--disable-gpu", "--no-first-run", "--no-default-browser-check",
    "--remote-debugging-port=0", "--user-data-dir=" + userDir, "--window-size=1440,1000",
    "--disable-extensions", "--allow-file-access-from-files", "--hide-scrollbars", "about:blank"
  ];
  const proc = spawn(CHROME, args, { stdio: "ignore" });
  let ws = null;
  let exitCode = 0;
  try {
    const portFile = path.join(userDir, "DevToolsActivePort");
    let port = 0;
    for (let i = 0; i < 100; i++) {
      if (fs.existsSync(portFile)) {
        const txt = fs.readFileSync(portFile, "utf8").split(/\r?\n/)[0].trim();
        if (txt) { port = Number(txt); break; }
      }
      await sleep(150);
    }
    if (!port) throw new Error("Chrome 未写出 DevToolsActivePort");
    let target = null;
    for (let i = 0; i < 40; i++) {
      const list = await fetchJson("http://127.0.0.1:" + port + "/json/list");
      target = list.find((t) => t.type === "page");
      if (target) break;
      await sleep(150);
    }
    if (!target) throw new Error("找不到 page 调试目标");
    ws = new WebSocket(target.webSocketDebuggerUrl);
    await new Promise((resolve, reject) => { ws.addEventListener("open", resolve); ws.addEventListener("error", reject); });
    const cdp = new CDP(ws);

    const consoleErrors = [];
    const consoleWarnings = [];
    const requests = [];
    cdp.on((msg) => {
      if (msg.method === "Runtime.consoleAPICalled") {
        const txt = (msg.params.args || []).map((a) => (a.value !== undefined ? String(a.value) : (a.description || a.type))).join(" ");
        if (msg.params.type === "error") consoleErrors.push(txt);
        else if (msg.params.type === "warning") consoleWarnings.push(txt);
      } else if (msg.method === "Runtime.exceptionThrown") {
        const d = msg.params.exceptionDetails;
        consoleErrors.push("exception: " + (d.exception ? d.exception.description : d.text));
      } else if (msg.method === "Log.entryAdded") {
        if (msg.params.entry.level === "error") consoleErrors.push("log: " + msg.params.entry.text + " " + (msg.params.entry.url || ""));
      } else if (msg.method === "Network.requestWillBeSent") {
        requests.push(msg.params.request.url);
      }
    });

    await cdp.send("Page.enable");
    await cdp.send("Runtime.enable");
    await cdp.send("Log.enable");
    await cdp.send("Network.enable");
    await cdp.send("Emulation.setDeviceMetricsOverride", { width: 1440, height: 1000, deviceScaleFactor: 1, mobile: false });

    const evalJs = async (expr) => {
      const r = await cdp.send("Runtime.evaluate", { expression: expr, returnByValue: true, awaitPromise: true });
      if (r.exceptionDetails) throw new Error("页面脚本异常：" + JSON.stringify(r.exceptionDetails.exception && r.exceptionDetails.exception.description));
      return r.result.value;
    };
    const rectOf = async (sel) => evalJs(`(() => { const el = document.querySelector(${JSON.stringify(sel)}); if (!el) return null; el.scrollIntoView({ block: 'center', inline: 'center' }); const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, left: r.left, top: r.top, width: r.width, height: r.height }; })()`);
    const clickAt = async (x, y) => {
      await cdp.send("Input.dispatchMouseEvent", { type: "mouseMoved", x, y, button: "none" });
      await cdp.send("Input.dispatchMouseEvent", { type: "mousePressed", x, y, button: "left", clickCount: 1 });
      await cdp.send("Input.dispatchMouseEvent", { type: "mouseReleased", x, y, button: "left", clickCount: 1 });
      await sleep(90);
    };
    const clickSel = async (sel) => {
      const r = await rectOf(sel);
      if (!r) throw new Error("找不到元素 " + sel);
      await clickAt(r.x, r.y);
    };
    const blurAll = async () => evalJs(`(() => { if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); return true; })()`);
    const KEYS = {
      " ": { key: " ", code: "Space", vk: 32, text: " " },
      "1": { key: "1", code: "Digit1", vk: 49, text: "1" },
      "2": { key: "2", code: "Digit2", vk: 50, text: "2" },
      "3": { key: "3", code: "Digit3", vk: 51, text: "3" },
      r: { key: "r", code: "KeyR", vk: 82, text: "r" },
      h: { key: "h", code: "KeyH", vk: 72, text: "h" },
      q: { key: "q", code: "KeyQ", vk: 81, text: "q" },
      w: { key: "w", code: "KeyW", vk: 87, text: "w" },
      e: { key: "e", code: "KeyE", vk: 69, text: "e" },
      ArrowLeft: { key: "ArrowLeft", code: "ArrowLeft", vk: 37, text: "" },
      ArrowRight: { key: "ArrowRight", code: "ArrowRight", vk: 39, text: "" },
      Escape: { key: "Escape", code: "Escape", vk: 27, text: "" }
    };
    const press = async (k) => {
      const d = KEYS[k];
      if (!d) throw new Error("未登记按键 " + k);
      await cdp.send("Input.dispatchKeyEvent", { type: "keyDown", key: d.key, code: d.code, windowsVirtualKeyCode: d.vk, nativeVirtualKeyCode: d.vk, text: d.text });
      await cdp.send("Input.dispatchKeyEvent", { type: "keyUp", key: d.key, code: d.code, windowsVirtualKeyCode: d.vk, nativeVirtualKeyCode: d.vk });
      await sleep(100);
    };
    const getT = async () => Number(await evalJs(`document.getElementById('scrub').value`));
    const statusT = async () => {
      const txt = await evalJs(`document.getElementById('status-line').textContent`);
      const m = /t = ([0-9.]+)/.exec(txt);
      return m ? Number(m[1]) : -1;
    };
    const text = (id) => evalJs(`document.getElementById(${JSON.stringify(id)}).textContent`);
    const hidden = (id) => evalJs(`document.getElementById(${JSON.stringify(id)}).hidden`);
    const setScrub = async (v) => {
      await evalJs(`(() => { const el = document.getElementById('scrub'); el.value = String(${v}); el.dispatchEvent(new Event('input', { bubbles: true })); return true; })()`);
      await sleep(160);
    };
    const sig = (id) => evalJs(`(() => {
      const c = document.getElementById(${JSON.stringify(id)});
      const g = c.getContext('2d');
      const d = g.getImageData(0, 0, c.width, c.height).data;
      const seen = new Set();
      let s = 0, n = 0;
      for (let i = 0; i < d.length; i += 4 * 331) {
        const k = (d[i] << 16) | (d[i + 1] << 8) | d[i + 2];
        seen.add(k);
        s = (s * 31 + k) % 1000000007;
        n += 1;
      }
      return { sum: s, distinct: seen.size, n };
    })()`);
    const loadPage = async () => {
      await cdp.send("Page.navigate", { url: fileUrl });
      for (let i = 0; i < 80; i++) {
        await sleep(100);
        try {
          const ok = await evalJs(`document.readyState === 'complete' && !!document.getElementById('topview') && document.querySelectorAll('#compare-body tr').length === 3`);
          if (ok) break;
        } catch (e) { /* 导航中 */ }
      }
      await sleep(150);
    };

    /* ================= 1. 载入与初始渲染 ================= */
    await loadPage();
    check("页面标题为「潮汐大道 · 信号交叉口车流仿真台」", (await evalJs(`document.title`)).includes("潮汐大道"));
    check("主画布 #topview 为 Canvas 2D（960×640 × dpr）", await evalJs(`(() => { const c = document.getElementById('topview'); const k = Math.min(2, Math.max(1, window.devicePixelRatio || 1)); return !!c.getContext('2d') && c.width === 960 * k && c.height === 640 * k; })()`));
    check("第二画布 #chart 存在（960×200 时序图）", await evalJs(`(() => { const c = document.getElementById('chart'); return !!c && c.getContext('2d') !== null && c.width >= 960; })()`));
    const tAuto0 = await statusT();
    await sleep(500);
    const tAuto1 = await statusT();
    check("载入后自动播放（t 自行增长）", tAuto1 > tAuto0 && tAuto0 >= 0, tAuto0 + " → " + tAuto1);
    const sig0 = await sig("topview");
    check("主画布已绘制真实像素（采样颜色 ≥ 6 种）", sig0.distinct >= 6, "distinct=" + sig0.distinct + ", samples=" + sig0.n);
    const chSig0 = await sig("chart");
    check("时序图已绘制（采样颜色 ≥ 3 种）", chSig0.distinct >= 3, "distinct=" + chSig0.distinct);

    /* ================= 2. 重置后的初始读数 ================= */
    await clickSel("#btn-play");
    await clickSel("#btn-reset");
    check("初始时刻 00:00 / 总时长 10:00", (await text("time-now")) === "00:00" && (await text("time-total")) === "10:00", (await text("time-now")) + " / " + (await text("time-total")));
    check("初始累计通过量 = 0", (await text("read-passed")) === "0", await text("read-passed"));
    check("初始平均延误 = 0.0 s", (await text("read-delay")) === "0.0 s", await text("read-delay"));
    check("初始排队总数 = 0 且四向排队 N 0 · S 0 · E 0 · W 0", (await text("read-queue")) === "0" && (await text("read-queues")) === "N 0 · S 0 · E 0 · W 0", await text("read-queues"));
    check("初始服务水平徽标 = A", (await text("read-los")) === "A", await text("read-los"));
    const exp0 = expected("morning", "balance", 0);
    check("初始相位 = 南北放行 NS / green（与 signalAt 一致）", (await text("phase-now")).includes("南北放行") && (await text("phase-light")).startsWith(exp0.metrics.light), await text("phase-light"));
    check("三方案对照表 3 行且含 morning/balance 预期值", await evalJs(`(() => { const rows = [...document.querySelectorAll('#compare-body tr')]; return rows.length === 3 && rows.map(r => r.textContent).join('|').includes(${JSON.stringify(String(exp0.metrics.passed))}); })()`));

    /* ================= 3. 播放推进 / 暂停 / 像素变化 ================= */
    const sigBefore = await sig("topview");
    await clickSel("#btn-speed-4");
    await clickSel("#btn-play");
    await sleep(700);
    const tPlay = await getT();
    const sigAfter = await sig("topview");
    check("点击播放后仿真时刻增长", tPlay > 1, "t=" + tPlay);
    check("播放后主画布像素签名改变", sigAfter.sum !== sigBefore.sum, sigBefore.sum + " → " + sigAfter.sum);
    await clickSel("#btn-play");
    const tPause0 = await getT();
    const sigPause0 = await sig("topview");
    await sleep(500);
    const tPause1 = await getT();
    const sigPause1 = await sig("topview");
    check("再次点击暂停后仿真时刻冻结", tPause0 === tPause1, tPause0 + " → " + tPause1);
    check("暂停期间主画布像素冻结", sigPause0.sum === sigPause1.sum);

    /* ================= 4. 速度档 ================= */
    await clickSel("#btn-reset");
    await clickSel("#btn-speed-1");
    check("速度档 1× 按钮 aria-pressed=true 且状态行含 1×", (await evalJs(`document.getElementById('btn-speed-1').getAttribute('aria-pressed')`)) === "true" && (await text("status-line")).includes("1×"), await text("status-line"));
    await clickSel("#btn-play");
    await sleep(600);
    const tSlow = await getT();
    await clickSel("#btn-play");
    await clickSel("#btn-reset");
    await clickSel("#btn-speed-32");
    check("速度档 32× 按钮 aria-pressed=true", (await evalJs(`document.getElementById('btn-speed-32').getAttribute('aria-pressed')`)) === "true" && (await text("status-line")).includes("32×"));
    await clickSel("#btn-play");
    await sleep(600);
    const tFast = await getT();
    await clickSel("#btn-play");
    check("32× 推进明显快于 1×（同样 0.6 s 现实时间）", tFast > tSlow * 5, "1× → " + tSlow + ", 32× → " + tFast);
    await clickSel("#btn-speed-4");

    /* ================= 5. 时间轴 scrub ================= */
    await clickSel("#btn-reset");
    await setScrub(120);
    const exp120 = expected("morning", "balance", 120);
    check("scrub 到 120 s → 时刻显示 02:00", (await text("time-now")) === "02:00" && (await getT()) === 120, await text("time-now"));
    check("scrub 120 s 后累计通过量 = advanceTo 结果（" + exp120.metrics.passed + "）", (await text("read-passed")) === String(exp120.metrics.passed), await text("read-passed"));
    check("scrub 120 s 后平均延误 = advanceTo 结果（" + exp120.metrics.avgDelay.toFixed(1) + " s）", (await text("read-delay")) === exp120.metrics.avgDelay.toFixed(1) + " s", await text("read-delay"));
    check("scrub 120 s 后排队总数与四向排队一致", (await text("read-queue")) === String(exp120.metrics.queueTotal) && (await text("read-queues")) === ("N " + exp120.metrics.queues.N + " · S " + exp120.metrics.queues.S + " · E " + exp120.metrics.queues.E + " · W " + exp120.metrics.queues.W), await text("read-queues"));
    check("scrub 120 s 后服务水平 = " + exp120.metrics.los, (await text("read-los")) === exp120.metrics.los, await text("read-los"));
    check("scrub 后保持暂停（按钮文案为播放）", (await text("btn-play")).includes("播放"));
    await setScrub(0);
    check("scrub 回 0 → 时刻 00:00 且通过量 0", (await text("time-now")) === "00:00" && (await text("read-passed")) === "0");

    /* 真实鼠标拖动时间轴 */
    await blurAll();
    const sr = await rectOf("#scrub");
    await cdp.send("Input.dispatchMouseEvent", { type: "mousePressed", x: sr.left + sr.width * 0.25, y: sr.y, button: "left", clickCount: 1 });
    await cdp.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: sr.left + sr.width * 0.6, y: sr.y, button: "left", buttons: 1 });
    await cdp.send("Input.dispatchMouseEvent", { type: "mouseReleased", x: sr.left + sr.width * 0.6, y: sr.y, button: "left", clickCount: 1 });
    await sleep(200);
    const tDrag = await getT();
    check("真实拖动滑杆到约 60% → t 落在 240–420 s", tDrag >= 240 && tDrag <= 420, "t=" + tDrag);
    const expDrag = expected("morning", "balance", tDrag);
    check("拖动落点读数与 advanceTo 一致", (await text("read-passed")) === String(expDrag.metrics.passed) && (await statusT()) === tDrag, (await text("read-passed")) + " vs " + expDrag.metrics.passed);
    await blurAll();

    /* ================= 6. 场景切换 ================= */
    await clickSel("#btn-sc-noon");
    const expNoon = expected("noon", "balance", 600);
    check("点击 noon 按钮 → 场景说明含「平峰」且时间归零", (await text("scenario-note")).includes("平峰") && (await text("time-now")) === "00:00", (await text("scenario-note")).slice(0, 30));
    check("对照表更新为 noon 的 balance 通过量 " + expNoon.metrics.passed, (await evalJs(`document.getElementById('compare-body').textContent`)).includes(String(expNoon.metrics.passed)));
    check("noon 按钮 aria-pressed=true，morning 按钮 false", (await evalJs(`document.getElementById('btn-sc-noon').getAttribute('aria-pressed') === 'true' && document.getElementById('btn-sc-morning').getAttribute('aria-pressed') === 'false'`)));
    await clickSel("#btn-sc-evening");
    const expEve = expected("evening", "balance", 600);
    check("点击 evening 按钮 → 场景说明含「晚潮汐」，对照表含 " + expEve.metrics.passed, (await text("scenario-note")).includes("晚潮汐") && (await evalJs(`document.getElementById('compare-body').textContent`)).includes(String(expEve.metrics.passed)));
    await blurAll();
    await press("1");
    check("键盘 1 → 早高峰 morning", (await text("scenario-note")).includes("早高峰"));
    await press("2");
    check("键盘 2 → 平峰 noon", (await text("scenario-note")).includes("平峰"));
    await press("3");
    check("键盘 3 → 晚潮汐 evening", (await text("scenario-note")).includes("晚潮汐"));
    await press("1");
    check("键盘 1 回到早高峰", (await text("scenario-note")).includes("早高峰"));
    await setScrub(300);
    const expMorBal300 = expected("morning", "balance", 300);
    check("morning/balance 在 t=300 的通过量 = " + expMorBal300.metrics.passed, (await text("read-passed")) === String(expMorBal300.metrics.passed), await text("read-passed"));

    /* ================= 7. 方案切换 ================= */
    await clickSel("#btn-plan-mainNS");
    const expMain300 = expected("morning", "mainNS", 300);
    check("点击 mainNS → 方案说明含「南北主路优先」且时间归零", (await text("plan-note")).includes("南北主路优先") && (await text("time-now")) === "00:00");
    check("mainNS 按钮 aria-pressed=true", (await evalJs(`document.getElementById('btn-plan-mainNS').getAttribute('aria-pressed') === 'true'`)));
    await setScrub(300);
    check("t=300 时 mainNS 通过量（" + expMain300.metrics.passed + "）与 balance（" + expMorBal300.metrics.passed + "）不同", (await text("read-passed")) === String(expMain300.metrics.passed) && expMain300.metrics.passed !== expMorBal300.metrics.passed, await text("read-passed"));
    await blurAll();
    await press("e");
    const expShort300 = expected("morning", "shortCycle", 300);
    check("键盘 E → 短周期 shortCycle 且重置到 00:00", (await text("plan-note")).includes("短周期") && (await text("time-now")) === "00:00");
    await setScrub(300);
    check("t=300 时 shortCycle 通过量 = advanceTo 结果（" + expShort300.metrics.passed + "）", (await text("read-passed")) === String(expShort300.metrics.passed), await text("read-passed"));
    await blurAll();
    await press("w");
    check("键盘 W → 南北主路优先", (await text("plan-note")).includes("南北主路优先"));
    await press("q");
    check("键盘 Q → 对称配时", (await text("plan-note")).includes("对称配时"));
    await setScrub(300);

    /* ================= 8. 重置与键盘步进 ================= */
    await blurAll();
    await press("r");
    check("键盘 R → 重置到 00:00", (await text("time-now")) === "00:00" && (await getT()) === 0);
    await press("ArrowRight");
    const tStep1 = await getT();
    await press("ArrowRight");
    const tStep2 = await getT();
    check("→ 键每次步进约 1 s（0 → " + tStep1 + " → " + tStep2 + "）", Math.abs(tStep1 - 1) < 0.05 && Math.abs(tStep2 - 2) < 0.05);
    await press("ArrowLeft");
    const tStep3 = await getT();
    check("← 键回退约 1 s（→ " + tStep3 + "）", Math.abs(tStep3 - 1) < 0.05);
    await press(" ");
    await sleep(500);
    const tSpacePlay = await getT();
    check("Space → 播放推进", tSpacePlay > tStep3 + 0.5, tStep3 + " → " + tSpacePlay);
    await press(" ");
    const tSpacePause = await getT();
    await sleep(400);
    check("再按 Space → 暂停冻结", (await getT()) === tSpacePause);
    await press("r");
    check("R 重置后再次回到 0", (await getT()) === 0);

    /* ================= 9. 车辆检视 ================= */
    await clickSel("#btn-plan-balance");
    await clickSel("#btn-sc-morning");
    await setScrub(100);
    check("检视前 #veh-body 隐藏（且不可见）、#veh-empty 可见", (await hidden("veh-body")) === true && (await hidden("veh-empty")) === false && (await evalJs(`document.getElementById('veh-body').offsetParent === null`)) === true);
    const exp100 = expected("morning", "balance", 100);
    const sim100 = exp100.sim;
    let pick = null, pickDist = 1e9;
    for (const v of sim100.vehicles) {
      const wp = worldPos(v.approach, v.lane, v.p);
      const sp = [480 + wp[0] * 2.6, 320 + wp[1] * 2.6];
      if (sp[0] < 30 || sp[0] > 930 || sp[1] < 30 || sp[1] > 610) continue;
      const d = Math.hypot(sp[0] - 480, sp[1] - 320);
      if (d < pickDist) { pickDist = d; pick = { v, sp }; }
    }
    if (!pick) throw new Error("t=100 找不到可悬停车辆");
    const crect = await rectOf("#topview");
    const toClient = (sp) => ({ x: crect.left + (sp[0] / 960) * crect.width, y: crect.top + (sp[1] / 640) * crect.height });
    const hp = toClient(pick.sp);
    await cdp.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: hp.x, y: hp.y, button: "none" });
    await sleep(180);
    check("悬停车辆 → 检视卡显示该车 id（" + pick.v.id + "）", (await hidden("veh-body")) === false && (await text("veh-id")) === pick.v.id, await text("veh-id"));
    check("检视卡 approach / lane / speed 与引擎一致", (await text("veh-approach")).startsWith(pick.v.approach) && (await text("veh-lane")) === "车道 " + (pick.v.lane + 1) && (await text("veh-speed")) === pick.v.v.toFixed(2) + " m/s", (await text("veh-approach")) + " · " + (await text("veh-speed")));
    check("检视卡 accel / distToStop / delay 有数值", /-?\d/.test(await text("veh-accel")) && (await text("veh-dist")) === pick.v.p.toFixed(1) + " m" && /-?\d/.test(await text("veh-delay")), (await text("veh-accel")) + " · " + (await text("veh-dist")) + " · " + (await text("veh-delay")));
    await cdp.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: 4, y: 4, button: "none" });
    await sleep(180);
    check("鼠标移出画布 → 取消高亮（检视卡回到空态）", (await hidden("veh-body")) === true && (await hidden("veh-empty")) === false);
    await clickAt(hp.x, hp.y);
    await sleep(150);
    await cdp.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: 4, y: 4, button: "none" });
    await sleep(200);
    check("点击车辆 → 选中保持（移出后仍显示 " + pick.v.id + "）", (await hidden("veh-body")) === false && (await text("veh-id")) === pick.v.id, await text("veh-id"));
    const crect2 = await rectOf("#topview");
    await clickAt(crect2.left + 26, crect2.top + 26);
    await sleep(180);
    check("点击空白处 → 取消选中（回到空态）", (await hidden("veh-body")) === true);
    await evalJs(`document.getElementById('inspector').focus()`);
    await sleep(180);
    const firstId = sim100.vehicles[0].id;
    check("Tab 聚焦检视卡片 → 显示列表首车 " + firstId, (await text("veh-id")) === firstId, await text("veh-id"));
    await press("ArrowRight");
    await sleep(120);
    const secondId = sim100.vehicles[1].id;
    check("检视卡内 → 键切换到下一辆 " + secondId, (await text("veh-id")) === secondId, await text("veh-id"));
    await press("ArrowLeft");
    await sleep(120);
    check("检视卡内 ← 键切回 " + firstId, (await text("veh-id")) === firstId, await text("veh-id"));
    await blurAll();
    await sleep(150);
    check("失焦后检视卡回到空态（不残留高亮）", (await hidden("veh-body")) === true);

    /* ================= 10. 帮助弹窗 ================= */
    await blurAll();
    await press("h");
    check("H 打开帮助弹窗（role=dialog aria-modal=true 且可见）", await evalJs(`(() => { const m = document.getElementById('help-modal'); return !m.hidden && m.getAttribute('role') === 'dialog' && m.getAttribute('aria-modal') === 'true'; })()`));
    check("弹窗打开时焦点在弹窗内（关闭按钮）", await evalJs(`document.activeElement && document.activeElement.id === 'help-close'`), await evalJs(`document.activeElement && document.activeElement.id`));
    await press("Escape");
    check("Esc 关闭弹窗", (await hidden("help-modal")) === true);
    check("关闭后焦点归还帮助按钮", (await evalJs(`document.activeElement && document.activeElement.id`)) === "btn-help", await evalJs(`document.activeElement && document.activeElement.id`));
    await clickSel("#btn-help");
    check("点击「帮助」按钮打开弹窗", (await hidden("help-modal")) === false);
    await clickSel("#help-close");
    check("点击「关闭」按钮关闭弹窗", (await hidden("help-modal")) === true);

    /* ================= 11. 响应式 1440 两栏 ================= */
    const lay = await evalJs(`(() => { const a = document.querySelector('.stage').getBoundingClientRect(); const b = document.querySelector('.side').getBoundingClientRect(); return { stageRight: a.right, sideLeft: b.left, sideW: b.width, docW: document.documentElement.scrollWidth, winW: window.innerWidth }; })()`);
    check("1440 宽为两栏（侧栏在画布右方约 360 px）", lay.sideLeft >= lay.stageRight - 1 && lay.sideW >= 320 && lay.sideW <= 400, "side=" + Math.round(lay.sideW) + "px, sideLeft=" + Math.round(lay.sideLeft) + ", stageRight=" + Math.round(lay.stageRight));
    check("1440 宽无横向溢出", lay.docW <= lay.winW + 1, lay.docW + " ≤ " + lay.winW);

    /* ================= 12. 390 单列 ================= */
    await cdp.send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
    await sleep(450);
    const m390 = await evalJs(`(() => {
      const btns = [...document.querySelectorAll('button')].filter(b => b.offsetParent !== null);
      const minH = Math.min(...btns.map(b => b.getBoundingClientRect().height));
      const wide = [...document.querySelectorAll('body *')].filter(el => el.getBoundingClientRect().right > window.innerWidth + 1).map(el => el.tagName + '#' + el.id).slice(0, 4);
      const a = document.querySelector('.stage').getBoundingClientRect();
      const b = document.querySelector('.side').getBoundingClientRect();
      return { docW: document.documentElement.scrollWidth, winW: window.innerWidth, minH, wide, stacked: b.top >= a.bottom - 1, btnCount: btns.length };
    })()`);
    check("390 宽无横向溢出", m390.docW <= m390.winW + 1 && m390.wide.length === 0, "scrollWidth=" + m390.docW + " / " + m390.winW + (m390.wide.length ? " 越界:" + m390.wide.join(",") : ""));
    check("390 宽为单列（侧栏在画布下方）", m390.stacked === true);
    check("390 宽全部可见按钮高度 ≥ 44 px", m390.minH >= 44, "min=" + m390.minH.toFixed(1) + "px, " + m390.btnCount + " 个按钮");

    /* ================= 13. reduced-motion ================= */
    await cdp.send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
    await loadPage();
    check("页面识别 prefers-reduced-motion: reduce", (await evalJs(`window.matchMedia('(prefers-reduced-motion: reduce)').matches`)) === true);
    const rmT0 = await getT();
    await sleep(700);
    const rmT1 = await getT();
    check("reduced-motion 下不自动播放（t 保持 0）", rmT0 === 0 && rmT1 === 0, rmT0 + " → " + rmT1);
    check("reduced-motion 下播放按钮禁用并给出说明", await evalJs(`(() => { const b = document.getElementById('btn-play'); const n = document.getElementById('motion-note'); return b.disabled === true && n.hidden === false && n.textContent.length > 8; })()`));
    await setScrub(60);
    check("reduced-motion 下仍可拖动时间轴（60 s → 01:00）", (await text("time-now")) === "01:00" && (await getT()) === 60, await text("time-now"));
    const rmExp = expected("morning", "balance", 60);
    check("reduced-motion 下 60 s 读数与 advanceTo 一致", (await text("read-passed")) === String(rmExp.metrics.passed), await text("read-passed"));
    await blurAll();
    await press("ArrowRight");
    check("reduced-motion 下仍可用 → 步进到 61 s", Math.abs((await getT()) - 61) < 0.05, "t=" + (await getT()));
    await press("2");
    check("reduced-motion 下仍可切换场景（2 → noon）", (await text("scenario-note")).includes("平峰"));

    /* ================= 14. 运行期零错误、零外部请求 ================= */
    check("全程 console error / pageerror = 0", consoleErrors.length === 0, consoleErrors.slice(0, 3).join(" | ") || "0");
    const external = requests.filter((u) => !u.startsWith("file://") && !u.startsWith("data:") && !u.startsWith("blob:") && !u.startsWith("about:"));
    check("全程无外部网络请求（仅 file:// 本地资源）", external.length === 0, external.slice(0, 3).join(" | ") || "0 external");
    check("本地资源请求覆盖 index.html / styles.css / data.js / app.js", (() => {
      const set = new Set(requests.map((u) => u.split("/").pop()));
      return set.has("index.html") && set.has("styles.css") && set.has("data.js") && set.has("app.js");
    })(), [...new Set(requests.map((u) => u.split("/").pop()))].join(","));

    ws.close();
  } catch (err) {
    failed += 1;
    total += 1;
    fails.push("脚本异常");
    console.log("FAIL 脚本异常  → " + (err && err.stack ? err.stack.split("\n").slice(0, 4).join(" / ") : String(err)));
  } finally {
    try { if (ws) ws.close(); } catch (e) { /* ignore */ }
    try { proc.kill(); } catch (e) { /* ignore */ }
    await sleep(200);
    try { fs.rmSync(userDir, { recursive: true, force: true }); } catch (e) { /* ignore */ }
  }
  console.log("E2E " + (total - failed) + "/" + total + (failed === 0 ? " PASS" : " FAIL"));
  if (failed > 0) { console.log("失败项：" + fails.join("；")); exitCode = 1; }
  process.exit(exitCode);
}

main();
