#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""青禾庭院设计工作室官网 · 浏览器端到端验收（Playwright + 本机 Chrome/Edge，headless）。

用法（先在 site/ 目录起静态服务器，例如 python -m http.server 8792 --bind 127.0.0.1 --directory site）：
    python tests/e2e_playwright.py
    python tests/e2e_playwright.py --url http://127.0.0.1:8792/ --shots screenshots
退出码 0 = 全部通过，1 = 有失败项。脚本会重写 screenshots/ 下的 01–11 号截图。
"""
import argparse
import pathlib
import re
import sys

from playwright.sync_api import sync_playwright

RESULTS = []


def check(name, ok, detail=""):
    RESULTS.append((name, bool(ok), str(detail)))
    print(("  [PASS] " if ok else "  [FAIL] ") + name + (" — " + str(detail) if detail != "" else ""))


def section(name):
    print("== " + name)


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


def open_page(browser, width, height, mobile=False):
    ctx = browser.new_context(viewport={"width": width, "height": height}, has_touch=mobile, is_mobile=mobile, locale="zh-CN")
    page = ctx.new_page()
    page._errs = []
    page.on("pageerror", lambda e: page._errs.append("pageerror: " + str(e)))
    page.on("console", lambda m: page._errs.append("console: " + m.text) if m.type == "error" else None)
    page.on("response", lambda r: page._errs.append("http %s %s" % (r.status, r.url)) if r.status >= 400 else None)
    return ctx, page


def go(page, base, f, settle=350):
    page.goto(base + f, wait_until="load")
    page.wait_for_timeout(settle)


def overflow(page):
    return page.evaluate("() => document.documentElement.scrollWidth - document.documentElement.clientWidth")


def body_bg(page):
    return page.evaluate("() => getComputedStyle(document.body).backgroundColor")


def main():
    here = pathlib.Path(__file__).resolve().parent
    ap = argparse.ArgumentParser()
    ap.add_argument("--url", default="http://127.0.0.1:8792/")
    ap.add_argument("--shots", default=str(here.parent / "screenshots"))
    ap.add_argument("--headed", action="store_true")
    args = ap.parse_args()
    base = args.url if args.url.endswith("/") else args.url + "/"
    shots = pathlib.Path(args.shots)
    shots.mkdir(parents=True, exist_ok=True)

    def shot(page, name):
        page.screenshot(path=str(shots / name))

    with sync_playwright() as p:
        kw = {"headless": not args.headed, "args": ["--mute-audio"]}
        exe = find_chrome()
        if exe:
            kw["executable_path"] = exe
        browser = p.chromium.launch(**kw)

        # =============================================================== 1. 首页（桌面 1440×900）
        section("1. 首页：结构、主题与导航（1440×900）")
        ctx, page = open_page(browser, 1440, 900)
        go(page, base, "index.html")
        title = page.title()
        h1 = page.inner_text("h1")
        check("首页标题与主标题正确", "青禾庭院设计工作室" in title and "交给四季打理" in h1, title + " / " + h1)
        check("无控制台错误 / 资源加载失败", len(page._errs) == 0, "; ".join(page._errs[:2]))
        check("默认浅色主题（data-theme=light），切换按钮 aria-pressed=false",
              page.get_attribute("html", "data-theme") == "light" and page.get_attribute("#theme-toggle", "aria-pressed") == "false",
              "bg=" + body_bg(page))
        light_bg = body_bg(page)
        n_feat = page.evaluate("() => document.querySelectorAll('#featured-grid .case-card').length")
        check("精选案例区由数据渲染 3 张卡片", n_feat == 3, "%d 张" % n_feat)
        nav_links = page.evaluate("() => [...document.querySelectorAll('#site-nav a')].map(a => a.textContent.trim())")
        check("主导航含 5 个栏目，当前页标记 aria-current=page",
              nav_links == ["首页", "案例", "服务与报价", "关于我们", "联系我们"] and page.get_attribute("#site-nav a[aria-current='page']", "href") == "index.html",
              "/".join(nav_links))
        check("桌面端主导航可见、汉堡按钮隐藏（display:none）",
              page.is_visible("#site-nav") and page.evaluate("() => getComputedStyle(document.querySelector('.nav-toggle')).display === 'none'"), "")
        page.keyboard.press("Tab")
        first = page.evaluate("() => ({cls: document.activeElement.className, href: document.activeElement.getAttribute('href')})")
        check("首次 Tab 聚焦「跳到主要内容」跳转链接，目标 #main 存在",
              "skip-link" in first["cls"] and first["href"] == "#main" and page.evaluate("() => !!document.getElementById('main')"), str(first))
        check("1440px 下无横向滚动条", overflow(page) <= 0, "overflow=%dpx" % overflow(page))
        svg_bad = page.evaluate("() => [...document.querySelectorAll('svg')].filter(s => s.getAttribute('aria-hidden') !== 'true' && !(s.getAttribute('role') === 'img' && s.getAttribute('aria-label'))).length")
        check("所有内联 SVG 均为装饰（aria-hidden）或带 role=img + aria-label", svg_bad == 0, "不合规 %d 个" % svg_bad)
        shot(page, "01-home-desktop.png")

        # =============================================================== 2. 主题切换与持久化
        section("2. 深浅主题切换与持久化")
        page.click("#theme-toggle")
        page.wait_for_timeout(400)
        dark_bg = body_bg(page)
        check("点击切换 → data-theme=dark、aria-pressed=true、背景色改变",
              page.get_attribute("html", "data-theme") == "dark" and page.get_attribute("#theme-toggle", "aria-pressed") == "true" and dark_bg != light_bg and dark_bg == "rgb(15, 22, 18)",
              "dark bg=" + dark_bg)
        check("主题写入 localStorage（qinghe-theme=dark）", page.evaluate("() => localStorage.getItem('qinghe-theme')") == "dark", "")
        shot(page, "02-home-dark.png")
        page.reload(wait_until="load")
        page.wait_for_timeout(300)
        check("刷新后仍为深色主题（无闪回、aria-pressed=true）",
              page.get_attribute("html", "data-theme") == "dark" and page.get_attribute("#theme-toggle", "aria-pressed") == "true", "")
        page.click("#theme-toggle")
        page.wait_for_timeout(350)
        check("再次点击切回浅色并写入 localStorage（light）",
              page.get_attribute("html", "data-theme") == "light" and page.evaluate("() => localStorage.getItem('qinghe-theme')") == "light" and body_bg(page) == light_bg, "")
        check("主题切换过程无脚本错误", len(page._errs) == 0, "; ".join(page._errs[:2]))
        ctx.close()

        # =============================================================== 3. 案例筛选
        section("3. 案例页：数据渲染、筛选、键盘操作")
        ctx, page = open_page(browser, 1440, 900)
        go(page, base, "cases.html")
        n0 = page.evaluate("() => document.querySelectorAll('#case-grid .case-card').length")
        chips = page.evaluate("() => [...document.querySelectorAll('.chip[data-filter]')].map(c => c.textContent.trim())")
        check("案例页渲染 8 张卡片、5 个筛选按钮", n0 == 8 and chips == ["全部", "私家庭院", "露台与屋顶", "商业景观", "康养花园"], "%d 张 / %s" % (n0, "/".join(chips)))
        check("初始状态：仅「全部」aria-pressed=true，状态文字显示 8 个",
              page.get_attribute(".chip[data-filter='all']", "aria-pressed") == "true" and page.evaluate("() => [...document.querySelectorAll('.chip[aria-pressed=true]')].length") == 1 and "显示 8 个" in page.inner_text("#filter-status"),
              page.inner_text("#filter-status"))

        def cats():
            return page.evaluate("() => [...document.querySelectorAll('#case-grid .case-card')].map(c => c.getAttribute('data-category'))")

        page.click(".chip[data-filter='courtyard']")
        page.wait_for_timeout(180)
        c = cats()
        check("点击「私家庭院」→ 2 张卡片且全部为 courtyard，状态文字同步",
              c == ["courtyard", "courtyard"] and "显示 2 个" in page.inner_text("#filter-status") and "私家庭院" in page.inner_text("#filter-status"),
              "%s / %s" % (c, page.inner_text("#filter-status")))
        check("「私家庭院」aria-pressed=true，「全部」变为 false",
              page.get_attribute(".chip[data-filter='courtyard']", "aria-pressed") == "true" and page.get_attribute(".chip[data-filter='all']", "aria-pressed") == "false", "")
        shot(page, "03-cases-filter.png")

        page.focus(".chip[data-filter='terrace']")
        page.keyboard.press("Enter")
        page.wait_for_timeout(180)
        c = cats()
        check("键盘操作：聚焦「露台与屋顶」按 Enter → 2 张 terrace 卡片", c == ["terrace", "terrace"], str(c))

        page.click(".chip[data-filter='commercial']")
        page.wait_for_timeout(150)
        c = cats()
        check("「商业景观」→ 2 张 commercial 卡片", c == ["commercial", "commercial"], str(c))

        page.click(".chip[data-filter='wellness']")
        page.wait_for_timeout(150)
        c = cats()
        check("「康养花园」→ 2 张 wellness 卡片，空状态提示保持隐藏", c == ["wellness", "wellness"] and not page.is_visible("#case-empty"), str(c))

        page.click(".chip[data-filter='all']")
        page.wait_for_timeout(150)
        c = cats()
        check("回到「全部」→ 恢复 8 张卡片、范围含 4 个类型", len(c) == 8 and sorted(set(c)) == ["commercial", "courtyard", "terrace", "wellness"], "%d 张" % len(c))
        card_txt = page.inner_text("#case-grid .case-card")
        check("卡片信息完整（标题/类型/城市/面积/工期/造价/要点）",
              all(k in card_txt for k in ["松间小院", "私家庭院", "苏州", "㎡", "工期", "造价", "雨水花园"]), "")
        check("案例页 1440px 无横向滚动、无脚本错误", overflow(page) <= 0 and len(page._errs) == 0, "overflow=%d errs=%s" % (overflow(page), page._errs[:1]))
        ctx.close()

        # =============================================================== 4. 预算估算器
        section("4. 服务与报价页：套餐、预算估算器、FAQ")
        ctx, page = open_page(browser, 1440, 900)
        go(page, base, "pricing.html")
        n_pkg = page.evaluate("() => document.querySelectorAll('.pkg').length")
        n_faq = page.evaluate("() => document.querySelectorAll('.faq details').length")
        check("3 个套餐卡片（1 个「最受欢迎」高亮）与 4 条 FAQ（首条默认展开）",
              n_pkg == 3 and page.evaluate("() => document.querySelectorAll('.pkg.featured').length") == 1 and n_faq == 4 and page.evaluate("() => document.querySelectorAll('.faq details[open]').length") == 1,
              "pkg=%d faq=%d" % (n_pkg, n_faq))
        rng = page.inner_text("#res-range")
        mid = page.inner_text("#res-mid")
        days = page.inner_text("#res-days")
        check("默认值（私家庭院 / 80㎡ / 自然野趣 / 无选配）结果 = 约 ¥44,600 – ¥54,600",
              rng == "约 ¥44,600 – ¥54,600" and mid == "¥49,600" and days == "约 25 天", rng + " / " + mid + " / " + days)
        check("结果区 aria-live=polite、aria-atomic=true（读屏可播报）",
              page.get_attribute("#budget-result", "aria-live") == "polite" and page.get_attribute("#budget-result", "aria-atomic") == "true", "")

        page.select_option("#est-type", "commercial")
        page.fill("#est-area", "200")
        page.select_option("#est-style", "chinese")
        page.check(".est-extra[value='irrigation']")
        page.check(".est-extra[value='rain']")
        page.wait_for_timeout(200)
        exp = page.evaluate("() => { const r = QH_BUDGET.calc({type:'commercial', area:200, style:'chinese', extras:['irrigation','rain']}); return {range:'约 ' + QH_BUDGET.yuan(r.low) + ' – ' + QH_BUDGET.yuan(r.high), mid: QH_BUDGET.yuan(r.mid), fee: QH_BUDGET.yuan(r.designFee) + ' 起', days: '约 ' + r.days + ' 天', low:r.low, high:r.high}; }")
        rng2, mid2, area2, days2, extras2 = page.inner_text("#res-range"), page.inner_text("#res-mid"), page.inner_text("#res-area"), page.inner_text("#res-days"), page.inner_text("#res-extras")
        check("切换为 商业景观/200㎡/新中式 + 自动灌溉 + 雨水回收 → 结果与 QH_BUDGET.calc 完全一致",
              rng2 == exp["range"] and mid2 == exp["mid"] and days2 == exp["days"],
              "%s（期望 %s）/ %s / %s" % (rng2, exp["range"], mid2, days2))
        check("结果明细同步：面积与类型「200 ㎡ · 商业景观」、已选配「自动灌溉、雨水回收」、设计费含「起」",
              area2 == "200 ㎡ · 商业景观" and extras2 == "自动灌溉、雨水回收" and page.inner_text("#res-design") == exp["fee"],
              area2 + " / " + extras2 + " / " + page.inner_text("#res-design"))
        page.locator("#estimator").scroll_into_view_if_needed()
        page.wait_for_timeout(250)
        shot(page, "04-pricing-estimator.png")

        page.fill("#est-area", "5")
        page.wait_for_timeout(180)
        check("面积 5（低于下限）→ 提示按 10㎡ 计算、输入框 aria-invalid=true、结果面积显示 10 ㎡",
              "10" in page.inner_text("#res-area") and page.get_attribute("#est-area", "aria-invalid") == "true" and page.get_attribute("#est-area-hint", "data-clamped") == "true",
              page.inner_text("#res-area") + " / hint=" + page.inner_text("#est-area-hint"))
        page.fill("#est-area", "9999")
        page.wait_for_timeout(180)
        check("面积 9999（高于上限）→ 结果按 2000 ㎡ 计算", "2000 ㎡" in page.inner_text("#res-area"), page.inner_text("#res-area"))
        page.fill("#est-area", "120")
        page.wait_for_timeout(180)
        check("面积恢复 120 → 取消越界提示与 aria-invalid", "120 ㎡" in page.inner_text("#res-area") and page.get_attribute("#est-area", "aria-invalid") is None and page.get_attribute("#est-area-hint", "data-clamped") == "false",
              page.inner_text("#res-area"))
        check("报价页 1440px 无横向滚动、无脚本错误", overflow(page) <= 0 and len(page._errs) == 0, "overflow=%d errs=%s" % (overflow(page), page._errs[:1]))
        ctx.close()

        # =============================================================== 5. 联系表单
        section("5. 联系表单：校验、焦点管理、localStorage 记录")
        ctx, page = open_page(browser, 1440, 900)
        go(page, base, "contact.html")
        page.click("#lead-form button[type=submit]")
        page.wait_for_timeout(200)
        errs = page.evaluate("() => ['err-name','err-phone','err-email','err-type','err-message','err-consent'].map(id => (document.getElementById(id).textContent || '').trim())")
        filled = [i for i, t in enumerate(errs) if t]
        check("空表单提交 → 拦下并显示 5 条字段错误（邮箱选填不报错）", filled == [0, 1, 3, 4, 5], "出错字段序号 %s" % filled)
        check("提交失败时焦点落到第一处错误（#name），汇总提示「5 处」",
              page.evaluate("() => document.activeElement.id") == "name" and "5 处" in page.inner_text("#form-status"), page.inner_text("#form-status"))
        inv = page.evaluate("() => ['name','phone','type','message','consent'].every(id => document.getElementById(id).getAttribute('aria-invalid') === 'true')")
        check("5 个出错控件均设置 aria-invalid=true", inv, "")
        check("提交失败时不显示成功面板、不写入 localStorage",
              not page.is_visible("#form-success") and page.evaluate("() => localStorage.getItem('qinghe-leads-v1')") is None, "")

        page.fill("#name", "王女士")
        page.fill("#phone", "12345")
        page.select_option("#type", "courtyard")
        page.fill("#message", "一楼带 60 平米南向小院，想留一块给孩子玩沙，一块喝茶。")
        page.check("#consent")
        page.click("#lead-form button[type=submit]")
        page.wait_for_timeout(200)
        errs = page.evaluate("() => ['err-name','err-phone','err-email','err-type','err-message','err-consent'].map(id => (document.getElementById(id).textContent || '').trim())")
        filled = [i for i, t in enumerate(errs) if t]
        check("只留手机号错误 → 仅 1 条错误且焦点在 #phone", filled == [1] and page.evaluate("() => document.activeElement.id") == "phone" and "1 处" in page.inner_text("#form-status"), "出错字段序号 %s" % filled)
        page.fill("#phone", "138-0000-1234")
        page.wait_for_timeout(120)
        check("修正手机号（带连字符）后输入时自动清除错误", page.evaluate("() => (document.getElementById('err-phone').textContent || '').trim()") == "" and page.get_attribute("#phone", "aria-invalid") is None, "")

        page.click("#lead-form button[type=submit]")
        page.wait_for_timeout(250)
        lead_id = page.inner_text("#lead-id")
        leads = page.evaluate("() => JSON.parse(localStorage.getItem('qinghe-leads-v1') || '[]')")
        check("合法提交 → 显示成功面板与预约编号（QH-YYYYMMDD-NNNN）", page.is_visible("#form-success") and re.match(r"^QH-\d{8}-\d{4}$", lead_id) is not None, lead_id)
        check("记录写入 localStorage（1 条；手机号去连字符为 13800001234；类型与文案正确）",
              len(leads) == 1 and leads[0]["id"] == lead_id and leads[0]["phone"] == "13800001234" and leads[0]["typeLabel"] == "私家庭院" and leads[0]["name"] == "王女士" and leads[0]["budget"] == "", str({k: leads[0][k] for k in ("id", "name", "phone", "typeLabel")}) if leads else "无")
        check("提交成功后表单已重置、字段错误清空、汇总提示清空",
              page.evaluate("() => document.getElementById('name').value === '' && document.getElementById('message').value === '' && document.querySelectorAll('.field .error:not(:empty), .full .error:not(:empty)').length === 0") and page.inner_text("#form-status").strip() == "",
              "")
        check("「本机最近提交」显示 1 条且含编号与称呼", page.is_visible("#recent-box") and page.evaluate("() => !document.getElementById('recent-empty').offsetParent") and lead_id in page.inner_text("#recent-list") and "王女士" in page.inner_text("#recent-list"), page.inner_text("#recent-list"))
        page.locator("#form-success").scroll_into_view_if_needed()
        page.wait_for_timeout(250)
        shot(page, "05-contact-success.png")

        page.reload(wait_until="load")
        page.wait_for_timeout(300)
        check("刷新后「本机最近提交」仍保留 1 条记录（localStorage 持久化）",
              page.is_visible("#recent-box") and lead_id in page.inner_text("#recent-list") and len(page.evaluate("() => JSON.parse(localStorage.getItem('qinghe-leads-v1') || '[]')")) == 1, page.inner_text("#recent-list"))

        page.fill("#name", "李工")
        page.fill("#phone", "13900001111")
        page.fill("#email", "abc")
        page.select_option("#type", "other")
        page.fill("#message", "民宿入口 300 平方米庭院，需要停车与无障碍坡道。")
        page.check("#consent")
        page.click("#lead-form button[type=submit]")
        page.wait_for_timeout(200)
        check("选填邮箱格式错误（abc）→ 仅邮箱报错，不产生新记录",
              "邮箱" in page.inner_text("#err-email") and len(page.evaluate("() => JSON.parse(localStorage.getItem('qinghe-leads-v1') || '[]')")) == 1,
              page.inner_text("#err-email"))
        check("联系页 1440px 无横向滚动、无脚本错误", overflow(page) <= 0 and len(page._errs) == 0, "overflow=%d errs=%s" % (overflow(page), page._errs[:1]))
        ctx.close()

        # =============================================================== 6. 其余页面与全站可访问性
        section("6. 关于页、404、全站标题 / aria-current / 单 h1")
        ctx, page = open_page(browser, 1440, 900)
        go(page, base, "about.html")
        n_team = page.evaluate("() => document.querySelectorAll('.team-card').length")
        n_time = page.evaluate("() => document.querySelectorAll('.timeline li').length")
        check("关于页：h1「关于青禾」、3 位团队成员、5 条时间线",
              page.inner_text("h1") == "关于青禾" and n_team == 3 and n_time == 5, "team=%d timeline=%d" % (n_team, n_time))
        check("关于页 1440px 无横向滚动、无脚本错误", overflow(page) <= 0 and len(page._errs) == 0, "overflow=%d" % overflow(page))
        shot(page, "09-about-desktop.png")

        go(page, base, "404.html")
        check("404 页：文案、返回首页与查看案例链接可用",
              "404" in page.inner_text("body") and "还没有铺好" in page.inner_text("h1") and page.get_attribute("main a.btn-primary", "href") == "index.html" and page.get_attribute("main a.btn-ghost", "href") == "cases.html" and len(page._errs) == 0, "")
        ctx.close()

        ctx, page = open_page(browser, 1440, 900)
        pages = [("index.html", "首页"), ("cases.html", "案例"), ("pricing.html", "服务与报价"), ("about.html", "关于我们"), ("contact.html", "联系我们"), ("404.html", None)]
        bad = []
        for f, label in pages:
            go(page, base, f, 250)
            info = page.evaluate("() => ({h1: document.querySelectorAll('h1').length, cur: [...document.querySelectorAll('#site-nav a[aria-current=page]')].map(a => a.textContent.trim())})")
            if info["h1"] != 1:
                bad.append(f + ":h1=" + str(info["h1"]))
            if label is None:
                if info["cur"]:
                    bad.append(f + ":cur=" + str(info["cur"]))
            elif info["cur"] != [label]:
                bad.append(f + ":cur=" + str(info["cur"]))
        check("6 个页面各自恰有 1 个 h1；5 个导航页的 aria-current=page 指向当前栏目，404 不标记", len(bad) == 0, "; ".join(bad) or "全部正确")
        check("全站遍历无脚本错误 / 资源 404", len(page._errs) == 0, "; ".join(page._errs[:2]))
        ctx.close()

        # =============================================================== 7. 手机视口 390×844（触摸）
        section("7. 手机视口 390×844：汉堡菜单、响应式、触摸操作")
        ctx, page = open_page(browser, 390, 844, mobile=True)
        go(page, base, "index.html")
        check("手机首页无横向滚动", overflow(page) <= 0, "overflow=%dpx" % overflow(page))
        check("手机端显示汉堡按钮，导航默认收起（不可见，aria-expanded=false）",
              page.is_visible(".nav-toggle") and not page.is_visible("#site-nav") and page.get_attribute(".nav-toggle", "aria-expanded") == "false", "")
        shot(page, "06-mobile-home.png")
        page.click(".nav-toggle")
        page.wait_for_timeout(250)
        check("点按汉堡 → 导航展开（可见，aria-expanded=true，data-open=true）",
              page.is_visible("#site-nav") and page.get_attribute(".nav-toggle", "aria-expanded") == "true" and page.get_attribute("#site-nav", "data-open") == "true" and overflow(page) <= 0, "overflow=%dpx" % overflow(page))
        shot(page, "07-mobile-menu.png")
        page.keyboard.press("Escape")
        page.wait_for_timeout(200)
        check("按 Escape → 导航收起且焦点回到汉堡按钮",
              not page.is_visible("#site-nav") and page.get_attribute(".nav-toggle", "aria-expanded") == "false" and page.evaluate("() => document.activeElement.classList.contains('nav-toggle')"), "")
        page.click(".nav-toggle")
        page.wait_for_timeout(200)
        page.click("#site-nav a[href='cases.html']")
        page.wait_for_url("**/cases.html", timeout=5000)
        page.wait_for_timeout(350)
        check("在展开菜单中点「案例」→ 跳转到 cases.html 且菜单保持收起",
              page.url.endswith("cases.html") and page.get_attribute(".nav-toggle", "aria-expanded") == "false" and not page.is_visible("#site-nav"), page.url)

        n0 = page.evaluate("() => document.querySelectorAll('#case-grid .case-card').length")
        boxes = page.evaluate("() => [...document.querySelectorAll('#case-grid .case-card')].slice(0, 2).map(e => { const r = e.getBoundingClientRect(); return {x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width)}; })")
        check("手机案例页：8 张卡片、单列堆叠、无横向滚动",
              n0 == 8 and boxes[0]["x"] == boxes[1]["x"] and boxes[1]["y"] > boxes[0]["y"] + 150 and boxes[0]["w"] > 320 and overflow(page) <= 0,
              "%d 张，首两卡 x=%d/%d y=%d/%d w=%d overflow=%d" % (n0, boxes[0]["x"], boxes[1]["x"], boxes[0]["y"], boxes[1]["y"], boxes[0]["w"], overflow(page)))
        page.locator(".chip[data-filter='terrace']").scroll_into_view_if_needed()
        page.click(".chip[data-filter='terrace']")
        page.wait_for_timeout(200)
        c = page.evaluate("() => [...document.querySelectorAll('#case-grid .case-card')].map(e => e.getAttribute('data-category'))")
        check("手机触摸点按「露台与屋顶」→ 筛选出 2 张 terrace 卡片", c == ["terrace", "terrace"], str(c))
        page.evaluate("() => window.scrollTo(0, 0)")
        page.wait_for_timeout(250)
        shot(page, "08-mobile-cases.png")

        go(page, base, "pricing.html")
        page.select_option("#est-type", "terrace")
        page.wait_for_timeout(150)
        page.locator("#budget-result").scroll_into_view_if_needed()
        page.wait_for_timeout(250)
        check("手机报价页：无横向滚动，估算器切换类型后结果随之更新（含「露台与屋顶」）",
              overflow(page) <= 0 and "露台与屋顶" in page.inner_text("#res-area") and "约 ¥" in page.inner_text("#res-range"), page.inner_text("#res-range") + " / " + page.inner_text("#res-area"))
        shot(page, "10-mobile-pricing.png")

        go(page, base, "contact.html")
        check("手机联系页：无横向滚动，表单字段单列排布（称呼与手机号同行则判失败）",
              overflow(page) <= 0 and page.evaluate("() => { const a = document.getElementById('name').getBoundingClientRect(), b = document.getElementById('phone').getBoundingClientRect(); return b.top > a.bottom; }"), "overflow=%dpx" % overflow(page))
        page.fill("#name", "李工")
        page.fill("#phone", "13900001111")
        page.select_option("#type", "commercial")
        page.fill("#message", "民宿入口 300 平方米庭院，需要停车与无障碍步道。")
        page.check("#consent")
        page.click("#lead-form button[type=submit]")
        page.wait_for_timeout(300)
        check("手机端完整提交表单 → 成功面板显示编号，localStorage 记 1 条",
              page.is_visible("#form-success") and re.match(r"^QH-\d{8}-\d{4}$", page.inner_text("#lead-id")) is not None and len(page.evaluate("() => JSON.parse(localStorage.getItem('qinghe-leads-v1') || '[]')")) == 1,
              page.inner_text("#lead-id"))
        page.locator("#form-success").scroll_into_view_if_needed()
        page.wait_for_timeout(250)
        shot(page, "11-mobile-contact-success.png")
        check("手机端全程无脚本错误 / 资源 404", len(page._errs) == 0, "; ".join(page._errs[:2]))
        ctx.close()

        browser.close()

    passed = sum(1 for _, ok, _ in RESULTS if ok)
    failed = [r for r in RESULTS if not r[1]]
    print("")
    if failed:
        print("失败项：")
        for n, _, d in failed:
            print("  - " + n + (" — " + d if d else ""))
    print("==== 结果：%d / %d 项通过 ====" % (passed, len(RESULTS)))
    return 0 if not failed else 1


if __name__ == "__main__":
    sys.exit(main())
