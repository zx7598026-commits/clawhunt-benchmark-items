# -*- coding: utf-8 -*-
"""
tests/e2e_playwright.py — 《澄川储能 · 工商业储能系统官网》端到端验收脚本

用法（在题包根目录执行）：
    python -X utf8 tests/e2e_playwright.py

依赖：Python 3.9+、playwright（pip install playwright）、本机已安装的 Chrome 或 Edge。
脚本在 127.0.0.1 的随机空闲端口用标准库 http.server 托管 site/（不联网），
用无头浏览器（桌面 1440×900、手机 390×844）按 15 节逐项检查，并把 11 张截图写入 screenshots/。
末行输出「==== 结果：M / M 项通过 ====」，有失败时退出码为 1。
"""
import json
import re
import sys
import threading
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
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

SHOT_NAMES = [
    "01-home-desktop.png",
    "02-home-dark-desktop.png",
    "03-products-table-desktop.png",
    "04-sizer-1670-desktop.png",
    "05-calculator-default-desktop.png",
    "06-calculator-c100-boost-desktop.png",
    "07-calculator-c500-dark-desktop.png",
    "08-cases-filter-desktop.png",
    "09-contact-success-desktop.png",
    "10-mobile-home.png",
    "11-mobile-contact-success.png",
]

OUT_IDS = ["out-revenue", "out-invest", "out-om", "out-net", "out-payback", "out-co2", "out-lifetime", "out-discharge", "out-unit"]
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


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def start_server():
    handler = partial(Quiet, directory=str(SITE))
    srv = ThreadingHTTPServer(("127.0.0.1", 0), handler)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv, srv.server_address[1]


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


def attach_errors(page, bag, requests=None):
    page.on("console", lambda m: bag.append("console.%s: %s" % (m.type, m.text)) if m.type == "error" else None)
    page.on("pageerror", lambda e: bag.append("pageerror: %s" % e))
    if requests is not None:
        page.on("request", lambda r: requests.append(r.url))


def txt(page, sel):
    return page.locator(sel).first.inner_text().strip()


def attr(page, sel, name):
    return page.locator(sel).first.get_attribute(name)


def vals(page, sel):
    return page.locator(sel).evaluate_all("(els) => els.map((e) => e.value)")


def hrefs(page, sel):
    return page.locator(sel).evaluate_all("(els) => els.map((e) => e.getAttribute('href'))")


def go(page, base, path):
    page.goto(base + path, wait_until="load")
    page.wait_for_timeout(150)


def set_range(page, sel, value):
    page.locator(sel).evaluate(
        "(el, v) => { el.value = String(v); el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); }",
        value,
    )
    page.wait_for_timeout(80)


def scroll_to(page, sel, offset=-80):
    page.evaluate(
        "([sel, offset]) => { const el = document.querySelector(sel); if (el) { window.scrollTo({ top: Math.max(0, el.getBoundingClientRect().top + window.scrollY + offset), behavior: 'instant' }); } }",
        [sel, offset],
    )
    page.wait_for_timeout(420)


def shot(page, name):
    page.screenshot(path=str(SHOTS / name), animations="disabled", caret="hide")


def canvas_info(page, sel="#cf-chart"):
    return page.locator(sel).evaluate(
        "(c) => { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < d.length; i += 4) { if (d[i] > 0) n++; } return { w: c.width, h: c.height, painted: n, url: c.toDataURL('image/png') }; }"
    )


def calc_read(page):
    return {k: txt(page, "#" + k) for k in OUT_IDS}


def err_texts(page, keys):
    return {k: txt(page, "#err-" + k) for k in keys}


def fill_quote(page, name="王工", company="杭州澄川精密制造有限公司", phone="13800138000", region="east", model="c250", message="配变 800 kVA，两班制生产，想了解回收期。", consent=True):
    page.fill("#q-name", name)
    page.fill("#q-company", company)
    page.fill("#q-phone", phone)
    page.select_option("#q-region", region)
    page.select_option("#q-model", model)
    page.fill("#q-message", message)
    if consent:
        page.check("#q-consent")
    page.wait_for_timeout(40)


def main():
    from playwright.sync_api import sync_playwright

    srv, port = start_server()
    base = "http://127.0.0.1:%d/" % port
    print("静态服务：%s（site/）" % base)
    try:
        with sync_playwright() as p:
            browser = launch_browser(p)

            # ======================================================== 桌面端
            ctx = browser.new_context(viewport={"width": 1440, "height": 900}, locale="zh-CN", color_scheme="light")
            page = ctx.new_page()
            errs, reqs = [], []
            attach_errors(page, errs, reqs)

            # -------------------------------------------------------- 1
            section("1. 页面加载与零外部请求")
            expect_titles = {
                "index.html": "首页",
                "products.html": "产品与选型",
                "calculator.html": "收益测算",
                "cases.html": "项目案例",
                "contact.html": "获取报价",
                "404.html": "404",
            }
            for path, frag in expect_titles.items():
                go(page, base, path)
                title = page.title()
                check(len(title) >= 6 and frag in title and "澄川储能" in title, path + " 加载成功，<title> 含「" + frag + "」与品牌名", title)
                check(page.locator("#btn-theme").count() == 1 and page.locator("#btn-nav").count() == 1, path + " 含共用的主题切换按钮与移动菜单按钮")
                check(page.locator("main#main").count() == 1 and page.locator("header.site-header").count() == 1 and page.locator("footer.site-footer").count() == 1, path + " 含 #main、页头与页脚")
                check(page.locator('a.skip[href="#main"]').count() == 1, path + " 含跳到主内容的 skip 链接")
            go(page, base, "404.html")
            check(page.locator("main#main h1").count() >= 1, "404.html 主区域有标题", txt(page, "main#main h1"))
            check(page.locator('#main a[href="index.html"]').count() >= 1, "404.html 提供返回首页的链接")
            external = [u for u in reqs if not u.startswith(base) and not u.startswith("data:") and not u.startswith("blob:")]
            check(len(reqs) >= 24 and not external, "6 个页面共发出 %d 个请求，全部指向本机静态服务（无外部 URL）" % len(reqs), "; ".join(external[:4]))
            check(errs == [], "6 个页面加载全程无 console error / pageerror", "; ".join(errs[:4]))

            # -------------------------------------------------------- 2
            section("2. 首页：内容结构与导航")
            go(page, base, "index.html")
            check(attr(page, "body", "data-page") == "home", "首页 body[data-page]=home")
            nav_hrefs = hrefs(page, "#site-nav a")
            check(nav_hrefs == ["index.html", "products.html", "calculator.html", "cases.html", "contact.html"], "主导航 5 个链接顺序正确", nav_hrefs)
            check(txt(page, "#site-nav a[aria-current='page']") == "首页", "当前页导航项用 aria-current=page 标记")
            hero_title = txt(page, "#hero-title")
            check("让每一度峰谷价差" in hero_title and "利润" in hero_title, "Hero 主标题是品牌主张「让每一度峰谷价差，都变成企业的利润」", hero_title)
            hero_links = hrefs(page, ".hero-actions a")
            check(hero_links == ["contact.html", "calculator.html"], "Hero 两个主按钮指向获取报价与收益测算", hero_links)
            stats = [s.replace("\n", " ") for s in page.locator(".stat-card").all_inner_texts()]
            check(len(stats) == 4 and all(k in "".join(stats) for k in ["3款", "10个", "8000次", "90分钟"]), "4 张数据卡：3 款产品 / 10 个案例 / 8000 次循环 / 90 分钟并网", stats)
            check(page.locator(".pain-card").count() == 3 and page.locator(".pain-icon svg[aria-hidden='true']").count() == 3, "3 张痛点卡，3 个装饰图标 SVG 对读屏隐藏")
            pnames = page.locator(".product-card h3").all_inner_texts()
            check(pnames == ["澄川 C100", "澄川 C250", "澄川 C500"], "3 张产品卡依次为 C100 / C250 / C500", pnames)
            check(page.locator(".product-card").count() == 3 and all(k in txt(page, ".product-card[data-model='c100']") for k in ["100 kW", "215 kWh", "0.88", "0.95 元/Wh"]), "产品卡 C100 显示 100 kW / 215 kWh / 0.88 / 0.95 元/Wh")
            cta = page.locator(".cta-demo").inner_text()
            check("4.37 万元" in cta and "5.03 年" in cta and "35.6 t/年" in cta, "速算入口面板给出默认示例 4.37 万元 / 5.03 年 / 35.6 t/年")
            check(page.locator("#quick a[href='products.html#sizer']").count() == 1 and page.locator("#quick a[href='calculator.html']").count() == 1, "速算入口链接测算页与选型向导锚点")
            check(page.locator(".step-card").count() == 4, "服务流程 4 步（勘察 / 选型 / 并网 / 运维）")
            ftitles = page.locator(".case-grid .case-card h3").all_inner_texts()
            check(ftitles == ["深圳某消费电子园区", "武汉某电子制造基地", "苏州某精密电子厂"], "精选案例 3 条（年节省最高的 c04 / c10 / c03）", ftitles)
            faqs = page.locator("details.faq-item")
            check(faqs.count() == 4 and not faqs.first.evaluate("(d) => d.open"), "4 条 FAQ 默认折叠")
            faqs.first.locator("summary").click()
            page.wait_for_timeout(80)
            check(faqs.first.evaluate("(d) => d.open") is True, "点击 FAQ 标题后展开")
            page.evaluate("() => window.scrollTo({ top: 0, behavior: 'instant' })")
            page.wait_for_timeout(450)
            shot(page, "01-home-desktop.png")
            check(errs == [], "首页交互全程无 console error / pageerror", "; ".join(errs[:4]))

            # -------------------------------------------------------- 3
            section("3. 主题切换与持久化")
            page.evaluate("() => { try { localStorage.removeItem('cc-theme'); } catch (e) {} }")
            go(page, base, "index.html")
            check(page.evaluate("() => document.documentElement.getAttribute('data-theme')") is None, "未手动选择时 html 不带 data-theme（跟随系统，本机为浅色）")
            check(attr(page, "#btn-theme", "aria-pressed") == "false", "主题按钮初始 aria-pressed=false")
            light_bg = page.evaluate("() => getComputedStyle(document.body).backgroundColor")
            page.locator("#btn-theme").click()
            page.wait_for_timeout(200)
            check(page.evaluate("() => document.documentElement.getAttribute('data-theme')") == "dark", "点击主题按钮后 html[data-theme=dark]")
            check(page.evaluate("() => localStorage.getItem('cc-theme')") == "dark" and attr(page, "#btn-theme", "aria-pressed") == "true", "主题写入 localStorage cc-theme=dark，按钮 aria-pressed=true")
            dark_bg = page.evaluate("() => getComputedStyle(document.body).backgroundColor")
            check(dark_bg != light_bg, "深浅主题下 body 背景色不同", "%s → %s" % (light_bg, dark_bg))
            page.evaluate("() => window.scrollTo({ top: 0, behavior: 'instant' })")
            page.wait_for_timeout(450)
            shot(page, "02-home-dark-desktop.png")
            go(page, base, "calculator.html")
            check(page.evaluate("() => document.documentElement.getAttribute('data-theme')") == "dark", "换页到测算页后仍为深色（主题持久化）")
            page.locator("#btn-theme").click()
            page.wait_for_timeout(150)
            check(page.evaluate("() => document.documentElement.getAttribute('data-theme')") == "light" and page.evaluate("() => localStorage.getItem('cc-theme')") == "light", "再点一次切回 light 并写回 cc-theme=light")
            check(errs == [], "主题切换过程无 console error / pageerror", "; ".join(errs[:4]))

            # -------------------------------------------------------- 4
            section("4. 产品页：规格对比表")
            go(page, base, "products.html")
            page.wait_for_selector("#compare-table tbody tr")
            check(page.locator("#compare-table tbody tr").count() == 11, "对比表 tbody 有 11 行（9 项参数 + 核心特点 + 测算）", page.locator("#compare-table tbody tr").count())
            heads = [h.replace("\n", " ") for h in page.locator("#compare-table thead th").all_inner_texts()]
            check(len(heads) == 4 and "参数" in heads[0] and "C100" in heads[1] and "C250" in heads[2] and "C500" in heads[3], "表头为 参数 + 澄川 C100 / C250 / C500", heads)
            labels = page.locator("#compare-table tbody th[scope='row']").all_inner_texts()
            want_labels = ["定位", "额定功率（kW）", "额定容量（kWh）", "系统效率", "参考单价（元/Wh）", "单柜参考投资（万元）", "电芯循环寿命（次）", "质保期（年）", "适用配变", "核心特点", "测算"]
            check(labels == want_labels, "行标题依次为 11 项参数名称", labels)

            def table_row(label):
                return page.evaluate(
                    "(label) => { const tr = [...document.querySelectorAll('#compare-table tbody tr')].find(r => r.querySelector('th') && r.querySelector('th').textContent.trim() === label); return tr ? [...tr.children].slice(1).map(td => td.innerText.trim()) : null; }",
                    label,
                )

            check(table_row("额定功率（kW）") == ["100", "250", "500"], "额定功率行：100 / 250 / 500 kW", table_row("额定功率（kW）"))
            check(table_row("额定容量（kWh）") == ["215", "522", "1044"], "额定容量行：215 / 522 / 1044 kWh", table_row("额定容量（kWh）"))
            check(table_row("系统效率") == ["0.88", "0.89", "0.90"], "系统效率行：0.88 / 0.89 / 0.90", table_row("系统效率"))
            check(table_row("参考单价（元/Wh）") == ["0.95", "0.88", "0.82"], "参考单价行：0.95 / 0.88 / 0.82 元/Wh", table_row("参考单价（元/Wh）"))
            check(table_row("单柜参考投资（万元）") == ["20.43", "45.94", "85.61"], "单柜参考投资行：20.43 / 45.94 / 85.61 万元", table_row("单柜参考投资（万元）"))
            check(table_row("电芯循环寿命（次）") == ["8000", "8000", "8000"] and table_row("质保期（年）") == ["5", "5", "5"], "循环寿命均为 8000 次、质保期均为 5 年")
            check(table_row("定位") == ["主力款", "热销", "旗舰"], "定位行：主力款 / 热销 / 旗舰", table_row("定位"))
            check(all(x and "kVA" in x for x in table_row("适用配变")), "适用配变行给出各型号的配变范围", table_row("适用配变"))
            feats = table_row("核心特点")
            check(all(f.count("\n") == 2 for f in feats), "核心特点每款 3 条", [f.replace("\n", " / ") for f in feats])
            best = page.evaluate("() => [...document.querySelectorAll('#compare-table td.best')].map(td => td.parentElement.querySelector('th').textContent.trim() + '→' + td.innerText.trim())")
            check(sorted(best) == sorted(["额定功率（kW）→500", "额定容量（kWh）→1044", "系统效率→0.90", "参考单价（元/Wh）→0.82", "单柜参考投资（万元）→20.43"]), "最优格高亮 5 处：功率 / 容量 / 效率 / 最低单价选 C500，最低单柜投资选 C100", best)
            go_links = hrefs(page, "#compare-table tbody a")
            check(go_links == ["calculator.html?model=c100", "calculator.html?model=c250", "calculator.html?model=c500"], "测算列 3 个链接分别带 model=c100 / c250 / c500 跳到测算页", go_links)
            check(txt(page, "#compare-table").find("去测算") >= 0 and page.locator("#compare-table a[aria-label]").count() == 3, "测算链接有 aria-label 说明")
            scroll_to(page, "#compare-table", -90)
            shot(page, "03-products-table-desktop.png")
            check(errs == [], "产品页对比表无 console error / pageerror", "; ".join(errs[:4]))

            # -------------------------------------------------------- 5
            section("5. 产品页：选型向导")
            go(page, base, "products.html")
            page.wait_for_timeout(150)
            check(attr(page, "#sz-kva", "min") == "315" and attr(page, "#sz-kva", "max") == "2500" and attr(page, "#sz-kva", "step") == "5" and attr(page, "#sz-kva", "value") == "630", "配变滑块 315–2500 kVA、步长 5、默认 630")
            check(txt(page, "#sz-kva-out") == "630 kVA" and txt(page, "#sz-power") == "94.5 kW" and txt(page, "#sz-capacity") == "189 kWh", "默认 630 kVA → 94.5 kW / 189 kWh", [txt(page, "#sz-kva-out"), txt(page, "#sz-power"), txt(page, "#sz-capacity")])
            check("澄川 C100 液冷一体柜" in txt(page, "#sz-model"), "默认选中澄川 C100 液冷一体柜", txt(page, "#sz-model"))
            check(txt(page, "#sz-note") == "按配变容量的 15% 取建议功率、按 2 小时取建议容量；澄川 C100 额定 100 kW / 215 kWh，满足 94.5 kW / 189 kWh 需求。", "说明文案给出取值口径与需求", txt(page, "#sz-note"))
            check(attr(page, "#sz-go", "href") == "calculator.html?model=c100" and "C100" in txt(page, "#sz-go"), "去测算按钮带 model=c100", attr(page, "#sz-go", "href"))
            check(attr(page, ".sizer-presets .chip[data-kva='630']", "aria-pressed") == "true" and page.locator(".sizer-presets .chip[aria-pressed='true']").count() == 1, "630 快捷档位 aria-pressed=true 且唯一")
            page.locator(".sizer-presets .chip[data-kva='800']").click()
            page.wait_for_timeout(100)
            check(txt(page, "#sz-kva-out") == "800 kVA" and txt(page, "#sz-power") == "120 kW" and txt(page, "#sz-capacity") == "240 kWh" and "C250" in txt(page, "#sz-model") and attr(page, "#sz-go", "href") == "calculator.html?model=c250", "点 800 kVA 档位 → 120 kW / 240 kWh / C250（C100 功率不够）", [txt(page, "#sz-power"), txt(page, "#sz-capacity"), txt(page, "#sz-model")])
            set_range(page, "#sz-kva", 1665)
            check(txt(page, "#sz-kva-out") == "1665 kVA" and txt(page, "#sz-power") == "249.8 kW" and txt(page, "#sz-capacity") == "499.6 kWh" and "C250" in txt(page, "#sz-model"), "边界 1665 kVA → 249.8 kW / 499.6 kWh，仍为 C250", [txt(page, "#sz-power"), txt(page, "#sz-capacity"), txt(page, "#sz-model")])
            set_range(page, "#sz-kva", 1670)
            check(txt(page, "#sz-kva-out") == "1670 kVA" and txt(page, "#sz-power") == "250.5 kW" and txt(page, "#sz-capacity") == "501 kWh" and "C500" in txt(page, "#sz-model"), "边界 1670 kVA → 250.5 kW / 501 kWh，跳到 C500", [txt(page, "#sz-power"), txt(page, "#sz-capacity"), txt(page, "#sz-model")])
            check(attr(page, "#sz-go", "href") == "calculator.html?model=c500" and attr(page, ".sizer-presets .chip[data-kva='1670']", "aria-pressed") == "true" and page.locator(".sizer-presets .chip[aria-pressed='true']").count() == 1, "1670 恰好命中快捷档位：去测算改为 model=c500，且只有 1670 档位被按下")
            scroll_to(page, "#sizer", -70)
            shot(page, "04-sizer-1670-desktop.png")
            page.locator(".sizer-presets .chip[data-kva='2500']").click()
            page.wait_for_timeout(100)
            check(txt(page, "#sz-kva-out") == "2500 kVA" and txt(page, "#sz-power") == "375 kW" and txt(page, "#sz-capacity") == "750 kWh" and "C500" in txt(page, "#sz-model"), "上界 2500 kVA → 375 kW / 750 kWh / C500")
            set_range(page, "#sz-kva", 100)
            check(txt(page, "#sz-kva-out") == "315 kVA" and txt(page, "#sz-power") == "47.3 kW" and txt(page, "#sz-capacity") == "94.6 kWh", "低于下界时钳制到 315 kVA → 47.3 kW / 94.6 kWh")
            check(errs == [], "选型向导交互无 console error / pageerror", "; ".join(errs[:4]))

            # -------------------------------------------------------- 6
            section("6. 测算页：默认读数与曲线")
            go(page, base, "calculator.html")
            check(page.input_value("#cf-model") == "c100" and page.input_value("#cf-spread") == "0.7" and page.input_value("#cf-days") == "330" and page.is_checked("#cf-cycles-1"), "默认参数：C100 / 0.70 元/kWh / 1 次循环 / 330 天")
            check(attr(page, "#cf-spread", "min") == "0.30" and attr(page, "#cf-spread", "max") == "1.20" and attr(page, "#cf-spread", "step") == "0.05", "价差滑块范围 0.30–1.20、步长 0.05")
            check(attr(page, "#cf-days", "min") == "300" and attr(page, "#cf-days", "max") == "365" and attr(page, "#cf-days", "step") == "5", "天数滑块范围 300–365、步长 5")
            r = calc_read(page)
            check(r["out-revenue"] == "4.37 万元" and r["out-discharge"] == "62,436 kWh", "默认年收益 4.37 万元、年放电 62,436 kWh", r)
            check(r["out-invest"] == "20.43 万元" and r["out-om"] == "0.31 万元" and r["out-net"] == "4.06 万元", "初始投资 20.43 万元、年运维 0.31 万元、年净收益 4.06 万元", r)
            check(r["out-payback"] == "5.03 年" and r["out-co2"] == "35.6 t/年" and r["out-lifetime"] == "20.22 万元", "回收期 5.03 年、年减碳 35.6 t/年、10 年累计 20.22 万元", r)
            check(r["out-unit"] == "0.95 元/Wh" and "0.95 元/Wh" in txt(page, "#cf-model-hint") and "0.88" in txt(page, "#cf-model-hint"), "型号提示给出单价 0.95 元/Wh 与效率 0.88", txt(page, "#cf-model-hint"))
            check("20.43 万元" in txt(page, "#out-lifetime-sub") and "10 年" in txt(page, "#out-lifetime-sub"), "累计净收益说明写明年净收益 × 10 年 − 初始投资 20.43 万元", txt(page, "#out-lifetime-sub"))
            ci = canvas_info(page)
            check(ci["w"] >= 520 and ci["h"] >= 220 and ci["painted"] > 5000, "10 年累计收益曲线画到 canvas 上（%d×%d，%d 个非透明像素）" % (ci["w"], ci["h"], ci["painted"]))
            check(attr(page, "#cf-chart", "role") == "img" and len(attr(page, "#cf-chart", "aria-label") or "") > 12, "canvas 有 role=img 与文字说明")
            scroll_to(page, "#calc-form", -80)
            shot(page, "05-calculator-default-desktop.png")
            check(errs == [], "测算页默认状态无 console error / pageerror", "; ".join(errs[:4]))

            # -------------------------------------------------------- 7
            section("7. 测算页：交互工况、深色重绘与重置")
            sig_light = canvas_info(page)["url"]
            page.select_option("#cf-model", "c250")
            page.wait_for_timeout(120)
            r = calc_read(page)
            check(r["out-revenue"] == "10.73 万元" and r["out-invest"] == "45.94 万元" and r["out-om"] == "0.69 万元" and r["out-net"] == "10.04 万元", "切到 C250：年收益 10.73 / 投资 45.94 / 运维 0.69 / 净收益 10.04 万元", r)
            check(r["out-payback"] == "4.57 年" and r["out-co2"] == "87.4 t/年" and r["out-lifetime"] == "54.49 万元" and r["out-discharge"] == "153,311 kWh", "C250：回收期 4.57 年、减碳 87.4 t/年、10 年累计 54.49 万元、年放电 153,311 kWh", r)
            check(r["out-unit"] == "0.88 元/Wh" and "0.88 元/Wh" in txt(page, "#cf-model-hint") and "0.89" in txt(page, "#cf-model-hint"), "C250：单位读数 0.88 元/Wh、效率 0.89 同步到提示", txt(page, "#cf-model-hint"))
            page.select_option("#cf-model", "c500")
            page.wait_for_timeout(120)
            r = calc_read(page)
            check(r["out-revenue"] == "21.70 万元" and r["out-invest"] == "85.61 万元" and r["out-om"] == "1.28 万元" and r["out-net"] == "20.42 万元", "切到 C500：年收益 21.70 / 投资 85.61 / 运维 1.28 / 净收益 20.42 万元", r)
            check(r["out-payback"] == "4.19 年" and r["out-co2"] == "176.8 t/年" and r["out-lifetime"] == "118.60 万元" and r["out-discharge"] == "310,068 kWh" and r["out-unit"] == "0.82 元/Wh", "C500：回收期 4.19 年、减碳 176.8 t/年、10 年累计 118.60 万元、年放电 310,068 kWh、单价 0.82 元/Wh", r)
            sig_c500_light = canvas_info(page)["url"]
            check(sig_c500_light != sig_light, "切换型号后曲线重绘（canvas 像素变化）")
            page.locator("#btn-theme").click()
            page.wait_for_timeout(200)
            sig_c500_dark = canvas_info(page)["url"]
            check(page.evaluate("() => document.documentElement.getAttribute('data-theme')") == "dark" and sig_c500_dark != sig_c500_light, "切到深色主题后曲线按深色变量重绘（canvas 像素再次变化）")
            dark_bg_hex = page.evaluate("() => getComputedStyle(document.documentElement).getPropertyValue('--c-bg').trim()")
            check(dark_bg_hex.lower() == "#0b131b", "深色主题下 --c-bg = #0b131b", dark_bg_hex)
            scroll_to(page, "#calc-form", -80)
            shot(page, "07-calculator-c500-dark-desktop.png")
            page.locator("#btn-theme").click()
            page.wait_for_timeout(200)
            check(page.evaluate("() => document.documentElement.getAttribute('data-theme')") == "light" and page.evaluate("() => getComputedStyle(document.documentElement).getPropertyValue('--c-bg').trim().toLowerCase()") == "#f2f5f7", "切回浅色主题：--c-bg = #f2f5f7")
            page.select_option("#cf-model", "c100")
            set_range(page, "#cf-spread", 1.0)
            page.locator("#cf-cycles-2").check()
            page.wait_for_timeout(60)
            set_range(page, "#cf-days", 300)
            r = calc_read(page)
            check(txt(page, "#cf-spread-out") == "1.00 元/kWh" and txt(page, "#cf-days-out") == "300 天", "读数标签实时更新为 1.00 元/kWh 与 300 天", [txt(page, "#cf-spread-out"), txt(page, "#cf-days-out")])
            check(r["out-revenue"] == "11.35 万元" and r["out-net"] == "11.05 万元" and r["out-invest"] == "20.43 万元", "C100 高价差 + 2 次循环 + 300 天：年收益 11.35 万元、年净收益 11.05 万元", r)
            check(r["out-payback"] == "1.85 年" and r["out-co2"] == "64.7 t/年" and r["out-lifetime"] == "90.03 万元" and r["out-discharge"] == "113,520 kWh", "该工况回收期 1.85 年、减碳 64.7 t/年、10 年累计 90.03 万元、年放电 113,520 kWh", r)
            scroll_to(page, "#calc-form", -80)
            shot(page, "06-calculator-c100-boost-desktop.png")
            page.locator("#cf-cycles-1").check()
            set_range(page, "#cf-spread", 0.3)
            r = calc_read(page)
            check(r["out-payback"] == "14.63 年" and r["out-lifetime"] == "-6.46 万元" and r["out-discharge"] == "56,760 kWh", "低价差工况（0.30、1 次循环、300 天）：回收期 14.63 年、10 年累计 -6.46 万元", r)
            page.locator("#cf-reset").click()
            page.wait_for_timeout(120)
            r = calc_read(page)
            check(page.input_value("#cf-model") == "c100" and page.input_value("#cf-spread") == "0.7" and page.input_value("#cf-days") == "330" and page.is_checked("#cf-cycles-1"), "「恢复默认」还原 C100 / 0.70 / 1 次循环 / 330 天")
            check(r["out-payback"] == "5.03 年" and txt(page, "#cf-spread-out") == "0.70 元/kWh" and txt(page, "#cf-days-out") == "330 天", "恢复默认后读数回到 5.03 年与默认标签", r["out-payback"])
            page.locator("#calc-form").evaluate("(f) => f.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }))")
            page.wait_for_timeout(80)
            check(calc_read(page)["out-payback"] == "5.03 年", "提交测算表单不会刷新页面（submit 被拦截后读数不变）")
            check(errs == [], "测算页交互全程无 console error / pageerror", "; ".join(errs[:4]))

            # -------------------------------------------------------- 8
            section("8. 测算页：查询参数与引擎边界")
            go(page, base, "calculator.html?model=c500&spread=0.8&cycles=2&days=350")
            r = calc_read(page)
            check(page.input_value("#cf-model") == "c500" and page.input_value("#cf-spread") == "0.8" and page.input_value("#cf-days") == "350" and page.is_checked("#cf-cycles-2"), "查询参数写入表单：c500 / 0.80 元/kWh / 2 次循环 / 350 天")
            check(txt(page, "#cf-spread-out") == "0.80 元/kWh" and txt(page, "#cf-days-out") == "350 天", "读数标签同步为 0.80 元/kWh 与 350 天")
            check(r["out-revenue"] == "52.62 万元" and r["out-invest"] == "85.61 万元" and r["out-om"] == "1.28 万元" and r["out-net"] == "51.33 万元", "该工况年收益 52.62 万元、投资 85.61 万元、运维 1.28 万元、年净收益 51.33 万元", r)
            check(r["out-payback"] == "1.67 年" and r["out-co2"] == "375.1 t/年" and r["out-lifetime"] == "427.73 万元" and r["out-discharge"] == "657,720 kWh", "回收期 1.67 年、减碳 375.1 t/年、10 年累计 427.73 万元、年放电 657,720 kWh", r)
            go(page, base, "calculator.html?model=nope&spread=abc&cycles=9&days=xyz")
            r = calc_read(page)
            check(page.input_value("#cf-model") == "c100" and page.input_value("#cf-spread") == "0.7" and page.input_value("#cf-days") == "330" and page.is_checked("#cf-cycles-1") and r["out-payback"] == "5.03 年", "非法查询参数被忽略，回落到默认 C100 与 5.03 年", r["out-payback"])
            go(page, base, "calculator.html?model=c250")
            check(page.input_value("#cf-model") == "c250" and calc_read(page)["out-payback"] == "4.57 年", "只传 model=c250 时出 4.57 年")
            edge = page.evaluate(
                """() => {
                    const C = window.Calc, D = window.CC_DATA;
                    const zero = C.arbitrageForModel(D, "c100", { spread: 0, cycles: 1, days: 330 });
                    const neg = C.arbitrageForModel(D, "c100", { spread: 0.3, cycles: 1, days: 300 });
                    return { zeroPay: C.formatPayback(zero.paybackYears), zeroNet: C.formatWan(zero.annualNet), zeroInf: zero.paybackYears === Infinity, negPay: C.formatPayback(neg.paybackYears), negLife: C.formatWan(neg.lifetimeNet) };
                }"""
            )
            check(edge["zeroPay"] == "无法回收" and edge["zeroNet"] == "-0.31 万元" and edge["zeroInf"] is True, "零价差时回收期为 Infinity，界面读作「无法回收」，年净收益 -0.31 万元", edge)
            check(edge["negPay"] == "14.63 年" and edge["negLife"] == "-6.46 万元", "低收益工况（价差 0.30、1 次循环、300 天）回收期 14.63 年、10 年累计 -6.46 万元", edge)
            check(errs == [], "测算页查询参数与边界计算无 console error / pageerror", "; ".join(errs[:4]))

            # -------------------------------------------------------- 9
            section("9. 案例页：筛选、排序、空态与重置")
            go(page, base, "cases.html")
            page.wait_for_timeout(150)

            def case_ids():
                return page.locator("#cs-list .case-card").evaluate_all("(cs) => cs.map(c => c.getAttribute('data-case'))")

            check(page.locator("#cs-industry option").count() == 7 and page.locator("#cs-region option").count() == 6 and page.locator("#cs-model option").count() == 4, "下拉选项来自数据：7 个行业、6 个地区、4 个型号选项（含全部）", [page.locator("#cs-industry option").count(), page.locator("#cs-region option").count(), page.locator("#cs-model option").count()])
            check(page.locator("#cs-sort option").count() == 3 and vals(page, "#cs-sort option") == ["saving", "payback", "capacity"], "排序 3 项：年节省 / 回收期 / 容量")
            check(case_ids() == ["c04", "c10", "c03", "c08", "c05", "c01", "c07", "c09", "c06", "c02"], "默认按年节省降序：c04 c10 c03 c08 c05 c01 c07 c09 c06 c02", case_ids())
            check(txt(page, "#cs-summary") == "共 10 个案例 · 合计年节省 150.2 万元 · 平均回收期 3.90 年", "默认汇总：共 10 个案例 · 合计年节省 150.2 万元 · 平均回收期 3.90 年", txt(page, "#cs-summary"))
            check(page.locator("#cs-empty").is_hidden() and page.locator("#cs-list").is_visible(), "有结果时空态隐藏、列表可见")
            page.select_option("#cs-industry", "electronics")
            page.wait_for_timeout(120)
            check(case_ids() == ["c04", "c10", "c03"] and txt(page, "#cs-summary") == "共 3 个案例 · 合计年节省 70.9 万元 · 平均回收期 3.70 年", "行业=电子制造：3 条（c04 c10 c03）、合计 70.9 万元、平均 3.70 年", [case_ids(), txt(page, "#cs-summary")])
            scroll_to(page, "#case-filters", -84)
            shot(page, "08-cases-filter-desktop.png")
            page.select_option("#cs-region", "east")
            page.wait_for_timeout(120)
            check(case_ids() == ["c03"] and txt(page, "#cs-summary").startswith("共 1 个案例"), "再叠加地区=华东：只剩 c03 一条", [case_ids(), txt(page, "#cs-summary")])
            page.locator("#cs-reset").click()
            page.wait_for_timeout(200)
            check(case_ids() == ["c04", "c10", "c03", "c08", "c05", "c01", "c07", "c09", "c06", "c02"] and page.input_value("#cs-industry") == "all" and page.input_value("#cs-region") == "all" and page.input_value("#cs-search") == "" and txt(page, "#cs-summary") == "共 10 个案例 · 合计年节省 150.2 万元 · 平均回收期 3.90 年", "「重置筛选」清空行业/地区/关键词并恢复 10 条与默认汇总", [case_ids()[:3], page.input_value("#cs-industry"), page.input_value("#cs-region")])
            page.select_option("#cs-model", "c250")
            page.wait_for_timeout(120)
            check(case_ids() == ["c05", "c01", "c07", "c09"] and txt(page, "#cs-summary") == "共 4 个案例 · 合计年节省 46.4 万元 · 平均回收期 3.95 年", "型号=C250：4 条（c05 c01 c07 c09）、合计 46.4 万元、平均 3.95 年", [case_ids(), txt(page, "#cs-summary")])
            page.select_option("#cs-model", "all")
            page.fill("#cs-search", "电子")
            page.wait_for_timeout(120)
            check(case_ids() == ["c04", "c10", "c03", "c02"], "关键词「电子」：c04 c10 c03 c02", case_ids())
            check(page.locator("#cs-list .case-card h3", has_text="宁波某汽车电子厂").count() == 1, "关键词匹配标题里的「汽车电子」")
            page.fill("#cs-search", "物流")
            page.wait_for_timeout(120)
            check(case_ids() == ["c07", "c09"] and "is-two" in (attr(page, "#cs-list", "class") or ""), "关键词「物流」：2 条（c07 c09），列表套用两列布局 is-two", case_ids())
            page.fill("#cs-search", "")
            page.select_option("#cs-sort", "payback")
            page.wait_for_timeout(120)
            check(case_ids() == ["c05", "c04", "c10", "c03", "c08", "c06", "c01", "c07", "c09", "c02"], "按回收期升序：c05 c04 c10 c03 c08 c06 c01 c07 c09 c02", case_ids())
            check("3.5" in txt(page, "#cs-list .case-card") and "年" in txt(page, "#cs-list .case-card"), "回收期排序首卡为 3.5 年的绍兴某印染集团")
            page.select_option("#cs-sort", "capacity")
            page.wait_for_timeout(120)
            check(case_ids() == ["c04", "c10", "c03", "c08", "c05", "c01", "c07", "c09", "c06", "c02"], "按容量降序（C500 四条在前，C100 两条在后）", case_ids())
            page.select_option("#cs-sort", "saving")
            page.fill("#cs-search", "zzz")
            page.wait_for_timeout(120)
            check(page.locator("#cs-empty").is_visible() and page.locator("#cs-list").is_hidden() and page.locator("#cs-list .case-card").count() == 0, "无结果时显示空态 #cs-empty 并隐藏列表")
            check(txt(page, "#cs-summary") == "共 0 个案例 · 合计年节省 0.0 万元 · 平均回收期 0.00 年", "无结果汇总：共 0 个案例 · 合计年节省 0.0 万元 · 平均回收期 0.00 年", txt(page, "#cs-summary"))
            page.locator("#cs-empty-reset").click()
            page.wait_for_timeout(150)
            check(case_ids() == ["c04", "c10", "c03", "c08", "c05", "c01", "c07", "c09", "c06", "c02"] and page.input_value("#cs-search") == "" and page.locator("#cs-empty").is_hidden(), "空态里的「清空全部筛选」恢复 10 条案例")
            check(errs == [], "案例页交互全程无 console error / pageerror", "; ".join(errs[:4]))

            # -------------------------------------------------------- 10
            section("10. 询价页：空表单校验")
            page.evaluate("() => { try { localStorage.removeItem('cc-leads-v1'); } catch (e) {} }")
            go(page, base, "contact.html")
            check(page.locator("#q-region option").count() == 6 and page.locator("#q-model option").count() == 5, "地区下拉 1 个提示 + 5 个地区；型号下拉 1 个提示 + 3 款 + 暂不确定", [page.locator("#q-region option").count(), page.locator("#q-model option").count()])
            check(vals(page, "#q-model option") == ["", "c100", "c250", "c500", "undecided"], "意向型号选项依次为 c100 / c250 / c500 / undecided", vals(page, "#q-model option"))
            check(page.locator("#lead-empty").is_visible() and page.locator("#lead-list li").count() == 0, "清空存储后「最近提交」为空态")
            page.locator("#q-submit").click()
            page.wait_for_timeout(120)
            keys = ["name", "company", "phone", "region", "model", "consent", "message"]
            e = err_texts(page, keys)
            check(e["name"] == "请填写联系人姓名（至少 2 个字）。" and e["company"] == "请填写公司名称（至少 2 个字）。", "空提交：姓名与公司提示至少 2 个字", e)
            check(e["phone"] == "请填写 11 位手机号。" and e["region"] == "请选择所在地区。" and e["model"] == "请选择意向型号。", "空提交：手机号 / 地区 / 型号各有专属提示", e)
            check(e["consent"] == "请先阅读并勾选同意隐私说明。" and e["message"] == "", "空提交：隐私勾选提示，备注选填不报错", e)
            check(txt(page, "#q-status") == "还有 6 项需要修正，请检查标红的字段。", "状态行汇总「还有 6 项需要修正」", txt(page, "#q-status"))
            check(attr(page, "#q-name", "aria-invalid") == "true" and attr(page, "#q-consent", "aria-invalid") == "true" and page.locator("form#quote-form [aria-invalid='true']").count() == 6, "6 个出错控件标 aria-invalid=true")
            check(page.evaluate("() => document.activeElement && document.activeElement.id") == "q-name", "焦点移到第一个出错字段 #q-name")
            check(page.locator("#quote-success").is_hidden() and page.evaluate("() => localStorage.getItem('cc-leads-v1')") is None, "校验失败不显示成功面板、不写入 localStorage")

            # -------------------------------------------------------- 11
            section("11. 询价页：字段级校验与「再填一份」")
            page.fill("#q-name", "王")
            page.fill("#q-company", "澄")
            page.fill("#q-phone", "2380013800")
            page.select_option("#q-region", "east")
            page.select_option("#q-model", "c250")
            page.fill("#q-message", "好的" * 101)
            page.locator("#q-submit").click()
            page.wait_for_timeout(120)
            e = err_texts(page, keys)
            check(e["name"] == "请填写联系人姓名（至少 2 个字）。" and e["company"] == "请填写公司名称（至少 2 个字）。", "1 个字的姓名 / 公司被判为过短")
            check(e["phone"] == "手机号格式不正确，应为 1 开头的 11 位数字。" and attr(page, "#q-phone", "aria-invalid") == "true", "非 1 开头的号码提示手机号格式不正确，而不是「请填写」", e["phone"])
            check(e["consent"] == "请先阅读并勾选同意隐私说明。" and attr(page, "#q-consent", "aria-invalid") == "true", "未勾选隐私说明被拦截")
            check(e["message"] == "备注不超过 200 字。" and attr(page, "#q-message", "aria-invalid") == "true", "备注 202 字被判超长", e["message"])
            check(txt(page, "#q-msg-count") == "202 / 200" and "over" in (attr(page, "#q-msg-count", "class") or ""), "备注计数显示 202 / 200 并标 over", txt(page, "#q-msg-count"))
            check(e["region"] == "" and e["model"] == "", "已选地区与型号不报错")
            check(txt(page, "#q-status") == "还有 5 项需要修正，请检查标红的字段。", "此时状态行剩 5 项需要修正（姓名、公司、手机号、隐私勾选、备注）", txt(page, "#q-status"))
            page.fill("#q-name", "王工")
            page.fill("#q-company", "澄川精密")
            page.fill("#q-phone", "13800138000")
            page.fill("#q-message", "好" * 200)
            page.check("#q-consent")
            page.wait_for_timeout(80)
            check(txt(page, "#q-msg-count") == "200 / 200" and "over" not in (attr(page, "#q-msg-count", "class") or ""), "备注正好 200 字不标 over")
            page.locator("#q-submit").click()
            page.wait_for_timeout(150)
            qid = txt(page, "#quote-id")
            check(page.locator("#quote-success").is_visible() and re.fullmatch(r"CC-\d{8}-0001", qid) is not None, "修正后提交成功，首条编号 CC-YYYYMMDD-0001", qid)
            check(txt(page, "#q-status") == "提交成功，报价编号 %s。" % qid, "状态行文案「提交成功，报价编号 …。」", txt(page, "#q-status"))
            rec = json.loads(page.evaluate("() => localStorage.getItem('cc-leads-v1')"))[0]
            check(rec["message"] == "好" * 200 and len(rec["message"]) == 200, "200 字备注完整写入记录")
            check(err_texts(page, keys)["name"] == "" and page.locator("#quote-form [aria-invalid='true']").count() == 0, "提交成功后所有错误文案与 aria-invalid 清空")
            page.locator("#quote-again").click()
            page.wait_for_timeout(100)
            check(page.locator("#quote-success").is_hidden() and txt(page, "#q-status") == "" and page.evaluate("() => document.activeElement && document.activeElement.id") == "q-name", "「再填一份」隐藏成功面板、清空状态并把焦点放回 #q-name")
            check(errs == [], "询价页校验流程无 console error / pageerror", "; ".join(errs[:4]))

            # -------------------------------------------------------- 12
            section("12. 询价页：提交成功、本机记录与 20 条上限")
            page.evaluate("() => { try { localStorage.removeItem('cc-leads-v1'); } catch (e) {} }")
            go(page, base, "contact.html")
            fill_quote(page)
            check(txt(page, "#q-msg-count") == "24 / 200", "备注实时计数：示例备注 24 字", txt(page, "#q-msg-count"))
            page.locator("#q-submit").click()
            page.wait_for_timeout(150)
            qid = txt(page, "#quote-id")
            check(re.fullmatch(r"CC-\d{8}-0001", qid) is not None and page.locator("#quote-success").is_visible(), "提交成功后 #quote-success 可见，编号 CC-YYYYMMDD-0001", qid)
            check(page.evaluate("() => document.activeElement && document.activeElement.id") == "quote-success", "提交成功后焦点移到成功面板 #quote-success")
            check(page.input_value("#q-name") == "" and page.input_value("#q-company") == "" and page.input_value("#q-phone") == "" and not page.is_checked("#q-consent") and page.input_value("#q-message") == "", "提交成功后表单已 reset")
            check(txt(page, "#q-msg-count") == "0 / 200", "reset 后备注计数回到 0 / 200", txt(page, "#q-msg-count"))
            summ = txt(page, "#quote-summary")
            check(all(k in summ for k in ["王工", "杭州澄川精密制造有限公司", "13800138000", "华东", "澄川 C250 集装箱式", "配变 800 kVA"]), "成功面板汇总联系人 / 公司 / 手机号 / 地区 / 型号 / 备注", summ.replace("\n", " | "))
            leads = json.loads(page.evaluate("() => localStorage.getItem('cc-leads-v1')"))
            check(isinstance(leads, list) and len(leads) == 1, "localStorage cc-leads-v1 写入 1 条")
            rec = leads[0]
            check(rec.get("id") == qid and rec.get("name") == "王工" and rec.get("company") == "杭州澄川精密制造有限公司" and rec.get("phone") == "13800138000" and rec.get("region") == "east" and rec.get("regionLabel") == "华东" and rec.get("model") == "c250" and rec.get("modelLabel") == "澄川 C250 集装箱式" and rec.get("message") == "配变 800 kVA，两班制生产，想了解回收期。", "记录字段齐全且与表单一致", rec)
            check(isinstance(rec.get("createdAt"), str) and re.fullmatch(r"\d{4}-\d{2}-\d{2} \d{2}:\d{2}", rec.get("createdAtText", "")) is not None, "记录含 createdAt（ISO）与 createdAtText（YYYY-MM-DD HH:MM）", rec.get("createdAtText"))
            check(qid in txt(page, "#lead-list") and page.locator("#lead-list li").count() == 1 and page.locator("#lead-empty").is_hidden(), "最近提交列表显示新记录并隐藏空态")
            scroll_to(page, "#quote-success", -84)
            shot(page, "09-contact-success-desktop.png")
            page.reload(wait_until="load")
            page.wait_for_timeout(200)
            check(page.locator("#lead-list li").count() == 1 and qid in txt(page, "#lead-list"), "刷新页面后最近提交仍保留（localStorage 持久化）")
            check(page.locator("#quote-success").is_hidden(), "刷新后成功面板恢复隐藏")
            for i in range(2, 22):
                if i > 2:
                    page.locator("#quote-again").click()
                fill_quote(page, name="王工%02d" % i, phone="138001380%02d" % i, message="第 %d 份演示询价" % i)
                page.locator("#q-submit").click()
                page.wait_for_timeout(60)
            leads = json.loads(page.evaluate("() => localStorage.getItem('cc-leads-v1')"))
            count = page.locator("#lead-list li").count()
            check(len(leads) == 20 and count == 20, "连续提交 21 份后 localStorage 与列表都只保留 20 条", (len(leads), count))
            check(leads[0]["id"].endswith("-0021") and leads[-1]["id"].endswith("-0002") and leads[0]["id"][:11] == leads[-1]["id"][:11], "新记录在前、最旧的被截掉：首条 -0021、末条 -0002，日期前缀相同", (leads[0]["id"], leads[-1]["id"]))
            check(leads[0]["name"] == "王工21" and leads[19]["name"] == "王工02", "列表按提交时间倒序（王工21 在前、王工02 在末尾）", (leads[0]["name"], leads[19]["name"]))
            check(errs == [], "连续提交过程无 console error / pageerror", "; ".join(errs[:4]))

            # ======================================================== 手机端
            mctx = browser.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2, is_mobile=True, has_touch=True, locale="zh-CN", color_scheme="light")
            rp = mctx.new_page()
            merrs = []
            attach_errors(rp, merrs)

            # -------------------------------------------------------- 13
            section("13. 手机端（390×844）：导航、溢出与触控目标")
            overflow = {}
            for path in ["index.html", "products.html", "calculator.html", "cases.html", "contact.html", "404.html"]:
                go(rp, base, path)
                rp.wait_for_timeout(250)
                m = rp.evaluate("() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth, iw: window.innerWidth })")
                overflow[path] = m
            bad_overflow = {k: v for k, v in overflow.items() if v["sw"] > v["cw"] or v["cw"] != 390}
            check(not bad_overflow, "6 个页面在 390 宽视口下 scrollWidth == clientWidth == 390，无横向滚动", bad_overflow)
            go(rp, base, "index.html")
            check(rp.locator("#btn-nav").is_visible() and rp.locator("#site-nav").is_hidden(), "窄屏显示菜单按钮 #btn-nav，导航默认收起")
            rp.locator("#btn-nav").click()
            rp.wait_for_timeout(120)
            check("open" in (attr(rp, "#site-nav", "class") or "") and attr(rp, "#btn-nav", "aria-expanded") == "true" and rp.locator("#site-nav a").first.is_visible(), "点菜单按钮后 #site-nav 展开（.open），aria-expanded=true，链接可见")
            rp.keyboard.press("Escape")
            rp.wait_for_timeout(120)
            check("open" not in (attr(rp, "#site-nav", "class") or "") and attr(rp, "#btn-nav", "aria-expanded") == "false" and rp.evaluate("() => document.activeElement && document.activeElement.id") == "btn-nav", "按 Esc 收起菜单，焦点回到 #btn-nav")
            rp.locator("#btn-nav").click()
            rp.wait_for_timeout(120)
            rp.locator("#site-nav a[href='products.html']").click()
            rp.wait_for_load_state("load")
            rp.wait_for_timeout(200)
            check(rp.url.endswith("products.html") and "open" not in (attr(rp, "#site-nav", "class") or ""), "展开后点导航链接可跳转到产品页，新页面导航默认收起")
            small = {}
            for path in ["products.html", "calculator.html", "cases.html", "contact.html"]:
                go(rp, base, path)
                rp.wait_for_timeout(200)
                found = rp.evaluate(
                    """() => {
                        const out = [];
                        document.querySelectorAll('button, a.btn, .chip, select').forEach((el) => {
                            const cs = getComputedStyle(el);
                            if (cs.display === 'none' || cs.visibility === 'hidden') return;
                            const r = el.getBoundingClientRect();
                            if (r.width === 0 || r.height === 0) return;
                            if (r.height < 43.5) out.push((el.id || (typeof el.className === 'string' ? el.className : el.tagName)) + ':' + r.height.toFixed(1));
                        });
                        return out;
                    }"""
                )
                if found:
                    small[path] = found
            check(not small, "按钮、.btn 链接、快捷档位与下拉在手机端高度均 ≥ 44px", small)
            go(rp, base, "index.html")
            rp.wait_for_timeout(250)
            check(rp.locator("#hero-title").is_visible() and rp.url.endswith("index.html"), "手机截图前回到首页")
            rp.evaluate("() => window.scrollTo({ top: 0, behavior: 'instant' })")
            rp.wait_for_timeout(400)
            shot(rp, "10-mobile-home.png")
            check(merrs == [], "手机端首页与页面切换无 console error / pageerror", "; ".join(merrs[:4]))

            # -------------------------------------------------------- 14
            section("14. 减少动态效果与手机端询价")
            rmctx = browser.new_context(viewport={"width": 1440, "height": 900}, reduced_motion="reduce", locale="zh-CN", color_scheme="light")
            rmp = rmctx.new_page()
            rmerrs = []
            attach_errors(rmp, rmerrs)
            go(rmp, base, "index.html")
            rmp.wait_for_timeout(250)
            check(rmp.locator(".reveal").count() == 0, "prefers-reduced-motion: reduce 时不加 .reveal 淡入类，内容直接可见", rmp.locator(".reveal").count())
            check(rmp.locator(".product-card").first.is_visible() and rmp.locator(".stat-card").first.is_visible(), "减少动态效果下产品卡与数据卡首屏即可见")
            go(rmp, base, "calculator.html")
            rmp.wait_for_timeout(150)
            rci = canvas_info(rmp)
            check(calc_read(rmp)["out-payback"] == "5.03 年" and rci["painted"] > 5000, "减少动态效果下测算页仍正常计算并绘制曲线")
            check(rmerrs == [], "减少动态效果上下文无 console error / pageerror", "; ".join(rmerrs[:4]))
            go(rp, base, "contact.html")
            fill_quote(rp, name="李工", company="宁波澄川电子有限公司", phone="13900139000", region="south", model="undecided", message="想请顾问推荐型号。")
            rp.locator("#q-submit").click()
            rp.wait_for_timeout(160)
            mqid = txt(rp, "#quote-id")
            check(rp.locator("#quote-success").is_visible() and re.fullmatch(r"CC-\d{8}-0001", mqid) is not None, "手机端提交成功并生成编号", mqid)
            check("暂不确定，请顾问推荐" in txt(rp, "#quote-summary") and "华南" in txt(rp, "#quote-summary"), "手机端成功面板显示「暂不确定，请顾问推荐」与华南", txt(rp, "#quote-summary").replace("\n", " | "))
            mrec = json.loads(rp.evaluate("() => localStorage.getItem('cc-leads-v1')"))[0]
            check(mrec["model"] == "undecided" and mrec["modelLabel"] == "暂不确定，请顾问推荐" and mrec["regionLabel"] == "华南", "undecided 型号写入记录且带可读标签")
            scroll_to(rp, "#quote-success", -70)
            shot(rp, "11-mobile-contact-success.png")
            check(merrs == [], "手机端询价流程无 console error / pageerror", "; ".join(merrs[:4]))
            mctx.close()
            rmctx.close()

            external = [u for u in reqs if not u.startswith(base) and not u.startswith("data:") and not u.startswith("blob:")]
            check(not external and errs == [], "桌面端全程 %d 个请求均指向本机，且无 console error / pageerror" % len(reqs), "; ".join((external + errs)[:4]))
            ctx.close()
            browser.close()

        # ------------------------------------------------------------ 15
        section("15. 截图产物（screenshots/，11 张）")
        for n in SHOT_NAMES:
            f = SHOTS / n
            ok = f.exists() and f.stat().st_size > 5000
            check(ok, "screenshots/" + n + " 存在且 > 5 KB", (str(f.stat().st_size) + " B") if f.exists() else "缺失")
        extra = [f.name for f in SHOTS.glob("*.png") if f.name not in SHOT_NAMES]
        check(not extra, "screenshots/ 下没有清单之外的 PNG", extra)
    finally:
        try:
            srv.shutdown()
            srv.server_close()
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
