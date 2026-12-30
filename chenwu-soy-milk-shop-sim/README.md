# 晨雾豆浆铺 · 经营模拟网页游戏题包（chenwu-soy-milk-shop-sim）

> 经营模拟 · Visual Coding 网页游戏 · 中等 —— 原始需求（两轮演进 R1–R12）、输入素材、参考成品、验收 rubric 四部分齐全，纯静态、零依赖、可离线运行。

「晨雾豆浆铺 CHENWU SOY MILK SHOP」为**虚构品牌**：虚构的榕巷街 7 号街角早餐店。网页游戏以 30 天为周期，每天循环「① 采购备货 → ② 定价上架 → ③ 营业结算」，由 12 款早餐商品、12 种固定种子可重放的街区事件、口碑与客流模型、180 分钟厨房产能、金币目标与 S/A/B/C 评级构成完整经营循环；页面含两张内联 SVG 图表（资金走势折线图、每日销量柱状图）、流水日志、帮助弹窗、深浅主题与移动端适配。所有图形由内联 SVG 与 CSS 绘制，无位图、无外链、无网络请求、无浏览器存储。

## 目录清单

    chenwu-soy-milk-shop-sim/
    ├── brief.md                      ① 原始需求：两轮委托（R1–R12）、映射表、手算样例
    ├── assets/                       ② 输入素材（全部为文本格式）
    │   ├── products.json                 品牌信息 + 12 款商品（成本、价格区间、耗时、权重、解锁口碑）
    │   ├── events.json                   12 个街区事件（客流%、额外成本、口碑奖励）+ 排期公式与种子
    │   ├── rules.json                    30 天、租金、产能、客流、吸引力、口碑、难度与评级规则
    │   ├── design-tokens.json            浅 / 深各 12 个语义色、字体栈、圆角、版心、断点、触控尺寸
    │   ├── design-spec.md                设计规范：配色、字阶、间距、界面结构、组件与视觉反馈
    │   ├── brand-logo.svg                原创品牌标志（豆浆碗 + 蒸汽 + 晨光）
    │   └── wireframe.svg                 1440×1040 线框图（标题屏 / 采购 / 定价 / 结算图表日志）
    ├── game/                         ③ 参考成品（纯静态，零构建、零第三方库）
    │   ├── index.html                    标题屏、游戏主屏三阶段、图表日志、结束屏与帮助弹窗
    │   ├── styles.css                    设计变量、深浅主题、3 个断点、reduced-motion
    │   └── app.js                        内置数据、确定性引擎、渲染、阶段切换、图表与弹窗
    ├── rubric.md                     ④ 验收标准：恰好 14 条（视觉 4 / 功能 6 / 定量 4），逐条是/否与验证方法
    ├── README.md                     本文件：目录、运行、自检、来源与授权
    ├── verify.mjs                    自检脚本（Node ≥ 18，零依赖），末行输出 CHECK n/n PASS
    ├── tests/
    │   ├── e2e_cdp.mjs               浏览器端到端验收（Node 22+ 内置 WebSocket + 本机 Chrome 无头 CDP，零 npm 依赖）
    │   └── shots_cdp.mjs             归档截图脚本（无头 Chrome CDP，输出 screenshots/shot-*.png）
    ├── screenshots/                  验收截图 9 张：e2e-01..04（e2e 运行时自动生成）+ shot-05..09（弹窗 / 采购 / 结算 / 深色 / 结束屏）
    ├── SOURCES.md                    素材来源与原创声明
    ├── LICENSE                       MIT（代码）+ CC-BY-4.0（文档与内容）
    ├── VERIFICATION.md               复跑方法、最近一次实测结果、验收修正记录与未能自动验证项
    └── DIFFERENTIATION.md            与仓库其余题包的去重与差异化说明

## 运行方法

在题包根目录执行（任意静态服务器或直接双击均可）：

    # 方式一：直接双击打开
    start game/index.html

    # 方式二：静态服务器（在 game/ 目录下）
    python -m http.server 8902 --bind 127.0.0.1
    # 浏览器打开 http://127.0.0.1:8902/index.html

复跑自检：

    node verify.mjs

端到端验收（无头 Chrome，需 Node 22+ 与本机 Chrome，零 npm 依赖；运行时重写 screenshots/e2e-01..04）：

    node tests/e2e_cdp.mjs

归档截图（可选，重写 screenshots/shot-05..09）：

    node tests/shots_cdp.mjs

自检覆盖：交付文件齐全、brief 的 R1–R12 与两轮演进、rubric 恰好 14 条且视觉 4 / 功能 6 / 定量 4、每条有是/否判定与验证方法、文档无占位标记；商品 12 款与事件 12 个的字段完整性及核心规则数值；`app.js` 的 `PRODUCTS` / `EVENTS` / `RULES` 与三份 JSON 深比较一致；`design-tokens.json` 与 `styles.css` 浅 / 深各 12 个变量逐项相等；30 组对比度 ≥ 4.5:1；断点、圆角、版心、触控尺寸；事件排期、顾客数、吸引力、解锁数量、第 1 天完整手算样例、缺货 / 无上架 / 产能上限 + 事件奖励场景、评级边界、确定性与不修改入参；纯静态约束（无外链 / fetch / XHR / 存储 / 内联 style / 位图）。

本次实测结果：`node verify.mjs` 末行 `CHECK 227/227 PASS`（退出码 0）；`node tests/e2e_cdp.mjs` 末行 `SUMMARY 26/26 PASS | consoleErrors=0`（退出码 0）。详见 `VERIFICATION.md`。

## 数值样例（标准模式第 1 天，种子 20260101）

| 项目 | 数值 |
| --- | --- |
| 当日事件 | e03 早高峰（客流 130%，额外成本 ¥0） |
| 顾客数 | 52 |
| 已解锁上架商品 | p01–p06（总权重 23，最低售价吸引力 120%） |
| 潜在需求 | 13 / 10 / 10 / 8 / 8 / 10 |
| 销量 / 营收 | 59 份 / ¥259 |
| 采购成本 / 租金 / 事件成本 | ¥123 / ¥30 / ¥0 |
| 今日利润 | ¥106 |
| 口碑变化 | 50 → 51（+1） |
| 结算后资金 | ¥306 |

公式详见 `assets/rules.json` 的 `formulas` 字段与 `brief.md`。

## 素材来源与授权

- 所有内容均为本题包原创：品牌「晨雾豆浆铺」、12 款商品、12 个事件、数值规则、配色、标志、线框图、文案与代码均未使用任何第三方素材、真实企业信息或真实个人隐私。
- **代码**（`game/`、`verify.mjs`、`tests/`）：**MIT License**。
- **文档、素材与设计文件**（`brief.md`、`rubric.md`、`README.md`、`assets/`）：**CC-BY-4.0**，署名 `Chenwu Soy Milk Shop Sim Benchmark Item`。
- 两种许可均允许用于 AI 模型的训练、微调、评测与改写加工；改写版须保留署名与许可声明。
- 店名、人物（阿禾师傅）、地址（榕巷街 7 号）、商品、价格与事件均为虚构演示信息，不构成任何真实经营建议或承诺。

## 已知边界

- 游戏进度只保存在当前页面内存中，刷新即重新开始（题目禁止 localStorage / sessionStorage）。
- 事件使用固定种子 20260101 的确定性排期（公式 `(day * 5 + seed) % 12`），并非真随机；改种子需要修改 `RULES.defaultSeed`。
- 未针对 Firefox / Safari 与真实读屏软件（NVDA / VoiceOver）单独验证；帮助弹窗使用自定义遮罩实现而非原生 `<dialog>`。
- 未包含音效；图形装饰全部由内联 SVG / CSS 绘制。
- 制作方自检未覆盖真实浏览器；验收阶段用无头 Chrome 发现并修复了两处缺陷（结算误计未解锁商品、帮助弹窗 `hidden` 被 `display` 覆盖），修复内容与回归结果见 `VERIFICATION.md` 第 5 节。
