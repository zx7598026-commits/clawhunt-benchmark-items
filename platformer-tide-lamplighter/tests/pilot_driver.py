# -*- coding: utf-8 -*-
"""潮汐提灯人 · 第三关「潮眼」真实按键通关驱动（被 tests/pilot.js 调用）。

做法：起 127.0.0.1 随机端口静态服务 → 无头 Chrome/Edge 打开 game/index.html →
TL_DEBUG.startLevel(2) 进入第三关 → 注入页面内机器人（rAF 循环）→ 机器人只用
TL_DEBUG.press / release / releaseAll / state 读状态、注入真实按键，不用 teleport。
机器人按预定路线一路向右：起点→P1→G1→G2→P2→P3→(跳过灯笼蟹)→G3→P4→P5→(跃过 P6) P7→终点平台→灯塔之门。
末行打印一行 JSON：{"ok": true, "level": "eye-of-tide", ...}
"""
import functools
import http.server
import json
import os
import socketserver
import sys
import threading

HERE = os.path.dirname(os.path.abspath(__file__))
GAME = os.path.abspath(os.path.join(HERE, "..", "game"))

# ---------------------------------------------------------------- 页面内机器人 --
BOT_JS = r"""
() => new Promise(function (resolve) {
  var D = window.TL_DEBUG, R = "ArrowRight", J = "Space";
  // 路线表：feet = 落地时脚底 y（平台顶），lo/hi = 允许的落地 x（玩家左边缘）。
  // kind: hop=助跑起跳；drop=向右走下平台；stop=松开方向键停稳；vert=原地垂直起跳；run=跑到终点。
  var HOPS = [
    { id: "H1",  name: "起点→P1(352)",        kind: "hop",  jumpAt: 142,  feet: 352, lo: 236,  hi: 352 },
    { id: "H2",  name: "P1→G1(448) 走下平台", kind: "drop",              feet: 448, lo: 340,  hi: 480 },
    { id: "H3",  name: "G1→P2(352) 跃过水面落上灯阶", kind: "hop", jumpAt: 440, feet: 352, lo: 528, hi: 650 },
    { id: "H5",  name: "P2→P3(320)",          kind: "hop",  jumpAt: 650,  feet: 320, lo: 716,  hi: 864 },
    { id: "H6",  name: "P3→跳进风带被托举→P4(352)", kind: "hop", jumpAt: 842, feet: 352, lo: 1080, hi: 1216 },
    { id: "H6s", name: "P4 停稳",             kind: "stop",              feet: 352, lo: 1090, hi: 1212 },
    { id: "H8",  name: "P4→P5(256)",          kind: "hop",  jumpAt: 1190, feet: 256, lo: 1216, hi: 1344 },
    { id: "H8s", name: "P5 停稳",             kind: "stop",              feet: 256, lo: 1240, hi: 1341 },
    { id: "H9",  name: "P5→P7(160) 跃过 P6",  kind: "hop",  jumpAt: 1290, feet: 160, lo: 1416, hi: 1504 },
    { id: "H10", name: "P7→终点平台(128)",    kind: "hop",  jumpAt: 1450, feet: 128, lo: 1490, hi: 1856 },
    { id: "H11", name: "奔向灯塔之门",        kind: "run" }
  ];
  var S = { stage: 0, air: false, jumpHeld: false, seenRise: false, leftGround: false, xJump: 0, log: [], lastDeaths: -1, t0: 0, done: false, started: false };

  function finish(reason) {
    if (S.done) return;
    S.done = true;
    D.releaseAll();
    var s = D.state();
    var cl = s.clear || {};
    var legs = S.log.filter(function (e) { return e.ev === "land"; }).length;
    resolve({
      reason: reason, ok: reason === "clear",
      level: s.levelId, scene: s.scene,
      time: s.time == null ? null : Math.round(s.time * 100) / 100,
      deaths: s.deaths, shells: s.shellCount, shellTotal: s.shellTotal,
      rank: cl.rank == null ? null : cl.rank, par: cl.par == null ? null : cl.par,
      wallSeconds: Math.round((performance.now() - S.t0) / 100) / 10,
      legsLanded: legs, log: S.log.slice(-40)
    });
  }

  function tick() {
    if (S.done) return;
    var s = D.state();
    if (!s.player) { requestAnimationFrame(tick); return; }
    var p = s.player, feet = p.y + s.playerH;
    if (!S.started) { S.started = true; S.t0 = performance.now(); S.lastDeaths = s.deaths; }
    if (s.scene === "clear") return finish("clear");
    if (s.scene !== "play") return finish("scene=" + s.scene);
    if (s.deaths > S.lastDeaths) {
      S.log.push({ ev: "death", stage: HOPS[S.stage].id, t: Math.round(s.time * 100) / 100, x: Math.round(p.x) });
      S.lastDeaths = s.deaths; S.stage = 0; S.air = false; S.jumpHeld = false; S.seenRise = false;
      D.releaseAll();
      requestAnimationFrame(tick); return;
    }
    if (s.time > 120 || s.deaths > 10 || (performance.now() - S.t0) > 180000) return finish("limit");

    if (S.air) {
      if (p.vy < -100) S.seenRise = true;
      if (S.jumpHeld && S.seenRise && p.vy >= -30) { D.release(J); S.jumpHeld = false; }
    }
    var guard = 0;
    while (guard++ < 6) {
      var h = HOPS[S.stage];
      if (!h) return finish("no-stage");
      if (S.air) {
        if (!p.onGround) { S.leftGround = true; break; }
        if (!S.leftGround) break;
        // 落地：核对平台高度与落点窗口
        var okLand = Math.abs(feet - h.feet) <= 1.5 && p.x >= h.lo && p.x <= h.hi;
        S.log.push({ ev: "land", stage: h.id, ok: okLand, t: Math.round(s.time * 100) / 100, x: Math.round(p.x), feet: Math.round(feet), xJump: Math.round(S.xJump) });
        S.air = false; S.jumpHeld = false; S.seenRise = false;
        if (!okLand) {
          // 落错位置：不死就继续当前阶段重试；位置已乱则从头再来
          if (h.kind === "hop" || h.kind === "vert" || h.kind === "drop") { S.retry = (S.retry || 0) + 1; if (S.retry > 4) { S.retry = 0; S.stage = 0; } }
        } else { S.retry = 0; S.stage += 1; }
        continue;
      }
      if (h.kind === "run") { D.press(R); break; }
      if (h.kind === "stop") {
        if (Math.abs(p.vx) <= 3 && p.onGround) {
          S.log.push({ ev: "stop", stage: h.id, x: Math.round(p.x), feet: Math.round(feet), ok: Math.abs(feet - h.feet) <= 1.5 && p.x >= h.lo && p.x <= h.hi });
          D.release(R); S.stage += 1; continue;
        }
        D.release(R); break;
      }
      if (h.kind === "drop") { D.press(R); if (p.onGround && Math.abs(feet - h.feet) <= 1.5 && p.x >= h.lo && p.x <= h.hi) { S.log.push({ ev: "land", stage: h.id, ok: true, t: Math.round(s.time * 100) / 100, x: Math.round(p.x), feet: Math.round(feet) }); S.stage += 1; continue; } break; }
      if (h.kind === "vert") {
        if (p.onGround && Math.abs(p.vx) <= 3 && p.x >= h.lo - 10) {
          if (S.jumpStage !== S.stage) { D.release(R); D.press(J); S.jumpStage = S.stage; S.air = true; S.jumpHeld = true; S.seenRise = false; S.leftGround = false; S.xJump = p.x; }
          break;
        }
        D.release(R); break;
      }
      // hop
      if (p.onGround && p.x >= h.jumpAt) {
        if (S.jumpStage !== S.stage) {
          D.press(R); D.press(J); S.jumpStage = S.stage; S.air = true; S.jumpHeld = true; S.seenRise = false; S.leftGround = false; S.xJump = p.x;
        }
        break;
      }
      D.press(R); break;
    }
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
})
"""


class Handler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


def launch(p):
    last = None
    for kw in ({"channel": "chrome"}, {"channel": "msedge"}, {}):
        try:
            return p.chromium.launch(headless=True, args=["--autoplay-policy=no-user-gesture-required"], **kw)
        except Exception as e:  # noqa: BLE001
            last = e
    raise last


def main():
    try:
        from playwright.sync_api import sync_playwright
    except Exception as e:  # noqa: BLE001
        print(json.dumps({"ok": False, "error": "playwright not installed: %s" % e}, ensure_ascii=False))
        return 2
    if not os.path.isfile(os.path.join(GAME, "index.html")):
        print(json.dumps({"ok": False, "error": "game/index.html not found"}, ensure_ascii=False))
        return 2
    socketserver.TCPServer.allow_reuse_address = True
    srv = socketserver.ThreadingTCPServer(("127.0.0.1", 0), functools.partial(Handler, directory=GAME))
    srv.daemon_threads = True
    port = srv.server_address[1]
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    url = "http://127.0.0.1:%d/index.html" % port
    out = {"ok": False, "level": "eye-of-tide"}
    try:
        with sync_playwright() as pw:
            browser = launch(pw)
            page = browser.new_page(viewport={"width": 1100, "height": 720})
            errs = []
            page.on("pageerror", lambda e: errs.append(str(e)[:200]))
            page.goto(url, wait_until="load")
            page.wait_for_timeout(700)
            page.evaluate("() => window.TL_DEBUG.startLevel(2)")
            page.wait_for_timeout(700)
            res = page.evaluate("(" + BOT_JS + ")()")
            out = res or {"ok": False, "error": "no result"}
            out["pageErrors"] = errs[:3]
            browser.close()
    except Exception as e:  # noqa: BLE001
        out = {"ok": False, "error": repr(e)[:300]}
    finally:
        try:
            srv.shutdown()
        except Exception:  # noqa: BLE001
            pass
    sys.stdout.write("PILOT_JSON " + json.dumps(out, ensure_ascii=False) + "\n")
    sys.stdout.flush()
    return 0 if out.get("ok") else 1


if __name__ == "__main__":
    sys.exit(main())
