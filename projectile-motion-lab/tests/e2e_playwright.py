# -*- coding: utf-8 -*-
"""
tests/e2e_playwright.py — 《弹道实验室 · 抛体运动仿真台》端到端验收脚本

用法：
    python -X utf8 tests/e2e_playwright.py
（在题包根目录 deliverables/13489 下运行；也可从任意目录用完整路径运行）

依赖：Python 3.9+、playwright（pip install playwright）、本机已安装的 Chrome 或 Edge。
脚本会：
  1. 在 127.0.0.1 自动挑一个空闲端口起 python -m http.server 托管 site/（不联网、不装依赖）；
  2. 用无头浏览器打开页面，按 14 节逐项验收（加载 / 可访问性 / 读数 / 滑块 / 发射流程 / 对比 / 阻力与风 /
     数据表与 CSV / 主题 / 挑战 5 关 / 键盘 / 移动端 / 减少动态效果 / 截图）；
  3. 把 11 张截图写入 ../screenshots/；
  4. 末行输出「==== 结果：M / M 项通过 ====」，有失败时退出码为 1。
"""
import socket
import subprocess
import sys
import tempfile
import time
from pathlib import Path

try:
    sys.stdout.reconfigure(encoding="utf-8")
    sys.stderr.reconfigure(encoding="utf-8")
except Exception:
    pass

ROOT = Path(__file__).resolve().parent.parent
SITE = ROOT / "site"
SHOTS = ROOT / "screenshots"
SHOTS.mkdir(exist_ok=True)

# ---------------------------------------------------------------- 结果记录
RESULTS = []


def section(title):
    print("\n== " + title)


def check(cond, name, detail=""):
    ok = bool(cond)
    RESULTS.append((ok, name))
    line = ("  PASS  " if ok else "  FAIL  ") + name
    if detail != "" and (not ok or detail is True):
        line += "  —— " + str(detail)
    print(line)
    return ok


# ---------------------------------------------------------------- 静态服务器
def free_port():
    for _ in range(20):
        s = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
        s.bind(("127.0.0.1", 0))
        port = s.getsockname()[1]
        s.close()
        if port != 8792:  # 8792 留给其他题目的预览服务，避开
            return port
    raise RuntimeError("no free port")


def start_server(port):
    proc = subprocess.Popen(
        [sys.executable, "-m", "http.server", str(port), "--bind", "127.0.0.1", "--directory", str(SITE)],
        stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
    )
    for _ in range(100):
        try:
            c = socket.create_connection(("127.0.0.1", port), 0.2)
            c.close()
            return proc
        except OSError:
            time.sleep(0.1)
    proc.terminate()
    raise RuntimeError("http.server did not start on port %d" % port)


def launch_browser(p):
    last = None
    for kw in ({"channel": "chrome"}, {"channel": "msedge"}, {}):
        try:
            b = p.chromium.launch(headless=True, **kw)
            print("浏览器：chromium.launch(%s)" % (kw or "builtin"))
            return b
        except Exception as e:  # noqa: BLE001
            last = e
    raise RuntimeError("无法启动浏览器：%s" % last)


# ---------------------------------------------------------------- 页面小工具
def attach_errors(page, bag):
    page.on("console", lambda m: bag.append("console.%s: %s" % (m.type, m.text)) if m.type == "error" else None)
    page.on("pageerror", lambda e: bag.append("pageerror: %s" % e))
    page.on("response", lambda r: bag.append("http %d %s" % (r.status, r.url)) if r.status >= 400 else None)


def txt(page, sel):
    return page.locator(sel).inner_text().strip()


def lab(page, expr):
    return page.evaluate("() => { const L = window.__lab; return %s; }" % expr)


def wait_finished(page, timeout=30000):
    page.wait_for_function("() => window.__lab && window.__lab.shot && window.__lab.shot.finished === true", timeout=timeout)


def wait_running(page, timeout=5000):
    page.wait_for_function("() => window.__lab && window.__lab.shot && window.__lab.shot.running === true", timeout=timeout)


def set_range(page, id_, val):
    page.evaluate(
        "([id, v]) => { const el = document.getElementById(id); el.value = String(v); el.dispatchEvent(new Event('input', { bubbles: true })); }",
        [id_, val],
    )


def set_defaults(page):
    set_range(page, "in-v0", 30)
    set_range(page, "in-angle", 45)
    set_range(page, "in-h0", 0)
    set_range(page, "in-wind", 0)
    page.select_option("#in-env", "earth")
    page.select_option("#in-drag", "vacuum")
    page.wait_for_timeout(60)


def launch_and_finish(page, timeout=30000):
    page.locator("#btn-launch").click()
    wait_finished(page, timeout=timeout)
    page.wait_for_timeout(60)


def shot(page, name, scroll_to=None, settle=180):
    if scroll_to:
        page.locator(scroll_to).scroll_into_view_if_needed()
        page.wait_for_timeout(settle)
    path = SHOTS / name
    page.screenshot(path=str(path))
    return path


SHOT_NAMES = [
    "01-home-desktop.png", "02-launched-desktop.png", "03-chart-data-desktop.png", "04-compare-desktop.png",
    "05-challenge-hit-desktop.png", "06-drag-wind-desktop.png", "07-theme-dark-desktop.png",
    "08-mobile-home.png", "09-mobile-chart.png", "10-mobile-challenge.png", "11-mobile-compare.png",
]


# ================================================================ 主流程
def main():
    port = free_port()
    srv = start_server(port)
    base = "http://127.0.0.1:%d/index.html" % port
    print("静态服务：%s（site/ → %s）" % (base, SITE))
    from playwright.sync_api import sync_playwright

    try:
        with sync_playwright() as p:
            browser = launch_browser(p)

            # ------------------------------------------------------------ 1. 加载与资源
            section("1. 加载与资源（1440×900 桌面，浅色）")
            ctx = browser.new_context(viewport={"width": 1440, "height": 900}, color_scheme="light", locale="zh-CN")
            page = ctx.new_page()
            errs = []
            attach_errors(page, errs)
            resp = page.goto(base, wait_until="load")
            page.wait_for_timeout(350)
            check(resp is not None and resp.status == 200, "index.html 返回 HTTP 200", resp.status if resp else "no response")
            check(errs == [], "加载后无 console error / pageerror / HTTP ≥ 400", "; ".join(errs[:4]))
            check(page.title() == "弹道实验室 · 抛体运动仿真台", "页面标题正确", page.title())
            for cid in ("stage", "chart-height", "chart-speed"):
                n = page.evaluate(
                    "id => { const c = document.getElementById(id); const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let set = new Set(); for (let i = 0; i < d.length; i += 4 * 97) set.add(d[i] + ',' + d[i+1] + ',' + d[i+2] + ',' + d[i+3]); return set.size; }",
                    cid,
                )
                check(n >= 4, "画布 #%s 已绘制且非纯色（采样到的不同颜色 ≥ 4）" % cid, n)
            shot(page, "01-home-desktop.png")

            # ------------------------------------------------------------ 2. 结构与可访问性
            section("2. 结构与可访问性")
            n_h1 = page.locator("h1").count()
            check(n_h1 == 1 and "弹道实验室" in txt(page, "h1"), "唯一 h1 且含站点名", n_h1)
            check(page.locator("section").count() == 6, "6 个大节（首屏 / 实验台 / 对比 / 挑战 / 数据表 / 说明）", page.locator("section").count())
            unl = page.evaluate(
                "() => [...document.querySelectorAll('input[type=range]')].filter(el => !document.querySelector('label[for=\"' + el.id + '\"]')).map(el => el.id)"
            )
            check(page.locator("input[type=range]").count() == 4 and unl == [], "4 个滑块都有 label for 关联", unl)
            first_link = page.evaluate("() => { const a = document.querySelector('body a'); return a ? a.getAttribute('href') + '|' + a.className : ''; }")
            check(first_link == "#main|skip-link", "body 第一个链接是跳到 #main 的跳过链接", first_link)
            nameless = page.evaluate(
                "() => [...document.querySelectorAll('button')].filter(b => !b.textContent.trim() && !b.getAttribute('aria-label')).length"
            )
            check(nameless == 0 and page.locator("button").count() >= 18, "所有按钮都有可读名称（文本或 aria-label；共 %d 个）" % page.locator("button").count(), nameless)
            canv_bad = page.evaluate(
                "() => [...document.querySelectorAll('canvas')].filter(c => c.getAttribute('role') !== 'img' || !c.getAttribute('aria-label')).length"
            )
            check(canv_bad == 0 and page.locator("canvas").count() == 3, "3 个 canvas 均有 role=img 与 aria-label", canv_bad)
            dup = page.evaluate("() => { const ids = [...document.querySelectorAll('[id]')].map(e => e.id); return ids.length - new Set(ids).size; }")
            check(dup == 0, "页面内 id 无重复", dup)

            # ------------------------------------------------------------ 3. 初始读数与数据
            section("3. 初始读数、数据表与关卡（默认 30 m/s、45°、h0=0、地球、真空、无风）")
            check(txt(page, "#read-range") == "91.7 m", "射程读数 = 91.7 m", txt(page, "#read-range"))
            check(txt(page, "#read-apex") == "22.9 m", "最大高度读数 = 22.9 m", txt(page, "#read-apex"))
            check(txt(page, "#read-tflight") == "4.32 s", "飞行时间读数 = 4.32 s", txt(page, "#read-tflight"))
            check(txt(page, "#flight-status") == "未发射", "状态胶囊 = 未发射", txt(page, "#flight-status"))
            check(txt(page, "#read-live") == "0.00 s · 0.0 m · 30.0 m/s", "实时读数初始 = 0.00 s · 0.0 m · 30.0 m/s", txt(page, "#read-live"))
            rows = page.locator("#data-body tr").count()
            first_row = page.locator("#data-body tr").first.inner_text().replace("\t", " ").strip()
            last_row = page.locator("#data-body tr").last.inner_text().replace("\t", " ").strip()
            check(rows == 45, "数据表 45 行（每 0.1 s 一行 + 落地行）", rows)
            check(first_row.startswith("0.000 0.00 0.00") and last_row.startswith("4.325 91.74 0.00"), "数据表首行为 t=0、末行为落地瞬间（4.325 / 91.74 / 0.00）", first_row + " … " + last_row)
            check(page.locator(".level-btn").count() == 5, "关卡按钮 5 个", page.locator(".level-btn").count())
            check(txt(page, "#compare-count") == "0 / 3", "对比计数初始 0 / 3", txt(page, "#compare-count"))
            pp = lab(page, "L.params")
            check(pp == {"v0": 30, "angleDeg": 45, "h0": 0, "env": "earth", "drag": "vacuum", "wind": 0}, "window.__lab.params 为默认参数", pp)

            # ------------------------------------------------------------ 4. 滑块与解析读数
            section("4. 滑块改参数 → 解析解读数同步")
            set_range(page, "in-v0", 40)
            page.wait_for_timeout(80)
            check(txt(page, "#read-range") == "163.1 m" and txt(page, "#read-apex") == "40.8 m" and txt(page, "#read-tflight") == "5.77 s", "v0=40、θ=45°：163.1 m / 40.8 m / 5.77 s（R = v0²/g）", [txt(page, "#read-range"), txt(page, "#read-apex"), txt(page, "#read-tflight")])
            set_range(page, "in-angle", 30)
            page.wait_for_timeout(80)
            check(txt(page, "#read-range") == "141.2 m" and txt(page, "#read-apex") == "20.4 m" and txt(page, "#read-tflight") == "4.08 s", "θ=30°：141.2 m / 20.4 m / 4.08 s（R = v0² sin60° / g）", [txt(page, "#read-range"), txt(page, "#read-apex"), txt(page, "#read-tflight")])
            page.select_option("#in-env", "moon")
            page.wait_for_timeout(80)
            check(txt(page, "#read-range") == "855.3 m" and txt(page, "#read-apex") == "123.5 m" and txt(page, "#read-tflight") == "24.69 s", "切到月球（g=1.62）：855.3 m / 123.5 m / 24.69 s", [txt(page, "#read-range"), txt(page, "#read-apex"), txt(page, "#read-tflight")])
            page.select_option("#in-env", "earth")
            set_range(page, "in-v0", 30)
            set_range(page, "in-angle", 45)
            set_range(page, "in-h0", 20)
            page.wait_for_timeout(80)
            check(txt(page, "#read-range") == "108.6 m" and txt(page, "#read-apex") == "42.9 m" and txt(page, "#read-tflight") == "5.12 s", "h0=20 m：108.6 m / 42.9 m / 5.12 s（带发射高度的解析解）", [txt(page, "#read-range"), txt(page, "#read-apex"), txt(page, "#read-tflight")])
            set_range(page, "in-h0", 0)
            page.wait_for_timeout(80)
            check(txt(page, "#read-range") == "91.7 m" and txt(page, "#read-tflight") == "4.32 s", "恢复 h0=0 后回到 91.7 m / 4.32 s", txt(page, "#read-range"))

            # ------------------------------------------------------------ 5. 发射 / 暂停 / 单步 / 继续 / 落地
            section("5. 发射 → 飞行 → 暂停 → 单步 → 继续 → 落地 → 重置")
            page.locator("#btn-launch").click()
            wait_running(page)
            check(txt(page, "#flight-status") == "飞行中" and txt(page, "#btn-launch") == "暂停", "点「发射」后进入飞行中，按钮变「暂停」", txt(page, "#flight-status") + " / " + txt(page, "#btn-launch"))
            page.wait_for_timeout(900)
            shot(page, "02-launched-desktop.png", scroll_to="#lab", settle=120)
            t_fly = lab(page, "L.shot.time")
            check(t_fly > 0.5, "飞行中时间在推进（截图时 t=%.2f s）" % t_fly, t_fly)
            page.locator("#btn-launch").click()   # 暂停
            page.wait_for_timeout(80)
            check(txt(page, "#flight-status") == "已暂停" and txt(page, "#btn-launch") == "继续" and not page.locator("#btn-step").is_disabled(), "再点一次暂停：状态「已暂停」、按钮「继续」、单步可用", txt(page, "#flight-status") + " / " + txt(page, "#btn-launch"))
            t0 = lab(page, "L.shot.time")
            page.locator("#btn-step").click()
            t1 = lab(page, "L.shot.time")
            check(abs((t1 - t0) - 0.02) <= 0.002, "单步 +0.02 s（%.3f → %.3f）" % (t0, t1), round(t1 - t0, 4))
            page.locator("#btn-step").click()
            t2 = lab(page, "L.shot.time")
            check(abs((t2 - t1) - 0.02) <= 0.002, "再单步 +0.02 s（%.3f → %.3f）" % (t1, t2), round(t2 - t1, 4))
            page.locator("#btn-launch").click()   # 继续
            wait_finished(page)
            page.wait_for_timeout(80)
            check(txt(page, "#flight-status") == "已落地" and txt(page, "#btn-launch") == "发射" and page.locator("#btn-step").is_disabled(), "继续后落地：状态「已落地」、按钮回「发射」、单步禁用", txt(page, "#flight-status"))
            sub = txt(page, "#sub-range")
            check(sub == "本次结果（已落地）", "读数副标题切到「本次结果（已落地）」", sub)
            live = txt(page, "#read-live")
            check(live.startswith("4.32 s") and "0.0 m" in live and live.endswith("30.0 m/s"), "落地时实时读数 = 4.32 s · 0.0 m · 30.0 m/s", live)
            shot(page, "03-chart-data-desktop.png", scroll_to=".chart-card", settle=160)
            page.locator("#btn-reset").click()
            page.wait_for_timeout(80)
            check(txt(page, "#flight-status") == "未发射" and txt(page, "#sub-range") == "预测值（未发射）" and lab(page, "L.shot.time") == 0 and lab(page, "L.shot.finished") is False, "重置：回到未发射、t=0、读数副标题回「预测值（未发射）」", txt(page, "#sub-range"))

            # ------------------------------------------------------------ 6. 多弹对比
            section("6. 多弹对比（保存 ≤ 3、上限提示、删除、清空）")
            launch_and_finish(page)
            page.locator("#btn-save").click()
            page.wait_for_timeout(80)
            check("已保存第 1 发轨迹" in txt(page, "#save-msg") and txt(page, "#compare-count") == "1 / 3", "第 1 发保存成功（1 / 3）", txt(page, "#save-msg"))
            set_range(page, "in-v0", 40)
            launch_and_finish(page)
            page.locator("#btn-save").click()
            page.wait_for_timeout(80)
            check(txt(page, "#compare-count") == "2 / 3" and page.locator("#compare-body tr").count() == 2, "第 2 发保存成功（2 / 3，表格 2 行）", txt(page, "#compare-count"))
            set_range(page, "in-v0", 30)
            page.select_option("#in-drag", "medium")
            set_range(page, "in-wind", 8)
            launch_and_finish(page)
            page.locator("#btn-save").click()
            page.wait_for_timeout(80)
            check(txt(page, "#compare-count") == "3 / 3" and page.locator("#compare-body tr").count() == 3, "第 3 发保存成功（3 / 3，表格 3 行）", txt(page, "#compare-count"))
            page.locator("#btn-save").click()
            page.wait_for_timeout(80)
            msg4 = txt(page, "#save-msg")
            check("轨迹已达上限" in msg4 and lab(page, "L.saved.length") == 3, "第 4 次保存被拒绝并提示「轨迹已达上限（最多 3 发）」", msg4)
            shot(page, "04-compare-desktop.png", scroll_to="#compare", settle=160)
            page.locator("#compare-body .row-del").first.click()
            page.wait_for_timeout(80)
            check(txt(page, "#compare-count") == "2 / 3" and page.locator("#compare-body tr").count() == 2, "删除 1 条 → 2 / 3", txt(page, "#compare-count"))
            page.locator("#btn-clear").click()
            page.wait_for_timeout(80)
            check(txt(page, "#compare-count") == "0 / 3" and "已清空对比轨迹" in txt(page, "#save-msg") and page.locator("#compare-body tr.empty").count() == 1, "清空对比 → 0 / 3 并显示空行提示", txt(page, "#save-msg"))

            # ------------------------------------------------------------ 7. 阻力与风
            section("7. 空气阻力与风（只改读数与预测，不发射）")
            page.select_option("#in-drag", "medium")
            set_range(page, "in-wind", 0)
            page.wait_for_timeout(80)
            r1, a1, t1 = txt(page, "#read-range"), txt(page, "#read-apex"), txt(page, "#read-tflight")
            check(r1 == "60.2 m" and a1 == "18.0 m" and t1 == "3.82 s", "k=0.008 无风：60.2 m / 18.0 m / 3.82 s（小于真空 91.7 m）", [r1, a1, t1])
            check("RK4" in txt(page, "#sub-method"), "读数副标题注明 RK4 数值积分与阻力/风参数", txt(page, "#sub-method"))
            set_range(page, "in-wind", 8)
            page.wait_for_timeout(80)
            check(txt(page, "#read-range") == "72.1 m", "k=0.008 顺风 +8 m/s：射程 72.1 m（> 无风 60.2 m）", txt(page, "#read-range"))
            set_range(page, "in-wind", -8)
            page.wait_for_timeout(80)
            check(txt(page, "#read-range") == "46.5 m", "k=0.008 逆风 −8 m/s：射程 46.5 m（< 无风 60.2 m）", txt(page, "#read-range"))
            page.select_option("#in-drag", "vacuum")
            set_range(page, "in-wind", 8)
            page.wait_for_timeout(80)
            check(txt(page, "#read-range") == "91.7 m", "k=0（真空）时风 +8 m/s 不改变射程（仍 91.7 m）", txt(page, "#read-range"))
            set_defaults(page)
            page.wait_for_timeout(80)
            check(txt(page, "#read-range") == "91.7 m" and txt(page, "#read-tflight") == "4.32 s", "恢复默认参数后读数回到 91.7 m / 4.32 s", txt(page, "#read-range"))

            # ------------------------------------------------------------ 8. 数据表、Esc 与 CSV
            section("8. 数据表展开/收起、Esc 快捷键与 CSV 导出")
            check(lab(page, "L.dataOpen") is True and page.locator("#data-panel").is_visible(), "初始数据表展开", lab(page, "L.dataOpen"))
            page.locator("#btn-data").click()
            page.wait_for_timeout(60)
            check(lab(page, "L.dataOpen") is False and not page.locator("#data-panel").is_visible() and page.locator("#btn-data").get_attribute("aria-expanded") == "false", "点「收起数据表」：面板隐藏、aria-expanded=false", lab(page, "L.dataOpen"))
            page.locator("#btn-data").click()
            page.wait_for_timeout(60)
            check(lab(page, "L.dataOpen") is True and page.locator("#data-panel").is_visible(), "再点一次展开", lab(page, "L.dataOpen"))
            page.keyboard.press("Escape")
            page.wait_for_timeout(60)
            focused = page.evaluate("() => document.activeElement && document.activeElement.id")
            check(lab(page, "L.dataOpen") is False and not page.locator("#data-panel").is_visible(), "按 Esc 收起数据表", lab(page, "L.dataOpen"))
            check(focused == "btn-data", "收起后焦点回到「数据表」按钮", focused)
            page.locator("#btn-data").click()
            page.wait_for_timeout(60)
            csv_ok = {"name": "", "header": "", "lines": 0, "last": "", "cols_ok": False}
            try:
                with page.expect_download(timeout=8000) as dl:
                    page.locator("#btn-csv").click()
                d = dl.value
                csv_ok["name"] = d.suggested_filename
                with tempfile.TemporaryDirectory() as td:
                    fp = Path(td) / "out.csv"
                    d.save_as(str(fp))
                    content = fp.read_text(encoding="utf-8")
                lines = content.strip().split("\n")
                csv_ok["header"] = lines[0]
                csv_ok["lines"] = len(lines) - 1
                csv_ok["last"] = lines[-1]
                csv_ok["cols_ok"] = all(len(l.split(",")) == 6 for l in lines[1:])
                csv_ok["has_text"] = "已导出 CSV" in txt(page, "#save-msg")
            except Exception as e:  # noqa: BLE001
                csv_ok["error"] = str(e)[:160]
            check(csv_ok.get("name") == "projectile-earth-v0-30-angle-45-h0-0.csv", "导出 CSV 文件名 projectile-earth-v0-30-angle-45-h0-0.csv", csv_ok)
            check(csv_ok.get("header") == "t,x,y,vx,vy,speed" and csv_ok.get("cols_ok") is True and csv_ok.get("lines", 0) == 866, "CSV 表头 t,x,y,vx,vy,speed，866 行数据点、每行 6 列", csv_ok)
            check(str(csv_ok.get("last", "")).startswith("4.325,91.74,0.00") and csv_ok.get("has_text") is True, "CSV 末行为落地瞬间 4.325,91.74,0.00…，页面提示已导出", csv_ok)

            # ------------------------------------------------------------ 9. 主题
            section("9. 主题切换与持久化")
            check(lab(page, "L.theme") == "light" and page.evaluate("() => document.documentElement.getAttribute('data-theme')") == "light", "初始为浅色（data-theme=light）", lab(page, "L.theme"))
            page.locator("#btn-theme").click()
            page.wait_for_timeout(120)
            check(lab(page, "L.theme") == "dark" and page.evaluate("() => document.documentElement.getAttribute('data-theme')") == "dark" and txt(page, "#btn-theme") == "浅色" and page.locator("#btn-theme").get_attribute("aria-pressed") == "true", "点切换 → 深色（data-theme=dark，按钮变「浅色」）", lab(page, "L.theme"))
            check(page.evaluate("() => localStorage.getItem('lab-theme')") == "dark", "主题写入 localStorage 的 lab-theme=dark", page.evaluate("() => localStorage.getItem('lab-theme')"))
            page.reload(wait_until="load")
            page.wait_for_timeout(300)
            check(lab(page, "L.theme") == "dark" and page.evaluate("() => document.documentElement.getAttribute('data-theme')") == "dark", "刷新后仍为深色（持久化生效）", lab(page, "L.theme"))
            page.locator("#btn-theme").click()
            page.wait_for_timeout(120)
            check(lab(page, "L.theme") == "light" and page.evaluate("() => localStorage.getItem('lab-theme')") == "light", "再点切回浅色并存储 lab-theme=light", lab(page, "L.theme"))

            # ------------------------------------------------------------ 10. 挑战 5 关
            section("10. 目标挑战（锁参数、计分、5 关参考解 / 脱靶 / 次数与重置）")
            page.locator("#mode-challenge").click()
            page.wait_for_timeout(120)
            locked = page.locator("#in-env").is_disabled() and page.locator("#in-drag").is_disabled() and page.locator("#in-wind").is_disabled()
            check(lab(page, "L.shot.mode") == "challenge" and locked and page.locator("#lock-note").is_visible(), "进入挑战模式：环境/阻力/风锁定并显示锁定说明", lab(page, "L.shot.mode"))
            check(txt(page, "#mode-note").startswith("目标挑战：") and page.locator("#btn-enter-challenge").is_hidden(), "模式提示为「目标挑战：…锁定」，进入按钮隐藏", txt(page, "#mode-note"))
            check(txt(page, "#level-title").startswith("第 1 关") and "x = 63.6 m" in txt(page, "#level-target") and "y = 19.5 m" in txt(page, "#level-target") and "r = 6 m" in txt(page, "#level-target"), "第 1 关标题与靶位（63.6 / 19.5 / r=6）", txt(page, "#level-target"))
            check(lab(page, "L.params") == {"v0": 30, "angleDeg": 45, "h0": 0, "env": "earth", "drag": "vacuum", "wind": 0}, "第 1 关套用本关参数（地球 / 真空 / 无风，30/45/0）", lab(page, "L.params"))
            launch_and_finish(page)
            sc = lab(page, "L.shot.score")
            res = txt(page, "#level-result")
            check(sc and sc.get("points") == 100 and sc.get("ring") == "bull", "第 1 关 30/45/0 命中靶心 +100（d/r=%.4f）" % (sc.get("ratio", -1) if sc else -1), sc)
            check("命中靶心 +100" in res, "结果栏显示「命中靶心 +100 分（距靶心 …）」", res)
            check(lab(page, "L.totalScore") == 100 and lab(page, "L.levels[0].attemptsLeft") == 2 and not page.locator("#btn-next").is_hidden(), "总分 100、第 1 关剩 2 次机会、「下一关」按钮出现", [lab(page, "L.totalScore"), lab(page, "L.levels[0].attemptsLeft")])
            shot(page, "05-challenge-hit-desktop.png", scroll_to="#challenge", settle=160)
            page.locator("#btn-next").click()
            page.wait_for_timeout(100)
            check(lab(page, "L.shot.levelId") == 2 and txt(page, "#level-title").startswith("第 2 关"), "点「下一关」进入第 2 关", txt(page, "#level-title"))
            check(lab(page, "L.params") == {"v0": 30, "angleDeg": 45, "h0": 0, "env": "earth", "drag": "vacuum", "wind": 0}, "第 2 关为地球真空，参数重置为 30/45/0", lab(page, "L.params"))
            launch_and_finish(page)
            sc2 = lab(page, "L.shot.score")
            check(sc2 and sc2.get("points") == 0 and sc2.get("ring") == "miss" and "脱靶" in txt(page, "#level-result"), "第 2 关用 30/45/0（未调参数）脱靶 0 分（d/r=%.2f）" % (sc2.get("ratio", -1) if sc2 else -1), sc2)
            check(lab(page, "L.totalScore") == 100 and lab(page, "L.levels[1].attemptsLeft") == 2 and page.locator("#btn-next").is_hidden(), "脱靶后总分仍 100、第 2 关剩 2 次、不出现「下一关」", lab(page, "L.totalScore"))
            page.locator(".level-btn[data-level='4']").click()
            page.wait_for_timeout(100)
            env4 = txt(page, "#level-env")
            check(lab(page, "L.shot.levelId") == 4 and "地球" in env4 and "中阻力" in env4 and "顺风 +6" in env4 and lab(page, "L.params")["wind"] == 6, "第 4 关锁定地球 / 中阻力 k=0.008 / 顺风 +6 m/s", env4)
            set_range(page, "in-v0", 32)
            set_range(page, "in-angle", 40)
            launch_and_finish(page)
            sc4 = lab(page, "L.shot.score")
            check(sc4 and sc4.get("points") == 100 and "命中靶心 +100" in txt(page, "#level-result"), "第 4 关 32/40/0 命中靶心 +100（d/r=%.4f）" % (sc4.get("ratio", -1) if sc4 else -1), sc4)
            check(lab(page, "L.totalScore") == 200 and lab(page, "L.levels[3].attemptsLeft") == 2, "总分累加到 200、第 4 关剩 2 次", lab(page, "L.totalScore"))
            set_range(page, "in-v0", 70)
            launch_and_finish(page)
            sc4b = lab(page, "L.shot.score")
            check(sc4b and sc4b.get("points") == 0 and "脱靶" in txt(page, "#level-result"), "第 4 关 70/40/0 脱靶 0 分（d/r=%.2f）" % (sc4b.get("ratio", -1) if sc4b else -1), sc4b)
            set_range(page, "in-v0", 20)
            launch_and_finish(page)
            sc4c = lab(page, "L.shot.score")
            check(sc4c and sc4c.get("points") == 0 and lab(page, "L.levels[3].attemptsLeft") == 0 and not page.locator("#btn-retry").is_hidden(), "第 4 关 20/45/0 脱靶，3 次机会用完（剩 0 次）并出现「重置本关机会」", sc4c)
            page.locator("#btn-launch").click()
            page.wait_for_timeout(80)
            check("用完" in txt(page, "#level-result") and lab(page, "L.levels[3].attemptsLeft") == 0, "机会用完后再次发射被拦下并提示「本关 3 次机会已用完」", txt(page, "#level-result"))
            page.locator("#btn-retry").click()
            page.wait_for_timeout(80)
            check(lab(page, "L.levels[3].attemptsLeft") == 3 and page.locator("#btn-retry").is_hidden() and lab(page, "L.totalScore") == 200, "「重置本关机会」→ 第 4 关回到 3 次，总分保留 200", lab(page, "L.levels[3].attemptsLeft"))
            page.locator(".level-btn[data-level='3']").click()
            page.wait_for_timeout(100)
            env3 = txt(page, "#level-env")
            check(lab(page, "L.shot.levelId") == 3 and "月球" in env3 and "真空" in env3 and "183.9" in txt(page, "#level-target") and "37.6" in txt(page, "#level-target"), "第 3 关锁定月球 / 真空，靶位 183.9 / 37.6 / r=10", env3 + " | " + txt(page, "#level-target"))
            page.locator(".level-btn[data-level='5']").click()
            page.wait_for_timeout(100)
            env5 = txt(page, "#level-env")
            tgt5 = txt(page, "#level-target")
            check(lab(page, "L.shot.levelId") == 5 and "火星" in env5 and "轻阻力" in env5 and "逆风 -3" in env5 and "229.9" in tgt5 and "66.4" in tgt5, "第 5 关锁定火星 / 轻阻力 k=0.002 / 逆风 −3 m/s，靶位 229.9 / 66.4 / r=8", env5 + " | " + tgt5)
            set_range(page, "in-v0", 45)
            set_range(page, "in-angle", 38)
            set_range(page, "in-h0", 8)
            launch_and_finish(page, timeout=40000)
            sc5 = lab(page, "L.shot.score")
            check(sc5 and sc5.get("points") == 100 and lab(page, "L.totalScore") == 300, "第 5 关 45/38/8 命中靶心 +100，总分 300（d/r=%.4f）" % (sc5.get("ratio", -1) if sc5 else -1), sc5)
            page.locator("#mode-free").click()
            page.wait_for_timeout(100)
            unlocked = not page.locator("#in-env").is_disabled() and not page.locator("#in-drag").is_disabled() and not page.locator("#in-wind").is_disabled()
            check(lab(page, "L.shot.mode") == "free" and unlocked and page.locator("#lock-note").is_hidden(), "切回自由实验：环境 / 阻力 / 风解锁、锁定说明隐藏", lab(page, "L.shot.mode"))

            # ------------------------------------------------------------ 11. 键盘
            section("11. 键盘操作")
            set_defaults(page)
            page.wait_for_timeout(80)
            page.locator("#btn-launch").focus()
            page.keyboard.press("Enter")
            keyboard_started = False
            try:
                wait_running(page, timeout=3000)
                keyboard_started = True
            except Exception:  # noqa: BLE001
                keyboard_started = False
            check(keyboard_started, "焦点在「发射」按钮时按 Enter 即发射（表单提交）", txt(page, "#flight-status"))
            wait_finished(page)
            page.wait_for_timeout(60)
            check(txt(page, "#flight-status") == "已落地" and abs(lab(page, "L.shot.time") - 4.3248) < 0.01, "键盘发射后正常落地（t=4.32 s）", txt(page, "#flight-status"))

            # ------------------------------------------------------------ 12. 阻力 + 风的画面与深色主题截图
            section("12. 有阻力 + 顺风发射与深色主题截图")
            page.select_option("#in-drag", "medium")
            set_range(page, "in-wind", 8)
            launch_and_finish(page)
            rr = txt(page, "#read-range")
            check(rr == "72.1 m" and txt(page, "#sub-range") == "本次结果（已落地）", "k=0.008、风 +8 发射落地后射程读数 72.1 m", rr)
            shot(page, "06-drag-wind-desktop.png", scroll_to=".stage-card", settle=160)
            page.locator("#btn-theme").click()
            page.wait_for_timeout(150)
            page.evaluate("() => window.scrollTo(0, 0)")
            page.wait_for_timeout(200)
            shot(page, "07-theme-dark-desktop.png", scroll_to="#lab", settle=160)
            check(lab(page, "L.theme") == "dark", "深色主题下截图 07-theme-dark-desktop.png 已生成", lab(page, "L.theme"))
            check(errs == [], "桌面全流程结束：无 console error / pageerror / HTTP ≥ 400", "; ".join(errs[:4]))
            ctx.close()

            # ------------------------------------------------------------ 13. 移动端 390×844
            section("13. 移动端 390×844（触控目标、无横向滚动、挑战与对比）")
            mctx = browser.new_context(
                viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True,
                device_scale_factor=1, color_scheme="light", locale="zh-CN",
            )
            mp = mctx.new_page()
            merrs = []
            attach_errors(mp, merrs)
            mp.goto(base, wait_until="load")
            mp.wait_for_timeout(350)
            sw = mp.evaluate("() => document.documentElement.scrollWidth - window.innerWidth")
            check(sw <= 1, "390 px 宽度下无横向滚动（scrollWidth − innerWidth ≤ 1）", sw)
            check(mp.locator(".site-nav").is_hidden() and mp.locator("#btn-theme").is_visible(), "窄屏隐藏页内导航，主题按钮仍可见", "")
            tt = mp.evaluate(
                """() => {
                  const sel = ["#btn-launch","#btn-step","#btn-reset","#btn-save","#btn-csv","#btn-clear","#btn-theme",
                               "#mode-free","#mode-challenge",".level-btn","#in-env","#in-drag","#in-v0","#in-angle","#in-h0","#in-wind","#btn-data"];
                  const bad = []; let n = 0;
                  for (const s of sel) for (const el of document.querySelectorAll(s)) {
                    const r = el.getBoundingClientRect();
                    if (r.width === 0 || r.height === 0 || el.closest("[hidden]")) continue;
                    n++;
                    if (r.height < 43.5) bad.push(s + "=" + r.height.toFixed(1));
                  }
                  return { n, bad };
                }"""
            )
            check(tt["n"] >= 15 and tt["bad"] == [], "主要按钮 / 滑块 / 下拉 / 关卡按钮触控高度均 ≥ 44 px（共 %d 个）" % tt["n"], tt["bad"])
            mp.evaluate("() => window.scrollTo(0, 0)")
            mp.wait_for_timeout(150)
            shot(mp, "08-mobile-home.png")
            launch_and_finish(mp)
            shot(mp, "09-mobile-chart.png", scroll_to=".chart-card", settle=160)
            mp.locator(".level-btn[data-level='1']").click()
            mp.wait_for_timeout(200)
            mp.locator("#btn-launch").click()
            wait_finished(mp)
            mp.wait_for_timeout(120)
            msc = lab(mp, "L.shot.score")
            check(msc and msc.get("points") == 100 and "第 1 关" in txt(mp, "#level-title"), "移动端选第 1 关直接发射命中靶心 +100", msc)
            shot(mp, "10-mobile-challenge.png", scroll_to="#challenge", settle=160)
            mp.locator("#mode-free").click()
            mp.wait_for_timeout(100)
            set_defaults(mp)
            launch_and_finish(mp)
            for _ in range(3):
                mp.locator("#btn-save").click()
                mp.wait_for_timeout(60)
            check(txt(mp, "#compare-count") == "3 / 3" and lab(mp, "L.saved.length") == 3, "移动端保存 3 发轨迹（3 / 3）", txt(mp, "#compare-count"))
            shot(mp, "11-mobile-compare.png", scroll_to="#compare", settle=160)
            sw2 = mp.evaluate("() => document.documentElement.scrollWidth - window.innerWidth")
            check(sw2 <= 1, "移动端完整流程后仍无横向滚动", sw2)
            check(merrs == [], "移动端流程无 console error / pageerror / HTTP ≥ 400", "; ".join(merrs[:4]))
            mctx.close()

            # ------------------------------------------------------------ 14. 减少动态效果
            section("14. prefers-reduced-motion: reduce")
            rctx = browser.new_context(viewport={"width": 1280, "height": 800}, reduced_motion="reduce", color_scheme="light", locale="zh-CN")
            rp = rctx.new_page()
            rerrs = []
            attach_errors(rp, rerrs)
            rp.goto(base, wait_until="load")
            rp.wait_for_timeout(300)
            rp.locator("#btn-launch").click()
            rp.wait_for_timeout(60)
            rfin = lab(rp, "L.shot.finished")
            check(rfin is True, "开启「减少动态效果」后点发射立即完成（无逐帧动画）", rfin)
            rstatus = txt(rp, "#flight-status")
            check(rstatus == "已落地" and txt(rp, "#sub-range") == "本次结果（已落地）", "减少动态效果下状态直接显示「已落地」", rstatus)
            rt = lab(rp, "L.shot.time")
            check(abs(rt - 4.3248) < 0.01, "减少动态效果下时间直接到落地时刻 t=4.32 s", rt)
            check(rerrs == [], "减少动态效果页面无 console error / pageerror", "; ".join(rerrs[:4]))
            rctx.close()

            browser.close()

            # ------------------------------------------------------------ 15. 截图产物
            section("15. 截图产物（screenshots/，11 张）")
            for n in SHOT_NAMES:
                f = SHOTS / n
                ok = f.exists() and f.stat().st_size > 5000
                check(ok, "screenshots/" + n + " 存在且 > 5 KB", (str(f.stat().st_size) + " B") if f.exists() else "缺失")
    finally:
        try:
            srv.terminate()
            srv.wait(timeout=5)
        except Exception:  # noqa: BLE001
            pass

    passed = sum(1 for ok, _ in RESULTS if ok)
    total = len(RESULTS)
    failed = [n for ok, n in RESULTS if not ok]
    print("\n== 汇总")
    print("  通过 %d / %d" % (passed, total))
    if failed:
        print("  未通过项：")
        for i, n in enumerate(failed, 1):
            print("    %d. %s" % (i, n))
    print("\n==== 结果：%d / %d 项通过 ====" % (passed, total))
    sys.exit(0 if not failed else 1)


if __name__ == "__main__":
    main()
