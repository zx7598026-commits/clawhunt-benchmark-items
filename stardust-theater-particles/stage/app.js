/* 星屑剧场 · app.js — SVG 粒子光影展台（无外链、无网络请求、无浏览器存储；粒子仅由固定种子 LCG 驱动） */
(function () {
  "use strict";

  // 以下数据与 assets/scenes.json、rules.json 逐字段一致（由 verify.mjs 比对）
  var SCENES = [{"id":"s01","name":"萤火夜航","behavior":"drift","count":60,"speedMin":0.4,"speedMax":1.2,"gravity":0,"wind":0.004,"drag":0.995,"life":9999,"sizeMin":2,"sizeMax":5,"colors":["warm","accent2","accent"],"boundary":"wrap","orbitRadiusMin":0,"orbitRadiusMax":0,"description":"缓慢飘浮的萤火粒子，像夏夜里提着小灯散步。"},{"id":"s02","name":"流星坠落","behavior":"fall","count":80,"speedMin":2,"speedMax":5,"gravity":0.05,"wind":0.01,"drag":0.995,"life":9999,"sizeMin":1.5,"sizeMax":3.5,"colors":["warm","accent","cool"],"boundary":"wrap","orbitRadiusMin":0,"orbitRadiusMax":0,"description":"从顶部斜落的流星群，重力让它们越落越快。"},{"id":"s03","name":"节拍喷泉","behavior":"fountain","count":100,"speedMin":3,"speedMax":7,"gravity":0.16,"wind":0,"drag":0.995,"life":140,"sizeMin":2,"sizeMax":4.5,"colors":["accent2","accent","warm"],"boundary":"respawn","orbitRadiusMin":0,"orbitRadiusMax":0,"description":"从舞台底部中央喷出的粒子泉，落回后重新出发。"},{"id":"s04","name":"星环轨道","behavior":"orbit","count":90,"speedMin":1,"speedMax":2.2,"gravity":0,"wind":0,"drag":1,"life":9999,"sizeMin":1.5,"sizeMax":3.5,"colors":["warm","cool","accent2"],"boundary":"wrap","orbitRadiusMin":120,"orbitRadiusMax":260,"description":"沿同心圆切向奔跑的星环，没有重力也没有风。"},{"id":"s05","name":"涟漪回声","behavior":"ripple","count":70,"speedMin":2,"speedMax":6,"gravity":0,"wind":0,"drag":0.97,"life":150,"sizeMin":2,"sizeMax":4,"colors":["accent2","cool"],"boundary":"respawn","orbitRadiusMin":0,"orbitRadiusMax":0,"description":"从舞台中心向外扩散的涟漪，阻尼让它们逐渐停下。"},{"id":"s06","name":"极光绸带","behavior":"drift","count":120,"speedMin":0.5,"speedMax":1.5,"gravity":0,"wind":0.012,"drag":0.998,"life":9999,"sizeMin":2,"sizeMax":5,"colors":["accent2","cool","warm"],"boundary":"wrap","orbitRadiusMin":0,"orbitRadiusMax":0,"description":"被同一阵夜风托起的极光颗粒，整体向一侧流动。"},{"id":"s07","name":"樱花飘落","behavior":"fall","count":70,"speedMin":0.8,"speedMax":2.2,"gravity":0.02,"wind":0.02,"drag":0.99,"life":9999,"sizeMin":2.5,"sizeMax":5,"colors":["accent","cool","warm"],"boundary":"wrap","orbitRadiusMin":0,"orbitRadiusMax":0,"description":"被侧风吹斜的樱花瓣，慢慢飘过整座舞台。"},{"id":"s08","name":"金粉旋涡","behavior":"orbit","count":80,"speedMin":1.4,"speedMax":2.8,"gravity":0,"wind":0,"drag":0.999,"life":9999,"sizeMin":1.5,"sizeMax":3,"colors":["warm","accent"],"boundary":"wrap","orbitRadiusMin":80,"orbitRadiusMax":200,"description":"更靠近中心的快速金粉环，适合做倒计时背景。"},{"id":"s09","name":"霓虹爆点","behavior":"burst","count":60,"speedMin":2,"speedMax":5,"gravity":0.01,"wind":0,"drag":0.985,"life":120,"sizeMin":2,"sizeMax":4.5,"colors":["accent","cool","accent2"],"boundary":"respawn","orbitRadiusMin":0,"orbitRadiusMax":0,"description":"从舞台中心不断绽开的霓虹火花，寿命结束后重开。"},{"id":"s10","name":"深海气泡","behavior":"drift","count":50,"speedMin":0.3,"speedMax":0.9,"gravity":-0.02,"wind":0.002,"drag":0.995,"life":9999,"sizeMin":2,"sizeMax":5,"colors":["accent2","cool"],"boundary":"wrap","orbitRadiusMin":0,"orbitRadiusMax":0,"description":"负重力让粒子缓缓上浮，像深海里的气泡。"},{"id":"s11","name":"纸屑庆典","behavior":"burst","count":90,"speedMin":1.5,"speedMax":4,"gravity":0.08,"wind":0.015,"drag":0.99,"life":180,"sizeMin":1.5,"sizeMax":3.5,"colors":["warm","accent","accent2"],"boundary":"respawn","orbitRadiusMin":0,"orbitRadiusMax":0,"description":"带重力和侧风的彩色纸屑，从中心爆开再落下。"},{"id":"s12","name":"星尘微风","behavior":"drift","count":140,"speedMin":0.2,"speedMax":0.8,"gravity":0,"wind":0.006,"drag":0.997,"life":9999,"sizeMin":1,"sizeMax":2.5,"colors":["cool","accent2","warm"],"boundary":"wrap","orbitRadiusMin":0,"orbitRadiusMax":0,"description":"细小的星尘在微风里慢慢游动，粒子数量最多。"}];
  var META = {"version":"1.0.0","defaultScene":"s01","defaultCount":60,"countMin":20,"countMax":300,"countStep":10};
  var RULES = {"version":"1.0.0","note":"星屑剧场确定性粒子规则：固定种子 LCG 生成初值，固定公式逐帧更新，所有数值可复算。","world":{"width":1000,"height":600,"centerX":500,"centerY":300},"lcg":{"a":1664525,"c":1013904223,"m":4294967296,"seed":20260101,"drawsPerParticle":6,"formula":"next = (a * state + c) mod m；u = next / m；每颗粒子按顺序消费 6 个 u：u1 x、u2 y、u3 角度、u4 速度、u5 大小、u6 颜色索引"},"frame":{"tickHz":60,"maxStepsPerFrame":3,"note":"动画用 requestAnimationFrame 驱动，按固定 60Hz 步长累计；每个 tick 执行一次物理更新并让帧计数 +1。"},"integration":{"vx":"(vx + wind) * drag","vy":"(vy + gravity) * drag","x":"x + vx * speedMul","y":"y + vy * speedMul","age":"age + 1","wrap":"boundary=wrap 时：x = ((x % 1000) + 1000) % 1000；y = ((y % 600) + 600) % 600","respawn":"boundary=respawn 且 age >= life 时：按该场景 behavior 的出生点重新生成角度、速度、大小与颜色，age 归零；这 6 个随机数继续从当前 LCG 状态取"},"behaviors":{"drift":"x = u1 * 1000，y = u2 * 600；角度 = u3 * 2π；速度 = speedMin + u4 * (speedMax - speedMin)","fall":"x = u1 * 1000，y = u2 * 600；角度 = π/2 + (u3 - 0.5) * 0.6；速度 = speedMin + u4 * (speedMax - speedMin)","burst":"起点 = 舞台中心 (500, 300)；角度 = u3 * 2π；速度 = speedMin + u4 * (speedMax - speedMin)","ripple":"起点 = 舞台中心 (500, 300)；角度 = u3 * 2π；速度 = speedMin + u4 * (speedMax - speedMin)","orbit":"位置角 = u3 * 2π；半径 = orbitRadiusMin + u1 * (orbitRadiusMax - orbitRadiusMin)；x = 500 + cos(位置角) * 半径，y = 300 + sin(位置角) * 半径；速度方向 = 位置角 + π/2；速度 = speedMin + u4 * (speedMax - speedMin)","fountain":"起点 x = 500 + (u1 - 0.5) * 80，y = 560；角度 = -π/2 + (u3 - 0.5) * 0.6；速度 = speedMin + u4 * (speedMax - speedMin)","size":"半径 r = sizeMin + u5 * (sizeMax - sizeMin)","color":"colors[floor(u6 * colors.length)]","velocity":"vx = cos(角度) * 速度；vy = sin(角度) * 速度"},"interaction":{"burstCount":24,"burstSpeedMin":1.5,"burstSpeedMax":4.5,"burstLife":80,"note":"在舞台上点击或拖动时，以指针位置为中心追加 24 颗临时爆发粒子，寿命 80 tick 后移除；临时粒子同样遵守风、重力与阻尼。"},"stats":{"count":"当前粒子总数 = 常驻粒子数 + 尚未消散的爆发粒子数","averageSpeed":"mean(hypot(vx, vy))，保留 2 位小数，单位 px/tick","kinetic":"Σ 0.5 * (r * sizeMul / 10) * (vx² + vy²)，保留 2 位小数","fps":"最近 1000ms 内完成的 requestAnimationFrame 帧数；暂停或页面隐藏时显示 0","frameCount":"已执行的物理 tick 数（暂停不计）","unit":"动能单位为「动能单位」，速度单位为「px/tick」"},"limits":{"countMin":20,"countMax":300,"countStep":10,"speedMulMin":0.25,"speedMulMax":2.5,"speedMulStep":0.25,"speedMulDefault":1,"windMin":-0.3,"windMax":0.3,"windStep":0.05,"gravityMin":-0.4,"gravityMax":0.6,"gravityStep":0.05,"dragMin":0.9,"dragMax":1,"dragStep":0.01,"sizeMulMin":0.5,"sizeMulMax":2,"sizeMulStep":0.1,"sizeMulDefault":1}};

  var W = RULES.world.width;
  var H = RULES.world.height;
  var CX = RULES.world.centerX;
  var CY = RULES.world.centerY;
  var SVG_NS = "http:" + "//www.w3.org/2000/svg";
  var TWO_PI = Math.PI * 2;

  /* ---------- Deterministic engine ---------- */
  function lcgStep(x) {
    return (Math.imul(RULES.lcg.a, x >>> 0) + RULES.lcg.c) >>> 0;
  }

  function drawSix(state) {
    var out = [];
    var s = state >>> 0;
    for (var i = 0; i < RULES.lcg.drawsPerParticle; i++) {
      s = lcgStep(s);
      out.push(s / RULES.lcg.m);
    }
    return { draws: out, state: s };
  }

  function makeParticle(scene, d) {
    var u1 = d[0], u2 = d[1], u3 = d[2], u4 = d[3], u5 = d[4], u6 = d[5];
    var x, y, angle;
    if (scene.behavior === "fall") {
      x = u1 * W;
      y = u2 * H;
      angle = Math.PI / 2 + (u3 - 0.5) * 0.6;
    } else if (scene.behavior === "burst" || scene.behavior === "ripple") {
      x = CX;
      y = CY;
      angle = u3 * TWO_PI;
    } else if (scene.behavior === "orbit") {
      var posAngle = u3 * TWO_PI;
      var radius = scene.orbitRadiusMin + u1 * (scene.orbitRadiusMax - scene.orbitRadiusMin);
      x = CX + Math.cos(posAngle) * radius;
      y = CY + Math.sin(posAngle) * radius;
      angle = posAngle + Math.PI / 2;
    } else if (scene.behavior === "fountain") {
      x = CX + (u1 - 0.5) * 80;
      y = 560;
      angle = -Math.PI / 2 + (u3 - 0.5) * 0.6;
    } else {
      x = u1 * W;
      y = u2 * H;
      angle = u3 * TWO_PI;
    }
    var speed = scene.speedMin + u4 * (scene.speedMax - scene.speedMin);
    var vx = Math.cos(angle) * speed;
    var vy = Math.sin(angle) * speed;
    var r = scene.sizeMin + u5 * (scene.sizeMax - scene.sizeMin);
    var colorIdx = Math.min(scene.colors.length - 1, Math.floor(u6 * scene.colors.length));
    return {
      x: x, y: y, vx: vx, vy: vy, r: r,
      age: 0, life: scene.life, colorIdx: colorIdx, kind: "base", removed: false
    };
  }

  function initParticles(scene, count, seed) {
    var state = seed >>> 0;
    var particles = [];
    for (var i = 0; i < count; i++) {
      var res = drawSix(state);
      state = res.state;
      particles.push(makeParticle(scene, res.draws));
    }
    return { particles: particles, state: state };
  }

  function stepParticles(particles, scene, params, rngState) {
    var state = rngState >>> 0;
    var kept = [];
    for (var i = 0; i < particles.length; i++) {
      var p = particles[i];
      p.vx = (p.vx + params.wind) * params.drag;
      p.vy = (p.vy + params.gravity) * params.drag;
      p.x = p.x + p.vx * params.speedMul;
      p.y = p.y + p.vy * params.speedMul;
      p.age += 1;
      if (p.kind === "burst") {
        if (p.age >= p.life) {
          p.removed = true;
          continue;
        }
        kept.push(p);
        continue;
      }
      if (scene.boundary === "respawn" && p.age >= p.life) {
        var res = drawSix(state);
        state = res.state;
        var fresh = makeParticle(scene, res.draws);
        p.x = fresh.x; p.y = fresh.y; p.vx = fresh.vx; p.vy = fresh.vy;
        p.r = fresh.r; p.age = 0; p.life = fresh.life; p.colorIdx = fresh.colorIdx;
      } else if (scene.boundary === "wrap") {
        p.x = ((p.x % W) + W) % W;
        p.y = ((p.y % H) + H) % H;
      }
      kept.push(p);
    }
    return { particles: kept, rngState: state };
  }

  function round2(n) {
    return Math.round(n * 100) / 100;
  }

  function computeStats(particles, sizeMul) {
    var count = particles.length;
    var sumSpeed = 0;
    var kinetic = 0;
    for (var i = 0; i < particles.length; i++) {
      var p = particles[i];
      var v2 = p.vx * p.vx + p.vy * p.vy;
      sumSpeed += Math.sqrt(v2);
      var mass = (p.r * sizeMul) / 10;
      kinetic += 0.5 * mass * v2;
    }
    return {
      count: count,
      avgSpeed: count ? round2(sumSpeed / count) : 0,
      kinetic: round2(kinetic)
    };
  }

  /* ---------- UI state ---------- */
  var state = {
    scene: SCENES[0],
    seed: RULES.lcg.seed,
    rngState: RULES.lcg.seed,
    particles: [],
    count: SCENES[0].count,
    params: { speedMul: RULES.limits.speedMulDefault, wind: SCENES[0].wind, gravity: SCENES[0].gravity, drag: SCENES[0].drag, sizeMul: RULES.limits.sizeMulDefault },
    running: true,
    frameCount: 0,
    fps: 0,
    burstActive: 0,
    reducedNotice: false
  };
  var lastTs = null;
  var acc = 0;
  var fpsFrames = 0;
  var fpsWindowStart = null;
  var helpTrigger = null;

  function $(id) { return document.getElementById(id); }

  function sceneById(id) {
    for (var i = 0; i < SCENES.length; i++) {
      if (SCENES[i].id === id) return SCENES[i];
    }
    return SCENES[0];
  }

  /* ---------- Rendering ---------- */
  function makeCircle(p) {
    var el = document.createElementNS(SVG_NS, "circle");
    el.setAttribute("class", "particle p-c" + (p.colorIdx % 4));
    el.setAttribute("cx", p.x.toFixed(1));
    el.setAttribute("cy", p.y.toFixed(1));
    el.setAttribute("r", (p.r * state.params.sizeMul).toFixed(2));
    el.setAttribute("opacity", "0.92");
    $("particle-layer").appendChild(el);
    return el;
  }

  function rebuild(resetFrames) {
    var result = initParticles(state.scene, state.count, state.seed);
    state.particles = result.particles;
    state.rngState = result.state;
    state.burstActive = 0;
    if (resetFrames) state.frameCount = 0;
    var layer = $("particle-layer");
    layer.innerHTML = "";
    for (var i = 0; i < state.particles.length; i++) {
      state.particles[i].el = makeCircle(state.particles[i]);
    }
    updateStatsDom();
    renderParticles();
  }

  function renderParticles() {
    var sizeMul = state.params.sizeMul;
    for (var i = 0; i < state.particles.length; i++) {
      var p = state.particles[i];
      if (!p.el) continue;
      p.el.setAttribute("cx", p.x.toFixed(1));
      p.el.setAttribute("cy", p.y.toFixed(1));
      p.el.setAttribute("r", (p.r * sizeMul).toFixed(2));
      if (p.kind === "burst") {
        p.el.setAttribute("opacity", Math.max(0.1, 1 - p.age / p.life).toFixed(2));
      }
    }
  }

  function updateStatsDom() {
    var s = computeStats(state.particles, state.params.sizeMul);
    $("stat-count").textContent = String(s.count);
    $("stat-scene").textContent = state.scene.name;
    $("stat-speed").textContent = s.avgSpeed.toFixed(2);
    $("stat-kinetic").textContent = s.kinetic.toFixed(2);
    $("stat-frames").textContent = String(state.frameCount);
    state.burstActive = s.count - state.count;
  }

  function updateFpsDom() {
    $("stat-fps").textContent = state.running && !document.hidden ? String(state.fps) : "0";
  }

  function updateStatus() {
    var mode = state.reducedNotice && !state.running ? "已按系统「减少动态效果」偏好暂停载入，按空格或「开始展演」开始" : (!state.running ? "已暂停" : (document.hidden ? "页面隐藏，已停步" : "运行中"));
    $("status-line").textContent = mode + " · 当前预设：" + state.scene.name + " · 粒子 " + state.particles.length + " 颗 · 快捷键：空格暂停 · R 重置 · H 帮助";
    var playBtn = $("btn-play");
    playBtn.textContent = state.running ? "暂停展演" : "开始展演";
    playBtn.setAttribute("aria-pressed", state.running ? "true" : "false");
    var badge = $("stage-paused");
    if (state.running) badge.classList.add("is-hidden");
    else badge.classList.remove("is-hidden");
  }

  function renderPresets() {
    var html = "";
    for (var i = 0; i < SCENES.length; i++) {
      var sc = SCENES[i];
      var on = sc.id === state.scene.id;
      html += '<button class="preset-btn" type="button" data-scene="' + sc.id + '" aria-pressed="' + (on ? "true" : "false") + '">' + sc.name + "</button>";
    }
    $("preset-list").innerHTML = html;
  }

  function syncSceneInfo() {
    $("scene-name").textContent = state.scene.name;
    $("scene-desc").textContent = state.scene.description;
    var btns = document.querySelectorAll("#preset-list [data-scene]");
    for (var i = 0; i < btns.length; i++) {
      btns[i].setAttribute("aria-pressed", btns[i].getAttribute("data-scene") === state.scene.id ? "true" : "false");
    }
  }

  function syncSliders() {
    $("ctl-count").value = state.count;
    $("out-count").textContent = String(state.count);
    $("ctl-speed").value = state.params.speedMul;
    $("out-speed").textContent = state.params.speedMul.toFixed(2) + "×";
    $("ctl-wind").value = state.params.wind;
    $("out-wind").textContent = state.params.wind.toFixed(2);
    $("ctl-gravity").value = state.params.gravity;
    $("out-gravity").textContent = state.params.gravity.toFixed(2);
    $("ctl-drag").value = state.params.drag;
    $("out-drag").textContent = state.params.drag.toFixed(2);
    $("ctl-size").value = state.params.sizeMul;
    $("out-size").textContent = state.params.sizeMul.toFixed(1) + "×";
  }

  function applyScene(scene, resetFrames) {
    state.scene = scene;
    state.count = Math.min(META.countMax, Math.max(META.countMin, scene.count));
    state.params = {
      speedMul: RULES.limits.speedMulDefault,
      wind: scene.wind,
      gravity: scene.gravity,
      drag: scene.drag,
      sizeMul: RULES.limits.sizeMulDefault
    };
    syncSceneInfo();
    syncSliders();
    rebuild(resetFrames !== false);
    updateStatus();
  }

  function resetAll() {
    state.seed = RULES.lcg.seed;
    applyScene(state.scene, true);
    $("note-count").textContent = "数量变化会用固定种子重新初始化并重置帧计数。";
  }

  function setRunning(run) {
    state.running = !!run;
    state.reducedNotice = false;
    acc = 0;
    fpsFrames = 0;
    fpsWindowStart = null;
    if (!state.running) state.fps = 0;
    updateStatus();
    updateFpsDom();
  }

  /* ---------- Burst interaction ---------- */
  function spawnBurstWorld(wx, wy) {
    var inter = RULES.interaction;
    if (state.burstActive >= 200) return;
    for (var i = 0; i < inter.burstCount; i++) {
      var res = drawSix(state.rngState);
      state.rngState = res.state;
      var d = res.draws;
      var angle = d[2] * TWO_PI;
      var speed = inter.burstSpeedMin + d[3] * (inter.burstSpeedMax - inter.burstSpeedMin);
      var r = 2 + d[4] * 2.5;
      var colorIdx = Math.min(state.scene.colors.length - 1, Math.floor(d[5] * state.scene.colors.length));
      var p = {
        x: wx, y: wy, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
        r: r, age: 0, life: inter.burstLife, colorIdx: colorIdx, kind: "burst", removed: false
      };
      p.el = makeCircle(p);
      state.particles.push(p);
      state.burstActive += 1;
    }
    updateStatsDom();
  }

  function pointerToWorld(clientX, clientY) {
    var svg = $("stage-svg");
    var rect = svg.getBoundingClientRect();
    if (!rect.width || !rect.height) return { x: CX, y: CY };
    return {
      x: Math.max(0, Math.min(W, ((clientX - rect.left) / rect.width) * W)),
      y: Math.max(0, Math.min(H, ((clientY - rect.top) / rect.height) * H))
    };
  }

  /* ---------- Animation loop ---------- */
  function doStep() {
    var res = stepParticles(state.particles, state.scene, state.params, state.rngState);
    state.rngState = res.rngState;
    for (var i = 0; i < state.particles.length; i++) {
      var p = state.particles[i];
      if (p.removed && p.el && p.el.parentNode) p.el.parentNode.removeChild(p.el);
    }
    state.particles = res.particles;
    state.frameCount += 1;
    updateStatsDom();
  }

  function raf(ts) {
    if (lastTs === null) lastTs = ts;
    var dt = ts - lastTs;
    lastTs = ts;
    var active = state.running && !document.hidden;
    if (active) {
      acc += dt;
      var stepMs = 1000 / RULES.frame.tickHz;
      var steps = 0;
      while (acc >= stepMs && steps < RULES.frame.maxStepsPerFrame) {
        doStep();
        acc -= stepMs;
        steps += 1;
      }
      if (acc > stepMs * RULES.frame.maxStepsPerFrame) acc = 0;
      if (fpsWindowStart === null) fpsWindowStart = ts;
      fpsFrames += 1;
      if (ts - fpsWindowStart >= 1000) {
        state.fps = Math.round((fpsFrames * 1000) / (ts - fpsWindowStart));
        fpsFrames = 0;
        fpsWindowStart = ts;
      }
    } else {
      acc = 0;
      fpsFrames = 0;
      fpsWindowStart = null;
      state.fps = 0;
    }
    renderParticles();
    updateFpsDom();
    if (state.frameCount % 15 === 0) updateStatus();
    window.requestAnimationFrame(raf);
  }

  /* ---------- Help dialog ---------- */
  function openHelp(trigger) {
    helpTrigger = trigger || null;
    $("help-dialog").hidden = false;
    $("btn-help-close").focus();
  }

  function closeHelp() {
    $("help-dialog").hidden = true;
    if (helpTrigger && document.body.contains(helpTrigger)) helpTrigger.focus();
    else $("btn-help").focus();
  }

  /* ---------- Init ---------- */
  function init() {
    renderPresets();
    syncSceneInfo();
    syncSliders();

    var prefersReduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    state.running = !prefersReduced;
    state.reducedNotice = !!prefersReduced;
    state.seed = RULES.lcg.seed;
    rebuild(true);
    updateStatus();
    updateFpsDom();

    $("btn-play").addEventListener("click", function () { setRunning(!state.running); });
    $("btn-reset").addEventListener("click", resetAll);
    $("btn-reset2").addEventListener("click", resetAll);
    $("btn-rules").addEventListener("click", function () { openHelp($("btn-rules")); });
    $("btn-help").addEventListener("click", function () { openHelp($("btn-help")); });
    $("btn-help-close").addEventListener("click", closeHelp);
    $("help-dialog").addEventListener("click", function (ev) {
      if (ev.target === $("help-dialog")) closeHelp();
    });

    var themeBtn = $("btn-theme");
    themeBtn.addEventListener("click", function () {
      var root = document.documentElement;
      var dark = root.getAttribute("data-theme") === "dark";
      root.setAttribute("data-theme", dark ? "light" : "dark");
      themeBtn.setAttribute("aria-pressed", dark ? "false" : "true");
      themeBtn.textContent = dark ? "深色" : "浅色";
      themeBtn.setAttribute("aria-label", dark ? "切换到深色主题" : "切换到浅色主题");
    });

    $("preset-list").addEventListener("click", function (ev) {
      var btn = ev.target.closest ? ev.target.closest("[data-scene]") : null;
      if (btn) applyScene(sceneById(btn.getAttribute("data-scene")), true);
    });
    function stepScene(delta) {
      var idx = 0;
      for (var i = 0; i < SCENES.length; i++) if (SCENES[i].id === state.scene.id) idx = i;
      var next = (idx + delta + SCENES.length) % SCENES.length;
      applyScene(SCENES[next], true);
    }
    $("btn-prev").addEventListener("click", function () { stepScene(-1); });
    $("btn-next").addEventListener("click", function () { stepScene(1); });

    $("ctl-count").addEventListener("input", function () {
      var v = Math.round(Number(this.value) / RULES.limits.countStep) * RULES.limits.countStep;
      v = Math.min(META.countMax, Math.max(META.countMin, v));
      state.count = v;
      $("out-count").textContent = String(v);
      $("note-count").textContent = v === META.countMin ? "已到最小粒子数 20：粒子已用固定种子重新初始化并重置帧计数。" : "数量变化会用固定种子重新初始化并重置帧计数。";
      rebuild(true);
      updateStatus();
    });
    $("ctl-speed").addEventListener("input", function () {
      state.params.speedMul = Number(this.value);
      $("out-speed").textContent = state.params.speedMul.toFixed(2) + "×";
    });
    $("ctl-wind").addEventListener("input", function () {
      state.params.wind = Number(this.value);
      $("out-wind").textContent = state.params.wind.toFixed(2);
    });
    $("ctl-gravity").addEventListener("input", function () {
      state.params.gravity = Number(this.value);
      $("out-gravity").textContent = state.params.gravity.toFixed(2);
    });
    $("ctl-drag").addEventListener("input", function () {
      state.params.drag = Number(this.value);
      $("out-drag").textContent = state.params.drag.toFixed(2);
    });
    $("ctl-size").addEventListener("input", function () {
      state.params.sizeMul = Number(this.value);
      $("out-size").textContent = state.params.sizeMul.toFixed(1) + "×";
      updateStatsDom();
      renderParticles();
    });

    var svg = $("stage-svg");
    var dragging = false;
    svg.addEventListener("pointerdown", function (ev) {
      dragging = true;
      var pt = pointerToWorld(ev.clientX, ev.clientY);
      spawnBurstWorld(pt.x, pt.y);
      if (svg.setPointerCapture) {
        try { svg.setPointerCapture(ev.pointerId); } catch (e) { /* pointer capture not available */ }
      }
    });
    svg.addEventListener("pointermove", function (ev) {
      if (!dragging && !(ev.buttons > 0)) return;
      var pt = pointerToWorld(ev.clientX, ev.clientY);
      spawnBurstWorld(pt.x, pt.y);
    });
    svg.addEventListener("pointerup", function () { dragging = false; });
    svg.addEventListener("pointercancel", function () { dragging = false; });

    document.addEventListener("keydown", function (ev) {
      var tag = ev.target && ev.target.tagName ? ev.target.tagName.toUpperCase() : "";
      if (tag === "INPUT" || tag === "SELECT" || tag === "TEXTAREA") return;
      if (ev.key === "Escape") {
        if (!$("help-dialog").hidden) closeHelp();
        return;
      }
      if (ev.key === " " || ev.code === "Space") {
        ev.preventDefault();
        setRunning(!state.running);
      } else if (ev.key === "r" || ev.key === "R") {
        resetAll();
      } else if (ev.key === "h" || ev.key === "H") {
        if ($("help-dialog").hidden) openHelp(document.activeElement);
      }
    });

    document.addEventListener("visibilitychange", function () {
      if (document.hidden) {
        state.fps = 0;
        acc = 0;
      }
      updateStatus();
      updateFpsDom();
    });

    window.requestAnimationFrame(raf);
  }

  if (typeof module === "object" && module.exports) {
    module.exports = {
      SCENES: SCENES,
      META: META,
      RULES: RULES,
      lcgStep: lcgStep,
      drawSix: drawSix,
      makeParticle: makeParticle,
      initParticles: initParticles,
      stepParticles: stepParticles,
      computeStats: computeStats
    };
  }

  if (typeof document !== "undefined") {
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
    else init();
  }
})();
