#!/usr/bin/env node
// 潮汐提灯人 · 第三关「潮眼」自动通关机器人 · Node 入口
// 用法：node tests/pilot.js
// 做法：按候选顺序找一个可用的 Python（环境变量 PILOT_PYTHON → 本机已知环境 → python3 → python），
//      用子进程运行同目录的 pilot_driver.py。驱动在无头浏览器里用真实按键（press/release/releaseAll）
//      从第三关起点走到灯塔之门，不使用 teleport。
// 输出：stdout 末行是一行 JSON，以 "PILOT_JSON " 开头，例如：
//      PILOT_JSON {"reason":"clear","ok":true,"level":"eye-of-tide","scene":"clear","time":7.34,...}
// 退出码：0 = 通关（ok=true）；1 = 未通关、驱动报错或找不到 Python；2 = 用法/环境错误。
// 依赖：Node 18+；Python 3.9+ 且已安装 playwright（pip install playwright && playwright install chromium，
//      或使用本机已装 Chrome/Edge，驱动会依次尝试 channel=chrome / msedge / 自带内核）。
"use strict";
const { spawnSync } = require("node:child_process");
const path = require("node:path");
const fs = require("node:fs");

const HERE = __dirname;
const DRIVER = path.join(HERE, "pilot_driver.py");

function candidates() {
  const list = [];
  if (process.env.PILOT_PYTHON) list.push(process.env.PILOT_PYTHON);
  if (process.platform === "win32") {
    list.push("H:\\PythonEnvs\\global311\\Scripts\\python.exe");
    list.push("python3", "python");
  } else {
    list.push("python3", "python");
  }
  return list;
}

function probe(exe) {
  try {
    const r = spawnSync(exe, ["-c", "import sys; print(sys.version_info[0])"], { encoding: "utf8", timeout: 15000, windowsHide: true });
    if (r.error || r.status !== 0) return false;
    return String(r.stdout || "").trim().split(/\s+/).pop() === "3";
  } catch (e) { return false; }
}

function findPython() {
  for (const exe of candidates()) {
    if (probe(exe)) return exe;
  }
  return null;
}

function main() {
  if (!fs.existsSync(DRIVER)) {
    console.error("pilot: missing driver " + DRIVER);
    process.exit(2);
  }
  const py = findPython();
  if (!py) {
    console.error("pilot: no Python 3 found (set PILOT_PYTHON or install python3)");
    process.exit(1);
  }
  const r = spawnSync(py, ["-X", "utf8", DRIVER], {
    cwd: HERE,
    encoding: "utf8",
    timeout: 240000,
    windowsHide: true,
    env: Object.assign({}, process.env, { PYTHONIOENCODING: "utf-8" })
  });
  const out = String(r.stdout || "");
  const err = String(r.stderr || "");
  if (out) process.stdout.write(out);
  if (err) process.stderr.write(err);
  if (r.error) {
    console.error("pilot: failed to run driver: " + r.error.message);
    process.exit(1);
  }
  const lines = out.split(/\r?\n/).filter((l) => l.trim().length > 0);
  const last = lines.length ? lines[lines.length - 1] : "";
  const tag = "PILOT_JSON ";
  if (!last.startsWith(tag)) {
    console.error("pilot: driver produced no PILOT_JSON line (exit " + r.status + ")");
    process.exit(1);
  }
  let res = null;
  try { res = JSON.parse(last.slice(tag.length)); } catch (e) { res = null; }
  if (!res || res.ok !== true) {
    const why = res ? (res.reason || res.error || "not clear") : "bad json";
    console.error("pilot: run did not clear: " + why);
    process.exit(1);
  }
  process.exit(0);
}

main();
