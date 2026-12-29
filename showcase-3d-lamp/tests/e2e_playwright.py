# -*- coding: utf-8 -*-
"""《「拾光」护眼台灯 · 3D 产品展示台》端到端验收测试（Playwright + 本机 Chrome）。

用法（在题目根目录）：python tests/e2e_playwright.py
产出：showcase/screenshots/*.png（桌面 1440×900 与手机 390×844）+ 终端 PASS/FAIL 汇总。
"""
import json, pathlib, sys
from playwright.sync_api import sync_playwright

PKG = pathlib.Path(__file__).resolve().parent.parent
INDEX = (PKG / 'showcase' / 'index.html').as_uri()
SHOTS = PKG / 'showcase' / 'screenshots'
SHOTS.mkdir(parents=True, exist_ok=True)
ARGS = ['--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--ignore-gpu-blocklist']
passed, failed, notes = 0, 0, []

def check(name, cond, detail=''):
    global passed, failed
    if cond:
        passed += 1; print('PASS ', name)
    else:
        failed += 1; print('FAIL ', name, (':: ' + str(detail)) if detail else '')

def st(pg):
    return pg.evaluate('window.__showcase.state')

def shot(pg, name, full=False):
    pg.screenshot(path=str(SHOTS / name), full_page=full)

with sync_playwright() as p:
    b = p.chromium.launch(headless=True, channel='chrome', args=ARGS)
    pg = b.new_page(viewport={'width': 1440, 'height': 900}, device_scale_factor=1)
    page_errors = []
    pg.on('pageerror', lambda e: page_errors.append(str(e)[:200]))
    pg.goto(INDEX + '?static=1', wait_until='load')
    pg.wait_for_timeout(900)
    info = pg.evaluate('''() => ({ready: __showcase.ready, errors: __showcase.errors, hs: document.getElementById('hsMissing') ? 1 : 0})''')
    check('WebGL 渲染器就绪且无脚本错误', info['ready'] is True and info['errors'] == [] and page_errors == [], json.dumps(info, ensure_ascii=False))
    check('默认状态：月白 / 自然光 / 开灯 80% / 未爆炸 / 热点开', st(pg) == {'colorId': 'moonwhite', 'cctId': 'neutral', 'lampOn': True, 'dim': 80, 'explode': 0, 'hotspotsOn': True, 'autoRotate': False, 'yaw': 0.62, 'pitch': 0.2, 'dist': 1.78, 'activeHotspot': None}, st(pg))
    check('规格区渲染 10 项且数值来自数据文件', pg.locator('#specGrid .spec').count() == 10 and '850' in pg.locator('#specGrid').inner_text() and '420' in pg.locator('#specGrid').inner_text())
    check('颜色按钮 3 个、色温按钮 3 个、热点按钮 5 个', pg.locator('#colorRow .swatch').count() == 3 and pg.locator('#cctRow .cct').count() == 3 and pg.locator('.hotspot').count() == 5)
    shot(pg, '01_desktop_default.png')

    # 颜色 + 色温
    pg.click('#colorRow [data-color="indigo"]'); pg.click('#cctRow [data-cct="cool"]'); pg.wait_for_timeout(350)
    s = st(pg)
    check('点击切换为黛蓝 + 冷白并更新 aria-pressed', s['colorId'] == 'indigo' and s['cctId'] == 'cool' and pg.get_attribute('#colorRow [data-color="indigo"]', 'aria-pressed') == 'true' and pg.get_attribute('#cctRow [data-cct="cool"]', 'aria-pressed') == 'true', s)
    shot(pg, '02_desktop_indigo_cool.png')
    pg.click('#colorRow [data-color="pine"]'); pg.click('#cctRow [data-cct="warm"]'); pg.wait_for_timeout(350)
    check('点击切换为松绿 + 暖光', st(pg)['colorId'] == 'pine' and st(pg)['cctId'] == 'warm')
    shot(pg, '03_desktop_pine_warm.png')

    # 亮度滑杆
    pg.fill('#dimRange', '30'); pg.dispatch_event('#dimRange', 'input'); pg.wait_for_timeout(350)
    check('亮度滑杆 30% 生效且 output 同步', st(pg)['dim'] == 30 and pg.inner_text('#dimOut') == '30%', (st(pg)['dim'], pg.inner_text('#dimOut')))
    shot(pg, '04_desktop_dim_30.png')
    pg.fill('#dimRange', '100'); pg.dispatch_event('#dimRange', 'input'); pg.wait_for_timeout(200)

    # 关灯
    pg.click('#lampToggle'); pg.wait_for_timeout(350)
    check('关灯后 lampOn=false、按钮文案与 aria 同步', st(pg)['lampOn'] is False and '关' in pg.inner_text('#lampToggle') and pg.get_attribute('#lampToggle', 'aria-pressed') == 'false')
    shot(pg, '05_desktop_lamp_off.png')
    pg.click('#lampToggle'); pg.wait_for_timeout(300)
    check('再次点击恢复开灯', st(pg)['lampOn'] is True)

    # 爆炸视图 + 热点跟随
    y0 = pg.evaluate("__showcase.hotspotScreen('ring').y")
    pg.fill('#explodeRange', '50'); pg.dispatch_event('#explodeRange', 'input'); pg.wait_for_timeout(400)
    s = st(pg); y1 = pg.evaluate("__showcase.hotspotScreen('ring').y")
    check('爆炸 50% 生效、输出同步、灯罩热点随之上移', abs(s['explode'] - 0.5) < 1e-6 and pg.inner_text('#explodeOut') == '50%' and y1 < y0, (s['explode'], y0, y1))
    shot(pg, '06_desktop_explode_50.png')
    pg.fill('#explodeRange', '100'); pg.dispatch_event('#explodeRange', 'input'); pg.wait_for_timeout(400)
    y2 = pg.evaluate("__showcase.hotspotScreen('ring').y")
    check('爆炸 100% 灯罩热点继续上移', st(pg)['explode'] == 1 and y2 < y1, (y1, y2))
    shot(pg, '07_desktop_explode_100.png')
    pg.fill('#explodeRange', '0'); pg.dispatch_event('#explodeRange', 'input'); pg.wait_for_timeout(350)

    # 热点说明卡片
    pg.click('.hotspot[data-hotspot="ring"]'); pg.wait_for_timeout(300)
    tip_ok = pg.evaluate("({hidden: document.getElementById('tip').hidden, title: document.getElementById('tipTitle').textContent, text: document.getElementById('tipText').textContent, exp: document.querySelector('[data-hotspot=ring]').getAttribute('aria-expanded')})")
    check('点击环形 LED 热点弹出说明卡片（标题/正文/aria-expanded）', tip_ok['hidden'] is False and tip_ok['title'] == '环形 LED 光源' and '850 lm' in tip_ok['text'] and tip_ok['exp'] == 'true', tip_ok)
    shot(pg, '08_desktop_hotspot_tip.png')
    pg.click('#tipClose'); pg.wait_for_timeout(200)
    check('关闭按钮收起卡片并清除选中', pg.evaluate("document.getElementById('tip').hidden") is True and st(pg)['activeHotspot'] is None)
    pg.click('#hotspotToggle'); pg.wait_for_timeout(250)
    hidden_n = pg.locator('.hotspot.is-hidden').count()
    check('热点开关可隐藏全部 5 个热点', st(pg)['hotspotsOn'] is False and hidden_n == 5, hidden_n)
    pg.click('#hotspotToggle'); pg.wait_for_timeout(250)

    # 鼠标拖拽旋转
    box = pg.locator('#stage').bounding_box()
    cx, cy = box['x'] + box['width'] / 2, box['y'] + box['height'] / 2
    before = st(pg)
    pg.mouse.move(cx, cy); pg.mouse.down(); pg.mouse.move(cx + 120, cy + 40, steps=8); pg.mouse.up(); pg.wait_for_timeout(250)
    after = st(pg)
    check('拖拽改变水平角与俯仰角（120px → yaw 约 -0.78，pitch 约 +0.18）', abs((after['yaw'] - before['yaw']) + 120 * 0.0065) < 0.05 and abs((after['pitch'] - before['pitch']) - 40 * 0.0045) < 0.03, (before['yaw'], after['yaw'], before['pitch'], after['pitch']))
    pg.wait_for_timeout(350); shot(pg, '09_desktop_dragged_view.png')

    # 俯仰角上下限
    pg.mouse.move(cx, cy); pg.mouse.down(); pg.mouse.move(cx, cy - 900, steps=10); pg.mouse.up(); pg.wait_for_timeout(200)
    check('俯仰角下限钳制在 -0.09', abs(st(pg)['pitch'] + 0.09) < 1e-9, st(pg)['pitch'])
    pg.mouse.move(cx, cy); pg.mouse.down(); pg.mouse.move(cx, cy + 1200, steps=10); pg.mouse.up(); pg.wait_for_timeout(200)
    check('俯仰角上限钳制在 1.08', abs(st(pg)['pitch'] - 1.08) < 1e-9, st(pg)['pitch'])

    # 滚轮缩放与钳制
    d0 = st(pg)['dist']
    pg.mouse.move(cx, cy); pg.mouse.wheel(0, -300); pg.wait_for_timeout(250)
    d1 = st(pg)['dist']
    check('滚轮向前缩小相机距离', d1 < d0 - 0.05, (d0, d1))
    for _ in range(12): pg.mouse.wheel(0, -400)
    pg.wait_for_timeout(200)
    check('缩放下限 1.6 m', abs(st(pg)['dist'] - 1.6) < 1e-9, st(pg)['dist'])
    for _ in range(16): pg.mouse.wheel(0, 400)
    pg.wait_for_timeout(200)
    check('缩放上限 4.2 m', abs(st(pg)['dist'] - 4.2) < 1e-9, st(pg)['dist'])
    shot(pg, '10_desktop_zoomed_out.png')

    # 双指捏合（合成指针事件）
    d0 = st(pg)['dist']
    pg.evaluate('''() => { const c = document.getElementById('gl'); const ev = (t, id, x, y) => c.dispatchEvent(new PointerEvent(t, {pointerId: id, pointerType: 'touch', clientX: x, clientY: y, bubbles: true})); ev('pointerdown', 11, 300, 300); ev('pointerdown', 12, 500, 300); ev('pointermove', 12, 560, 300); ev('pointermove', 11, 240, 300); ev('pointerup', 12, 560, 300); ev('pointerup', 11, 240, 300); }''')
    pg.wait_for_timeout(200)
    d1 = st(pg)['dist']
    check('双指张开放大（距离 × 260/320 ≈ 0.8125）', abs(d1 - d0 * 260 / 320) < 0.01, (d0, d1))

    # 复位按钮（缓动 420ms）
    pg.click('#viewReset'); pg.wait_for_timeout(700)
    s = st(pg)
    check('复位视角回到初始 yaw 0.62 / pitch 0.20 / dist 1.78', abs(s['yaw'] - 0.62) < 0.01 and abs(s['pitch'] - 0.20) < 0.01 and abs(s['dist'] - 1.78) < 0.01, s)
    shot(pg, '11_desktop_reset.png')

    # 双击画布复位
    pg.evaluate('__showcase.setView({yaw: 0.95, pitch: 0.45, dist: 2.4})'); pg.wait_for_timeout(150)
    pg.mouse.dblclick(cx, cy); pg.wait_for_timeout(650)
    s = st(pg)
    check('双击画布复位到初始视角', abs(s['yaw'] - 0.62) < 0.01 and abs(s['pitch'] - 0.20) < 0.01 and abs(s['dist'] - 1.78) < 0.01, s)

    # 键盘
    pg.keyboard.press('ArrowLeft'); pg.keyboard.press('ArrowLeft'); pg.wait_for_timeout(150)
    check('方向键 ← 每次减小 yaw 0.12', abs(st(pg)['yaw'] - (0.62 - 0.24)) < 1e-6, st(pg)['yaw'])
    pg.keyboard.press('+'); pg.wait_for_timeout(150)
    check('按键 + 缩小相机距离 10%', abs(st(pg)['dist'] - 1.78 * 0.9) < 1e-6, st(pg)['dist'])
    pg.keyboard.press('0'); pg.wait_for_timeout(650)
    check('键盘 0 复位视角（缓动结束 yaw≈0.62、dist≈1.78）', abs(st(pg)['yaw'] - 0.62) < 0.01 and abs(st(pg)['dist'] - 1.78) < 0.01, st(pg))
    pg.focus('#dimRange'); yk = st(pg)['yaw']; dim_before = st(pg)['dim']
    pg.keyboard.press('ArrowLeft'); pg.wait_for_timeout(150)
    check('滑杆获得焦点时方向键调滑杆（100%→95%）而不动相机 yaw', abs(st(pg)['yaw'] - yk) < 1e-9 and st(pg)['dim'] == dim_before - 5, (yk, st(pg)['yaw'], dim_before, st(pg)['dim']))
    pg.evaluate('__showcase.setDim(100); document.activeElement && document.activeElement.blur()')
    pg.wait_for_timeout(600)
    shot(pg, '12_desktop_after_keys.png')

    # 自动旋转（不带 static 参数）与减少动效
    pg2 = b.new_page(viewport={'width': 1440, 'height': 900})
    pg2.goto(INDEX, wait_until='load'); pg2.wait_for_timeout(300)
    y0 = st(pg2)['yaw']; pg2.wait_for_timeout(800); y1 = st(pg2)['yaw']
    check('默认自动旋转（yaw 持续增大；软件渲染帧率低时略慢于 0.32 rad/s）', st(pg2)['autoRotate'] is True and 0.05 < (y1 - y0) < 0.45, (y0, y1))
    pg2.emulate_media(reduced_motion='reduce'); pg2.reload(wait_until='load'); pg2.wait_for_timeout(300)
    ya = st(pg2)['yaw']; pg2.wait_for_timeout(600)
    check('prefers-reduced-motion 时自动旋转关闭', st(pg2)['autoRotate'] is False and abs(st(pg2)['yaw'] - ya) < 1e-9)
    pg2.close()

    # 键盘可见 focus 环（Tab 到第一个按钮）
    pg.keyboard.press('Tab')
    ring = pg.evaluate('''() => { const e = document.activeElement; if (!e) return null; const cs = getComputedStyle(e); return {tag: e.tagName, outline: cs.outlineStyle + ' ' + cs.outlineWidth, text: (e.textContent || '').trim().slice(0, 20)}; }''')
    check('Tab 聚焦可见元素（样式表定义了 :focus-visible 轮廓）', ring is not None and ':focus-visible' in (PKG / 'showcase' / 'style.css').read_text(encoding='utf-8'), ring)
    pg.close()

    # 手机 390×844
    m = b.new_page(viewport={'width': 390, 'height': 844}, device_scale_factor=2, is_mobile=True, has_touch=True)
    m.goto(INDEX + '?static=1', wait_until='load'); m.wait_for_timeout(900)
    dims = m.evaluate('[document.documentElement.scrollWidth, window.innerWidth]')
    check('手机 390 宽无横向溢出', dims[0] == dims[1] == 390, dims)
    check('手机端 3D 画布尺寸合理（宽 350–390，高 ≥ 300）', m.evaluate("document.getElementById('gl').getBoundingClientRect().width >= 350 && document.getElementById('gl').getBoundingClientRect().height >= 300"))
    shot(m, '13_mobile_default.png', full=True)
    m.evaluate("__showcase.set({explode: 0.7, yaw: 0.8, colorId: 'indigo', cctId: 'warm'})"); m.wait_for_timeout(400)
    m.evaluate("__showcase.openTip('touch')"); m.wait_for_timeout(300)
    t = m.evaluate("({hidden: document.getElementById('tip').hidden, title: document.getElementById('tipTitle').textContent})")
    check('手机端爆炸 + 热点卡片正常', t['hidden'] is False and t['title'] == '触控调光条', t)
    shot(m, '14_mobile_explode_tip.png')
    m.evaluate("__showcase.set({explode: 0, lampOn: false, colorId: 'pine', cctId: 'cool'}); __showcase.closeTip()"); m.wait_for_timeout(350)
    shot(m, '15_mobile_pine_off.png', full=True)
    m.close()
    b.close()

print('')
print('E2E 结果：%d 通过 / %d 失败；截图 %d 张 → %s' % (passed, failed, len(list(SHOTS.glob('*.png'))), SHOTS))
sys.exit(1 if failed else 0)
