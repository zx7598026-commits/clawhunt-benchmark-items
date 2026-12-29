#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""预置一组“正常游玩”的示例最佳记录，截取选关画面（16-select-demo.png）。

用途：e2e 为了缩短耗时会用 GP_DEBUG.teleport 定位，因此 12/13/13b 截图里
第一、二关的用时是测试耗时。本脚本写入一组合理成绩，用来展示选关卡片
在正常游玩后的样子（不参与 e2e 的 39 项判定）。

用法：
    python tests/demo_state.py
    python tests/demo_state.py --url http://127.0.0.1:8791/index.html --shots game/screenshots
需要：Python 3.9+、playwright、本机 Chrome/Edge（与 e2e_playwright.py 相同）。
"""
import argparse
import json
import pathlib
import sys

from playwright.sync_api import sync_playwright

DEMO_BESTS = {
    "bell-street": {"time": 52.1, "gears": 14, "rank": "A", "deaths": 1},
    "clockwork-factory": {"time": 101.8, "gears": 18, "rank": "B", "deaths": 3},
    "clocktower-heart": {"time": 88.4, "gears": 9, "rank": "A", "deaths": 2},
}
STORE_KEY = "gear-postman-best-v1"


def find_chrome():
    cands = [
        r"C:\Program Files\Google\Chrome\Application\chrome.exe",
        r"C:\Program Files (x86)\Google\Chrome\Application\chrome.exe",
        r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
        r"C:\Program Files\Microsoft\Edge\Application\msedge.exe",
    ]
    for c in cands:
        if pathlib.Path(c).exists():
            return c
    return None


def main():
    here = pathlib.Path(__file__).resolve().parent
    ap = argparse.ArgumentParser()
    ap.add_argument("--url", default="http://127.0.0.1:8791/index.html")
    ap.add_argument("--shots", default=str(here.parent / "game" / "screenshots"))
    args = ap.parse_args()
    shots = pathlib.Path(args.shots)
    shots.mkdir(parents=True, exist_ok=True)

    with sync_playwright() as p:
        kw = {"headless": True, "args": ["--autoplay-policy=no-user-gesture-required", "--mute-audio"]}
        exe = find_chrome()
        if exe:
            kw["executable_path"] = exe
        browser = p.chromium.launch(**kw)
        page = browser.new_page(viewport={"width": 960, "height": 640})
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.goto(args.url, wait_until="load")
        page.wait_for_function("() => window.GP_DEBUG && window.GP_DEBUG.state().scene === 'title'", timeout=8000)
        # 写入示例记录后刷新，再从标题用键盘进入选关（真实路径）
        page.evaluate(
            "(payload) => { localStorage.setItem(payload.key, JSON.stringify(payload.bests)); }",
            {"key": STORE_KEY, "bests": DEMO_BESTS},
        )
        page.reload(wait_until="load")
        page.wait_for_function("() => window.GP_DEBUG && window.GP_DEBUG.state().scene === 'title'", timeout=8000)
        page.keyboard.press("ArrowDown")
        page.wait_for_timeout(120)
        page.keyboard.press("Enter")
        page.wait_for_timeout(450)
        st = page.evaluate("() => window.GP_DEBUG.state()")
        saved = page.evaluate("() => localStorage.getItem('gear-postman-best-v1')")
        out = shots / "16-select-demo.png"
        page.screenshot(path=str(out))
        page.wait_for_timeout(100)
        browser.close()

    ok = st.get("scene") == "select" and not errors and saved is not None
    print("scene=%s errors=%d saved=%s" % (st.get("scene"), len(errors), saved))
    print(("OK  已生成 " if ok else "FAIL  未通过 ") + str(out))
    return 0 if ok else 1


if __name__ == "__main__":
    sys.exit(main())
