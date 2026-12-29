# -*- coding: utf-8 -*-
"""《流量罗盘 · 网站流量分析看板》端到端验收测试（Playwright + 本机 Chrome）。

用法（在题包根目录）：python -X utf8 tests/e2e_playwright.py
产出：dashboard/screenshots/*.png（桌面 1440×900 共 10 张 + 手机 390×844 @2x 共 3 张）与 PASS/FAIL 汇总。
预期值全部由本脚本用 Python 从 assets/traffic-data.json 独立复算（四舍五入 0.5 进位），不复用页面里的 JS 引擎。
"""
import json, math, pathlib, sys
from datetime import date
from playwright.sync_api import sync_playwright

try:
    sys.stdout.reconfigure(encoding='utf-8')
except Exception:
    pass

PKG = pathlib.Path(__file__).resolve().parent.parent
INDEX = (PKG / 'dashboard' / 'index.html').as_uri()
SHOTS = PKG / 'dashboard' / 'screenshots'
SHOTS.mkdir(parents=True, exist_ok=True)
DATA = json.loads((PKG / 'assets' / 'traffic-data.json').read_text(encoding='utf-8'))
TOKENS = json.loads((PKG / 'assets' / 'design-tokens.json').read_text(encoding='utf-8'))
DAILY = DATA['daily']
N = len(DAILY)
CH_IDS = [c['id'] for c in DATA['channels']]
FIELDS = ['visitors', 'visits', 'pageviews', 'bounces', 'durationSec', 'engaged', 'conversions']
CSV_HEADER = '日期,独立访客,访问次数,浏览量,跳出次数,总停留秒数,深度互动,转化次数'
KPI_IDS = ['visitors', 'visits', 'pageviews', 'avgDurationSec', 'bounceRate', 'convRate']
DEFAULT_STATE = {'days': 30, 'channel': 'all', 'metric': 'visits', 'theme': 'light', 'sortDir': 'desc'}

passed = 0
failed = 0
shots = 0


def check(name, cond, detail=''):
    global passed, failed
    if cond:
        passed += 1
        print('PASS ', name)
    else:
        failed += 1
        print('FAIL ', name, (':: ' + str(detail)) if detail != '' else '')


def shot(pg, name, full=False):
    global shots
    pg.screenshot(path=str(SHOTS / name), full_page=full)
    shots += 1


# ---------- Python 独立复算（与 metrics-spec 同口径、同取整规则：0.5 进位） ----------
def r1(x):
    return math.floor(x * 10 + 0.5) / 10


def fmt_int(n):
    return format(int(math.floor(n + 0.5)), ',')


def fmt_pct(x):
    return format(math.floor(x * 10 + 0.5) / 10, '.1f') + '%'


def fmt_dur(sec):
    t = max(0, int(math.floor(sec + 0.5)))
    return str(t // 60) + ':' + format(t % 60, '02d')


def fmt_delta(d):
    if d is None:
        return '—'
    d = r1(d)
    if d == 0:
        return '0.0%'
    return ('+' if d > 0 else '-') + format(abs(d), '.1f') + '%'


def sums(a, b, channel='all'):
    t = {k: 0 for k in FIELDS}
    ids = CH_IDS if channel == 'all' else [channel]
    for i in range(a, b + 1):
        row = DAILY[i]['byChannel']
        for cid in ids:
            for k in FIELDS:
                t[k] += row[cid][k]
    return t


def agg(days, channel='all'):
    end = N - 1
    start = end - days + 1
    prev_start = start - days
    cur = sums(start, end, channel)
    prev = sums(prev_start, start - 1, channel) if prev_start >= 0 else None
    ids = CH_IDS if channel == 'all' else [channel]

    def series(a, b):
        out = []
        for i in range(a, b + 1):
            r = {'date': DAILY[i]['date']}
            for k in FIELDS:
                r[k] = sum(DAILY[i]['byChannel'][cid][k] for cid in ids)
            out.append(r)
        return out

    return {'cur': cur, 'prev': prev, 'series': series(start, end),
            'prevSeries': series(prev_start, start - 1) if prev is not None else [],
            'startDate': DAILY[start]['date'], 'endDate': DAILY[end]['date']}


def kpi_vals(t):
    return {
        'visitors': t['visitors'], 'visits': t['visits'], 'pageviews': t['pageviews'],
        'avgDurationSec': t['durationSec'] / t['visits'] if t['visits'] else 0,
        'bounceRate': t['bounces'] / t['visits'] * 100 if t['visits'] else 0,
        'convRate': t['conversions'] / t['visitors'] * 100 if t['visitors'] else 0,
    }


def kpi_expected(days, channel='all'):
    a = agg(days, channel)
    cur = kpi_vals(a['cur'])
    prev = kpi_vals(a['prev']) if a['prev'] else None
    out = {}
    for k, v in cur.items():
        if k == 'avgDurationSec':
            disp = fmt_dur(v)
        elif k in ('bounceRate', 'convRate'):
            disp = fmt_pct(v)
        else:
            disp = fmt_int(v)
        delta = fmt_delta((v - prev[k]) / prev[k] * 100) if prev and prev[k] else '—'
        out[k] = {'display': disp, 'delta': delta}
    return out


def device_expected(days, channel='all'):
    end = N - 1
    start = end - days + 1
    ids = CH_IDS if channel == 'all' else [channel]
    ch_visits = {cid: sum(DAILY[i]['byChannel'][cid]['visits'] for i in range(start, end + 1)) for cid in ids}
    out = {}
    for dev in ['desktop', 'mobile', 'tablet']:
        w = sum(ch_visits[cid] * DATA['deviceMix'][cid][dev] for cid in ids)
        out[dev] = int(math.floor(w + 0.5))
    s = sum(out.values())
    return out, {k: v / s * 100 for k, v in out.items()}


def funnel_expected(days, channel='all'):
    c = agg(days, channel)['cur']
    return [c['visits'], c['visits'] - c['bounces'], c['engaged'], c['conversions']]


def pages_expected(days, channel='all'):
    pv = agg(days, channel)['cur']['pageviews']
    rows = []
    for i, p in enumerate(DATA['pages']):
        rows.append({'path': p['path'], 'title': p['title'], 'share': p['share'],
                     'pageviews': int(math.floor(pv * p['share'] + 0.5)), 'index': i})
    rows.sort(key=lambda r: (-r['pageviews'], -r['share'], r['index']))
    for rank, r in enumerate(rows):
        r['rank'] = rank + 1
    return rows


def heat_expected(days, channel='all'):
    visits = agg(days, channel)['cur']['visits']
    W = DATA['hourly']['weights']
    return [[int(math.floor(visits * W[d][h] + 0.5)) for h in range(24)] for d in range(7)]


def max_weight():
    W = DATA['hourly']['weights']
    best = (0, 0)
    for d in range(7):
        for h in range(24):
            if W[d][h] > W[best[0]][best[1]]:
                best = (d, h)
    return best


# ---------- 页面读取 ----------
def state(pg):
    return pg.evaluate('window.__dash.state')


def txt(pg, sel):
    return pg.locator(sel).first.inner_text()


def kpi_dom(pg, kid):
    card = pg.locator('.kpi-card[data-kpi="' + kid + '"]')
    return {
        'value': card.locator('.kpi-value').inner_text(),
        'delta': card.locator('.delta-badge').inner_text(),
        'cls': card.locator('.delta-badge').get_attribute('class') or '',
    }


def check_kpis(pg, label, days, channel='all'):
    exp = kpi_expected(days, channel)
    for kid in KPI_IDS:
        d = kpi_dom(pg, kid)
        want = exp[kid]
        ok = d['value'] == want['display'] and d['delta'] == want['delta']
        check(label + ' · KPI ' + kid + ' = ' + want['display'] + '（环比 ' + want['delta'] + '）', ok, d)


def canvas_ink(pg, sel):
    return pg.evaluate("""(sel) => {
      const c = document.querySelector(sel);
      const ctx = c.getContext('2d');
      const d = ctx.getImageData(0, 0, c.width, c.height).data;
      let n = 0, ink = 0;
      for (let i = 0; i < d.length; i += 4) { n++; if (d[i + 3] > 0) ink++; }
      return { n: n, ink: ink, w: c.width, h: c.height, cw: c.clientWidth, dpr: window.devicePixelRatio || 1 };
    }""", sel)


def rgb_of(h):
    h = h.lstrip('#')
    return [int(h[i:i + 2], 16) for i in (0, 2, 4)]


def parse_rgb(s):
    nums = s[s.index('(') + 1:s.index(')')].replace('/', ',').split(',')
    return [float(x) for x in nums[:3]]


def lum(rgb):
    def ch(c):
        c = c / 255.0
        return c / 12.92 if c <= 0.03928 else ((c + 0.055) / 1.055) ** 2.4
    r, g, b = [ch(x) for x in rgb]
    return 0.2126 * r + 0.7152 * g + 0.0722 * b


def contrast(a, b):
    la, lb = lum(a), lum(b)
    hi, lo = max(la, lb), min(la, lb)
    return (hi + 0.05) / (lo + 0.05)


def theme_contrast(name):
    c = TOKENS['colors'][name]
    return contrast(rgb_of(c['text']), rgb_of(c['bg'])), contrast(rgb_of(c['textMuted']), rgb_of(c['surface']))


def body_styles(pg):
    return pg.evaluate("""() => {
      const s = getComputedStyle(document.body);
      const f = getComputedStyle(document.querySelector('.kpi-card .kpi-formula'));
      return { color: s.color, bg: s.backgroundColor, muted: f.color };
    }""")


def parse_csv_row(r):
    return ','.join(str(r[k]) for k in ['date'] + FIELDS)


with sync_playwright() as p:
    b = p.chromium.launch(headless=True, channel='chrome')
    ctx = b.new_context(viewport={'width': 1440, 'height': 900}, accept_downloads=True)
    pg = ctx.new_page()
    page_errors = []
    pg.on('pageerror', lambda e: page_errors.append(str(e)[:240]))
    pg.goto(INDEX, wait_until='load')
    pg.wait_for_timeout(700)

    # ===== A. 加载与默认状态 =====
    check('加载无脚本错误且调试接口就绪',
          page_errors == [] and pg.evaluate('typeof window.__dash') == 'object'
          and pg.evaluate('typeof window.TrafficMetrics') == 'object'
          and pg.evaluate('typeof window.DashCharts') == 'object', page_errors)
    check('默认状态：近 30 天 / 全部渠道 / 访问次数 / 浅色 / 降序', state(pg) == DEFAULT_STATE, state(pg))
    check('标题含站点名与看板名',
          '栖岸笔记' in txt(pg, '.brand-site') and '流量罗盘' in txt(pg, 'h1') and '流量罗盘' in pg.title())
    kpi_order = pg.evaluate("""[...document.querySelectorAll('.kpi-card')].map(c => c.getAttribute('data-kpi'))""")
    check('KPI 卡 6 张且顺序为 独立访客→访问次数→浏览量→平均访问时长→跳出率→转化率', kpi_order == KPI_IDS, kpi_order)
    check('筛选 chip：全部渠道 + 6 个渠道共 7 个，默认全部渠道高亮',
          pg.locator('.chip').count() == 7 and pg.locator('.chip[data-channel="all"]').get_attribute('aria-pressed') == 'true')
    tops = pg.evaluate("""[...document.querySelectorAll('.kpi-card')].map(c => Math.round(c.getBoundingClientRect().top))""")
    check('桌面 1440 下 6 张 KPI 卡同排', len(set(tops)) == 1, tops)
    shot(pg, '01_desktop_light_default.png')

    # ===== B. 默认 30 天：KPI / 图表 / 表格 =====
    check_kpis(pg, '默认 30 天', 30)
    exp30 = kpi_expected(30)
    cls_visits = kpi_dom(pg, 'visits')['cls']
    cls_bounce = kpi_dom(pg, 'bounceRate')['cls']
    check('环比方向着色：访问次数上升为 good、跳出率上升为 bad', 'good' in cls_visits and 'bad' in cls_bounce, (cls_visits, cls_bounce))
    a30 = agg(30)
    note = txt(pg, '#range-note')
    check('窗口说明含当前窗口 12-01→12-30 与上一窗口 11-01→11-30，渠道：全部渠道',
          '2026-12-01 → 2026-12-30' in note and '2026-11-01 → 2026-11-30' in note and '渠道：全部渠道' in note, note)
    check('趋势图标题：近 30 天 · 访问次数 · 对比前 30 天', txt(pg, '#trend-caption') == '近 30 天 · 访问次数 · 对比前 30 天', txt(pg, '#trend-caption'))
    tm = pg.evaluate('window.__dash.getTrendModel()')
    check('趋势图数据 = 30 天逐日访问次数（与 Python 复算逐点一致，含上一窗口 30 点）',
          tm['values'] == [r['visits'] for r in a30['series']] and tm['prevValues'] == [r['visits'] for r in a30['prevSeries']],
          (len(tm['values']), tm['values'][:3]))
    ink = canvas_ink(pg, '#trend-canvas')
    check('趋势 canvas 已按 DPR 放大并实际绘制（像素宽 = CSS 宽 × DPR，墨迹像素 > 8%）',
          ink['ink'] / ink['n'] > 0.08 and ink['cw'] >= 600 and ink['w'] == round(ink['cw'] * ink['dpr']), ink)
    ink2 = canvas_ink(pg, '#device-canvas')
    check('设备环形图 canvas 已绘制（墨迹像素 > 8%）', ink2['ink'] / ink2['n'] > 0.08, ink2)
    dvis, dshare = device_expected(30)
    legend = pg.evaluate("""[...document.querySelectorAll('#device-legend li')].map(l => ({ id: l.getAttribute('data-device'), text: l.textContent }))""")
    check('设备图例 3 项：桌面端 50,489 / 手机 88,414 / 平板 9,585，占比 34.0% / 59.5% / 6.5%',
          [l['id'] for l in legend] == ['desktop', 'mobile', 'tablet']
          and all(fmt_int(dvis[l['id']]) in l['text'] and fmt_pct(dshare[l['id']]) in l['text'] for l in legend)
          and fmt_int(dvis['desktop']) == '50,489' and fmt_int(dvis['mobile']) == '88,414' and fmt_int(dvis['tablet']) == '9,585', legend)
    rank = pg.evaluate("""[...document.querySelectorAll('.rank-btn')].map(b => ({ id: b.getAttribute('data-channel'), text: b.querySelector('.rank-value').textContent, w: b.querySelector('.rank-bar').style.width }))""")
    rank_exp = sorted([(cid, sums(N - 30, N - 1, cid)['visits']) for cid in CH_IDS], key=lambda x: -x[1])
    check('渠道排行 6 行按访问次数降序，首行自然搜索 55,934 · 37.7%，主导条宽度 100%',
          [r['id'] for r in rank] == [x[0] for x in rank_exp] and rank[0]['id'] == 'search'
          and rank[0]['text'] == '55,934 · 37.7%'
          and all(abs(float(r['w'].rstrip('%')) - sums(N - 30, N - 1, r['id'])['visits'] / rank_exp[0][1] * 100) < 0.01 for r in rank), rank[:2])
    fun = pg.evaluate("""[...document.querySelectorAll('.funnel-step')].map(s => ({ v: s.querySelector('.funnel-value').textContent, r: s.querySelector('.funnel-rate').textContent }))""")
    fexp = funnel_expected(30)
    check('漏斗 4 步：148,488 → 75,401 → 28,545 → 2,722',
          [f['v'] for f in fun] == [fmt_int(x) for x in fexp] and [fmt_int(x) for x in fexp] == ['148,488', '75,401', '28,545', '2,722'], fun)
    p1 = fmt_pct(fexp[1] / fexp[0] * 100)
    p2 = fmt_pct(fexp[2] / fexp[1] * 100)
    p3 = fmt_pct(fexp[3] / fexp[2] * 100)
    p2f = fmt_pct(fexp[2] / fexp[0] * 100)
    pf = fmt_pct(fexp[3] / fexp[0] * 100)
    check('漏斗转化率：较上一步 50.8% / 37.9% / 9.5%，末步占首步 1.8%，首步标注起点 100.0%',
          p1 == '50.8%' and p2 == '37.9%' and p3 == '9.5%'
          and fun[0]['r'].startswith('起点') and '100.0%' in fun[0]['r']
          and ('较上一步 ' + p1) in fun[1]['r'] and ('占首步 ' + p1) in fun[1]['r']
          and p2f == '19.2%' and ('较上一步 ' + p2) in fun[2]['r'] and ('占首步 ' + p2f) in fun[2]['r']
          and ('较上一步 ' + p3) in fun[3]['r'] and ('占首步 ' + pf) in fun[3]['r'], fun)
    hexp = heat_expected(30)
    cells = pg.evaluate("""[...document.querySelectorAll('.heat-cell')].map(c => ({ v: Number(c.getAttribute('data-value')), d: Number(c.getAttribute('data-day')), h: Number(c.getAttribute('data-hour')), top: c.getAttribute('data-top'), bg: getComputedStyle(c).backgroundColor, title: c.title }))""")
    check('热力图 168 格，每格数值 = 四舍五入(148,488 × 权重)', len(cells) == 168 and all(c['v'] == hexp[c['d']][c['h']] for c in cells))
    tw = max_weight()
    top_cell = [c for c in cells if c['top'] == '1']
    check('热力图峰值格唯一且在周六 20 时，title 含 周六 20:00–21:00 与 约 1,969 次访问',
          len(top_cell) == 1 and top_cell[0]['d'] == tw[0] == 5 and top_cell[0]['h'] == tw[1] == 20
          and '周六 20:00–21:00' in top_cell[0]['title'] and '约 1,969 次访问' in top_cell[0]['title'], top_cell)
    mx = max(c['v'] for c in cells)
    mn = min(c['v'] for c in cells)
    top_bg = parse_rgb(top_cell[0]['bg'])
    low_bg = parse_rgb([c for c in cells if c['v'] == mn][0]['bg'])
    check('热力图色阶：最大格取最深刻（heat[7]）、最小格取最浅刻（heat[0]）',
          top_bg == rgb_of(TOKENS['heat'][7]) and low_bg == rgb_of(TOKENS['heat'][0]) and mx == top_cell[0]['v'], (top_bg, low_bg))
    ret = pg.evaluate("""[...document.querySelectorAll('.ret-cell')].map(c => ({ t: c.textContent, i: Number(c.getAttribute('data-cohort')), k: Number(c.getAttribute('data-day')), color: getComputedStyle(c).color }))""")
    R = DATA['retention']
    check('留存队列 8×8 = 64 格，逐格与 retention 数据一致（1 位小数）',
          len(ret) == 64 and all(r['t'] == format(R['cohorts'][r['i']]['rates'][r['k']], '.1f') for r in ret))
    check('留存 D0 列全为 100.0 且文字为白色（深色刻）',
          all(r['t'] == '100.0' and parse_rgb(r['color']) == [255, 255, 255] for r in ret if r['k'] == 0))
    rows = pg.evaluate("""[...document.querySelectorAll('#pages-body tr')].map(tr => ({ path: tr.getAttribute('data-path'), rank: tr.children[0].textContent, pv: tr.children[2].textContent, share: tr.children[3].textContent, title: tr.querySelector('.page-title').textContent }))""")
    pexp = pages_expected(30)
    check('热门页面 10 行，按浏览量降序且逐行与数据一致（首行 每月精选 40,123 / 13.2%，第 10 行 订阅周刊 11,551）',
          [r['path'] for r in rows] == [x['path'] for x in pexp]
          and all(r['pv'] == fmt_int(x['pageviews']) and r['share'] == fmt_pct(x['share'] * 100) and r['rank'] == str(x['rank']) for r, x in zip(rows, pexp))
          and rows[0]['title'] == '每月精选 · 2026 年度合辑' and rows[0]['pv'] == '40,123' and rows[0]['share'] == '13.2%'
          and rows[9]['pv'] == fmt_int(pexp[9]['pageviews']) == '11,551', rows[0])
    check('热门页面说明：前 10 合计 77.8%', '77.8%' in txt(pg, '#pages-caption'), txt(pg, '#pages-caption'))
    annos = pg.evaluate("""[...document.querySelectorAll('#annotations li')].map(l => ({ cls: l.className, text: l.textContent }))""")
    check('30 天窗口异常日标注 1 条：2026-12-12 峰值（邮件）',
          len(annos) == 1 and '2026-12-12' in annos[0]['text'] and '峰值' in annos[0]['text'] and '邮件' in annos[0]['text']
          and annos[0]['cls'] == 'anno anno-spike', annos)
    check('趋势模型带 1 个异常标注且 index = 11（12-12 为窗口第 12 天）',
          tm['anomalies'] == [{'index': 11, 'kind': 'spike', 'label': DATA['anomalies'][2]['label'], 'date': '2026-12-12'}], tm['anomalies'])

    # ===== C. 主题切换与对比度 =====
    pg.click('#theme-toggle')
    pg.wait_for_timeout(250)
    check('点击主题按钮 → 深色：html[data-theme=dark]、按钮文本 浅色主题、aria-pressed=true、state.theme=dark',
          pg.evaluate("""document.documentElement.getAttribute('data-theme')""") == 'dark' and txt(pg, '#theme-toggle') == '浅色主题'
          and pg.locator('#theme-toggle').get_attribute('aria-pressed') == 'true' and state(pg)['theme'] == 'dark')
    dark_ct, dark_mt = theme_contrast('dark')
    st_dark = body_styles(pg)
    check('深色主题：正文对比度 ≥ 7:1、次要文字 ≥ 4.5:1（按 tokens 实算），DOM 颜色与 tokens 一致',
          dark_ct >= 7.0 and dark_mt >= 4.5
          and parse_rgb(st_dark['bg']) == rgb_of(TOKENS['colors']['dark']['bg'])
          and parse_rgb(st_dark['color']) == rgb_of(TOKENS['colors']['dark']['text'])
          and parse_rgb(st_dark['muted']) == rgb_of(TOKENS['colors']['dark']['textMuted']),
          (round(dark_ct, 2), round(dark_mt, 2), st_dark))
    inkd = canvas_ink(pg, '#trend-canvas')
    check('深色主题切换后趋势图已重绘（有墨迹且数据模型不变）',
          inkd['ink'] / inkd['n'] > 0.08 and pg.evaluate('window.__dash.getTrendModel().values.length') == 30, inkd)
    shot(pg, '02_desktop_dark_default.png')
    pg.click('#theme-toggle')
    pg.wait_for_timeout(250)
    light_ct, light_mt = theme_contrast('light')
    st_light = body_styles(pg)
    check('切回浅色：正文对比度 ≥ 7:1、次要文字 ≥ 4.5:1，DOM 背景/正文/次要文字颜色与 tokens 一致',
          pg.evaluate("""document.documentElement.getAttribute('data-theme')""") == 'light'
          and light_ct >= 7.0 and light_mt >= 4.5 and txt(pg, '#theme-toggle') == '深色主题'
          and parse_rgb(st_light['bg']) == rgb_of(TOKENS['colors']['light']['bg'])
          and parse_rgb(st_light['color']) == rgb_of(TOKENS['colors']['light']['text'])
          and parse_rgb(st_light['muted']) == rgb_of(TOKENS['colors']['light']['textMuted']),
          (round(light_ct, 2), round(light_mt, 2), st_light))

    # ===== D. 时间窗口 7 天 =====
    pg.click('.seg-btn[data-days="7"]')
    pg.wait_for_timeout(250)
    note7 = txt(pg, '#range-note')
    check('点击近 7 天：state.days=7、按钮 aria-pressed 切换、窗口说明 12-24→12-30 与上一窗口 12-17→12-23',
          state(pg)['days'] == 7 and pg.locator('.seg-btn[data-days="7"]').get_attribute('aria-pressed') == 'true'
          and pg.locator('.seg-btn[data-days="30"]').get_attribute('aria-pressed') == 'false'
          and '2026-12-24 → 2026-12-30' in note7 and '2026-12-17 → 2026-12-23' in note7, note7)
    check_kpis(pg, '近 7 天', 7)
    tm7 = pg.evaluate('window.__dash.getTrendModel()')
    a7 = agg(7)
    check('近 7 天趋势数据 7 点且与复算一致（含上一窗口 7 点）；标题「近 7 天 · 访问次数 · 对比前 7 天」',
          tm7['values'] == [r['visits'] for r in a7['series']] and tm7['prevValues'] == [r['visits'] for r in a7['prevSeries']]
          and len(tm7['values']) == 7 and txt(pg, '#trend-caption') == '近 7 天 · 访问次数 · 对比前 7 天')
    v7 = a7['cur']['visits']
    top7 = pg.evaluate("""[...document.querySelectorAll('.heat-cell')].filter(c => c.getAttribute('data-top') === '1').map(c => Number(c.getAttribute('data-value')))""")
    want7 = int(math.floor(v7 * DATA['hourly']['weights'][tw[0]][tw[1]] + 0.5))
    check('近 7 天热力图随窗口重算：峰值格 = 四舍五入(7 天访问次数 × 最大权重)',
          top7 == [want7] and want7 == heat_expected(7)[tw[0]][tw[1]], (top7, want7, v7))
    check('近 7 天窗口无异常日 → 显示空状态文案', '没有登记的异常日' in txt(pg, '#annotations'), txt(pg, '#annotations'))
    shot(pg, '03_desktop_light_window7.png')

    # ===== E. 趋势指标切换 =====
    pg.select_option('#metric-select', 'pageviews')
    pg.wait_for_timeout(250)
    tmf = pg.evaluate('window.__dash.getTrendModel()')
    check('趋势指标切到浏览量：state.metric=pageviews、模型值 = 逐日浏览量、标题含浏览量',
          state(pg)['metric'] == 'pageviews' and tmf['values'] == [r['pageviews'] for r in a7['series']]
          and '浏览量' in txt(pg, '#trend-caption'), txt(pg, '#trend-caption'))
    pg.click('.seg-btn[data-days="30"]')
    pg.wait_for_timeout(250)
    tmf30 = pg.evaluate('window.__dash.getTrendModel()')
    check('近 30 天 + 浏览量：模型 30 点且 = 逐日浏览量，标题「近 30 天 · 浏览量 · 对比前 30 天」',
          tmf30['values'] == [r['pageviews'] for r in a30['series']] and len(tmf30['values']) == 30
          and txt(pg, '#trend-caption') == '近 30 天 · 浏览量 · 对比前 30 天')
    shot(pg, '04_desktop_metric_pageviews_30d.png')
    pg.select_option('#metric-select', 'visits')
    pg.wait_for_timeout(200)
    check('趋势指标切回访问次数，KPI 不受指标切换影响',
          state(pg)['metric'] == 'visits' and kpi_dom(pg, 'visits')['value'] == exp30['visits']['display']
          and txt(pg, '#trend-caption') == '近 30 天 · 访问次数 · 对比前 30 天')

    # ===== F. 渠道联动（排行按钮 / chip / Esc） =====
    pg.click('.rank-btn[data-channel="social"]')
    pg.wait_for_timeout(250)
    check('点击排行「社交媒体」→ channel=social，chip 与排行按钮 aria-pressed=true',
          state(pg)['channel'] == 'social' and pg.locator('.chip[data-channel="social"]').get_attribute('aria-pressed') == 'true'
          and pg.locator('.rank-btn[data-channel="social"]').get_attribute('aria-pressed') == 'true')
    check_kpis(pg, '近 30 天 · 社交媒体', 30, 'social')
    aria_v = pg.locator('.kpi-card[data-kpi="visits"]').get_attribute('aria-label') or ''
    check('渠道说明同步为社交媒体，KPI 卡 aria-label 同步为重算后的访问次数 22,363',
          '渠道：社交媒体' in txt(pg, '#range-note') and '访问次数 22,363' in aria_v and '环比' in aria_v, aria_v)
    f_soc = funnel_expected(30, 'social')
    fun_soc = pg.evaluate("""[...document.querySelectorAll('.funnel-value')].map(s => s.textContent)""")
    check('漏斗随渠道重算：首步 = 社交媒体 30 天访问次数 22,363',
          fun_soc == [fmt_int(x) for x in f_soc] and fun_soc[0] == '22,363', fun_soc)
    dv_s, ds_s = device_expected(30, 'social')
    leg_s = pg.evaluate("""[...document.querySelectorAll('#device-legend li')].map(l => ({ id: l.getAttribute('data-device'), text: l.textContent }))""")
    check('设备分布随渠道联动：社交媒体下手机占比约 86%（与复算一致）',
          all(fmt_int(dv_s[l['id']]) in l['text'] and fmt_pct(ds_s[l['id']]) in l['text'] for l in leg_s) and ds_s['mobile'] > 80, leg_s)
    top_s = pg.evaluate("""[...document.querySelectorAll('.heat-cell')].filter(c => c.getAttribute('data-top') === '1').map(c => Number(c.getAttribute('data-value')))""")
    check('热力图随渠道重算：峰值格 = 四舍五入(22,363 × 最大权重)',
          top_s == [int(math.floor(f_soc[0] * DATA['hourly']['weights'][tw[0]][tw[1]] + 0.5))], top_s)
    rk = pg.evaluate("""[...document.querySelectorAll('.rank-value')].map(s => s.textContent)""")
    check('渠道排行始终显示全渠道对比（不因筛选而只剩一行）', len(rk) == 6 and rk[0] == '55,934 · 37.7%', rk)
    shot(pg, '05_desktop_channel_social.png')
    pg.click('.chip[data-channel="direct"]')
    pg.wait_for_timeout(250)
    check('点击 chip「直接访问」→ channel=direct，KPI 访问次数 33,798，排行高亮随之切换',
          state(pg)['channel'] == 'direct' and kpi_dom(pg, 'visits')['value'] == fmt_int(agg(30, 'direct')['cur']['visits']) == '33,798'
          and pg.locator('.rank-btn[data-channel="direct"]').get_attribute('aria-pressed') == 'true'
          and pg.locator('.rank-btn[data-channel="social"]').get_attribute('aria-pressed') == 'false')
    pg.keyboard.press('Escape')
    pg.wait_for_timeout(250)
    check('按 Esc 清除渠道筛选：channel=all、全部渠道 chip 恢复高亮、KPI 恢复 148,488',
          state(pg)['channel'] == 'all' and pg.locator('.chip[data-channel="all"]').get_attribute('aria-pressed') == 'true'
          and kpi_dom(pg, 'visits')['value'] == '148,488' and '渠道：全部渠道' in txt(pg, '#range-note'))
    pg.click('.rank-btn[data-channel="search"]')
    pg.wait_for_timeout(200)
    check('点击排行「自然搜索」→ channel=search，KPI 访问次数 55,934',
          state(pg)['channel'] == 'search' and kpi_dom(pg, 'visits')['value'] == '55,934')
    pg.click('.rank-btn[data-channel="search"]')
    pg.wait_for_timeout(200)
    check('再次点击同一排行行 → 取消筛选回到 all', state(pg)['channel'] == 'all' and kpi_dom(pg, 'visits')['value'] == '148,488')

    # ===== G. 近 60 天与异常日标注、悬浮提示 =====
    pg.click('.seg-btn[data-days="60"]')
    pg.wait_for_timeout(250)
    check_kpis(pg, '近 60 天', 60)
    annos60 = pg.evaluate("""[...document.querySelectorAll('#annotations li')].map(l => ({ cls: l.className, text: l.textContent }))""")
    check('近 60 天窗口异常日 2 条：11-03 谷值（站点维护）与 12-12 峰值（邮件推送）',
          len(annos60) == 2 and '2026-11-03' in annos60[0]['text'] and annos60[0]['cls'] == 'anno anno-dip'
          and '谷值' in annos60[0]['text'] and '站点维护' in annos60[0]['text']
          and '2026-12-12' in annos60[1]['text'] and '峰值' in annos60[1]['text'], annos60)
    tm60 = pg.evaluate('window.__dash.getTrendModel()')
    i_dip = (date(2026, 11, 3) - date(2026, 11, 1)).days
    i_spk = (date(2026, 12, 12) - date(2026, 11, 1)).days
    check('近 60 天趋势模型带 2 个异常标注，index = 2（11-03）与 41（12-12），窗口起点 2026-11-01',
          tm60['labels'][0] == '2026-11-01' and [x['index'] for x in tm60['anomalies']] == [i_dip, i_spk] == [2, 41],
          (tm60['labels'][0], tm60['anomalies']))
    shot(pg, '06_desktop_window60_annotations.png')
    pg.locator('#trend-canvas').scroll_into_view_if_needed()
    pg.wait_for_timeout(150)
    rect = pg.locator('#trend-canvas').bounding_box()
    w_t = pg.evaluate("Math.round(document.getElementById('trend-canvas').clientWidth)")
    pad_l = 58 if w_t >= 720 else 44
    plot_w = w_t - pad_l - 14
    hx = rect['x'] + pad_l + plot_w * i_spk / 59
    hy = rect['y'] + rect['height'] * 0.45
    pg.mouse.move(hx, hy)
    pg.wait_for_timeout(250)
    tip_vis = pg.locator('#trend-tip').is_visible()
    tip_txt = txt(pg, '#trend-tip')
    check('悬浮趋势图 12-12 数据点 → 提示框可见，含日期、本期访问次数、上一窗口与 ▲ 峰值说明',
          tip_vis and '2026-12-12' in tip_txt and '本期访问次数' in tip_txt and '上一窗口' in tip_txt and '峰值' in tip_txt, tip_txt)
    shot(pg, '07_desktop_tooltip.png')
    pg.mouse.move(rect['x'] - 30, rect['y'] - 30)
    pg.wait_for_timeout(250)
    check('指针移出趋势图 → 提示框隐藏', not pg.locator('#trend-tip').is_visible())

    # ===== H. 回到 30 天，表格排序 =====
    pg.click('.seg-btn[data-days="30"]')
    pg.wait_for_timeout(250)
    pg.click('#pages-sort')
    pg.wait_for_timeout(250)
    rows_asc = pg.evaluate("""[...document.querySelectorAll('#pages-body tr')].map(tr => ({ path: tr.getAttribute('data-path'), pv: tr.children[2].textContent, rank: tr.children[0].textContent }))""")
    check('点击「浏览量」排序 → 升序：首行为订阅周刊（11,551），保留原排名列 10，按钮变 浏览量 ↑ 且 aria-pressed=true',
          state(pg)['sortDir'] == 'asc' and [r['path'] for r in rows_asc] == [x['path'] for x in reversed(pexp)]
          and rows_asc[0]['pv'] == fmt_int(pexp[-1]['pageviews']) == '11,551' and rows_asc[0]['rank'] == '10'
          and txt(pg, '#pages-sort') == '浏览量 ↑' and pg.locator('#pages-sort').get_attribute('aria-pressed') == 'true', rows_asc[0])
    shot(pg, '08_desktop_pages_sorted_asc.png')
    pg.click('#pages-sort')
    pg.wait_for_timeout(250)
    check('再次点击 → 恢复降序（每月精选 40,123 在首行）',
          state(pg)['sortDir'] == 'desc' and txt(pg, '#pages-body tr:first-child .pageviews-cell') == '40,123'
          and txt(pg, '#pages-sort') == '浏览量 ↓' and pg.locator('#pages-sort').get_attribute('aria-pressed') == 'false')

    # ===== I. 深色 + 邮件订阅 + 近 7 天 =====
    pg.click('#theme-toggle')
    pg.wait_for_timeout(200)
    pg.click('.chip[data-channel="email"]')
    pg.wait_for_timeout(200)
    pg.click('.seg-btn[data-days="7"]')
    pg.wait_for_timeout(250)
    check('深色 + 邮件订阅 + 近 7 天：state 同步为 dark / email / 7',
          state(pg)['theme'] == 'dark' and state(pg)['channel'] == 'email' and state(pg)['days'] == 7, state(pg))
    check_kpis(pg, '近 7 天 · 邮件订阅', 7, 'email')
    e7 = kpi_expected(7, 'email')
    check('近 7 天邮件渠道 KPI 与复算一致且窗口说明含 渠道：邮件订阅',
          kpi_dom(pg, 'convRate')['value'] == e7['convRate']['display'] and '渠道：邮件订阅' in txt(pg, '#range-note'), e7['convRate'])
    shot(pg, '09_desktop_dark_channel_email_7d.png')

    # ===== J. CSV 导出（邮件订阅 + 近 7 天） =====
    with pg.expect_download() as di:
        pg.click('#export-csv')
    dl = di.value
    raw = pathlib.Path(dl.path()).read_bytes()
    csv_text = raw.decode('utf-8')
    lines = csv_text.rstrip('\n').split('\n')
    a7e = agg(7, 'email')
    check('导出 CSV（邮件订阅 · 近 7 天）：文件名 qiannote-traffic-7d-email.csv', dl.suggested_filename == 'qiannote-traffic-7d-email.csv', dl.suggested_filename)
    check('CSV 编码与换行：UTF-8 无 BOM、仅 LF 无 CR、末尾换行',
          not raw.startswith(b'\xef\xbb\xbf') and ('\r' not in csv_text) and csv_text.endswith('\n'))
    check('CSV 内容：表头 + 7 行数据，逐行与数据一致（首行 2026-12-24，末行 2026-12-30）',
          len(lines) == 8 and lines[0] == CSV_HEADER and lines[1] == parse_csv_row(a7e['series'][0])
          and lines[7] == parse_csv_row(a7e['series'][6]) and lines[7].startswith('2026-12-30,')
          and all(lines[1 + i] == parse_csv_row(a7e['series'][i]) for i in range(7)), lines[:2])
    check('CSV 文本与页面调试接口 getLastCsv 完全一致',
          csv_text == pg.evaluate('window.__dash.getLastCsv()'))

    # ===== K. 恢复默认 + 整页截图 + 默认 CSV =====
    pg.click('.seg-btn[data-days="30"]')
    pg.wait_for_timeout(150)
    pg.click('.chip[data-channel="all"]')
    pg.wait_for_timeout(150)
    pg.click('#theme-toggle')
    pg.wait_for_timeout(250)
    check('恢复默认：浅色 / 近 30 天 / 全部渠道 / 访问次数 / 降序', state(pg) == DEFAULT_STATE, state(pg))
    with pg.expect_download() as di2:
        pg.click('#export-csv')
    dl2 = di2.value
    raw2 = pathlib.Path(dl2.path()).read_bytes()
    csv2 = raw2.decode('utf-8')
    lines2 = csv2.rstrip('\n').split('\n')
    a30s = agg(30)
    check('默认导出 CSV（全部渠道 · 近 30 天）：文件名 qiannote-traffic-30d-all.csv、31 行、逐行与数据一致、末尾换行',
          dl2.suggested_filename == 'qiannote-traffic-30d-all.csv' and len(lines2) == 31
          and lines2[1] == parse_csv_row(a30s['series'][0]) and lines2[1].startswith('2026-12-01,')
          and lines2[30] == parse_csv_row(a30s['series'][29]) and lines2[30].startswith('2026-12-30,')
          and all(lines2[1 + i] == parse_csv_row(a30s['series'][i]) for i in range(30))
          and csv2.endswith('\n') and ('\r' not in csv2) and not raw2.startswith(b'\xef\xbb\xbf'),
          (dl2.suggested_filename, len(lines2), lines2[1] if len(lines2) > 1 else ''))
    shot(pg, '10_desktop_full_page.png', full=True)

    # ===== L. 键盘可达与减少动态效果 =====
    pg.goto(INDEX, wait_until='load')
    pg.wait_for_timeout(600)
    pg.keyboard.press('Tab')
    pg.wait_for_timeout(150)
    check('首次 Tab 聚焦「跳到主要内容」跳转链接且可见',
          pg.evaluate('document.activeElement ? document.activeElement.className : null') == 'skip-link'
          and pg.evaluate('document.activeElement.getBoundingClientRect().top >= 0'))
    pg.locator('.rank-btn[data-channel="social"]').focus()
    pg.keyboard.press('Enter')
    pg.wait_for_timeout(250)
    check('键盘：聚焦排行行按 Enter 选中社交媒体（channel=social，KPI 访问次数 22,363）',
          state(pg)['channel'] == 'social' and kpi_dom(pg, 'visits')['value'] == '22,363', state(pg))
    pg.keyboard.press('Escape')
    pg.wait_for_timeout(250)
    check('键盘：Esc 清除筛选回到全部渠道，且焦点回到「全部渠道」chip',
          state(pg)['channel'] == 'all' and pg.evaluate('document.activeElement ? document.activeElement.getAttribute("data-channel") : null') == 'all')
    pg.locator('#theme-toggle').focus()
    pg.keyboard.press('Enter')
    pg.wait_for_timeout(200)
    mid = state(pg)['theme']
    pg.keyboard.press('Enter')
    pg.wait_for_timeout(200)
    check('键盘：按钮聚焦后按 Enter 触发主题切换（浅色 → 深色 → 浅色）',
          mid == 'dark' and state(pg)['theme'] == 'light', mid)
    pg.emulate_media(reduced_motion='reduce')
    pg.click('.seg-btn[data-days="60"]')
    pg.wait_for_timeout(250)
    check('prefers-reduced-motion: reduce 下功能正常（切到 60 天，KPI 与复算一致）',
          state(pg)['days'] == 60 and kpi_dom(pg, 'visits')['value'] == kpi_expected(60)['visits']['display'])
    pg.emulate_media(reduced_motion='no-preference')
    pg.click('.seg-btn[data-days="30"]')
    pg.wait_for_timeout(200)

    # ===== M. 手机 390×844 @2x =====
    ctx2 = b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, is_mobile=True, has_touch=True, accept_downloads=True)
    pg2 = ctx2.new_page()
    errs2 = []
    pg2.on('pageerror', lambda e: errs2.append(str(e)[:240]))
    pg2.goto(INDEX, wait_until='load')
    pg2.wait_for_timeout(700)
    check('手机端加载无脚本错误，默认状态一致', errs2 == [] and state(pg2) == DEFAULT_STATE, errs2)
    ov = pg2.evaluate('document.documentElement.scrollWidth - window.innerWidth')
    check('手机 390 宽无横向溢出（scrollWidth ≤ innerWidth）', ov <= 0, ov)
    mtops = pg2.evaluate("""[...document.querySelectorAll('.kpi-card')].map(c => Math.round(c.getBoundingClientRect().top))""")
    check('手机端 KPI 卡为 2 列：第 1、2 张同排，第 3、4 张同排，第 5、6 张同排', len(mtops) == 6 and mtops[0] == mtops[1] and mtops[2] == mtops[3] and mtops[4] == mtops[5] and mtops[2] > mtops[0] and mtops[4] > mtops[2], mtops)
    hscroll = pg2.evaluate("""(() => { const s = document.querySelector('.heat-scroll'); const t = document.querySelector('.ret-scroll'); return { heat: s.scrollWidth > s.clientWidth, ret: t.scrollWidth > t.clientWidth, heatBox: s.getBoundingClientRect().width <= window.innerWidth, retBox: t.getBoundingClientRect().width <= window.innerWidth }; })()""")
    check('手机端热力图与留存表在自身容器内横向滚动，不撑破页面', hscroll['heat'] and hscroll['ret'] and hscroll['heatBox'] and hscroll['retBox'], hscroll)
    check('手机端 KPI 读数与 30 天复算一致',
          kpi_dom(pg2, 'visits')['value'] == exp30['visits']['display'] and kpi_dom(pg2, 'pageviews')['value'] == exp30['pageviews']['display'])
    shot(pg2, '11_mobile_light_default.png')
    pg2.locator('.rank-btn[data-channel="social"]').scroll_into_view_if_needed()
    pg2.wait_for_timeout(150)
    pg2.tap('.rank-btn[data-channel="social"]')
    pg2.wait_for_timeout(250)
    check('手机端点击（tap）排行行可联动筛选：channel=social 且 KPI 访问次数 22,363',
          state(pg2)['channel'] == 'social' and kpi_dom(pg2, 'visits')['value'] == '22,363', state(pg2))
    pg2.locator('#theme-toggle').scroll_into_view_if_needed()
    pg2.wait_for_timeout(150)
    pg2.tap('#theme-toggle')
    pg2.wait_for_timeout(250)
    check('手机端切到深色主题且无横向溢出',
          state(pg2)['theme'] == 'dark' and pg2.evaluate('document.documentElement.scrollWidth - window.innerWidth') <= 0)
    pg2.evaluate('window.scrollTo(0, 0)')
    pg2.wait_for_timeout(100)
    shot(pg2, '12_mobile_dark_social.png')
    pg2.locator('#theme-toggle').scroll_into_view_if_needed()
    pg2.wait_for_timeout(100)
    pg2.tap('#theme-toggle')
    pg2.wait_for_timeout(150)
    pg2.locator('.chip[data-channel="all"]').scroll_into_view_if_needed()
    pg2.wait_for_timeout(100)
    pg2.tap('.chip[data-channel="all"]')
    pg2.wait_for_timeout(250)
    check('手机端恢复浅色与全部渠道后状态为默认', state(pg2) == DEFAULT_STATE, state(pg2))
    pg2.evaluate('window.scrollTo(0, 0)')
    pg2.wait_for_timeout(100)
    shot(pg2, '13_mobile_full_page.png', full=True)

    check('桌面 + 手机全程无未捕获脚本错误', page_errors == [] and errs2 == [], (page_errors, errs2))
    b.close()

print('-' * 64)
print('E2E 结果：' + str(passed) + ' 通过 / ' + str(failed) + ' 失败；截图 ' + str(shots) + ' 张')
sys.exit(0 if failed == 0 else 1)
