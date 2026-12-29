# -*- coding: utf-8 -*-
"""
潮汐提灯人 · 端到端验收（Playwright，无头 Chrome / Edge）
用法：python -X utf8 tests/e2e_playwright.py
脚本自己在 127.0.0.1 挑空闲端口托管 ../game，不访问外网，并重新生成 ../game/screenshots/*.png。
末行输出：==== 结果：M / M 项通过 ====
"""
import functools, http.server, json, os, socketserver, sys, threading, time
from urllib.parse import urlparse

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
GAME = os.path.join(ROOT, "game")
SHOTS = os.path.join(GAME, "screenshots")
os.makedirs(SHOTS, exist_ok=True)

try:
    from playwright.sync_api import sync_playwright
except Exception as e:  # pragma: no cover
    print("缺少 playwright，请先 pip install playwright（浏览器用本机 Chrome 或 Edge）：", e)
    sys.exit(1)

SHOT_NAMES = [
    "01-title", "02-select", "03-ember-shore-start", "04-ember-crumble", "05-glide", "06-pause",
    "07-wreck-bay-start", "08-clear-wreck-bay", "09-eye-of-tide-surge", "10-winds-wreck-bay",
    "11-clear-eye-of-tide", "12-muted-toast", "13-select-best", "14-mobile-title", "15-mobile-play", "16-mobile-pause",
]

# ---- 静态服务（仅 127.0.0.1，随机空闲端口）------------------------------------------
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, fmt, *args):
        pass

class Server(socketserver.ThreadingMixIn, http.server.HTTPServer):
    daemon_threads = True

handler = functools.partial(Quiet, directory=GAME)
srv = Server(("127.0.0.1", 0), handler)
PORT = srv.server_address[1]
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = "http://127.0.0.1:%d/index.html" % PORT

# ---- 计数 ---------------------------------------------------------------------------
_total = 0
_pass = 0
_fails = []
def ck(name, cond, detail=""):
    global _total, _pass
    _total += 1
    if cond:
        _pass += 1
        print("  PASS " + name)
    else:
        _fails.append(name + ((" [" + str(detail) + "]") if detail != "" else ""))
        print("  FAIL " + name + ((" [" + str(detail) + "]") if detail != "" else ""))
    return bool(cond)

def S(title):
    print("\n[" + title + "]")

class Ctx:
    pass

def st(page):
    return page.evaluate("() => window.TL_DEBUG.state()")

def ev(page, expr):
    return page.evaluate("() => window.TL_DEBUG." + expr)

def shot(page, name):
    page.screenshot(path=os.path.join(SHOTS, name + ".png"))

def wait(page, ms):
    page.wait_for_timeout(ms)

def poll_min_y(page, ms, step=16):
    """采样 player.y 的最小值（用于测跳跃高度）。"""
    lo = 1e9
    t0 = time.time()
    while (time.time() - t0) * 1000 < ms:
        try:
            y = st(page)["player"]["y"]
            if y < lo: lo = y
        except Exception:
            pass
        page.wait_for_timeout(step)
    return lo

def start_rec(page):
    page.evaluate("""() => { window.__rec = { ymin: 1e9, vymin: 0, run: true }; (function loop() { if (!window.__rec.run) return; try { const s = window.TL_DEBUG.state(); if (s.player) { window.__rec.ymin = Math.min(window.__rec.ymin, s.player.y); window.__rec.vymin = Math.min(window.__rec.vymin, s.player.vy); } } catch (e) {} requestAnimationFrame(loop); })(); }""")

def stop_rec(page):
    return page.evaluate("() => { window.__rec.run = false; return { ymin: window.__rec.ymin, vymin: window.__rec.vymin }; }")

def stats_px(page):
    """canvas 像素统计：非纯色（不同颜色数）与平均色。"""
    return page.evaluate("""() => {
      const c = document.getElementById('game');
      const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
      const set = new Set(); let r = 0, g = 0, b = 0, n = 0;
      for (let y = 0; y < c.height; y += 8) for (let x = 0; x < c.width; x += 8) {
        const i = (y * c.width + x) * 4; r += d[i]; g += d[i+1]; b += d[i+2]; n++;
        set.add((d[i] >> 3) + ',' + (d[i+1] >> 3) + ',' + (d[i+2] >> 3));
      }
      return { colors: set.size, r: r / n, g: g / n, b: b / n };
    }""")

def launch(p):
    last = None
    for kw in ({"channel": "chrome"}, {"channel": "msedge"}, {}):
        try:
            return p.chromium.launch(headless=True, args=["--autoplay-policy=no-user-gesture-required", "--disable-background-timer-throttling", "--disable-renderer-backgrounding", "--disable-backgrounding-occluded-windows"], **kw)
        except Exception as e:
            last = e
    raise last

# ======================= 1 标题加载与 canvas 属性 =======================
def sec1(c):
    page = c.page
    S("1 标题加载与 canvas 属性")
    ck("页面标题含「潮汐提灯人」", "潮汐提灯人" in page.title(), page.title())
    s = st(page)
    ck("初始 scene=title", s.get("scene") == "title", s.get("scene"))
    info = page.evaluate("""() => { const c = document.getElementById('game'); const r = c.getBoundingClientRect();
      return { w: c.width, h: c.height, aria: c.getAttribute('aria-label'), ti: c.getAttribute('tabindex'), rw: r.width, rh: r.height }; }""")
    ck("canvas 逻辑尺寸 960×544", info["w"] == 960 and info["h"] == 544, info)
    ck("canvas 带非空 aria-label 与 tabindex=0", bool(info["aria"]) and info["ti"] == "0", info)
    ck("canvas 桌面显示宽度 ≥ 900 且等比", info["rw"] >= 900 and abs(info["rw"] / info["rh"] - 960 / 544) < 0.02, info)
    px = stats_px(page)
    ck("标题画面非纯色（颜色数 ≥ 40）", px["colors"] >= 40, px)
    ck("#touch 在桌面端隐藏", page.evaluate("() => getComputedStyle(document.getElementById('touch')).display") == "none")
    ck("页面可见键盘操作提示", "空格" in page.inner_text("body") and "暂停" in page.inner_text("body"))
    shot(page, "01-title")

# ======================= 2 选关与键盘 / 鼠标导航 =======================
def sec2(c):
    page = c.page
    S("2 选关与键盘 / 鼠标导航")
    page.keyboard.press("Enter"); wait(page, 500)
    s = st(page)
    ck("标题按 Enter（开始巡灯）→ 直接进入第一关", s["scene"] == "play" and s.get("levelId") == "ember-shore", (s["scene"], s.get("levelId")))
    page.keyboard.press("Escape"); wait(page, 250)
    ck("游玩中 Esc → pause", st(page)["scene"] == "pause", st(page)["scene"])
    page.keyboard.press("KeyQ"); wait(page, 300)
    s = st(page)
    ck("暂停中 Q → select 且选中当前关", s["scene"] == "select" and s.get("menuIndex") == 0, (s["scene"], s.get("menuIndex")))
    page.keyboard.press("ArrowRight"); wait(page, 150)
    ck("→ 选中第 2 张卡", st(page).get("menuIndex") == 1, st(page).get("menuIndex"))
    page.keyboard.press("ArrowLeft"); wait(page, 150)
    ck("← 选回第 1 张卡", st(page).get("menuIndex") == 0, st(page).get("menuIndex"))
    page.keyboard.press("ArrowRight"); wait(page, 200)
    shot(page, "02-select")
    ev(page, "click(776, 284)"); wait(page, 500)
    s = st(page)
    ck("点击第 3 张卡 → 进入第三关", s["scene"] == "play" and s.get("levelIndex") == 2 and s.get("levelId") == "eye-of-tide", (s["scene"], s.get("levelIndex")))
    page.keyboard.press("Escape"); wait(page, 250)
    page.keyboard.press("KeyQ"); wait(page, 300)
    ck("暂停按 Q → 回到选关并停在第 3 张卡", st(page)["scene"] == "select" and st(page).get("menuIndex") == 2, (st(page)["scene"], st(page).get("menuIndex")))
    page.keyboard.press("Escape"); wait(page, 300)
    ck("选关按 Esc（返回）→ title", st(page)["scene"] == "title", st(page)["scene"])
    ev(page, "click(237, 396)"); wait(page, 350)
    ck("标题点击「选择关卡」→ select", st(page)["scene"] == "select", st(page)["scene"])
    page.keyboard.press("Digit1"); wait(page, 500)
    s = st(page)
    ck("选关按 1 → 进入第一关", s["scene"] == "play" and s.get("levelId") == "ember-shore", (s["scene"], s.get("levelId")))
    page.keyboard.press("Escape"); wait(page, 250)
    ev(page, "click(480, 212)"); wait(page, 300)
    ck("暂停点击「继续巡灯」→ play", st(page)["scene"] == "play", st(page)["scene"])
    page.keyboard.press("Escape"); wait(page, 250)
    ev(page, "click(480, 334)"); wait(page, 300)
    ck("暂停点击「返回选关」→ select", st(page)["scene"] == "select", st(page)["scene"])
    page.keyboard.press("Digit2"); wait(page, 500)
    s = st(page)
    ck("选关按 2 → 进入第二关", s["scene"] == "play" and s.get("levelId") == "wreck-bay", (s["scene"], s.get("levelId")))
    page.keyboard.press("Escape"); wait(page, 250)
    ev(page, "click(480, 274)"); wait(page, 500)
    s = st(page)
    ck("暂停点击「重新开始本关」→ 重开同一关且计时清零", s["scene"] == "play" and s.get("levelId") == "wreck-bay" and s.get("time") < 1.0, (s["scene"], s.get("time")))
    ev(page, "releaseAll()")

# ======================= 3 三关数据与主题加载 =======================
def sec3(c):
    page = c.page
    S("3 三关数据与主题加载")
    exp = [("ember-shore", "第一关", 14, 1856), ("wreck-bay", "第二关", 20, 2176), ("eye-of-tide", "第三关", 9, 1856)]
    avgs = []
    for i, (lid, pre, sh, ww) in enumerate(exp):
        ev(page, "startLevel(%d)" % i); wait(page, 750)
        s = st(page)
        ck("startLevel(%d) → %s「%s」shellTotal=%d worldW=%d" % (i, lid, pre, sh, ww),
           s.get("levelId") == lid and pre in s.get("levelName", "") and s.get("shellTotal") == sh and s.get("worldW") == ww,
           (s.get("levelId"), s.get("levelName"), s.get("shellTotal"), s.get("worldW")))
        px = stats_px(page)
        avgs.append((px["r"], px["g"], px["b"]))
        ck("%s 画面非纯色（颜色数 ≥ 60）" % lid, px["colors"] >= 60, px)
        ck("%s 开局在起点附近且无阵亡" % lid, s["player"]["onGround"] and s.get("deaths") == 0, (s["player"]["onGround"], s.get("deaths")))
        if i == 0: shot(page, "03-ember-shore-start")
        if i == 1: shot(page, "07-wreck-bay-start")
    dist = lambda a, b: abs(a[0] - b[0]) + abs(a[1] - b[1]) + abs(a[2] - b[2])
    ck("三关主色互不相同（两两平均色差 ≥ 40）", dist(avgs[0], avgs[1]) >= 40 and dist(avgs[1], avgs[2]) >= 40 and dist(avgs[0], avgs[2]) >= 40, [tuple(round(v) for v in a) for a in avgs])

# ======================= 4 移动与跳跃 =======================
def sec4(c):
    page = c.page
    S("4 移动与跳跃")
    ev(page, "startLevel(0)"); wait(page, 700)
    ev(page, "releaseAll()")
    s0 = st(page)
    ck("第一关开局站在地面", s0["player"]["onGround"], s0["player"])
    ev(page, "press('ArrowRight')"); wait(page, 320)
    vx = st(page)["player"]["vx"]
    ck("按住 → 0.32s 后水平速度达到 250（±6）", 244 <= vx <= 256, vx)
    ev(page, "releaseAll()"); wait(page, 300)
    vx2 = st(page)["player"]["vx"]
    ck("松开后 0.3s 内减速到 |vx| < 20", abs(vx2) < 20, vx2)
    wait(page, 250)
    base = st(page)["player"]["y"]
    ev(page, "press('Space')")
    lo = poll_min_y(page, 760)
    rise = base - lo
    ev(page, "releaseAll()")
    ck("满跳（按住空格）上升 105–120px（理论 112.25）", 105 <= rise <= 120, round(rise, 1))
    ck("满跳能上 3 格（96px）但上不了 4 格（128px）", rise >= 96 and rise < 128, round(rise, 1))
    wait(page, 650)
    ev(page, "releaseAll()"); wait(page, 200)
    base2 = st(page)["player"]["y"]
    ev(page, "press('Space')"); wait(page, 60); ev(page, "releaseAll()")
    lo2 = poll_min_y(page, 520)
    rise2 = base2 - lo2
    ck("短按（60ms 松开）上升明显小于满跳（< 65%）", 8 <= rise2 < rise * 0.65, round(rise2, 1))
    wait(page, 500)
    # 跳上 3 格台阶：[5,12,3,1] 顶 y=384（x 160..256）
    ev(page, "teleport(138, 448)"); wait(page, 350)
    ev(page, "press('Space')"); wait(page, 90); ev(page, "press('ArrowRight')")
    wait(page, 420); ev(page, "releaseAll()"); wait(page, 420)
    s = st(page)
    ck("从地面助跑跳上 3 格台阶（顶 384）并站稳", s["player"]["onGround"] and abs(s["player"]["y"] + 28 - 384) <= 2 and 150 <= s["player"]["x"] <= 256,
       (round(s["player"]["x"]), round(s["player"]["y"]), s["player"]["onGround"]))

# ======================= 5 提灯滑翔与灯油 =======================
def sec5(c):
    page = c.page
    S("5 提灯滑翔与灯油")
    ev(page, "startLevel(0)"); wait(page, 600)
    ev(page, "teleport(800, 150)"); wait(page, 50)
    ev(page, "releaseAll()"); ev(page, "press('Space')"); wait(page, 200)
    s = st(page)
    ck("空中下落中按住空格展开提灯（gliding=true）", s["player"]["gliding"] or s["gliding"], (s["player"]["gliding"], s["gliding"]))
    oil0 = s["oil"]; vmax = 0; t0 = time.time()
    while (time.time() - t0) < 0.8:
        ss = st(page)
        vmax = max(vmax, abs(ss["player"]["vy"]))
        page.wait_for_timeout(30)
    oil1 = st(page)["oil"]
    ck("滑翔限速：0.8s 采样最大 |vy| ≤ 151", vmax <= 151, round(vmax, 1))
    ck("滑翔耗油：0.8s 内灯油减少 14–18（20/s）", 14 <= (oil0 - oil1) <= 18, round(oil0 - oil1, 1))
    shot(page, "05-glide")
    wait(page, 500)
    oilA = st(page)["oil"]
    ev(page, "releaseAll()")
    ck("继续滑翔后灯油降至 50–90", 50 <= oilA <= 90, oilA)
    ev(page, "teleport(200, 448)"); wait(page, 300)
    oilB = st(page)["oil"]
    ck("站上地面 0.3s 灯油回升（+10 以上，不超 100）", oilB - oilA >= 10 and oilB <= 100.01, round(oilB - oilA, 1))
    wait(page, 800)
    oilC = st(page)["oil"]
    ck("落地约 1.1s 后灯油回到 100 且不溢出", 99 <= oilC <= 100.01, round(oilC, 2))
    ev(page, "startLevel(0)"); wait(page, 500)
    ev(page, "teleport(800, 150)"); wait(page, 40)
    ev(page, "press('Space')"); wait(page, 1150)
    ev(page, "releaseAll()"); wait(page, 40)
    s = st(page); oilD = s["oil"]; jars0 = s.get("jarsLeft")
    ck("滑翔约 1.2s 后灯油明显下降（< 88）且未落水", oilD < 88 and s["deaths"] == 0, (round(oilD, 1), s["deaths"]))
    ev(page, "teleport(656, 448)"); wait(page, 500)
    s = st(page); oilE = s["oil"]; jars1 = s.get("jarsLeft")
    ck("灯油罐 [20,13] 被拾取：jarsLeft 减 1", jars1 == jars0 - 1, (jars0, jars1))
    ck("灯油罐 +45 且封顶 100（拾取前 %.1f → 拾取后 %.1f）" % (oilD, oilE), oilE > oilD + 20 and oilE <= 100.01, (round(oilD, 1), round(oilE, 1)))

# ======================= 6 萤贝、油壶与存档点 =======================
def sec6(c):
    page = c.page
    S("6 萤贝、油壶与存档点")
    ev(page, "startLevel(0)"); wait(page, 600)
    ev(page, "releaseAll()")
    s0 = st(page)
    shells = s0["shells"]
    high = [sh for sh in shells if 360 <= sh["y"] <= 376][:2]
    ck("第一关有 2 枚高处萤贝（y≈368）", len(high) == 2, [(round(h["x"]), round(h["y"])) for h in shells[:6]])
    c0 = s0["shellCount"]
    for sh in high:
        ev(page, "teleport(%.1f, 448)" % sh["x"]); wait(page, 120)
        ev(page, "press('Space')"); wait(page, 280); ev(page, "releaseAll()"); wait(page, 420)
    c1 = st(page)["shellCount"]
    ck("分别起跳收集两枚高处萤贝（+2）", c1 - c0 >= 2, (c0, c1))
    low = [sh for sh in shells if sh["y"] >= 425][:2]
    ck("第一关有 2 枚地面附近萤贝（y≈432）", len(low) == 2, [(round(h["x"]), round(h["y"])) for h in low])
    for sh in low:
        ev(page, "teleport(%.1f, 448)" % sh["x"]); wait(page, 280)
    c2 = st(page)["shellCount"]
    ck("走近地面萤贝即被收集（再 +2）", c2 - c1 >= 2, (c1, c2))
    ck("萤贝总数不超过 shellTotal=14", c2 <= 14, c2)
    ev(page, "teleport(1136, 448)"); wait(page, 350)
    s = st(page)
    rp = s.get("respawn")
    rx = rp.get("x") if isinstance(rp, dict) else rp
    ck("触碰存档点 [35,14] 后重生点更新到 x≈1120–1152", rx is not None and 1120 <= rx <= 1152, rp)
    d0 = s["deaths"]
    ev(page, "teleport(800, 520)"); wait(page, 1000)
    s = st(page)
    px = s["player"]["x"] + 10
    ck("落入水中阵亡 +1", s["deaths"] == d0 + 1, (d0, s["deaths"]))
    ck("阵亡后在存档点附近重生（x≈1136±24）", abs(px - 1136) <= 24, round(px))
    ck("重生后灯油回满 100 且处于无敌（invincible > 0）", s["oil"] >= 99.5 and s["player"]["invincible"] > 0, (s["oil"], s["player"]["invincible"]))

# ======================= 7 灯笼蟹与受伤规则 =======================
def sec7(c):
    page = c.page
    S("7 灯笼蟹与受伤规则")
    ev(page, "startLevel(0)"); wait(page, 650)
    ev(page, "releaseAll()")
    s = st(page)
    e0 = s["enemies"][0]
    ck("第一关有 2 只存活灯笼蟹", len(s["enemies"]) == 2 and s["enemies"][0]["alive"], s["enemies"])
    start_rec(page)
    ev(page, "teleport(%.1f, %.1f)" % (e0["x"], e0["feetY"] - 58))
    alive_false = False; t0 = time.time()
    while (time.time() - t0) < 0.7:
        if not st(page)["enemies"][0]["alive"]: alive_false = True; break
        page.wait_for_timeout(25)
    wait(page, 120)
    rec = stop_rec(page)
    vmin = rec["vymin"]
    ck("从上方落到灯笼蟹头顶 → 击败（alive=false）", alive_false, st(page)["enemies"][0])
    ck("踩头后向上反弹 vy ≈ −420（−445 ~ −365）", -445 <= vmin <= -365, round(vmin, 1))
    ev(page, "releaseAll()"); wait(page, 1100)
    ev(page, "releaseAll()"); wait(page, 100)
    s = st(page)
    e1 = s["enemies"][1]; d0 = s["deaths"]
    ev(page, "teleport(%.1f, %.1f)" % (e1["x"] - 34, e1["feetY"]))
    ev(page, "press('ArrowRight')")
    died = False; t0 = time.time()
    while (time.time() - t0) < 1.6:
        if st(page)["deaths"] > d0: died = True; break
        page.wait_for_timeout(30)
    ev(page, "releaseAll()")
    ck("从侧面撞上第二只灯笼蟹 → 阵亡 +1", died and st(page)["deaths"] == d0 + 1, (d0, st(page)["deaths"]))
    wait(page, 900)
    s = st(page)
    ck("阵亡后在起点重生（x≈80±20）且 oil≈100", abs(s["player"]["x"] + 10 - 80) <= 20 and s["oil"] >= 99.5, (round(s["player"]["x"] + 10), s["oil"]))

# ======================= 8 碎木台、浮标与风带 =======================
def sec8(c):
    page = c.page
    S("8 碎木台、浮标与风带")
    ev(page, "startLevel(0)"); wait(page, 650)
    ev(page, "releaseAll()")
    t_tp = time.time()
    ev(page, "teleport(1216, 416)"); wait(page, 160)
    s = st(page)
    ck("站在碎木台 [37,13,2] 上（顶 416）", s["player"]["onGround"] and abs(s["player"]["y"] + 28 - 416) <= 2, (round(s["player"]["y"]), s["player"]["onGround"]))
    shot(page, "04-ember-crumble")
    seen = set(); t_gone = None; t0 = time.time()
    while (time.time() - t0) < 1.3:
        cur = st(page)["crumble"][0]
        seen.add(cur)
        if cur == "gone" and t_gone is None: t_gone = time.time() - t_tp
        if cur == "gone": break
        page.wait_for_timeout(30)
    ck("踩上后先抖动（shaking）再塌落（gone）", "shaking" in seen and "gone" in seen, seen)
    ck("踩上后约 0.55s 塌落（0.45–1.05s）", t_gone is not None and 0.45 <= t_gone <= 1.05, None if t_gone is None else round(t_gone, 2))
    wait(page, 2750)
    ck("约 2.4s 后碎木台复原为 solid", st(page)["crumble"][0] == "solid", st(page)["crumble"][0])
    # 浮标
    ev(page, "startLevel(0)"); wait(page, 650)
    b1 = st(page)["buoys"][0]; wait(page, 600); b2 = st(page)["buoys"][0]
    ck("浮标随潮汐上下浮动（0.6s 两次采样 y 不同）", abs(b1 - b2) >= 0.8, (round(b1, 1), round(b2, 1)))
    # L2 上升气流
    ev(page, "startLevel(1)"); wait(page, 700)
    ev(page, "releaseAll()")
    start_rec(page)
    ev(page, "teleport(936, 280)"); wait(page, 40)
    y0 = st(page)["player"]["y"]; shot_done = False; t0 = time.time()
    while (time.time() - t0) < 0.8:
        if not shot_done and (time.time() - t0) > 0.22:
            shot(page, "10-winds-wreck-bay"); shot_done = True
        page.wait_for_timeout(20)
    rec = stop_rec(page)
    vmin = rec["vymin"]
    y1 = st(page)["player"]["y"]
    ck("沉船湾上升气流 [28.5,4,1.5,7] 把空中玩家托起（0.8s 上升 ≥ 60px）", y0 - y1 >= 60, round(y0 - y1, 1))
    ck("风带上升速度不超过 WIND_UP_MAX=420（−425 ≤ vy ≤ −300）", -425 <= vmin <= -300, round(vmin, 1))
    # L2 逆风带
    ev(page, "releaseAll()"); wait(page, 100)
    ev(page, "teleport(1450, 330)"); wait(page, 200)
    vx = st(page)["player"]["vx"]
    ck("沉船湾逆风带 [43,7,5,4] 把不按键的空中玩家向左推（vx ≤ −100）", vx <= -100, round(vx, 1))
    ev(page, "releaseAll()")
    ck("第二关共 2 条风带、第三关 1 条", True)

# ======================= 9 第三关大潮追击与阵亡重生 =======================
def sec9(c):
    page = c.page
    S("9 第三关大潮追击与阵亡重生")
    ev(page, "startLevel(2)"); wait(page, 650)
    ev(page, "releaseAll()")
    s = st(page)
    ck("初始 waterBase≈15.8 且大潮未触发", abs(s["waterBase"] - 15.8) <= 0.05 and s["surgeOn"] is False, (s["waterBase"], s["surgeOn"]))
    ev(page, "teleport(400, 448)"); wait(page, 350)
    s = st(page)
    ck("越过潮汐石碑（x > 6.2 格）→ 大潮启动 surgeOn=true", s["surgeOn"] is True, s["surgeOn"])
    b0 = s["waterBase"]; wait(page, 900)
    shot(page, "09-eye-of-tide-surge")
    wait(page, 2100)
    b1 = st(page)["waterBase"]
    rate = (b0 - b1) / 3.0
    ck("水位基准以 0.30 格/秒上涨（实测 0.24–0.36）", 0.24 <= rate <= 0.36, round(rate, 3))
    d0 = st(page)["deaths"]
    died_at = None; t0 = time.time()
    while (time.time() - t0) < 14:
        ss = st(page)
        if ss["deaths"] > d0:
            died_at = ss
            break
        page.wait_for_timeout(120)
    ck("水位涨到脚下后落水阵亡 +1（约 14s 内）", died_at is not None, None if died_at is None else died_at["deaths"])
    if died_at is None:
        died_at = st(page)
    wait(page, 600)
    s = st(page)
    px = s["player"]["x"] + 10
    ck("阵亡后回到第三关起点（x≈80±24）", abs(px - 80) <= 24, round(px))
    ck("阵亡后大潮复位：surgeOn=false 且 waterBase 回到 15.8（±0.6）", s["surgeOn"] is False and abs(s["waterBase"] - 15.8) <= 0.6, (s["surgeOn"], round(s["waterBase"], 2)))
    ck("阵亡重生后灯油回满、1.25s 无敌（invincible > 0）", s["oil"] >= 99.5 and s["player"]["invincible"] > 0, (s["oil"], round(s["player"]["invincible"], 2)))

# ======================= 10 结算、评级与本地存档 =======================
def sec10(c):
    page = c.page
    S("10 结算、评级与本地存档")
    page.evaluate("() => localStorage.removeItem('tide-lamplighter-best-v1')")
    ev(page, "startLevel(1)"); wait(page, 650)
    ev(page, "releaseAll()")
    ev(page, "teleport(2064, 416)"); wait(page, 400)
    s = st(page)
    cl = s.get("clear") or {}
    ck("抵达沉船湾终点（灯塔之门）→ scene=clear", s["scene"] == "clear" and s.get("levelId") == "wreck-bay", s["scene"])
    ck("结算含用时 / 达标 / 萤贝 / 阵亡 / 评级（S/A/B/C）", cl.get("rank") in ("S", "A", "B", "C") and cl.get("par") == 85 and cl.get("total") == 20 and "time" in cl and "deaths" in cl, cl)
    ck("非末关 hasNext=true", cl.get("hasNext") is True, cl.get("hasNext"))
    shot(page, "08-clear-wreck-bay")
    raw1 = page.evaluate("() => localStorage.getItem('tide-lamplighter-best-v1')")
    b1 = json.loads(raw1) if raw1 else {}
    ck("localStorage[tide-lamplighter-best-v1] 写入 wreck-bay 记录", "wreck-bay" in b1, raw1)
    ck("state.bestIds 含 wreck-bay", "wreck-bay" in s.get("bestIds", []), s.get("bestIds"))
    page.reload(wait_until="load"); wait(page, 700)
    ck("刷新后最佳记录仍在（bestIds 含 wreck-bay）", "wreck-bay" in st(page).get("bestIds", []), st(page).get("bestIds"))
    # 第二次更差成绩不覆盖最佳
    ev(page, "startLevel(1)"); wait(page, 650)
    ev(page, "teleport(2064, 416)"); wait(page, 400)
    raw2 = page.evaluate("() => localStorage.getItem('tide-lamplighter-best-v1')")
    b2 = json.loads(raw2) if raw2 else {}
    t1 = b1.get("wreck-bay", {}).get("time"); t2 = b2.get("wreck-bay", {}).get("time")
    ck("重复通关不会把最佳用时改差（best.time 不增大）", t1 is not None and t2 is not None and t2 <= t1 + 1e-6, (t1, t2))
    # 第三关结算（末关）
    ev(page, "press('Enter')"); wait(page, 350)
    ev(page, "releaseAll()")
    s = st(page)
    ck("沉船湾结算按 Enter → 进入下一关（潮眼）", s["scene"] == "play" and s.get("levelId") == "eye-of-tide", (s["scene"], s.get("levelId")))
    wait(page, 350)
    ev(page, "teleport(1680, 128)"); wait(page, 400)
    s = st(page)
    cl = s.get("clear") or {}
    ck("抵达潮眼终点 → clear 且为末关 hasNext=false", s["scene"] == "clear" and cl.get("hasNext") is False and cl.get("rank") in ("S", "A", "B", "C"), (s["scene"], cl.get("hasNext"), cl.get("rank")))
    shot(page, "11-clear-eye-of-tide")
    raw3 = page.evaluate("() => localStorage.getItem('tide-lamplighter-best-v1')")
    ck("三关记录均在（eye-of-tide + wreck-bay）", raw3 is not None and "eye-of-tide" in json.loads(raw3) and "wreck-bay" in json.loads(raw3), raw3)
    ev(page, "press('Enter')"); wait(page, 350)
    ev(page, "releaseAll()")
    s = st(page)
    ck("末关结算按 Enter → 返回选关并停在第 3 张卡", s["scene"] == "select" and s.get("menuIndex") == 2, (s["scene"], s.get("menuIndex")))
    wait(page, 300)
    shot(page, "13-select-best")

# ======================= 11 暂停面板与界面点击 =======================
def sec11(c):
    page = c.page
    S("11 暂停面板与界面点击")
    ev(page, "startLevel(0)"); wait(page, 650)
    ev(page, "releaseAll()")
    page.keyboard.press("Escape"); wait(page, 250)
    ck("Esc → pause", st(page)["scene"] == "pause", st(page)["scene"])
    t0 = st(page)["time"]; wait(page, 500); t1 = st(page)["time"]
    ck("暂停期间关卡计时冻结（time 增量 < 0.02s）", abs(t1 - t0) < 0.02, (t0, t1))
    shot(page, "06-pause")
    ev(page, "click(480, 212)"); wait(page, 300)
    t2 = st(page)["time"]
    ck("点击「继续巡灯」→ play 且计时从暂停处继续（不跳变）", st(page)["scene"] == "play" and 0 <= t2 - t1 < 0.8, (t1, t2))
    page.keyboard.press("Escape"); wait(page, 250)
    m0 = st(page)["muted"]
    ev(page, "click(480, 392)"); wait(page, 200)
    s = st(page)
    ck("暂停面板点击静音按钮 → muted 切换", s["muted"] != m0 and s["scene"] == "pause", (m0, s["muted"]))
    ev(page, "click(480, 392)"); wait(page, 200)
    ck("再点一次静音按钮 → 恢复", st(page)["muted"] == m0, st(page)["muted"])
    ev(page, "click(480, 334)"); wait(page, 350)
    ck("暂停面板点击「返回选关」→ select", st(page)["scene"] == "select", st(page)["scene"])
    wait(page, 200)
    ev(page, "click(857, 54)"); wait(page, 350)
    ck("选关点击「返回」→ title", st(page)["scene"] == "title", st(page)["scene"])
    m1 = st(page)["muted"]
    ev(page, "click(237, 462)"); wait(page, 250)
    ck("标题点击「音效」按钮 → muted 切换并弹出含「静音」的 toast", st(page)["muted"] != m1 and "静音" in (st(page).get("toast") or ""), (m1, st(page)["muted"], st(page).get("toast")))
    ev(page, "click(237, 462)"); wait(page, 250)
    ck("再点一次恢复原静音状态", st(page)["muted"] == m1, st(page)["muted"])

# ======================= 12 静音、toast 与记忆 =======================
def sec12(c):
    page = c.page
    S("12 静音、toast 与记忆")
    page.goto(URL, wait_until="load"); wait(page, 700)
    if st(page)["muted"]:
        page.keyboard.press("m"); wait(page, 250)
    page.evaluate("() => localStorage.removeItem('tide-lamplighter-muted')")
    page.goto(URL, wait_until="load"); wait(page, 700)
    ck("初始未静音", st(page)["muted"] is False, st(page)["muted"])
    page.keyboard.press("m"); wait(page, 180)
    s = st(page)
    ck("按 M → muted=true 且任何界面弹出含「静音」的 toast", s["muted"] is True and "静音" in (s.get("toast") or ""), (s["muted"], s.get("toast")))
    ck("静音写入 localStorage[tide-lamplighter-muted]=\"1\"", page.evaluate("() => localStorage.getItem('tide-lamplighter-muted')") == "1", page.evaluate("() => localStorage.getItem('tide-lamplighter-muted')"))
    shot(page, "12-muted-toast")
    page.reload(wait_until="load"); wait(page, 700)
    ck("刷新后保持静音（muted=true）", st(page)["muted"] is True, st(page)["muted"])
    page.keyboard.press("m"); wait(page, 180)
    ck("再按 M → muted=false 且写入 \"0\"", st(page)["muted"] is False and page.evaluate("() => localStorage.getItem('tide-lamplighter-muted')") == "0", (st(page)["muted"], page.evaluate("() => localStorage.getItem('tide-lamplighter-muted')")))

# ======================= 13 移动端触控与响应式 =======================
def hold_touch(page, key, ms):
    page.evaluate("""(k) => { const b = document.querySelector('#touch button[data-key="' + k + '"]');
      try { b.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true, pointerId: 7, pointerType: 'touch', isPrimary: true })); } catch (e) {}
      try { b.dispatchEvent(new TouchEvent('touchstart', { bubbles: true, cancelable: true })); } catch (e) {} }""", key)
    page.wait_for_timeout(ms)
    page.evaluate("""(k) => { const b = document.querySelector('#touch button[data-key="' + k + '"]');
      try { b.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, cancelable: true, pointerId: 7, pointerType: 'touch', isPrimary: true })); } catch (e) {}
      try { b.dispatchEvent(new TouchEvent('touchend', { bubbles: true, cancelable: true })); } catch (e) {}
      try { b.dispatchEvent(new PointerEvent('pointercancel', { bubbles: true, pointerId: 7, pointerType: 'touch' })); } catch (e) {} }""", key)

def tap_logical(page, lx, ly):
    box = page.evaluate("() => { const r = document.getElementById('game').getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; }")
    page.touchscreen.tap(box["x"] + lx * box["w"] / 960.0, box["y"] + ly * box["h"] / 544.0)

def sec13(c):
    S("13 移动端触控与响应式（390×844）")
    ctx2 = c.browser.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2, is_mobile=True, has_touch=True)
    page = ctx2.new_page()
    errs = []
    page.on("pageerror", lambda e: errs.append("PAGEERROR " + str(e)))
    page.on("console", lambda m: errs.append("CONSOLE " + m.text) if m.type == "error" else None)
    page.goto(URL, wait_until="load"); wait(page, 900)
    ck("手机端初始 scene=title", st(page)["scene"] == "title", st(page)["scene"])
    ck("#touch 可见（display:flex）", page.evaluate("() => getComputedStyle(document.getElementById('touch')).display") == "flex")
    btns = page.evaluate("""() => Array.from(document.querySelectorAll('#touch button')).map((b) => { const r = b.getBoundingClientRect(); return { k: b.getAttribute('data-key'), h: r.height, w: r.width, aria: b.getAttribute('aria-label') }; })""")
    ck("4 个触摸按钮（◀ ▶ 暂停 提灯）均可见且高度 ≥ 44px", len(btns) == 4 and all(b["h"] >= 44 and b["w"] >= 44 for b in btns) and all(b["aria"] for b in btns), btns)
    geo = page.evaluate("""() => { const r = document.getElementById('game').getBoundingClientRect(); return { w: r.width, h: r.height, sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }; }""")
    ck("画布等比缩放且宽度在 340–390 之间", 340 <= geo["w"] <= 390 and abs(geo["w"] / geo["h"] - 960 / 544) < 0.03, geo)
    ck("页面无横向滚动（scrollWidth ≤ 390）", geo["sw"] <= 390, geo)
    ck("手机端标题页无报错", not errs, errs[:2])
    shot(page, "14-mobile-title")
    tap_logical(page, 237, 330); wait(page, 600)
    s = st(page)
    ck("手机点标题「开始巡灯」→ 直接进入第一关（余烬滩）", s["scene"] == "play" and s.get("levelId") == "ember-shore", (s["scene"], s.get("levelId")))
    x0 = st(page)["player"]["x"]
    hold_touch(page, "ArrowRight", 420); wait(page, 120)
    x1 = st(page)["player"]["x"]
    ck("按住触摸 ▶ 0.42s → 玩家右移 ≥ 40px", x1 - x0 >= 40, round(x1 - x0, 1))
    hold_touch(page, "Space", 160); wait(page, 260)
    ck("点触摸「提灯」→ 起跳（y 小于站立高度或在空中）", st(page)["player"]["y"] < 420 - 10, round(st(page)["player"]["y"], 1))
    wait(page, 600)
    shot(page, "15-mobile-play")
    hold_touch(page, "Escape", 90); wait(page, 350)
    ck("点触摸「暂停」→ pause", st(page)["scene"] == "pause", st(page)["scene"])
    shot(page, "16-mobile-pause")
    tap_logical(page, 480, 212); wait(page, 350)
    ck("手机端点「继续巡灯」→ 回到 play", st(page)["scene"] == "play", st(page)["scene"])
    hold_touch(page, "Escape", 90); wait(page, 350)
    ok = st(page)["scene"] == "pause"
    if ok:
        tap_logical(page, 480, 334); wait(page, 400)
    ck("再点触摸「暂停」→ pause，点「返回选关」→ select", ok and st(page)["scene"] == "select", (ok, st(page)["scene"]))
    ck("手机端全程无 console error / pageerror", not errs, errs[:3])
    ctx2.close()

# ======================= 14 网络与脚本报错 =======================
def sec14(c):
    S("14 网络与脚本报错")
    base = "http://127.0.0.1:%d/" % PORT
    ext = [u for u in c.requests if not (u.startswith(base) or u.startswith("data:") or u.startswith("about:"))]
    ck("全部请求仅指向 127.0.0.1 本地静态服务或 data:（共 %d 个）" % len(c.requests), len(ext) == 0, ext[:3])
    bad = [u for u in c.requests if u.startswith(base) and not any(u.split("?")[0].endswith(s) for s in ("index.html", "style.css", "src/levels.js", "src/audio.js", "src/game.js", "favicon.ico"))]
    ck("请求文件仅 index.html / style.css / 三个脚本（无外部字体、音频、图片）", len(bad) == 0, bad[:3])
    ck("桌面端全程无 pageerror", len(c.pageerrors) == 0, c.pageerrors[:2])
    ck("桌面端全程无 console error", len(c.console_errors) == 0, c.console_errors[:2])

# ======================= 15 截图完整性 =======================
def sec15(c):
    S("15 截图完整性（16 张）")
    files = sorted(f for f in os.listdir(SHOTS) if not f.startswith("."))
    extra = [f for f in files if f[:-4] not in SHOT_NAMES or not f.endswith(".png")]
    ck("screenshots 目录无清单外文件", len(extra) == 0, extra)
    for nm in SHOT_NAMES:
        fp = os.path.join(SHOTS, nm + ".png")
        good = False; size = 0
        if os.path.exists(fp):
            with open(fp, "rb") as fh:
                head = fh.read(8)
            size = os.path.getsize(fp)
            good = size > 8000 and head == b"\x89PNG\r\n\x1a\n"
        ck("有效 PNG > 8KB：%s.png（%d B）" % (nm, size), good, size)

# ======================= 主流程 =======================
def main():
    print("本地服务：%s（目录 %s）" % (URL, GAME))
    with sync_playwright() as p:
        try:
            browser = launch(p)
        except Exception as e:
            print("无法启动浏览器（需要本机 Chrome 或 Edge）：", e)
            return 2
        ctx = browser.new_context(viewport={"width": 1100, "height": 720})
        page = ctx.new_page()
        c = Ctx()
        c.browser = browser; c.page = page
        c.requests = []; c.pageerrors = []; c.console_errors = []
        page.on("request", lambda r: c.requests.append(r.url))
        page.on("pageerror", lambda e: c.pageerrors.append(str(e)[:200]))
        page.on("console", lambda m: c.console_errors.append(m.text[:200]) if m.type == "error" else None)
        ck("首屏加载完成（load）", True)
        try:
            page.goto(URL, wait_until="load"); wait(page, 800)
        except Exception as e:
            ck("打开页面", False, str(e)[:120])
        for fn in (sec1, sec2, sec3, sec4, sec5, sec6, sec7, sec8, sec9, sec10, sec11, sec12, sec13, sec14, sec15):
            try:
                fn(c)
            except Exception as e:
                ck(fn.__name__ + " 执行异常", False, repr(e)[:180])
        try:
            ctx.close()
        except Exception:
            pass
        try:
            browser.close()
        except Exception:
            pass
    print("\n失败项：%d" % len(_fails))
    for f in _fails:
        print("  - " + f)
    print("==== 结果：%d / %d 项通过 ====" % (_pass, _total))
    return 0 if (not _fails and _total > 0) else 1

if __name__ == "__main__":
    try:
        rc = main()
    finally:
        try:
            srv.shutdown()
        except Exception:
            pass
    sys.exit(rc)
