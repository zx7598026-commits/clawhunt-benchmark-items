/*!
 * app.js — 弹道实验室 · 界面逻辑（原创，MIT）
 * 依赖：window.DATA（data.js）与 window.PHYS（physics.js）。零外链、零第三方库、零内联样式色值。
 */
(function () {
  "use strict";

  var DATA = window.DATA, PHYS = window.PHYS;
  if (!DATA || !PHYS) return;

  var THEME_KEY = "lab-theme";
  var STEP_SECONDS = 0.02;
  var reduceMotion = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);

  function $(id) { return document.getElementById(id); }
  function clamp(v, a, b) { return Math.min(b, Math.max(a, v)); }
  function fmt(x, d) { return Number(x).toFixed(d); }
  function make(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined && text !== null) n.textContent = text;
    return n;
  }

  var envById = {}, dragById = {};
  DATA.environments.forEach(function (e) { envById[e.id] = e; });
  DATA.dragPresets.forEach(function (d) { dragById[d.id] = d; });
  var SERIES = DATA.seriesColors;
  var MAX_SAVED = DATA.maxSaved;
  var LEVELS = DATA.levels;

  function levelById(id) {
    for (var i = 0; i < LEVELS.length; i++) if (LEVELS[i].id === id) return LEVELS[i];
    return LEVELS[0];
  }
  function levelIndex(id) {
    for (var i = 0; i < LEVELS.length; i++) if (LEVELS[i].id === id) return i;
    return 0;
  }

  var state = {
    mode: "free",
    theme: "light",
    params: {
      v0: DATA.defaults.v0, angleDeg: DATA.defaults.angleDeg, h0: DATA.defaults.h0,
      env: DATA.defaults.environment, drag: DATA.defaults.drag, wind: DATA.defaults.wind
    },
    levelId: LEVELS[0].id,
    shot: null,
    played: 0,
    launched: false,
    running: false,
    finished: false,
    rafId: 0,
    lastTs: 0,
    saved: [],
    nextSaveId: 1,
    levels: LEVELS.map(function (l) { return { attemptsLeft: l.attempts, best: 0, last: null, cleared: false }; }),
    dataOpen: true
  };

  /* ================= 参数与模拟 ================= */

  function currentPhysics() {
    var env = envById[state.params.env], drag = dragById[state.params.drag];
    return {
      v0: state.params.v0, angleDeg: state.params.angleDeg, h0: state.params.h0,
      g: env.g, k: drag.k, wind: state.params.wind
    };
  }

  function rebuildShot() {
    stopLoop();
    var p = currentPhysics();
    var sim = PHYS.simulate(p);
    var target = state.mode === "challenge" ? levelById(state.levelId).target : null;
    state.shot = {
      samples: sim.samples, summary: sim.summary, params: p, ideal: PHYS.idealSolution(p),
      target: target, envId: state.params.env, dragId: state.params.drag, score: null
    };
    state.played = 0;
    state.launched = false;
    state.running = false;
    state.finished = false;
    renderAll();
  }

  /* 轨迹上 t 时刻的插值点（samples 按时间递增） */
  function sampleAt(samples, t) {
    var n = samples.length;
    if (t <= samples[0].t) return samples[0];
    if (t >= samples[n - 1].t) return samples[n - 1];
    var lo = 0, hi = n - 1;
    while (hi - lo > 1) {
      var mid = (lo + hi) >> 1;
      if (samples[mid].t <= t) lo = mid; else hi = mid;
    }
    var a = samples[lo], b = samples[hi], f = (t - a.t) / Math.max(1e-12, b.t - a.t);
    return {
      t: t, x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f,
      vx: a.vx + (b.vx - a.vx) * f, vy: a.vy + (b.vy - a.vy) * f,
      speed: a.speed + (b.speed - a.speed) * f
    };
  }

  /* ================= 播放控制 ================= */

  function stopLoop() {
    if (state.rafId) { window.cancelAnimationFrame(state.rafId); state.rafId = 0; }
    state.running = false;
  }

  function tick(ts) {
    if (!state.running) return;
    if (!state.lastTs) state.lastTs = ts;
    var dt = Math.min(0.1, Math.max(0, (ts - state.lastTs) / 1000));
    state.lastTs = ts;
    state.played += dt;
    var total = state.shot.summary.tFlight;
    if (state.played >= total) { state.played = total; finishShot(); return; }
    updateLiveOnly();
    state.rafId = window.requestAnimationFrame(tick);
  }

  function startLoop() {
    state.running = true;
    state.lastTs = 0;
    state.rafId = window.requestAnimationFrame(tick);
    renderAll();
  }

  function launchOrToggle() {
    if (!state.shot) return;
    if (state.mode === "challenge") {
      var rec = state.levels[levelIndex(state.levelId)];
      if (!state.running && !(state.launched && !state.finished) && rec.attemptsLeft <= 0) {
        setLevelResult("本关 3 次机会已用完——点「重置本关机会」，或换一关。", "miss");
        return;
      }
    }
    if (state.running) {            // 暂停
      stopLoop();
      renderAll();
      return;
    }
    if (state.launched && !state.finished) {  // 继续
      startLoop();
      return;
    }
    // 新的一次发射
    if (state.mode === "challenge") {
      var rec2 = state.levels[levelIndex(state.levelId)];
      rec2.attemptsLeft = Math.max(0, rec2.attemptsLeft - 1);
      rec2.last = null;
    }
    state.played = 0;
    state.launched = true;
    state.finished = false;
    state.shot.score = null;
    if (reduceMotion) { finishShot(); return; }
    startLoop();
  }

  function stepOnce() {
    if (!state.launched || state.finished || state.running || !state.shot) return;
    state.played = Math.min(state.shot.summary.tFlight, state.played + STEP_SECONDS);
    if (state.played >= state.shot.summary.tFlight) { finishShot(); return; }
    renderAll();
  }

  function finishShot() {
    stopLoop();
    state.played = state.shot.summary.tFlight;
    state.launched = true;
    state.finished = true;
    scoreShot();
    renderAll();
  }

  function resetShot() {
    stopLoop();
    state.played = 0;
    state.launched = false;
    state.finished = false;
    state.shot.score = null;
    renderAll();
  }

  function scoreShot() {
    var sh = state.shot;
    if (!sh || !sh.target) return;
    var ca = PHYS.closestApproach(sh.samples, sh.target);
    var hs = PHYS.hitScore(ca.minDist, sh.target.r);
    var rec = state.levels[levelIndex(state.levelId)];
    sh.score = { points: hs.points, ring: hs.ring, label: hs.label, minDist: ca.minDist, ratio: ca.ratio, t: ca.t, x: ca.x, y: ca.y };
    rec.last = sh.score;
    if (hs.points > rec.best) rec.best = hs.points;
    if (hs.points > 0) rec.cleared = true;
  }

  function setLevelResult(text, cls) {
    var node = $("level-result");
    node.textContent = text;
    node.className = cls || "";
  }

  /* ================= 对比区 ================= */

  function saveShot() {
    var sh = state.shot;
    var msg = $("save-msg");
    if (!sh || !state.finished) {
      msg.textContent = "先完成一次发射（落地后）再保存到对比。";
      msg.className = "save-msg is-warn";
      return false;
    }
    if (state.saved.length >= MAX_SAVED) {
      msg.textContent = "轨迹已达上限（最多 " + MAX_SAVED + " 发），请先清空对比或删除一条。";
      msg.className = "save-msg is-warn";
      return false;
    }
    state.saved.push({
      id: state.nextSaveId++, params: sh.params, summary: sh.summary, samples: sh.samples,
      envId: sh.envId, dragId: sh.dragId
    });
    msg.textContent = "已保存第 " + state.saved.length + " 发轨迹（共 " + state.saved.length + " / " + MAX_SAVED + "）。";
    msg.className = "save-msg";
    renderCompare();
    renderStage();
    renderCharts();
    return true;
  }

  function clearSaved() {
    var msg = $("save-msg");
    if (!state.saved.length) {
      msg.textContent = "对比区已经是空的。";
      msg.className = "save-msg";
      return;
    }
    state.saved = [];
    msg.textContent = "已清空对比轨迹。";
    msg.className = "save-msg";
    renderCompare();
    renderStage();
    renderCharts();
  }

  function removeSaved(id) {
    state.saved = state.saved.filter(function (s) { return s.id !== id; });
    $("save-msg").textContent = "已删除 1 条对比轨迹（还剩 " + state.saved.length + " / " + MAX_SAVED + "）。";
    $("save-msg").className = "save-msg";
    renderCompare();
    renderStage();
    renderCharts();
  }

  function exportCsv() {
    var sh = state.shot;
    if (!sh) return;
    var csv = PHYS.toCsv(sh.samples);
    var blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = "projectile-" + sh.envId + "-v0-" + sh.params.v0 + "-angle-" + sh.params.angleDeg + "-h0-" + sh.params.h0 + ".csv";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
    var msg = $("save-msg");
    msg.textContent = "已导出 CSV：" + sh.samples.length + " 个采样点。";
    msg.className = "save-msg";
  }

  /* ================= 模式与关卡 ================= */

  function applyLevelParams(level) {
    state.params.env = level.environment;
    state.params.drag = level.drag;
    state.params.wind = level.wind;
    state.params.v0 = DATA.defaults.v0;
    state.params.angleDeg = DATA.defaults.angleDeg;
    state.params.h0 = DATA.defaults.h0;
    syncControls();
  }

  function setMode(mode) {
    if (mode !== "free" && mode !== "challenge") return;
    state.mode = mode;
    if (mode === "challenge") applyLevelParams(levelById(state.levelId));
    else {
      // 回到自由实验：保留当前数值参数，环境/阻力/风恢复为与当前值一致的合法可调状态
      syncControls();
    }
    rebuildShot();
  }

  function selectLevel(id) {
    state.levelId = levelById(id).id;
    if (state.mode !== "challenge") state.mode = "challenge";
    applyLevelParams(levelById(state.levelId));
    $("save-msg").textContent = "";
    $("save-msg").className = "save-msg";
    rebuildShot();
    if (window.matchMedia && window.matchMedia("(max-width: 1040px)").matches) {
      var lab = $("lab");
      if (lab && lab.scrollIntoView) lab.scrollIntoView({ block: "start" });
    }
  }

  function nextLevel() {
    var idx = levelIndex(state.levelId);
    if (idx < LEVELS.length - 1) selectLevel(LEVELS[idx + 1].id);
  }

  function retryLevel() {
    var rec = state.levels[levelIndex(state.levelId)];
    rec.attemptsLeft = levelById(state.levelId).attempts;
    rec.last = null;
    if (rec.best === 0) rec.cleared = false;
    $("save-msg").textContent = "";
    $("save-msg").className = "save-msg";
    rebuildShot();
  }

  function totalScore() {
    return state.levels.reduce(function (sum, r) { return sum + r.best; }, 0);
  }

  /* ================= 控件同步 ================= */

  function syncControls() {
    $("in-v0").value = state.params.v0;
    $("in-angle").value = state.params.angleDeg;
    $("in-h0").value = state.params.h0;
    $("in-wind").value = state.params.wind;
    $("in-env").value = state.params.env;
    $("in-drag").value = state.params.drag;
    $("out-v0").textContent = state.params.v0 + " m/s";
    $("out-angle").textContent = state.params.angleDeg + "°";
    $("out-h0").textContent = state.params.h0 + " m";
    $("out-wind").textContent = fmtWind(state.params.wind);
    var locked = state.mode === "challenge";
    ["in-env", "in-drag", "in-wind"].forEach(function (id) { $(id).disabled = locked; });
    $("lock-note").hidden = !locked;
  }

  function fmtWind(w) {
    if (w === 0) return "0 m/s（无风）";
    return (w > 0 ? "+" : "") + w + " m/s（" + (w > 0 ? "顺风" : "逆风") + "）";
  }

  function buildSelects() {
    var envSel = $("in-env"), dragSel = $("in-drag");
    DATA.environments.forEach(function (e) {
      var o = make("option", null, e.name + "（g = " + e.g + " m/s²）");
      o.value = e.id;
      envSel.appendChild(o);
    });
    DATA.dragPresets.forEach(function (d) {
      var o = make("option", null, d.name + "（k = " + d.k + "）");
      o.value = d.id;
      dragSel.appendChild(o);
    });
    // 滑块范围由数据驱动
    ["v0", "angleDeg", "h0", "wind"].forEach(function (key) {
      var lim = DATA.limits[key];
      var input = $("in-" + (key === "angleDeg" ? "angle" : key));
      input.min = lim.min; input.max = lim.max; input.step = lim.step; input.value = lim.default;
    });
  }

  function buildLevelList() {
    var list = $("level-list");
    list.innerHTML = "";
    LEVELS.forEach(function (lv) {
      var li = make("li");
      var btn = make("button", "level-btn");
      btn.type = "button";
      btn.setAttribute("data-level", String(lv.id));
      btn.appendChild(make("span", "lv-name", "第 " + lv.id + " 关 · " + lv.name));
      var meta = make("span", "lv-meta", "");
      btn.appendChild(meta);
      btn.addEventListener("click", function () { selectLevel(lv.id); });
      li.appendChild(btn);
      list.appendChild(li);
    });
  }

  /* ================= 渲染：文字读数 ================= */

  function flightStatus() {
    if (!state.shot) return { text: "未发射", key: "idle" };
    if (!state.launched) return { text: "未发射", key: "idle" };
    if (state.running) return { text: "飞行中", key: "flying" };
    if (state.finished) return { text: state.shot.summary.landed ? "已落地" : "到达 90 s 上限", key: "landed" };
    return { text: "已暂停", key: "paused" };
  }

  function renderReadouts() {
    var sh = state.shot;
    if (!sh) return;
    var sm = sh.summary;
    $("read-range").textContent = fmt(sm.range, 1) + " m";
    $("read-apex").textContent = fmt(sm.apex, 1) + " m";
    $("read-tflight").textContent = fmt(sm.tFlight, 2) + " s";
    var done = state.finished;
    var sub = done ? "本次结果（已落地）" : "预测值（未发射）";
    if (done && !sm.landed) sub = "本次结果（未落地）";
    $("sub-range").textContent = sub;
    $("sub-apex").textContent = sub;
    $("sub-tflight").textContent = sub;
    var p = sh.params;
    $("sub-method").textContent = (p.k === 0
      ? "解析解与 RK4 一致：R = v₀²·sin2θ / g"
      : "RK4 数值积分（二次阻力 k = " + p.k + "，风 " + (p.wind > 0 ? "+" : "") + p.wind + " m/s）");
    updateLiveOnly();
    var fs = flightStatus();
    var pill = $("flight-status");
    pill.textContent = fs.text;
    pill.setAttribute("data-state", fs.key);
    $("btn-launch").textContent = state.running ? "暂停" : (state.launched && !state.finished ? "继续" : "发射");
    $("btn-step").disabled = !(state.launched && !state.finished && !state.running);
  }

  function updateLiveOnly() {
    var sh = state.shot;
    if (!sh) return;
    var q = sampleAt(sh.samples, state.played);
    $("read-live").textContent = fmt(q.t, 2) + " s · " + fmt(q.y, 1) + " m · " + fmt(q.speed, 1) + " m/s";
    if (state.finished && !sh.summary.landed) $("read-live").textContent += "（未落地）";
  }

  function renderMode() {
    var ch = state.mode === "challenge";
    $("mode-free").setAttribute("aria-pressed", ch ? "false" : "true");
    $("mode-challenge").setAttribute("aria-pressed", ch ? "true" : "false");
    $("mode-note").textContent = ch ? "目标挑战：环境、阻力与风已由本关锁定" : "自由实验：所有参数可调";
    $("btn-enter-challenge").hidden = ch;
    // 关卡列表
    var buttons = $("level-list").querySelectorAll(".level-btn");
    for (var i = 0; i < buttons.length; i++) {
      var b = buttons[i], lv = levelById(Number(b.getAttribute("data-level")));
      var rec = state.levels[i];
      b.setAttribute("aria-pressed", (ch && lv.id === state.levelId) ? "true" : "false");
      var meta = b.querySelector(".lv-meta");
      meta.textContent = rec.cleared ? "已通过 " + rec.best + " 分" : "剩 " + rec.attemptsLeft + " 次";
      meta.className = "lv-meta" + (rec.cleared ? " done" : "");
    }
    // 详情
    var level = levelById(state.levelId), lrec = state.levels[levelIndex(state.levelId)];
    $("level-title").textContent = "第 " + level.id + " 关 · " + level.name;
    $("level-hint").textContent = "提示：" + level.hint;
    $("level-env").textContent = envById[level.environment].name + "（g = " + envById[level.environment].g + "） · " +
      dragById[level.drag].name + "（k = " + dragById[level.drag].k + "） · " + (level.wind === 0 ? "无风" : (level.wind > 0 ? "顺风 +" : "逆风 ") + level.wind + " m/s");
    $("level-target").textContent = "x = " + level.target.x + " m，y = " + level.target.y + " m，半径 r = " + level.target.r + " m";
    $("level-attempts").textContent = (lrec.attemptsLeft > 0 ? "● ".repeat(lrec.attemptsLeft).trim() : "无") + "（" + lrec.attemptsLeft + " / " + level.attempts + " 次）";
    if (lrec.last) {
      var l = lrec.last;
      var distTxt = "距靶心 " + fmt(l.minDist, 2) + " m，d / r = " + fmt(l.ratio, 3);
      setLevelResult(l.points > 0 ? l.label + " +" + l.points + " 分（" + distTxt + "）" : "脱靶（" + distTxt + "）", l.points > 0 ? "hit" : "miss");
    } else if (ch && lrec.attemptsLeft <= 0) {
      setLevelResult("本关 3 次机会已用完——点「重置本关机会」，或换一关。", "miss");
    } else {
      setLevelResult(ch ? "尚未发射" : "尚未发射（进入挑战模式后在本关试射）", "");
    }
    $("level-score").textContent = String(totalScore());
    $("btn-retry").hidden = !(ch && lrec.attemptsLeft <= 0);
    var canNext = ch && lrec.cleared && levelIndex(state.levelId) < LEVELS.length - 1;
    $("btn-next").hidden = !canNext;
  }

  /* ================= 渲染：对比表与数据表 ================= */

  function renderCompare() {
    var body = $("compare-body");
    body.innerHTML = "";
    $("compare-count").textContent = state.saved.length + " / " + MAX_SAVED;
    if (!state.saved.length) {
      var tr = make("tr", "empty");
      var td = make("td", null, "还没有保存的轨迹——发射完成后点击「保存到对比」（最多 " + MAX_SAVED + " 发）。");
      td.colSpan = 11;
      tr.appendChild(td);
      body.appendChild(tr);
      return;
    }
    state.saved.forEach(function (s, i) {
      var tr = make("tr");
      var p = s.params, sm = s.summary;
      var c0 = make("td");
      var sw = make("span", "swatch");
      sw.style.background = SERIES[i % SERIES.length];
      c0.appendChild(sw);
      c0.appendChild(document.createTextNode(String(i + 1)));
      tr.appendChild(c0);
      [
        [p.v0, 0], [p.angleDeg, 0], [p.h0, 0],
        [envById[s.envId].name, null], [p.k, 3], [(p.wind > 0 ? "+" : "") + p.wind, null],
        [fmt(sm.range, 2), null], [fmt(sm.apex, 2), null], [fmt(sm.tFlight, 3), null]
      ].forEach(function (cell) {
        var td = make("td", "num", cell[1] === null ? String(cell[0]) : fmt(cell[0], cell[1]));
        tr.appendChild(td);
      });
      var cAct = make("td");
      var del = make("button", "row-del", "删除");
      del.type = "button";
      del.setAttribute("aria-label", "删除第 " + (i + 1) + " 条对比轨迹");
      del.addEventListener("click", function () { removeSaved(s.id); });
      cAct.appendChild(del);
      tr.appendChild(cAct);
      body.appendChild(tr);
    });
  }

  function renderDataTable() {
    var body = $("data-body");
    var sh = state.shot;
    body.innerHTML = "";
    if (!sh) return;
    var rows = [];
    var step = 0.1, k = 0;
    var samples = sh.samples, last = samples[samples.length - 1];
    for (var i = 0; i < samples.length; i++) {
      var target = k * step;
      while (i + 1 < samples.length && samples[i + 1].t <= target + 1e-9) i++;
      if (Math.abs(samples[i].t - target) <= 0.05 + 1e-9 || samples[i].t >= target - 1e-9) {
        if (samples[i].t + 1e-9 >= target) { rows.push(samples[i]); k++; }
      }
    }
    if (!rows.length || rows[rows.length - 1] !== last) rows.push(last);
    if (rows.length > 1200) rows = rows.slice(0, 1200);
    var frag = document.createDocumentFragment();
    rows.forEach(function (s) {
      var tr = make("tr");
      tr.appendChild(make("td", "num", fmt(s.t, 3)));
      tr.appendChild(make("td", "num", fmt(s.x, 2)));
      tr.appendChild(make("td", "num", fmt(s.y, 2)));
      tr.appendChild(make("td", "num", fmt(s.vx, 2)));
      tr.appendChild(make("td", "num", fmt(s.vy, 2)));
      tr.appendChild(make("td", "num", fmt(s.speed, 2)));
      frag.appendChild(tr);
    });
    body.appendChild(frag);
  }

  function setDataOpen(open) {
    state.dataOpen = !!open;
    $("data-panel").hidden = !state.dataOpen;
    var btn = $("btn-data");
    btn.setAttribute("aria-expanded", state.dataOpen ? "true" : "false");
    btn.textContent = state.dataOpen ? "收起数据表" : "展开数据表";
  }

  /* ================= 渲染：画布 ================= */

  var paletteCache = { theme: null, value: null };

  function readPalette() {
    if (paletteCache.theme === state.theme && paletteCache.value) return paletteCache.value;
    var cs = window.getComputedStyle(document.documentElement);
    function v(name) { return cs.getPropertyValue(name).trim(); }
    var pal = {
      sky: v("--sky"), grid: v("--grid"), ink: v("--ink"), muted: v("--muted"), line: v("--line"),
      surface: v("--surface"), surface2: v("--surface-2"), accent: v("--accent"), accentInk: v("--accent-ink"),
      ok: v("--ok"), warn: v("--warn"),
      series: [v("--series-1"), v("--series-2"), v("--series-3")]
    };
    paletteCache = { theme: state.theme, value: pal };
    return pal;
  }

  function rgba(hex, alpha) {
    var h = String(hex || "").trim();
    if (h.charAt(0) !== "#") return h;
    if (h.length === 4) h = "#" + h.charAt(1) + h.charAt(1) + h.charAt(2) + h.charAt(2) + h.charAt(3) + h.charAt(3);
    var n = parseInt(h.slice(1), 16);
    return "rgba(" + ((n >> 16) & 255) + "," + ((n >> 8) & 255) + "," + (n & 255) + "," + alpha + ")";
  }

  function prepCanvas(canvas, aspect) {
    var cssW = canvas.clientWidth || canvas.parentNode.clientWidth || 0;
    if (!cssW) return null;
    var cssH = Math.round(cssW * aspect);
    var dpr = Math.min(3, window.devicePixelRatio || 1);
    var w = Math.round(cssW * dpr), h = Math.round(cssH * dpr);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    var ctx = canvas.getContext("2d");
    if (!ctx) return null;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx: ctx, w: cssW, h: cssH };
  }

  function niceStep(span, targetCount) {
    var raw = span / Math.max(1, targetCount);
    var mag = Math.pow(10, Math.floor(Math.log(raw) / Math.LN10));
    var norm = raw / mag;
    var step = norm <= 1 ? 1 : norm <= 2 ? 2 : norm <= 5 ? 5 : 10;
    return step * mag;
  }

  function strokePath(ctx, samples, xFn, yFn, upToT, stride) {
    ctx.beginPath();
    var started = false;
    for (var i = 0; i < samples.length; i += stride) {
      var s = samples[i];
      if (upToT !== undefined && s.t > upToT) break;
      var X = xFn(s), Y = yFn(s);
      if (!started) { ctx.moveTo(X, Y); started = true; } else ctx.lineTo(X, Y);
    }
    var last = samples[samples.length - 1];
    if (upToT === undefined) { ctx.lineTo(xFn(last), yFn(last)); }
    else if (upToT >= last.t) { ctx.lineTo(xFn(last), yFn(last)); }
    else {
      var q = sampleAt(samples, upToT);
      ctx.lineTo(xFn(q), yFn(q));
    }
    ctx.stroke();
  }

  function drawStage() {
    var canvas = $("stage");
    var g = prepCanvas(canvas, 420 / 760);
    if (!g) return;
    var ctx = g.ctx, W = g.w, H = g.h, c = readPalette();
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = c.sky;
    ctx.fillRect(0, 0, W, H);

    var sh = state.shot;
    if (!sh) return;
    var tgt = sh.target;
    var maxX = Math.max(sh.summary.range, 1), maxY = Math.max(sh.summary.apex, sh.params.h0, 1);
    state.saved.forEach(function (sv) {
      maxX = Math.max(maxX, sv.summary.range);
      maxY = Math.max(maxY, sv.summary.apex, sv.params.h0);
    });
    if (tgt) { maxX = Math.max(maxX, tgt.x + tgt.r * 1.3); maxY = Math.max(maxY, tgt.y + tgt.r * 1.35); }
    maxX = Math.max(maxX * 1.06, 5);
    maxY = Math.max(maxY * 1.12, 2);

    var padL = 44, padR = 16, padT = 16, padB = 34;
    var sc = Math.min((W - padL - padR) / maxX, (H - padT - padB) / maxY);
    var groundY = H - padB;
    function px(x) { return padL + x * sc; }
    function py(y) { return groundY - y * sc; }
    var mono = "11px " + (window.getComputedStyle(document.documentElement).getPropertyValue("--font-mono") || "monospace");

    // 网格与刻度
    var stepX = niceStep(maxX, 7), stepY = niceStep(maxY, 5);
    ctx.lineWidth = 1;
    ctx.font = mono;
    ctx.fillStyle = c.muted;
    ctx.strokeStyle = c.grid;
    for (var gx = 0; gx <= maxX + 1e-9; gx += stepX) {
      var X = px(gx);
      ctx.beginPath(); ctx.moveTo(X, padT); ctx.lineTo(X, groundY); ctx.stroke();
      ctx.textAlign = "center"; ctx.textBaseline = "top";
      ctx.fillText(String(Math.round(gx * 10) / 10), X, groundY + 7);
    }
    for (var gy = 0; gy <= maxY + 1e-9; gy += stepY) {
      var Y = py(gy);
      ctx.beginPath(); ctx.moveTo(padL, Y); ctx.lineTo(W - padR, Y); ctx.stroke();
      ctx.textAlign = "right"; ctx.textBaseline = "middle";
      ctx.fillText(String(Math.round(gy * 10) / 10), padL - 6, Y);
    }
    // 地面与轴标题
    ctx.strokeStyle = c.ink; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(padL - 8, groundY); ctx.lineTo(W - padR, groundY); ctx.stroke();
    ctx.fillStyle = c.muted; ctx.textAlign = "right"; ctx.textBaseline = "bottom";
    ctx.fillText("x / m", W - padR, H - 2);
    ctx.textAlign = "left";
    ctx.fillText("y / m", 4, padT + 2);

    // 发射台
    var baseX = px(0), baseY = py(sh.params.h0);
    ctx.fillStyle = c.line;
    ctx.fillRect(baseX - 5, baseY, 10, groundY - baseY);
    ctx.beginPath(); ctx.ellipse(baseX, baseY, 9, 4, 0, 0, Math.PI * 2); ctx.fill();

    // 已保存的对比轨迹
    state.saved.forEach(function (sv, i) {
      ctx.strokeStyle = c.series[i % c.series.length];
      ctx.globalAlpha = 0.9;
      ctx.lineWidth = 2.5;
      ctx.lineJoin = "round";
      var strideSav = Math.max(1, Math.floor(sv.samples.length / 700));
      strokePath(ctx, sv.samples, function (s) { return px(s.x); }, function (s) { return py(s.y); }, undefined, strideSav);
      ctx.globalAlpha = 1;
    });

    // 靶环（挑战模式）
    if (tgt) {
      var tx = px(tgt.x), ty = py(tgt.y);
      var R = tgt.r * sc;
      var rings = PHYS.RINGS;
      ctx.fillStyle = rgba(c.accent, 0.1);
      ctx.beginPath(); ctx.arc(tx, ty, R, 0, Math.PI * 2); ctx.fill();
      for (var ri = 0; ri < rings.length; ri++) {
        ctx.beginPath(); ctx.arc(tx, ty, R * rings[ri], 0, Math.PI * 2);
        ctx.strokeStyle = c.accent; ctx.lineWidth = ri === rings.length - 1 ? 2.5 : 2; ctx.stroke();
      }
      ctx.beginPath(); ctx.moveTo(tx - 6, ty); ctx.lineTo(tx + 6, ty); ctx.moveTo(tx, ty - 6); ctx.lineTo(tx, ty + 6);
      ctx.strokeStyle = c.accent; ctx.lineWidth = 1.5; ctx.stroke();
      // 命中点标记
      if (sh.score && state.finished) {
        var hx = px(sh.score.x), hy = py(sh.score.y);
        ctx.beginPath(); ctx.arc(hx, hy, 5, 0, Math.PI * 2);
        ctx.fillStyle = sh.score.points > 0 ? c.ok : c.warn; ctx.fill();
        ctx.strokeStyle = c.surface; ctx.lineWidth = 2; ctx.stroke();
      }
    }

    // 当前轨迹：全程预测（虚线淡） + 已飞行段（实线）
    var strideCur = Math.max(1, Math.floor(sh.samples.length / 900));
    ctx.save();
    ctx.setLineDash([4, 6]);
    ctx.strokeStyle = rgba(c.accent, 0.55);
    ctx.lineWidth = 2;
    ctx.lineJoin = "round";
    strokePath(ctx, sh.samples, function (s) { return px(s.x); }, function (s) { return py(s.y); }, undefined, strideCur);
    ctx.restore();
    if (state.launched) {
      ctx.strokeStyle = c.accent; ctx.lineWidth = 3.5; ctx.lineJoin = "round"; ctx.lineCap = "round";
      strokePath(ctx, sh.samples, function (s) { return px(s.x); }, function (s) { return py(s.y); }, Math.min(state.played, sh.summary.tFlight), strideCur);
      // 小球与速度矢量
      var q = sampleAt(sh.samples, state.played);
      var bx = px(q.x), by = py(q.y);
      var sp = Math.hypot(q.vx, q.vy);
      if (sp > 1e-6 && state.played > 0.001) {
        var len = clamp(10 + sp * 0.9, 16, 64);
        var ex = bx + (q.vx / sp) * len, ey = by - (q.vy / sp) * len;
        ctx.strokeStyle = c.ink; ctx.fillStyle = c.ink; ctx.lineWidth = 2.5; ctx.lineCap = "round";
        ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(ex, ey); ctx.stroke();
        var ang = Math.atan2(ey - by, ex - bx);
        ctx.beginPath();
        ctx.moveTo(ex, ey);
        ctx.lineTo(ex - 9 * Math.cos(ang - 0.42), ey - 9 * Math.sin(ang - 0.42));
        ctx.lineTo(ex - 9 * Math.cos(ang + 0.42), ey - 9 * Math.sin(ang + 0.42));
        ctx.closePath(); ctx.fill();
      }
      ctx.beginPath(); ctx.arc(bx, by, 7, 0, Math.PI * 2);
      ctx.fillStyle = c.accent; ctx.fill();
      ctx.strokeStyle = c.surface; ctx.lineWidth = 2; ctx.stroke();
    }

    // 左上角图例
    ctx.font = mono; ctx.textAlign = "left"; ctx.textBaseline = "top";
    ctx.fillStyle = c.ink;
    var p = sh.params;
    ctx.fillText("v₀ " + p.v0 + " m/s · θ " + p.angleDeg + "° · h₀ " + p.h0 + " m · g " + p.g + " · k " + p.k + " · 风 " + (p.wind > 0 ? "+" : "") + p.wind, padL + 8, padT + 4);
    if (state.saved.length) {
      ctx.fillStyle = c.muted;
      ctx.fillText("已保存 " + state.saved.length + " 发对比轨迹（彩色实线）", padL + 8, padT + 20);
    }
  }

  function drawChart(canvasId, kind) {
    var canvas = $(canvasId);
    var g = prepCanvas(canvas, 210 / 380);
    if (!g) return;
    var ctx = g.ctx, W = g.w, H = g.h, c = readPalette();
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = c.surface;
    ctx.fillRect(0, 0, W, H);
    var sh = state.shot;
    if (!sh) return;

    var value = kind === "height"
      ? function (s) { return s.y; }
      : function (s) { return s.speed; };
    var tMax = Math.max(0.5, sh.summary.tFlight * 1.04);
    var vMax = 0;
    [sh].concat(state.saved).forEach(function (it) {
      var ss = it.samples;
      for (var i = 0; i < ss.length; i += 3) vMax = Math.max(vMax, value(ss[i]));
    });
    vMax = Math.max(vMax * 1.12, 1);

    var padL = 42, padR = 12, padT = 10, padB = 26;
    function X(t) { return padL + (t / tMax) * (W - padL - padR); }
    function Y(v) { return H - padB - (v / vMax) * (H - padT - padB); }
    var mono = "10px " + (window.getComputedStyle(document.documentElement).getPropertyValue("--font-mono") || "monospace");

    // 网格与刻度
    ctx.font = mono; ctx.lineWidth = 1; ctx.strokeStyle = c.grid; ctx.fillStyle = c.muted;
    for (var k = 0; k <= 3; k++) {
      var vv = (vMax / 3) * k, yy = Y(vv);
      ctx.beginPath(); ctx.moveTo(padL, yy); ctx.lineTo(W - padR, yy); ctx.stroke();
      ctx.textAlign = "right"; ctx.textBaseline = "middle";
      ctx.fillText(vMax >= 20 ? String(Math.round(vv)) : vv.toFixed(1), padL - 5, yy);
    }
    var tStep = niceStep(tMax, 4);
    ctx.textAlign = "center"; ctx.textBaseline = "top";
    for (var tt = 0; tt <= tMax + 1e-9; tt += tStep) {
      var xx = X(tt);
      ctx.beginPath(); ctx.moveTo(xx, padT); ctx.lineTo(xx, H - padB); ctx.stroke();
      ctx.fillText(tt.toFixed(tStep < 1 ? 1 : 0), xx, H - padB + 6);
    }
    ctx.strokeStyle = c.ink; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(padL, H - padB); ctx.lineTo(W - padR, H - padB); ctx.stroke();
    ctx.textAlign = "right"; ctx.textBaseline = "bottom";
    ctx.fillText("t / s", W - padR, H - 1);

    function fx(s) { return X(s.t); }
    function fy(s) { return Y(value(s)); }

    // 已保存的曲线
    state.saved.forEach(function (sv, i) {
      ctx.save();
      ctx.strokeStyle = c.series[i % c.series.length]; ctx.globalAlpha = 0.65; ctx.lineWidth = 1.8; ctx.lineJoin = "round";
      strokePath(ctx, sv.samples, fx, fy, undefined, Math.max(1, Math.floor(sv.samples.length / 500)));
      ctx.restore();
    });

    var curUpTo = state.launched ? Math.min(state.played, sh.summary.tFlight) : undefined;
    var st = Math.max(1, Math.floor(sh.samples.length / 500));
    if (state.launched) {
      ctx.save();
      ctx.setLineDash([3, 4]); ctx.strokeStyle = rgba(c.accent, 0.45); ctx.lineWidth = 1.6;
      strokePath(ctx, sh.samples, fx, fy, undefined, st);
      ctx.restore();
    }
    ctx.strokeStyle = c.accent; ctx.lineWidth = 2.4; ctx.lineJoin = "round"; ctx.lineCap = "round";
    strokePath(ctx, sh.samples, fx, fy, curUpTo, st);

    if (state.launched) {
      var q = sampleAt(sh.samples, state.played);
      var qx = X(q.t), qy = Y(value(q));
      ctx.save();
      ctx.setLineDash([3, 3]); ctx.strokeStyle = c.muted; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(qx, padT); ctx.lineTo(qx, H - padB); ctx.stroke();
      ctx.restore();
      ctx.beginPath(); ctx.arc(qx, qy, 4.5, 0, Math.PI * 2);
      ctx.fillStyle = c.accent; ctx.fill();
      ctx.strokeStyle = c.surface; ctx.lineWidth = 1.5; ctx.stroke();
    }
  }

  function renderStage() { drawStage(); }
  function renderCharts() {
    drawChart("chart-height", "height");
    drawChart("chart-speed", "speed");
  }

  function renderAll() {
    renderMode();
    renderReadouts();
    renderCompare();
    renderDataTable();
    renderStage();
    renderCharts();
  }

  /* ================= 主题 ================= */

  function applyTheme(theme, persist) {
    state.theme = theme === "dark" ? "dark" : "light";
    document.documentElement.setAttribute("data-theme", state.theme);
    if (persist) {
      try { window.localStorage.setItem(THEME_KEY, state.theme); } catch (e) { /* 本地存储不可用时忽略 */ }
    }
    var btn = $("btn-theme");
    if (btn) {
      btn.setAttribute("aria-pressed", state.theme === "dark" ? "true" : "false");
      btn.setAttribute("aria-label", state.theme === "dark" ? "切换到浅色主题" : "切换到深色主题");
      btn.textContent = state.theme === "dark" ? "浅色" : "深色";
    }
    paletteCache = { theme: null, value: null };
    renderStage();
    renderCharts();
  }

  function initTheme() {
    var stored = null;
    try { stored = window.localStorage.getItem(THEME_KEY); } catch (e) { stored = null; }
    var prefersDark = !!(window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches);
    var theme = stored === "dark" || stored === "light" ? stored : (prefersDark ? "dark" : "light");
    applyTheme(theme, false);
  }

  /* ================= 事件绑定 ================= */

  function bindEvents() {
    $("in-v0").addEventListener("input", function (e) { state.params.v0 = Number(e.target.value); $("out-v0").textContent = state.params.v0 + " m/s"; rebuildShot(); });
    $("in-angle").addEventListener("input", function (e) { state.params.angleDeg = Number(e.target.value); $("out-angle").textContent = state.params.angleDeg + "°"; rebuildShot(); });
    $("in-h0").addEventListener("input", function (e) { state.params.h0 = Number(e.target.value); $("out-h0").textContent = state.params.h0 + " m"; rebuildShot(); });
    $("in-wind").addEventListener("input", function (e) { state.params.wind = Number(e.target.value); $("out-wind").textContent = fmtWind(state.params.wind); rebuildShot(); });
    ["in-env", "in-drag"].forEach(function (id) {
      $(id).addEventListener("change", function (e) {
        if (id === "in-env") state.params.env = e.target.value; else state.params.drag = e.target.value;
        rebuildShot();
      });
    });
    $("controls").addEventListener("submit", function (e) { e.preventDefault(); launchOrToggle(); });
    $("btn-step").addEventListener("click", stepOnce);
    $("btn-reset").addEventListener("click", resetShot);
    $("btn-save").addEventListener("click", saveShot);
    $("btn-clear").addEventListener("click", clearSaved);
    $("btn-csv").addEventListener("click", exportCsv);
    $("mode-free").addEventListener("click", function () { setMode("free"); });
    $("mode-challenge").addEventListener("click", function () { setMode("challenge"); });
    $("btn-enter-challenge").addEventListener("click", function () {
      setMode("challenge");
      var btn = $("btn-launch");
      if (btn && btn.scrollIntoView) btn.scrollIntoView({ block: "center" });
    });
    $("btn-next").addEventListener("click", nextLevel);
    $("btn-retry").addEventListener("click", retryLevel);
    $("btn-data").addEventListener("click", function () { setDataOpen(!state.dataOpen); });
    $("btn-theme").addEventListener("click", function () {
      applyTheme(state.theme === "dark" ? "light" : "dark", true);
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" || e.key === "Esc") {
        if (state.dataOpen && !e.defaultPrevented && !e.altKey && !e.ctrlKey && !e.metaKey) {
          setDataOpen(false);
          $("btn-data").focus();
        }
      }
    });
    var resizeTimer = 0;
    window.addEventListener("resize", function () {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(function () { renderStage(); renderCharts(); }, 80);
    });
    if (window.matchMedia) {
      var mq = window.matchMedia("(prefers-reduced-motion: reduce)");
      var onChange = function (ev) { reduceMotion = !!ev.matches; };
      if (mq.addEventListener) mq.addEventListener("change", onChange);
    }
  }

  /* ================= 调试接口（供自动化测试读取状态） ================= */

  function exposeLab() {
    window.__lab = {
      get params() { return Object.assign({}, state.params); },
      get shot() {
        var sh = state.shot;
        return {
          time: state.played, running: state.running, launched: state.launched, finished: state.finished,
          mode: state.mode, levelId: state.levelId, target: sh ? sh.target : null, score: sh ? sh.score : null,
          params: sh ? sh.params : null,
          summary: sh ? Object.assign({}, sh.summary) : null
        };
      },
      get saved() { return state.saved.map(function (s) { return { id: s.id, params: s.params, summary: s.summary }; }); },
      get levels() { return state.levels.map(function (r) { return Object.assign({}, r); }); },
      get totalScore() { return totalScore(); },
      get dataOpen() { return state.dataOpen; },
      get theme() { return state.theme; },
      launch: launchOrToggle,
      step: stepOnce,
      reset: resetShot,
      save: saveShot,
      clear: clearSaved,
      setMode: setMode,
      selectLevel: selectLevel,
      applyTheme: function (t) { applyTheme(t, true); }
    };
  }

  /* ================= 启动 ================= */

  function init() {
    buildSelects();
    buildLevelList();
    syncControls();
    bindEvents();
    initTheme();
    exposeLab();
    rebuildShot();
    setDataOpen(true);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
