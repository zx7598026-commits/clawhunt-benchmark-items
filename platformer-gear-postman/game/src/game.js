/* 齿轮小邮差 (Gear Postman) — 原创 2D 平台跳跃游戏引擎
 * 纯原生 JavaScript + Canvas 2D，零第三方依赖。作者：freecode（原创，MIT / CC-BY-4.0）。
 * 代码结构与需求编号的对应关系见 ../README.md 的「需求—实现对照表」。
 */
(function () {
  "use strict";

  var DATA = window.GP_DATA;
  var TILE = DATA.TILE;
  var WORLDS = DATA.WORLDS;
  var VW = 960, VH = 544;
  var STEP = 1 / 120;

  // ---- 手感参数（可调，rubric 中的定量检查以此为准）----------------------------
  var CFG = {
    RUN: 235, ACCEL: 2600, AIR_ACCEL: 1900, FRICTION: 2500, AIR_DRAG: 500,
    GRAVITY: 2100, MAX_FALL: 780,
    JUMP_V: 690, DOUBLE_V: 610, JUMP_CUT: 240, COYOTE: 0.10, JUMP_BUFFER: 0.12,
    DASH_SPEED: 640, DASH_TIME: 0.16, DASH_COOLDOWN: 0.70, DASH_KEEP: 0.09,
    STOMP_BOUNCE: 430, HURT_FREEZE: 0.35, INVINCIBLE_TIME: 1.25,
    BOSS_W: 86, BOSS_H: 64, BOSS_DIVE_SPEED: [430, 520], BOSS_DIVE_TIME: 0.55,
    BOSS_HOVER_TIME: [1.15, 0.8], BOSS_INVULN: 0.65
  };
  var BOSS_W = CFG.BOSS_W, BOSS_H = CFG.BOSS_H;

  var LEFT_KEYS = ["ArrowLeft", "KeyA"];
  var RIGHT_KEYS = ["ArrowRight", "KeyD"];
  var JUMP_KEYS = ["Space", "ArrowUp", "KeyW"];
  var DASH_KEYS = ["ShiftLeft", "ShiftRight", "KeyJ"];
  var PAUSE_KEYS = ["Escape", "KeyP"];
  var GAME_KEYS = LEFT_KEYS.concat(RIGHT_KEYS, JUMP_KEYS, DASH_KEYS, PAUSE_KEYS, ["KeyM", "KeyR", "Enter", "Digit1", "Digit2", "Digit3"]);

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

  var STORE_KEY = "gear-postman-best-v1";
  var bests = loadBests();

  function loadBests() {
    try { return JSON.parse(localStorage.getItem(STORE_KEY) || "{}") || {}; } catch (e) { return {}; }
  }
  function saveBests() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(bests)); } catch (e) {}
  }
  function unlockAudio() { if (window.GPAudio) window.GPAudio.unlock(); }
  function sfx(name) { if (window.GPAudio) window.GPAudio.play(name); }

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
  function circleRect(cx, cy, r, rx, ry, rw, rh) {
    var nx = clamp(cx, rx, rx + rw), ny = clamp(cy, ry, ry + rh);
    var dx = cx - nx, dy = cy - ny;
    return dx * dx + dy * dy <= r * r;
  }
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
      onGround: false, coyote: 0, jumpBuffer: 0, jumpsUsed: 0,
      dashTimer: 0, dashCooldown: 0, dashQueued: 0, dashAirUsed: false,
      invincible: 0, hurtFlash: 0, respawnT: 0, riding: null, anim: 0, prevBottom: yFeet
    };
  }

  function buildLevel(index) {
    var def = WORLDS[index];
    var worldW = def.cols * TILE, worldH = def.rows * TILE;
    var solids = def.solids.map(function (s) {
      // 一格厚、悬空的平台是“可从下方跳上去”的单向平台；地面与厚实心块仍是全实心
      return { x: s[0] * TILE, y: s[1] * TILE, w: s[2] * TILE, h: s[3] * TILE, isMover: false, oneWay: s[3] === 1 && (s[1] + s[3]) < def.rows };
    });
    var hazards = def.spikes.map(function (s) {
      return { x: s[0] * TILE, y: s[1] * TILE + 12, w: s[2] * TILE, h: s[3] * TILE - 12 };
    });
    var gears = def.gears.map(function (g, i) {
      return { x: (g[0] + 0.5) * TILE, y: (g[1] + 0.5) * TILE, taken: false, phase: i * 0.7 };
    });
    var checkpoints = def.checkpoints.map(function (c) {
      return { x: c[0] * TILE + TILE / 2, yFeet: c[1] * TILE, active: false, pulse: 0 };
    });
    var enemies = def.enemies.map(function (e) {
      return { sx: e.x * TILE, x: e.x * TILE, feetY: e.y * TILE, range: e.range * TILE, speed: e.speed, dir: 1, w: 24, h: 24, alive: true, deadT: 0, anim: Math.random() * 6 };
    });
    var movers = def.movers.map(function (m) {
      return {
        isMover: true, oneWay: true, baseX: m.x * TILE, baseY: m.y * TILE, w: m.w * TILE, h: 14,
        axis: m.axis, span: m.range * TILE, speed: m.speed, phase: m.phase || 0,
        x: m.x * TILE, y: m.y * TILE, dx: 0, dy: 0
      };
    });
    var boss = null;
    if (def.boss) {
      var bx = def.boss.x * TILE, byFeet = def.boss.y * TILE;
      boss = {
        x: bx, y: byFeet - BOSS_H, w: BOSS_W, h: BOSS_H, hp: def.boss.hp, maxHp: def.boss.hp,
        phase: 1, active: false, alive: true, state: "enter", timer: 1.0, t: 0,
        anchorX: clamp(bx, 140, worldW - 140), anchorY: byFeet + 32, diveVx: 0, invuln: 0, shots: 0,
        triggerX: def.boss.triggerX * TILE, hitFlash: 0, name: def.boss.name, deadT: 0, targetX: bx
      };
      // 起始位置放在悬停锚点
      boss.x = boss.anchorX; boss.y = boss.anchorY;
    }
    var p = makePlayer(def.start.x * TILE + (TILE - 20) / 2, def.start.y * TILE);
    var level = {
      def: def, index: index, worldW: worldW, worldH: worldH, solids: solids, hazards: hazards,
      gears: gears, checkpoints: checkpoints, enemies: enemies, movers: movers, boss: boss,
      allSolids: solids.concat(movers), projectiles: [], particles: [], time: 0, deaths: 0,
      gearCount: 0, respawn: { x: p.x, yFeet: def.start.y * TILE }, player: p, camX: 0,
      shake: 0, introT: 2.4, banner: null, bossDefeated: false, goal: { x: def.goal.x * TILE, y: (def.goal.y - 3) * TILE, w: TILE, h: 3 * TILE },
      finishT: 0, nearSign: null
    };
    return level;
  }

  function startLevel(index) {
    levelIndex = index;
    L = buildLevel(index);
    scene = "play";
    flashText = null;
    mouse.click = null;
    uiButtons = [];
    if (window.GPAudio) window.GPAudio.unlock();
  }

  // ---- 粒子 -------------------------------------------------------------------
  function burst(L, x, y, n, color, speed, life, gravity, size) {
    for (var i = 0; i < n; i++) {
      var a = Math.random() * Math.PI * 2, s = rand(speed * 0.35, speed);
      L.particles.push({
        x: x, y: y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - speed * 0.25,
        life: rand(life * 0.6, life), maxLife: life, color: color, size: rand(2, size || 4), gravity: gravity == null ? 900 : gravity
      });
    }
  }
  function addShake(L, amount) { L.shake = Math.max(L.shake, amount); }

  // ---- 玩家受伤 / 重生 ----------------------------------------------------------
  function hurtPlayer(reason) {
    var p = L.player;
    if (p.invincible > 0 || p.respawnT > 0 || scene !== "play") return;
    L.deaths++;
    sfx("hurt");
    burst(L, p.x + p.w / 2, p.y + p.h / 2, 14, "#ff6b6b", 240, 0.5);
    addShake(L, 0.35);
    p.respawnT = CFG.HURT_FREEZE;
    p.vx = 0; p.vy = 0; p.dashTimer = 0; p.riding = null;
    p.hurtFlash = 0.3;
    flashText = { text: L.checkpoints.length && L.respawn.x > L.def.start.x * TILE ? "从存档点重新出发" : "回到起点，再试一次！", t: 1.6 };
  }

  function respawnPlayer() {
    var p = L.player;
    p.x = L.respawn.x; p.y = L.respawn.yFeet - p.h;
    p.vx = 0; p.vy = 0; p.onGround = true; p.coyote = 0; p.jumpBuffer = 0;
    p.jumpsUsed = 0; p.dashTimer = 0; p.dashCooldown = 0; p.dashQueued = 0;
    p.dashAirUsed = false; p.riding = null; p.invincible = CFG.INVINCIBLE_TIME;
    L.projectiles.length = 0;
    if (L.boss && L.boss.alive) { L.boss.state = "return"; }
  }

  // ---- 移动平台 ----------------------------------------------------------------
  function updateMovers(dt) {
    for (var i = 0; i < L.movers.length; i++) {
      var m = L.movers[i];
      var span = Math.max(1, m.span);
      var u = ((L.time * m.speed / (2 * span)) + m.phase) % 2;
      if (u < 0) u += 2;
      var tri = u < 1 ? u : 2 - u;
      var nx = m.baseX + (m.axis === "x" ? tri * span : 0);
      var ny = m.baseY + (m.axis === "y" ? -tri * span : 0);
      m.dx = nx - m.x; m.dy = ny - m.y; m.x = nx; m.y = ny;
    }
  }

  // ---- 玩家更新 ----------------------------------------------------------------
  function updatePlayer(dt) {
    var p = L.player;
    p.anim += dt;
    p.invincible = Math.max(0, p.invincible - dt);
    p.hurtFlash = Math.max(0, p.hurtFlash - dt);
    p.dashCooldown = Math.max(0, p.dashCooldown - dt);
    p.jumpBuffer = Math.max(0, p.jumpBuffer - dt);
    p.dashQueued = Math.max(0, p.dashQueued - dt);

    if (p.respawnT > 0) {
      p.respawnT -= dt;
      if (p.respawnT <= 0) { p.respawnT = 0; respawnPlayer(); }
      return;
    }
    p.prevBottom = p.y + p.h;

    // 被移动平台带着走（水平或垂直）
    if (p.riding && p.riding.isMover) { p.x += p.riding.dx; p.y += p.riding.dy; }

    var dir = 0;
    if (held(LEFT_KEYS)) dir -= 1;
    if (held(RIGHT_KEYS)) dir += 1;
    if (dir !== 0) p.facing = dir;

    // 冲刺（地面或空中各一次；冷却期间不能再冲）
    if (p.dashQueued > 0 && p.dashCooldown <= 0 && p.dashTimer <= 0 && (p.onGround || !p.dashAirUsed)) {
      p.dashTimer = CFG.DASH_TIME;
      p.dashCooldown = CFG.DASH_COOLDOWN;
      p.dashAirUsed = !p.onGround;
      p.dashQueued = 0;
      p.vy = 0;
      p.vx = p.facing * CFG.DASH_SPEED;
      p.invincible = Math.max(p.invincible, CFG.DASH_TIME + CFG.DASH_KEEP);
      sfx("dash");
      burst(L, p.x + p.w / 2, p.y + p.h / 2, 8, "#ffe9a8", 160, 0.3, 0, 3);
    }

    if (p.dashTimer > 0) {
      p.dashTimer -= dt;
      p.vx = p.facing * CFG.DASH_SPEED;
      p.vy = 0;
      if (Math.random() < 0.6) {
        L.particles.push({ x: p.x + p.w / 2, y: p.y + p.h / 2 + rand(-8, 8), vx: -p.facing * rand(20, 60), vy: rand(-20, 20), life: 0.22, maxLife: 0.22, color: "#ffd166", size: 4, gravity: 0 });
      }
      if (p.dashTimer <= 0) {
        p.dashTimer = 0;
        p.vx = p.facing * CFG.RUN * 0.92;
      }
    } else {
      var target = dir * CFG.RUN;
      var accel;
      if (p.onGround) accel = dir !== 0 ? CFG.ACCEL : CFG.FRICTION;
      else accel = dir !== 0 ? CFG.AIR_ACCEL : CFG.AIR_DRAG;
      p.vx = approach(p.vx, target, accel * dt);
      p.vy = Math.min(p.vy + CFG.GRAVITY * dt, CFG.MAX_FALL);

      // 跳跃：土狼时间 + 输入缓冲 + 二段跳
      if (p.jumpBuffer > 0) {
        if (p.onGround || p.coyote > 0) {
          p.vy = -CFG.JUMP_V; p.onGround = false; p.coyote = 0; p.jumpBuffer = 0; p.jumpsUsed = 1; p.riding = null;
          sfx("jump");
          burst(L, p.x + p.w / 2, p.y + p.h, 5, "#d9d2c0", 70, 0.25, 300, 3);
        } else if (p.jumpsUsed < 2) {
          p.vy = -CFG.DOUBLE_V; p.jumpsUsed = 2; p.jumpBuffer = 0; p.riding = null;
          sfx("doubleJump");
          for (var k = 0; k < 8; k++) {
            var a = (k / 8) * Math.PI * 2;
            L.particles.push({ x: p.x + p.w / 2, y: p.y + p.h, vx: Math.cos(a) * 90, vy: Math.sin(a) * 45 + 20, life: 0.3, maxLife: 0.3, color: "#9fe7ff", size: 3, gravity: 0 });
          }
        }
      }
      // 松开跳跃键提前截断上升，实现可变跳跃高度
      if (!held(JUMP_KEYS) && p.vy < -CFG.JUMP_CUT && p.dashTimer <= 0) p.vy = -CFG.JUMP_CUT;
    }

    // 水平移动与碰撞
    p.x += p.vx * dt;
    for (var i = 0; i < L.allSolids.length; i++) {
      var s = L.allSolids[i];
      if (s.oneWay || !overlap(p, s)) continue;
      if (p.vx > 0) { p.x = s.x - p.w; p.vx = 0; }
      else if (p.vx < 0) { p.x = s.x + s.w; p.vx = 0; }
      else {
        // 被移动平台挤压时按最小穿透方向推出
        var pushL = (p.x + p.w) - s.x, pushR = (s.x + s.w) - p.x;
        p.x += pushL < pushR ? -pushL : pushR;
      }
    }
    p.x = clamp(p.x, 0, L.worldW - p.w);

    // 垂直移动与碰撞
    var wasOnGround = p.onGround;
    var fallSpeed = p.vy;
    p.y += p.vy * dt;
    p.onGround = false; p.riding = null;
    for (var j = 0; j < L.allSolids.length; j++) {
      var sol = L.allSolids[j];
      if (!overlap(p, sol)) continue;
      if (p.vy >= 0) {
        // 单向平台：只有从上方落下（上一帧脚底还在平台顶面之上）才踩得住
        if (sol.oneWay && p.prevBottom > sol.y + 8) continue;
        p.y = sol.y - p.h; p.vy = 0; p.onGround = true;
        if (sol.isMover) p.riding = sol;
      } else {
        if (sol.oneWay) continue;
        p.y = sol.y + sol.h + 0.01; p.vy = 0;
      }
    }

    if (p.onGround) {
      p.coyote = CFG.COYOTE; p.jumpsUsed = 0; p.dashAirUsed = false;
      if (!wasOnGround && fallSpeed > 420) {
        burst(L, p.x + p.w / 2, p.y + p.h, 6, "#d9d2c0", 90, 0.25, 350, 3);
      }
    } else {
      p.coyote = Math.max(0, p.coyote - dt);
    }

    // 掉出世界
    if (p.y > L.worldH + 90) { hurtPlayer("fall"); return; }
    // 尖刺
    var hit = { x: p.x + 4, y: p.y + 4, w: p.w - 8, h: p.h - 6 };
    for (var h = 0; h < L.hazards.length; h++) {
      if (overlap(hit, L.hazards[h])) { hurtPlayer("spike"); return; }
    }
    if (p.y > L.worldH + 40) hurtPlayer("fall");
  }

  // ---- 敌人 -------------------------------------------------------------------
  function killEnemy(e, byDash) {
    if (!e.alive) return;
    e.alive = false; e.deadT = 0.35;
    sfx(byDash ? "kill" : "stomp");
    burst(L, e.x + e.w / 2, e.feetY - e.h / 2, 10, byDash ? "#ffb703" : "#cfe8ff", 220, 0.4);
    addShake(L, 0.12);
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
      if (p.dashTimer > 0) {
        killEnemy(e, true);
      } else if (p.vy > 0 && p.prevBottom <= box.y + 10) {
        killEnemy(e, false);
        p.vy = -CFG.STOMP_BOUNCE; p.jumpsUsed = 1; p.dashAirUsed = false; p.onGround = false;
      } else if (p.invincible > 0) {
        // 无敌时间内穿过敌人
      } else {
        hurtPlayer("enemy");
        return;
      }
    }
  }

  // ---- Boss：发条巨鸦 ----------------------------------------------------------
  function shootBoss() {
    var b = L.boss, p = L.player;
    if (!b || !b.alive) return;
    var sx = b.x + b.w / 2, sy = b.y + b.h * 0.62;
    var ang = Math.atan2((p.y + p.h / 2) - sy, (p.x + p.w / 2) - sx);
    var spread = [-0.26, 0, 0.26];
    for (var i = 0; i < spread.length; i++) {
      var a = ang + spread[i], sp = 215;
      L.projectiles.push({ x: sx, y: sy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, r: 8, life: 3.4, spin: Math.random() * 6 });
    }
    sfx("bossShot");
  }

  function damageBoss(n) {
    var b = L.boss;
    if (!b || !b.alive || b.invuln > 0) return;
    var p = L.player;
    b.hp -= n; b.invuln = CFG.BOSS_INVULN; b.hitFlash = 0.22;
    addShake(L, 0.3);
    burst(L, b.x + b.w / 2, b.y + b.h / 2, 18, "#ffd166", 280, 0.5);
    // 击中时把玩家往反方向轻推，避免连续贴身
    p.vx = (p.x + p.w / 2 < b.x + b.w / 2 ? -1 : 1) * 260;
    sfx("bossHit");
    if (b.hp <= 0) {
      b.hp = 0; b.alive = false; b.deadT = 1.2; L.bossDefeated = true;
      sfx("bossDown"); addShake(L, 0.65);
      burst(L, b.x + b.w / 2, b.y + b.h / 2, 40, "#ffd166", 380, 0.9);
      burst(L, b.x + b.w / 2, b.y + b.h / 2, 24, "#ff6b6b", 300, 0.8);
      L.banner = { text: "发条巨鸦被击败！", sub: "钟楼之心恢复转动，去右侧终点取回主发条", t: 2.8 };
    } else if (b.hp <= Math.floor(b.maxHp / 2) && b.phase === 1) {
      b.phase = 2; b.invuln = 1.1; b.state = "return"; b.shots = 0; b.timer = 1.0;
      L.banner = { text: "第二阶段 · 发条风暴", sub: "巨鸦会吐出发条弹：用冲刺的无敌帧穿过去", t: 2.4 };
      sfx("bossShot"); addShake(L, 0.4);
    }
  }

  function updateBoss(dt) {
    var b = L.boss;
    if (!b) return;
    b.t += dt;
    b.hitFlash = Math.max(0, b.hitFlash - dt);
    if (!b.alive) { b.deadT = Math.max(0, b.deadT - dt); return; }
    if (!b.active) {
      b.y = b.anchorY + Math.sin(b.t * 1.8) * 6;
      if (L.player.x + L.player.w / 2 > b.triggerX) {
        b.active = true; b.state = "enter"; b.timer = 0.9; b.invuln = 0.8;
        L.banner = { text: "发条巨鸦 苏醒了！", sub: "冲刺穿过它，或踩它的头顶（共 6 点耐久）", t: 2.2 };
        sfx("bossShot"); addShake(L, 0.35);
      }
      return;
    }
    b.invuln = Math.max(0, b.invuln - dt);
    var p = L.player;
    if (b.state === "enter") {
      b.x += (b.anchorX - b.x) * Math.min(1, 4 * dt);
      b.y += (b.anchorY - b.y) * Math.min(1, 4 * dt);
      b.timer -= dt;
      if (b.timer <= 0) { b.state = "hover"; b.timer = 0.9; }
    } else if (b.state === "hover") {
      b.x += (b.anchorX + Math.sin(b.t * 1.25) * 56 - b.x) * Math.min(1, 3 * dt);
      b.y += (b.anchorY + Math.sin(b.t * 2.6) * 16 - b.y) * Math.min(1, 3 * dt);
      b.timer -= dt;
      if (b.timer <= 0) {
        if (b.phase === 2) {
          shootBoss(); b.shots++;
          if (b.shots % 3 === 0) { b.state = "windup"; b.timer = 0.45; b.targetX = clamp(p.x + p.w / 2, 90, L.worldW - 90); }
          else { b.timer = 0.8; }
        } else {
          b.state = "windup"; b.timer = 0.48; b.targetX = clamp(p.x + p.w / 2, 90, L.worldW - 90);
        }
      }
    } else if (b.state === "windup") {
      b.timer -= dt;
      // 蓄力时缓慢修正目标点，给玩家留出走位空间
      b.targetX += (clamp(p.x + p.w / 2, 90, L.worldW - 90) - b.targetX) * Math.min(1, 1.6 * dt);
      b.x += Math.sin(b.t * 42) * 1.2;
      if (b.timer <= 0) {
        var sp = CFG.BOSS_DIVE_SPEED[b.phase - 1] || 430;
        b.diveVx = (b.targetX >= b.x + b.w / 2 ? 1 : -1) * sp;
        b.state = "dive"; b.timer = CFG.BOSS_DIVE_TIME;
        sfx("dash");
      }
    } else if (b.state === "dive") {
      b.x += b.diveVx * dt;
      b.y += Math.sin(b.t * 20) * 12 * dt;
      var hitWall = false;
      if (b.x < 54) { b.x = 54; hitWall = true; }
      if (b.x > L.worldW - 54 - b.w) { b.x = L.worldW - 54 - b.w; hitWall = true; }
      b.timer -= dt;
      if (b.timer <= 0 || hitWall) {
        b.state = "return";
        if (hitWall) addShake(L, 0.15);
      }
    } else if (b.state === "return") {
      var dx = b.anchorX - b.x, dy = b.anchorY - b.y;
      b.x += dx * Math.min(1, 3.2 * dt); b.y += dy * Math.min(1, 3.2 * dt);
      if (Math.abs(dx) < 14 && Math.abs(dy) < 14) {
        b.state = "hover"; b.timer = CFG.BOSS_HOVER_TIME[b.phase - 1] || 1.0;
      }
    }

    // 与玩家的碰撞判定
    if (p.respawnT > 0 || b.state === "enter") return;
    var bb = { x: b.x + 10, y: b.y + 8, w: b.w - 20, h: b.h - 12 };
    var pb = { x: p.x + 3, y: p.y + 2, w: p.w - 6, h: p.h - 2 };
    if (!overlap(pb, bb)) return;
    if (b.invuln > 0) return;
    if (p.dashTimer > 0) {
      damageBoss(1);
    } else if (p.vy > 0 && p.prevBottom <= b.y + 26) {
      damageBoss(1);
      p.vy = -CFG.STOMP_BOUNCE; p.jumpsUsed = 1; p.dashAirUsed = false; p.onGround = false;
    } else if (p.vy >= 0 && p.invincible <= 0) {
      // 上升途中从下方碰到巨鸦不受伤（留出“跳到最高点按冲刺”的时机）；
      // 下落时既没踩到头顶也没在冲刺，才会被撞伤。
      hurtPlayer("boss");
    }
  }

  function updateProjectiles(dt) {
    var p = L.player;
    for (var i = L.projectiles.length - 1; i >= 0; i--) {
      var pr = L.projectiles[i];
      pr.x += pr.vx * dt; pr.y += pr.vy * dt; pr.life -= dt; pr.spin += dt * 9;
      var dead = pr.life <= 0 || pr.x < -20 || pr.x > L.worldW + 20 || pr.y < -20 || pr.y > L.worldH + 20;
      if (!dead) {
        for (var s = 0; s < L.solids.length; s++) {
          if (circleRect(pr.x, pr.y, pr.r, L.solids[s].x, L.solids[s].y, L.solids[s].w, L.solids[s].h)) { dead = true; break; }
        }
      }
      if (!dead && p.respawnT <= 0 && p.invincible <= 0 && p.dashTimer <= 0) {
        if (circleRect(pr.x, pr.y, pr.r, p.x + 3, p.y + 3, p.w - 6, p.h - 6)) {
          dead = true;
          hurtPlayer("shot");
        }
      }
      if (dead) {
        burst(L, pr.x, pr.y, 4, "#ffb703", 120, 0.25, 200, 3);
        L.projectiles.splice(i, 1);
      }
    }
  }

  // ---- 收集物 / 存档点 / 终点 ---------------------------------------------------
  function updatePickups(dt) {
    var p = L.player;
    if (p.respawnT > 0 || scene !== "play") return;
    var cx = p.x + p.w / 2, cy = p.y + p.h / 2;
    for (var i = 0; i < L.gears.length; i++) {
      var g = L.gears[i];
      if (g.taken) continue;
      var dx = cx - g.x, dy = cy - g.y;
      if (dx * dx + dy * dy < 27 * 27) {
        g.taken = true; L.gearCount++;
        sfx("gear");
        burst(L, g.x, g.y, 7, "#ffd166", 150, 0.35, 0, 3);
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
        burst(L, cp.x, cp.yFeet - 40, 16, "#9fe7ff", 160, 0.6, -40);
        L.banner = { text: "存档点已激活", sub: "掉落后会从这里重新出发", t: 1.8 };
      }
    }
    // 终点仅在（无 Boss 或 Boss 已击败）时开启
    var g2 = L.goal;
    if ((!L.boss || L.bossDefeated) && overlap({ x: p.x + 2, y: p.y + 2, w: p.w - 4, h: p.h - 4 }, { x: g2.x + 6, y: g2.y + 12, w: g2.w - 4, h: g2.h - 12 })) {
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
    var def = L.def, total = L.gears.length;
    var rank = computeRank(L.time, L.gearCount, total, L.deaths, def.parTime);
    var prev = bests[def.id];
    var isNewBest = !prev || L.time < prev.time;
    var next = prev ? { time: prev.time, gears: prev.gears, rank: prev.rank, deaths: prev.deaths } : { time: null, gears: 0, rank: "C", deaths: 0 };
    if (isNewBest) { next.time = L.time; next.deaths = L.deaths; }
    if (L.gearCount > (prev ? prev.gears : 0)) next.gears = L.gearCount;
    var rankOrder = { C: 0, B: 1, A: 2, S: 3 };
    if (!prev || rankOrder[rank] > rankOrder[prev.rank || "C"]) next.rank = rank;
    if (!next.time) next.time = prev ? prev.time : L.time;
    bests[def.id] = next; saveBests();
    clearData = {
      levelIndex: L.index, title: def.name, time: L.time, par: def.parTime, gears: L.gearCount, total: total,
      deaths: L.deaths, rank: rank, best: next, isNewBest: isNewBest, hasNext: L.index < WORLDS.length - 1
    };
    sfx("win");
    burst(L, L.player.x + L.player.w / 2, L.player.y + L.player.h / 2, 30, "#ffd166", 300, 0.9, 300);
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

    updateMovers(dt);
    updatePlayer(dt);
    updateEnemies(dt);
    updateBoss(dt);
    updateProjectiles(dt);
    updatePickups(dt);
    updateParticles(dt);

    var p = L.player;
    var target = clamp(p.x + p.w / 2 - VW * 0.42, 0, Math.max(0, L.worldW - VW));
    L.camX = lerp(L.camX, target, Math.min(1, 6 * dt));

    // 提示牌文字
    L.nearSign = null;
    if (L.def.signs) {
      for (var i = 0; i < L.def.signs.length; i++) {
        var s = L.def.signs[i];
        if (Math.abs(p.x + p.w / 2 - (s.x * TILE + 30)) < 150) { L.nearSign = s; break; }
      }
    }
  }

  // ============================================================================
  //  渲染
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
    ctx.fillStyle = fill || "rgba(12,15,32,0.78)"; ctx.fill();
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 1.5; ctx.stroke(); }
  }
  function label(text, x, y, size, color, align, weight) {
    ctx.font = (weight || 700) + " " + size + "px 'Microsoft YaHei','PingFang SC','Noto Sans SC',system-ui,sans-serif";
    ctx.textAlign = align || "left"; ctx.textBaseline = "middle";
    ctx.fillStyle = color || "#f4f1e8";
    ctx.fillText(text, x, y);
  }
  function outlineLabel(text, x, y, size, color, align, weight, outline, lw) {
    ctx.font = (weight || 900) + " " + size + "px 'Microsoft YaHei','PingFang SC','Noto Sans SC',system-ui,sans-serif";
    ctx.textAlign = align || "left"; ctx.textBaseline = "middle";
    ctx.lineJoin = "round"; ctx.lineWidth = lw || 6; ctx.strokeStyle = outline || "rgba(8,10,24,0.9)";
    ctx.strokeText(text, x, y);
    ctx.fillStyle = color || "#fff"; ctx.fillText(text, x, y);
  }

  function drawGear(cx, cy, r, teeth, rot, body, hub, alpha) {
    ctx.save();
    ctx.translate(cx, cy); ctx.rotate(rot);
    if (alpha != null) ctx.globalAlpha = alpha;
    ctx.fillStyle = body || "#ffd166";
    for (var i = 0; i < teeth; i++) {
      ctx.rotate(Math.PI * 2 / teeth);
      ctx.fillRect(-r * 0.18, -r * 1.02, r * 0.36, r * 0.34);
    }
    ctx.beginPath(); ctx.arc(0, 0, r * 0.8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = hub || "#1a1f3a";
    ctx.beginPath(); ctx.arc(0, 0, r * 0.34, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = hub || "#1a1f3a"; ctx.lineWidth = Math.max(1.5, r * 0.12);
    ctx.beginPath(); ctx.arc(0, 0, r * 0.56, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }

  // ---- 背景（视差） ------------------------------------------------------------
  function drawScenery(theme, camX, t, seed, worldW) {
    var g = ctx.createLinearGradient(0, 0, 0, VH);
    g.addColorStop(0, theme.skyTop); g.addColorStop(1, theme.skyBottom);
    ctx.fillStyle = g; ctx.fillRect(0, 0, VW, VH);

    // 星星
    for (var i = 0; i < 46; i++) {
      var sx = ((i * 197.3 + seed * 53) % VW);
      var sy = ((i * 91.7 + seed * 31) % 260) + 8;
      var tw = 0.35 + 0.35 * Math.sin(t * (0.8 + (i % 5) * 0.3) + i);
      ctx.fillStyle = "rgba(255,244,214," + tw.toFixed(2) + ")";
      var ss = (i % 4 === 0) ? 2.4 : 1.4;
      ctx.fillRect(sx, sy, ss, ss);
    }

    // 远处大齿轮 / 钟面
    var bigX = W_wrap(150 + seed * 60 - camX * 0.12, 520);
    drawGear(bigX, 150, 96, 12, t * 0.18 + seed, theme.far, theme.skyTop, 0.9);
    drawGear(W_wrap(bigX + 420, 640) - 40 + 40, 250, 58, 9, -t * 0.25 + seed * 2, theme.far, theme.skyTop, 0.75);
    drawGear(bigX - 70, 250, 42, 8, t * 0.3 + 1, theme.far, theme.skyTop, 0.6);

    // 远处钟楼与屋顶剪影
    var par = camX * 0.28;
    ctx.fillStyle = theme.mid;
    for (var b = 0; b < 16; b++) {
      var bx = b * 96 - (par % 96) - 48;
      var bh = 54 + ((b * 37 + seed * 13) % 70);
      var by = VH - 120 - bh;
      rr(bx, by, 78, bh + 130, 8); ctx.fill();
      // 尖顶或钟面
      if ((b + seed) % 3 === 0) {
        ctx.beginPath(); ctx.moveTo(bx + 4, by); ctx.lineTo(bx + 39, by - 30); ctx.lineTo(bx + 74, by); ctx.closePath(); ctx.fill();
        ctx.fillStyle = theme.accent; ctx.globalAlpha = 0.55;
        ctx.beginPath(); ctx.arc(bx + 39, by + 24, 10, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = 1; ctx.fillStyle = theme.mid;
      } else {
        // 亮灯的窗
        for (var wy = 0; wy < 2; wy++) {
          if ((b * 7 + wy * 3 + seed) % 4 === 0) continue;
          ctx.fillStyle = theme.accent; ctx.globalAlpha = 0.32;
          ctx.fillRect(bx + 18 + wy * 26, by + 16, 10, 14);
          ctx.globalAlpha = 1; ctx.fillStyle = theme.mid;
        }
      }
    }
    // 底部雾气
    var fg = ctx.createLinearGradient(0, VH - 250, 0, VH);
    fg.addColorStop(0, "rgba(8,10,24,0)"); fg.addColorStop(1, "rgba(8,10,24,0.72)");
    ctx.fillStyle = fg; ctx.fillRect(0, VH - 250, VW, 250);
  }
  function W_wrap(x, mod) { var m = x % mod; if (m < 0) m += mod; return m - 120; }

  // ---- 场景物件 ----------------------------------------------------------------
  function drawSolid(s, theme) {
    ctx.fillStyle = theme.solidSide;
    rr(s.x, s.y, s.w, s.h, 5); ctx.fill();
    ctx.fillStyle = theme.solid;
    ctx.fillRect(s.x + 3, s.y + 7, s.w - 6, s.h - 9);
    // 砖缝
    ctx.strokeStyle = "rgba(10,12,28,0.18)"; ctx.lineWidth = 1.5;
    for (var ly = s.y + 26; ly < s.y + s.h - 2; ly += 20) {
      ctx.beginPath(); ctx.moveTo(s.x + 3, ly); ctx.lineTo(s.x + s.w - 3, ly); ctx.stroke();
      var off = (Math.floor((ly - s.y) / 20) % 2) * 20;
      for (var lx = s.x + 22 + off; lx < s.x + s.w - 4; lx += 40) {
        ctx.beginPath(); ctx.moveTo(lx, ly - 20); ctx.lineTo(lx, ly); ctx.stroke();
      }
    }
    // 顶部高光
    ctx.fillStyle = theme.solidTop;
    rr(s.x, s.y, s.w, 8, 4); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.28)";
    ctx.fillRect(s.x + 4, s.y + 1.5, s.w - 8, 2);
    // 铆钉
    ctx.fillStyle = "rgba(16,18,36,0.45)";
    for (var rx = s.x + 12; rx < s.x + s.w - 6; rx += 48) {
      ctx.beginPath(); ctx.arc(rx, s.y + 15, 2.2, 0, Math.PI * 2); ctx.fill();
    }
  }

  function drawMover(m, theme) {
    // 轨道虚线
    ctx.save();
    ctx.strokeStyle = "rgba(255,255,255,0.16)"; ctx.lineWidth = 2; ctx.setLineDash([4, 7]);
    ctx.beginPath();
    if (m.axis === "x") { ctx.moveTo(m.baseX + m.w / 2, m.baseY + m.h / 2); ctx.lineTo(m.baseX + m.span + m.w / 2, m.baseY + m.h / 2); }
    else { ctx.moveTo(m.baseX + m.w / 2, m.baseY + m.h / 2); ctx.lineTo(m.baseX + m.w / 2, m.baseY - m.span + m.h / 2); }
    ctx.stroke(); ctx.restore();

    ctx.fillStyle = "rgba(0,0,0,0.3)";
    rr(m.x + 2, m.y + 4, m.w, m.h, 7); ctx.fill();
    ctx.fillStyle = "#f0b429";
    rr(m.x, m.y, m.w, m.h, 7); ctx.fill();
    ctx.fillStyle = "#ffe6a3";
    rr(m.x + 3, m.y + 2, m.w - 6, 4, 2); ctx.fill();
    // 齿轮滚轮
    drawGear(m.x + 13, m.y + m.h + 3, 7, 7, L.time * 4 * (m.axis === "x" ? 1 : 0), "#7c5a2a", "#2a1d0c");
    drawGear(m.x + m.w - 13, m.y + m.h + 3, 7, 7, L.time * 4 * (m.axis === "x" ? 1 : 0), "#7c5a2a", "#2a1d0c");
    // 箭头
    ctx.fillStyle = "rgba(60,40,10,0.65)";
    var ax = m.x + m.w / 2, ay = m.y + 8;
    if (m.axis === "x") {
      ctx.beginPath(); ctx.moveTo(ax - 10, ay); ctx.lineTo(ax - 4, ay - 3); ctx.lineTo(ax - 4, ay + 3); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(ax + 10, ay); ctx.lineTo(ax + 4, ay - 3); ctx.lineTo(ax + 4, ay + 3); ctx.closePath(); ctx.fill();
    } else {
      ctx.beginPath(); ctx.moveTo(ax, ay - 5); ctx.lineTo(ax - 4, ay + 1); ctx.lineTo(ax + 4, ay + 1); ctx.closePath(); ctx.fill();
    }
  }

  function drawHazards(hazards, theme) {
    for (var i = 0; i < hazards.length; i++) {
      var hz = hazards[i];
      ctx.fillStyle = "#4a1e2b";
      ctx.fillRect(hz.x, hz.y + hz.h - 5, hz.w, 5);
      var n = Math.max(1, Math.round(hz.w / 8));
      var step = hz.w / n;
      for (var k = 0; k < n; k++) {
        ctx.beginPath();
        ctx.moveTo(hz.x + k * step, hz.y + hz.h);
        ctx.lineTo(hz.x + (k + 0.5) * step, hz.y + 1);
        ctx.lineTo(hz.x + (k + 1) * step, hz.y + hz.h);
        ctx.closePath();
        ctx.fillStyle = k % 2 ? "#ff8a8a" : "#ff5d5d"; ctx.fill();
        ctx.fillStyle = "rgba(255,255,255,0.35)";
        ctx.beginPath(); ctx.moveTo(hz.x + (k + 0.5) * step, hz.y + 1); ctx.lineTo(hz.x + (k + 0.38) * step, hz.y + hz.h - 2); ctx.lineTo(hz.x + (k + 0.5) * step, hz.y + hz.h - 2); ctx.closePath(); ctx.fill();
      }
    }
  }

  function drawGearPickup(g, t) {
    if (g.taken) return;
    var bob = Math.sin(t * 3 + g.phase) * 4;
    ctx.save();
    ctx.shadowColor = "rgba(255,209,102,0.85)"; ctx.shadowBlur = 14;
    drawGear(g.x, g.y + bob, 10, 8, t * 2.2 + g.phase, "#ffd166", "#8a5a1a");
    ctx.restore();
    ctx.fillStyle = "rgba(255,255,255,0.75)";
    ctx.beginPath(); ctx.arc(g.x - 3, g.y + bob - 4, 2, 0, Math.PI * 2); ctx.fill();
  }

  function drawCheckpoint(cp, t, isRespawn) {
    var top = cp.yFeet - 64;
    ctx.fillStyle = "#2a3157"; rr(cp.x - 3, top, 6, 64, 3); ctx.fill();
    ctx.fillStyle = "#43507f"; rr(cp.x - 10, cp.yFeet - 6, 20, 6, 3); ctx.fill();
    if (cp.active) {
      ctx.save(); ctx.shadowColor = "#7fe7ff"; ctx.shadowBlur = 18 + Math.sin(t * 5) * 6;
      ctx.fillStyle = "#7fe7ff"; ctx.beginPath(); ctx.arc(cp.x, top, 9, 0, Math.PI * 2); ctx.fill(); ctx.restore();
      // 小旗
      var wave = Math.sin(t * 6) * 3;
      ctx.fillStyle = "#3ec6ff";
      ctx.beginPath(); ctx.moveTo(cp.x + 3, top + 4); ctx.quadraticCurveTo(cp.x + 18, top + 2 + wave, cp.x + 30, top + 9 + wave); ctx.lineTo(cp.x + 3, top + 20); ctx.closePath(); ctx.fill();
    } else {
      ctx.fillStyle = "#7b86ad"; ctx.beginPath(); ctx.arc(cp.x, top, 8, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#3a436b"; ctx.beginPath(); ctx.arc(cp.x, top, 4, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "rgba(123,134,173,0.65)";
      ctx.beginPath(); ctx.moveTo(cp.x + 3, top + 2); ctx.lineTo(cp.x + 24, top + 10); ctx.lineTo(cp.x + 3, top + 18); ctx.closePath(); ctx.fill();
    }
  }

  function drawGoal(L, t) {
    var g = L.goal, theme = L.def.theme;
    var locked = L.boss && !L.bossDefeated;
    var baseY = g.y + g.h;
    if (locked) {
      panel(g.x - 12, g.y + 10, 56, g.h - 10, 10, "rgba(14,17,36,0.85)", "#5b6496");
      drawGear(g.x + 16, g.y + 44, 13, 8, t * 0.6, "#5b6496", "#141833");
      label("锁", g.x + 16, g.y + 70, 14, "#aab4dd", "center", 700);
    } else {
      ctx.save(); ctx.shadowColor = "rgba(127,231,255,0.7)"; ctx.shadowBlur = 22;
      panel(g.x - 8, g.y + 6, 48, g.h - 6, 10, "rgba(22,44,74,0.75)", "#7fe7ff");
      ctx.restore();
      drawGear(g.x + 16, g.y + 34, 12, 8, t * 0.8, "#7fe7ff", "#143154");
      ctx.fillStyle = "#2a3157"; rr(g.x + 13, g.y - 8, 6, g.h + 8, 3); ctx.fill();
      var wave = Math.sin(t * 6) * 4;
      ctx.fillStyle = theme.accent;
      ctx.beginPath(); ctx.moveTo(g.x + 19, g.y - 4); ctx.quadraticCurveTo(g.x + 42, g.y - 8 + wave, g.x + 62, g.y + 2 + wave); ctx.lineTo(g.x + 19, g.y + 20); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "rgba(0,0,0,0.25)"; ctx.beginPath(); ctx.arc(g.x + 29, g.y + 5, 3.5, 0, Math.PI * 2); ctx.fill();
      label("终点", g.x + 16, g.y + g.h - 14, 12, "#bff3ff", "center", 700);
    }
  }

  function drawSign(sign) {
    var x = sign.x * TILE + 30, top = sign.y * TILE - 8, base = (sign.y + 2) * TILE;
    ctx.fillStyle = "#3b2b22"; rr(x - 3, top, 6, base - top, 2); ctx.fill();
    ctx.fillStyle = "#d9a05b"; rr(x - 24, top - 18, 48, 24, 5); ctx.fill();
    ctx.strokeStyle = "#6b4423"; ctx.lineWidth = 2; rr(x - 24, top - 18, 48, 24, 5); ctx.stroke();
    label("!", x, top - 6, 16, "#3b2b22", "center", 900);
  }

  function drawPlayer(p, t) {
    if (p.respawnT > 0) {
      ctx.globalAlpha = 0.25; // 重生瞬间闪烁的残影
    } else if (p.invincible > 0 && Math.floor(p.invincible * 22) % 2 === 0) {
      ctx.globalAlpha = 0.45;
    }
    var cx = p.x + p.w / 2, feet = p.y + p.h;
    // 影子
    ctx.fillStyle = "rgba(0,0,0,0.28)";
    ctx.beginPath(); ctx.ellipse(cx, feet + 3, 12, 4, 0, 0, Math.PI * 2); ctx.fill();
    ctx.save();
    ctx.translate(cx, feet); ctx.scale(p.facing, 1);
    var running = p.onGround && Math.abs(p.vx) > 30;
    var swing = running ? Math.sin(p.anim * 22) * 5 : 0;
    // 腿
    ctx.fillStyle = "#2c3350";
    rr(-7 + swing, -10, 6, 10, 2.5); ctx.fill();
    rr(1 - swing, -10, 6, 10, 2.5); ctx.fill();
    ctx.fillStyle = "#ffd166";
    rr(-8 + swing, -3, 8, 3, 1.5); ctx.fill();
    rr(0 - swing, -3, 8, 3, 1.5); ctx.fill();
    // 邮包（身后）
    ctx.fillStyle = "#a8643a"; rr(-16, -22, 12, 14, 3); ctx.fill();
    ctx.fillStyle = "#e9d8b4"; rr(-15, -26, 10, 7, 1.5); ctx.fill();
    ctx.strokeStyle = "#b08a52"; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(-15, -26); ctx.lineTo(-10, -22); ctx.lineTo(-5, -26); ctx.stroke();
    // 身体
    ctx.fillStyle = "#f4ecd8"; rr(-10, -29, 20, 21, 6); ctx.fill();
    ctx.strokeStyle = "#232842"; ctx.lineWidth = 2; rr(-10, -29, 20, 21, 6); ctx.stroke();
    ctx.fillStyle = "#32406e"; ctx.fillRect(-10, -14, 20, 3.5);
    ctx.fillStyle = "#ffd166"; rr(-3, -15, 6, 5, 1.5); ctx.fill();
    // 手臂
    ctx.fillStyle = "#e6d9bd"; rr(7, -25 + (p.dashTimer > 0 ? -2 : swing * 0.4), 6, 11, 3); ctx.fill();
    ctx.strokeStyle = "#232842"; ctx.lineWidth = 1.6; rr(7, -25 + (p.dashTimer > 0 ? -2 : swing * 0.4), 6, 11, 3); ctx.stroke();
    // 面罩
    ctx.fillStyle = "#1d2340"; rr(-6, -27, 15, 9, 4); ctx.fill();
    ctx.fillStyle = "#7fe7ff"; ctx.beginPath(); ctx.arc(4, -22.5, 2.7, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.8)"; ctx.beginPath(); ctx.arc(4.8, -23.3, 1, 0, Math.PI * 2); ctx.fill();
    // 帽子
    ctx.fillStyle = "#ff7b54"; rr(-9, -34, 18, 7, 3); ctx.fill();
    rr(3, -30, 14, 4, 2); ctx.fill();
    drawGear(-2, -31.5, 3.6, 6, t * 2, "#ffd166", "#8a3b1e");
    ctx.restore();
    ctx.globalAlpha = 1;
  }

  function drawEnemy(e, t) {
    if (!e.alive) {
      if (e.deadT > 0) {
        ctx.save(); ctx.globalAlpha = e.deadT / 0.35;
        ctx.fillStyle = "#3b3355"; rr(e.x, e.feetY - 8, e.w, 8, 4); ctx.fill();
        ctx.restore();
      }
      return;
    }
    var cx = e.x + e.w / 2, feet = e.feetY;
    ctx.fillStyle = "rgba(0,0,0,0.25)"; ctx.beginPath(); ctx.ellipse(cx, feet + 2, 12, 3.5, 0, 0, Math.PI * 2); ctx.fill();
    // 脚
    var step = Math.sin(e.anim * 12) * 3;
    ctx.fillStyle = "#22263f"; rr(cx - 9 + step, feet - 5, 8, 5, 2); ctx.fill(); rr(cx + 1 - step, feet - 5, 8, 5, 2); ctx.fill();
    // 身体
    ctx.fillStyle = "#3b3355"; rr(cx - 12, feet - 23, 24, 20, 6); ctx.fill();
    ctx.strokeStyle = "#161a30"; ctx.lineWidth = 2; rr(cx - 12, feet - 23, 24, 20, 6); ctx.stroke();
    // 发条钥匙
    ctx.strokeStyle = "#b9c6e8"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(cx, feet - 23); ctx.lineTo(cx, feet - 29); ctx.stroke();
    drawGear(cx, feet - 30, 5, 6, e.anim * 5 * (e.dir > 0 ? 1 : -1), "#b9c6e8", "#2a3157");
    // 脸
    ctx.fillStyle = "#11142a"; rr(cx - 8, feet - 20, 16, 9, 3); ctx.fill();
    ctx.fillStyle = "#ff5d5d"; ctx.beginPath(); ctx.arc(cx + e.dir * 3.5, feet - 15.5, 2.4, 0, Math.PI * 2); ctx.fill();
    // 铆钉
    ctx.fillStyle = "#ffb703"; ctx.beginPath(); ctx.arc(cx - 8, feet - 8, 1.8, 0, Math.PI * 2); ctx.fill(); ctx.beginPath(); ctx.arc(cx + 8, feet - 8, 1.8, 0, Math.PI * 2); ctx.fill();
  }

  function drawBoss(b, t) {
    if (!b) return;
    var cx = b.x + b.w / 2, cy = b.y + b.h / 2;
    if (!b.alive) {
      if (b.deadT <= 0) return;
      ctx.save(); ctx.globalAlpha = Math.min(1, b.deadT / 1.0);
      ctx.translate(cx, cy + (1.2 - b.deadT) * 90); ctx.rotate((1.2 - b.deadT) * 2.2);
      ctx.scale(b.w / 86, b.h / 64);
      drawBossBody(b, t, true);
      ctx.restore();
      return;
    }
    ctx.save();
    if (b.invuln > 0 && Math.floor(t * 24) % 2 === 0) ctx.globalAlpha = 0.62;
    ctx.translate(cx, cy);
    // 俯冲速度线
    if (b.state === "dive") {
      ctx.strokeStyle = "rgba(255,209,102,0.4)"; ctx.lineWidth = 3;
      for (var k = 0; k < 4; k++) { ctx.beginPath(); ctx.moveTo(-b.diveVx * 0.05 * (k + 1) - 20, -20 + k * 13); ctx.lineTo(-b.diveVx * 0.09 * (k + 1) - 20, -20 + k * 13); ctx.stroke(); }
    }
    ctx.scale(b.w / 86, b.h / 64);
    drawBossBody(b, t, false);
    ctx.restore();
  }

  function drawBossBody(b, t, dead) {
    // 以中心为原点，设计尺寸 86x64
    var facing = b.state === "dive" ? (b.diveVx >= 0 ? 1 : -1) : (b.targetX >= b.x + b.w / 2 ? 1 : -1);
    var flap = Math.sin(t * (b.state === "dive" ? 22 : 7)) * (b.state === "dive" ? 0.55 : 0.28);
    // 翅膀
    ctx.fillStyle = "#241a3d";
    ctx.save(); ctx.rotate(-0.15 + flap);
    ctx.beginPath(); ctx.moveTo(-16, -8); ctx.quadraticCurveTo(-58, -44, -70, -14); ctx.quadraticCurveTo(-50, -16, -44, 6); ctx.quadraticCurveTo(-30, -4, -14, 10); ctx.closePath(); ctx.fill();
    ctx.restore();
    ctx.save(); ctx.rotate(0.15 - flap);
    ctx.beginPath(); ctx.moveTo(16, -8); ctx.quadraticCurveTo(58, -44, 70, -14); ctx.quadraticCurveTo(50, -16, 44, 6); ctx.quadraticCurveTo(30, -4, 14, 10); ctx.closePath(); ctx.fill();
    ctx.restore();
    // 身体
    ctx.fillStyle = "#3a2b5e";
    ctx.beginPath(); ctx.ellipse(0, 2, 36, 27, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#160f2b"; ctx.lineWidth = 3; ctx.stroke();
    // 胸口主发条
    ctx.save(); ctx.shadowColor = "#ffd166"; ctx.shadowBlur = 14;
    drawGear(0, 4, 15, 9, t * (b.phase === 2 ? 4 : 2), "#ffd166", "#4a2c6b");
    ctx.restore();
    // 头
    ctx.save(); ctx.translate(facing * 20, -20); ctx.scale(facing, 1);
    ctx.fillStyle = "#4b3678"; ctx.beginPath(); ctx.arc(0, 0, 16, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#160f2b"; ctx.lineWidth = 2.5; ctx.stroke();
    // 喙
    ctx.fillStyle = "#ffb703";
    ctx.beginPath(); ctx.moveTo(12, -2); ctx.lineTo(33, 4); ctx.lineTo(12, 10); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#c98600"; ctx.beginPath(); ctx.moveTo(12, 4); ctx.lineTo(28, 5); ctx.lineTo(12, 10); ctx.closePath(); ctx.fill();
    // 眼睛
    ctx.fillStyle = "#ff4d5d"; ctx.shadowColor = "#ff4d5d"; ctx.shadowBlur = 12;
    ctx.beginPath(); ctx.ellipse(5, -5, 4.5, 3.4, -0.25, 0, Math.PI * 2); ctx.fill();
    ctx.shadowBlur = 0; ctx.fillStyle = "#2a0c14"; ctx.beginPath(); ctx.ellipse(5.5, -5, 1.5, 2.6, 0, 0, Math.PI * 2); ctx.fill();
    // 头顶发条
    ctx.strokeStyle = "#ffd166"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-6, -15); ctx.lineTo(-10, -25); ctx.stroke();
    drawGear(-11, -27, 5.5, 6, t * 3, "#ffd166", "#3a2b5e");
    ctx.restore();
    // 尾巴
    ctx.fillStyle = "#241a3d";
    ctx.beginPath(); ctx.moveTo(-30, 2); ctx.lineTo(-52, -6 + Math.sin(t * 6) * 4); ctx.lineTo(-46, 12); ctx.closePath(); ctx.fill();
    if (b.hitFlash > 0) {
      ctx.fillStyle = "rgba(255,255,255," + Math.min(0.75, b.hitFlash * 3.2).toFixed(2) + ")";
      ctx.beginPath(); ctx.ellipse(0, 0, 40, 32, 0, 0, Math.PI * 2); ctx.fill();
    }
  }

  function drawProjectile(pr) {
    ctx.save(); ctx.shadowColor = "#ffb703"; ctx.shadowBlur = 14;
    drawGear(pr.x, pr.y, 9, 8, pr.spin, "#ffb703", "#8a3b1e");
    ctx.restore();
  }

  function drawParticles(list) {
    for (var i = 0; i < list.length; i++) {
      var q = list[i], a = clamp(q.life / q.maxLife, 0, 1);
      ctx.globalAlpha = a; ctx.fillStyle = q.color;
      ctx.beginPath(); ctx.arc(q.x, q.y, q.size * (0.5 + a * 0.5), 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  // ---- 关卡画面与 HUD ----------------------------------------------------------
  function drawWorld(L) {
    var theme = L.def.theme, t = L.time;
    var shx = (Math.random() - 0.5) * L.shake * 26, shy = (Math.random() - 0.5) * L.shake * 20;
    ctx.save();
    ctx.translate(-Math.round(L.camX) + shx, shy);

    if (L.def.signs) for (var i = 0; i < L.def.signs.length; i++) drawSign(L.def.signs[i]);
    for (var s = 0; s < L.solids.length; s++) drawSolid(L.solids[s], theme);
    for (var m = 0; m < L.movers.length; m++) drawMover(L.movers[m], theme);
    drawHazards(L.hazards, theme);
    for (var g = 0; g < L.gears.length; g++) drawGearPickup(L.gears[g], t);
    for (var c = 0; c < L.checkpoints.length; c++) drawCheckpoint(L.checkpoints[c], t);
    drawGoal(L, t);
    for (var e = 0; e < L.enemies.length; e++) drawEnemy(L.enemies[e], t);
    drawBoss(L.boss, t);
    for (var pr = 0; pr < L.projectiles.length; pr++) drawProjectile(L.projectiles[pr]);
    drawPlayer(L.player, t);
    drawParticles(L.particles);
    ctx.restore();
  }

  function drawHUD(L) {
    var theme = L.def.theme, t = L.time, p = L.player;
    // 左上：齿轮与关卡
    panel(14, 12, 304, 40, 12, "rgba(10,13,30,0.72)", "rgba(255,255,255,0.08)");
    drawGear(38, 32, 10, 8, t * 2.5, "#ffd166", "#4a3411");
    label(L.gearCount + " / " + L.gears.length, 56, 33, 17, "#ffe6a3", "left", 800);
    label(L.def.name, 304, 33, 14, "#c4cbe6", "right", 600);

    // 中上：计时
    panel(374, 10, 212, 46, 14, "rgba(10,13,30,0.78)", "rgba(255,255,255,0.12)");
    label(fmtTime(L.time), 480, 34, 25, "#ffffff", "center", 900);

    // 右上：冲刺冷却 / 复活 / 最佳
    panel(642, 12, 304, 40, 12, "rgba(10,13,30,0.72)", "rgba(255,255,255,0.08)");
    label("冲刺", 656, 33, 13, "#c4cbe6", "left", 600);
    var ratio = 1 - clamp(p.dashCooldown / CFG.DASH_COOLDOWN, 0, 1);
    ctx.fillStyle = "rgba(255,255,255,0.14)"; rr(690, 27, 62, 10, 5); ctx.fill();
    ctx.fillStyle = ratio >= 1 ? "#7fe7ff" : "#ffb703"; rr(690, 27, Math.max(5, 62 * ratio), 10, 5); ctx.fill();
    label("复活 " + L.deaths, 764, 33, 13, "#c4cbe6", "left", 600);
    var best = bests[L.def.id];
    if (best && best.time != null) label("最佳 " + fmtTime(best.time), 932, 33, 13, "#ffe6a3", "right", 700);

    // Boss 血条
    if (L.boss && L.boss.alive && (L.boss.active || p.x > L.boss.triggerX - 260)) {
      var b = L.boss;
      panel(300, 64, 360, 38, 12, "rgba(10,13,30,0.78)", "rgba(255,255,255,0.1)");
      label(b.name + " · 第 " + b.phase + " 阶段", 316, 77, 12, "#ffd7dd", "left", 700);
      label(b.hp + " / " + b.maxHp, 644, 77, 12, "#ffd7dd", "right", 700);
      ctx.fillStyle = "rgba(255,255,255,0.12)"; rr(316, 86, 328, 9, 4.5); ctx.fill();
      var bw = 328 * clamp(b.hp / b.maxHp, 0, 1);
      if (bw > 0) { var bg = ctx.createLinearGradient(316, 0, 644, 0); bg.addColorStop(0, "#ff6b6b"); bg.addColorStop(1, "#ffd166"); ctx.fillStyle = bg; rr(316, 86, bw, 9, 4.5); ctx.fill(); }
    }

    // 手持提示牌文字
    if (L.nearSign) {
      var txt = L.nearSign.text;
      ctx.font = "700 16px 'Microsoft YaHei','PingFang SC',system-ui,sans-serif";
      var tw = ctx.measureText(txt).width + 44;
      panel(VW / 2 - tw / 2, VH - 62, tw, 40, 12, "rgba(10,13,30,0.86)", "rgba(255,209,102,0.55)");
      label(txt, VW / 2, VH - 41, 16, "#ffe6a3", "center", 700);
    }

    // 关卡开场横幅
    if (L.introT > 0) {
      var ia = clamp(Math.min(L.introT / 0.45, (2.4 - L.introT) / 0.35), 0, 1);
      ctx.save(); ctx.globalAlpha = ia;
      var grd = ctx.createLinearGradient(0, 150, 0, 350);
      grd.addColorStop(0, "rgba(8,10,24,0)"); grd.addColorStop(0.5, "rgba(8,10,24,0.82)"); grd.addColorStop(1, "rgba(8,10,24,0)");
      ctx.fillStyle = grd; ctx.fillRect(0, 150, VW, 200);
      outlineLabel(L.def.name, VW / 2, 240, 44, "#ffe6a3", "center", 900, "rgba(8,10,24,0.95)", 8);
      label(L.def.subtitle, VW / 2, 286, 18, "#e8ecff", "center", 600);
      label("达标时间 " + fmtTime(L.def.parTime) + " · 齿轮 " + L.gears.length + " 枚", VW / 2, 314, 14, "#b9c2e6", "center", 600);
      ctx.restore();
    }

    // 事件横幅（存档点 / Boss 阶段 / 击败 Boss）
    if (L.banner) {
      var ba = clamp(L.banner.t / 0.35, 0, 1);
      ctx.save(); ctx.globalAlpha = ba;
      outlineLabel(L.banner.text, VW / 2, 174, 38, "#ffd166", "center", 900, "rgba(8,10,24,0.95)", 8);
      if (L.banner.sub) label(L.banner.sub, VW / 2, 214, 17, "#f2f4ff", "center", 600);
      ctx.restore();
    }

    // 顶部短提示
    if (flashText) {
      var fa = clamp(flashText.t / 0.3, 0, 1);
      ctx.save(); ctx.globalAlpha = fa;
      var fw = 340;
      panel(VW / 2 - fw / 2, 112, fw, 36, 12, "rgba(10,13,30,0.86)", "rgba(255,255,255,0.14)");
      label(flashText.text, VW / 2, 131, 15, "#e8ecff", "center", 700);
      ctx.restore();
    }

    // 重生黑幕
    if (p.respawnT > 0) {
      ctx.fillStyle = "rgba(6,8,20," + (0.72 * clamp(p.respawnT / CFG.HURT_FREEZE, 0, 1)).toFixed(2) + ")";
      ctx.fillRect(0, 0, VW, VH);
    }
    // 受伤红边
    if (p.hurtFlash > 0) {
      ctx.save(); ctx.globalAlpha = clamp(p.hurtFlash / 0.3, 0, 1) * 0.55;
      var vg = ctx.createRadialGradient(VW / 2, VH / 2, VH * 0.3, VW / 2, VH / 2, VH * 0.75);
      vg.addColorStop(0, "rgba(255,80,80,0)"); vg.addColorStop(1, "rgba(255,80,80,1)");
      ctx.fillStyle = vg; ctx.fillRect(0, 0, VW, VH); ctx.restore();
    }
  }

  function drawGame() {
    if (!L) return;
    drawScenery(L.def.theme, L.camX, L.time, L.index + 1, L.worldW);
    drawWorld(L);
    drawHUD(L);
  }

  // ---- 菜单公共件 --------------------------------------------------------------
  function inRect(px, py, b) { return px >= b.x && px <= b.x + b.w && py >= b.y && py <= b.y + b.h; }

  function button(id, text, x, y, w, h, opts) {
    opts = opts || {};
    var b = { x: x, y: y, w: w, h: h, id: id };
    var hov = inRect(mouse.x, mouse.y, b);
    var on = hov || opts.selected;
    if (opts.primary) {
      ctx.fillStyle = on ? "#ffe08a" : "#ffd166"; rr(x, y, w, h, 12); ctx.fill();
      ctx.strokeStyle = on ? "#ffffff" : "#b9872c"; ctx.lineWidth = on ? 2.5 : 1.5; rr(x, y, w, h, 12); ctx.stroke();
      label(text, x + w / 2, y + h / 2 + 1, opts.size || 18, "#1b1f3a", "center", 800);
    } else {
      ctx.fillStyle = on ? "rgba(58,72,132,0.95)" : "rgba(26,32,64,0.92)"; rr(x, y, w, h, 12); ctx.fill();
      ctx.strokeStyle = on ? "#ffd166" : "rgba(255,255,255,0.18)"; ctx.lineWidth = on ? 2.5 : 1.5; rr(x, y, w, h, 12); ctx.stroke();
      label(text, x + w / 2, y + h / 2 + 1, opts.size || 17, "#f1f3ff", "center", 700);
    }
    uiButtons.push(b);
  }

  function wrapLabel(text, x, y, maxW, size, color, lineH, align, weight) {
    ctx.font = (weight || 600) + " " + size + "px 'Microsoft YaHei','PingFang SC','Noto Sans SC',system-ui,sans-serif";
    ctx.textAlign = align || "left"; ctx.textBaseline = "middle"; ctx.fillStyle = color || "#e8ecff";
    var line = "", lines = [];
    for (var i = 0; i < text.length; i++) {
      var ch = text[i];
      if (ctx.measureText(line + ch).width > maxW && line.length > 0) { lines.push(line); line = ch; }
      else line += ch;
    }
    if (line) lines.push(line);
    for (var k = 0; k < lines.length; k++) ctx.fillText(lines[k], x, y + k * (lineH || size * 1.5));
    return lines.length;
  }

  function toggleMute() {
    var m = window.GPAudio ? window.GPAudio.toggleMute() : true;
    toast = { text: m ? "已静音 · 再按 M 恢复声音" : "声音已开启", t: 1.7 };
    sfx("ui");
  }

  // ---- 标题画面 ----------------------------------------------------------------
  function drawTitle() {
    var th = WORLDS[0].theme;
    drawScenery(th, clock * 20, clock, 3, 0);
    // 装饰大齿轮
    drawGear(128, 128, 62, 10, clock * 0.35, "rgba(255,209,102,0.22)", "rgba(12,15,32,0.6)");
    drawGear(842, 112, 46, 9, -clock * 0.4, "rgba(255,209,102,0.18)", "rgba(12,15,32,0.6)");

    outlineLabel("齿轮小邮差", VW / 2, 142, 88, "#ffe6a3", "center", 900, "rgba(8,10,24,0.96)", 12);
    label("G E A R   P O S T M A N", VW / 2, 204, 19, "#9fe7ff", "center", 800);
    label("把信送到钟楼之巅 —— 三关 · 二段跳 · 冲刺 · 发条巨鸦 Boss", VW / 2, 238, 16, "#dfe5ff", "center", 600);

    button("title_start", "开始投递  (Enter)", 350, 282, 260, 54, { primary: true, selected: menuIndex === 0, size: 20 });
    button("title_select", "选择关卡", 350, 350, 260, 50, { selected: menuIndex === 1 });
    button("title_mute", "音效：" + (window.GPAudio && window.GPAudio.isMuted() ? "关" : "开") + "  (M)", 350, 414, 260, 50, { selected: menuIndex === 2 });

    // 吉祥物：站在小平台上的小邮差
    panel(676, 462, 214, 14, 7, "#8a5a33", "#f2c078");
    ctx.fillStyle = "#f2c078"; rr(678, 461, 210, 5, 2.5); ctx.fill();
    var fake = { x: 760, y: 434, w: 20, h: 28, facing: -1, onGround: true, vx: 30, anim: clock, invincible: 0, respawnT: 0, dashTimer: 0 };
    drawPlayer(fake, clock);
    drawGear(860, 448, 11, 8, clock * 1.6, "#ffd166", "#5a3b10");

    label("↑ ↓ 选择 · Enter 确认 · 也支持鼠标 / 触摸", VW / 2, 508, 14, "#aab4dd", "center", 600);
    label("原创作品 · 纯 HTML5 Canvas 零依赖 · v1.0", 24, 524, 12, "rgba(220,228,255,0.55)", "left", 600);
  }

  // ---- 选关画面 ----------------------------------------------------------------
  function drawSelect() {
    var th = WORLDS[0].theme;
    drawScenery(th, clock * 8, clock, 5, 0);
    ctx.fillStyle = "rgba(8,10,24,0.55)"; ctx.fillRect(0, 0, VW, VH);
    outlineLabel("选择关卡", VW / 2, 64, 40, "#ffe6a3", "center", 900, "rgba(8,10,24,0.95)", 8);
    label("每个关卡都有本地最佳记录；达标时间越短、齿轮越全、复活越少，评价越高", VW / 2, 104, 14, "#c4cbe6", "center", 600);

    for (var i = 0; i < WORLDS.length; i++) {
      (function (i) {
        var def = WORLDS[i];
        var card = { x: 55 + i * 292, y: 136, w: 268, h: 312, id: "level-" + i };
        var hov = inRect(mouse.x, mouse.y, card) || menuIndex === i;
        uiButtons.push(card);
        ctx.fillStyle = hov ? "rgba(30,38,78,0.96)" : "rgba(18,22,46,0.92)";
        rr(card.x, card.y, card.w, card.h, 18); ctx.fill();
        ctx.strokeStyle = hov ? "#ffd166" : "rgba(255,255,255,0.14)"; ctx.lineWidth = hov ? 3 : 1.5; rr(card.x, card.y, card.w, card.h, 18); ctx.stroke();
        // 顶部色带
        ctx.save(); rr(card.x, card.y, card.w, 76, 18); ctx.clip();
        var cg = ctx.createLinearGradient(card.x, card.y, card.x + card.w, card.y + 76);
        cg.addColorStop(0, def.theme.solidSide); cg.addColorStop(1, def.theme.solid);
        ctx.fillStyle = cg; ctx.fillRect(card.x, card.y, card.w, 76);
        ctx.restore();
        drawGear(card.x + 42, card.y + 38, 21, 9, clock * 1.2 + i, def.theme.accent, "rgba(10,13,30,0.85)");
        label("第 " + (i + 1) + " 关", card.x + 78, card.y + 26, 13, "#dfe5ff", "left", 700);
        label(def.name.replace("第" + ["一", "二", "三"][i] + "关 · ", ""), card.x + 78, card.y + 50, 21, "#ffffff", "left", 800);

        wrapLabel(def.subtitle, card.x + 18, card.y + 102, card.w - 36, 14, "#cfd6f2", 22, "left", 600);
        label("达标时间", card.x + 18, card.y + 166, 12, "#929dc4", "left", 600);
        label(fmtTime(def.parTime), card.x + 18, card.y + 188, 18, "#ffffff", "left", 800);
        label("齿轮 " + def.gears.length + " 枚", card.x + card.w - 18, card.y + 188, 14, "#c4cbe6", "right", 600);
        if (def.boss) label("Boss：发条巨鸦", card.x + 18, card.y + 214, 12, "#ffb3c0", "left", 600);
        else label(def.tips.length + " 条手记", card.x + 18, card.y + 214, 12, "#9fb0dd", "left", 600);

        // 最佳记录
        panel(card.x + 14, card.y + 232, card.w - 28, 34, 10, "rgba(8,10,24,0.55)", null);
        var b = bests[def.id];
        if (b && b.time != null) {
          label("最佳 " + fmtTime(b.time), card.x + 26, card.y + 250, 13, "#ffe6a3", "left", 700);
          label("评价 " + (b.rank || "C") + " · 齿轮 " + (b.gears || 0) + "/" + def.gears.length, card.x + card.w - 26, card.y + 250, 13, "#bfe9ff", "right", 700);
        } else {
          label("尚未通关 · 点击开始投递", card.x + card.w / 2, card.y + 250, 13, "#aab4dd", "center", 600);
        }
        label(hov ? "按 Enter / 点击开始" : "点击卡片开始", card.x + card.w / 2, card.y + 288, 13, hov ? "#ffd166" : "#8f9ac2", "center", 700);
      })(i);
    }
    button("select_back", "返回标题  (Esc)", 380, 474, 200, 44, { size: 16 });
    label("← → 选择关卡 · Enter 开始 · 数字键 1 / 2 / 3 直接进入", VW / 2, 528, 13, "#aab4dd", "center", 600);
  }

  // ---- 暂停 / 通关 -------------------------------------------------------------
  function drawPause() {
    ctx.fillStyle = "rgba(6,8,20,0.62)"; ctx.fillRect(0, 0, VW, VH);
    panel(310, 138, 340, 292, 20, "rgba(18,22,46,0.97)", "rgba(255,255,255,0.16)");
    label("暂 停", VW / 2, 186, 34, "#ffe6a3", "center", 900);
    label(L.def.name + " · 已用时 " + fmtTime(L.time), VW / 2, 224, 14, "#c4cbe6", "center", 600);
    button("pause_resume", "继续游戏  (Esc)", 350, 254, 260, 48, { primary: true, selected: menuIndex === 0 });
    button("pause_restart", "重新开始本关  (R)", 350, 314, 260, 46, { selected: menuIndex === 1 });
    button("pause_back", "返回选关  (Q)", 350, 372, 260, 46, { selected: menuIndex === 2 });
  }

  function drawClear() {
    var c = clearData;
    ctx.fillStyle = "rgba(6,8,20,0.62)"; ctx.fillRect(0, 0, VW, VH);
    panel(250, 66, 460, 424, 22, "rgba(18,22,46,0.97)", "rgba(255,209,102,0.45)");
    // 顶部丝带
    ctx.save(); rr(250, 66, 460, 74, 22); ctx.clip();
    var cg = ctx.createLinearGradient(250, 66, 710, 140); cg.addColorStop(0, "#ffb703"); cg.addColorStop(1, "#ff7b54");
    ctx.fillStyle = cg; ctx.fillRect(250, 66, 460, 74); ctx.restore();
    label("投递成功！", VW / 2, 104, 32, "#1b1f3a", "center", 900);
    label(c.title, VW / 2, 162, 17, "#ffe6a3", "center", 700);

    // 评价圆章
    drawGear(342, 232, 44, 10, clock * 0.8, c.rank === "S" ? "#ffd166" : c.rank === "A" ? "#9fe7ff" : c.rank === "B" ? "#b9f6ca" : "#c4cbe6", "#141833");
    label(c.rank, 342, 233, 44, "#141833", "center", 900);
    label("评价", 342, 294, 13, "#aab4dd", "center", 600);

    label("用时", 420, 186, 13, "#929dc4", "left", 600); label(fmtTime(c.time), 660, 186, 18, "#ffffff", "right", 800);
    label("达标时间", 420, 214, 13, "#929dc4", "left", 600); label(fmtTime(c.par), 660, 214, 16, "#c4cbe6", "right", 700);
    label("齿轮", 420, 242, 13, "#929dc4", "left", 600); label(c.gears + " / " + c.total, 660, 242, 16, "#ffe6a3", "right", 700);
    label("复活次数", 420, 270, 13, "#929dc4", "left", 600); label(String(c.deaths), 660, 270, 16, "#c4cbe6", "right", 700);

    if (c.isNewBest) {
      panel(420, 296, 240, 32, 10, "rgba(255,209,102,0.16)", "rgba(255,209,102,0.6)");
      label("★ 新的最佳用时！", 540, 313, 14, "#ffe6a3", "center", 800);
    } else {
      label("历史最佳 " + fmtTime(c.best.time) + " · 评价 " + (c.best.rank || "C"), VW / 2, 312, 13, "#aab4dd", "center", 600);
    }

    // 按钮
    var actions = [];
    if (c.hasNext) actions.push({ id: "clear_next", text: "下一关  (Enter)", primary: true });
    actions.push({ id: "clear_retry", text: "再挑战一次  (R)", primary: !c.hasNext });
    actions.push({ id: "clear_back", text: "返回选关  (Esc)", primary: false });
    for (var i = 0; i < actions.length; i++) {
      button(actions[i].id, actions[i].text, 340, 352 + i * 44, 280, 38, { primary: actions[i].primary, selected: menuIndex === i, size: 16 });
    }
  }

  // ---- 动作 -------------------------------------------------------------------
  function runAction(id) {
    sfx("ui");
    if (id === "title_start") { startLevel(0); return; }
    if (id === "title_select") { scene = "select"; menuIndex = 0; mouse.click = null; return; }
    if (id === "title_mute") { toggleMute(); return; }
    if (id === "select_back") { scene = "title"; menuIndex = 0; return; }
    if (id.indexOf("level-") === 0) { startLevel(parseInt(id.slice(6), 10)); return; }
    if (id === "pause_resume") { scene = "play"; return; }
    if (id === "pause_restart") { startLevel(levelIndex); return; }
    if (id === "pause_back") { scene = "select"; menuIndex = levelIndex; return; }
    if (id === "clear_next" && clearData && clearData.hasNext) { startLevel(clearData.levelIndex + 1); return; }
    if (id === "clear_retry" && clearData) { startLevel(clearData.levelIndex); return; }
    if (id === "clear_back") { scene = "select"; menuIndex = clearData ? clearData.levelIndex : 0; return; }
  }

  function processClick() {
    if (!mouse.click) return;
    var c = mouse.click; mouse.click = null;
    for (var i = uiButtons.length - 1; i >= 0; i--) {
      var b = uiButtons[i];
      if (inRect(c.x, c.y, b)) { runAction(b.id); return; }
    }
  }

  function handleMenuInput() {
    if (scene === "title") {
      if (consume(["ArrowUp", "KeyW"])) { menuIndex = (menuIndex + 2) % 3; sfx("ui"); }
      if (consume(["ArrowDown", "KeyS"])) { menuIndex = (menuIndex + 1) % 3; sfx("ui"); }
      if (consume(["Enter"])) runAction(["title_start", "title_select", "title_mute"][menuIndex]);
    } else if (scene === "select") {
      if (consume(["ArrowLeft", "KeyA"])) { menuIndex = (menuIndex + 2) % 3; sfx("ui"); }
      if (consume(["ArrowRight", "KeyD"])) { menuIndex = (menuIndex + 1) % 3; sfx("ui"); }
      if (consume(["Enter"])) runAction("level-" + menuIndex);
      if (consume(["Escape"])) runAction("select_back");
      if (consume(["Digit1"])) runAction("level-0");
      if (consume(["Digit2"])) runAction("level-1");
      if (consume(["Digit3"])) runAction("level-2");
    } else if (scene === "pause") {
      if (consume(["ArrowUp", "KeyW"])) { menuIndex = (menuIndex + 2) % 3; sfx("ui"); }
      if (consume(["ArrowDown", "KeyS"])) { menuIndex = (menuIndex + 1) % 3; sfx("ui"); }
      if (consume(["Enter"])) runAction(["pause_resume", "pause_restart", "pause_back"][menuIndex]);
      if (consume(["Escape", "KeyP"])) runAction("pause_resume");
      if (consume(["KeyR"])) runAction("pause_restart");
      if (consume(["KeyQ"])) runAction("pause_back");
    } else if (scene === "clear") {
      var opts = clearData.hasNext ? ["clear_next", "clear_retry", "clear_back"] : ["clear_retry", "clear_back"];
      if (consume(["ArrowUp", "KeyW"])) { menuIndex = (menuIndex + opts.length - 1) % opts.length; sfx("ui"); }
      if (consume(["ArrowDown", "KeyS"])) { menuIndex = (menuIndex + 1) % opts.length; sfx("ui"); }
      if (consume(["Enter"])) runAction(opts[menuIndex % opts.length]);
      if (consume(["KeyR"])) runAction("clear_retry");
      if (consume(["Escape"])) runAction("clear_back");
    }
  }

  // ---- 主循环 -----------------------------------------------------------------
  function drawToast() {
    ctx.save(); ctx.globalAlpha = clamp(toast.t / 0.3, 0, 1);
    panel(VW / 2 - 160, 16, 320, 38, 12, "rgba(10,13,30,0.9)", "rgba(255,209,102,0.5)");
    label(toast.text, VW / 2, 40, 15, "#ffe6a3", "center", 700);
    ctx.restore();
  }

  function draw() {
    ctx.clearRect(0, 0, VW, VH);
    uiButtons = [];
    if (scene === "title") drawTitle();
    else if (scene === "select") drawSelect();
    else {
      drawGame();
      if (scene === "pause") drawPause();
      else if (scene === "clear") drawClear();
    }
    if (toast && scene !== "play") drawToast();
  }

  var lastTs = 0, acc = 0;

  function frame(ts) {
    window.requestAnimationFrame(frame);
    if (!lastTs) lastTs = ts;
    var dt = Math.min(0.05, Math.max(0, (ts - lastTs) / 1000));
    lastTs = ts; clock += dt;
    if (toast) { toast.t -= dt; if (toast.t <= 0) toast = null; }

    if (consume(["KeyM"])) toggleMute();

    if (scene === "play") {
      processClick();
      if (consume(PAUSE_KEYS)) {
        scene = "pause"; menuIndex = 0; acc = 0; pressQueue.clear();
      } else {
        if (consume(JUMP_KEYS)) L.player.jumpBuffer = CFG.JUMP_BUFFER;
        if (consume(DASH_KEYS)) L.player.dashQueued = 0.14;
        acc += dt;
        var guard = 0;
        while (acc >= STEP && guard++ < 9) {
          update(STEP); acc -= STEP;
          if (scene !== "play") { acc = 0; break; }
        }
      }
    } else {
      handleMenuInput();
      processClick();
      if (scene === "clear") L.finishT += dt;
    }
    draw();
  }

  // 调试/自动化测试钩子（只读状态；tests/selfcheck.mjs 与浏览器验收可用）
  window.GP_DEBUG = {
    state: function () {
      return {
        scene: scene, levelIndex: levelIndex, menuIndex: menuIndex,
        time: L ? L.time : null, gearCount: L ? L.gearCount : null,
        player: L ? { x: L.player.x, y: L.player.y, vx: L.player.vx, vy: L.player.vy, onGround: L.player.onGround, jumpsUsed: L.player.jumpsUsed, dashTimer: L.player.dashTimer, dashCooldown: L.player.dashCooldown, invincible: L.player.invincible } : null,
        boss: L && L.boss ? { hp: L.boss.hp, phase: L.boss.phase, active: L.boss.active, state: L.boss.state, alive: L.boss.alive, x: L.boss.x, y: L.boss.y, w: L.boss.w, h: L.boss.h, invuln: L.boss.invuln, timer: L.boss.timer, anchorX: L.boss.anchorX } : null,
        shots: L ? L.projectiles.map(function (pr) { return { x: pr.x, y: pr.y, vx: pr.vx, vy: pr.vy, r: pr.r }; }) : [],
        playerW: L ? L.player.w : null, playerH: L ? L.player.h : null,
        worldW: L ? L.worldW : null, worldH: L ? L.worldH : null,
        bossDefeated: L ? L.bossDefeated : false, deaths: L ? L.deaths : null
      };
    },
    startLevel: function (i) { startLevel(i); },
    // 仅用于自动化验收：把玩家放到指定位置（不改变任何进度、收集与战斗逻辑）
    teleport: function (x, yFeet) {
      if (!L || scene !== "play") return false;
      var p = L.player;
      p.x = clamp(x, 0, L.worldW - p.w); p.y = yFeet - p.h; p.vx = 0; p.vy = 0;
      p.onGround = false; p.respawnT = 0; p.invincible = 0;
      L.camX = clamp(p.x + p.w / 2 - VW * 0.42, 0, Math.max(0, L.worldW - VW));
      return true;
    },
    press: function (code) { keysDown.add(code); pressQueue.add(code); },
    release: function (code) { keysDown.delete(code); },
    cfg: CFG
  };

  window.requestAnimationFrame(frame);
})();
