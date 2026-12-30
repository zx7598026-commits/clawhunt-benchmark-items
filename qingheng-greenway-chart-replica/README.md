# 青桁数据社《一城绿道，十二个月的夜骑曲线》· 数据图表复刻题包

一道 Visual Coding「参考设计复刻 · 数据图表复刻 · 专家」原创题包：委托方为虚构数据新闻工作室「青桁数据社」。输入是一张 1200 × 1600 的原创矢量信息图参考设计稿与配套规格、一份 48 条记录的确定性数据集；成品是一个纯静态网页，按参考稿复刻页头、4 张 KPI 卡与 4 个图表区块（趋势折线 + 面积、排名条形、构成堆叠、热力格），图形由 `app.js` 按数据与固定公式现场生成内联 SVG，并提供悬停 / 键盘读数、系列开关、图表 ↔ 数据表切换、线路筛选、排序与复位。

## 目录清单

| 路径 | 说明 |
| --- | --- |
| `brief.md` | 原始需求：两轮沟通 R1–R6 / R7–R12，含交付清单与验收口径 |
| `assets/reference.svg` | 输入素材：参考设计稿（1200 × 1600，页头 + KPI 行 + 4 个图表区块 + 读图说明与来源页脚，图形带 `data-*` 便于逐点核对） |
| `assets/design-spec.md` | 输入素材：版式网格、几何常量、坐标公式、刻度算法、KPI 口径、配色字阶、交互状态、响应式、手算样例 |
| `assets/data.json` | 输入素材：12 个月 × 4 条绿道 = 48 条记录（`month` / `corridor` / `rides` / `nightShare` / `durationMin`） |
| `assets/worked.json` | 输入素材：手算样例（`spec` 几何常量、`kpiExpected`、`aggregates`、3 组 `tickExamples`、5 个 `samples`、`filterSortAgg`） |
| `assets/design-tokens.json` | 输入素材：13 个语义色、4 个系列色、5 档热力格配色、18 组语义对比度 + 系列 / 分档对比度记录、字体栈、圆角 16 / 10、版心 1240、断点 1024 / 900 / 640、触控 44 |
| `assets/brand-logo.svg` | 输入素材：原创内联 SVG 品牌标志（折线桁架与圆点） |
| `assets/wireframe.svg` | 输入素材：页面线框图（桌面 1440 区块顺序 + 手机 390 单列） |
| `rubric.md` | 验收 rubric：恰好 14 条（视觉 4 / 功能 6 / 定量 4），每条是 / 否判定 + 验证方法 |
| `site/index.html` | 参考成品：页面结构（页头、标题区、工具栏、读数条、KPI 行、4 个图表卡片、数据表、读图说明、页脚、说明弹窗） |
| `site/styles.css` | 参考成品：CSS 变量、版式网格、SVG 图形样式、悬停 / 聚焦态、响应式、prefers-reduced-motion |
| `site/app.js` | 参考成品：纯逻辑引擎（`niceTicks`、`trendGeometry`、`rankingGeometry`、`stackedGeometry`、`heatGeometry`、`computeKpis`、`recordsFor`、`tableRows` 等，`module` 存在时导出）+ DOM 界面驱动 |
| `verify.mjs` | 自检脚本（Node ≥ 18，零 npm 依赖） |
| `SOURCES.md` | 资料来源、授权与虚构声明 |
| `LICENSE` | 代码 MIT + 文档与素材 CC-BY-4.0 双许可 |
| `VERIFICATION.md` | 复跑方法、最近一次实测结果、已修正问题与未能自动验证项 |
| `DIFFERENTIATION.md` | 去重与差异化说明（与仓库其余十二题的实质差异） |
| `tests/e2e_cdp.mjs` | 无头 Chrome CDP 端到端验收（零 npm 依赖，61 项断言，运行时写 6 张截图） |
| `tests/shots_cdp.mjs` | 归档截图脚本（7 张） |
| `screenshots/` | 归档截图与 e2e 运行时截图共 13 张 |
| `README.md` | 本文件 |

文件总数：题包本体 14 个（文档与自检 4：brief.md / rubric.md / README.md / verify.mjs；素材 7；成品 3），另有说明与授权 4 个（SOURCES.md / LICENSE / DIFFERENTIATION.md / VERIFICATION.md）、测试脚本 2 个（tests/e2e_cdp.mjs、tests/shots_cdp.mjs）与截图 13 张（screenshots/）。题包本体（assets/ 与 site/）位图 0 个。

## 运行方法

- **参考成品**：直接双击 `site/index.html` 用浏览器打开即可（纯静态、无外链、无网络请求、无 ES module）；或在该目录下用任意静态服务器打开 `site/index.html`，例如 `npx serve site`、`python -m http.server -d site 8000`，然后访问 `http://localhost:8000/`。
- **参考设计稿**：用浏览器打开 `assets/reference.svg` 即可看到 1200 × 1600 的信息图整稿。
- **自检脚本**：在本目录执行 `node verify.mjs`（Node ≥ 18）。全部通过时末行打印 `CHECK n/n PASS` 并以退出码 0 结束；有失败时打印 `FAILED: m / n` 与失败清单并以退出码 1 结束。
- **引擎复算**：`site/app.js` 在 Node 中可被 `require`，导出 `DATA / GEOM / niceTicks / recordsFor / totalByMonth / totalByCorridor / weightedNight / weightedDuration / computeKpis / trendGeometry / rankingGeometry / stackedGeometry / heatBin / heatGeometry / tableRows / corridorOrder / corridorName / fmtRides / fmtShare / fmtMinutes`；`verify.mjs` 用它复算 `worked.json` 的全部样例与四个图表的每一个图形。

## 自检结果

执行 `node verify.mjs` 的实际输出末行：

```
CHECK 737/737 PASS
```

覆盖的检查项：

1. 交付文件齐全（14 个）、`site/` 与 `assets/` 文件白名单、全目录零位图；
2. `rubric.md` 恰好 14 条（视觉 4 / 功能 6 / 定量 4），每条含判定与验证方法；
3. 文档禁用词扫描、`brief.md` 两轮需求与 R1–R12 齐备、品牌与作品名；
4. `data.json`：48 条记录、12 月 × 4 线路组合不重复、字段类型与取值范围、品牌与单位；
5. `design-tokens.json` 与 CSS：13 个语义色、4 个系列色、5 档热力格色逐一对应；18 组语义对比度复算 ≥ 4.5 且与记录一致；系列色对 surface ≥ 3.5；热力格 5 档文字对比度 ≥ 4.5 且分档区间首尾相接；`--radius: 16px`、`--radius-sm: 10px`、`--wrap: 1240px`、`--tap: 44px`、三个断点与控件最小高度；
6. 引擎常量：`DATA` 与 `data.json` 深比较相等；`GEOM` 与 `worked.spec` 深比较相等，四组几何常量逐项核对；
7. 刻度算法：三组 `tickExamples` 的 max / step / ticks 完全相等，另加 `niceTicks(100,5)`、`niceTicks(0.37,4)` 边界；
8. 聚合与 KPI：总量 1990.0、峰值 7 月 220.7、加权夜骑占比 0.341、加权时长 35.6、记录数 48；月度合计数组、线路合计（648.4 / 514.3 / 380.1 / 447.2）及四者之和等于总量；
9. 图形几何：趋势 12 点（首尾 x 72 / 1096、路径闭合）、排名 4 行（宽度 337.17 / 267.44 / 232.54 / 197.65）、堆叠 48 段（各列之和等于当月合计、最顶段 y 等于柱顶）、热力格 48 格（覆盖 5 档、`heatBin` 边界 0.25 / 0.29 / 0.33 / 0.37 / 0.41）——与 `worked.samples` 的 5 个样例逐字段一致；
10. 筛选 / 排序：`harbor` → 380.1 / 0.418 / 28 / 12 条；隐藏 `harbor` → 1609.9 / 0.322 / 37.4；`night-desc` 与 `rides-asc` 排序均为 harbor → station → wutong → river；数据表 48 行且首行为 `1月 江堤线 36.0 26% 41.2`；同输入两次计算结果完全相等；
11. 参考设计稿：画布 1200 × 1600、4 个 `data-kpi` 数值与 `computeKpis` 一致；12 个 `data-chart="trend"` 点、4 条 `data-chart="ranking"` 条、48 段 `data-chart="stacked"`、48 格 `data-chart="heat"` 的数值与坐标逐项等于引擎复算值；
12. 页面结构：`lang="zh-CN"`、唯一 `h1`、四个地标、skip 链接、`aria-live` / `role="status"` 读数区、`<dialog>` 说明弹窗、数据表 `caption` + `th scope`、无 `<img>` / `<canvas>`、`app.js` 引用的元素 id 全部存在于 HTML；
13. 行为要点：导出前判断 `module` 存在、界面初始化位于 `typeof document !== "undefined"` 段内；`niceTicks` / 四组几何函数 / `computeKpis` / `recordsFor` / `tableRows` 存在；图形 `tabindex="0"` + `data-tip`；悬停与聚焦事件委托及 `resetReadout`；`aria-pressed` 图例；`role="img"` + `aria-label`；视图切换、Esc 关闭归还焦点、T / R 快捷键、`innerHTML` 现场生成、减少动态效果；
14. 禁用项扫描：无 `http(s)://` 外链（SVG 命名空间除外）、无 `fetch / XMLHttpRequest`、无本地存储、无 `eval / new Function / document.write`、无 `Math.random / Date.now`、无内联 `style` 属性与 `<style>` 块、无 CSS `url()`；两个 SVG 画布尺寸核对；
15. README 覆盖运行方法、自检结果、授权与四部分文件。

## 浏览器端到端验收（无头 Chrome + CDP，零 npm 依赖）

```bash
node tests/e2e_cdp.mjs      # E2E 61/61 PASS（需 Node 22+ 与本机 Chrome；运行时写 screenshots/e2e-01..06）
node tests/shots_cdp.mjs    # DONE 7 shots（screenshots/shot-01..07）
```

覆盖：加载零报错零外链；`lang` / 唯一 `h1` / 地标 / skip / 4 个 `role="img"` SVG / 读数区 `aria-live` / 数据表 `caption` + `th`；KPI 与四个图表与 Node 端引擎（`require site/app.js`）逐点复算比对（趋势 12 点、排名 4 条宽度 337.17 / 267.44 / 232.54 / 197.65、堆叠 48 段、热力格 48 格 5 档）；参考设计稿 `data-chart` 数量 12 / 4 / 48 / 48 与 4 个 KPI；悬停与键盘聚焦读数及复位；图例隐藏旧港线 → 36 段 / 1609.9 / 32% / 37.4 分钟，只剩一条系列时不允许再隐藏；数据表 48 行（首行 `1月 江堤线 36.0 26% 41.2`）与 `T` 快捷键；筛选旧港线 → 12 段 / 380.1 / 42.2 / 42% / 28.0 分钟与 12 行数据表；夜骑占比降序与骑行量升序次序一致、条形宽度一致；复位按钮与 `R` 快捷键；先隐藏再筛选同一线路自动取消隐藏，不出现空图；说明弹窗 Esc 关闭并归还焦点；1440 宽无横向滚动、KPI 四列、②③ 并排、①④ 整行；390 宽无横向滚动、KPI 单列、②③ 上下堆叠、按钮 / 图例 / 下拉框高度 ≥ 44px；reduced-motion 下过渡时长 ≈ 0 且逻辑照常。
## 素材来源与授权

- 全部内容（需求文本、48 条数据记录、参考设计稿、设计规格、手算样例、设计变量、品牌标志、线框图、网页代码、rubric、自检脚本）均为本任务原创自编，不含真实机构、个人、城市或生产数据；「青桁数据社 / QINGHENG DATA DESK」、四条绿道名称与全部数值均为虚构。
- 未使用任何第三方库、字体文件、图标库、图片或数据集；字体栈仅引用系统中文字体名，图形为内联 SVG 与 CSS。
- 授权：**代码（`site/`、`verify.mjs`）采用 MIT License**；**文档与素材（`brief.md`、`rubric.md`、`README.md`、`assets/` 下全部文件）采用 CC-BY-4.0**。两者均允许用于 AI 模型训练与评测，并允许改写加工，使用时请保留「青桁数据社 QINGHENG DATA DESK」署名。

## 已做的人工与浏览器复核

- 自检脚本在 Node 24 下实测通过（737/737）；无头 Chrome 端到端验收 61/61 通过，在真实浏览器中覆盖读数、图例开关、数据表、筛选排序、快捷键、弹窗焦点、1440 与 390 版式、reduced-motion 与零外链；
- 13 张截图（7 张归档 + 6 张 e2e 运行时）已人工逐张查看：页头 / KPI 行 / 4 个图表 / 读图说明 / 页脚、悬停读数条高亮、隐藏旧港线后的 3 系列堆叠与 0–200 纵轴、数据表视图、筛选旧港线与排序、说明弹窗、390 宽单列版式，未发现文字溢出卡片或图形重叠；
- 复核中修正了两处问题：图例「至少保留一条可见系列」的保护原为空分支（会允许全部隐藏导致空图），已改为只剩一条有记录的可见系列时不再允许隐藏；≤640 断点未把 KPI 行改为单列（与 R11 不符），已补 `grid-template-columns: 1fr`；
- 参考设计稿 `reference.svg` 与成品共用同一套几何函数，数值与坐标已逐点核对。

## 尚未验证之处

- 读屏软件（VoiceOver / NVDA 等）的真实朗读顺序未实测，只核对了 aria 属性与 DOM 顺序；
- 本机 Chrome 之外的浏览器（Firefox / Safari）与不同操作系统的字体渲染未实测；
- 参考稿与页面只提供浅色主题，深色主题按 brief 列为非目标，未实现也未验证。
