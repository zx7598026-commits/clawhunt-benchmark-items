# 星屑剧场 · SVG 粒子光影互动展台题包（stardust-theater-particles）

> 粒子效果 · Visual Coding SVG 与动画 · 中等 —— 原始需求（两轮演进 R1–R12）、输入素材、参考成品、验收 rubric 四部分齐全，纯静态、零依赖、可离线运行。

「星屑剧场 STARDUST THEATER」为**虚构品牌**（虚构团队「微光粒子工作室」出品）。作品是一个用**内联 SVG `<circle>` 图元**绘制粒子的光影展台：12 个场景预设（萤火夜航、流星坠落、节拍喷泉、星环轨道、涟漪回声、极光绸带、樱花飘落、金粉旋涡、霓虹爆点、深海气泡、纸屑庆典、星尘微风）、6 个实时调节项、暂停 / 继续 / 重置、点击或拖动触发 24 颗爆发粒子、6 项实时统计（粒子数 / 预设 / 平均速度 / 总动能 / FPS / 帧计数）、深浅主题、帮助弹窗与响应式布局。所有初值与物理由固定种子 LCG 与固定公式驱动，可手算复核；无位图、无 Canvas 替代、无外链、无网络请求、无浏览器存储、无 `Math.random` / `Date.now` 驱动。

## 目录清单

    stardust-theater-particles/
    ├── brief.md                      ① 原始需求：两轮委托（R1–R12）、映射表、手算样例
    ├── assets/                       ② 输入素材（全部为文本格式）
    │   ├── scenes.json                   12 个粒子场景预设（行为、速度、重力、风力、阻尼、寿命、大小、配色、边界）
    │   ├── rules.json                    LCG 参数、世界尺寸、六种行为、积分公式、交互爆发、统计口径与滑块范围
    │   ├── design-tokens.json            浅 / 深各 14 个语义色、字体栈、圆角、版心、断点、触控尺寸
    │   ├── design-spec.md                设计规范：配色、字阶、布局、组件、主题与可访问性、确定性口径
    │   ├── brand-logo.svg                原创品牌标志（四角星 + 轨道粒子）
    │   └── wireframe.svg                 1440×1040 线框图（桌面舞台侧栏 / 预设调节 / 统计帮助 / 手机竖屏）
    ├── stage/                        ③ 参考成品（纯静态，零构建、零第三方库）
    │   ├── index.html                    首屏、SVG 粒子舞台、预设与调节、统计、帮助弹窗
    │   ├── styles.css                    设计变量、深浅主题、粒子语义色、3 个断点、reduced-motion
    │   └── app.js                        内嵌数据、LCG + 物理引擎、SVG 渲染、交互、统计与弹窗
    ├── rubric.md                     ④ 验收标准：恰好 14 条（视觉 4 / 功能 6 / 定量 4），逐条是/否与验证方法
    ├── tests/                        验收脚本（Freecode 编写，零 npm 依赖）
    │   ├── e2e_cdp.mjs                   无头 Chrome + CDP 交互验收 26 项（Node 22+，同时写出 screenshots/e2e-01..04）
    │   └── shots_cdp.mjs                 归档截图 5 张（screenshots/shot-01..05）
    ├── screenshots/                  验收截图 9 张（e2e-01..04 + shot-01..05，均为本目录成品实拍）
    ├── SOURCES.md                    素材来源、数据口径与原创声明
    ├── LICENSE                       代码 MIT + 文档与素材 CC-BY-4.0
    ├── VERIFICATION.md               复跑方法、最近一次实测结果、验收修复记录、未测边界
    ├── DIFFERENTIATION.md            与仓库其余九道题的去重与差异化说明
    ├── README.md                     本文件：目录、运行、自检、来源与授权
    └── verify.mjs                    自检脚本（Node ≥ 18，零依赖），末行输出 CHECK n/n PASS

## 运行方法

在题包根目录执行（任意静态服务器或直接双击均可）：

    # 方式一：直接双击打开
    start stage/index.html

    # 方式二：静态服务器（在 stage/ 目录下）
    python -m http.server 8903 --bind 127.0.0.1
    # 浏览器打开 http://127.0.0.1:8903/index.html

复跑自检：

    node verify.mjs

自检覆盖：交付文件齐全、brief 的 R1–R12 与两轮演进、rubric 恰好 14 条且视觉 4 / 功能 6 / 定量 4、每条有是/否判定与验证方法、文档无遗留的临时标记；12 个预设字段完整性与计数上下限；LCG、世界尺寸、爆发与步长参数；`app.js` 的 `SCENES` / `META` / `RULES` 与 JSON 深比较一致；`design-tokens.json` 与 `styles.css` 浅 / 深各 14 个变量逐项相等；34 组对比度 ≥ 4.5:1；断点、圆角、版心、触控尺寸；LCG 手算样例、s01 前 3 颗粒子初值、默认 60 颗统计与 1 tick 推进、orbit / fountain / ripple / burst 初值、wrap 与 respawn 边界、动能随大小倍率缩放、重复确定性、参数化步进样例；HTML 滑块 `min/max/step` 与 rules 一致；纯静态约束（无外链 / fetch / XHR / 存储 / Math.random / Date.now / 内联 style / Canvas / 位图）。

浏览器验收（需 Node 22+ 与本机 Chrome，零 npm 依赖，脚本自行启动与关闭无头 Chrome）：

    node tests/e2e_cdp.mjs      # 交互验收 26 项 + 运行时截图 screenshots/e2e-01..04，末行 SUMMARY 26/26 PASS | consoleErrors=0
    node tests/shots_cdp.mjs    # 归档截图 5 张 screenshots/shot-01..05（立即可复跑，不改动成品）

本次实测结果：`node verify.mjs` 末行 `CHECK 297/297 PASS`（退出码 0）；`node tests/e2e_cdp.mjs` 末行 `SUMMARY 26/26 PASS | consoleErrors=0`（退出码 0）；`node tests/shots_cdp.mjs` 输出 `DONE 5 shots`。验收阶段发现并修复 3 处缺陷（帮助弹窗 `hidden` 被 `display:flex` 覆盖、小按钮触控高度 36px 不足 44px、reduced-motion 提示文案被下一帧状态刷新覆盖），详见 `VERIFICATION.md` 第 5 节。

## 手算样例（s01 萤火夜航，种子 20260101）

| 项目 | 数值 |
| --- | --- |
| `lcgStep(20260101)` | 375313056 |
| 再下一步 | 3100337535 |
| 3 颗粒子（18 个 u）后状态 | 682587535 |
| p1 初值 | x=87.384，y=433.112，vx=−1.0626，vy=−0.5220，r=2.239，颜色 0 |
| p2 初值 | x=152.424，y=106.349，vx=−1.0890，vy=0.0616，r=2.775，颜色 1 |
| p3 初值 | x=954.260，y=32.043，vx=−0.8892，vy=−0.5898，r=3.551，颜色 0 |
| 默认 60 颗初始统计 | 平均速度 0.80，总动能 7.46 |
| 推进 1 tick 后 | 平均速度 0.80，总动能 7.38；p1 x=86.3311，y=432.5928，vx=−1.0533，vy=−0.51938 |

公式详见 `assets/rules.json` 与 `brief.md`。

## 素材来源与授权

- 所有内容均为本题包原创：品牌「星屑剧场」、12 个场景预设、确定性规则、配色、标志、线框图、文案与代码均未使用任何第三方素材、真实企业信息或真实个人隐私。
- **代码**（`stage/`、`verify.mjs`、`tests/`）：**MIT License**。
- **文档、素材与设计文件**（`brief.md`、`rubric.md`、`README.md`、`SOURCES.md`、`VERIFICATION.md`、`DIFFERENTIATION.md`、`assets/`、`screenshots/`）：**CC-BY-4.0**，署名 `Stardust Theater Particles Benchmark Item`。
- 两种许可均允许用于 AI 模型的训练、微调、评测与改写加工；改写版须保留署名与许可声明。
- 所有场景名、数值与说明均为虚构演示信息。详见 `SOURCES.md` 与 `LICENSE`。

## 已知边界

- 粒子动画只存在当前页面内存中，刷新即回到初始种子状态（题目禁止 localStorage / sessionStorage）。
- 事件式交互（点击 / 拖动爆发）会消费当前 LCG 状态，因此交互后的粒子序列与未交互的纯手算序列不再一致，属于预期。
- 未针对 Firefox / Safari 与真实读屏软件（NVDA / VoiceOver）单独验证；帮助弹窗为自定义遮罩实现而非原生 `<dialog>`，未做 Tab 焦点圈闭。
- 未做实际帧率性能采样；FPS 读数依赖浏览器 `requestAnimationFrame` 调度。
- 手机端仅验证 390 × 844 视口，平板宽度（640–1024）未单独截图。