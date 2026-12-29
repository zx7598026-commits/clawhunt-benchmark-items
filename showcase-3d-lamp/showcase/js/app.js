(function () {
  'use strict';
  var DATA = window.SHIGUANG_DATA;
  var M4 = window.SGM.M4, SGR = window.SGR, SGS = window.SGScene;
  var FOV = 30 * Math.PI / 180;
  var TARGET = [0, 0.215, 0.0];
  var DIST_MIN = 1.6, DIST_MAX = 4.2, PITCH_MIN = -0.09, PITCH_MAX = 1.08;
  var HOME = { yaw: 0.62, pitch: 0.20, dist: 1.78 };
  var SPIN = 0.32;
  var errors = [];
  var state = {
    colorId: DATA.colors[0].id, cctId: DATA.cctPresets[1] ? DATA.cctPresets[1].id : DATA.cctPresets[0].id,
    lampOn: true, dim: DATA.dimming.default, explode: 0, hotspotsOn: true, autoRotate: true,
    yaw: HOME.yaw, pitch: HOME.pitch, dist: HOME.dist, activeHotspot: null
  };
  var renderer = null, scene = null, canvas = null, stage = null, hsWrap = null;
  var hotspots = [], colorBtns = [], cctBtns = [];
  var lampToggle, dimRange, dimOut, explodeRange, explodeOut, hotspotToggle, viewReset, tip, tipTitle, tipText, tipClose;
  var pts = new Map(), drag = { active: false, x: 0, y: 0, pinch: 0 }, autoResumeAt = 0, tween = null;
  var lastT = 0, viewW = 0, viewH = 0;

  function fail(e) { errors.push(String(e && e.stack || e)); }
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function el(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }
  function pct(v) { return Math.round(v * 100) + '%'; }

  function applyQuery() {
    var q = new URLSearchParams(window.location.search);
    if (q.has('static')) state.autoRotate = false;
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) state.autoRotate = false;
    if (q.has('color') && DATA.colors.some(function (c) { return c.id === q.get('color'); })) state.colorId = q.get('color');
    if (q.has('cct') && DATA.cctPresets.some(function (c) { return c.id === q.get('cct'); })) state.cctId = q.get('cct');
    if (q.has('lamp')) state.lampOn = q.get('lamp') !== '0';
    if (q.has('dim')) state.dim = clamp(Number(q.get('dim')) || DATA.dimming.default, DATA.dimming.min, DATA.dimming.max);
    if (q.has('explode')) state.explode = clamp((Number(q.get('explode')) || 0) / 100, 0, 1);
    if (q.has('hotspots')) state.hotspotsOn = q.get('hotspots') !== '0';
    if (q.has('yaw')) state.yaw = Number(q.get('yaw')) || HOME.yaw;
    if (q.has('pitch')) state.pitch = clamp(Number(q.get('pitch')), PITCH_MIN, PITCH_MAX);
    if (q.has('dist')) state.dist = clamp(Number(q.get('dist')) || HOME.dist, DIST_MIN, DIST_MAX);
  }

  function buildUI() {
    // 颜色
    var colorRow = document.getElementById('colorRow');
    DATA.colors.forEach(function (c) {
      var b = el('button', 'swatch');
      b.type = 'button'; b.dataset.color = c.id; b.title = c.name + ' · ' + c.en;
      b.setAttribute('aria-label', '颜色：' + c.name + '（' + c.en + '）');
      b.appendChild(el('span', 'swatch-dot'));
      b.appendChild(el('span', 'swatch-name', c.name));
      b.addEventListener('click', function () { selectColor(c.id); });
      colorRow.appendChild(b); colorBtns.push(b);
    });
    // 色温
    var cctRow = document.getElementById('cctRow');
    DATA.cctPresets.forEach(function (c) {
      var b = el('button', 'cct');
      b.type = 'button'; b.dataset.cct = c.id;
      b.setAttribute('aria-label', '色温：' + c.name + ' ' + c.kelvin + 'K');
      b.appendChild(el('span', 'cct-dot'));
      b.appendChild(el('span', 'cct-name', c.name));
      b.appendChild(el('span', 'cct-k', c.kelvin + 'K'));
      b.addEventListener('click', function () { setCct(c.id); });
      cctRow.appendChild(b); cctBtns.push(b);
    });
    // 规格
    var grid = document.getElementById('specGrid');
    DATA.specs.forEach(function (s) {
      var cell = el('div', 'spec');
      cell.appendChild(el('dt', null, s.label));
      var dd = el('dd');
      dd.appendChild(el('span', 'spec-val', String(s.value)));
      if (s.unit) dd.appendChild(el('span', 'spec-unit', s.unit));
      cell.appendChild(dd); grid.appendChild(cell);
    });
    // 控件引用
    lampToggle = document.getElementById('lampToggle');
    dimRange = document.getElementById('dimRange'); dimOut = document.getElementById('dimOut');
    explodeRange = document.getElementById('explodeRange'); explodeOut = document.getElementById('explodeOut');
    hotspotToggle = document.getElementById('hotspotToggle'); viewReset = document.getElementById('viewReset');
    tip = document.getElementById('tip'); tipTitle = document.getElementById('tipTitle'); tipText = document.getElementById('tipText'); tipClose = document.getElementById('tipClose');
    dimRange.min = DATA.dimming.min; dimRange.max = DATA.dimming.max; dimRange.step = DATA.dimming.step;
    lampToggle.addEventListener('click', function () { setLamp(!state.lampOn); });
    dimRange.addEventListener('input', function () { setDim(Number(dimRange.value)); });
    explodeRange.addEventListener('input', function () { state.explode = clamp(Number(explodeRange.value) / 100, 0, 1); syncUI(); });
    hotspotToggle.addEventListener('click', function () { setHotspots(!state.hotspotsOn); });
    viewReset.addEventListener('click', function () { resetView(); });
    tipClose.addEventListener('click', function () { closeTip(); });
    // 热点按钮
    hsWrap = document.getElementById('hotspots');
    DATA.hotspots.forEach(function (h) {
      var b = el('button', 'hotspot');
      b.type = 'button'; b.dataset.hotspot = h.id;
      b.setAttribute('aria-label', '查看说明：' + h.title);
      b.setAttribute('aria-expanded', 'false');
      b.appendChild(el('span', 'hotspot-dot'));
      b.appendChild(el('span', 'hotspot-label', h.name));
      b.addEventListener('click', function (ev) { ev.stopPropagation(); openTip(h.id); });
      hsWrap.appendChild(b);
      hotspots.push({ id: h.id, data: h, btn: b, pos: { x: 0, y: 0, visible: false } });
    });
  }

  function selectColor(id) { state.colorId = id; syncUI(); }
  function setCct(id) { state.cctId = id; syncUI(); }
  function setLamp(on) { state.lampOn = !!on; syncUI(); }
  function setDim(n) { state.dim = clamp(Math.round(Number(n) || DATA.dimming.min), DATA.dimming.min, DATA.dimming.max); syncUI(); }
  function setExplode(v) { state.explode = clamp(Number(v) || 0, 0, 1); syncUI(); }
  function setHotspots(on) { state.hotspotsOn = !!on; if (!on) closeTip(); syncUI(); }
  function setAutoRotate(on) { state.autoRotate = !!on; }
  function setView(v) { v = v || {}; if (v.yaw != null) state.yaw = Number(v.yaw); if (v.pitch != null) state.pitch = clamp(Number(v.pitch), PITCH_MIN, PITCH_MAX); if (v.dist != null) state.dist = clamp(Number(v.dist), DIST_MIN, DIST_MAX); tween = null; }
  function resetView() {
    state.activeHotspot = null; closeTip();
    tween = { from: { yaw: state.yaw, pitch: state.pitch, dist: state.dist }, to: { yaw: HOME.yaw, pitch: HOME.pitch, dist: HOME.dist }, t0: performance.now(), dur: 420 };
  }

  function openTip(id) {
    var h = null; data_loop: for (var i = 0; i < hotspots.length; i++) { if (hotspots[i].id === id) { h = hotspots[i]; break data_loop; } }
    if (!h) return;
    state.activeHotspot = id;
    tipTitle.textContent = h.data.title; tipText.textContent = h.data.text;
    tip.hidden = false;
    hotspots.forEach(function (x) { x.btn.setAttribute('aria-expanded', x.id === id ? 'true' : 'false'); });
  }
  function closeTip() {
    state.activeHotspot = null; if (tip) tip.hidden = true;
    hotspots.forEach(function (x) { x.btn.setAttribute('aria-expanded', 'false'); });
  }

  function syncUI() {
    if (!lampToggle) return;
    colorBtns.forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.color === state.colorId ? 'true' : 'false'); });
    cctBtns.forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.cct === state.cctId ? 'true' : 'false'); });
    lampToggle.setAttribute('aria-pressed', state.lampOn ? 'true' : 'false');
    lampToggle.textContent = state.lampOn ? '灯光：开' : '灯光：关';
    if (Number(dimRange.value) !== state.dim) dimRange.value = state.dim;
    dimOut.textContent = state.dim + '%';
    if (Number(explodeRange.value) !== Math.round(state.explode * 100)) explodeRange.value = Math.round(state.explode * 100);
    explodeOut.textContent = pct(state.explode);
    hotspotToggle.setAttribute('aria-pressed', state.hotspotsOn ? 'true' : 'false');
    hotspotToggle.textContent = state.hotspotsOn ? '热点：开' : '热点：关';
    document.body.dataset.color = state.colorId;
    document.body.dataset.cct = state.cctId;
    document.body.dataset.lamp = state.lampOn ? 'on' : 'off';
  }

  function project(vp, p, w, h) {
    var c = M4.project(vp, p);
    var x = (c[0] * 0.5 + 0.5) * w, y = (1 - (c[1] * 0.5 + 0.5)) * h;
    var visible = c[3] > 0.01 && x > -40 && x < w + 40 && y > -40 && y < h + 40;
    return { x: x, y: y, visible: visible };
  }
  function camera() {
    var cp = Math.cos(state.pitch), sp = Math.sin(state.pitch), cy = Math.cos(state.yaw), sy = Math.sin(state.yaw);
    var eye = [TARGET[0] + state.dist * cp * sy, TARGET[1] + state.dist * sp, TARGET[2] + state.dist * cp * cy];
    var view = M4.lookAt(eye, TARGET, [0, 1, 0]);
    var proj = M4.perspective(FOV, viewW / Math.max(1, viewH), 0.05, 30);
    return { eye: eye, viewProj: M4.multiply(proj, view) };
  }
  function updateHotspots(vp, w, h) {
    var t = state.explode;
    hotspots.forEach(function (hs) {
      var p = project(vp, SGS.hotspotWorld(hs.id, t), w, h);
      var vis = state.hotspotsOn && p.visible;
      hs.pos = { x: Math.round(p.x), y: Math.round(p.y), visible: vis };
      hs.btn.style.transform = 'translate(' + p.x.toFixed(1) + 'px,' + p.y.toFixed(1) + 'px)';
      hs.btn.classList.toggle('is-hidden', !vis);
      hs.btn.setAttribute('aria-hidden', vis ? 'false' : 'true');
      hs.btn.tabIndex = vis ? 0 : -1;
    });
  }
  function draw() {
    if (!renderer) return;
    var w = stage.clientWidth, h = stage.clientHeight;
    if (w < 2 || h < 2) return;
    viewW = w; viewH = h;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    renderer.begin(w, h, dpr);
    var cam = camera();
    scene.draw(renderer, state, cam.viewProj, cam.eye);
    updateHotspots(cam.viewProj, w, h);
  }
  function stepTween(t) {
    if (!tween) return;
    var k = clamp((t - tween.t0) / tween.dur, 0, 1);
    var e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
    state.yaw = M4.lerp(tween.from.yaw, tween.to.yaw, e);
    state.pitch = M4.lerp(tween.from.pitch, tween.to.pitch, e);
    state.dist = M4.lerp(tween.from.dist, tween.to.dist, e);
    if (k >= 1) tween = null;
  }
  function frame(t) {
    var dt = lastT ? Math.min(0.05, (t - lastT) / 1000) : 0.016;
    lastT = t;
    if (tween) stepTween(t);
    else if (state.autoRotate && !drag.active && (!autoResumeAt || t >= autoResumeAt)) state.yaw += SPIN * dt;
    draw();
    requestAnimationFrame(frame);
  }

  function bindPointer() {
    canvas.addEventListener('pointerdown', function (e) {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      try { canvas.setPointerCapture(e.pointerId); } catch (err) {}
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      drag.active = true; drag.x = e.clientX; drag.y = e.clientY; drag.pinch = 0;
      stage.classList.add('is-dragging'); tween = null; autoResumeAt = 0;
      closeTip();
    });
    canvas.addEventListener('pointermove', function (e) {
      if (!pts.has(e.pointerId)) return;
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pts.size >= 2) {
        var a = Array.from(pts.values());
        var d = Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y);
        if (drag.pinch > 0 && d > 0) state.dist = clamp(state.dist * (drag.pinch / d), DIST_MIN, DIST_MAX);
        drag.pinch = d; return;
      }
      var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      drag.x = e.clientX; drag.y = e.clientY;
      state.yaw -= dx * 0.0065;
      state.pitch = clamp(state.pitch + dy * 0.0045, PITCH_MIN, PITCH_MAX);
    });
    function end(e) {
      if (!pts.has(e.pointerId)) return;
      pts.delete(e.pointerId);
      if (pts.size === 1) { var a = pts.values().next().value; drag.x = a.x; drag.y = a.y; drag.pinch = 0; return; }
      if (pts.size === 0) { drag.active = false; drag.pinch = 0; stage.classList.remove('is-dragging'); autoResumeAt = performance.now() + 3000; }
    }
    canvas.addEventListener('pointerup', end);
    canvas.addEventListener('pointercancel', end);
    canvas.addEventListener('dblclick', function () { resetView(); });
    canvas.addEventListener('wheel', function (e) {
      e.preventDefault();
      var k = Math.exp((e.deltaY > 0 ? 1 : -1) * Math.min(1, Math.abs(e.deltaY) / 100) * 0.14);
      state.dist = clamp(state.dist * k, DIST_MIN, DIST_MAX); tween = null;
    }, { passive: false });
    document.addEventListener('keydown', function (e) {
      var t = e.target, tag = t && t.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (t && t.isContentEditable)) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      var k = e.key;
      if (k === 'ArrowLeft') { state.yaw -= 0.12; tween = null; e.preventDefault(); }
      else if (k === 'ArrowRight') { state.yaw += 0.12; tween = null; e.preventDefault(); }
      else if (k === 'ArrowUp') { state.pitch = clamp(state.pitch - 0.08, PITCH_MIN, PITCH_MAX); tween = null; e.preventDefault(); }
      else if (k === 'ArrowDown') { state.pitch = clamp(state.pitch + 0.08, PITCH_MIN, PITCH_MAX); tween = null; e.preventDefault(); }
      else if (k === '+' || k === '=') { state.dist = clamp(state.dist * 0.9, DIST_MIN, DIST_MAX); tween = null; e.preventDefault(); }
      else if (k === '-' || k === '_') { state.dist = clamp(state.dist / 0.9, DIST_MIN, DIST_MAX); tween = null; e.preventDefault(); }
      else if (k === '0') { resetView(); e.preventDefault(); }
      else if (k === 'Escape') { closeTip(); }
    });
  }

  function init() {
    applyQuery();
    buildUI();
    scene = SGS.createScene(DATA);
    canvas = document.getElementById('gl');
    stage = document.getElementById('stage');
    if (stage) { if (stage.clientHeight < 260) stage.style.height = '480px'; }
    var gl = null;
    try { gl = canvas.getContext('webgl', { antialias: true, alpha: true }) || canvas.getContext('experimental-webgl'); } catch (e) { fail(e); }
    if (gl) {
      try { renderer = SGR.createRenderer(gl); } catch (e) { fail(e); renderer = null; }
    }
    if (!renderer) { document.body.classList.add('no-gl'); var fb = document.getElementById('fallback'); if (fb) fb.hidden = false; }
    bindPointer();
    syncUI();
    if (window.ResizeObserver) new ResizeObserver(function () { draw(); }).observe(stage);
    window.addEventListener('resize', function () { draw(); });
    requestAnimationFrame(frame);
  }

  window.__showcase = {
    data: DATA, errors: errors,
    get state() { return Object.assign({}, state); },
    get ready() { return !!renderer; },
    set: function (p) {
      p = p || {};
      if (p.colorId) selectColor(p.colorId);
      if (p.cctId) setCct(p.cctId);
      if (p.lampOn != null) setLamp(p.lampOn);
      if (p.dim != null) setDim(p.dim);
      if (p.explode != null) setExplode(p.explode > 1 ? p.explode / 100 : p.explode);
      if (p.hotspotsOn != null) setHotspots(p.hotspotsOn);
      if (p.autoRotate != null) setAutoRotate(p.autoRotate);
      if (p.yaw != null || p.pitch != null || p.dist != null) setView(p);
      return Object.assign({}, state);
    },
    selectColor: selectColor, setCct: setCct, setLamp: setLamp, setDim: setDim, setExplode: setExplode, setHotspots: setHotspots, setAutoRotate: setAutoRotate, setView: setView, resetView: resetView,
    openTip: openTip, closeTip: closeTip,
    hotspotScreen: function (id) { for (var i = 0; i < hotspots.length; i++) if (hotspots[i].id === id) return Object.assign({}, hotspots[i].pos); return null; },
    drawOnce: function () { draw(); return { w: viewW, h: viewH, yaw: state.yaw, pitch: state.pitch, dist: state.dist }; }
  };

  try { init(); } catch (e) { fail(e); }
})();
