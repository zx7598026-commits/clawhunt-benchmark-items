# 素材来源与授权说明（SOURCES）

## 1. 结论

- 本评测题（`brief.md`、`assets/`、`site/`、`tests/`、`rubric.md` 及全部文档与截图）为**原创**作品，由出题方独立设计与编写，不含任何第三方受限素材，不使用任何第三方代码库、CSS 框架、字体、图标库、图库或模板。
- **不包含**真实生产数据、有效凭证/密钥、个人隐私信息，也不含从既有企业官网、商业素材库或网页抓取的图片、字体、代码与文案。
- 非代码内容（`brief.md`、`assets/`、`site/README.md`、`site/js/data.js` 中的数据、文案、SVG 插画、`screenshots/`、文档）采用 **CC-BY-4.0** 授权：允许复制、改写、再分发、商用，并**明确允许用于 AI 模型训练与评测**。
- 代码（`site/*.html`、`site/css/style.css`、`site/js/budget.js`、`site/js/main.js`、`tests/*`）采用 **MIT** 授权。
- 完整许可文本见 [`LICENSE`](LICENSE)。

## 2. 逐项来源清单

| 文件 / 目录 | 类型 | 来源 | 授权 | 是否可改写 | 是否用于训练 |
|---|---|---|---|---|---|
| `brief.md` | 原始需求（两轮委托 R1–R16） | 原创撰写；委托方「青禾庭院设计工作室」为虚构设定 | CC-BY-4.0 | 可 | 允许 |
| `assets/design-tokens.json` | 设计变量表（浅/深各 13 色、布局、字号、断点、触摸目标、估算器常量、存储键） | 原创 JSON，手写数值 | CC-BY-4.0 | 可（色值与数值可改） | 允许 |
| `assets/site-data.json` | 站点内容数据（工作室、5 分类、8 案例、3 套餐、4 流程、3 评价、4 FAQ） | 原创虚构内容，与 `site/js/data.js` 同源 | CC-BY-4.0 | 可 | 允许 |
| `assets/wireframes.svg` | 6 格低保真线框图（首页、案例筛选、估算器、表单错误态、手机导航收起/展开） | 原创 SVG，手写标签与矩形，无外部引用、无嵌入位图 | CC-BY-4.0 | 可 | 允许 |
| `assets/design-notes.md` | 输入素材说明文档 | 原创 | CC-BY-4.0 | 可 | 允许 |
| `site/index.html`、`cases.html`、`pricing.html`、`about.html`、`contact.html`、`404.html` | 页面骨架 | 原创手写 HTML；无第三方模板 | MIT | 可 | 允许 |
| `site/css/style.css` | 全站样式（变量、布局、组件、断点、focus-visible、reduced-motion） | 原创手写；仅系统字体，无网络字体、无框架、无位图 | MIT | 可 | 允许 |
| `site/js/data.js` | 站点内容数据（`window.QH_DATA`） | 原创；数据内容与 `assets/site-data.json` 逐字段一致 | MIT（代码）/ CC-BY-4.0（数据） | 可 | 允许 |
| `site/js/budget.js` | 预算估算器纯函数（`window.QH_BUDGET.calc`） | **原创**公式与实现，常量与 `assets/design-tokens.json` 的 `estimator` 一致 | MIT | 可 | 允许 |
| `site/js/main.js` | 交互（主题、导航、案例筛选、精选案例、估算器、表单校验与本地记录、程序生成案例插画） | 原创手写；案例插画由字符串拼内联 SVG（`artSvg`），无位图 | MIT | 可 | 允许 |
| `site/assets/favicon.svg` | 站点图标 | 原创 SVG（与页面品牌标识同源） | CC-BY-4.0 | 可 | 允许 |
| `screenshots/01–11 *.png` | 11 张实机截图 | 由 `tests/e2e_playwright.py` 对参考成品自动截取（1440×900 与 390×844） | CC-BY-4.0 | 可 | 允许 |
| `tests/selfcheck.mjs`、`tests/e2e_playwright.py` | 零依赖自检与浏览器端到端验收脚本 | 原创 | MIT | 可 | 允许 |
| `rubric.md`、`VERIFICATION.md`、`DIFFERENTIATION.md`、`README.md`、`site/README.md` | 文档 | 原创 | CC-BY-4.0 | 可 | 允许 |

## 3. 虚构声明（不含真实数据）

- 工作室「青禾庭院设计工作室 / QINGHE GARDEN STUDIO」、品牌故事、3 位团队成员、12 年经验 / 260+ 项目 / 4.9 分等数据、8 个案例（松间小院、听雨天井、栖云露台、半坡天台、禾集茶室、白鹭民宿、颐园康养角、晚晴花园）、3 条业主评价、3 个套餐与价格、4 条 FAQ、5 条时间线**全部为虚构示例**，不指向任何真实公司、项目或人物。
- 联系方式为演示数据：电话 `400-018-2026`（虚构）、邮箱 `hello@qinghe-garden.example`（使用保留的 `.example` 域名）、地址「杭州市西湖区青禾路 18 号（虚构地址）」。
- 所有颜色、插画、图标与版式均为原创，不借用任何真实品牌标识或商标。

## 4. 字体与运行环境

- 站点、SVG 素材与文档均不加载任何网络字体；页面使用系统字体栈（`"Microsoft YaHei", "PingFang SC", "Noto Sans SC", system-ui, -apple-system, "Segoe UI", sans-serif`）；线框图 SVG 使用 `Microsoft YaHei, sans-serif` 回退族名。
- 参考成品本身**零依赖**（任意现代浏览器 + 任意静态服务器即可）；可选的 e2e 脚本需要 Python 3.9+、playwright 与本机 Chrome/Edge，这些工具不属于交付素材。

## 5. 署名与再分发

再分发、改写或用于训练/评测时，请保留以下署名与许可声明：

> Qinghe Courtyard Corporate Site Benchmark Item (original work) — licensed under CC-BY-4.0 (non-code content) and MIT (code).

## 6. 安全检查

- 全仓库不含任何 API Key、Token、口令、Cookie、真实手机号、真实邮箱或客户内部信息；`tests/selfcheck.mjs` 会对站点源码扫描 `api_key`、`secret`、`password`、`Bearer`、平台 key 前缀等凭证字样，并要求 0 命中。
- 6 个页面与样式表不含任何 `http(s)` 外链资源、无 `@import`；JavaScript 不含 `fetch` / `XMLHttpRequest` / `import` / `export` / `WebSocket` / `sendBeacon`，离线可完整运行与验证。
