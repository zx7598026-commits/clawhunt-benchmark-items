/*!
 * 澄川储能官网 · app.js — 按 body[data-page] 初始化页面
 * 依赖：js/data.js（window.CC_DATA）、js/calc.js（window.Calc）。经典脚本，不联网、不加载任何外部资源。
 * 存储键：主题 cc-theme；询价记录 cc-leads-v1（最多 20 条，仅本机）。
 */
(function () {
  "use strict";

  var DATA = window.CC_DATA;
  var Calc = window.Calc;
  if (!DATA || !Calc) { return; }
  var doc = document;
  var root = doc.documentElement;
  var THEME_KEY = "cc-theme";
  var LEADS_KEY = "cc-leads-v1";
  var MAX_LEADS = 20;

  /* ---------- 小工具 ---------- */
  function $(id) { return doc.getElementById(id); }
  function el(tag, cls, text) {
    var node = doc.createElement(tag);
    if (cls) { node.className = cls; }
    if (text !== undefined && text !== null) { node.textContent = String(text); }
    return node;
  }
  function on(node, type, fn) { if (node) { node.addEventListener(type, fn); } }
  function cssVar(name) { return window.getComputedStyle(root).getPropertyValue(name).trim(); }
  function withAlpha(color, alpha) {
    var h = String(color || "").trim();
    if (h.charAt(0) !== "#") { return h; }
    if (h.length === 4) { h = "#" + h.charAt(1) + h.charAt(1) + h.charAt(2) + h.charAt(2) + h.charAt(3) + h.charAt(3); }
    if (h.length !== 7) { return h; }
    var n = parseInt(h.slice(1), 16);
    return "rgba(" + ((n >> 16) & 255) + ", " + ((n >> 8) & 255) + ", " + (n & 255) + ", " + alpha + ")";
  }
  function reducedMotion() { return !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches); }

  /* ---------- 主题切换 ---------- */
  function currentTheme() {
    var t = root.getAttribute("data-theme");
    if (t === "light" || t === "dark") { return t; }
    return (window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches) ? "dark" : "light";
  }
  function syncThemeButton() {
    var btn = $("btn-theme");
    if (!btn) { return; }
    var dark = currentTheme() === "dark";
    btn.setAttribute("aria-label", dark ? "切换主题：当前为深色，点击改为浅色" : "切换主题：当前为浅色，点击改为深色");
    btn.setAttribute("aria-pressed", dark ? "true" : "false");
    var label = btn.querySelector(".theme-label");
    if (label) { label.textContent = dark ? "浅色" : "深色"; }
  }
  function initTheme() {
    var btn = $("btn-theme");
    if (!btn) { return; }
    syncThemeButton();
    on(btn, "click", function () {
      var next = currentTheme() === "dark" ? "light" : "dark";
      root.setAttribute("data-theme", next);
      try { window.localStorage.setItem(THEME_KEY, next); } catch (e) { /* 隐私模式下忽略 */ }
      syncThemeButton();
      doc.dispatchEvent(new CustomEvent("cc:themechange"));
    });
    if (window.matchMedia) {
      var mq = window.matchMedia("(prefers-color-scheme: dark)");
      var handler = function () { syncThemeButton(); doc.dispatchEvent(new CustomEvent("cc:themechange")); };
      if (mq.addEventListener) { mq.addEventListener("change", handler); } else if (mq.addListener) { mq.addListener(handler); }
    }
  }

  /* ---------- 移动端导航 ---------- */
  function initNav() {
    var btn = $("btn-nav");
    var nav = $("site-nav");
    if (!btn || !nav) { return; }
    function setOpen(open) {
      nav.classList.toggle("open", open);
      btn.setAttribute("aria-expanded", open ? "true" : "false");
      btn.setAttribute("aria-label", open ? "关闭导航菜单" : "打开导航菜单");
      btn.textContent = open ? "关闭" : "菜单";
    }
    on(btn, "click", function () { setOpen(!nav.classList.contains("open")); });
    on(nav, "click", function (e) { if (e.target && e.target.closest && e.target.closest("a")) { setOpen(false); } });
    on(doc, "keydown", function (e) { if ((e.key === "Escape" || e.key === "Esc") && nav.classList.contains("open")) { setOpen(false); btn.focus(); } });
    on(window, "resize", function () { if (window.innerWidth > 880) { setOpen(false); } });
  }

  /* ---------- 进入视口的轻微淡入（有兜底：0.9 秒后全部显示） ---------- */
  function initReveal() {
    if (reducedMotion() || !("IntersectionObserver" in window)) { return; }
    var nodes = Array.prototype.slice.call(doc.querySelectorAll("main .section-head, main .pain-card, main .product-card, main .step-card, main .stat-card, main .chart-card, main .cta-panel, main .panel"));
    if (!nodes.length) { return; }
    nodes.forEach(function (n) { n.classList.add("reveal"); });
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); } });
    }, { rootMargin: "0px 0px -6% 0px", threshold: 0.04 });
    nodes.forEach(function (n) { io.observe(n); });
    window.setTimeout(function () { nodes.forEach(function (n) { n.classList.add("in"); }); }, 900);
  }

  /* ============================================================
   * 产品与选型页：规格对比表 + 选型向导
   * ============================================================ */
  function renderCompare() {
    var table = $("compare-table");
    if (!table) { return; }
    var models = DATA.models;
    var thead = el("thead");
    var headRow = el("tr");
    var th0 = el("th", null, "参数");
    th0.scope = "col";
    headRow.appendChild(th0);
    models.forEach(function (m) {
      var th = el("th");
      th.scope = "col";
      th.setAttribute("data-model", m.id);
      th.appendChild(el("span", "compare-name", m.name));
      th.appendChild(el("small", "compare-sub", m.sub));
      headRow.appendChild(th);
    });
    thead.appendChild(headRow);
    table.appendChild(thead);

    var tbody = el("tbody");
    function bestFlags(values, higherIsBetter) {
      var best = higherIsBetter ? Math.max.apply(null, values) : Math.min.apply(null, values);
      var worst = higherIsBetter ? Math.min.apply(null, values) : Math.max.apply(null, values);
      if (best === worst) { return values.map(function () { return false; }); }
      return values.map(function (v) { return v === best; });
    }
    function textRow(label, texts, flags, mono) {
      var tr = el("tr");
      var th = el("th", null, label);
      th.scope = "row";
      tr.appendChild(th);
      texts.forEach(function (t, i) {
        var td = el("td", (mono ? "num-cell " : "") + (flags && flags[i] ? "best" : ""), t);
        tr.appendChild(td);
      });
      tbody.appendChild(tr);
    }
    function numRow(label, values, higherIsBetter, fmt) {
      textRow(label, values.map(fmt), bestFlags(values, higherIsBetter), true);
    }
    textRow("定位", models.map(function (m) { return m.badge; }), null, false);
    numRow("额定功率（kW）", models.map(function (m) { return m.powerKw; }), true, String);
    numRow("额定容量（kWh）", models.map(function (m) { return m.capacityKwh; }), true, String);
    numRow("系统效率", models.map(function (m) { return m.efficiency; }), true, function (v) { return v.toFixed(2); });
    numRow("参考单价（元/Wh）", models.map(function (m) { return m.pricePerWh; }), false, function (v) { return v.toFixed(2); });
    numRow("单柜参考投资（万元）", models.map(function (m) { return m.capacityKwh * Math.round(m.pricePerWh * 1000) / 10000; }), false, function (v) { return v.toFixed(2); });
    numRow("电芯循环寿命（次）", models.map(function (m) { return m.cycleLife; }), true, String);
    numRow("质保期（年）", models.map(function (m) { return m.warrantyYears; }), true, String);
    textRow("适用配变", models.map(function (m) { return m.fit; }), null, false);

    var featRow = el("tr");
    var featTh = el("th", null, "核心特点");
    featTh.scope = "row";
    featRow.appendChild(featTh);
    models.forEach(function (m) {
      var td = el("td");
      var ul = el("ul");
      m.features.forEach(function (f) { ul.appendChild(el("li", null, f)); });
      td.appendChild(ul);
      featRow.appendChild(td);
    });
    tbody.appendChild(featRow);

    var goRow = el("tr");
    var goTh = el("th", null, "测算");
    goTh.scope = "row";
    goRow.appendChild(goTh);
    models.forEach(function (m) {
      var td = el("td");
      var a = el("a", "btn btn-ghost", "去测算 →");
      a.setAttribute("href", "calculator.html?model=" + m.id);
      a.setAttribute("aria-label", "用 " + m.name + " 去测算收益");
      td.appendChild(a);
      goRow.appendChild(td);
    });
    tbody.appendChild(goRow);
    table.appendChild(tbody);
  }

  function initSizer() {
    var range = $("sz-kva");
    if (!range) { return; }
    var outKva = $("sz-kva-out");
    var outPower = $("sz-power");
    var outCap = $("sz-capacity");
    var outModel = $("sz-model");
    var outNote = $("sz-note");
    var go = $("sz-go");
    var chips = Array.prototype.slice.call(doc.querySelectorAll(".sizer-presets .chip"));
    function update() {
      var r = Calc.recommend(DATA, Number(range.value));
      if (!r) { return; }
      outKva.textContent = r.kva + " kVA";
      outPower.textContent = r.powerKw + " kW";
      outCap.textContent = r.capacityKwh + " kWh";
      outModel.textContent = r.modelName + " " + r.modelSub;
      outNote.textContent = r.note;
      if (go) {
        go.setAttribute("href", "calculator.html?model=" + r.modelId);
        go.textContent = "用 " + r.modelName + " 去测算 →";
      }
      range.setAttribute("aria-valuetext", r.kva + " kVA，推荐 " + r.modelName);
      chips.forEach(function (c) { c.setAttribute("aria-pressed", String(Number(c.getAttribute("data-kva")) === r.kva)); });
    }
    on(range, "input", update);
    on(range, "change", update);
    chips.forEach(function (c) {
      on(c, "click", function () { range.value = c.getAttribute("data-kva"); update(); });
    });
    update();
  }

  /* ============================================================
   * 收益测算页
   * ============================================================ */
  function initCalculator() {
    var form = $("calc-form");
    if (!form) { return; }
    var selModel = $("cf-model");
    var inSpread = $("cf-spread");
    var inDays = $("cf-days");
    var outSpread = $("cf-spread-out");
    var outDays = $("cf-days-out");
    var cycleInputs = Array.prototype.slice.call(form.querySelectorAll('input[name="cycles"]'));
    var out = {
      revenue: $("out-revenue"), invest: $("out-invest"), om: $("out-om"), net: $("out-net"),
      payback: $("out-payback"), co2: $("out-co2"), lifetime: $("out-lifetime"),
      discharge: $("out-discharge"), unit: $("out-unit"), lifeSub: $("out-lifetime-sub"), hint: $("cf-model-hint")
    };
    var canvas = $("cf-chart");
    var lastResult = null;
    var lastModel = null;

    function readParams() {
      var cycles = 1;
      cycleInputs.forEach(function (r) { if (r.checked) { cycles = Number(r.value); } });
      return { spread: Number(inSpread.value), cycles: cycles, days: Number(inDays.value) };
    }
    function applyQuery() {
      var query = String(window.location.search || "").replace(/^\?/, "").split("&");
      for (var i = 0; i < query.length; i++) {
        var kv = query[i].split("=");
        if (kv[0] === "model" && Calc.modelById(DATA.models, kv[1])) { selModel.value = kv[1]; }
        if (kv[0] === "spread" && kv[1] !== "" && !isNaN(Number(kv[1]))) { inSpread.value = kv[1]; }
        if (kv[0] === "cycles" && (kv[1] === "1" || kv[1] === "2")) {
          cycleInputs.forEach(function (r) { r.checked = r.value === kv[1]; });
        }
        if (kv[0] === "days" && kv[1] !== "" && !isNaN(Number(kv[1]))) { inDays.value = kv[1]; }
      }
    }
    function update() {
      var p = readParams();
      var m = Calc.modelById(DATA.models, selModel.value) || DATA.models[0];
      var r = Calc.arbitrageForModel(DATA, m.id, p);
      if (!r) { return; }
      lastResult = r;
      lastModel = m;
      outSpread.textContent = p.spread.toFixed(2) + " 元/kWh";
      outDays.textContent = p.days + " 天";
      out.revenue.textContent = Calc.formatWan(r.annualRevenue);
      out.invest.textContent = Calc.formatWan(r.investment);
      out.om.textContent = Calc.formatWan(r.annualOm);
      out.net.textContent = Calc.formatWan(r.annualNet);
      out.payback.textContent = Calc.formatPayback(r.paybackYears);
      out.co2.textContent = Calc.formatTons(r.co2TonsPerYear);
      out.lifetime.textContent = Calc.formatWan(r.lifetimeNet);
      out.discharge.textContent = Calc.formatKwh(r.annualDischargeKwh);
      out.unit.textContent = m.pricePerWh.toFixed(2) + " 元/Wh";
      out.hint.textContent = "单价 " + m.pricePerWh.toFixed(2) + " 元/Wh、系统效率 " + m.efficiency.toFixed(2) + "，来自该型号参数。";
      out.lifeSub.textContent = "年净收益 × " + r.input.lifetimeYears + " 年 − 初始投资 " + Calc.formatWan(r.investment);
      inSpread.setAttribute("aria-valuetext", p.spread.toFixed(2) + " 元/kWh");
      inDays.setAttribute("aria-valuetext", p.days + " 天");
      selModel.setAttribute("aria-valuetext", m.name + "，" + m.capacityKwh + " kWh");
      drawChart(r);
    }

    /* 画 10 年累计净收益曲线：颜色全部取自 CSS 变量，随主题重绘 */
    function drawChart(r) {
      if (!canvas || !canvas.getContext) { return; }
      var rect = canvas.getBoundingClientRect();
      var w = Math.max(260, Math.round(rect.width || 600));
      var h = Math.max(200, Math.round(rect.height || 280));
      var dpr = Math.min(3, window.devicePixelRatio || 1);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      var ctx = canvas.getContext("2d");
      if (!ctx) { return; }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      var cLine = cssVar("--chart-1");
      var cGrid = cssVar("--c-grid");
      var cText = cssVar("--c-muted");
      var cInk = cssVar("--c-ink");
      var cPay = cssVar("--c-ok");
      var cAccent2 = cssVar("--c-accent-2");
      var mono = cssVar("--font-mono") || "monospace";
      var sans = cssVar("--font-sans") || "sans-serif";

      var padL = 54, padR = 18, padT = 22, padB = 34;
      var plotW = w - padL - padR, plotH = h - padT - padB;
      var data = r.yearly;
      var lastYear = data.length - 1;
      var lo = Math.min(0, Math.min.apply(null, data));
      var hi = Math.max(0, Math.max.apply(null, data));
      if (hi === lo) { hi = lo + 1; }
      var span = hi - lo;
      lo -= span * 0.08;
      hi += span * 0.08;
      function X(year) { return padL + plotW * (year / lastYear); }
      function Y(val) { return padT + plotH * (1 - (val - lo) / (hi - lo)); }

      /* 横向网格与纵轴刻度（单位：万元） */
      ctx.font = "12px " + mono;
      ctx.textBaseline = "middle";
      ctx.textAlign = "right";
      var ticks = 5;
      for (var i = 0; i <= ticks; i++) {
        var v = lo + (hi - lo) * (i / ticks);
        var y = Y(v);
        ctx.strokeStyle = cGrid;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(padL, y);
        ctx.lineTo(padL + plotW, y);
        ctx.stroke();
        ctx.fillStyle = cText;
        ctx.fillText((v / 10000).toFixed(1), padL - 8, y);
      }
      /* 零线 */
      var y0 = Y(0);
      ctx.strokeStyle = cInk;
      ctx.globalAlpha = 0.55;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(padL, y0);
      ctx.lineTo(padL + plotW, y0);
      ctx.stroke();
      ctx.globalAlpha = 1;

      /* 横轴年份刻度：窄屏只标 0 / 5 / 10 */
      ctx.textBaseline = "top";
      ctx.textAlign = "center";
      ctx.fillStyle = cText;
      var stepY = plotW < 340 ? 5 : 1;
      for (var yr = 0; yr <= lastYear; yr += stepY) {
        ctx.fillText(yr === lastYear ? yr + " 年" : String(yr), X(yr), padT + plotH + 10);
      }
      if (lastYear % stepY !== 0) { ctx.fillText(lastYear + " 年", X(lastYear), padT + plotH + 10); }

      /* 面积（零线与曲线之间） */
      ctx.beginPath();
      ctx.moveTo(X(0), y0);
      for (var a = 0; a <= lastYear; a++) { ctx.lineTo(X(a), Y(data[a])); }
      ctx.lineTo(X(lastYear), y0);
      ctx.closePath();
      ctx.fillStyle = withAlpha(cLine, 0.12);
      ctx.fill();

      /* 回收期虚线：年数 = paybackYears（落在 0..lastYear 之间才画） */
      var pb = r.paybackYears;
      if (isFinite(pb) && pb > 0 && pb <= lastYear) {
        var xp = X(pb);
        ctx.save();
        ctx.strokeStyle = cPay;
        ctx.lineWidth = 1.6;
        ctx.setLineDash([5, 5]);
        ctx.beginPath();
        ctx.moveTo(xp, padT);
        ctx.lineTo(xp, padT + plotH);
        ctx.stroke();
        ctx.restore();
        if (plotW >= 300) {
          ctx.fillStyle = cPay;
          ctx.font = "12px " + mono;
          ctx.textBaseline = "bottom";
          ctx.textAlign = xp > padL + plotW - 92 ? "right" : "left";
          ctx.fillText("回收期 " + pb.toFixed(2) + " 年", xp + (xp > padL + plotW - 92 ? -6 : 6), padT + 2);
        }
      }

      /* 折线 */
      ctx.strokeStyle = cLine;
      ctx.lineWidth = 3;
      ctx.lineJoin = "round";
      ctx.lineCap = "round";
      ctx.beginPath();
      for (var b = 0; b <= lastYear; b++) {
        var px = X(b), py = Y(data[b]);
        if (b === 0) { ctx.moveTo(px, py); } else { ctx.lineTo(px, py); }
      }
      ctx.stroke();

      /* 节点与首尾数值 */
      for (var c = 0; c <= lastYear; c++) {
        ctx.beginPath();
        ctx.arc(X(c), Y(data[c]), c === lastYear ? 5 : 3.5, 0, Math.PI * 2);
        ctx.fillStyle = c === lastYear ? cAccent2 : cLine;
        ctx.fill();
      }
      ctx.font = "700 12px " + mono;
      ctx.fillStyle = cInk;
      ctx.textBaseline = "top";
      ctx.textAlign = "left";
      ctx.fillText((data[0] / 10000).toFixed(2) + " 万", X(0) + 6, Y(data[0]) + (data[0] < data[lastYear] ? 8 : -20));
      ctx.textAlign = "right";
      ctx.fillText((data[lastYear] / 10000).toFixed(2) + " 万", X(lastYear) - 4, Y(data[lastYear]) - 22);
      ctx.textAlign = "left";
      ctx.textBaseline = "top";
      ctx.font = "12px " + sans;
      ctx.fillStyle = cText;
      ctx.fillText("累计净收益（万元）", padL + 4, 4);
    }

    on(selModel, "change", update);
    on(inSpread, "input", update);
    on(inSpread, "change", update);
    on(inDays, "input", update);
    on(inDays, "change", update);
    cycleInputs.forEach(function (r) { on(r, "change", update); });
    on(form, "submit", function (e) { e.preventDefault(); update(); });
    on($("cf-reset"), "click", function () {
      var d = DATA.calc.defaults;
      selModel.value = d.model;
      inSpread.value = d.spread;
      inDays.value = d.days;
      cycleInputs.forEach(function (r) { r.checked = Number(r.value) === d.cycles; });
      update();
    });
    on(window, "resize", function () { if (lastResult) { drawChart(lastResult); } });
    on(doc, "cc:themechange", function () { if (lastResult) { drawChart(lastResult); } });

    applyQuery();
    update();
  }

  /* ============================================================
   * 项目案例页
   * ============================================================ */
  function initCases() {
    var form = $("case-filters");
    if (!form) { return; }
    var selIndustry = $("cs-industry");
    var selRegion = $("cs-region");
    var selModel = $("cs-model");
    var inSearch = $("cs-search");
    var selSort = $("cs-sort");
    var list = $("cs-list");
    var empty = $("cs-empty");
    var summary = $("cs-summary");
    var emptyReset = $("cs-empty-reset");

    function fillSelect(select, items, labelOf) {
      select.innerHTML = "";
      items.forEach(function (it) {
        var opt = el("option", null, labelOf(it));
        opt.value = it.id;
        select.appendChild(opt);
      });
    }
    fillSelect(selIndustry, DATA.industries, function (it) { return it.label; });
    fillSelect(selRegion, DATA.regions, function (it) { return it.label; });
    fillSelect(selModel, [{ id: "all", label: "全部型号" }].concat(DATA.models.map(function (m) { return { id: m.id, label: m.name + " " + m.sub }; })), function (it) { return it.label; });

    function card(c) {
      var m = Calc.modelById(DATA.models, c.model);
      var art = el("article", "case-card");
      art.setAttribute("data-model", c.model);
      art.setAttribute("data-case", c.id);
      var meta = el("div", "case-meta");
      meta.appendChild(el("span", "case-model", m ? m.name + " " + m.sub : c.model));
      meta.appendChild(el("span", null, c.year + " · " + Calc.regionLabel(DATA, c.region)));
      art.appendChild(meta);
      art.appendChild(el("h3", null, c.title));
      art.appendChild(el("p", "case-highlight", c.highlight));
      var dl = el("dl", "case-metrics");
      [["年节省", c.annualSavingWan.toFixed(1), "万元"], ["回收期", c.paybackYears.toFixed(1), "年"]].forEach(function (row) {
        var box = el("div");
        box.appendChild(el("dt", null, row[0]));
        var dd = el("dd");
        dd.appendChild(el("strong", null, row[1]));
        dd.appendChild(el("small", null, row[2]));
        box.appendChild(dd);
        dl.appendChild(box);
      });
      art.appendChild(dl);
      var tags = el("p", "case-tags");
      tags.appendChild(el("span", "tag", Calc.industryLabel(DATA, c.industry)));
      tags.appendChild(el("span", "tag", Calc.modelLabel ? (m ? m.name : c.model) : c.model));
      art.appendChild(tags);
      return art;
    }

    function update() {
      var query = {
        industry: selIndustry.value || "all",
        region: selRegion.value || "all",
        model: selModel.value || "all",
        keyword: inSearch.value || ""
      };
      var found = Calc.filterCases(DATA.cases, query);
      var sorted = Calc.sortCases(found, selSort.value, DATA.models);
      var sum = Calc.summarizeCases(sorted);
      summary.textContent = "共 " + sum.count + " 个案例 · 合计年节省 " + sum.savingWan.toFixed(1) + " 万元 · 平均回收期 " + sum.paybackAvg.toFixed(2) + " 年";
      list.innerHTML = "";
      sorted.forEach(function (c) { list.appendChild(card(c)); });
      list.hidden = sorted.length === 0;
      empty.hidden = sorted.length !== 0;
      list.classList.toggle("is-two", sorted.length === 2);
    }

    function resetAll() {
      selIndustry.value = "all";
      selRegion.value = "all";
      selModel.value = "all";
      inSearch.value = "";
      selSort.value = "saving";
      update();
    }

    on(selIndustry, "change", update);
    on(selRegion, "change", update);
    on(selModel, "change", update);
    on(selSort, "change", update);
    on(inSearch, "input", update);
    on(form, "reset", function () { window.setTimeout(update, 0); });
    on(emptyReset, "click", resetAll);
    update();
  }

  /* ============================================================
   * 获取报价页：校验 + 成功面板 + 本机最近记录
   * ============================================================ */
  function initContact() {
    var form = $("quote-form");
    if (!form) { return; }
    var fields = {
      name: $("q-name"), company: $("q-company"), phone: $("q-phone"), region: $("q-region"),
      model: $("q-model"), message: $("q-message"), consent: $("q-consent")
    };
    var status = $("q-status");
    var counter = $("q-msg-count");
    var success = $("quote-success");
    var quoteId = $("quote-id");
    var quoteSummary = $("quote-summary");
    var leadList = $("lead-list");
    var leadEmpty = $("lead-empty");
    var again = $("quote-again");
    var FIELD_ORDER = ["name", "company", "phone", "region", "model", "consent", "message"];
    var FIELD_LABEL = { name: "联系人姓名", company: "公司名称", phone: "手机号", region: "所在地区", model: "意向型号", consent: "隐私说明勾选", message: "备注" };

    /* 下拉选项来自数据文件 */
    DATA.regions.filter(function (r) { return r.id !== "all"; }).forEach(function (r) {
      var opt = el("option", null, r.label);
      opt.value = r.id;
      fields.region.appendChild(opt);
    });
    DATA.models.forEach(function (m) {
      var opt = el("option", null, m.name + " " + m.sub);
      opt.value = m.id;
      fields.model.appendChild(opt);
    });
    var undecided = el("option", null, "暂不确定，请顾问推荐");
    undecided.value = Calc.MODEL_UNDECIDED;
    fields.model.appendChild(undecided);

    function loadLeads() {
      try {
        var raw = window.localStorage.getItem(LEADS_KEY);
        var arr = raw ? JSON.parse(raw) : [];
        return Array.isArray(arr) ? arr.filter(function (x) { return x && typeof x === "object"; }) : [];
      } catch (e) { return []; }
    }
    function saveLeads(list) {
      try { window.localStorage.setItem(LEADS_KEY, JSON.stringify(list)); } catch (e) { /* 存不下时只保留内存显示 */ }
    }
    function renderLeads() {
      var leads = loadLeads();
      leadList.innerHTML = "";
      leads.forEach(function (lead) {
        var li = el("li");
        li.appendChild(el("span", "lead-id", lead.id));
        li.appendChild(el("span", "lead-meta", [lead.name, lead.company, lead.regionLabel, lead.modelLabel].filter(Boolean).join(" · ")));
        li.appendChild(el("span", "lead-meta", lead.createdAtText + (lead.message ? " · 备注：" + lead.message : "")));
        leadList.appendChild(li);
      });
      leadEmpty.hidden = leads.length !== 0;
    }
    function nextSeq(leads) {
      var max = 0;
      leads.forEach(function (l) {
        var m = /-(\d{4})$/.exec(String(l.id || ""));
        if (m) { max = Math.max(max, parseInt(m[1], 10)); }
      });
      return max + 1;
    }
    function pad2(n) { return (n < 10 ? "0" : "") + n; }
    function stamp(d) {
      return d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate()) + " " + pad2(d.getHours()) + ":" + pad2(d.getMinutes());
    }

    function setError(key, message) {
      var err = $("err-" + key);
      if (err) { err.textContent = message || ""; }
      var input = fields[key];
      if (input) {
        if (message) { input.setAttribute("aria-invalid", "true"); } else { input.removeAttribute("aria-invalid"); }
      }
    }
    function clearErrors() { FIELD_ORDER.forEach(function (k) { setError(k, ""); }); }
    function readForm() {
      return {
        name: fields.name.value,
        company: fields.company.value,
        phone: fields.phone.value,
        region: fields.region.value,
        model: fields.model.value,
        message: fields.message.value,
        consent: !!fields.consent.checked
      };
    }
    function updateCounter() {
      var len = fields.message.value.trim().length;
      counter.textContent = len + " / " + Calc.MAX_MESSAGE;
      counter.classList.toggle("over", len > Calc.MAX_MESSAGE);
    }

    on(fields.message, "input", updateCounter);
    on(form, "submit", function (e) {
      e.preventDefault();
      clearErrors();
      var lead = readForm();
      var result = Calc.validateLead(lead, DATA);
      if (!result.ok) {
        FIELD_ORDER.forEach(function (k) {
          if (result.errors[k]) { setError(k, result.errors[k]); }
        });
        var firstKey = FIELD_ORDER.filter(function (k) { return result.errors[k]; })[0];
        status.textContent = "还有 " + Object.keys(result.errors).length + " 项需要修正，请检查标红的字段。";
        if (firstKey && fields[firstKey]) { fields[firstKey].focus(); }
        if (success) { success.hidden = true; }
        return;
      }
      var leads = loadLeads();
      var now = new Date();
      var seq = nextSeq(leads);
      var id = Calc.makeQuoteId(now, seq);
      var m = Calc.modelById(DATA.models, lead.model);
      var record = {
        id: id,
        name: lead.name.trim(),
        company: lead.company.trim(),
        phone: lead.phone.trim(),
        region: lead.region,
        regionLabel: Calc.regionLabel(DATA, lead.region),
        model: lead.model,
        modelLabel: m ? m.name + " " + m.sub : "暂不确定，请顾问推荐",
        message: lead.message.trim(),
        createdAt: now.toISOString(),
        createdAtText: stamp(now)
      };
      leads = Calc.pushLead(leads, record, MAX_LEADS);
      saveLeads(leads);
      renderLeads();

      quoteId.textContent = record.id;
      quoteSummary.innerHTML = "";
      [["联系人", record.name], ["公司", record.company], ["手机号", record.phone], ["所在地区", record.regionLabel], ["意向型号", record.modelLabel], ["备注", record.message || "（未填写）"]].forEach(function (row) {
        var box = el("div");
        box.appendChild(el("dt", null, row[0]));
        box.appendChild(el("dd", null, row[1]));
        quoteSummary.appendChild(box);
      });
      success.hidden = false;
      status.textContent = "提交成功，报价编号 " + record.id + "。";
      form.reset();
      updateCounter();
      clearErrors();
      if (success.focus) { success.focus(); }
    });
    on(again, "click", function () {
      success.hidden = true;
      status.textContent = "";
      fields.name.focus();
    });

    if (fields.message) { on(fields.message, "input", updateCounter); }
    updateCounter();
    renderLeads();
  }

  /* ---------- 启动 ---------- */
  function boot() {
    initTheme();
    initNav();
    initReveal();
    var page = doc.body ? doc.body.getAttribute("data-page") : "";
    if (page === "products") { renderCompare(); initSizer(); }
    else if (page === "calculator") { initCalculator(); }
    else if (page === "cases") { initCases(); }
    else if (page === "contact") { initContact(); }
  }
  if (doc.readyState === "loading") { doc.addEventListener("DOMContentLoaded", boot); } else { boot(); }
})();
