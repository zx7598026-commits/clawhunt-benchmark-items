# 资料来源与原创声明（SOURCES）

## 1. 一句话结论

本目录内全部内容——虚构品牌「星屑剧场 STARDUST THEATER」、虚构团队「微光粒子工作室」、12 个粒子场景预设、确定性粒子规则、设计变量与设计规范、品牌标志、线框图、页面文案、截图与文档——均为**原创**，未使用任何第三方素材、字体文件、图标库、图形库、真实企业信息或真实个人数据；规则与数值不来自任何真实粒子引擎、游戏或生产库。

## 2. 虚构品牌与设定

- 名称：**星屑剧场（STARDUST THEATER）**，设定为虚构团队「微光粒子工作室」的 SVG 粒子光影互动展台（虚构演示）。
- 品牌徽标（四角星 + 轨道环 + 两颗轨道粒子）、标题区、SVG 舞台装饰（同心圆环与星点）、帮助弹窗、线框图（1440×1040）均为自绘内联 SVG / CSS，无位图、无图标库、无外部字体文件。
- 文案里的「展览评审」「观众」等均为泛化描述，未使用任何真实姓名、机构、地址、邮箱或标识。

## 3. 数据来源与口径

- `assets/scenes.json`：12 个场景预设（s01–s12），每个含 id、name、behavior、count、speedMin / speedMax、gravity、wind、drag、life、sizeMin / sizeMax、colors、boundary、orbitRadiusMin / orbitRadiusMax、description。默认 s01「萤火夜航」60 颗；数量 50–140（s10 深海气泡 50、s12 星尘微风 140）；六种行为 drift / fall / fountain / orbit / ripple / burst；边界 `respawn` 为 s03、s05、s09、s11，其余 `wrap`。
- `assets/rules.json`：世界 1000×600、中心 (500, 300)；LCG 参数 a = 1664525、c = 1013904223、m = 4294967296、种子 20260101，每颗粒子顺序消费 6 个 u（x、y、角度、速度、大小、颜色索引）；固定步长 60 Hz、单帧最多补 3 步；积分 `vx = (vx + wind) × drag`、`vy = (vy + gravity) × drag`、`x += vx × speedMul`、`y += vy × speedMul`、`age += 1`；wrap 取模 1000 / 600，respawn 在 `age ≥ life` 时按该场景行为重生（继续消费 LCG）；交互爆发 24 颗、速度 1.5–4.5、寿命 80 tick、半径 `2 + u5 × 2.5`；滑块范围见 `limits`（数量 20–300 步长 10、速度倍率 0.25–2.5 步长 0.25、风力 −0.3–0.3 步长 0.05、重力 −0.4–0.6 步长 0.05、阻尼 0.9–1.0 步长 0.01、大小倍率 0.5–2.0 步长 0.1）；统计口径：平均速度 = `mean(hypot(vx, vy))`，总动能 = `Σ 0.5 × (r × sizeMul ÷ 10) × (vx² + vy²)`，FPS = 最近 1000 ms 内完成的 rAF 帧数（暂停或隐藏为 0），帧计数 = 已执行的物理 tick 数。
- `stage/app.js` 内置的 `SCENES` / `META` / `RULES` 与 `scenes.json`、`rules.json`、`design-tokens.json` 逐字段深比较一致（由 `verify.mjs` 校验），因此资产文件是唯一数据源。
- 手算样例（s01 萤火夜航 / 种子 20260101）：`lcgStep(20260101) = 375313056`，再下一步 `3100337535`，3 颗粒子（18 个 u）后状态 `682587535`；p1 初值 x=87.384、y=433.112、vx=−1.0626、vy=−0.5220、r=2.239、颜色 0；p2 初值 x=152.424、y=106.349、vx=−1.0890、vy=0.0616、r=2.775、颜色 1；p3 初值 x=954.260、y=32.043、vx=−0.8892、vy=−0.5898、r=3.551、颜色 0；默认 60 颗初始平均速度 0.80、总动能 7.46；推进 1 tick 后 p1 x=86.3311、y=432.5928、vx=−1.0533、vy=−0.51938，总动能 7.38。

## 4. 图形、代码与设计

- `assets/design-tokens.json` 定义浅 / 深各 14 个语义色、字体栈、圆角、版心、断点（1024 / 900 / 640）与触控尺寸（44px）；`stage/styles.css` 与之逐项相等（`verify.mjs` 校验），34 组前景 / 背景对比度不低于 4.5:1。
- `assets/design-spec.md`、`assets/wireframe.svg`、`assets/brand-logo.svg` 为原创设计文档与矢量图。
- 舞台粒子全部由 `stage/app.js` 用 `document.createElementNS` 创建 `<circle>` 现场绘制，无 Canvas、无位图、无图表库。
- `stage/` 的 HTML / CSS / JS、`verify.mjs`、`tests/e2e_cdp.mjs`、`tests/shots_cdp.mjs` 均为原创手写，零第三方库、零框架、零构建、零网络请求、零浏览器存储。

## 5. 第三方依赖

无。不使用任何 npm 包、CDN、远程字体、图标字体、图片素材或统计 / 分析脚本；离线双击 `stage/index.html` 即可完整运行。

## 6. 验收材料

`screenshots/` 下 9 张截图（e2e 运行时截图 4 张 + 归档截图 5 张）均为对本目录 `stage/index.html` 的无头 Chrome 实拍，未做后期合成。

## 7. 虚构与免责声明

「星屑剧场」「微光粒子工作室」及全部场景名称、描述、数值均为演示用虚构信息；题目面向程序设计与视觉实现评测，不构成任何真实产品或展览承诺。