# 澄川储能官网 · site 目录说明

这是《澄川储能 · 工商业储能系统官网》题包的参考成品：纯静态、零外部依赖的 6 页企业官网。
品牌「澄川储能 CHENGCHUAN ENERGY」、地址、电话、邮箱、型号参数、案例与所有金额均为虚构演示数据，不对应任何真实企业、项目或个人。

## 运行

- 直接双击任一 HTML 文件即可打开（经典脚本 + 相对路径，不发起网络请求）。
- 或在题包根目录启动任意静态服务器，例如 `python -m http.server 8000 --directory site`，再用浏览器访问本机 8000 端口的首页。
- 回归检查：在题包根目录运行 `node tests/selfcheck.mjs`（静态约束与纯函数自检，共 574 项）和 `python -X utf8 tests/e2e_playwright.py`（无头浏览器端到端 206 项，并生成 screenshots/ 下的 11 张截图）。

## 分层

| 层 | 文件 | 职责 |
| --- | --- | --- |
| 数据 | `js/data.js` | 由 `assets/site-data.json` 原样生成的 UMD 模块；浏览器挂到 `window.CC_DATA`，Node 下 `require` 得到同一对象。改数据只改 JSON 后重跑生成脚本，不手改本文件。 |
| 纯函数 | `js/calc.js` | 不碰 DOM 的 UMD 计算模块，浏览器挂到 `window.Calc`：`recommend`（选型）、`arbitrage` / `arbitrageForModel`（年放电、收益、回收期、减碳、10 年逐年累计）、`filterCases` / `sortCases` / `summarizeCases`（案例）、`validateLead` / `makeQuoteId` / `pushLead`（询价）与 `formatWan` / `formatPayback` / `formatTons` / `formatKwh` 四个格式化函数。 |
| 页面 | `js/app.js` | 按 `body[data-page]` 初始化：主题切换（存 `cc-theme`）、移动菜单、滚动淡入兜底、对比表、选型向导、测算读数与 canvas 曲线、案例筛选、询价校验与本机记录（存 `cc-leads-v1`）。 |
| 样式 | `css/style.css` | 全部样式与设计变量：浅色、深色、`prefers-color-scheme` 兜底、1024 / 880 / 640 / 420 四个断点与 reduced-motion。HTML 中没有内联样式，脚本中不出现颜色字面量。 |

三个脚本按 `data.js → calc.js → app.js` 的顺序以经典 `<script src>` 加载，不使用 ES 模块，不需要构建工具。
图标与插画全部是 HTML 内联 SVG 或 CSS 绘制；页面图标是 `<head>` 里的 data URI；没有任何位图、字体文件或第三方脚本。

## 页面与关键标识

| 页面 | `body[data-page]` | 关键标识 |
| --- | --- | --- |
| `index.html` | `home` | `#hero-title`、`.stat-card` ×4、`.pain-card` ×3、`.product-card` ×3、`#quick` 速算入口（链接 `products.html#sizer` 与 `calculator.html`）、`.step-card` ×4、`.case-card` ×3、`details.faq-item` ×4 |
| `products.html` | `products` | `#compare-table`（脚本渲染 4 列表头 + 11 行表体，最优格 `td.best`）、`#sizer` 区块、`#sizer-form` 表单、`#sz-kva`（315–2500，步长 5，默认 630）、`#sz-kva-out`、`#sz-power`、`#sz-capacity`、`#sz-model`、`#sz-note`、`#sz-go`、`.sizer-presets .chip[data-kva]` |
| `calculator.html` | `calculator` | `#calc-form`、`#cf-model`、`#cf-spread`（0.30–1.20，步长 0.05）、`#cf-spread-out`、`#cf-cycles-1` / `#cf-cycles-2`、`#cf-days`（300–365，步长 5）、`#cf-days-out`、`#cf-apply`、`#cf-reset`、`#calc-out`（`aria-live`）、`#out-revenue`、`#out-invest`、`#out-om`、`#out-net`、`#out-payback`、`#out-co2`、`#out-lifetime`、`#out-lifetime-sub`、`#out-discharge`、`#out-unit`、`#cf-model-hint`、`canvas#cf-chart` |
| `cases.html` | `cases` | `#case-filters`、`#cs-industry`、`#cs-region`、`#cs-model`、`#cs-search`、`#cs-sort`（saving / payback / capacity）、`#cs-reset`、`#cs-summary`、`#cs-list`（`article.case-card[data-case][data-model]`）、`#cs-empty`、`#cs-empty-reset` |
| `contact.html` | `contact` | `#quote-form`（`novalidate`）、`#q-name`、`#q-company`、`#q-phone`、`#q-region`、`#q-model`、`#q-message`、`#q-consent`、`#err-name` 等 7 个错误区、`#q-msg-count`、`#q-submit`、`#q-status`、`#quote-success`、`#quote-id`、`#quote-summary`、`#quote-again`、`#lead-list`、`#lead-empty` |
| `404.html` | `notfound` | 返回首页与测算页的入口，不标 `aria-current` |

每个页面共用：`a.skip`（跳到 `#main`）、`header.site-header`、`#btn-theme`、`#btn-nav`（`aria-controls="site-nav"`）、`nav#site-nav`（5 项导航）、`footer.site-footer`（含「虚构品牌」声明）。

## 交互与存储

- 主题：`<head>` 内联脚本在样式表之前读取 `localStorage["cc-theme"]` 并写到 `<html data-theme>`，避免闪烁；`#btn-theme` 在 light / dark 之间切换并写回，换页保持；未手动选择时跟随系统 `prefers-color-scheme`。切换后派发 `cc:themechange`，测算页收到事件后重绘 canvas。
- 测算页查询参数：`?model=c100|c250|c500`、`?spread=0.30–1.20`、`?cycles=1|2`、`?days=300–365`；非法值被忽略并保持默认。
- 询价记录：`localStorage["cc-leads-v1"]` 保存最近 20 条（新记录在前，超出截掉最旧的）；编号 `CC-YYYYMMDD-NNNN` 的序号取已有记录最大 4 位后缀 + 1，超过 9999 回绕。记录只在浏览器本地，不上传。

## 需求对照（R1–R16）

| 需求 | 在本目录的落点 |
| --- | --- |
| R1 品牌首页 | `index.html`：`#hero-title` 品牌主张、`.hero-actions` 两个主按钮、`.stat-card` ×4、统一页头页脚 |
| R2 多页导航 | 6 个 HTML 共用页头页脚与 `aria-current`；站内链接全部可解析 |
| R3 规格对比表 | `products.html#compare-table` + `app.js` 的 `renderCompare`：11 行、`td.best`、测算列带 `model` 参数 |
| R4 选型向导 | `products.html#sizer` + `initSizer` + `Calc.recommend`：滑块、档位、读数、说明与 `#sz-go` |
| R5 收益测算 | `calculator.html#calc-form` + `initCalculator` + `Calc.arbitrageForModel`：4 项输入、7 项读数与年放电量、恢复默认、口径说明 |
| R6 累计收益曲线 | `canvas#cf-chart` + `drawChart`：曲线、零线、回收期虚线、首尾标注、主题重绘、窄屏 0/5/10 刻度 |
| R7 案例库 | `cases.html` + `initCases` + `Calc.filterCases` / `sortCases` / `summarizeCases`：10 条案例、3 个下拉 + 关键词 + 3 种排序、汇总、空态、重置 |
| R8 询价表单 | `contact.html#quote-form` + `Calc.validateLead` / `makeQuoteId`：7 个字段、逐字段文案、计数、成功面板与编号 |
| R9 本机记录 | `cc-leads-v1` + `Calc.pushLead`：最多 20 条、刷新保留、再填一份，不发起任何网络请求 |
| R10 深浅主题 | `style.css` 变量块 + `initTheme`：`cc-theme` 持久化、切换按钮、对比度达 AA |
| R11 响应式 | `style.css` 的 1024 / 880 / 640 / 420 断点：880 以下出 `#btn-nav`、390 宽无横向滚动、触控目标 44px、对比表横向滚动且首列固定 |
| R12 可访问性 | 语义地标、唯一 `h1`、`a.skip`、`label for`、`aria-invalid`、`aria-live`、`aria-hidden` 装饰图标、Esc 关菜单、成功面板接焦点、reduced-motion |
| R13 内容与文案 | 首页痛点 / 产品 / 流程 / 精选案例 / FAQ 与产品页、404 页的固定内容；全站标注虚构品牌 |
| R14 单一数据来源 | `js/data.js` 由 `assets/site-data.json` 原样生成；`style.css` 的 13 个浅色与 13 个深色 `--c-*` 变量与 `assets/design-tokens.json` 逐项相等 |
| R15 纯静态与隐私 | 无后端、无外链、无网络 API、无第三方文件；经典脚本；不收集真实个人信息；联系电话与邮箱为虚构占位说明 |
| R16 工程与验收 | `tests/selfcheck.mjs` 574 项与 `tests/e2e_playwright.py` 206 项全过；screenshots/ 11 张截图；授权与来源文档见题包根目录 |
