/* 青禾庭院设计工作室 · 站点交互（原生 JavaScript，无依赖、无网络请求） */
(function () {
  "use strict";
  var DATA = window.QH_DATA || { cases: [], categories: [], studio: {} };
  var THEME_KEY = "qinghe-theme";
  var LEAD_KEY = "qinghe-leads-v1";
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (m) { return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[m]; }); }

  /* ---------------- 主题 ---------------- */
  function currentTheme() { return document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light"; }
  function applyTheme(theme) {
    document.documentElement.setAttribute("data-theme", theme);
    var btn = $("#theme-toggle");
    if (btn) {
      var dark = theme === "dark";
      btn.setAttribute("aria-pressed", dark ? "true" : "false");
      btn.setAttribute("aria-label", dark ? "切换深浅色主题（当前：深色，点击切换到浅色）" : "切换深浅色主题（当前：浅色，点击切换到深色）");
      var lab = $("#theme-label", btn);
      if (lab) lab.textContent = dark ? "浅色" : "深色";
      var ic = $("#theme-icon", btn);
      if (ic) ic.textContent = dark ? "☀" : "☾";
    }
  }
  function initTheme() {
    var btn = $("#theme-toggle");
    if (!btn) return;
    applyTheme(currentTheme());
    btn.addEventListener("click", function () {
      var next = currentTheme() === "dark" ? "light" : "dark";
      applyTheme(next);
      try { localStorage.setItem(THEME_KEY, next); } catch (e) {}
    });
  }

  /* ---------------- 移动端导航 ---------------- */
  function initNav() {
    var toggle = $(".nav-toggle"), nav = $("#site-nav");
    if (!toggle || !nav) return;
    function setOpen(open) {
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
      toggle.setAttribute("aria-label", open ? "关闭导航菜单" : "打开导航菜单");
      nav.setAttribute("data-open", open ? "true" : "false");
    }
    setOpen(false);
    toggle.addEventListener("click", function () { setOpen(toggle.getAttribute("aria-expanded") !== "true"); });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && toggle.getAttribute("aria-expanded") === "true") { setOpen(false); toggle.focus(); }
    });
    nav.addEventListener("click", function (e) { if (e.target.closest("a")) setOpen(false); });
    document.addEventListener("click", function (e) {
      if (toggle.getAttribute("aria-expanded") !== "true") return;
      if (!e.target.closest("#site-nav") && !e.target.closest(".nav-toggle")) setOpen(false);
    });
    window.addEventListener("resize", function () { if (window.innerWidth > 880) setOpen(false); });
  }

  /* ---------------- 案例插画（程序生成 SVG，无位图） ---------------- */
  function artSvg(c) {
    var p = c.palette || ["#dcebe0", "#5d8f6f", "#2f5d45", "#e9c886"];
    var sky = p[0], mid = p[1], deep = p[2], warm = p[3];
    var inner = "";
    if (c.art === "courtyard") {
      inner =
        '<circle cx="262" cy="44" r="20" fill="' + warm + '" opacity=".9"/>' +
        '<path d="M0 150 Q80 120 160 146 T320 138 V200 H0Z" fill="' + mid + '"/>' +
        '<rect x="0" y="160" width="320" height="40" fill="' + deep + '"/>' +
        '<ellipse cx="96" cy="160" rx="44" ry="8" fill="' + mid + '" opacity=".55"/>' +
        '<rect x="90" y="112" width="9" height="50" fill="#4a3a2a"/><circle cx="94" cy="98" r="30" fill="' + deep + '"/><circle cx="74" cy="110" r="20" fill="' + mid + '"/><circle cx="116" cy="108" r="18" fill="' + mid + '"/>' +
        '<path d="M150 168 h96 l-10 10 h-76z" fill="' + warm + '" opacity=".85"/><rect x="150" y="166" width="96" height="4" fill="' + deep + '"/>' +
        '<circle cx="228" cy="152" r="10" fill="' + mid + '"/><rect x="226" y="160" width="4" height="12" fill="#4a3a2a"/>' +
        '<path d="M0 190 Q60 176 130 190 T260 186 T320 190 V200 H0Z" fill="' + deep + '" opacity=".55"/>';
    } else if (c.art === "terrace") {
      inner =
        '<circle cx="250" cy="50" r="18" fill="' + warm + '" opacity=".9"/>' +
        '<rect x="0" y="128" width="320" height="10" fill="' + deep + '"/>' +
        '<rect x="20" y="138" width="280" height="62" fill="' + mid + '" opacity=".35"/>' +
        '<rect x="28" y="112" width="6" height="48" fill="' + deep + '"/><rect x="126" y="112" width="6" height="48" fill="' + deep + '"/><rect x="20" y="106" width="120" height="8" fill="' + deep + '"/>' +
        '<path d="M30 106 Q60 92 90 104 T138 102" stroke="' + mid + '" stroke-width="6" fill="none" stroke-linecap="round"/>' +
        '<rect x="176" y="146" width="84" height="10" rx="5" fill="' + warm + '"/><rect x="184" y="156" width="6" height="20" fill="' + deep + '"/><rect x="246" y="156" width="6" height="20" fill="' + deep + '"/>' +
        '<rect x="280" y="128" width="26" height="34" rx="4" fill="' + deep + '" opacity=".8"/><circle cx="293" cy="120" r="14" fill="' + mid + '"/>' +
        '<path d="M0 196 H320" stroke="' + warm + '" stroke-width="3" stroke-dasharray="10 8" opacity=".7"/>';
    } else if (c.art === "commercial") {
      inner =
        '<circle cx="262" cy="46" r="18" fill="' + warm + '" opacity=".9"/>' +
        '<rect x="176" y="74" width="112" height="80" rx="6" fill="' + deep + '"/><rect x="190" y="90" width="26" height="30" fill="' + warm + '" opacity=".85"/><rect x="230" y="90" width="46" height="8" fill="' + sky + '" opacity=".8"/><rect x="230" y="106" width="46" height="8" fill="' + sky + '" opacity=".6"/><rect x="202" y="130" width="30" height="24" fill="' + mid + '"/>' +
        '<path d="M0 154 H320 V200 H0Z" fill="' + mid + '"/>' +
        '<rect x="40" y="92" width="5" height="62" fill="#3f4a3a"/><rect x="62" y="84" width="5" height="70" fill="#3f4a3a"/><rect x="84" y="96" width="5" height="58" fill="#3f4a3a"/><ellipse cx="64" cy="82" rx="36" ry="14" fill="' + deep + '"/>' +
        '<ellipse cx="150" cy="164" rx="70" ry="12" fill="' + sky + '" opacity=".85"/><ellipse cx="150" cy="164" rx="46" ry="7" fill="' + warm + '" opacity=".55"/>' +
        '<rect x="204" y="152" width="100" height="6" fill="' + deep + '"/><rect x="212" y="158" width="4" height="22" fill="' + deep + '"/><rect x="292" y="158" width="4" height="22" fill="' + deep + '"/>';
    } else {
      inner =
        '<circle cx="256" cy="50" r="19" fill="' + warm + '" opacity=".9"/>' +
        '<path d="M0 142 Q90 112 180 140 T320 132 V200 H0Z" fill="' + mid + '"/>' +
        '<path d="M0 166 Q110 138 200 170 T320 158 V200 H0Z" fill="' + deep + '" opacity=".9"/>' +
        '<path d="M20 190 Q90 150 160 176 T300 168" stroke="' + warm + '" stroke-width="7" fill="none" stroke-linecap="round" opacity=".9"/>' +
        '<rect x="60" y="150" width="44" height="8" rx="4" fill="' + warm + '"/><rect x="64" y="158" width="4" height="12" fill="' + deep + '"/><rect x="96" y="158" width="4" height="12" fill="' + deep + '"/>' +
        '<circle cx="210" cy="150" r="14" fill="' + warm + '"/><circle cx="210" cy="150" r="6" fill="' + deep + '"/>' +
        '<circle cx="140" cy="140" r="20" fill="' + deep + '"/><rect x="137" y="156" width="6" height="16" fill="#4a3a2a"/>' +
        '<circle cx="250" cy="160" r="16" fill="' + deep + '"/><rect x="247" y="172" width="6" height="14" fill="#4a3a2a"/>';
    }
    return '<svg viewBox="0 0 320 200" role="img" aria-label="' + esc(c.title) + ' 效果示意图" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">' +
      '<rect width="320" height="200" fill="' + sky + '"/><rect width="320" height="200" fill="url(#g' + c.id + ')" opacity=".0"/>' + inner + '</svg>';
  }
  var CAT_LABEL = {};
  (DATA.categories || []).forEach(function (c) { CAT_LABEL[c.id] = c.label; });

  function caseCard(c) {
    return '<article class="case-card" data-category="' + esc(c.category) + '" data-case="' + esc(c.id) + '">' +
      '<div class="case-art">' + artSvg(c) + '</div>' +
      '<div class="case-body">' +
        '<div class="case-top"><span class="case-tag">' + esc(CAT_LABEL[c.category] || c.category) + '</span><span class="muted" style="font-size:.82rem">' + esc(c.city) + '</span></div>' +
        '<h3 class="case-title">' + esc(c.title) + '</h3>' +
        '<p class="case-meta"><span><b>' + esc(c.area) + '</b> ㎡</span><span>工期 <b>' + esc(c.duration) + '</b> 天</span><span>造价 <b>' + esc(c.budget) + '</b></span></p>' +
        '<p class="case-summary">' + esc(c.summary) + '</p>' +
        '<ul class="case-points">' + (c.tags || []).map(function (t) { return '<li>' + esc(t) + '</li>'; }).join("") + '</ul>' +
      '</div></article>';
  }

  /* ---------------- 案例列表与筛选 ---------------- */
  var activeFilter = "all";
  function renderCases() {
    var grid = $("#case-grid");
    if (!grid) return;
    var list = DATA.cases.filter(function (c) { return activeFilter === "all" || c.category === activeFilter; });
    grid.innerHTML = list.map(caseCard).join("");
    var status = $("#filter-status");
    if (status) {
      var label = activeFilter === "all" ? "全部" : (CAT_LABEL[activeFilter] || activeFilter);
      status.textContent = "共 " + DATA.cases.length + " 个案例 · 当前筛选「" + label + "」显示 " + list.length + " 个";
    }
    var empty = $("#case-empty");
    if (empty) empty.hidden = list.length !== 0;
  }
  function applyFilter(id) {
    activeFilter = id || "all";
    $$(".chip[data-filter]").forEach(function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-filter") === activeFilter ? "true" : "false"); });
    renderCases();
  }
  function initCases() {
    var grid = $("#case-grid");
    if (!grid) return;
    $$(".chip[data-filter]").forEach(function (b) {
      b.addEventListener("click", function () { applyFilter(b.getAttribute("data-filter")); });
    });
    applyFilter("all");
  }

  function renderFeatured() {
    var box = $("#featured-grid");
    if (!box) return;
    var n = Number(box.getAttribute("data-featured")) || 3;
    box.innerHTML = DATA.cases.slice(0, n).map(caseCard).join("");
  }

  /* ---------------- 预算估算器 ---------------- */
  function initEstimator() {
    var form = $("#est-form");
    if (!form || !window.QH_BUDGET) return;
    var B = window.QH_BUDGET;
    var type = $("#est-type"), area = $("#est-area"), style = $("#est-style"), hint = $("#est-area-hint");
    function read() {
      var raw = Number(area.value);
      var extras = $$(".est-extra:checked", form).map(function (c) { return c.value; });
      return { type: type.value, style: style.value, area: raw, extras: extras, raw: raw };
    }
    function update() {
      var v = read();
      var bad = !isFinite(v.raw) || area.value === "" || v.raw < 10 || v.raw > 2000 || Math.round(v.raw) !== v.raw;
      if (hint) {
        hint.textContent = bad ? "面积请填 10–2000 的整数（当前按 " + B.calc(v).area + "㎡ 计算）" : "面积范围 10–2000㎡，按整数平方米计算。";
        hint.setAttribute("data-clamped", bad ? "true" : "false");
      }
      if (bad) area.setAttribute("aria-invalid", "true"); else area.removeAttribute("aria-invalid");
      var r = B.calc(v);
      $("#res-range").textContent = "约 " + B.yuan(r.low) + " – " + B.yuan(r.high);
      $("#res-mid").textContent = B.yuan(r.mid);
      $("#res-design").textContent = B.yuan(r.designFee) + " 起";
      $("#res-area").textContent = r.area + " ㎡ · " + r.typeName;
      $("#res-days").textContent = "约 " + r.days + " 天";
      $("#res-extras").textContent = r.extras.length ? r.extras.map(function (k) { return ({ irrigation: "自动灌溉", lighting: "夜间照明", smart: "智能养护", rain: "雨水回收" })[k]; }).join("、") : "未选配";
    }
    form.addEventListener("input", update);
    form.addEventListener("change", update);
    form.addEventListener("submit", function (e) { e.preventDefault(); update(); });
    update();
  }

  /* ---------------- 联系表单与本地记录 ---------------- */
  function loadLeads() {
    try { var a = JSON.parse(localStorage.getItem(LEAD_KEY) || "[]"); return Array.isArray(a) ? a : []; } catch (e) { return []; }
  }
  function saveLead(lead) {
    var list = loadLeads(); list.unshift(lead);
    try { localStorage.setItem(LEAD_KEY, JSON.stringify(list.slice(0, 20))); } catch (e) {}
    return list.slice(0, 20);
  }
  function newLeadId() {
    var d = new Date(), p = function (n) { return (n < 10 ? "0" : "") + n; };
    var rnd = Math.floor(1000 + Math.random() * 9000);
    return "QH-" + d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate()) + "-" + rnd;
  }
  function fmtWhen(iso) {
    var d = new Date(iso); if (isNaN(d.getTime())) return "";
    var p = function (n) { return (n < 10 ? "0" : "") + n; };
    return p(d.getMonth() + 1) + "-" + p(d.getDate()) + " " + p(d.getHours()) + ":" + p(d.getMinutes());
  }
  var RULES = [
    { id: "name", err: "err-name", test: function (v) { return v.trim().length >= 2; }, msg: "请填写称呼（至少 2 个字）。" },
    { id: "phone", err: "err-phone", test: function (v) { return /^1[3-9]\d{9}$/.test(v.replace(/[\s-]/g, "")); }, msg: "请填写 11 位手机号，例如 13800000000。" },
    { id: "email", err: "err-email", test: function (v) { return v.trim() === "" || /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()); }, msg: "邮箱格式不正确（可不填）。" },
    { id: "type", err: "err-type", test: function (v) { return v !== ""; }, msg: "请选择项目类型。" },
    { id: "message", err: "err-message", test: function (v) { return v.trim().length >= 10; }, msg: "请用至少 10 个字描述你的需求。" },
    { id: "consent", err: "err-consent", test: function (v, el) { return !!el.checked; }, msg: "请阅读并勾选同意，我们才能联系你。" }
  ];
  function fieldValue(el) { return el.type === "checkbox" ? (el.checked ? "1" : "") : el.value; }
  function setFieldError(rule, msg) {
    var el = document.getElementById(rule.id), err = document.getElementById(rule.err);
    if (el) { if (msg) el.setAttribute("aria-invalid", "true"); else el.removeAttribute("aria-invalid"); }
    if (err) err.textContent = msg || "";
    return !msg;
  }
  function validateField(rule) {
    var el = document.getElementById(rule.id); if (!el) return true;
    var ok = rule.test(fieldValue(el), el);
    setFieldError(rule, ok ? "" : rule.msg);
    return ok;
  }
  function validateLead() {
    var bad = [];
    RULES.forEach(function (r) { if (!validateField(r)) bad.push(r.id); });
    return bad;
  }
  function renderRecent() {
    var box = $("#recent-list"), empty = $("#recent-empty"), wrap = $("#recent-box");
    if (!box) return;
    var list = loadLeads();
    box.innerHTML = list.slice(0, 5).map(function (l) {
      return "<li><b>" + esc(l.id) + "</b> " + esc(l.name) + " · " + esc(l.typeLabel || l.type) + " <span>" + esc(fmtWhen(l.at)) + "</span></li>";
    }).join("");
    if (empty) empty.hidden = list.length !== 0;
    if (wrap) wrap.hidden = list.length === 0;
  }
  function initLeadForm() {
    var form = $("#lead-form");
    if (!form) { renderRecent(); return; }
    var success = $("#form-success"), status = $("#form-status");
    RULES.forEach(function (rule) {
      var el = document.getElementById(rule.id); if (!el) return;
      el.addEventListener("blur", function () { validateField(rule); });
      var ev = el.type === "checkbox" ? "change" : "input";
      el.addEventListener(ev, function () { if (el.getAttribute("aria-invalid") === "true") validateField(rule); });
    });
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var bad = validateLead();
      if (bad.length) {
        if (status) status.textContent = "还有 " + bad.length + " 处需要修改，已定位到第一处。";
        var first = document.getElementById(bad[0]); if (first) first.focus();
        if (success) success.hidden = true;
        return;
      }
      var typeSel = $("#type");
      var lead = {
        id: newLeadId(), name: $("#name").value.trim(), phone: $("#phone").value.replace(/[\s-]/g, ""),
        email: $("#email").value.trim(), type: typeSel.value, typeLabel: typeSel.options[typeSel.selectedIndex].text,
        budget: $("#budget").value, message: $("#message").value.trim(), at: new Date().toISOString()
      };
      saveLead(lead);
      if (status) status.textContent = "";
      $("#lead-id").textContent = lead.id;
      if (success) { success.hidden = false; success.setAttribute("tabindex", "-1"); success.focus(); }
      form.reset();
      RULES.forEach(function (r) { setFieldError(r, ""); });
      renderRecent();
    });
    renderRecent();
  }

  /* ---------------- 启动 ---------------- */
  function init() {
    initTheme(); initNav(); initCases(); renderFeatured(); initEstimator(); initLeadForm();
    var y = $("#year"); if (y) y.textContent = String(new Date().getFullYear());
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
  window.QH = { renderCases: renderCases, applyFilter: applyFilter, validateLead: validateLead, loadLeads: loadLeads, artSvg: artSvg };
})();
