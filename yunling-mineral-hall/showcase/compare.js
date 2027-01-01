/* 云岭矿物馆 · 展品对比台（预览版）
   结构：纯函数在前（Node 中可直接 require 做单测），界面绑定在后（浏览器中运行）。
   数据来源：同目录 data.js 的 globalThis.EXHIBIT_DATA（纯静态、零网络、无 WebGL）。 */
(function () {
  "use strict";

  var GEOMETRY_LABELS = { cluster: "晶簇", layered: "层状", octa: "八面体", sphere: "球状", prism: "棱柱", sheet: "片状" };
  var HALL_NAMES = { h1: "序厅「石之问」", h2: "晶洞厅「晶体之美」", h3: "岩层厅「大地之书」" };
  var ROWS = [
    { key: "name", label: "展品名称", kind: "text" },
    { key: "hall", label: "所在展厅", kind: "hall" },
    { key: "geometry", label: "晶形（形态）", kind: "geometry" },
    { key: "formula", label: "化学式（虚构）", kind: "formula" },
    { key: "hardness", label: "莫氏硬度", kind: "hardness" },
    { key: "origin", label: "产地（虚构）", kind: "text" },
    { key: "color", label: "主色", kind: "color" },
    { key: "desc", label: "展品说明", kind: "text" }
  ];

  /* 文本规范化：全角转半角（NFKC）、合并连续空白、去首尾空白、统一小写 */
  function normText(v) {
    return String(v == null ? "" : v).normalize("NFKC").replace(/\s+/g, " ").trim().toLowerCase();
  }
  /* 化学式：在文本规范化基础上再去掉全部空白，避免「CaF₂ · Yl₃」与「CaF₂·Yl₃」被误判为不同 */
  function normFormula(v) {
    return normText(v).replace(/\s+/g, "");
  }
  /* 主色：统一大写并去空白 */
  function normColor(v) {
    return String(v == null ? "" : v).replace(/\s+/g, "").toUpperCase();
  }
  function toNumber(v) {
    var n = Number(v);
    return isFinite(n) ? n : NaN;
  }
  function hallName(id, hallNames) {
    var map = hallNames || HALL_NAMES;
    return map[id] || String(id == null ? "" : id);
  }
  function pad2(n) { return (n < 10 ? "0" : "") + n; }
  /* 把毫秒数格式化为 m:ss.cc */
  function fmtClock(ms) {
    var total = Math.max(0, ms) / 1000;
    var m = Math.floor(total / 60);
    var s = total - m * 60;
    return m + ":" + pad2(Math.floor(s)) + "." + pad2(Math.floor((s - Math.floor(s)) * 100));
  }

  /* 单行判定：返回 { key, label, aText, bText, aRaw, bRaw, swatch, same, isDiff } */
  function buildRow(def, a, b, hallNames) {
    var ra = a[def.key], rb = b[def.key];
    var aText, bText, same, swatch = null;
    if (def.kind === "hall") {
      aText = hallName(ra, hallNames);
      bText = hallName(rb, hallNames);
      same = normText(ra) === normText(rb);
    } else if (def.kind === "geometry") {
      aText = GEOMETRY_LABELS[ra] || String(ra == null ? "—" : ra);
      bText = GEOMETRY_LABELS[rb] || String(rb == null ? "—" : rb);
      same = normText(ra) === normText(rb);
    } else if (def.kind === "formula") {
      aText = String(ra == null ? "—" : ra);
      bText = String(rb == null ? "—" : rb);
      same = normFormula(ra) === normFormula(rb);
    } else if (def.kind === "hardness") {
      var na = toNumber(ra), nb = toNumber(rb);
      aText = isFinite(na) ? na.toFixed(1) : "—";
      bText = isFinite(nb) ? nb.toFixed(1) : "—";
      /* 数值比较带容差，避免浮点误差把 4.0 与 4 误判为不同 */
      same = (isFinite(na) && isFinite(nb)) ? Math.abs(na - nb) < 1e-9 : (!isFinite(na) && !isFinite(nb));
    } else if (def.kind === "color") {
      aText = normColor(ra) || "—";
      bText = normColor(rb) || "—";
      swatch = /^#[0-9A-F]{6}$/.test(normColor(ra)) && /^#[0-9A-F]{6}$/.test(normColor(rb)) ? [normColor(ra), normColor(rb)] : null;
      same = aText === bText;
    } else {
      aText = String(ra == null ? "—" : ra);
      bText = String(rb == null ? "—" : rb);
      same = normText(ra) === normText(rb);
    }
    return {
      key: def.key, label: def.label, kind: def.kind,
      aText: aText, bText: bText,
      aRaw: ra == null ? null : ra, bRaw: rb == null ? null : rb,
      swatch: swatch, same: same, isDiff: !same
    };
  }

  /* 对比两件展品：8 个参数行逐项对齐，返回差异清单与计数 */
  function compareExhibits(a, b, hallNames) {
    a = a || {};
    b = b || {};
    var rows = [], diffLabels = [];
    for (var i = 0; i < ROWS.length; i++) {
      var row = buildRow(ROWS[i], a, b, hallNames);
      rows.push(row);
      if (row.isDiff) diffLabels.push(row.label);
    }
    return {
      aId: a.id == null ? "" : String(a.id),
      bId: b.id == null ? "" : String(b.id),
      aName: a.name == null ? "" : String(a.name),
      bName: b.name == null ? "" : String(b.name),
      rows: rows,
      total: rows.length,
      diffCount: diffLabels.length,
      sameCount: rows.length - diffLabels.length,
      diffLabels: diffLabels,
      identical: diffLabels.length === 0
    };
  }

  /* 行定义副本（界面用） */
  function buildRows(hallNames) {
    var out = [];
    for (var i = 0; i < ROWS.length; i++) out.push({ key: ROWS[i].key, label: ROWS[i].label, kind: ROWS[i].kind });
    return out;
  }

  var api = {
    GEOMETRY_LABELS: GEOMETRY_LABELS,
    HALL_NAMES: HALL_NAMES,
    ROWS: ROWS,
    normText: normText,
    normFormula: normFormula,
    normColor: normColor,
    fmtClock: fmtClock,
    compareExhibits: compareExhibits,
    buildRows: buildRows
  };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (typeof globalThis !== "undefined") globalThis.COMPARE_ENGINE = api;
  if (typeof document === "undefined") return;

  /* ======================= 界面部分 ======================= */
  var data = globalThis.EXHIBIT_DATA || {};
  var EXHIBITS = data.exhibits || [];
  var byId = {};
  for (var i = 0; i < EXHIBITS.length; i++) byId[EXHIBITS[i].id] = EXHIBITS[i];

  var els = {
    selA: document.getElementById("sel-a"),
    selB: document.getElementById("sel-b"),
    btnSwap: document.getElementById("btn-swap"),
    btnNext: document.getElementById("btn-next"),
    btnReset: document.getElementById("btn-reset"),
    summary: document.getElementById("summary"),
    pairLine: document.getElementById("pair-line"),
    chips: document.getElementById("diff-chips"),
    cmp: document.getElementById("cmp"),
    perfTime: document.getElementById("perf-time"),
    fpsAvg: document.getElementById("fps-avg"),
    fpsSlow: document.getElementById("fps-slow"),
    fpsDrop: document.getElementById("fps-drop"),
    fpsState: document.getElementById("fps-state"),
    btnFps: document.getElementById("btn-fps"),
    spark: document.getElementById("spark")
  };

  /* 默认对比对：渡口层岩 e02 vs 靛青萤石 e03（同展厅、同硬度 → 6 差异 / 2 相同） */
  var DEFAULTS = { a: "e02", b: "e03" };
  var state = { a: DEFAULTS.a, b: DEFAULTS.b, last: null, fps: null, fpsRunning: false };

  function pickInitial() {
    var a = null, b = null;
    try {
      var q = new URLSearchParams(globalThis.location ? globalThis.location.search : "");
      a = q.get("a"); b = q.get("b");
    } catch (e) { a = null; b = null; }
    if (!a || !byId[a]) a = byId[DEFAULTS.a] ? DEFAULTS.a : (EXHIBITS[0] ? EXHIBITS[0].id : "");
    if (!b || !byId[b]) b = byId[DEFAULTS.b] && DEFAULTS.b !== a ? DEFAULTS.b : (EXHIBITS[1] ? EXHIBITS[1].id : a);
    if (b === a) b = nextId(a);
    state.a = a; state.b = b;
  }
  function nextId(id) {
    if (!EXHIBITS.length) return id;
    var idx = 0;
    for (var k = 0; k < EXHIBITS.length; k++) if (EXHIBITS[k].id === id) { idx = k; break; }
    return EXHIBITS[(idx + 1) % EXHIBITS.length].id;
  }
  function fillSelect(sel) {
    sel.textContent = "";
    for (var k = 0; k < EXHIBITS.length; k++) {
      var o = document.createElement("option");
      o.value = EXHIBITS[k].id;
      o.textContent = EXHIBITS[k].id + " · " + EXHIBITS[k].name;
      sel.appendChild(o);
    }
  }
  function syncUrl() {
    try {
      var url = "?a=" + encodeURIComponent(state.a) + "&b=" + encodeURIComponent(state.b);
      if (globalThis.history && globalThis.history.replaceState) globalThis.history.replaceState(null, "", url);
    } catch (e) { /* file:// 下个别环境不允许改地址栏，忽略即可，不影响对比功能 */ }
  }

  function makeCell(tagText, text, swatchColor, extraClass) {
    var cell = document.createElement("div");
    cell.className = "cell " + extraClass;
    cell.setAttribute("role", "cell");
    var tag = document.createElement("span");
    tag.className = "cell-tag";
    tag.setAttribute("aria-hidden", "true");
    tag.textContent = tagText;
    cell.appendChild(tag);
    if (swatchColor) {
      var sw = document.createElement("span");
      sw.className = "swatch";
      sw.setAttribute("aria-hidden", "true");
      sw.style.backgroundColor = swatchColor;
      cell.appendChild(sw);
    }
    var val = document.createElement("span");
    val.className = "cell-value";
    val.textContent = text;
    cell.appendChild(val);
    return cell;
  }

  function render() {
    var a = byId[state.a], b = byId[state.b];
    if (!a || !b) {
      els.summary.textContent = "未找到展品数据，请确认同目录的 data.js 已加载。";
      return;
    }
    var t0 = performance.now();
    var res = compareExhibits(a, b, HALL_NAMES);
    state.last = res;

    els.selA.value = a.id;
    els.selB.value = b.id;

    els.pairLine.textContent = "A " + a.name + "（" + a.id + "） 对比 B " + b.name + "（" + b.id + "）";
    els.summary.textContent = "差异 " + res.diffCount + " 项 · 相同 " + res.sameCount + " 项 · 共 " + res.total + " 项";

    /* 差异项标签清单 */
    els.chips.textContent = "";
    if (res.identical) {
      var sameChip = document.createElement("li");
      sameChip.className = "chip chip-same";
      sameChip.textContent = "两件展品 " + res.total + " 项参数全部相同";
      els.chips.appendChild(sameChip);
    } else {
      for (var d = 0; d < res.diffLabels.length; d++) {
        var chip = document.createElement("li");
        chip.className = "chip chip-diff";
        chip.textContent = "差异项 " + (d + 1) + "：" + res.diffLabels[d];
        els.chips.appendChild(chip);
      }
    }

    /* 逐行重建对比表 */
    var frag = document.createDocumentFragment();
    var head = document.createElement("div");
    head.className = "cmp-head";
    head.setAttribute("role", "row");
    var h0 = document.createElement("span"); h0.className = "h-label"; h0.setAttribute("role", "columnheader"); h0.textContent = "参数项（8 项）";
    var h1 = document.createElement("span"); h1.className = "h-a"; h1.setAttribute("role", "columnheader"); h1.textContent = "A · " + a.name;
    var h2 = document.createElement("span"); h2.className = "h-b"; h2.setAttribute("role", "columnheader"); h2.textContent = "B · " + b.name;
    head.appendChild(h0); head.appendChild(h1); head.appendChild(h2);
    frag.appendChild(head);

    for (var r = 0; r < res.rows.length; r++) {
      var row = res.rows[r];
      var rowEl = document.createElement("div");
      rowEl.className = "cmp-row " + (row.isDiff ? "is-diff" : "is-same");
      rowEl.setAttribute("role", "row");
      rowEl.setAttribute("data-key", row.key);
      rowEl.setAttribute("data-same", row.same ? "1" : "0");

      var labelCell = document.createElement("div");
      labelCell.className = "cell cell-label";
      labelCell.setAttribute("role", "rowheader");
      var nm = document.createElement("span");
      nm.className = "row-name";
      nm.textContent = row.label;
      var badge = document.createElement("span");
      badge.className = "badge " + (row.isDiff ? "badge-diff" : "badge-same");
      badge.textContent = row.isDiff ? "≠ 差异" : "= 相同";
      labelCell.appendChild(nm);
      labelCell.appendChild(badge);

      var swA = row.swatch ? row.swatch[0] : null;
      var swB = row.swatch ? row.swatch[1] : null;
      var cellA = makeCell("A", row.aText, swA, "cell-a");
      var cellB = makeCell("B", row.bText, swB, "cell-b");

      rowEl.appendChild(labelCell);
      rowEl.appendChild(cellA);
      rowEl.appendChild(cellB);
      frag.appendChild(rowEl);
    }
    els.cmp.textContent = "";
    els.cmp.appendChild(frag);

    var t1 = performance.now();
    els.perfTime.textContent = (t1 - t0).toFixed(2) + " ms";

    syncUrl();
  }

  /* ---------- 帧率自检：采 90 帧，统计平均帧率、最慢帧、掉帧数（> 33.4 ms） ---------- */
  var FRAME_TARGET = 90;
  var DROP_MS = 33.4;
  function drawSpark(durations) {
    var cv = els.spark;
    if (!cv || !cv.getContext) return;
    var ctx = cv.getContext("2d");
    var w = cv.width, h = cv.height;
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = "#0B1026";
    ctx.fillRect(0, 0, w, h);
    var full = 50; /* 纵轴满量程 50 ms */
    var yDrop = h - Math.round((DROP_MS / full) * (h - 6)) - 3;
    /* 33.4 ms 参考线（约 30 fps） */
    ctx.strokeStyle = "#FF8A70";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, yDrop + 0.5);
    ctx.lineTo(w, yDrop + 0.5);
    ctx.stroke();
    if (!durations || !durations.length) return;
    var n = durations.length;
    var step = w / Math.max(FRAME_TARGET - 1, 1);
    for (var i = 0; i < n; i++) {
      var ratio = Math.min(1, Math.max(0, durations[i] / full));
      var bh = Math.max(2, Math.round(ratio * (h - 6)));
      ctx.fillStyle = durations[i] > DROP_MS ? "#FF8A70" : "#3FB8B0";
      ctx.fillRect(Math.round(i * step), h - bh, Math.max(1, Math.floor(step) - 1), bh);
    }
  }
  function runFpsTest() {
    if (state.fpsRunning) return;
    state.fpsRunning = true;
    if (els.btnFps) els.btnFps.disabled = true;
    if (els.fpsState) els.fpsState.textContent = "测量中：正在采集 " + FRAME_TARGET + " 帧…";
    var durations = [], last = null, count = 0, startedAt = performance.now();
    drawSpark([]);
    function finish() {
      var sum = 0, slowest = 0, dropped = 0;
      for (var i = 0; i < durations.length; i++) {
        sum += durations[i];
        if (durations[i] > slowest) slowest = durations[i];
        if (durations[i] > DROP_MS) dropped++;
      }
      var avgMs = durations.length ? sum / durations.length : 0;
      var fps = avgMs > 0 ? 1000 / avgMs : 0;
      var measured = durations.length;
      state.fps = { frames: FRAME_TARGET, avgMs: avgMs, fps: fps, slowestMs: slowest, dropped: dropped };
      state.fpsRunning = false;
      drawSpark(durations);
      els.fpsAvg.textContent = fps.toFixed(1) + " fps";
      els.fpsSlow.textContent = slowest.toFixed(1) + " ms";
      els.fpsDrop.textContent = dropped + " / " + measured + " 帧";
      els.fpsState.textContent = measured < 10
        ? "测量未取得足够帧（仅 " + measured + " 帧），请点「重测帧率」再试一次"
        : "测量完成：平均 " + fps.toFixed(1) + " fps，最慢一帧 " + slowest.toFixed(1) + " ms，掉帧 " + dropped + " 帧（阈值 " + DROP_MS + " ms，约 30 fps）";
      if (els.btnFps) els.btnFps.disabled = false;
    }
    function step() {
      /* 用 performance.now() 计时：个别环境下 rAF 传入的时间戳可能不前进，这里只统计间隔为正的帧 */
      var now = performance.now();
      if (last !== null) {
        var gap = now - last;
        if (gap > 0) { durations.push(gap); count++; }
      }
      last = now;
      drawSpark(durations);
      if (count < FRAME_TARGET && now - startedAt < 15000) {
        globalThis.requestAnimationFrame(step);
      } else {
        finish();
      }
    }
    if (globalThis.requestAnimationFrame) globalThis.requestAnimationFrame(step);
    else finish();
  }

  pickInitial();
  fillSelect(els.selA);
  fillSelect(els.selB);
  els.selA.addEventListener("change", function () {
    var v = els.selA.value;
    if (v === state.b) { state.b = state.a; }
    state.a = v;
    render();
  });
  els.selB.addEventListener("change", function () {
    var v = els.selB.value;
    if (v === state.a) { state.a = state.b; }
    state.b = v;
    render();
  });
  els.btnSwap.addEventListener("click", function () {
    var t = state.a; state.a = state.b; state.b = t;
    render();
  });
  els.btnNext.addEventListener("click", function () {
    var n = nextId(state.b);
    if (n === state.a) n = nextId(n);
    state.b = n;
    render();
  });
  els.btnReset.addEventListener("click", function () {
    state.a = DEFAULTS.a; state.b = DEFAULTS.b;
    render();
  });
  els.btnFps.addEventListener("click", function () { runFpsTest(); });

  render();
  globalThis.__compare = {
    state: state,
    render: render,
    set: function (a, b) { if (byId[a]) state.a = a; if (byId[b]) state.b = b; render(); },
    runFpsTest: runFpsTest,
    compareExhibits: compareExhibits
  };
  /* 打开页面后自动跑一次帧率自检（结果可点「重测帧率」刷新） */
  if (globalThis.requestAnimationFrame) globalThis.requestAnimationFrame(function () { runFpsTest(); });
})();