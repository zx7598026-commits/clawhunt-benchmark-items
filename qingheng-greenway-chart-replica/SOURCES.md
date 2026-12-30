# 资料来源与原创声明（SOURCES）

## 1. 一句话结论

本目录内全部内容——虚构品牌「青桁数据社 QINGHENG DATA DESK」、虚构作品《一城绿道，十二个月的夜骑曲线》、四条绿道（江堤线 / 梧桐环线 / 旧港线 / 车站线）、48 条月度记录及全部聚合值与图形坐标、1200 × 1600 参考设计稿 reference.svg、设计规格 design-spec.md、手算样例 worked.json、设计变量 design-tokens.json、品牌标志 brand-logo.svg、线框图 wireframe.svg、两轮需求 brief.md、rubric、网页代码、自检与测试脚本、截图与文档——均为**原创自编**，未使用任何第三方素材、字体文件、图标库、图表库、数据集、真实机构信息或真实个人数据。

## 2. 虚构品牌与设定

- 名称：**青桁数据社（QINGHENG DATA DESK）**，设定为虚构独立数据新闻工作室；《一城绿道，十二个月的夜骑曲线》是其《2025 城市绿道夜骑年报》的交互复刻件（虚构演示委托，两轮沟通 R1–R12，一次性交付 2 周，纯静态、无后端、无第三方库）。
- 品牌徽标（内联 SVG 折线桁架与圆点）、线框图、参考设计稿、图表、数据表与全部文案均为自绘 / 自写；无位图、无外部字体文件、无图标库。
- 文档与页面中的城市、机构、人物、线路名均为虚构，未使用任何真实姓名、机构、地址、邮箱或标识。

## 3. 数据来源与口径

- `assets/data.json`：48 条记录（12 个月 × 4 条绿道），字段 `month`（1–12）、`corridor`（river / wutong / harbor / station）、`rides`（千次，1 位小数）、`nightShare`（0–1，2 位小数）、`durationMin`（分钟，1 位小数），全部为自编确定性数值。
- 聚合口径：年度合计 1990.0 千次、峰值 7 月 220.7、加权夜骑占比 0.341（显示 34%）、加权平均时长 35.6 分钟；线路合计 江堤 648.4 / 梧桐 514.3 / 旧港 380.1 / 车站 447.2；月度合计 [110.4, 117.5, 146.0, 169.1, 192.2, 210.0, 220.7, 213.6, 188.7, 169.1, 138.8, 113.9]——`verify.mjs` 逐项复核。
- `assets/worked.json`：手算样例——5 个像素坐标样例（趋势 3 月 / 7 月点、排名江堤线条、堆叠 7 月第一段、热力格 7 月江堤线）、3 组 niceTicks 刻度示例（220.7/5 → max 250 步长 50；648.4/4 → 800 / 200；42.2/5 → 50 / 10）、筛选 `harbor` / 隐藏 `harbor` / `night-desc` / `rides-asc` 的聚合与排序结果。
- `assets/design-spec.md`：版式网格、GEOM 常量（trend 1120×340 x0=72 x1=1096 y0=36 y1=284；ranking 548×340 x0=104 x1=520 barY0=64 rowPitch=60 barH=30；stacked 548×340 x0=56 x1=530 y0=48 y1=272 barW=24；heat 1120×300 x0=72 x1=1096 y0=56 cellH=44 gap=4 binMin=0.25 binStep=0.04 共 5 档）、坐标公式、刻度算法、KPI 口径、交互态、响应式断点（1024 / 900 / 640）、手算样例。
- 参考设计稿 `assets/reference.svg`（1200 × 1600）由同一套几何函数生成后固化为静态 SVG，图形元素带 `data-chart` / `data-value` 等属性，供「参考稿 ↔ 引擎 ↔ 页面 DOM」三者一致性核对。
- 设计变量 `assets/design-tokens.json`：13 个语义色 + 4 个系列色 + 5 档热力格色 + 18 组对比度记录；文字类对比度 ≥ 4.5:1。

## 4. 未使用第三方内容

- 无第三方库、无 CDN / 外链、无外部字体文件、无图标库、无位图、无外部数据集、无 AI 生成图片；全部图形为内联 SVG 与 CSS，由 `site/app.js` 按数据现场生成。
- 页面不使用 `fetch` / `XMLHttpRequest` / `localStorage` / `sessionStorage` / `eval` / `new Function` / `document.write` / `Math.random` / `Date.now`。

## 5. 来源可追溯方式

- 每个数值可沿「`assets/data.json` → `site/app.js` 纯函数（`niceTicks` / `trendGeometry` / `rankingGeometry` / `stackedGeometry` / `heatGeometry` / `computeKpis` / `recordsFor` / `tableRows`）→ `assets/worked.json` 手算样例 → `assets/reference.svg` 图形属性 → `site` 渲染出的 DOM 坐标」链条逐项复算：`node verify.mjs` 737 项、`node tests/e2e_cdp.mjs` 61 项。
- 实跑记录与修正说明见 `VERIFICATION.md`。