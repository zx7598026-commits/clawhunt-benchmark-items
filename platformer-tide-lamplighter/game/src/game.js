/* 潮汐提灯人 (Tide Lamplighter) — 原创 2D 平台跳跃游戏引擎
 * 纯原生 JavaScript + Canvas 2D，零第三方依赖。作者：freecode（原创，MIT / CC-BY-4.0）。
 * 代码结构与需求编号（R1–R20）的对应关系见 ../README.md 的「需求—实现对照表」。
 *
 * 玩法一句话：提灯人靠「提灯滑翔」跨越潮汐水面——滑翔消耗灯油，落地自动回油；
 * 浮标随潮汐升降可站立，碎木台踩上半秒后塌落，风带会托起或推回提灯人；
 * 灯笼蟹只能踩头击败；第三关越过大潮触发线后，潮水会一路追到灯塔脚下。
 */
(function () {
  "use strict";

  var DATA = window.TL_DATA;
  var TILE = DATA.TILE;
  var WORLDS = DATA.WORLDS;
  var VW = 960, VH = 544;
  var STEP = 1 / 120;

  // ---- 手感参数（可调，rubric 中的定量检查以此为准）----------------------------
  var CFG = {
    RUN: 250, ACCEL: 2700, AIR_ACCEL: 2100, FRICTION: 2600, AIR_DRAG: 520,
    GRAVITY: 2000, MAX_FALL: 820,
    JUMP_V: 670, JUMP_CUT: 220, COYOTE: 0.10, JUMP_BUFFER: 0.12,
    GLIDE_FALL: 150, OIL_MAX: 100, OIL_DRAIN: 20, OIL_REFILL: 45, OIL_MIN: 12, OIL_JAR: 45,
    STOMP_BOUNCE: 420, HURT_FREEZE: 0.35, INVINCIBLE_TIME: 1.25,
    SHELL_RADIUS: 26, CRUMBLE_DELAY: 0.55, CRUMBLE_RESPAWN: 2.4,
    WIND_UP_MAX: 420
  };

  var LEFT_KEYS = ["ArrowLeft", "KeyA"];
  var RIGHT_KEYS = ["ArrowRight", "KeyD"];
  var JUMP_KEYS = ["Space", "ArrowUp", "KeyW"];
  var PAUSE_KEYS = ["Escape", "KeyP"];
  var GAME_KEYS = LEFT_KEYS.concat(RIGHT_KEYS, JUMP_KEYS, PAUSE_KEYS, ["KeyM", "KeyR", "Enter", "Digit1", "Digit2", "Digit3"]);

  var canvas = document.getElementById("game");
  var ctx = canvas.getContext("2d");
  var keysDown = new Set();
  var pressQueue = new Set();
  var mouse = { x: -1, y: -1, click: null };

  var scene = "title";           // title | select | play | pause | clear
  var levelIndex = 0;
  var menuIndex = 0;
  var L = null;                  // 当前关卡运行时
  var clock = 0;                 // 全局动画时钟
  var clearData = null;
  var flashText = null;          // 顶部短提示 { text, t }（游戏内）
  var toast = null;              // 全局短提示 { text, t }（静音开关等，任何界面都显示）
  var uiButtons = [];            // 当前帧的可点击区域

  var STORE_KEY = "tide-lamplighter-best-v1";
  var bests = loadBests();

  function loadBests() {
    try { return JSON.parse(localStorage.getItem(STORE_KEY) || "{}") || {}; } catch (e) { return {}; }
  }
  function saveBests() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(bests)); } catch (e) {}
  }
  function unlockAudio() { if (window.TLAudio) window.TLAudio.unlock(); }
  function sfx(name) { if (window.TLAudio) window.TLAudio.play(name); }

  // ---- 输入 -------------------------------------------------------------------
  window.addEventListener("keydown", function (e) {
    if (GAME_KEYS.indexOf(e.code) >= 0) e.preventDefault();
    if (e.repeat) return;
    keysDown.add(e.code);
    pressQueue.add(e.code);
    unlockAudio();
  });
  window.addEventListener("keyup", function (e) {
    keysDown.delete(e.code);
  });
  window.addEventListener("blur", function () { keysDown.clear(); });

  canvas.addEventListener("pointermove", function (e) {
    var r = canvas.getBoundingClientRect();
    mouse.x = (e.clientX - r.left) * VW / r.width;
    mouse.y = (e.clientY - r.top) * VH / r.height;
  });
  canvas.addEventListener("pointerdown", function (e) {
    var r = canvas.getBoundingClientRect();
    mouse.x = (e.clientX - r.left) * VW / r.width;
    mouse.y = (e.clientY - r.top) * VH / r.height;
    mouse.click = { x: mouse.x, y: mouse.y };
    unlockAudio();
    canvas.focus();
  });
  canvas.addEventListener("pointerleave", function () { mouse.x = -1; mouse.y = -1; });

  Array.prototype.forEach.call(document.querySelectorAll("#touch button"), function (btn) {
    var key = btn.getAttribute("data-key");
    function down(e) {
      e.preventDefault();
      keysDown.add(key); pressQueue.add(key);
      btn.classList.add("held");
      unlockAudio();
    }
    function up(e) {
      if (e) e.preventDefault();
      keysDown.delete(key); btn.classList.remove("held");
    }
    btn.addEventListener("pointerdown", down);
    btn.addEventListener("pointerup", up);
    btn.addEventListener("pointercancel", up);
    btn.addEventListener("pointerleave", up);
  });

  function held(codes) { for (var i = 0; i < codes.length; i++) if (keysDown.has(codes[i])) return true; return false; }
  function consume(codes) {
    for (var i = 0; i < codes.length; i++) {
      if (pressQueue.has(codes[i])) { pressQueue.delete(codes[i]); return true; }
    }
    return false;
  }
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function approach(v, target, maxDelta) {
    if (v < target) return Math.min(v + maxDelta, target);
    if (v > target) return Math.max(v - maxDelta, target);
    return v;
  }
  function overlap(a, b) { return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y; }
  function fmtTime(t) {
    if (t == null || isNaN(t)) return "--:--.--";
    var m = Math.floor(t / 60), s = Math.floor(t % 60), c = Math.floor((t - Math.floor(t)) * 100);
    return (m < 10 ? "0" : "") + m + ":" + (s < 10 ? "0" : "") + s + "." + (c < 10 ? "0" : "") + c;
  }
  function rand(a, b) { return a + Math.random() * (b - a); }

  // ---- 关卡运行时 -------------------------------------------------------------
  function makePlayer(x, yFeet) {
    return {
      x: x, y: yFeet - 28, w: 20, h: 28, vx: 0, vy: 0, facing: 1,
      onGround: false, coyote: 0, jumpBuffer: 0,
      gliding: false, oil: CFG.OIL_MAX, inWind: 0, stompT: 0,
      invincible: 0, hurtFlash: 0, respawnT: 0, riding: null, anim: 0, prevBottom: yFeet
    };
  }

  function tideYAt(t) {
    var d = L.def.tide;
    return (L.waterBase + d.amp * Math.sin(t)) * TILE;
  }

  function buildLevel(index) {
    var def = WORLDS[index];
    var worldW = def.cols * TILE, worldH = def.rows * TILE;
    var solids = def.solids.map(function (s) {
      // 一格厚、悬空的平台是“可从下方跳上去”的单向平台；地面与厚实心块仍是全实心
      return { x: s[0] * TILE, y: s[1] * TILE, w: s[2] * TILE, h: s[3] * TILE, isMover: false, oneWay: s[3] === 1 && (s[1] + s[3]) < def.rows };
    });
    var crumbles = def.crumble.map(function (c, i) {
      return { x: c[0] * TILE, y: c[1] * TILE, w: c[2] * TILE, h: 14, state: "solid", timer: 0, dx: 0, dy: 0, oneWay: true, isCrumble: true, seed: i * 1.7 };
    });
    var buoys = def.buoys.map(function (b, i) {
      return { x: b[0] * TILE, w: b[1] * TILE, y: 0, h: 12, dx: 0, dy: 0, oneWay: true, isBuoy: true, phase: i * 1.3 };
    });
    var winds = def.winds.map(function (w) {
      return { x: w.x * TILE, y: w.y * TILE, w: w.w * TILE, h: w.h * TILE, fx: w.fx, fy: w.fy };
    });
    var shells = def.shells.map(function (g, i) {
      return { x: (g[0] + 0.5) * TILE, y: (g[1] + 0.5) * TILE, taken: false, phase: i * 0.7 };
    });
    var jars = def.oilJars.map(function (j, i) {
      return { x: (j[0] + 0.5) * TILE, y: (j[1] + 0.5) * TILE, taken: false, phase: i * 1.1 };
    });
    var checkpoints = def.checkpoints.map(function (c) {
      return { x: c[0] * TILE + TILE / 2, yFeet: c[1] * TILE, active: false, pulse: 0 };
    });
    var enemies = def.enemies.map(function (e) {
      return { sx: e.x * TILE, x: e.x * TILE, feetY: e.y * TILE, range: e.range * TILE, speed: e.speed, dir: 1, w: 26, h: 20, alive: true, deadT: 0, anim: Math.random() * 6 };
    });
    var p = makePlayer(def.start.x * TILE + (TILE - 20) / 2, def.start.y * TILE);
    var level = {
      def: def, index: index, worldW: worldW, worldH: worldH, solids: solids, crumbles: crumbles, buoys: buoys, winds: winds,
      shells: shells, jars: jars, checkpoints: checkpoints, enemies: enemies,
      allSolids: solids.concat(crumbles, buoys), particles: [], bubbles: [], time: 0, deaths: 0,
      shellCount: 0, respawn: { x: p.x, yFeet: def.start.y * TILE }, player: p, camX: 0,
      shake: 0, introT: 2.4, banner: null, goal: { x: def.goal.x * TILE, y: (def.goal.y - 3) * TILE, w: TILE, h: 3 * TILE },
      finishT: 0, nearSign: null,
      waterBase: def.tide.base, tidePhase: Math.PI * 2 * def.tide.phase, waterY: 0, surgeOn: false, surgeKick: 0
    };
    L = level;
    L.waterY = (L.waterBase + def.tide.amp * Math.sin(L.tidePhase)) * TILE;
    for (var i = 0; i < buoys.length; i++) { buoys[i].y = L.waterY - 8 + Math.sin(i * 1.3) * 2; }
    return level;
  }

  function startLevel(index) {
    levelIndex = index;
    buildLevel(index);
    scene = "play";
    flashText = null;
    mouse.click = null;
    uiButtons = [];
    if (window.TLAudio) window.TLAudio.unlock();
  }

  // ---- 粒子 -------------------------------------------------------------------
  function burst(x, y, n, color, speed, life, gravity, size) {
    for (var i = 0; i < n; i++) {
      var a = Math.random() * Math.PI * 2, s = rand(speed * 0.35, speed);
      L.particles.push({
        x: x, y: y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - speed * 0.25,
        life: rand(life * 0.6, life), maxLife: life, color: color, size: rand(2, size || 4), gravity: gravity == null ? 900 : gravity
      });
    }
  }
  function splash(x, y, n, color) {
    for (var i = 0; i < n; i++) {
      L.particles.push({ x: x + rand(-14, 14), y: y, vx: rand(-90, 90), vy: rand(-260, -90), life: rand(0.3, 0.6), maxLife: 0.6, color: color || "#cfefff", size: rand(2, 5), gravity: 900 });
    }
  }
  function addShake(amount) { L.shake = Math.max(L.shake, amount); }

  // ---- 玩家受伤 / 重生 ----------------------------------------------------------
  function hurtPlayer(reason) {
    var p = L.player;
    if (p.invincible > 0 || p.respawnT > 0 || scene !== "play") return;
    L.deaths++;
    sfx("hurt");
    burst(p.x + p.w / 2, p.y + p.h / 2, 14, "#ff8a80", 240, 0.5);
    if (reason === "water") splash(p.x + p.w / 2, L.waterY, 10, "#cfefff");
    addShake(0.35);
    p.respawnT = CFG.HURT_FREEZE;
    p.vx = 0; p.vy = 0; p.gliding = false; p.riding = null;
    p.hurtFlash = 0.3;
    var atShrine = (L.respawn.x > L.def.start.x * TILE + 4 || L.respawn.yFeet < L.def.start.y * TILE - 4);
    var tail = atShrine ? "从潮汐石碑重新出发" : "回到起点，再试一次！";
    flashText = { text: (reason === "water" ? "被潮水卷走了！" : "被灯笼蟹撞到了！") + tail, t: 1.7 };
  }

  function respawnPlayer() {
    var p = L.player;
    p.x = L.respawn.x; p.y = L.respawn.yFeet - p.h;
    p.vx = 0; p.vy = 0; p.onGround = true; p.coyote = 0; p.jumpBuffer = 0;
    p.gliding = false; p.oil = CFG.OIL_MAX; p.riding = null; p.invincible = CFG.INVINCIBLE_TIME; p.inWind = 0;
    // 大潮退回起点：阵亡后需要重新越过大潮触发线
    if (L.def.surge) { L.surgeOn = false; L.waterBase = L.def.tide.base; }
    for (var i = 0; i < L.crumbles.length; i++) { var c = L.crumbles[i]; if (c.state !== "solid") { c.state = "solid"; c.timer = 0; } }
  }

  // ---- 潮汐浮标 / 碎木台 --------------------------------------------------------
  function updateBuoys() {
    for (var i = 0; i < L.buoys.length; i++) {
      var b = L.buoys[i];
      var ny = L.waterY - 8 + Math.sin(L.time * 1.7 + b.phase) * 2;
      b.dy = ny - b.y; b.dx = 0; b.y = ny;
    }
  }

  function updateCrumbles(dt) {
    for (var i = 0; i < L.crumbles.length; i++) {
      var c = L.crumbles[i];
      if (c.state === "shaking") {
        c.timer -= dt;
        c.dx = Math.sin(L.time * 70 + c.seed) * 2.2; c.dy = 0;
        if (c.timer <= 0) {
          c.state = "gone"; c.timer = CFG.CRUMBLE_RESPAWN; c.dx = 0; c.dy = 0;
          sfx("crumble");
          burst(c.x + c.w / 2, c.y + 6, 12, "#c79a6a", 140, 0.5, 700, 5);
          if (L.player.riding === c) L.player.riding = null;
        }
      } else if (c.state === "gone") {
        c.timer -= dt;
        if (c.timer <= 0) { c.state = "solid"; c.timer = 0; }
      } else {
        c.dx = 0; c.dy = 0; c.timer = 0;
      }
    }
  }

  // ---- 玩家更新 ----------------------------------------------------------------
  function updatePlayer(dt) {
    var p = L.player;
    p.anim += dt;
    p.invincible = Math.max(0, p.invincible - dt);
    p.hurtFlash = Math.max(0, p.hurtFlash - dt);
    p.jumpBuffer = Math.max(0, p.jumpBuffer - dt);
    p.inWind = Math.max(0, p.inWind - dt);
    p.stompT = Math.max(0, (p.stompT || 0) - dt);

    if (p.respawnT > 0) {
      p.respawnT -= dt;
      if (p.respawnT <= 0) { p.respawnT = 0; respawnPlayer(); }
      return;
    }
    p.prevBottom = p.y + p.h;

    // 被浮标或移动平台带着走
    if (p.riding && (p.riding.isBuoy || p.riding.isMover)) { p.x += p.riding.dx; p.y += p.riding.dy; }

    var dir = 0;
    if (held(LEFT_KEYS)) dir -= 1;
    if (held(RIGHT_KEYS)) dir += 1;
    if (dir !== 0) p.facing = dir;

    var target = dir * CFG.RUN;
    var accel;
    if (p.onGround) accel = dir !== 0 ? CFG.ACCEL : CFG.FRICTION;
    else accel = dir !== 0 ? CFG.AIR_ACCEL : CFG.AIR_DRAG;
    p.vx = approach(p.vx, target, accel * dt);
    p.vy = Math.min(p.vy + CFG.GRAVITY * dt, CFG.MAX_FALL);

    // 风带：上升气流 / 顺风 / 逆风（加速度直接作用在速度上）
    var wbox = { x: p.x - 2, y: p.y - 2, w: p.w + 4, h: p.h + 4 };
    for (var wi = 0; wi < L.winds.length; wi++) {
      var wz = L.winds[wi];
      if (overlap(wbox, wz)) {
        p.vx += wz.fx * dt;
        if (wz.fy < 0) p.vy = Math.max(-CFG.WIND_UP_MAX, p.vy + wz.fy * dt);
        else p.vy += wz.fy * dt;
        p.inWind = 0.12;
      }
    }

    // 跳跃：土狼时间 + 输入缓冲
    if (p.jumpBuffer > 0) {
      if (p.onGround || p.coyote > 0) {
        p.vy = -CFG.JUMP_V; p.onGround = false; p.coyote = 0; p.jumpBuffer = 0; p.riding = null; p.gliding = false;
        sfx("jump");
        burst(p.x + p.w / 2, p.y + p.h, 5, "#cfe8ff", 70, 0.25, 300, 3);
      }
    }
    // 松开跳跃键提前截断上升：可变跳跃高度
    if (!held(JUMP_KEYS) && p.vy < -CFG.JUMP_CUT && !(p.stompT > 0) && !(p.inWind > 0)) p.vy = -CFG.JUMP_CUT;

    // 提灯滑翔：下落中按住跳跃键；展开需灯油 ≥ OIL_MIN，滑翔中每秒耗 OIL_DRAIN，耗尽自动收起
    var wasGliding = p.gliding;
    var wantGlide = !p.onGround && held(JUMP_KEYS) && p.vy > 30 && (p.gliding || p.oil >= CFG.OIL_MIN);
    if (wantGlide) {
      if (!wasGliding) { sfx("glide"); burst(p.x + p.w / 2, p.y - 4, 6, "#ffe6a3", 60, 0.3, -30, 3); }
      p.gliding = true;
      if (p.vy > CFG.GLIDE_FALL) p.vy = CFG.GLIDE_FALL;
      p.oil -= CFG.OIL_DRAIN * dt;
      if (p.oil <= 0) { p.oil = 0; p.gliding = false; }
    } else {
      p.gliding = false;
    }

    // 水平移动与碰撞（实心块；单向平台与浮标不挡水平方向）
    p.x += p.vx * dt;
    for (var i = 0; i < L.allSolids.length; i++) {
      var s = L.allSolids[i];
      if (s.oneWay || s.state === "gone" || !overlap(p, s)) continue;
      if (p.vx > 0) { p.x = s.x - p.w; p.vx = 0; }
      else if (p.vx < 0) { p.x = s.x + s.w; p.vx = 0; }
    }
    p.x = clamp(p.x, 0, L.worldW - p.w);

    // 垂直移动与碰撞
    var wasOnGround = p.onGround;
    var fallSpeed = p.vy;
    p.y += p.vy * dt;
    p.onGround = false; p.riding = null;
    for (var j = 0; j < L.allSolids.length; j++) {
      var sol = L.allSolids[j];
      if (sol.state === "gone" || !overlap(p, sol)) continue;
      if (p.vy >= 0) {
        // 单向平台 / 浮标：只有从上方落下（上一帧脚底还在顶面之上）才踩得住
        if (sol.oneWay && p.prevBottom > sol.y + 8) continue;
        p.y = sol.y - p.h; p.vy = 0; p.onGround = true; p.gliding = false;
        if (sol.isBuoy || sol.isMover || sol.isCrumble) p.riding = sol;
      } else {
        if (sol.oneWay) continue;
        p.y = sol.y + sol.h + 0.01; p.vy = 0;
      }
    }

    if (p.onGround) {
      p.coyote = CFG.COYOTE;
      p.oil = Math.min(CFG.OIL_MAX, p.oil + CFG.OIL_REFILL * dt);
      if (!wasOnGround && fallSpeed > 420) burst(p.x + p.w / 2, p.y + p.h, 6, "#cfe8ff", 90, 0.25, 350, 3);
      // 踩上碎木台：开始 0.55 秒倒计时
      if (p.riding && p.riding.isCrumble && p.riding.state === "solid") { p.riding.state = "shaking"; p.riding.timer = CFG.CRUMBLE_DELAY; }
    } else {
      p.coyote = Math.max(0, p.coyote - dt);
    }

    // 掉出世界 / 落水（水面到达脚底以下 6px 即判定）
    if (p.y > L.worldH + 80) { hurtPlayer("water"); return; }
    if (p.y + p.h > L.waterY + 6) { hurtPlayer("water"); return; }
  }

  // ---- 灯笼蟹 -------------------------------------------------------------------
  function killEnemy(e) {
    if (!e.alive) return;
    e.alive = false; e.deadT = 0.35;
    sfx("stomp");
    burst(e.x + e.w / 2, e.feetY - e.h / 2, 10, "#ffcf6b", 220, 0.4);
    addShake(0.12);
  }

  function updateEnemies(dt) {
    var p = L.player;
    for (var i = 0; i < L.enemies.length; i++) {
      var e = L.enemies[i];
      if (!e.alive) { e.deadT = Math.max(0, e.deadT - dt); continue; }
      e.anim += dt;
      e.x += e.dir * e.speed * dt;
      if (e.x > e.sx + e.range) { e.x = e.sx + e.range; e.dir = -1; }
      if (e.x < e.sx) { e.x = e.sx; e.dir = 1; }
      if (p.respawnT > 0 || scene !== "play") continue;
      var box = { x: e.x + 2, y: e.feetY - e.h + 2, w: e.w - 4, h: e.h - 2 };
      var pbox = { x: p.x + 3, y: p.y + 2, w: p.w - 6, h: p.h - 2 };
      if (!overlap(pbox, box)) continue;
      if (p.vy > 0 && p.prevBottom <= box.y + 12) {
        // 只有踩头能击败灯笼蟹：弹起并清空滞空输入
        killEnemy(e);
        p.vy = -CFG.STOMP_BOUNCE; p.onGround = false; p.gliding = false; p.coyote = 0; p.riding = null; p.jumpBuffer = 0; p.stompT = 0.22;
      } else if (p.invincible > 0) {
        // 无敌时间内穿过
      } else {
        hurtPlayer("enemy");
        return;
      }
    }
  }

  // ---- 收集物 / 油壶 / 存档点 / 终点 ----------------------------------------------
  function updatePickups(dt) {
    var p = L.player;
    if (p.respawnT > 0 || scene !== "play") return;
    var cx = p.x + p.w / 2, cy = p.y + p.h / 2;
    for (var i = 0; i < L.shells.length; i++) {
      var g = L.shells[i];
      if (g.taken) continue;
      var dx = cx - g.x, dy = cy - g.y;
      if (dx * dx + dy * dy < CFG.SHELL_RADIUS * CFG.SHELL_RADIUS) {
        g.taken = true; L.shellCount++;
        sfx("shell");
        burst(g.x, g.y, 8, "#ffe9a8", 150, 0.35, 0, 3);
      }
    }
    for (var k = 0; k < L.jars.length; k++) {
      var jr = L.jars[k];
      if (jr.taken) continue;
      var jx = cx - jr.x, jy = cy - jr.y;
      if (jx * jx + jy * jy < 28 * 28) {
        jr.taken = true;
        p.oil = Math.min(CFG.OIL_MAX, p.oil + CFG.OIL_JAR);
        sfx("jar");
        burst(jr.x, jr.y, 10, "#ffb703", 150, 0.4, 0, 3);
        flashText = { text: "灯油 +" + CFG.OIL_JAR, t: 1.0 };
      }
    }
    for (var c = 0; c < L.checkpoints.length; c++) {
      var cp = L.checkpoints[c];
      cp.pulse = Math.max(0, cp.pulse - dt);
      if (cp.active) continue;
      var zone = { x: cp.x - 18, y: cp.yFeet - 72, w: 36, h: 72 };
      if (overlap({ x: p.x, y: p.y, w: p.w, h: p.h }, zone)) {
        cp.active = true; cp.pulse = 0.6;
        L.respawn.x = cp.x - p.w / 2; L.respawn.yFeet = cp.yFeet;
        sfx("checkpoint");
        burst(cp.x, cp.yFeet - 40, 16, "#9fe7ff", 160, 0.6, -40);
        L.banner = { text: "潮汐石碑已点亮", sub: "落水或受伤后会从这里重新出发", t: 1.9 };
      }
    }
    // 灯塔之门
    var g2 = L.goal;
    if (overlap({ x: p.x + 2, y: p.y + 2, w: p.w - 4, h: p.h - 4 }, { x: g2.x + 6, y: g2.y + 12, w: g2.w - 4, h: g2.h - 12 })) {
      finishLevel();
    }
  }

  function updateParticles(dt) {
    for (var i = L.particles.length - 1; i >= 0; i--) {
      var q = L.particles[i];
      q.life -= dt;
      if (q.life <= 0) { L.particles.splice(i, 1); continue; }
      q.vy += q.gravity * dt;
      q.x += q.vx * dt; q.y += q.vy * dt;
    }
    // 水面气泡
    if (L.bubbles.length < 26 && Math.random() < dt * 5) {
      var bx = L.camX + rand(0, VW);
      L.bubbles.push({ x: bx, y: L.waterY + rand(4, 60), r: rand(1.5, 3.5), life: rand(0.6, 1.3), vy: rand(-34, -16) });
    }
    for (var b = L.bubbles.length - 1; b >= 0; b--) {
      var bb = L.bubbles[b];
      bb.life -= dt; bb.y += bb.vy * dt;
      if (bb.life <= 0) L.bubbles.splice(b, 1);
    }
  }

  function computeRank(time, got, total, deaths, par) {
    var score = 0, ratio = time / par, rate = total > 0 ? got / total : 1;
    if (ratio <= 1 && deaths <= 1) score += 2; else if (ratio <= 1.35) score += 1.1; else if (ratio <= 1.8) score += 0.5;
    if (rate >= 1) score += 1.5; else if (rate >= 0.6) score += 0.8;
    if (deaths === 0) score += 0.5;
    return score >= 3.4 ? "S" : score >= 2.4 ? "A" : score >= 1.4 ? "B" : "C";
  }

  function finishLevel() {
    if (scene !== "play") return;
    scene = "clear";
    var def = L.def, total = L.shells.length;
    var rank = computeRank(L.time, L.shellCount, total, L.deaths, def.parTime);
    var prev = bests[def.id];
    var isNewBest = !prev || prev.time == null || L.time < prev.time;
    var next = prev ? { time: prev.time, deaths: prev.deaths, shells: prev.shells, rank: prev.rank } : { time: null, deaths: 0, shells: 0, rank: "C" };
    // 三项分别取优：最短用时（同时记该次阵亡数）/ 最多萤贝 / 最高评价
    if (isNewBest) { next.time = L.time; next.deaths = L.deaths; }
    if (L.shellCount > (prev ? prev.shells : 0)) next.shells = L.shellCount;
    var rankOrder = { C: 0, B: 1, A: 2, S: 3 };
    if (!prev || rankOrder[rank] > rankOrder[prev.rank || "C"]) next.rank = rank;
    if (next.time == null) next.time = L.time;
    bests[def.id] = next; saveBests();
    clearData = {
      levelIndex: L.index, title: def.name, time: L.time, par: def.parTime, shells: L.shellCount, total: total,
      deaths: L.deaths, rank: rank, best: next, isNewBest: isNewBest, hasNext: L.index < WORLDS.length - 1
    };
    menuIndex = 0;
    sfx("win");
    burst(L.player.x + L.player.w / 2, L.player.y + L.player.h / 2, 30, "#ffd166", 300, 0.9, 300);
    L.finishT = 0;
  }

  // ---- 主更新 -----------------------------------------------------------------
  function update(dt) {
    if (!L || scene !== "play") return;
    L.time += dt;
    L.introT = Math.max(0, L.introT - dt);
    L.shake = Math.max(0, L.shake - dt);
    if (flashText) { flashText.t -= dt; if (flashText.t <= 0) flashText = null; }
    if (L.banner) { L.banner.t -= dt; if (L.banner.t <= 0) L.banner = null; }

    // 潮汐：相位连续累加（切换周期时水位不跳变）；第三关大潮触发后水位基线上涨
    var period = (L.surgeOn && L.def.surge) ? L.def.surge.period : L.def.tide.period;
    L.tidePhase += (Math.PI * 2 / period) * dt;
    // 大潮上涨 = 水面基线的“行号”变小（行号越小水位越高）：15.8 → 6.2
    if (L.def.surge && L.surgeOn) L.waterBase = Math.max(L.def.surge.maxBase, L.waterBase - L.def.surge.rate * dt);
    L.waterY = tideYAt(L.tidePhase);
    L.surgeKick = Math.max(0, L.surgeKick - dt);

    updateBuoys();
    updateCrumbles(dt);
    updatePlayer(dt);
    if (scene === "play") updateEnemies(dt);
    if (scene === "play") updatePickups(dt);
    updateParticles(dt);

    // 大潮触发：玩家中心越过 triggerX 列
    var p = L.player;
    if (L.def.surge && !L.surgeOn && p.respawnT <= 0 && p.x + p.w / 2 > L.def.surge.triggerX * TILE) {
      L.surgeOn = true;
      L.surgeKick = 1.2;
      sfx("surge"); addShake(0.45);
      L.banner = { text: "大潮来了！", sub: "别回头——沿灯阶一路向上，在淹没前赶到灯塔之门", t: 2.6 };
    }

    var target = clamp(p.x + p.w / 2 - VW * 0.42, 0, Math.max(0, L.worldW - VW));
    L.camX = lerp(L.camX, target, Math.min(1, 6 * dt));

    L.nearSign = null;
    if (L.def.signs) {
      for (var i = 0; i < L.def.signs.length; i++) {
        var s = L.def.signs[i];
        if (Math.abs(p.x + p.w / 2 - (s.x * TILE + 30)) < 150) { L.nearSign = s; break; }
      }
    }
  }

  // ============================================================================
  //  渲染 · 基础件
  // ============================================================================
  function rr(x, y, w, h, r) {
    r = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  function panel(x, y, w, h, r, fill, stroke) {
    rr(x, y, w, h, r || 12);
    ctx.fillStyle = fill || "rgba(8,14,30,0.78)"; ctx.fill();
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 1.5; ctx.stroke(); }
  }
  function fontOf(size, weight) { return (weight || 700) + " " + size + "px 'Microsoft YaHei','PingFang SC','Noto Sans SC',system-ui,sans-serif"; }
  function label(text, x, y, size, color, align, weight) {
    ctx.font = fontOf(size, weight);
    ctx.textAlign = align || "left"; ctx.textBaseline = "middle";
    ctx.fillStyle = color || "#f4f1e8";
    ctx.fillText(text, x, y);
  }
  function outlineLabel(text, x, y, size, color, align, weight, outline, lw) {
    ctx.font = fontOf(size, weight || 900);
    ctx.textAlign = align || "left"; ctx.textBaseline = "middle";
    ctx.lineJoin = "round"; ctx.lineWidth = lw || 6; ctx.strokeStyle = outline || "rgba(6,10,22,0.92)";
    ctx.strokeText(text, x, y);
    ctx.fillStyle = color || "#fff"; ctx.fillText(text, x, y);
  }
  function glowCircle(x, y, r, color, alpha) {
    var g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color); g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.save(); ctx.globalAlpha = alpha == null ? 0.5 : alpha; ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  }
  function wrapMod(x, mod) { var m = x % mod; if (m < 0) m += mod; return m; }
  function star4(x, y, r, color, alpha, rot) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot || 0); ctx.globalAlpha = alpha == null ? 1 : alpha;
    ctx.fillStyle = color; ctx.beginPath();
    for (var i = 0; i < 8; i++) {
      var rr2 = i % 2 === 0 ? r : r * 0.34, a = i * Math.PI / 4;
      if (i === 0) ctx.moveTo(Math.cos(a) * rr2, Math.sin(a) * rr2); else ctx.lineTo(Math.cos(a) * rr2, Math.sin(a) * rr2);
    }
    ctx.closePath(); ctx.fill(); ctx.restore();
  }

  // ---- 背景（视差）：潮汐天空、月轮、海蚀柱与灯塔剪影 ------------------------------
  function drawScenery(theme, camX, t, seed) {
    var g = ctx.createLinearGradient(0, 0, 0, VH);
    g.addColorStop(0, theme.skyTop); g.addColorStop(1, theme.skyBottom);
    ctx.fillStyle = g; ctx.fillRect(0, 0, VW, VH);
    // 星星
    for (var i = 0; i < 40; i++) {
      var sx = (i * 211.3 + seed * 47) % VW, sy = ((i * 83.9 + seed * 29) % 230) + 6;
      var tw = 0.28 + 0.3 * Math.sin(t * (0.7 + (i % 5) * 0.25) + i);
      ctx.fillStyle = "rgba(255,246,224," + tw.toFixed(2) + ")";
      var ss = (i % 5 === 0) ? 2.2 : 1.3; ctx.fillRect(sx, sy, ss, ss);
    }
    // 潮汐月轮（远景）
    var moonX = wrapMod(760 - camX * 0.05, 1240) - 140, moonY = 112;
    glowCircle(moonX, moonY, 150, theme.waterGlow, 0.26);
    ctx.fillStyle = "rgba(255,244,220,0.92)"; ctx.beginPath(); ctx.arc(moonX, moonY, 46, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.35)"; ctx.beginPath(); ctx.arc(moonX - 14, moonY - 10, 9, 0, Math.PI * 2); ctx.arc(moonX + 16, moonY + 12, 6, 0, Math.PI * 2); ctx.fill();
    // 远层：海蚀柱
    var p1 = camX * 0.16;
    ctx.fillStyle = theme.far;
    for (var a = 0; a < 12; a++) {
      var ax = a * 150 - (p1 % 150) - 70, ah = 70 + ((a * 53 + seed * 17) % 90);
      ctx.beginPath(); ctx.moveTo(ax, VH); ctx.lineTo(ax + 18, VH - ah); ctx.lineTo(ax + 42, VH - ah - 16); ctx.lineTo(ax + 70, VH - ah + 6); ctx.lineTo(ax + 96, VH); ctx.closePath(); ctx.fill();
    }
    // 中层：远处灯塔与断桅剪影
    var p2 = camX * 0.3;
    ctx.fillStyle = theme.mid;
    for (var b = 0; b < 10; b++) {
      var bx = b * 220 - (p2 % 220) - 100, bh = 60 + ((b * 41 + seed * 23) % 70);
      if ((b + seed) % 3 === 0) {
        // 灯塔剪影 + 旋转光束
        var lx = bx + 100, top = VH - 150 - bh * 0.4;
        ctx.beginPath(); ctx.moveTo(lx - 16, VH); ctx.lineTo(lx - 9, top); ctx.lineTo(lx + 9, top); ctx.lineTo(lx + 16, VH); ctx.closePath(); ctx.fill();
        ctx.fillRect(lx - 12, top - 12, 24, 12);
        var ba = t * 0.7 + b;
        ctx.save(); ctx.globalAlpha = 0.16; ctx.fillStyle = theme.accent;
        ctx.beginPath(); ctx.moveTo(lx, top - 6); ctx.lineTo(lx + Math.cos(ba) * 300, top - 6 - 46); ctx.lineTo(lx + Math.cos(ba) * 300, top - 6 + 46); ctx.closePath(); ctx.fill();
        ctx.restore();
        ctx.fillStyle = theme.accent; ctx.globalAlpha = 0.85; ctx.fillRect(lx - 5, top - 20, 10, 10); ctx.globalAlpha = 1; ctx.fillStyle = theme.mid;
      } else {
        ctx.beginPath(); ctx.moveTo(bx, VH); ctx.lineTo(bx + 30, VH - bh * 0.7); ctx.lineTo(bx + 86, VH - bh * 0.5); ctx.lineTo(bx + 130, VH - bh); ctx.lineTo(bx + 200, VH - bh * 0.6); ctx.lineTo(bx + 230, VH); ctx.closePath(); ctx.fill();
        ctx.fillRect(bx + 64, VH - bh * 0.5 - 46, 4, 50); ctx.fillRect(bx + 52, VH - bh * 0.5 - 40, 28, 3);
      }
    }
    // 底部雾气
    var fg = ctx.createLinearGradient(0, VH - 220, 0, VH);
    fg.addColorStop(0, "rgba(6,10,22,0)"); fg.addColorStop(1, "rgba(6,10,22,0.62)");
    ctx.fillStyle = fg; ctx.fillRect(0, VH - 220, VW, 220);
  }
  // ---- 场景物件 ----------------------------------------------------------------
  function drawSolid(s, theme, t) {
    ctx.fillStyle = theme.solidSide;
    rr(s.x, s.y, s.w, s.h, 6); ctx.fill();
    ctx.fillStyle = theme.solid;
    ctx.fillRect(s.x + 3, s.y + 8, s.w - 6, s.h - 10);
    // 横向岩层纹理
    ctx.strokeStyle = "rgba(8,12,26,0.2)"; ctx.lineWidth = 1.5;
    for (var ly = s.y + 28; ly < s.y + s.h - 3; ly += 22) {
      ctx.beginPath(); ctx.moveTo(s.x + 4, ly); ctx.lineTo(s.x + s.w - 4, ly); ctx.stroke();
      var off = (Math.floor((ly - s.y) / 22) % 2) * 26;
      for (var lx = s.x + 26 + off; lx < s.x + s.w - 6; lx += 52) {
        ctx.beginPath(); ctx.moveTo(lx, ly - 22); ctx.lineTo(lx, ly); ctx.stroke();
      }
    }
    // 顶部受潮的亮边
    ctx.fillStyle = theme.solidTop;
    rr(s.x, s.y, s.w, 9, 4.5); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.32)";
    ctx.fillRect(s.x + 5, s.y + 1.5, s.w - 10, 2);
    // 苔点 / 壳点
    ctx.fillStyle = "rgba(10,16,30,0.35)";
    for (var dx = s.x + 14; dx < s.x + s.w - 8; dx += 46) {
      ctx.beginPath(); ctx.arc(dx, s.y + 17 + ((dx / 46) % 3) * 2, 2.2, 0, Math.PI * 2); ctx.fill();
    }
    // 底部被潮水浸湿的深色带（在可视范围内按水面高度裁切）
    if (s.y + s.h > L.waterY - 26) {
      ctx.save(); rr(s.x, s.y, s.w, s.h, 6); ctx.clip();
      ctx.fillStyle = "rgba(8,20,40,0.34)"; ctx.fillRect(s.x, Math.max(s.y + 9, L.waterY - 22), s.w, s.h);
      ctx.fillStyle = "rgba(255,255,255,0.16)"; ctx.fillRect(s.x, Math.max(s.y + 9, L.waterY - 22), s.w, 2);
      ctx.restore();
    }
  }

  function drawCrumble(c, theme, t) {
    if (c.state === "gone") {
      // 复原倒计时：在原来位置画虚线残影
      ctx.save(); ctx.globalAlpha = 0.28; ctx.strokeStyle = theme.accent; ctx.lineWidth = 2; ctx.setLineDash([5, 6]);
      rr(c.x, c.y, c.w, c.h, 4); ctx.stroke(); ctx.restore();
      return;
    }
    var ox = c.dx || 0;
    ctx.save(); ctx.translate(ox, 0);
    // 木板
    ctx.fillStyle = "#6b4a2f"; rr(c.x, c.y, c.w, c.h, 4); ctx.fill();
    ctx.fillStyle = "#b07a48"; ctx.fillRect(c.x + 2, c.y + 2, c.w - 4, c.h - 5);
    ctx.fillStyle = "#e2b174"; ctx.fillRect(c.x + 2, c.y + 2, c.w - 4, 3);
    ctx.strokeStyle = "rgba(30,18,10,0.55)"; ctx.lineWidth = 1.5;
    for (var x = c.x + 24; x < c.x + c.w - 6; x += 26) { ctx.beginPath(); ctx.moveTo(x, c.y + 3); ctx.lineTo(x, c.y + c.h - 3); ctx.stroke(); }
    // 裂纹：越接近塌落越明显
    if (c.state === "shaking") {
      ctx.strokeStyle = "rgba(20,10,6,0.8)"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(c.x + c.w * 0.3, c.y + 3); ctx.lineTo(c.x + c.w * 0.36, c.y + 8); ctx.lineTo(c.x + c.w * 0.3, c.y + 13); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(c.x + c.w * 0.7, c.y + 2); ctx.lineTo(c.x + c.w * 0.66, c.y + 9); ctx.lineTo(c.x + c.w * 0.72, c.y + 13); ctx.stroke();
    }
    ctx.restore();
  }

  function drawBuoy(b, theme, t) {
    var cx = b.x + b.w / 2, top = b.y;
    // 浮在水面的浮筒
    ctx.fillStyle = "rgba(8,16,30,0.35)"; rr(b.x + 2, top + 10, b.w - 4, 18, 8); ctx.fill();
    ctx.fillStyle = "#c94f3d"; rr(b.x, top, b.w, 12, 5); ctx.fill();
    ctx.fillStyle = "#f08a5d"; ctx.fillRect(b.x + 3, top + 2, b.w - 6, 3);
    ctx.fillStyle = "#ffe6a3";
    for (var sx = b.x + 10; sx < b.x + b.w - 6; sx += 22) ctx.fillRect(sx, top + 5, 8, 4);
    // 立杆与小灯
    ctx.fillStyle = "#3a2c2a"; ctx.fillRect(cx - 2, top - 26, 4, 27);
    glowCircle(cx, top - 30, 18, theme.accent, 0.5);
    ctx.fillStyle = theme.accent; ctx.beginPath(); ctx.arc(cx, top - 30, 5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#fff8dc"; ctx.beginPath(); ctx.arc(cx - 1.5, top - 31.5, 1.8, 0, Math.PI * 2); ctx.fill();
  }

  function drawWinds(theme, t) {
    for (var i = 0; i < L.winds.length; i++) {
      var w = L.winds[i], up = w.fy < 0 && Math.abs(w.fy) > Math.abs(w.fx);
      ctx.save();
      if (up) {
        var g = ctx.createLinearGradient(0, w.y + w.h, 0, w.y);
        g.addColorStop(0, "rgba(160,230,255,0.20)"); g.addColorStop(1, "rgba(160,230,255,0.03)");
        rr(w.x, w.y, w.w, w.h, 16); ctx.fillStyle = g; ctx.fill();
        ctx.strokeStyle = "rgba(190,240,255,0.42)"; ctx.lineWidth = 2.5; ctx.lineCap = "round";
        for (var k = 0; k < 7; k++) {
          var u = wrapMod(t * 1.15 + k / 7, 1);
          var yy = w.y + w.h - u * w.h, xx = w.x + w.w * (0.22 + 0.56 * ((k * 37) % 10) / 10);
          var a = Math.min(1, Math.sin(u * Math.PI) * 1.6);
          ctx.globalAlpha = a * 0.9;
          ctx.beginPath(); ctx.moveTo(xx - 9, yy + 7); ctx.lineTo(xx, yy); ctx.lineTo(xx + 9, yy + 7); ctx.stroke();
        }
      } else {
        rr(w.x, w.y, w.w, w.h, 14); ctx.fillStyle = "rgba(190,210,255,0.08)"; ctx.fill();
        ctx.strokeStyle = "rgba(210,225,255,0.34)"; ctx.lineWidth = 2; ctx.lineCap = "round";
        var dirx = w.fx >= 0 ? 1 : -1;
        for (var j = 0; j < 9; j++) {
          var uu = wrapMod(t * 0.9 + j / 9, 1);
          var x0 = w.x + (dirx > 0 ? uu : 1 - uu) * w.w, y0 = w.y + 14 + ((j * 53) % 100) / 100 * (w.h - 28);
          var len = 34 + (j % 3) * 12;
          ctx.globalAlpha = Math.min(1, Math.sin(uu * Math.PI) * 1.6) * 0.8;
          ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x0 + dirx * len, y0); ctx.lineTo(x0 + dirx * (len - 9), y0 - 6); ctx.moveTo(x0 + dirx * len, y0); ctx.lineTo(x0 + dirx * (len - 9), y0 + 6); ctx.stroke();
        }
      }
      ctx.restore();
    }
  }

  function drawShell(g, t, theme) {
    var bob = Math.sin(t * 2.6 + g.phase) * 3;
    var x = g.x, y = g.y + bob, r = 11;
    glowCircle(x, y, 26, theme.accent, 0.32);
    ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(t * 1.3 + g.phase) * 0.18);
    // 扇贝：扇形 + 放射肋
    ctx.fillStyle = "#ffe08a"; ctx.beginPath(); ctx.moveTo(0, r * 0.7);
    ctx.arc(0, r * 0.7, r * 1.45, Math.PI * 1.12, Math.PI * 1.88); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "rgba(150,90,30,0.55)"; ctx.lineWidth = 1.4;
    for (var k = -2; k <= 2; k++) { ctx.beginPath(); ctx.moveTo(0, r * 0.7); ctx.lineTo(k * 5.2, -r * 0.62); ctx.stroke(); }
    ctx.fillStyle = "#fff6d6"; ctx.beginPath(); ctx.arc(0, r * 0.62, 3.2, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  function drawJar(j, t, theme) {
    var bob = Math.sin(t * 2.2 + j.phase) * 2.5;
    var x = j.x, y = j.y + bob;
    glowCircle(x, y, 28, "#ffb703", 0.36);
    ctx.save(); ctx.translate(x, y);
    ctx.fillStyle = "#8a5a2b"; rr(-8, -12, 16, 22, 6); ctx.fill();
    ctx.fillStyle = "#ffcf5c"; rr(-6, -9, 12, 16, 4); ctx.fill();
    ctx.fillStyle = "#fff3c4"; ctx.fillRect(-4, -7, 3, 9);
    ctx.fillStyle = "#6b4520"; ctx.fillRect(-5, -15, 10, 4);
    ctx.fillStyle = "#c98a3a"; ctx.fillRect(-3, -18, 6, 3);
    ctx.restore();
  }

  function drawCheckpoint(cp, theme, t) {
    var x = cp.x, yb = cp.yFeet;
    ctx.fillStyle = "rgba(8,12,26,0.35)"; ctx.beginPath(); ctx.ellipse(x, yb, 20, 5, 0, 0, Math.PI * 2); ctx.fill();
    // 石碑
    ctx.fillStyle = cp.active ? "#7f93a8" : "#55647a"; rr(x - 12, yb - 40, 24, 40, 6); ctx.fill();
    ctx.fillStyle = cp.active ? "#b9d3e6" : "#7b8ca3"; rr(x - 9, yb - 37, 18, 12, 4); ctx.fill();
    // 碑文刻痕
    ctx.strokeStyle = "rgba(10,16,30,0.55)"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x - 5, yb - 18); ctx.lineTo(x + 5, yb - 18); ctx.moveTo(x - 3, yb - 11); ctx.lineTo(x + 4, yb - 11); ctx.stroke();
    // 碑顶提灯
    var lit = cp.active;
    if (lit) glowCircle(x, yb - 50, 30 + Math.sin(t * 4) * 4, theme.accent, 0.55);
    ctx.fillStyle = "#3a2c2a"; ctx.fillRect(x - 2, yb - 46, 4, 8);
    ctx.fillStyle = lit ? theme.accent : "#5c6b80"; rr(x - 7, yb - 60, 14, 15, 4); ctx.fill();
    if (lit) { ctx.fillStyle = "#fff8dc"; ctx.beginPath(); ctx.arc(x, yb - 52, 3.6, 0, Math.PI * 2); ctx.fill(); }
  }
  function drawEnemy(e, theme, t) {
    if (!e.alive && e.deadT <= 0) return;
    var cx = e.x + e.w / 2, base = e.feetY, dir = e.dir, a = e.anim;
    ctx.save();
    if (!e.alive) { ctx.globalAlpha = Math.max(0, e.deadT / 0.35); ctx.translate(cx, base); ctx.scale(1.15, 0.35); ctx.translate(-cx, -base); }
    // 影子
    ctx.fillStyle = "rgba(6,10,22,0.35)"; ctx.beginPath(); ctx.ellipse(cx, base, 15, 4, 0, 0, Math.PI * 2); ctx.fill();
    // 蟹腿
    ctx.strokeStyle = "#8a3b2e"; ctx.lineWidth = 2.6; ctx.lineCap = "round";
    for (var k = -1; k <= 1; k++) {
      var leg = Math.sin(a * 9 + k * 1.4) * 3;
      ctx.beginPath(); ctx.moveTo(cx + k * 7, base - 6); ctx.lineTo(cx + k * 10 + leg, base); ctx.stroke();
    }
    // 蟹壳（灯笼）
    ctx.fillStyle = "#c94f3d"; rr(cx - 13, base - 19, 26, 15, 7); ctx.fill();
    ctx.fillStyle = "#f08a5d"; rr(cx - 10, base - 17, 20, 4, 2); ctx.fill();
    ctx.strokeStyle = "rgba(90,25,20,0.6)"; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(cx - 5, base - 19); ctx.lineTo(cx - 5, base - 5); ctx.moveTo(cx + 5, base - 19); ctx.lineTo(cx + 5, base - 5); ctx.stroke();
    // 灯笼眼（朝向）
    var ex = cx + dir * 4;
    glowCircle(ex, base - 12, 16, theme.accent, 0.55);
    ctx.fillStyle = "#fff3c4"; ctx.beginPath(); ctx.arc(ex - 3, base - 12, 2.4, 0, Math.PI * 2); ctx.arc(ex + 4, base - 12, 2.4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#3a1410"; ctx.beginPath(); ctx.arc(ex - 3 + dir * 0.8, base - 12, 1.1, 0, Math.PI * 2); ctx.arc(ex + 4 + dir * 0.8, base - 12, 1.1, 0, Math.PI * 2); ctx.fill();
    // 两只钳子
    ctx.strokeStyle = "#a8432f"; ctx.lineWidth = 3;
    var cl = Math.sin(a * 6) * 2;
    ctx.beginPath(); ctx.moveTo(cx + dir * 11, base - 13); ctx.lineTo(cx + dir * 18, base - 20 - cl); ctx.stroke();
    ctx.fillStyle = "#e0674a"; ctx.beginPath(); ctx.arc(cx + dir * 19, base - 22 - cl, 4, 0, Math.PI * 2); ctx.fill();
    // 头顶小提灯须
    ctx.strokeStyle = "#3a2c2a"; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(cx, base - 19); ctx.lineTo(cx + Math.sin(a * 3) * 2, base - 27); ctx.stroke();
    ctx.fillStyle = theme.accent; ctx.beginPath(); ctx.arc(cx + Math.sin(a * 3) * 2, base - 29, 2.8, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  // 灯塔之门：三格高的灯塔，塔顶光束缓慢旋转
  function drawGoal(g, theme, t, open) {
    var cx = g.x + g.w / 2, base = g.y + g.h, top = g.y;
    glowCircle(cx, top + 16, 120, theme.accent, 0.28);
    // 光束
    var ba = Math.sin(t * 0.9) * 0.9 + (open ? 0 : 0);
    ctx.save(); ctx.globalAlpha = 0.2; ctx.fillStyle = theme.accent;
    ctx.beginPath(); ctx.moveTo(cx, top + 14); ctx.lineTo(cx + Math.cos(ba) * 260, top + 14 - 46); ctx.lineTo(cx + Math.cos(ba) * 260, top + 14 + 46); ctx.closePath(); ctx.fill();
    ctx.restore();
    // 塔身
    ctx.fillStyle = "#e9e2d0"; ctx.beginPath(); ctx.moveTo(cx - 18, base); ctx.lineTo(cx - 11, top + 30); ctx.lineTo(cx + 11, top + 30); ctx.lineTo(cx + 18, base); ctx.closePath(); ctx.fill();
    ctx.fillStyle = theme.solid; ctx.beginPath(); ctx.moveTo(cx - 14.5, base - 22); ctx.lineTo(cx - 13.2, top + 48); ctx.lineTo(cx + 13.2, top + 48); ctx.lineTo(cx + 14.5, base - 22); ctx.closePath(); ctx.fill();
    // 门洞
    ctx.fillStyle = "#2a2135"; rr(cx - 8, base - 30, 16, 30, 8); ctx.fill();
    ctx.fillStyle = open ? "#ffe6a3" : "#6b5a7a"; rr(cx - 5, base - 26, 10, 26, 5); ctx.fill();
    // 灯室
    ctx.fillStyle = "#3a2c2a"; ctx.fillRect(cx - 13, top + 26, 26, 5);
    ctx.fillStyle = open ? theme.accent : "#8a8fa8"; rr(cx - 9, top + 10, 18, 17, 4); ctx.fill();
    ctx.fillStyle = open ? "#fff8dc" : "#c4c9dd"; ctx.beginPath(); ctx.arc(cx, top + 18, 5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#3a2c2a"; ctx.beginPath(); ctx.moveTo(cx - 12, top + 10); ctx.lineTo(cx, top); ctx.lineTo(cx + 12, top + 10); ctx.closePath(); ctx.fill();
    // 门口光晕
    glowCircle(cx, base - 14, 34, theme.accent, open ? 0.4 : 0.15);
  }

  // 潮水：从 waterY 向下铺满，带波纹亮线与浪花
  function drawWater(theme, t, camX) {
    var wy = L.waterY;
    var g = ctx.createLinearGradient(0, wy - 6, 0, VH);
    g.addColorStop(0, theme.waterGlow); g.addColorStop(0.12, theme.water); g.addColorStop(1, "rgba(6,14,34,0.98)");
    ctx.save(); ctx.beginPath(); ctx.moveTo(-10, VH + 10); ctx.lineTo(-10, wy);
    for (var x = -10; x <= VW + 20; x += 16) {
      var y = wy + Math.sin((x + camX) * 0.022 + t * 2.2) * 3.2 + Math.sin((x + camX) * 0.05 - t * 1.4) * 1.6;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(VW + 20, VH + 10); ctx.closePath(); ctx.fill();
    // 水面泡沫亮线
    ctx.strokeStyle = "rgba(255,255,255,0.55)"; ctx.lineWidth = 2.2; ctx.beginPath();
    for (var x2 = -10; x2 <= VW + 20; x2 += 16) {
      var y2 = wy + Math.sin((x2 + camX) * 0.022 + t * 2.2) * 3.2 + Math.sin((x2 + camX) * 0.05 - t * 1.4) * 1.6;
      if (x2 === -10) ctx.moveTo(x2, y2); else ctx.lineTo(x2, y2);
    }
    ctx.stroke();
    // 浪花短线
    ctx.strokeStyle = "rgba(255,255,255,0.26)"; ctx.lineWidth = 1.6;
    for (var k = 0; k < 14; k++) {
      var fx = wrapMod(k * 173.7 + t * 26 - camX * 0.4, VW + 80) - 40;
      var fy = wy + 16 + ((k * 47) % 90);
      var fl = 10 + Math.sin(t * 3 + k) * 4;
      ctx.beginPath(); ctx.moveTo(fx, fy); ctx.lineTo(fx + fl, fy); ctx.stroke();
    }
    ctx.restore();
  }

  function drawParticles() {
    for (var i = 0; i < L.particles.length; i++) {
      var q = L.particles[i];
      ctx.save(); ctx.globalAlpha = clamp(q.life / q.maxLife, 0, 1);
      ctx.fillStyle = q.color; ctx.fillRect(q.x - q.size / 2, q.y - q.size / 2, q.size, q.size);
      ctx.restore();
    }
    for (var b = 0; b < L.bubbles.length; b++) {
      var bb = L.bubbles[b];
      ctx.save(); ctx.globalAlpha = clamp(bb.life, 0, 1) * 0.6; ctx.strokeStyle = "#dff4ff"; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.arc(bb.x, bb.y, bb.r, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
    }
  }

  // 提灯人：20×28，深蓝斗篷 + 兜帽，身前挑着一盏提灯；滑翔时提灯展开成一顶小灯伞
  function drawPlayer(p, t, theme) {
    if (p.respawnT > 0) return;
    var cx = p.x + p.w / 2, feet = p.y + p.h, face = p.facing;
    if (p.invincible > 0 && Math.floor(t * 18) % 2 === 0) return;
    ctx.save();
    if (p.hurtFlash > 0) ctx.globalAlpha = 0.6;
    // 影子
    if (p.onGround) { ctx.fillStyle = "rgba(6,10,22,0.35)"; ctx.beginPath(); ctx.ellipse(cx, feet, 11, 3.2, 0, 0, Math.PI * 2); ctx.fill(); }
    // 滑翔灯伞（在头顶展开）
    if (p.gliding) {
      var wsp = Math.sin(t * 22) * 1.4;
      glowCircle(cx, p.y - 12, 54, "#ffd166", 0.34);
      ctx.fillStyle = "#ffcf5c"; ctx.beginPath(); ctx.moveTo(cx - 28, p.y - 10 + wsp);
      ctx.quadraticCurveTo(cx, p.y - 30, cx + 28, p.y - 10 + wsp); ctx.quadraticCurveTo(cx, p.y - 2 + wsp, cx - 28, p.y - 10 + wsp); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = "rgba(150,90,20,0.6)"; ctx.lineWidth = 1.5;
      for (var k = -2; k <= 2; k++) { ctx.beginPath(); ctx.moveTo(cx, p.y - 21); ctx.lineTo(cx + k * 11, p.y - 8 + wsp); ctx.stroke(); }
      ctx.fillStyle = "#8a5a2b"; ctx.fillRect(cx - 1.5, p.y - 22, 3, 10);
    }
    // 斗篷
    var bob = p.onGround && Math.abs(p.vx) > 30 ? Math.sin(p.anim * 15) * 1.2 : 0;
    ctx.fillStyle = "#26456b"; rr(cx - 9, p.y + 8 + bob, 18, 20, 7); ctx.fill();
    ctx.fillStyle = "#3f6ea3"; rr(cx - 9 + (face > 0 ? 2 : 4), p.y + 8 + bob, 13, 9, 5); ctx.fill();
    // 斗篷下摆
    ctx.fillStyle = "#1b3352"; ctx.fillRect(cx - 9, feet - 4, 18, 4);
    // 头与兜帽
    ctx.fillStyle = "#f2c9a0"; ctx.beginPath(); ctx.arc(cx + face * 1.5, p.y + 7 + bob, 6.2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#1b3352"; ctx.beginPath(); ctx.arc(cx + face * 1.5, p.y + 6 + bob, 6.8, Math.PI * 0.95, Math.PI * 2.05); ctx.fill();
    ctx.fillStyle = "#26456b"; ctx.beginPath(); ctx.ellipse(cx - face * 3, p.y + 4 + bob, 8, 4, 0, 0, Math.PI * 2); ctx.fill();
    // 眼睛
    ctx.fillStyle = "#1a2233"; ctx.beginPath(); ctx.arc(cx + face * 3.6, p.y + 8 + bob, 1.3, 0, Math.PI * 2); ctx.fill();
    // 手中的提灯（在面向的一侧）
    var lx = cx + face * 12, ly = p.y + 17 + bob - (p.gliding ? 9 : 0);
    ctx.strokeStyle = "#3a2c2a"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(cx + face * 7, p.y + 15 + bob); ctx.lineTo(lx, ly - 6); ctx.stroke();
    glowCircle(lx, ly, p.gliding ? 26 : 18, theme.accent, p.gliding ? 0.75 : 0.55);
    ctx.fillStyle = "#3a2c2a"; ctx.fillRect(lx - 4, ly - 7, 8, 3);
    ctx.fillStyle = theme.accent; rr(lx - 3.5, ly - 4, 7, 9, 2.5); ctx.fill();
    ctx.fillStyle = "#fff8dc"; ctx.beginPath(); ctx.arc(lx, ly + 0.5, 1.9, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  // 镜头世界层总装
  function drawWorld() {
    var theme = L.def.theme, t = L.time, p = L.player;
    ctx.save();
    var shx = 0, shy = 0;
    if (L.shake > 0) { shx = Math.sin(clock * 90) * L.shake * 9; shy = Math.cos(clock * 77) * L.shake * 6; }
    ctx.translate(-Math.round(L.camX) + shx, shy);
    var left = L.camX - 60, right = L.camX + VW + 60;
    // 风带
    ctx.save(); ctx.translate(Math.round(L.camX), 0); drawWinds(theme, t); ctx.restore();
    // 灯塔之门（在实心块之前画塔身，让它像立在平台顶上）
    if (L.goal.x > left - 200 && L.goal.x < right + 100) drawGoal(L.goal, theme, t, true);
    // 实心块 / 单向平台
    for (var i = 0; i < L.solids.length; i++) {
      var s = L.solids[i];
      if (s.x + s.w < left || s.x > right) continue;
      drawSolid(s, theme, t);
    }
    // 碎木台
    for (var c = 0; c < L.crumbles.length; c++) {
      var cr = L.crumbles[c];
      if (cr.x + cr.w < left || cr.x > right) continue;
      drawCrumble(cr, theme, t);
    }
    // 浮标（在潮水前画浮筒，再画水面盖住水下部分）
    for (var b = 0; b < L.buoys.length; b++) {
      var by = L.buoys[b];
      if (by.x + by.w < left || by.x > right) continue;
      drawBuoy(by, theme, t);
    }
    // 潮水
    ctx.save(); ctx.translate(Math.round(L.camX), 0); drawWater(theme, t, L.camX); ctx.restore();
    // 存档石碑、油壶、萤贝、敌人、玩家
    for (var k = 0; k < L.checkpoints.length; k++) { var cp = L.checkpoints[k]; if (cp.x > left && cp.x < right) drawCheckpoint(cp, theme, t); }
    for (var j = 0; j < L.jars.length; j++) { var jr = L.jars[j]; if (!jr.taken && jr.x > left && jr.x < right) drawJar(jr, t, theme); }
    for (var g = 0; g < L.shells.length; g++) { var sh = L.shells[g]; if (!sh.taken && sh.x > left && sh.x < right) drawShell(sh, t, theme); }
    for (var e = 0; e < L.enemies.length; e++) { var en = L.enemies[e]; if (en.x + en.w > left && en.x < right) drawEnemy(en, theme, t); }
    drawPlayer(p, t, theme);
    drawParticles();
    ctx.restore();
  }

  // ============================================================================
  //  界面层：HUD、标题、选关、暂停、结算
  // ============================================================================
  function drawShellIcon(x, y, s, color) {
    ctx.save(); ctx.translate(x, y); ctx.fillStyle = color || "#ffe08a";
    ctx.beginPath(); ctx.moveTo(0, s * 0.7); ctx.arc(0, s * 0.7, s * 1.35, Math.PI * 1.12, Math.PI * 1.88); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "rgba(150,90,30,0.55)"; ctx.lineWidth = 1.2;
    for (var k = -1; k <= 1; k++) { ctx.beginPath(); ctx.moveTo(0, s * 0.65); ctx.lineTo(k * s * 0.5, -s * 0.5); ctx.stroke(); }
    ctx.restore();
  }

  function drawHUD(theme) {
    var p = L.player, def = L.def, total = L.shells.length;
    // 左上：关卡名 / 副标题 / 萤贝 / 用时 / 阵亡
    panel(16, 14, 372, 62, 14, "rgba(8,14,30,0.64)", "rgba(255,230,163,0.28)");
    label(def.name, 32, 34, 18, "#ffe6a3", "left", 800);
    drawShellIcon(40, 57, 7.5, "#ffe08a");
    label(L.shellCount + " / " + total, 52, 58, 15, "#fff6d6", "left", 700);
    label("用时", 118, 58, 12, "rgba(214,230,246,0.7)", "left", 500);
    label(fmtTime(L.time), 146, 58, 15, "#fff6d6", "left", 700);
    label("达标 " + fmtTime(def.parTime), 242, 58, 12, "rgba(214,230,246,0.7)", "left", 500);
    label("阵亡 " + L.deaths, 330, 58, 13, L.deaths > 0 ? "#ff9d8a" : "rgba(214,230,246,0.8)", "left", 600);

    // 右上：灯油条 + 滑翔指示 + 暂停按钮
    var bx = VW - 250, by = 14;
    panel(bx, by, 186, 62, 14, "rgba(8,14,30,0.64)", "rgba(255,230,163,0.28)");
    label("灯油", bx + 14, by + 20, 13, "rgba(255,230,163,0.9)", "left", 700);
    var oilRatio = clamp(p.oil / CFG.OIL_MAX, 0, 1);
    var low = p.oil < CFG.OIL_MIN;
    label(Math.round(p.oil) + "%", bx + 172, by + 20, 14, low ? "#ff8a7a" : "#fff6d6", "right", 700);
    rr(bx + 14, by + 31, 158, 11, 5.5); ctx.fillStyle = "rgba(6,10,22,0.75)"; ctx.fill();
    if (oilRatio > 0.01) {
      rr(bx + 15.5, by + 32.5, Math.max(3, 155 * oilRatio), 8, 4);
      ctx.fillStyle = low && Math.floor(clock * 8) % 2 === 0 ? "#ff7a66" : "#ffc857"; ctx.fill();
    }
    // 油量下限刻度（OIL_MIN）
    ctx.fillStyle = "rgba(255,255,255,0.5)"; ctx.fillRect(bx + 14 + 158 * (CFG.OIL_MIN / CFG.OIL_MAX) - 1, by + 29, 2, 15);
    var glideTxt = p.gliding ? "提灯滑翔中…" : (p.oil >= CFG.OIL_MIN ? "空中按住跳跃 = 滑翔" : "灯油不足，落地回油");
    label(glideTxt, bx + 14, by + 52, 11.5, p.gliding ? "#ffe08a" : "rgba(214,230,246,0.66)", "left", 600);

    // 暂停按钮
    var pb = { x: VW - 50, y: 14, w: 36, h: 36 };
    var hovP = inRect(mouse.x, mouse.y, pb.x, pb.y, pb.w, pb.h);
    uiButtons.push({ id: "pause", x: pb.x, y: pb.y, w: pb.w, h: pb.h });
    rr(pb.x, pb.y, pb.w, pb.h, 10); ctx.fillStyle = hovP ? "rgba(255,230,163,0.34)" : "rgba(8,14,30,0.64)"; ctx.fill();
    ctx.strokeStyle = "rgba(255,230,163,0.4)"; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.fillStyle = "#ffe6a3"; ctx.fillRect(pb.x + 12, pb.y + 10, 4, 16); ctx.fillRect(pb.x + 20, pb.y + 10, 4, 16);

    // 开局关卡横幅
    if (L.introT > 0) {
      var a = clamp(L.introT / 0.5, 0, 1) * clamp((2.4 - L.introT) / 0.35, 0, 1);
      ctx.save(); ctx.globalAlpha = a;
      panel(VW / 2 - 280, 118, 560, 150, 18, "rgba(8,14,30,0.76)", "rgba(255,230,163,0.4)");
      label(def.name, VW / 2, 154, 30, "#ffe6a3", "center", 900);
      var inLines = wrapLabel(def.subtitle, VW / 2, 192, 480, 13.5, "rgba(230,240,250,0.88)", 20, 500, "center");
      var metaY = 192 + inLines * 20 + 4;
      label("达标 " + fmtTime(def.parTime) + "　｜　萤贝 " + total + " 枚　｜　油壶 " + L.jars.length + " 个", VW / 2, metaY, 12.5, "rgba(200,220,245,0.78)", "center", 500);
      ctx.restore();
    }

    // 存档点 / 大潮 横幅
    if (L.banner) {
      var ba = clamp(L.banner.t / 0.4, 0, 1);
      ctx.save(); ctx.globalAlpha = ba;
      panel(VW / 2 - 230, 100, 460, 62, 14, "rgba(8,14,30,0.8)", "rgba(159,231,255,0.5)");
      label(L.banner.text, VW / 2, 122, 21, "#9fe7ff", "center", 800);
      label(L.banner.sub, VW / 2, 146, 12.5, "rgba(230,240,250,0.85)", "center", 500);
      ctx.restore();
    }

    // 受伤红边
    if (p.hurtFlash > 0) {
      var ha = clamp(p.hurtFlash / 0.3, 0, 1) * 0.5;
      var rg = ctx.createRadialGradient(VW / 2, VH / 2, VH * 0.32, VW / 2, VH / 2, VH * 0.78);
      rg.addColorStop(0, "rgba(255,60,40,0)"); rg.addColorStop(1, "rgba(255,60,40," + ha.toFixed(2) + ")");
      ctx.fillStyle = rg; ctx.fillRect(0, 0, VW, VH);
    }
    // 阵亡重生黑幕
    if (p.respawnT > 0) {
      var ra = clamp(p.respawnT / CFG.HURT_FREEZE, 0, 1);
      ctx.fillStyle = "rgba(4,8,18," + (0.5 * ra).toFixed(2) + ")"; ctx.fillRect(0, 0, VW, VH);
      label("…… 潮声退去，重新出发 ……", VW / 2, VH / 2, 18, "rgba(230,240,250," + (0.9 * ra).toFixed(2) + ")", "center", 600);
    }
    // 关卡内短提示（油壶 +45 / 受伤原因）
    if (flashText) {
      var fa = clamp(flashText.t / 0.35, 0, 1);
      ctx.save(); ctx.globalAlpha = fa;
      ctx.font = fontOf(15, 700);
      var tw = ctx.measureText(flashText.text).width + 36;
      panel(VW / 2 - tw / 2, VH - 96, tw, 34, 17, "rgba(8,14,30,0.78)", "rgba(255,230,163,0.35)");
      label(flashText.text, VW / 2, VH - 79, 15, "#ffe6a3", "center", 700);
      ctx.restore();
    }
  }

  function drawToast() {
    if (!toast) return;
    var a = clamp(toast.t / 0.3, 0, 1);
    ctx.save(); ctx.globalAlpha = a;
    ctx.font = fontOf(15, 700);
    var tw = ctx.measureText(toast.text).width + 40;
    panel(VW / 2 - tw / 2, 86, tw, 34, 17, "rgba(8,14,30,0.86)", "rgba(255,230,163,0.4)");
    label(toast.text, VW / 2, 103, 15, "#fff6d6", "center", 700);
    ctx.restore();
  }
  // ---- 通用按钮与标题页 ----------------------------------------------------------
  function inRect(px, py, x, y, w, h) { return px >= x && px <= x + w && py >= y && py <= y + h; }
  function shortName(def) { var s = def.name || ""; var k = s.indexOf("·"); return k >= 0 ? s.slice(k + 1).trim() : s; }

  function button(id, x, y, w, h, text, primary, keyHint) {
    uiButtons.push({ id: id, x: x, y: y, w: w, h: h });
    var hov = inRect(mouse.x, mouse.y, x, y, w, h);
    var lift = hov ? -2 : 0;
    ctx.save();
    // 底部投影
    rr(x, y + 4, w, h, h / 2 > 16 ? 16 : h / 2); ctx.fillStyle = "rgba(4,8,18,0.55)"; ctx.fill();
    rr(x, y + lift, w, h, h / 2 > 16 ? 16 : h / 2);
    if (primary) {
      var g = ctx.createLinearGradient(0, y + lift, 0, y + lift + h);
      g.addColorStop(0, hov ? "#fff0c2" : "#ffe08a"); g.addColorStop(1, hov ? "#ffd166" : "#f0b74a");
      ctx.fillStyle = g; ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,0.55)"; ctx.lineWidth = 1.5; ctx.stroke();
    } else {
      ctx.fillStyle = hov ? "rgba(255,230,163,0.24)" : "rgba(10,18,38,0.72)"; ctx.fill();
      ctx.strokeStyle = hov ? "rgba(255,230,163,0.85)" : "rgba(255,230,163,0.38)"; ctx.lineWidth = 1.8; ctx.stroke();
    }
    ctx.restore();
    label(text, x + w / 2 - (keyHint ? 22 : 0), y + lift + h / 2 + 1, h >= 48 ? 19 : 15.5, primary ? "#1c2233" : "#ffe6a3", "center", 800);
    if (keyHint) {
      // 右侧键帽
      ctx.font = fontOf(11.5, 700);
      var kw = ctx.measureText(keyHint).width + 14;
      rr(x + w - kw - 14, y + lift + h / 2 - 11, kw, 22, 7);
      ctx.fillStyle = primary ? "rgba(28,34,51,0.16)" : "rgba(255,230,163,0.16)"; ctx.fill();
      label(keyHint, x + w - kw / 2 - 14, y + lift + h / 2 + 1, 11.5, primary ? "#1c2233" : "#ffe6a3", "center", 700);
    }
  }

  function wrapLabel(text, x, y, maxW, size, color, lineH, weight, align) {
    ctx.font = fontOf(size, weight || 600);
    ctx.textAlign = align || "left"; ctx.textBaseline = "middle"; ctx.fillStyle = color || "#f4f1e8";
    var line = "", cy = y, lines = 0;
    for (var i = 0; i < text.length; i++) {
      var ch = text[i];
      if (ch === "\n" || ctx.measureText(line + ch).width > maxW) { ctx.fillText(line, x, cy); cy += lineH; lines++; line = ch === "\n" ? "" : ch; }
      else line += ch;
    }
    if (line) { ctx.fillText(line, x, cy); lines++; }
    return lines;
  }

  // 标题页吉祥物：站在灯浮标上的提灯人
  function drawTitleMascot(cx, topY, t) {
    var bob = Math.sin(t * 1.8) * 2;
    var feet = topY + bob;
    // 灯浮标
    ctx.fillStyle = "rgba(4,10,24,0.45)"; ctx.beginPath(); ctx.ellipse(cx, topY + 86, 88, 9, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#c94f3d"; rr(cx - 62, topY + 18, 124, 26, 12); ctx.fill();
    ctx.fillStyle = "#f08a5d"; ctx.fillRect(cx - 54, topY + 23, 108, 6);
    ctx.fillStyle = "#ffe6a3"; for (var sx = cx - 44; sx < cx + 44; sx += 30) ctx.fillRect(sx, topY + 33, 12, 6);
    ctx.fillStyle = "#2f2530"; ctx.fillRect(cx - 4, topY - 8, 8, 28);
    // 提灯人的影子
    ctx.fillStyle = "rgba(6,10,22,0.35)"; ctx.beginPath(); ctx.ellipse(cx, feet, 22, 5, 0, 0, Math.PI * 2); ctx.fill();
    // 斗篷
    ctx.fillStyle = "#26456b"; ctx.beginPath(); ctx.moveTo(cx - 22, feet); ctx.lineTo(cx - 16, feet - 44); ctx.quadraticCurveTo(cx, feet - 56, cx + 16, feet - 44); ctx.lineTo(cx + 22, feet); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#3f6ea3"; ctx.beginPath(); ctx.moveTo(cx - 2, feet - 46); ctx.lineTo(cx + 15, feet - 44); ctx.lineTo(cx + 19, feet - 22); ctx.lineTo(cx + 2, feet - 26); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#1b3352"; ctx.fillRect(cx - 22, feet - 5, 44, 5);
    // 兜帽与脸
    ctx.fillStyle = "#f2c9a0"; ctx.beginPath(); ctx.arc(cx + 3, feet - 52, 12, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#1b3352"; ctx.beginPath(); ctx.arc(cx + 1, feet - 54, 14, Math.PI * 0.9, Math.PI * 2.1); ctx.fill();
    ctx.fillStyle = "#26456b"; ctx.beginPath(); ctx.ellipse(cx - 8, feet - 58, 15, 8, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#1a2233"; ctx.beginPath(); ctx.arc(cx + 8, feet - 52, 2.4, 0, Math.PI * 2); ctx.fill();
    // 提灯手臂与灯
    var swing = Math.sin(t * 1.8) * 3;
    ctx.strokeStyle = "#26456b"; ctx.lineWidth = 8; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(cx + 14, feet - 36); ctx.lineTo(cx + 38, feet - 44 + swing); ctx.stroke();
    var lx = cx + 42, ly = feet - 34 + swing;
    glowCircle(lx, ly, 58, "#ffd166", 0.55);
    ctx.strokeStyle = "#3a2c2a"; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(cx + 38, feet - 44 + swing); ctx.lineTo(lx, ly - 14); ctx.stroke();
    ctx.fillStyle = "#3a2c2a"; rr(lx - 10, ly - 15, 20, 5, 2); ctx.fill(); rr(lx - 9, ly + 8, 18, 4, 2); ctx.fill();
    ctx.fillStyle = "#ffcf5c"; rr(lx - 8, ly - 10, 16, 19, 6); ctx.fill();
    ctx.fillStyle = "#fff8dc"; ctx.beginPath(); ctx.arc(lx, ly, 4.5, 0, Math.PI * 2); ctx.fill();
  }

  function drawTitle() {
    var theme = WORLDS[0].theme, t = clock;
    var g = ctx.createLinearGradient(0, 0, 0, VH);
    g.addColorStop(0, "#060b1e"); g.addColorStop(0.55, theme.skyBottom); g.addColorStop(1, "#0a1838");
    ctx.fillStyle = g; ctx.fillRect(0, 0, VW, VH);
    for (var i = 0; i < 70; i++) {
      var sx = (i * 149.7 + 31) % VW, sy = ((i * 61.3 + 17) % 330) + 8;
      var tw = 0.22 + 0.34 * Math.abs(Math.sin(t * (0.5 + (i % 5) * 0.22) + i));
      ctx.fillStyle = "rgba(255,246,224," + tw.toFixed(2) + ")";
      ctx.fillRect(sx, sy, i % 6 === 0 ? 2.4 : 1.4, i % 6 === 0 ? 2.4 : 1.4);
    }
    glowCircle(790, 120, 190, "#ffd166", 0.22);
    ctx.fillStyle = "rgba(255,244,220,0.94)"; ctx.beginPath(); ctx.arc(790, 120, 52, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "rgba(230,214,180,0.6)"; ctx.beginPath(); ctx.arc(772, 106, 10, 0, Math.PI * 2); ctx.arc(806, 132, 7, 0, Math.PI * 2); ctx.arc(796, 96, 4, 0, Math.PI * 2); ctx.fill();
    // 远海
    ctx.fillStyle = "rgba(18,44,86,0.9)";
    ctx.beginPath(); ctx.moveTo(0, 452);
    for (var x = 0; x <= VW; x += 24) ctx.lineTo(x, 446 + Math.sin(x * 0.02 + t * 1.4) * 6);
    ctx.lineTo(VW, VH); ctx.lineTo(0, VH); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "rgba(180,230,255,0.4)"; ctx.lineWidth = 2; ctx.beginPath();
    for (var x2 = 0; x2 <= VW; x2 += 24) { var yy = 446 + Math.sin(x2 * 0.02 + t * 1.4) * 6; if (x2 === 0) ctx.moveTo(x2, yy); else ctx.lineTo(x2, yy); }
    ctx.stroke();
    // 标题
    ctx.save();
    var tg = ctx.createLinearGradient(0, 96, 0, 176);
    tg.addColorStop(0, "#fff6d6"); tg.addColorStop(1, "#ffc857");
    ctx.font = fontOf(84, 900); ctx.textAlign = "left"; ctx.textBaseline = "middle";
    ctx.lineJoin = "round"; ctx.lineWidth = 14; ctx.strokeStyle = "rgba(6,10,22,0.92)";
    ctx.strokeText("潮汐提灯人", 76, 140);
    ctx.fillStyle = tg; ctx.fillText("潮汐提灯人", 76, 140);
    ctx.restore();
    label("T I D E   L A M P L I G H T E R", 82, 210, 21, "#9fd8ff", "left", 800);
    label("提着灯，跨过潮汐——在被海水追上之前，把灯塔点亮。", 82, 248, 15.5, "rgba(226,238,250,0.88)", "left", 500);

    // 菜单
    var items = [
      { id: "start", text: "开始巡灯", key: "Enter" },
      { id: "select", text: "选择关卡", key: "S" },
      { id: "mute", text: "音效：" + (isMuted() ? "关" : "开"), key: "M" }
    ];
    for (var k = 0; k < items.length; k++) {
      var sel = menuIndex === k, it = items[k];
      var y = 304 + k * 66;
      if (sel) { ctx.save(); ctx.globalAlpha = 0.35 + 0.2 * Math.sin(t * 5); rr(70, y - 5, 334, 62, 31); ctx.fillStyle = "rgba(255,209,102,0.35)"; ctx.fill(); ctx.restore(); }
      button(it.id, 78, y, 318, 52, it.text, k === 0, it.key);
    }
    // 吉祥物
    drawTitleMascot(742, 392, t);
    label("WASD / 方向键移动 · 空格 跳跃 · 空中按住 滑翔 · Esc 暂停", VW / 2, VH - 22, 13, "rgba(200,218,238,0.72)", "center", 500);
    label("↑ ↓ 选择 · Enter 确认 · 1 / 2 / 3 直达关卡", VW / 2, VH - 44, 12.5, "rgba(200,218,238,0.55)", "center", 500);
  }
  // ---- 选关页 --------------------------------------------------------------------
  function drawSelect() {
    var t = clock;
    var g = ctx.createLinearGradient(0, 0, 0, VH);
    g.addColorStop(0, "#060b1e"); g.addColorStop(0.6, "#102148"); g.addColorStop(1, "#0a1632");
    ctx.fillStyle = g; ctx.fillRect(0, 0, VW, VH);
    for (var i = 0; i < 50; i++) {
      var sx = (i * 197.3 + 13) % VW, sy = ((i * 71.9 + 9) % 300) + 6;
      ctx.fillStyle = "rgba(255,246,224," + (0.16 + 0.26 * Math.abs(Math.sin(t * (0.6 + (i % 4) * 0.2) + i))).toFixed(2) + ")";
      ctx.fillRect(sx, sy, 1.8, 1.8);
    }
    ctx.fillStyle = "rgba(14,36,74,0.85)"; ctx.fillRect(0, 492, VW, VH - 492);
    ctx.strokeStyle = "rgba(160,220,255,0.28)"; ctx.lineWidth = 2; ctx.beginPath();
    for (var x = 0; x <= VW; x += 20) { var yy = 492 + Math.sin(x * 0.03 + t * 1.6) * 4; if (x === 0) ctx.moveTo(x, yy); else ctx.lineTo(x, yy); }
    ctx.stroke();

    label("选择关卡", 48, 46, 34, "#ffe6a3", "left", 900);
    label("三处潮汐险地 · 每关独立记录最佳用时、萤贝与评价", 50, 82, 13.5, "rgba(214,230,246,0.75)", "left", 500);
    button("back", VW - 158, 34, 110, 40, "返回", false, "Esc");

    for (var n = 0; n < WORLDS.length; n++) {
      var def = WORLDS[n], th = def.theme, prev = bests[def.id];
      var cw = 272, ch = 344, gap = 24, x0 = 48 + n * (cw + gap), y0 = 112;
      var sel = menuIndex === n;
      var hov = inRect(mouse.x, mouse.y, x0, y0, cw, ch);
      var oy = sel ? -6 : 0;
      uiButtons.push({ id: "level-" + n, x: x0, y: y0 + oy, w: cw, h: ch });
      rr(x0, y0 + 6, cw, ch, 20); ctx.fillStyle = "rgba(4,8,18,0.55)"; ctx.fill();
      rr(x0, y0 + oy, cw, ch, 20); ctx.fillStyle = "rgba(12,22,46,0.94)"; ctx.fill();
      ctx.strokeStyle = sel ? "#ffd166" : (hov ? "rgba(255,230,163,0.7)" : "rgba(160,190,230,0.25)");
      ctx.lineWidth = sel ? 3 : 1.6; ctx.stroke();
      // 顶部主题封面
      ctx.save(); rr(x0, y0 + oy, cw, ch, 20); ctx.clip();
      var cg = ctx.createLinearGradient(0, y0 + oy, 0, y0 + oy + 104);
      cg.addColorStop(0, th.skyTop); cg.addColorStop(1, th.skyBottom);
      ctx.fillStyle = cg; ctx.fillRect(x0, y0 + oy, cw, 104);
      ctx.fillStyle = "rgba(255,244,220,0.9)"; ctx.beginPath(); ctx.arc(x0 + cw - 52, y0 + oy + 38, 20, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "rgba(8,16,34,0.55)";
      for (var r = 0; r < 3; r++) { var rx = x0 + 20 + r * 58, rh = 30 + r * 12; ctx.beginPath(); ctx.moveTo(rx, y0 + oy + 104); ctx.lineTo(rx + 14, y0 + oy + 104 - rh); ctx.lineTo(rx + 34, y0 + oy + 104); ctx.closePath(); ctx.fill(); }
      ctx.fillStyle = th.water; ctx.fillRect(x0, y0 + oy + 88, cw, 16);
      ctx.fillStyle = th.waterGlow; ctx.fillRect(x0, y0 + oy + 87, cw, 3);
      ctx.restore();
      label("第 " + (n + 1) + " 关", x0 + 18, y0 + oy + 24, 13, "rgba(255,246,214,0.92)", "left", 800);
      outlineLabel(shortName(def), x0 + 18, y0 + oy + 58, 30, "#fff6d6", "left", 900, "rgba(6,10,22,0.85)", 6);
      // 正文
      wrapLabel(def.subtitle, x0 + 18, y0 + oy + 122, cw - 36, 12, "rgba(200,220,240,0.85)", 17, 600, "left");
      var rows = [["萤贝", def.shells.length + " 枚"], ["达标", fmtTime(def.parTime)], ["阵亡上限", "评价 S 需 ≤ 1 次"]];
      for (var q = 0; q < rows.length; q++) {
        var ry = y0 + oy + 162 + q * 24;
        label(rows[q][0], x0 + 18, ry, 12.5, "rgba(170,195,225,0.75)", "left", 500);
        label(rows[q][1], x0 + cw - 18, ry, 13.5, "#f4f1e8", "right", 700);
      }
      // 最佳记录
      var by = y0 + oy + 232;
      rr(x0 + 14, by, cw - 28, 52, 12); ctx.fillStyle = "rgba(6,12,28,0.7)"; ctx.fill();
      ctx.strokeStyle = "rgba(255,230,163,0.22)"; ctx.lineWidth = 1.2; ctx.stroke();
      if (prev && prev.time != null) {
        label("最佳 " + fmtTime(prev.time), x0 + 26, by + 18, 14, "#ffe6a3", "left", 800);
        label("萤贝 " + (prev.shells || 0) + "/" + def.shells.length + " · 评价 " + (prev.rank || "C"), x0 + 26, by + 38, 12, "rgba(210,226,244,0.82)", "left", 600);
        var rc = rankColor(prev.rank || "C");
        ctx.fillStyle = rc; ctx.beginPath(); ctx.arc(x0 + cw - 40, by + 26, 17, 0, Math.PI * 2); ctx.fill();
        label(prev.rank || "C", x0 + cw - 40, by + 27, 17, "#101828", "center", 900);
      } else {
        label("尚未通关", x0 + cw / 2, by + 18, 13.5, "rgba(214,230,246,0.8)", "center", 700);
        label("点击卡片开始巡灯", x0 + cw / 2, by + 38, 12, "rgba(170,195,225,0.7)", "center", 500);
      }
      // 底部开始条
      var pillY = y0 + oy + ch - 44;
      rr(x0 + 14, pillY, cw - 28, 32, 16);
      ctx.fillStyle = sel ? "#ffd166" : "rgba(255,230,163,0.14)"; ctx.fill();
      label(sel ? "开始巡灯" : "点击或按 " + (n + 1) + " 开始", x0 + cw / 2, pillY + 17, 14, sel ? "#1c2233" : "#ffe6a3", "center", 800);
    }
    label("← → 选择 · Enter 开始 · 1 / 2 / 3 直达关卡 · Esc 返回标题", VW / 2, VH - 22, 13, "rgba(200,218,238,0.7)", "center", 500);
  }

  function rankColor(r) { return r === "S" ? "#ffd166" : r === "A" ? "#9fe7ff" : r === "B" ? "#b8f2c9" : "#d6c6e8"; }

  // ---- 暂停页 --------------------------------------------------------------------
  function drawPause() {
    ctx.fillStyle = "rgba(4,8,18,0.66)"; ctx.fillRect(0, 0, VW, VH);
    panel(270, 70, 420, 404, 22, "rgba(10,18,38,0.96)", "rgba(255,230,163,0.45)");
    label("暂停中", VW / 2, 114, 32, "#ffe6a3", "center", 900);
    label(L.def.name + "　｜　用时 " + fmtTime(L.time) + "　｜　萤贝 " + L.shellCount + "/" + L.shells.length, VW / 2, 150, 13, "rgba(214,230,246,0.82)", "center", 500);
    button("resume", 330, 186, 300, 52, "继续巡灯", true, "Esc");
    button("restart", 330, 250, 300, 48, "重新开始本关", false, "R");
    button("to-select", 330, 310, 300, 48, "返回选关", false, "Q");
    button("mute", 330, 370, 300, 44, "音效：" + (isMuted() ? "关" : "开"), false, "M");
    label("Esc / P 继续 · R 重开本关 · Q 返回选关", VW / 2, 446, 12.5, "rgba(190,210,235,0.68)", "center", 500);
  }

  // ---- 结算页 --------------------------------------------------------------------
  function drawClear() {
    if (!clearData) return;
    var d = clearData, t = clock;
    ctx.fillStyle = "rgba(4,8,18,0.6)"; ctx.fillRect(0, 0, VW, VH);
    panel(190, 56, 580, 450, 24, "rgba(10,18,38,0.96)", "rgba(255,230,163,0.5)");
    // 顶部光带
    ctx.save(); rr(190, 56, 580, 450, 24); ctx.clip();
    var hg = ctx.createLinearGradient(0, 56, 0, 140);
    hg.addColorStop(0, "rgba(255,209,102,0.26)"); hg.addColorStop(1, "rgba(255,209,102,0)");
    ctx.fillStyle = hg; ctx.fillRect(190, 56, 580, 90);
    ctx.restore();
    label("巡灯完成！", 232, 108, 38, "#ffe6a3", "left", 900);
    label(d.title, 234, 148, 14, "rgba(214,230,246,0.85)", "left", 600);

    // 评价圆章
    var rcx = 672, rcy = 190, rr0 = 64, rc = rankColor(d.rank);
    glowCircle(rcx, rcy, 96, rc, 0.3 + 0.08 * Math.sin(t * 3));
    ctx.fillStyle = "rgba(6,12,28,0.9)"; ctx.beginPath(); ctx.arc(rcx, rcy, rr0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = rc; ctx.lineWidth = 7; ctx.beginPath(); ctx.arc(rcx, rcy, rr0 - 3, 0, Math.PI * 2); ctx.stroke();
    label(d.rank, rcx, rcy - 4, 64, rc, "center", 900);
    label("评价", rcx, rcy + rr0 + 20, 13, "rgba(214,230,246,0.8)", "center", 700);

    // 数据
    var rows = [
      ["用时", fmtTime(d.time), "达标 " + fmtTime(d.par)],
      ["萤贝", d.shells + " / " + d.total, d.shells >= d.total ? "全部收集！" : "还差 " + (d.total - d.shells) + " 枚"],
      ["阵亡", d.deaths + " 次", d.deaths === 0 ? "零阵亡！" : ""],
      ["最佳用时", fmtTime(d.best && d.best.time != null ? d.best.time : d.time), d.isNewBest ? "新纪录！" : "历史最佳"]
    ];
    for (var i = 0; i < rows.length; i++) {
      var ry = 196 + i * 44;
      label(rows[i][0], 234, ry, 14, "rgba(180,202,228,0.82)", "left", 600);
      label(rows[i][1], 350, ry, 22, i === 3 ? "#ffe6a3" : "#fff6d6", "left", 800);
      if (rows[i][2]) label(rows[i][2], 474, ry, 12.5, rows[i][2].indexOf("新") === 0 || rows[i][2].indexOf("零") === 0 || rows[i][2].indexOf("全部") === 0 ? "#9fe7ff" : "rgba(170,195,225,0.7)", "left", 700);
    }
    if (d.isNewBest) {
      ctx.save(); ctx.translate(456, 96); ctx.rotate(0.12);
      rr(-36, -15, 72, 30, 15); ctx.fillStyle = "#ff7a66"; ctx.fill();
      label("新纪录", 0, 1, 14, "#fff", "center", 800); ctx.restore();
    }

    // 按钮
    if (d.hasNext) {
      button("next", 226, 404, 176, 52, "下一关", true, "Enter");
      button("retry", 414, 404, 150, 52, "再挑战", false, "R");
      button("to-select", 576, 404, 156, 52, "返回选关", false, "Esc");
    } else {
      button("retry", 290, 404, 170, 52, "再挑战", true, "R");
      button("to-select", 472, 404, 198, 52, "返回选关", false, "Esc");
    }
    label(d.hasNext ? "Enter 下一关 · R 再挑战一次 · Esc 返回选关" : "三关全部巡灯完成！ Enter / Esc 返回选关 · R 再挑战一次", VW / 2, 480, 12.5, "rgba(190,210,235,0.68)", "center", 500);
  }
  // ---- 静音 / 动作分发 / 输入 / 主循环 ----------------------------------------------
  function isMuted() { return !!(window.TLAudio && window.TLAudio.isMuted && window.TLAudio.isMuted()); }
  function toggleMute() {
    var m = window.TLAudio ? window.TLAudio.toggleMute() : false;
    toast = { text: m ? "已静音（再按 M 开启音效）" : "已取消静音（音效开启）", t: 1.4 };
  }

  function runAction(id) {
    if (id === "mute") { toggleMute(); return; }
    if (id === "pause") { if (scene === "play") { scene = "pause"; pressQueue.clear(); sfx("ui"); } return; }
    unlockAudio();
    if (id === "start") { startLevel(0); pressQueue.clear(); return; }
    if (id === "select") { scene = "select"; menuIndex = levelIndex; pressQueue.clear(); sfx("ui"); return; }
    if (id.indexOf("level-") === 0) { startLevel(parseInt(id.slice(6), 10) || 0); pressQueue.clear(); sfx("ui"); return; }
    if (id === "back") { scene = "title"; menuIndex = 0; pressQueue.clear(); sfx("ui"); return; }
    if (id === "resume") { scene = "play"; pressQueue.clear(); sfx("ui"); return; }
    if (id === "restart" || id === "retry") { startLevel(levelIndex); pressQueue.clear(); sfx("ui"); return; }
    if (id === "to-select") { scene = "select"; menuIndex = levelIndex; pressQueue.clear(); sfx("ui"); return; }
    if (id === "next") { startLevel(Math.min(WORLDS.length - 1, levelIndex + 1)); pressQueue.clear(); sfx("ui"); return; }
  }

  function processClick(pt) {
    for (var i = uiButtons.length - 1; i >= 0; i--) {
      var b = uiButtons[i];
      if (inRect(pt.x, pt.y, b.x, b.y, b.w, b.h)) { runAction(b.id); return true; }
    }
    return false;
  }

  function handleMenuInput() {
    if (consume(["KeyM"])) toggleMute();
    if (scene === "title") {
      if (consume(["ArrowDown", "KeyS"])) { menuIndex = (menuIndex + 1) % 3; sfx("ui"); }
      if (consume(["ArrowUp", "KeyW"])) { menuIndex = (menuIndex + 2) % 3; sfx("ui"); }
      if (consume(["Digit1"])) { runAction("level-0"); return; }
      if (consume(["Digit2"])) { runAction("level-1"); return; }
      if (consume(["Digit3"])) { runAction("level-2"); return; }
      if (consume(["Enter", "NumpadEnter", "Space"])) {
        runAction(menuIndex === 0 ? "start" : (menuIndex === 1 ? "select" : "mute"));
      }
    } else if (scene === "select") {
      if (consume(["ArrowRight", "KeyD"])) { menuIndex = (menuIndex + 1) % WORLDS.length; sfx("ui"); }
      if (consume(["ArrowLeft", "KeyA"])) { menuIndex = (menuIndex + WORLDS.length - 1) % WORLDS.length; sfx("ui"); }
      if (consume(["Digit1"])) { runAction("level-0"); return; }
      if (consume(["Digit2"])) { runAction("level-1"); return; }
      if (consume(["Digit3"])) { runAction("level-2"); return; }
      if (consume(["Enter", "NumpadEnter", "Space"])) { runAction("level-" + menuIndex); return; }
      if (consume(["Escape", "KeyQ"])) { runAction("back"); return; }
    } else if (scene === "pause") {
      if (consume(["Escape", "KeyP", "Enter", "NumpadEnter"])) { runAction("resume"); return; }
      if (consume(["KeyR"])) { runAction("restart"); return; }
      if (consume(["KeyQ"])) { runAction("to-select"); return; }
    } else if (scene === "clear") {
      if (consume(["KeyR"])) { runAction("retry"); return; }
      if (consume(["Escape", "KeyQ"])) { runAction("to-select"); return; }
      if (consume(["Enter", "NumpadEnter", "Space"])) { runAction(clearData && clearData.hasNext ? "next" : "to-select"); return; }
    }
  }

  function draw() {
    uiButtons = [];
    if (scene === "title") drawTitle();
    else if (scene === "select") drawSelect();
    else if (L) {
      var theme = L.def.theme;
      drawScenery(theme, L.camX, clock, L.index * 3 + 1);
      drawWorld();
      drawHUD(theme);
      if (scene === "pause") drawPause();
      else if (scene === "clear") drawClear();
    }
    drawToast();
  }

  var lastTs = 0, acc = 0;
  function frame(ts) {
    if (typeof ts !== "number") ts = 0;
    var dt = lastTs ? (ts - lastTs) / 1000 : STEP;
    lastTs = ts;
    if (!(dt > 0)) dt = 0;
    if (dt > 0.1) dt = 0.1;
    clock += dt;
    if (toast) { toast.t -= dt; if (toast.t <= 0) toast = null; }
    handleMenuInput();
    if (scene === "play") {
      if (consume(PAUSE_KEYS)) { scene = "pause"; acc = 0; }
      else {
        if (consume(JUMP_KEYS)) L.player.jumpBuffer = CFG.JUMP_BUFFER;
        acc += dt;
        var guard = 0;
        while (acc >= STEP && guard < 12) {
          update(STEP); acc -= STEP; guard++;
          if (scene !== "play") break;
        }
        if (guard >= 12) acc = 0;
      }
    } else {
      acc = 0;
    }
    if (mouse.click) { var c = mouse.click; mouse.click = null; processClick(c); }
    draw();
    window.requestAnimationFrame(frame);
  }

  // ---- 调试钩子（供自动化测试与 pilot 机器人使用；不影响正常游玩）--------------------
  window.TL_DEBUG = {
    cfg: CFG,
    state: function () {
      var base = { scene: scene, levelIndex: levelIndex, menuIndex: menuIndex, toast: toast ? toast.text : null, muted: isMuted(), bestIds: Object.keys(bests) };
      if (!L) return base;
      var p = L.player;
      base.levelId = L.def.id; base.levelName = L.def.name;
      base.time = L.time; base.shellCount = L.shellCount; base.shellTotal = L.shells.length; base.deaths = L.deaths;
      base.oil = p.oil; base.gliding = p.gliding; base.waterY = L.waterY; base.waterBase = L.waterBase;
      base.surgeOn = !!L.surgeOn; base.surgeActive = !!L.surgeOn;
      base.player = { x: p.x, y: p.y, vx: p.vx, vy: p.vy, onGround: p.onGround, invincible: p.invincible, respawnT: p.respawnT, oil: p.oil, gliding: p.gliding, riding: p.riding ? (p.riding.isBuoy ? "buoy" : p.riding.isCrumble ? "crumble" : "solid") : null };
      base.playerW = p.w; base.playerH = p.h; base.worldW = L.worldW; base.worldH = L.worldH;
      base.crumble = L.crumbles.map(function (c) { return c.state; });
      base.buoys = L.buoys.map(function (b) { return b.y; });
      base.shells = L.shells.map(function (s) { return { x: s.x, y: s.y, taken: s.taken }; });
      base.jarsLeft = L.jars.filter(function (j) { return !j.taken; }).length;
      base.enemies = L.enemies.map(function (e) { return { x: e.x + e.w / 2, feetY: e.feetY, alive: e.alive }; });
      base.respawn = { x: L.respawn.x, yFeet: L.respawn.yFeet };
      base.goal = { x: L.goal.x, y: L.goal.y, w: L.goal.w, h: L.goal.h };
      base.clear = clearData ? { time: clearData.time, par: clearData.par, rank: clearData.rank, shells: clearData.shells, total: clearData.total, deaths: clearData.deaths, best: clearData.best, isNewBest: clearData.isNewBest, hasNext: clearData.hasNext } : null;
      return base;
    },
    startLevel: function (i) { runAction("level-" + (i | 0)); },
    teleport: function (x, yFeet) {
      if (!L) return false;
      var p = L.player;
      p.x = x - p.w / 2; p.y = yFeet - p.h; p.vx = 0; p.vy = 0; p.onGround = false; p.coyote = 0;
      p.gliding = false; p.riding = null; p.respawnT = 0; p.hurtFlash = 0; p.invincible = 0; p.jumpBuffer = 0;
      p.prevBottom = yFeet - 2;
      return true;
    },
    press: function (code) { keysDown.add(code); pressQueue.add(code); },
    release: function (code) { keysDown.delete(code); },
    releaseAll: function () { keysDown.clear(); },
    groundAt: function (x, yFrom) {
      if (!L) return null;
      var best = null;
      for (var i = 0; i < L.allSolids.length; i++) {
        var s = L.allSolids[i];
        if (s.state === "gone") continue;
        if (x < s.x - 2 || x > s.x + s.w + 2) continue;
        var top = s.y;
        if (yFrom == null) yFrom = -1e9;
        if (top < yFrom - 2) continue;
        if (best == null || top < best) best = top;
      }
      return best;
    },
    click: function (x, y) { mouse.x = x; mouse.y = y; processClick({ x: x, y: y }); }
  };

  window.requestAnimationFrame(frame);

})();
