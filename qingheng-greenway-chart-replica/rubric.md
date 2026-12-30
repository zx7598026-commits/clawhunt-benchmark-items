# 验收 rubric · 青桁数据社《一城绿道，十二个月的夜骑曲线》数据图表复刻

共 14 条：视觉 4 条（Q1–Q4）、功能 6 条（Q5–Q10）、定量 4 条（Q11–Q14）。每条均为「是 / 否」可判定陈述。

评分建议：三类全部为「是」即通过；定量条（Q11–Q14）为硬门槛，任一为「否」需返工后复验收。

## 一、视觉（4 条）

### Q1 页头与 KPI 概览行与参考设计稿一致
**判定（是/否）**：页面有页头（内联 SVG 品牌标志、品牌名「青桁数据社 / QINGHENG DATA DESK」、标题「一城绿道，十二个月的夜骑曲线」、副标题、数据来源行）与 4 张 KPI 卡（年度骑行总量 1990.0、峰值月份 7 月 / 220.7、夜骑占比 34%、平均单次时长 35.6 分钟）；KPI 卡为「标签 + 等宽主数值 + 注释」三层结构，桌面四列等宽、圆角 14px，与 `assets/reference.svg` 的页头 / KPI 区块一致。
**验证方法**：打开 `site/index.html`，对照 `assets/reference.svg` 顶部的 header 与 KPI 行逐项核对文案与数值；`verify.mjs` 检查 HTML 含品牌名、标题与 4 个 KPI 元素 id，`reference.svg` 的 `data-kpi` 数值与引擎 `computeKpis` 结果一致。

### Q2 趋势图与排名条形图的图形、坐标轴与标注符合规格
**判定（是/否）**：① 趋势图为折线 + 面积（面积透明度 0.12、线宽 2.5、圆点半径 4.5），纵轴刻度为 `niceTicks(220.7, 5)` 得到的 `[0,50,100,150,200,250]`，横轴 1–12 月，面积闭合到底部；② 排名图为 4 条横向条形（高 30、行距 60、圆角 6），条长按 `value / 800 × 416` 换算，右侧显示数值标签，下方刻度 `[0,200,400,600,800]`，绿道名在条形左侧右对齐。
**验证方法**：对照 `assets/reference.svg` 的 ① ② 区块样式与 `assets/design-spec.md` 第 3.2、3.3 节；`verify.mjs` 复算趋势 12 个点与排名 4 行的坐标 / 宽度，并断言 `reference.svg` 中对应 `data-x` / `data-y` / `data-width` 与复算值一致（误差 ≤ 0.01）。

### Q3 堆叠图与热力格的构成、配色与图例符合规格
**判定（是/否）**：③ 堆叠图每月一列（柱宽 24、带宽 39.5），四条绿道自下而上按江堤线 → 梧桐环线 → 旧港线 → 车站线堆叠，颜色依次为 `#2f6fb5`、`#2f8f5b`、`#c4681f`、`#7a52c7`，纵轴 `[0,50,100,150,200,250]`；④ 热力格 12 列 × 4 行共 48 格，按 `bin = floor((v − 0.25) / 0.04)` 分 5 档，五档配色 `#e8f1f8 / #b9d6ea / #7fb0d2 / #36719f / #1d4e79`，后两档用白字，格内显示整数百分比，并带 5 档图例。
**验证方法**：对照 `assets/reference.svg` 的 ③ ④ 区块与 `assets/design-spec.md` 第 3.4、3.5 节；`verify.mjs` 复算 48 个堆叠段与 48 个热力格的坐标 / 分档，并断言 `reference.svg` 中 `data-y` / `data-height` / `data-bin` 与复算值一致。

### Q4 配色、字阶、圆角与版式在 1440 与 390 宽下符合规范
**判定（是/否）**：CSS 的 13 个语义色、4 个系列色、5 档热力格色与 `design-tokens.json` 逐一相等，卡片圆角 16px、控件 10px、版心 1240px；桌面 1440 宽 KPI 四列、图表 ②③ 并排（`≥1025px`）无横向滚动；390 宽单列堆叠、无横向滚动、按钮 / 下拉框 / 图例项高度 ≥ 44px。
**验证方法**：浏览器 1440 × 900 与 390 × 844 检查版式与滚动条；`verify.mjs` 比对 CSS 变量与 tokens、检查 `--radius: 16px`、`--radius-sm: 10px`、`--wrap: 1240px`、`--tap: 44px`、断点 1024 / 900 / 640 与 `.btn` / `.legend-btn` / `.field select` 的 `min-height: var(--tap)`。

## 二、功能（6 条）

### Q5 页头控件与说明弹窗可用
**判定（是/否）**：页头有「数据表」（`aria-pressed` 随视图切换）、「复位」「说明」按钮；点「说明」打开 `dialog#help-dialog`，可用 Esc、关闭按钮或点遮罩关闭，关闭后焦点回到「说明」按钮。
**验证方法**：页面逐项点击操作；`verify.mjs` 检查 HTML 含 `btn-view`、`btn-reset`、`btn-help`、`btn-help-close`、`dialog#help-dialog`，`app.js` 含 `openHelp` / `closeHelp` / `showModal` 与 `focus()` 归还焦点。

### Q6 悬停与键盘聚焦读数可用，离开 / 失焦后复位
**判定（是/否）**：指针移到趋势圆点、排名条、堆叠段、热力格或 KPI 卡上，读数条（`role="status"` + `aria-live="polite"`）显示该点精确数值（如「3 月 · 四条绿道合计 146.0 千次」）；Tab 聚焦这些元素（`tabindex="0"`）时同样显示；指针移开或焦点离开后读数条恢复默认提示文字；浏览器控制台无报错。
**验证方法**：页面手动悬停与 Tab 逐点检查读数与复位；`verify.mjs` 检查 `app.js` 生成图形时写入 `tabindex="0"` 与 `data-tip`、`readout` 元素带 `aria-live="polite"`、存在 `mouseover` / `focusin` / `mouseout` / `focusout` 委托与 `resetReadout`。

### Q7 系列开关重算趋势图、堆叠图与 KPI
**判定（是/否）**：堆叠图上方的图例是 4 个 `aria-pressed` 按钮；点掉「旧港线」后，趋势图、堆叠图与 KPI 都按剩余三条绿道重算（总量变为 1609.9、峰值 178.5、夜骑占比 32%、平均时长 37.4），隐藏按钮显示删除线；再点恢复原值 1990.0。
**验证方法**：页面手动开关图例并观察 4 张 KPI 卡；`verify.mjs` 用引擎 `recordsFor({corridor:"all",hidden:["harbor"]})` 与 `computeKpis` 复算上述数值并断言。

### Q8 图表 ↔ 数据表视图切换可用
**判定（是/否）**：点「数据表」后 4 个图表卡片隐藏、数据表出现，表头为月份 / 线路 / 骑行量（千次）/ 夜骑占比 / 平均时长（分钟），`caption` 写明记录数与当前条件，`tbody` 行数为 48（默认状态），单元格数值精确到 1 位小数 / 整数百分比；再点切回图表，图形恢复。
**验证方法**：页面手动切换并核对行数；`verify.mjs` 检查 HTML 含 `table-view`、`data-table`、`table-caption`、`table-body`、`thead th` 与 `caption`，并断言 `tableRows(DATA.records).length === 48` 且首行为 `1月 / 江堤线 / 36.0 / 26% / 41.2`（`worked.json` 的 `firstTableRow`）。

### Q9 线路筛选、排序与复位按规格口径重算
**判定（是/否）**：线路筛选选「旧港线」后，所有图表与 KPI 只统计旧港线（总量 380.1、峰值 42.2、夜骑占比 42%、平均时长 28.0），「当前条件」文字与数据表行数（12 行）同步；排序选「夜骑占比降序」后排名条形顺序变为旧港线 → 车站线 → 梧桐环线 → 江堤线；点「复位」后回到全部线路、骑行量降序、4 条系列可见、图表视图与默认 KPI。
**验证方法**：页面手动切换两个下拉框与复位；`verify.mjs` 用引擎复算 `filterHarbor`、`sortNightDesc`、`sortRidesAsc` 与复位后的 `computeKpis(DATA.records)` 并断言。

### Q10 无障碍基线、键盘可达与减少动态效果齐全
**判定（是/否）**：`lang="zh-CN"`、唯一 `h1`、header / nav / main / footer 地标、skip 链接、每个图表 SVG 带 `role="img"` 与 `aria-label`、读数区 `aria-live`、数据表有 `caption` / `th`、图形元素可聚焦且有清晰焦点样式；键盘可完成 Tab 聚焦读数、按钮切换、下拉框筛选、Esc 关闭弹窗、T 切换数据表、R 复位；`prefers-reduced-motion: reduce` 下过渡关闭。
**验证方法**：页面仅用键盘走一遍主要交互；`verify.mjs` 检查上述 HTML 属性、`app.js` 的 `keydown` 处理（`Escape`、`t`、`r`）与 CSS 的 `prefers-reduced-motion` 媒体查询。

## 三、定量（4 条）

### Q11 刻度算法 `niceTicks` 与样例一致
**判定（是/否）**：`niceTicks(220.7, 5)` → `{max:250, step:50, ticks:[0,50,100,150,200,250]}`；`niceTicks(648.4, 4)` → `{max:800, step:200, ticks:[0,200,400,600,800]}`；`niceTicks(42.2, 5)` → `{max:50, step:10, ticks:[0,10,20,30,40,50]}`。
**验证方法**：`verify.mjs` 以 `require("./site/app.js")` 载入引擎，对 `worked.json` 的 `tickExamples` 三组输入逐项断言 max / step / ticks 完全相等。

### Q12 数据聚合与 KPI 与 `data.json` / `worked.json` 一致
**判定（是/否）**：48 条记录；年度总量 1990.0 千次；峰值月 7 月、当月合计 220.7；加权夜骑占比 0.341（显示 34%）；加权平均时长 35.6 分钟；月度合计数组为 `[110.4, 117.5, 146.0, 169.1, 192.2, 210.0, 220.7, 213.6, 188.7, 169.1, 138.8, 113.9]`；线路合计为 `{ river: 648.4, wutong: 514.3, harbor: 380.1, station: 447.2 }`。
**验证方法**：`verify.mjs` 用 `totalByMonth`、`totalByCorridor`、`computeKpis` 复算并逐项断言，同时核对 `data.json` 记录数、字段完整性与 `worked.json` 的 `kpiExpected` / `aggregates`。

### Q13 全部图形几何可由数据复算，且与参考设计稿逐点一致
**判定（是/否）**：趋势 12 个点、排名 4 行、堆叠 48 段、热力格 48 格的坐标与 `worked.json` 的 5 个样例一致（趋势 3 月点 (258.18, 139.17)、7 月点 (630.55, 65.07)；排名江堤线柱 x=104、y=64、w=337.17、labelX=449.17；堆叠 7 月江堤线段 (300.75, 207.58, h 64.42)；热力格 7 月江堤线 (586, 58, 81.33 × 40, bin 1)），且与 `reference.svg` 中带 `data-chart` 属性的图形数值一一对应。
**验证方法**：`verify.mjs` 对 5 个样例逐字段断言，并从 `reference.svg` 解析 12 / 4 / 48 / 48 个 `data-chart` 元素，比对 `data-value`、`data-x`、`data-y`、`data-width`、`data-height`、`data-bin`（数值误差 ≤ 0.01）。

### Q14 筛选、隐藏系列与排序结果与 `worked.json` 一致，且全部关键校验稳定通过
**判定（是/否）**：筛选 `harbor` → `{total:380.1, peakMonth:7, peakValue:42.2, nightShare:0.418, duration:28, recordCount:12}`；隐藏 `harbor` → `{total:1609.9, peakMonth:7, peakValue:178.5, nightShare:0.322, duration:37.4, recordCount:36}`；`night-desc` 排序为 `[harbor, station, wutong, river]`；`rides-asc` 排序为 `[harbor, station, wutong, river]`；数据表 48 行且首行如 Q8 所述；同一输入两次计算的结果逐字段相等（确定性）。
**验证方法**：`verify.mjs` 用 `recordsFor`、`computeKpis`、`rankingGeometry`、`tableRows` 复算上述结果并逐项断言，同时对 `KPI` 与趋势几何重复调用两次断言 JSON 完全相等。
