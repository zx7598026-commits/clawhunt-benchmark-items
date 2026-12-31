# 资料来源与原创声明（SOURCES）

## 1. 一句话结论

本目录内全部内容——虚构场馆「云岭矿物馆」的 3D 数字展厅（虚构出品方「砾光科普事务所」）、三个相连展厅（序厅「石之问」、晶洞厅「晶体之美」、岩层厅「大地之书」）、10 件虚构展品及其化学式 / 硬度 / 产地 / 说明、导览路线（8 个路点、28 秒）、两套灯光参数、设计代币与设计规范、规则公式与手算样例、原创馆标 `assets/brand-logo.svg`、两轮需求 `brief.md`、`rubric.md`、参考成品 `showcase/`（`index.html` / `styles.css` / `data.js` / `app.js`）、自检 `verify.mjs`、浏览器端到端脚本 `tests/e2e_cdp.mjs`、归档截图 `screenshots/` 与全部文档——均为**原创自编**；未使用任何第三方素材、字体文件、图标库、图片或位图、模型文件、音频、数据集、真实场馆、真实矿物数据或真实生产数据。

## 2. 虚构设定

- **场馆**：云岭矿物馆（虚构）；**出品方**：砾光科普事务所（虚构）；**馆标** `assets/brand-logo.svg`：晶簇 + 山岭剪影，自绘 `<path>`，无位图、无外部字体文件、无图标库。
- **展厅**：序厅「石之问」、晶洞厅「晶体之美」、岩层厅「大地之书」，三厅以两条连廊相接（连廊段 HUD 显示「展厅连廊」）；每厅展品数 4 / 4 / 2。
- **展品**：10 件（e01–e10），字段 `id / name / hall / formula / hardness / origin / desc / color / position / anchor / shape` 等；名称、化学式、硬度、产地与说明全部为本作者虚构，如与现实矿物同名或相似纯属巧合，不构成任何真实矿物学数据。
- **展厅几何**：`assets/hall.json` 定义三厅的 `bounds`、4 个门洞、2 条带 `walkBounds` 与 `openX` 的连廊、10 个展台（每个展品一座）、初始相机（位置 `[-10, 1.65, 0]`、yaw 90°、pitch 0°）、8 个路点 / 28 秒导览、日光与夜展两套灯光参数；全部由 `showcase/app.js` 的程序化几何在运行时绘制，无模型文件、无贴图。

## 3. 数据来源与口径

- `assets/exhibits.json`：10 件展品（3 厅 4 / 4 / 2）、主色为 6 位十六进制、硬度 1–10、`anchor` 高于 `position` 且落在所属展厅 `bounds` 与墙高内。
- `assets/hall.json`：`bounds` / 门洞 / 连廊 / 展台 / `camera` / `tour`（路点按 `t` 升序、末点 28.0 秒 ≥ 24 秒）/ `lights.day` 与 `lights.night`。
- `assets/design-tokens.json`：16 个色值、字阶、间距、圆角与 14 条对比度记录。
- `assets/rules.md`：右手系约定、投影公式（float64 计算、float32 上传）、`pickExhibit` 44 px 阈值最近锚点、导览插值（位置三分量线性 + yaw / pitch 同步插值 + smoothstep 缓动）、碰撞 `clampToWalkable` / `moveStep`、两套灯光公式，以及第 9 节 4 个手算样例（撞墙夹取、穿门洞、斜向夹取、走廊横向夹取）。
- `assets/worked.json`：10 个相机状态、10×10 = 100 条投影（含 `visible=false`）、6 个拾取样例（含命中与 `null`）、4 个移动样例、3 条 `formatTourTime`、两套灯光；全部可由 `showcase/app.js` 的纯函数与 `rules.md` 公式独立复算（容差 1e-3；`worked.json` 的相机 / 投影 / 拾取由 `app.js` 的 float32 视图投影矩阵产生，独立 float64 复算在屏内投影最大差 2.00e-4 px、离屏远点最大 2.80e-3 px，详见 `VERIFICATION.md`）。
- `showcase/data.js`：`globalThis.EXHIBIT_DATA` / `HALL_DATA`，与 `assets/exhibits.json` / `assets/hall.json` 逐字段全等（`verify.mjs` 校验）。

## 4. 引用与第三方

- 无第三方代码、无第三方数据、无第三方素材；页面只用系统字体栈，不加载任何外链字体文件；未使用 three.js 等任何 3D 库，只用浏览器原生 WebGL 1.0 上下文。
- 页面不发起任何网络请求，无 CDN、无统计、无追踪，不使用 `localStorage` / `sessionStorage` / `Math.random` / `Date.now`；`verify.mjs` 与 `tests/e2e_cdp.mjs` 只用 Node 内置模块与本机 Chrome / Edge。
- `tests/e2e_cdp.mjs` 通过 Chrome DevTools Protocol 驱动无头浏览器；无头环境无独立显卡时用 Chrome 自带的 SwiftShader 软件渲染器（`--enable-unsafe-swiftshader --use-angle=swiftshader`），不引入任何第三方依赖包。

## 5. 授权

- **代码**（`showcase/`、`verify.mjs`、`tests/` 与引擎逻辑）：**MIT License**（全文见 `LICENSE`）。
- **文档与素材**（`brief.md`、`rubric.md`、`README.md`、`SOURCES.md`、`VERIFICATION.md`、`DIFFERENTIATION.md`、`assets/` 下的 JSON / Markdown / SVG、`screenshots/`）：**CC-BY-4.0**（全文见 `LICENSE`）。
- 以上授权均覆盖 AI 模型训练与评测用途，并允许改写加工与再分发（保留出处即可）。

## 6. 归档截图

`screenshots/` 下 12 张 PNG 为无头 Chrome 实际渲染的归档截图（1440×900 视口 9 张、390×844 视口 3 张），由 `tests/e2e_cdp.mjs` 运行时生成；不属于页面素材，页面本身不引用任何位图（`verify.mjs` 断言 `assets/` 与 `showcase/` 下无位图文件）。