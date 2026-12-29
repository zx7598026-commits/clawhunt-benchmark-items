# -*- coding: utf-8 -*-
"""
齿轮小邮差 · 端到端自动验收（可选；零依赖的 tests/selfcheck.mjs 是必跑项，本脚本是更进一步的实测）

依赖：Python 3.9+、playwright（pip install playwright）、本机已安装 Chrome 或 Edge。
用法（在 deliverables/9943 目录下）：
    python -m http.server 8791 --bind 127.0.0.1 --directory game
    python tests/e2e_playwright.py
    # 可选参数：--url http://127.0.0.1:8791/index.html  --shots game/screenshots  --headed
退出码：0 全部通过；1 有失败项；2 环境缺失（未安装 playwright）。
"""
import argparse, json, os, sys, time

HERE = os.path.dirname(os.path.abspath(__file__))
ITEM_ROOT = os.path.dirname(HERE)
sys.stdout.reconfigure(encoding="utf-8")


def find_chrome():
    env = os.environ.get("CHROME_PATH")
    cands = [env] if env else []
    cands += [
        r"C:\Program Files\Google\Chrome\Application\chrome.exe",
        r"C:\Program Files (x86)\Google\Chrome\Application\chrome.exe",
        r"C:\Program Files\Google\Chrome\Application\chrome.exe",
        r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
        r"C:\Program Files\Microsoft\Edge\Application\msedge.exe",
        "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
        "/usr/bin/google-chrome", "/usr/bin/chromium", "/usr/bin/chromium-browser",
    ]
    for c in cands:
        if c and os.path.exists(c):
            return c
    return None


HELPERS_JS = r"""
() => {
  const D = window.GP_DEBUG;
  window.__measureJump = function (doubleJump) {
    return new Promise(function (resolve) {
      let t0 = performance.now(), stage = 0, minY = 1e9, t2 = 0, maxJumps = 0, y0 = D.state().player.y;
      function tick(now) {
        const p = D.state().player;
        minY = Math.min(minY, p.y); maxJumps = Math.max(maxJumps, p.jumpsUsed);
        if (stage === 0) { D.press("Space"); stage = 1; t0 = now; }
        else if (stage === 1 && now - t0 > 330) {
          if (doubleJump) { D.release("Space"); stage = 2; t2 = now; }
          else { D.release("Space"); stage = 4; }
        }
        else if (stage === 2 && now - t2 > 25) { D.press("Space"); stage = 3; }
        else if (stage === 3 && now - t2 > 330) { D.release("Space"); stage = 4; }
        else if (stage === 4 && p.onGround && now - t0 > 380) { resolve({ rise: Math.round(y0 - minY), maxJumps: maxJumps }); return; }
        requestAnimationFrame(tick);
      }
      requestAnimationFrame(tick);
    });
  };
  window.__measureDash = function () {
    return new Promise(function (resolve) {
      let t0 = performance.now(), stage = 0, x0 = 0, maxVx = 0, sawDash = false, sawInv = false, cdAfter = 0;
      function tick(now) {
        const p = D.state().player;
        if (stage === 0) { D.press("Space"); t0 = now; stage = 1; }
        else if (stage === 1 && now - t0 > 280) { x0 = p.x; D.press("ShiftLeft"); stage = 2; }
        else if (stage === 2) {
          if (p.dashTimer > 0) { sawDash = true; if (p.invincible > 0) sawInv = true; }
          maxVx = Math.max(maxVx, Math.abs(p.vx));
          if (now - t0 > 640) { D.release("Space"); D.release("ShiftLeft"); stage = 3; }
        } else if (stage === 3 && p.onGround) {
          resolve({ sawDash: sawDash, sawInv: sawInv, maxVx: Math.round(maxVx), dx: Math.round(p.x - x0), cd: +p.dashCooldown.toFixed(2) });
          return;
        }
        requestAnimationFrame(tick);
      }
      requestAnimationFrame(tick);
    });
  };
}
"""


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--url", default="http://127.0.0.1:8791/index.html")
    ap.add_argument("--shots", default=os.path.join(ITEM_ROOT, "game", "screenshots"))
    ap.add_argument("--headed", action="store_true")
    args = ap.parse_args()
    os.makedirs(args.shots, exist_ok=True)
    try:
        from playwright.sync_api import sync_playwright
    except Exception as e:  # pragma: no cover
        print("SKIP: 未安装 playwright（pip install playwright）：%s" % e)
        return 2

    results = []

    def check(name, ok, detail=""):
        results.append((name, bool(ok)))
        print(("  [PASS] " if ok else "  [FAIL] ") + name + ((" — " + str(detail)) if detail != "" else ""))
        return bool(ok)

    def st(page):
        return page.evaluate("() => window.GP_DEBUG.state()")

    def shot(page, name, full=False):
        page.screenshot(path=os.path.join(args.shots, name), full_page=full)

    def wait_until(page, pred, timeout=4.0, step_ms=20):
        t0 = time.time()
        while time.time() - t0 < timeout:
            s = st(page)
            if pred(s):
                return s
            page.wait_for_timeout(step_ms)
        return None

    def teleport(page, x, y_feet):
        page.evaluate("([x, y]) => window.GP_DEBUG.teleport(x, y)", [x, y_feet])

    def canvas_point(page, gx, gy):
        b = page.evaluate("() => { const r = document.getElementById('game').getBoundingClientRect(); return {x: r.x, y: r.y, w: r.width, h: r.height}; }")
        return b["x"] + gx * b["w"] / 960.0, b["y"] + gy * b["h"] / 544.0

    chrome = find_chrome()
    with sync_playwright() as pw:
        if chrome:
            browser = pw.chromium.launch(executable_path=chrome, headless=not args.headed, args=["--autoplay-policy=no-user-gesture-required", "--mute-audio"])
        else:
            browser = pw.chromium.launch(headless=not args.headed, args=["--autoplay-policy=no-user-gesture-required", "--mute-audio"])
        ctx = browser.new_context(viewport={"width": 960, "height": 540}, device_scale_factor=1)
        page = ctx.new_page()
        issues = []
        page.on("console", lambda m: issues.append(m.type + ": " + m.text) if m.type in ("error", "warning") else None)
        page.on("pageerror", lambda e: issues.append("pageerror: " + str(e)))
        page.on("response", lambda r: issues.append("http%d %s" % (r.status, r.url)) if r.status >= 400 else None)
        page.goto(args.url, wait_until="load")
        page.wait_for_timeout(800)
        page.add_script_tag(content="(" + HELPERS_JS + ")()")

        # ---------- 1. 标题画面 ----------
        print("== 1. 标题画面与资源加载")
        s = st(page)
        check("标题画面就绪（scene=title）", s["scene"] == "title", s["scene"])
        check("无控制台错误 / 资源 404", len(issues) == 0, "; ".join(issues[:3]))
        shot(page, "01-title.png")

        # ---------- 2. 进入第一关，真实按键游玩 ----------
        print("== 2. 第一关：移动 / 跳跃 / 收集")
        page.keyboard.press("Enter")
        page.wait_for_timeout(260)
        s = st(page)
        check("Enter 进入第一关（scene=play, levelIndex=0）", s["scene"] == "play" and s["levelIndex"] == 0, "%s/%s" % (s["scene"], s["levelIndex"]))
        shot(page, "02-level1-intro.png")
        page.keyboard.down("ArrowRight")
        s = wait_until(page, lambda s: s["player"]["x"] >= 134, 2.0)
        check("按住 → 向右奔跑", s is not None, "x=%.0f" % (s["player"]["x"] if s else -1))
        ph = st(page)["playerH"]
        page.keyboard.down("Space")
        page.wait_for_timeout(340)
        page.keyboard.up("Space")
        # 在平台左半段松开方向键，让角色落在平台中部（不要滑出右沿）
        wait_until(page, lambda s: s["player"]["x"] >= 196, 1.5)
        page.keyboard.up("ArrowRight")
        s = wait_until(page, lambda s: s["player"]["onGround"] and abs((s["player"]["y"] + ph) - 384) < 3, 1.5)
        feet = (s["player"]["y"] + ph) if s else -1
        check("跳上第一块浮空平台并踩稳（脚底 y≈384）", s is not None, "x=%.0f feet=%.0f" % (s["player"]["x"] if s else -1, feet))
        page.wait_for_timeout(480)
        s = st(page)
        check("在平台上收齐平台上方 2 枚齿轮", s["gearCount"] >= 2, "已收集 %s 枚，x=%.0f" % (s["gearCount"], s["player"]["x"]))
        check("不输入时稳稳站在平台上（不滑落、不掉进缺口）", s["player"]["onGround"] and abs((s["player"]["y"] + ph) - 384) < 3, "x=%.0f，脚底 %.0f" % (s["player"]["x"], s["player"]["y"] + ph))
        shot(page, "03-level1-play.png")

        # ---------- 3. 二段跳 / 冲刺 ----------
        print("== 3. 二段跳与冲刺（地面实测）")
        teleport(page, 210, 480)
        page.wait_for_timeout(200)
        s = st(page)
        check("回到地面（传送仅用于定位）", s["player"]["onGround"] and abs((s["player"]["y"] + ph) - 480) < 2, "feet=%.0f" % (s["player"]["y"] + ph))
        j1 = page.evaluate("() => window.__measureJump(false)")
        page.wait_for_timeout(150)
        j2 = page.evaluate("() => window.__measureJump(true)")
        page.wait_for_timeout(150)
        check("单次跳跃高度约 113px", 105 <= j1["rise"] <= 120 and j1["maxJumps"] == 1, j1)
        check("二段跳明显更高（约 200px）且用满 2 段", j2["rise"] >= j1["rise"] + 75 and j2["maxJumps"] == 2, j2)
        d = page.evaluate("() => window.__measureDash()")
        page.wait_for_timeout(150)
        check("冲刺：速度 640、获得无敌帧、进入冷却", d["sawDash"] and d["sawInv"] and d["maxVx"] >= 600 and d["dx"] >= 80 and d["cd"] > 0, d)

        # ---------- 4. 尖刺 / 掉落 → 从存档点重生 ----------
        print("== 4. 掉进尖刺缺口 → 重生")
        teleport(page, 350, 480)
        page.wait_for_timeout(120)
        page.keyboard.down("ArrowRight")
        s = wait_until(page, lambda s: s["deaths"] >= 1, 2.5)
        page.keyboard.up("ArrowRight")
        check("掉入缺口触发尖刺伤害并计入复活次数", s is not None and s["scene"] == "play", "deaths=%s" % (s["deaths"] if s else None))
        s = wait_until(page, lambda s: abs(s["player"]["x"] - 70) < 12 and s["player"]["invincible"] > 0, 2.0)
        check("在起点重生并获得短暂无敌", s is not None, "x=%.0f inv=%.2f" % (s["player"]["x"], s["player"]["invincible"]) if s else "未在 2s 内回到起点")

        # ---------- 5. 暂停 / 选关 / 鼠标点击 ----------
        print("== 5. 暂停、返回选关、鼠标点击选关")
        page.wait_for_timeout(500)
        page.keyboard.press("Escape"); page.wait_for_timeout(220)
        check("Esc 暂停", st(page)["scene"] == "pause")
        shot(page, "04-pause.png")
        page.keyboard.press("Escape"); page.wait_for_timeout(200)
        check("Esc 继续游戏", st(page)["scene"] == "play")
        page.keyboard.press("Escape"); page.wait_for_timeout(200)
        page.keyboard.press("KeyQ"); page.wait_for_timeout(260)
        check("暂停菜单 Q 返回选关", st(page)["scene"] == "select")
        shot(page, "05-select.png")
        cx, cy = canvas_point(page, 189, 292)
        page.mouse.move(cx, cy); page.wait_for_timeout(120)
        page.mouse.click(cx, cy); page.wait_for_timeout(300)
        s = st(page)
        check("鼠标点击第 1 关卡片进入游戏", s["scene"] == "play" and s["levelIndex"] == 0, "%s/%s" % (s["scene"], s["levelIndex"]))

        # ---------- 6. 第一关通关 → 结算 → 下一关 ----------
        print("== 6. 第一关通关结算、本地最佳记录、进入下一关")
        page.wait_for_timeout(300)
        teleport(page, 1550, 480)
        s = wait_until(page, lambda s: s["scene"] == "clear", 1.5)
        check("到达终点触发通关结算（scene=clear）", s is not None)
        page.wait_for_timeout(400)
        shot(page, "12-clear-level1.png")
        best = page.evaluate("() => JSON.parse(localStorage.getItem('gear-postman-best-v1') || '{}')")
        check("最佳成绩写入 localStorage（bell-street）", isinstance(best, dict) and "bell-street" in best and best["bell-street"].get("time") is not None, json.dumps(best.get("bell-street", {}), ensure_ascii=False))
        before = st(page)["levelIndex"]
        page.keyboard.press("Enter"); page.wait_for_timeout(400)
        s = st(page)
        check("结算界面 Enter 进入下一关（第二关）", s["scene"] == "play" and s["levelIndex"] == before + 1, "%s/%s" % (s["scene"], s["levelIndex"]))
        page.keyboard.down("ArrowRight"); page.wait_for_timeout(1100); page.keyboard.up("ArrowRight")
        page.wait_for_timeout(250)
        shot(page, "06-level2-start.png")
        s = st(page)
        check("第二关可正常游玩（移动平台 / 敌人场景）", s["scene"] == "play" and s["levelIndex"] == 1 and s["player"]["x"] > 200, "x=%.0f" % s["player"]["x"])
        # 定位到第二关终点完成结算，让第二关的最佳记录落盘（再回选关进入第三关）
        teleport(page, 1934, 480)
        s = wait_until(page, lambda s: s["scene"] == "clear", 1.5)
        check("第二关到达终点触发通关结算", s is not None)
        page.wait_for_timeout(350)
        best = page.evaluate("() => JSON.parse(localStorage.getItem('gear-postman-best-v1') || '{}')")
        check("第二关最佳成绩写入 localStorage（clockwork-factory）", isinstance(best, dict) and "clockwork-factory" in best, json.dumps(best.get("clockwork-factory", {}), ensure_ascii=False))
        page.keyboard.press("Escape"); page.wait_for_timeout(320)
        s = st(page)
        check("第二关结算界面 Esc 返回选关", s["scene"] == "select", s["scene"])

        # ---------- 7. 第三关与 Boss 战 ----------
        print("== 7. 第三关：Boss 战（自动试玩机器人，真实按键）")
        cx, cy = canvas_point(page, 773, 292)
        page.mouse.move(cx, cy); page.wait_for_timeout(100); page.mouse.click(cx, cy)
        page.wait_for_timeout(350)
        s = st(page)
        check("鼠标点击第 3 关卡片进入第三关", s["scene"] == "play" and s["levelIndex"] == 2, "%s/%s" % (s["scene"], s["levelIndex"]))
        shot(page, "07-level3-start.png")
        page.keyboard.down("ArrowRight"); page.wait_for_timeout(2450); page.keyboard.up("ArrowRight")
        page.wait_for_timeout(350)
        s = st(page)
        check("走到钟楼右侧触发 Boss 苏醒", s["boss"] is not None and s["boss"]["active"], json.dumps({k: s["boss"][k] for k in ("active", "hp", "phase")}) if s["boss"] else "no boss")
        page.wait_for_timeout(500)
        shot(page, "08-boss-awake.png")
        # 终点锁：Boss 还活着时，即使站到终点上也不应触发通关
        teleport(page, 1262, 480); page.wait_for_timeout(500)
        s = st(page)
        check("Boss 未击败时终点锁定（站上终点不触发通关）", s["scene"] == "play" and not s["bossDefeated"], "scene=" + s["scene"])
        teleport(page, 760, 480); page.wait_for_timeout(260)
        page.add_script_tag(path=os.path.join(HERE, "pilot.js"))
        seen = set()
        res = None
        t0 = time.time()
        while time.time() - t0 < 120:
            res = page.evaluate("() => window.__pilotStep(1200)")
            b = st(page)["boss"]
            if b["phase"] == 2 and "p2" not in seen:
                seen.add("p2")
                shot(page, "09-boss-phase2.png")
            if not b["alive"] and "down" not in seen and res["reason"] == "boss-down":
                seen.add("down")
                page.wait_for_timeout(350)
                shot(page, "10-boss-down.png")
            if res["reason"] == "boss-down":
                break
        s = st(page)
        check("Boss 被击败（6 点耐久，经历第二阶段）", s["boss"] is not None and not s["boss"]["alive"] and s["bossDefeated"] and "p2" in seen, "尝试 %s 次 / 命中 %s 次 / 被击倒 %s 次 / 用时 %.0fs" % (res["attempts"] if res else "?", res["hits"] if res else "?", s["deaths"], time.time() - t0))
        page.wait_for_timeout(1200)
        teleport(page, 1262, 480)
        s = wait_until(page, lambda s: s["scene"] == "clear", 1.5)
        check("Boss 击败后到达终点 → 第三关通关", s is not None)
        page.wait_for_timeout(450)
        shot(page, "11-clear-level3.png")
        best = page.evaluate("() => JSON.parse(localStorage.getItem('gear-postman-best-v1') || '{}')")
        check("三关最佳成绩均已保存", all(k in best for k in ("bell-street", "clockwork-factory", "clocktower-heart")), ", ".join(sorted(best.keys())))
        page.keyboard.press("Escape"); page.wait_for_timeout(350)
        s = st(page)
        check("结算界面 Esc 返回选关", s["scene"] == "select")
        page.wait_for_timeout(200)
        shot(page, "13-select-records.png")
        check("桌面端全程无控制台错误 / 404", len(issues) == 0, "; ".join(issues[:4]))

        # ---------- 8. 刷新后记录仍在 ----------
        print("== 8. 刷新页面：localStorage 记录保留")
        page.reload(wait_until="load"); page.wait_for_timeout(700)
        page.keyboard.press("ArrowDown"); page.wait_for_timeout(150)
        page.keyboard.press("Enter"); page.wait_for_timeout(300)
        s = st(page)
        check("刷新后从标题用键盘进入选关", s["scene"] == "select", s["scene"])
        best2 = page.evaluate("() => JSON.parse(localStorage.getItem('gear-postman-best-v1') || '{}')")
        check("刷新后最佳记录仍在", len(best2) == 3, ", ".join("%s=%s" % (k, v.get("rank")) for k, v in best2.items()))
        shot(page, "13b-select-after-reload.png")
        ctx.close()

        # ---------- 9. 手机视口 + 触摸操作 ----------
        print("== 9. 手机视口（390×844 触摸）")
        mctx = browser.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2, is_mobile=True, has_touch=True)
        mp = mctx.new_page()
        missues = []
        mp.on("pageerror", lambda e: missues.append(str(e)))
        mp.goto(args.url, wait_until="load"); mp.wait_for_timeout(700)
        overflow = mp.evaluate("() => document.documentElement.scrollWidth - window.innerWidth")
        check("手机视口无横向滚动", overflow <= 1, "overflow=%spx" % overflow)
        touch_disp = mp.evaluate("() => getComputedStyle(document.getElementById('touch')).display")
        check("触摸按键面板显示", touch_disp == "flex", touch_disp)
        shot(mp, "14-mobile-title.png", full=True)
        tx, ty = canvas_point(mp, 480, 309)
        mp.touchscreen.tap(tx, ty); mp.wait_for_timeout(300)
        ms = mp.evaluate("() => window.GP_DEBUG.state()")
        check("触摸点击「开始投递」进入第一关", ms["scene"] == "play" and ms["levelIndex"] == 0, ms["scene"])
        # 触摸按钮：按住「跳跃」+「向右」约 450ms
        mp.evaluate("""() => {
            const q = k => document.querySelector('#touch button[data-key="' + k + '"]');
            const pd = k => q(k).dispatchEvent(new PointerEvent('pointerdown', {bubbles: true, cancelable: true, pointerId: 7, pointerType: 'touch', isPrimary: true}));
            const pu = k => q(k).dispatchEvent(new PointerEvent('pointerup', {bubbles: true, cancelable: true, pointerId: 7, pointerType: 'touch', isPrimary: true}));
            pd('ArrowRight'); pd('Space');
            setTimeout(() => { pu('Space'); }, 420);
            setTimeout(() => { pu('ArrowRight'); }, 1100);
        }""")
        mp.wait_for_timeout(1300)
        ms = mp.evaluate("() => window.GP_DEBUG.state()")
        check("触摸按键可移动并跳跃（x 前进且未卡死）", ms["scene"] == "play" and ms["player"]["x"] > 100, "x=%.0f deaths=%s" % (ms["player"]["x"], ms["deaths"]))
        mp.evaluate("() => { window.GP_DEBUG.startLevel(0); }")
        mp.wait_for_timeout(300)
        shot(mp, "15-mobile-play.png", full=True)
        check("手机端无脚本错误", len(missues) == 0, "; ".join(missues[:3]))
        mctx.close()
        browser.close()

    passed = sum(1 for _, ok in results if ok)
    failed = [(n) for n, ok in results if not ok]
    print("\n==== 结果：%d / %d 项通过 ====" % (passed, len(results)))
    if failed:
        print("失败项：")
        for n in failed:
            print("  - " + n)
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
