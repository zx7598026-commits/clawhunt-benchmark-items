# 流量罗盘 · 网站流量分析看板（dashboard-web-traffic）

> Visual Coding · 数据看板 · 网站流量分析 · 专家
> 自检 **45 / 45** ｜ E2E **104 / 104**（13 张截图）｜ 纯静态 · 零第三方库 · 零网络请求 · 零构建

虚构站点「栖岸笔记」（qiannote.example）的网站流量分析看板题包：给运营同学一块可离线打开、口径统一、双主题、可导出 CSV 的流量分析看板。选题、委托、口径、参考成品与评分标准全部在这一目录内，可独立验收。

![浅色主题 · 30 天 · 默认首屏](dashboard/screenshots/01_desktop_light_default.png)

## 快速开始

- **看成品**：用 Chrome / Edge 直接打开 dashboard/index.html（file:// 即可，无需服务器）。
- **跑自检**（仅需 Node，在本目录执行）：

  node tests/selfcheck.mjs

- **跑浏览器验收**（需 Python 3.11 + Playwright + 本机 Chrome，在本目录执行）：

  python -X utf8 tests/e2e_playwright.py

- **重新生成数据**（修改 assets/design-tokens.json 或生成器后）：

  node tests/gen_data.mjs

## 成品预览

| 深色主题（30 天） | 手机端（390 × 844 @2x） |
|---|---|
| ![深色主题默认首屏](dashboard/screenshots/02_desktop_dark_default.png) | ![手机端浅色默认](dashboard/screenshots/11_mobile_light_default.png) |

| 社交媒体渠道联动（30 天） | 60 天窗口与异常日标注 |
|---|---|
| ![社交媒体渠道](dashboard/screenshots/05_desktop_channel_social.png) | ![60 天窗口](dashboard/screenshots/06_desktop_window60_annotations.png) |

## 题目是什么

- **委托**：两轮下单共 18 条（R1–R18）。第一轮 R1–R10 定版式与信息结构（顶栏、筛选栏、6 KPI、趋势、设备、排行、漏斗、热力、留存、热门页面）；第二轮 R11–R18 定口径、悬浮提示与异常日、渠道联动、页面排序、CSV 导出、双主题与减少动效、键盘无障碍与手机响应式。
- **看板内容**：顶栏（品牌 + 主题切换 + 导出 CSV）→ 筛选栏（7/30/60 天 · 趋势指标 · 7 个渠道 chip · 窗口说明）→ 6 张 KPI 卡（带环比徽标与好/坏/持平）→ 流量趋势（Canvas 折线 + 面积 + 上一窗口虚线 + 异常日标记 + 悬浮提示）与设备分布（Canvas 环形图）→ 渠道排行（始终全渠道，可点击联动）与转化漏斗（4 步）→ 分时热力图（7 × 24 = 168 格）→ 留存队列（8 × 8 静态）与热门页面（10 行，可切排序且保留原排名列）。
- **数据**：150 天（2026-08-03 → 2026-12-30）× 6 渠道 × 7 字段共 6,300 格，由 tests/gen_data.mjs（seed 20261230）确定性生成；不涉及任何真实站点或用户。
- **口径**：见 assets/metrics-spec.md。四舍五入一律 0.5 进位；30 天全部渠道参考值：访问次数 148,488（+9.1%）、独立访客 109,528（+9.0%）、浏览量 303,961（+8.6%）、平均时长 2:56（-0.6%）、跳出率 49.2%（+0.4%）、转化率 2.5%（-0.2%）。
- **评分**：rubric.md 共 14 条二值判定（视觉 4 / 功能 6 / 定量 4），每条含验收问题、是/否口径、验证方法与证据。

## 目录结构

    dashboard-web-traffic/
    ├── README.md                 本文件（导航）
    ├── brief.md                  两轮委托书 R1–R18 + 映射表
    ├── rubric.md                 14 条评分表（是/否口径）
    ├── SOURCES.md                数据来源、生成方式与虚构声明
    ├── LICENSE                   MIT（代码）+ CC BY 4.0（内容）
    ├── VERIFICATION.md           复现命令、结果、截图清单与关键数值
    ├── DIFFERENTIATION.md        与仓库内其他题包的差异说明
    ├── assets/
    │   ├── traffic-data.json     150 天确定性数据（223,340 B）
    │   ├── design-tokens.json    颜色、字体、间距、设备色、热力 8 级
    │   ├── metrics-spec.md       指标口径（13 节）
    │   └── wireframe.svg         原创线框图（桌面 + 手机两档）
    ├── dashboard/                参考成品（打开 index.html 即可）
    │   ├── index.html
    │   ├── README.md             成品使用说明、交互与调试接口
    │   ├── css/style.css
    │   ├── js/                   data.js · tokens.js · metrics.js · charts.js · app.js
    │   └── screenshots/          13 张验收截图
    └── tests/
        ├── gen_data.mjs          确定性数据生成器（seed 20261230）
        ├── selfcheck.mjs         零依赖自检（45 项）
        └── e2e_playwright.py     浏览器验收（104 项断言 + 13 张截图）

## 文档导航

| 先看 | 说明 |
|---|---|
| brief.md | 委托方需求原文（R1–R18）与映射表，理解「要做成什么样」 |
| rubric.md | 逐条评分口径，评审时对照截图与成品使用 |
| assets/metrics-spec.md | 所有数字、排序、着色与导出的唯一口径来源 |
| VERIFICATION.md | 怎么复现、实测结果、截图清单与关键读数 |
| SOURCES.md | 数据与素材来源、原创声明、许可署名 |
| DIFFERENTIATION.md | 本题与仓库内其他题包的差异 |
| dashboard/README.md | 成品怎么用、界面结构、交互、可访问性与调试接口 |
| LICENSE | 代码 MIT；数据、文案、截图与文档 CC-BY-4.0 |

## 验证记录（摘要）

| 检查 | 命令（在本目录） | 结果 |
|---|---|---|
| 自检（口径独立复算 / 数据不变量 / 静态禁用项 / 文档一致性） | node tests/selfcheck.mjs | **45 / 45** 通过 |
| 浏览器验收（Playwright + Chrome） | python -X utf8 tests/e2e_playwright.py | **104 / 104** 通过，截图 13 张 |
| 数据哈希 | SHA-256(assets/traffic-data.json) | a944acfd1d3a6b5ff4e420bd69f9d42dae8afb49b231e4af80490d1660da3d9f |

详细环境、逐步结果与读数见 VERIFICATION.md。

## 许可与署名

- 代码（dashboard/ 内 HTML/CSS/JS、tests/ 内脚本）：**MIT**，见 LICENSE。
- 数据、界面文案、截图与文档：**CC-BY-4.0**，署名 Flow Compass Traffic Dashboard Benchmark Item。
- 站点、页面、渠道与全部数值均为原创虚构内容；不使用任何第三方库、字体文件、位图素材或外部链接。

## Other Items in Repository

仓库根目录 README.md 列出全部七道题包及统一的快速验证步骤。
