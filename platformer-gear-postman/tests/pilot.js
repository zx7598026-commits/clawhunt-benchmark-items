// 齿轮小邮差 · Boss 自动试玩机器人（仅供 tests/e2e_playwright.py 验收使用）
// 只通过 window.GP_DEBUG 读取状态、注入真实按键（press/release）并在落地后微调站位；
// 伤害、阶段切换、击败判定全部走游戏本身的碰撞与状态机逻辑，机器人不做任何“跳关”。
(function () {
  var KEYS = ["Space", "ArrowLeft", "ArrowRight", "ShiftLeft"];
  var P = window.__pilot = {
    stage: 0, jumpStart: 0, jump2Start: 0, dodgeStart: 0, lastLand: 0,
    attempts: 0, hits: 0, lastHp: -1, phase: null, events: [], stop: false,
    bvx: 0, bxPrev: null, bxAt: 0, shotN: -1, deaths: 0
  };

  window.__pilotStop = function () {
    P.stop = true;
    KEYS.forEach(function (k) { window.GP_DEBUG.release(k); });
  };

  // 某发弹是否会在 tAhead 秒内打到“站在原地不动的玩家”
  function shotThreat(s, shots) {
    var p = s.player, pcx = p.x + s.playerW / 2, top = p.y + 2, bot = p.y + s.playerH;
    var best = 9;
    for (var i = 0; i < shots.length; i++) {
      var pr = shots[i];
      if (Math.abs(pr.vx) < 1) continue;
      var t = (pcx - pr.x) / pr.vx;
      if (t < -0.02 || t > 1.35) continue;
      var yAt = pr.y + pr.vy * Math.max(0, t);
      if (yAt > top - 16 && yAt < bot + 18) best = Math.min(best, Math.max(0, t));
    }
    return best;
  }

  window.__pilotStep = function (maxMs) {
    return new Promise(function (resolve) {
      var D = window.GP_DEBUG, start = performance.now();
      P.stop = false; P.bxPrev = null; P.shotN = -1;
      function finish(reason) {
        KEYS.forEach(function (k) { D.release(k); });
        var s = D.state();
        resolve({
          reason: reason, hp: s.boss ? s.boss.hp : null, phase: s.boss ? s.boss.phase : null,
          alive: s.boss ? s.boss.alive : null, state: s.boss ? s.boss.state : null,
          deaths: s.deaths, x: Math.round(s.player.x), y: Math.round(s.player.y),
          attempts: P.attempts, hits: P.hits, events: P.events.slice(-12)
        });
      }
      function tick(now) {
        var s = D.state(), b = s.boss, p = s.player;
        if (!b || !b.alive) { P.stage = 0; return finish("boss-down"); }
        if (P.stop) return finish("stopped");
        if (now - start > maxMs) return finish("timeout");
        if (b.phase !== P.phase) { P.phase = b.phase; P.events.push("phase " + b.phase + " @" + Math.round(now - start)); }
        if (b.hp !== P.lastHp) { if (P.lastHp >= 0) { P.hits++; P.events.push("hit -> hp " + b.hp + " @" + Math.round(now - start)); } P.lastHp = b.hp; }
        if (P.bxPrev !== null && now > P.bxAt) {
          var inst = (b.x - P.bxPrev) / Math.max(0.008, (now - P.bxAt) / 1000);
          P.bvx = P.bvx * 0.72 + inst * 0.28;
        }
        P.bxPrev = b.x; P.bxAt = now;
        var bcx = b.x + b.w / 2, pcx = p.x + s.playerW / 2, dxc = bcx - pcx;

        // 站位：Boss 中心左侧 26px、面朝右（只在落地时调整）
        function stand() { D.teleport(bcx - 26 - s.playerW / 2, 480); D.release("ArrowLeft"); D.press("ArrowRight"); }
        if (p.onGround && P.stage === 0 && Math.abs(dxc + 26) > 90) stand();

        var threat = shotThreat(s, s.shots);
        // 攻击起跳：预计冲刺瞬间 Boss 仍在悬停、且无敌已结束、水平位置落在冲刺扫过的范围内
        var dxcDash = dxc + P.bvx * 0.50;
        var canAttack = p.onGround && P.stage === 0 && now - P.lastLand > 300 && p.dashCooldown <= 0.03 &&
          b.state === "hover" && b.timer >= 0.50 && b.invuln <= 0.12 &&
          dxcDash >= -44 && dxcDash <= 16 && threat > 0.32;

        if (P.stage === 0) {
          if (threat <= 0.30 && p.onGround && now - P.lastLand > 100) {
            // 弹幕快到脚下：原地小跳让弹从下方飞过
            D.release("ArrowRight"); D.press("Space"); P.stage = 6; P.dodgeStart = now; P.events.push("dodge");
          } else if (canAttack) {
            D.release("ArrowRight"); D.press("Space"); P.stage = 1; P.jumpStart = now; P.attempts++;
          } else if (threat > 0.32) {
            // 地面微调站位（朝 Boss 左 26px 靠拢 / 面朝右）
            if (dxc + 26 > 8) { D.release("ArrowLeft"); D.press("ArrowRight"); }
            else if (dxc + 26 < 2) { D.release("ArrowRight"); stand(); }
            else { D.release("ArrowRight"); stand(); }
          } else { D.release("ArrowRight"); }
        } else if (P.stage === 1 && now - P.jumpStart > 300) {
          D.release("Space"); P.stage = 2; P.jump2Start = now;
        } else if (P.stage === 2 && now - P.jump2Start > 25) {
          D.press("Space"); P.stage = 3;
        } else if (P.stage === 3 && now - P.jump2Start > 200) {
          D.press("ShiftLeft"); P.stage = 4;
        } else if (P.stage === 4 && now - P.jump2Start > 340) {
          D.release("Space"); D.release("ShiftLeft"); P.stage = 5;
        } else if (P.stage === 6 && now - P.dodgeStart > 240) {
          D.release("Space"); P.stage = 5;
        } else if (P.stage === 5 && p.onGround) {
          P.stage = 0; P.lastLand = now;
          if (P.dodgeStart && now - P.dodgeStart < 5000) { /* 小跳落地不计入攻击冷却 */ P.lastLand = Math.min(P.lastLand, now); }
        }
        requestAnimationFrame(tick);
      }
      requestAnimationFrame(tick);
    });
  };
})();
