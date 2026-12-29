# 验收记录（VERIFICATION）

> 结论：自检 **45 / 45** 通过；浏览器验收 **104 通过 / 0 失败**，生成 **截图 13 张**；全部检查均可在本机零成本复现（Node 自检不联网、不开浏览器；浏览器验收只用本机 Chrome 打开本地 index.html，不访问网络）。

## 1. 环境

| 项 | 值 |
|---|---|
| 系统 | Windows（win32），2026-12-30 验证 |
| Node | v24.16.0（仅自检与数据生成需要，零 npm 依赖） |
| Python | 3.11（H:\PythonEnvs\global311\Scripts\python.exe，仅浏览器验收需要） |
| 浏览器 | 本机 Chrome，由 Playwright 以 headless 启动（channel 为 chrome，不下载浏览器） |
| 桌面视口 | 1440 × 900，设备像素比 1 |
| 手机视口 | 390 × 844，设备像素比 2，mobile + touch（截图 780 × 1688 物理像素） |
| 成品 | dashboard/index.html，file:// 直接打开，无服务器、无构建 |

## 2. 复现命令（均在题包根目录 dashboard-web-traffic/ 下执行）

    # 1) 可选：重新生成确定性数据与两个镜像（seed 20261230）
    node tests/gen_data.mjs

    # 2) 零依赖自检（口径独立复算 / 数据不变量 / 静态禁用项 / 文档一致性）
    node tests/selfcheck.mjs

    # 3) 浏览器验收（104 项断言 + 13 张截图写入 dashboard/screenshots/）
    python -X utf8 tests/e2e_playwright.py

实测输出（2026-12-30）：

    - 自检：自检结果：45 通过 / 0 失败（共 45 项）
    - E2E ：E2E 结果：104 通过 / 0 失败；截图 13 张

## 3. 自检覆盖（tests/selfcheck.mjs，45 项，约 2 秒）

- **A 文件齐全（1 项）**：文档 / 素材 / 成品 / 测试共 22 个文件齐全。
- **B 截图（2 项）**：13 张 PNG 的签名、宽高与文件大小（≥ 20 KB）正确；E2E 脚本引用了全部 13 个文件名；无多余 PNG。
- **C 成品静态检查（6 项）**：HTML/CSS/JS/README 无 fetch、XMLHttpRequest、WebSocket、sendBeacon、importScripts、EventSource、@import、@font-face、innerHTML、eval、new Function、document.write、浏览器存储、凭证类字样；index.html 无内联 style 属性与 style 块；成品零外链（仅 favicon data URI 与 SVG xmlns 例外）；无位图/字体等二进制；可运行文件恰为 1 HTML + 1 CSS + 5 JS；脚本顺序 data → tokens → metrics → charts → app 且全部为本地相对路径；html lang=zh-CN、初始 data-theme=light、viewport 与本地样式表齐全。
- **D 数据镜像与不变量（10 项）**：data.js、tokens.js 与 assets 深比较一致；traffic-data.json 为 223,340 B 且 SHA-256 匹配；生成器含 seed 20261230 并与 meta 一致；daily 150 天升序、结构完整（6,300 格非负整数）；weights 7×24 且总和为 1；retention 8×8 且 D0 全为 100；pages 10 个且 share 合计 0.778；deviceMix 各渠道为 1；anomalies 3 条。
- **E metrics.js 独立复算（16 项）**：用 Node 侧独立实现（0.5 进位）复算并逐项对照：六个组合（30d all、7d all、60d all、7d email、30d social、60d paid）的 KPI 数值、环比、好/坏标签与格式；格式边界；排行全文与全渠道；30d all 与 30d social 设备分布；30d 热力 168 格逐格、合计 148,474、最大 1,969、峰值格 (5,20)；7d all 与 30d social 热力复算；漏斗 4 步数值与占比；页面 10 行降序、首末行与合计 77.8%；异常日窗口过滤；CSV 7d email 逐行（首行 2026-12-24,211,272,868,83,93935,103,13）与 30d all 首末行、LF、末尾换行、文件名。
- **F 文档结构与一致性（10 项）**：9 份文档无禁用词；rubric 14 条编号 1–14、类别 4/6/4、每条五字段齐全；brief R1–R18 连续且含映射表；metrics-spec 覆盖 17 个口径与参考数值关键词；LICENSE 含 MIT + CC BY 4.0 + 署名；SOURCES 含 seed、虚构站点、原创、生成器；VERIFICATION 列出 13 张截图名且与实测结果一致；README 导航齐全。

## 4. 浏览器验收覆盖（tests/e2e_playwright.py，104 项断言）

- **启动与首屏**：file:// 打开 index.html，无 pageerror；页面标题、顶栏品牌与「栖岸笔记 · 虚构站点 · 演示数据」文案。
- **结构**：6 张 KPI 卡一一对应；筛选栏 3 个窗口按钮 + 1 个 select + 7 个渠道 chip；排行 6 行；漏斗 4 步；热力 168 格、留存 64 格；页面表 10 行与 4 列表头。
- **数值（Python 独立复算对照页面 DOM/文本）**：6 组 KPI（30d/7d/60d all、7d email、30d social、30d direct）的数值、环比与好坏 class；KPI aria-label 形如「访问次数 22,363」；排行文本；设备三项；热力 168 格逐格 title 与峰值说明；漏斗数值与「较上一步 / 占首步」；页面 10 行；异常日窗口过滤。
- **图表**：趋势与设备 Canvas 像素宽 = clientWidth × DPR 且趋势 canvas CSS 宽 ≥ 600；Canvas aria-label 随指标变化。
- **交互**：时间窗口切换后说明行与读数变化；趋势指标切换；鼠标悬浮与按下显示提示框（含 12-12 的「峰值」说明），移出隐藏；排行行点击联动与再点取消；Esc 回 focus「全部渠道」；主题切换；页面排序升序保留原排名列与按钮 aria-pressed。
- **主题对比度**：按 tokens 实算 WCAG 对比度（浅色正文 16.65:1、次要 7.58:1；深色正文 15.89:1、次要 7.88:1）并与 DOM 计算颜色匹配。
- **CSV 下载**：expect_download 捕获：7d email 与 30d all 的文件名、表头、行数、首末行、首行 2026-12-24,211,272,868,83,93935,103,13、无 BOM、无 CR、末尾换行。
- **键盘**：重载后首个 Tab 聚焦「跳到主要内容」；Tab 到排行行后 Enter 选中；Esc 回 focus；主题按钮 Enter 切换。
- **减少动效**：模拟 prefers-reduced-motion: reduce，过渡/动画时长归零且功能不变。
- **手机 390 × 844 @2x**：KPI 2 列；热力/留存/页面容器内可横向滚动；页面宽度等于视口宽度无横向溢出；tap 排行行联动；无 pageerror。

## 5. 截图清单（dashboard/screenshots/，13 张）

| # | 文件 | 像素 | 内容 |
|---|---|---|---|
| 1 | 01_desktop_light_default.png | 1440 × 900 | 桌面浅色默认首屏：30 天 · 全部渠道 · 访问次数 |
| 2 | 02_desktop_dark_default.png | 1440 × 900 | 桌面深色主题默认首屏 |
| 3 | 03_desktop_light_window7.png | 1440 × 900 | 近 7 天窗口（2026-12-24 → 12-30），异常日 0 条空状态 |
| 4 | 04_desktop_metric_pageviews_30d.png | 1440 × 900 | 趋势指标切到浏览量（30 天） |
| 5 | 05_desktop_channel_social.png | 1440 × 900 | 社交媒体渠道联动（30 天） |
| 6 | 06_desktop_window60_annotations.png | 1440 × 900 | 近 60 天窗口，异常日 2 条（11-03 谷值、12-12 峰值） |
| 7 | 07_desktop_tooltip.png | 1440 × 900 | 趋势图悬浮提示框：2026-12-12 峰值说明 |
| 8 | 08_desktop_pages_sorted_asc.png | 1440 × 900 | 热门页面升序：保留原排名列 10 → 1 |
| 9 | 09_desktop_dark_channel_email_7d.png | 1440 × 900 | 深色主题 · 近 7 天 · 邮件订阅 |
| 10 | 10_desktop_full_page.png | 1440 × 2716 | 桌面整页（浅色 30 天全部渠道） |
| 11 | 11_mobile_light_default.png | 780 × 1688 | 手机浅色默认首屏（390 × 844 @2x） |
| 12 | 12_mobile_dark_social.png | 780 × 1688 | 手机深色 · 社交媒体渠道 |
| 13 | 13_mobile_full_page.png | 780 × 8300 | 手机整页：单列全部区块与容器内横向滚动的宽表 |

## 6. 数据与哈希

| 文件 | 字节 | SHA-256 / 说明 |
|---|---|---|
| assets/traffic-data.json | 223,340 | a944acfd1d3a6b5ff4e420bd69f9d42dae8afb49b231e4af80490d1660da3d9f |
| assets/design-tokens.json | 1,815 | 颜色/字体/间距/设备色/热力 8 级/heatText.highFrom = 6 |
| dashboard/js/data.js | 120,330 | assets/traffic-data.json 的 window.TRAFFIC_DATA 镜像（自检深比较一致） |
| dashboard/js/tokens.js | 1,425 | assets/design-tokens.json 的 window.DASH_TOKENS 镜像（自检深比较一致） |

数据范围：2026-08-03 → 2026-12-30 共 150 天 × 6 渠道 × 7 字段 = 6,300 格；seed 20261230。

## 7. 关键读数（30 天 · 全部渠道，除注明外）

- **KPI**：独立访客 109,528（+9.0%，好）｜访问次数 148,488（+9.1%，好）｜浏览量 303,961（+8.6%，好）｜平均访问时长 2:56（-0.6%，坏）｜跳出率 49.2%（+0.4%，坏）｜转化率 2.5%（-0.2%，坏）。
- **其他窗口（访问次数 / 独立访客 / 浏览量）**：近 7 天 35,258（+2.7%）/ 25,901（+1.9%）/ 71,568（+2.6%）；近 60 天 284,640（+13.0%）/ 209,967（+12.9%）/ 583,886（+13.3%）。
- **近 7 天邮件订阅**：1,279 / 1,659 / 5,223 / 5:40 / 29.4% / 5.9%。
- **30 天社交媒体**：18,443 / 22,363 / 32,570 / 1:24 / 65.9% / 0.9%。
- **排行（访问次数 · 占比）**：自然搜索 55,934 · 37.7%｜直接访问 33,798 · 22.8%｜社交媒体 22,363 · 15.1%｜付费推广 17,534 · 11.8%｜外部引荐 11,453 · 7.7%｜邮件订阅 7,406 · 5.0%。
- **设备**：桌面端 50,489 · 34.0%｜手机 88,414 · 59.5%｜平板 9,585 · 6.5%（合计 148,488）。
- **热力**：168 格合计 148,474、最小 32、最大 1,969；峰值格周六 20 时 (5,20)（周六与周日 20 时权重并列最高 0.013258，按 周一→周日、0→23 遍历取第一个最大值）。
- **漏斗**：148,488 → 75,401 → 28,545 → 2,722；较上一步 100.0% / 50.8% / 37.9% / 9.5%；占首步 100.0% / 50.8% / 19.2% / 1.8%。
- **热门页面**：首行「每月精选 · 2026 年度合辑」/notes/monthly-picks 40,123 · 13.2%；第 10 行「订阅周刊」/subscribe 11,551 · 3.8%；10 行合计 share 0.778（77.8%）。
- **异常日**：60 天 2 条（11-03 index 2、12-12 index 41）；30 天 1 条（12-12 index 11）；7 天 0 条。
- **留存**：8 队列 × D0–D7，D0 恒为 100.0；新访客人数依次 9,840 / 10,520 / 11,160 / 11,780 / 12,040 / 12,610 / 13,150 / 13,880。
- **对比度**：浅色正文 16.65:1、次要 7.58:1；深色正文 15.89:1、次要 7.88:1。

## 8. 提交记录

- 题包首次提交（Add dashboard-web-traffic）哈希：547f938c79ad04e16acba29752ab01924dd47af2（main 分支，2026-12-30）
- 仓库远端：https://github.com/zx7598026-commits/clawhunt-benchmark-items （main 分支）
