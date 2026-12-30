# 虹珀棋园（HONGPU MATCHWORKS）· 消除解谜网页游戏题包

一道 Visual Coding「网页游戏 · 消除解谜 · 中等」原创题包：委托方为虚构益智应用团队「青柠口袋」，承接方为虚构独立游戏工作室「半勺游戏社」。成品是一个 8 × 8 的 DOM 棋盘消除解谜网页游戏：交换相邻元素形成三连、连锁倍率、四类特殊块（横向 / 纵向直线块、爆炸块、万能块）、12 个关卡、三种目标、提示、无解重排、暂停、深浅主题与无障碍，全部数值由固定 LCG 与固定公式确定性推进。

## 目录清单

| 路径 | 说明 |
| --- | --- |
| `brief.md` | 原始需求：两轮沟通 R1–R6 / R7–R12，含交付清单与验收口径 |
| `assets/levels.json` | 输入素材：12 个关卡 l01–l12（名称、说明、种子、元素种类数、步数、目标、石头、难度），7 种元素定义 |
| `assets/rules.json` | 输入素材：LCG 与取数顺序、初始生成、匹配、交换、计分、下落补位、特殊块、重排、目标、状态，附 `handCalc` 手算示例、四组 `specialCases` 与 `sampleSequence` |
| `assets/design-tokens.json` | 输入素材：浅 / 深各 13 个语义色、7 种元素的底色与字形色、对比度记录（17 组语义 + 7 组元素）、字体栈、圆角 18 / 12、版心 1240、棋盘最大宽度 560、断点 1024 / 900 / 640、触控 44 |
| `assets/design-spec.md` | 输入素材：设计规范（色彩、元素配色、特殊块视觉、字阶、间距、布局、组件、无障碍、动效） |
| `assets/brand-logo.svg` | 输入素材：原创内联 SVG 品牌标志（六边形棋格中的三颗宝石） |
| `assets/wireframe.svg` | 输入素材：桌面与手机线框图（A 棋盘与状态 / B 关卡与统计 / C 交互状态 / D 手机竖屏） |
| `rubric.md` | 验收 rubric：恰好 14 条（视觉 4 / 功能 6 / 定量 4），每条是 / 否判定 + 验证方法 |
| `game/index.html` | 参考成品：页面结构（页头、首屏、棋盘舞台、关卡与统计、帮助弹窗） |
| `game/styles.css` | 参考成品：CSS 变量、深浅主题、棋盘与元素样式、响应式、prefers-reduced-motion |
| `game/app.js` | 参考成品：确定性消除解谜引擎（可与 DOM 分离地 require 复算）+ DOM 界面驱动 |
| `verify.mjs` | 自检脚本（Node ≥ 18，零 npm 依赖，705 项检查） |
| `tests/e2e_cdp.mjs` | 浏览器端到端验收（无头 Chrome + CDP，零 npm 依赖，36 项：T1–T18 及子项 + S1–S4b 运行时截图） |
| `tests/shots_cdp.mjs` | 归档截图脚本（无头 Chrome + CDP，输出 5 张 `screenshots/shot-*.png`） |
| `screenshots/` | 验收截图 9 张：e2e 运行时 4 张（e2e-01…04）+ 归档 5 张（shot-01…05），已人工复核 |
| `SOURCES.md` | 资料来源与原创声明 |
| `VERIFICATION.md` | 验收记录（自检 705/705、e2e 36/36、修复记录、遗留边界） |
| `DIFFERENTIATION.md` | 与仓库内其他题包及公开三消样例的差异化说明 |
| `LICENSE` | 双许可：代码 MIT + 文档 / 素材 / 截图 CC-BY-4.0 |
| `README.md` | 本文件 |

文件总数：28 个（文档与脚本 8：brief.md / rubric.md / README.md / SOURCES.md / VERIFICATION.md / DIFFERENTIATION.md / LICENSE / verify.mjs；素材 6；成品 3；测试脚本 2；截图 9 张 PNG）。交付目录 `assets/` 与 `game/` 内位图 0 个；`screenshots/` 仅存放验收截图，不参与成品运行。

## 运行方法

- **参考成品**：直接双击 `game/index.html` 用浏览器打开即可（纯静态、无外链、无网络请求、无 ES module）；或在该目录下用任意静态服务器打开 `game/index.html`，例如 `npx serve game`、`python -m http.server -d game 8000`，然后访问 `http://localhost:8000/`。
- **自检脚本**：在本目录执行 `node verify.mjs`（Node ≥ 18）。全部通过时末行打印 `CHECK 705/705 PASS` 并以退出码 0 结束；有失败时打印 `FAILED: m / n` 与失败清单并以退出码 1 结束。
- **浏览器验收**：`node tests/e2e_cdp.mjs`（Node 22+，需本机 Chrome 或 Edge；可用环境变量 `CHROME_PATH` 指定路径，`CDP_PORT` 改调试端口，默认 9474）。末行 `SUMMARY 36/36 PASS`，退出码 0 为全部通过；同时写出 `screenshots/e2e-01…04` 四张运行时截图。
- **归档截图**：`node tests/shots_cdp.mjs`（默认端口 9466），重写 `screenshots/shot-01…05` 五张图。
- **引擎复算**：`game/app.js` 在 Node 中可被 `require`，导出 `ASSET_LEVELS / ASSET_RULES / ASSET_TOKENS / ROWS / COLS / EMPTY / STONE / RAINBOW / SCORE / makeRng / fillBoard / buildBoard / findMatches / findMove / chooseSpecial / expandSpecials / applyGravityRefill / createGame / trySwap / goalProgress / boardToString / tileColor / specialKind`，自检脚本即用它复算手算示例、四组特殊块样例、l01 操作序列与 12 关初始棋盘；浏览器中 `module` 未定义时跳过导出，随后执行界面驱动。

## 自检结果

执行 `node verify.mjs` 的实际输出末行：

```
CHECK 705/705 PASS
```

覆盖的检查项：

1. 交付文件齐全、`game/` 只含 index.html / styles.css / app.js、`assets/` 只允许 .json / .md / .svg、`assets/` 与 `game/` 内零位图；
2. `rubric.md` 恰好 14 条（视觉 4 / 功能 6 / 定量 4），每条含判定与验证方法；
3. 文档禁用词扫描、`brief.md` 两轮需求与 R1–R12 齐备、品牌名与 12 个关卡名；
4. 12 个关卡字段合法性（种子、元素 5–7 种、步数 10–40、三类目标、石头越界检查、难度标签）、id 唯一且为 l01–l12、三种目标与三种元素数均出现、seed 互不相同、至少 3 关带石头、7 种元素 index 为 0–6；
5. `rules.json` 的结构（8×8、LCG 参数、基础分 10、生成 / 引爆奖励 30/40/50 与 25/35/45、特殊块编码 10/20/30/40、九个小节、手算示例、四组特殊块样例、操作序列）；
6. `game/app.js` 内嵌的 `ASSET_LEVELS / ASSET_RULES / ASSET_TOKENS` 与 `assets/` 三个 JSON 深比较相等；
7. 引擎复算：`handCalc`（交换 (2,2)↔(3,2)：30 分、剩余 9 步、消除 3 格、collected [0,3,0,0,0]、结束 LCG 状态 3598587174、最终棋盘字符串）；`specialCases` 四组（line4 → tile 11 于索引 28、70 分；rainbow5 → tile 40 于索引 28、100 分；bombLT → tile 31 于索引 27、90 分；rainbowSwap → 单次 15 格 150 分、两环合计 210 分）；`sampleSequence`（l01 18 步 → 1005 分、剩余 2 步、消除 76、最大连击 3、collected [21,10,24,10,11]、特殊块 1、重排 0、won、最终棋盘字符串）；12 关初始棋盘无三连、有可行交换、两次生成逐格相等、初始零态；无效交换换回且不扣步；非相邻 / 对角返回 `not-adjacent`；石头返回 `stone`；三类目标进度；步数用尽判 `lost` 且不再接受交换；目标达成优先判 `won`；
8. `design-tokens.json` 与 CSS 的 13 个语义色、7 种元素底色与字形色、圆角、版心、触控尺寸、棋盘最大宽度、三个断点逐一对应；浅 / 深各 17 组语义对比度与 7 组元素字形对比度复算 ≥ 4.5 且与记录值一致；
9. 页面结构：`lang="zh-CN"`、唯一 `h1`、四个地标、skip 链接、`role="grid"`、`role="gridcell"`、`aria-live`、`role="status"`、棋盘文字说明、`<dialog>` 帮助弹窗、元素与特殊块符号齐全；`app.js` 引用的元素 id 全部存在于 HTML；
10. 行为要点：`createGame / trySwap / findMatches / findMove / expandSpecials / chooseSpecial / applyGravityRefill`、重排计数、引擎导出、指针拖动、方向键、Escape、关闭帮助归还焦点、`dataset.theme` 主题切换、暂停逻辑、每格 `aria-label`、目标进度；
11. 禁用项扫描：无 `http(s)://` 外链（SVG 命名空间除外）、无 `fetch / XMLHttpRequest`、无本地存储、无 `eval / new Function / document.write`、无 `Math.random / Date.now`、无内联 `style` 属性与 `<style>` 块、无 `<img>` 与 `<canvas>`、无 CSS `url()`；
12. README 覆盖运行方法、自检结果、处置授权与四部分文件。

## 浏览器验收与截图

- `node tests/e2e_cdp.mjs`：36 项全部通过。以浏览器内 `createGame(ASSET_LEVELS.levels[i])` + `trySwap` 作为引擎 oracle，界面每步操作后把 8 项统计、选中 / 提示高亮格、64 格 `aria-label`、目标进度与暂停状态逐项与 oracle 复算结果比较；覆盖首屏与 1440 两栏版式、12 关按钮、主题切换、帮助弹窗与 H / Esc、提示一步、l01 按提示 18 步通关（1005 分、剩 2 步、消除 76 格、最大连击 3）、通关后禁用、下一关 l02、无效交换与选择 / 改选 / 取消、真实鼠标拖动与拖动后下一次点击、键盘 Enter / 方向键 / 空格、l05 两块石头与方向键跳过石头、深色 l05 提示、l02 收集目标、暂停 / 继续（按钮、遮罩、P 键、暂停时禁点）、R 键重开、12 关逐一切换、上一关 / 下一关 / 新游戏 / 操作区按钮、prefers-reduced-motion、手机 390×844 触控尺寸与无横向滚动、仅本地 file:// 请求、控制台零错误，并输出 4 张运行时截图。
- `node tests/shots_cdp.mjs`：输出 5 张归档截图（浅色首屏、帮助弹窗、深色 l05 霜白与石 + 提示、浅色 l07 双石回廊走 3 步后、手机首屏）。
- 修复记录（含阻断级的 `module is not defined`、拖动吞点击、方向键跳过石头）与逐张截图的复核结论见 `VERIFICATION.md` 第 3.3、4、5 节。

## 素材来源与授权

- 全部内容（需求文本、12 个关卡、元素设定、规则、设计变量、设计规范、品牌标志、线框图、游戏代码、rubric、自检与验收脚本）均为本任务原创自编，不含真实机构、个人或生产数据；「虹珀棋园 / HONGPU MATCHWORKS」「半勺游戏社」「青柠口袋」均为虚构。详见 `SOURCES.md`。
- 玩法机制（交换相邻格形成三连、连锁倍率、特殊块）属于消除解谜品类的通用机制，未复制任何商业游戏的美术、关卡布局、关卡名或代码。
- 未使用任何第三方库、字体文件、图标库、图片或数据集；元素字形为通用 Unicode 符号（◆ ● ▲ ✦ ✹ ❋ ◈ ▩ ↔ ↕ ✸），由系统字体渲染。
- 授权：**代码（`game/`、`verify.mjs`、`tests/`）采用 MIT License**；**文档与素材（`brief.md`、`rubric.md`、`README.md`、`SOURCES.md`、`VERIFICATION.md`、`DIFFERENTIATION.md`、`assets/` 下全部文件、`screenshots/`）采用 CC-BY-4.0**。两者均允许用于 AI 模型训练与评测，并允许改写加工，使用时请保留署名 `Hongpu Matchworks Benchmark Item`。

## 尚未验证之处

- 自检脚本与 e2e 在 Node 24 + Windows Chrome 无头模式下实测通过；Firefox、Safari 与有头浏览器的视觉细节尚未逐一验证。
- 未用真实读屏软件朗读验证，只按 ARIA 属性与角色断言；手机端为 390×844 视口模拟，未做真机触摸实测。
- 关卡平衡只用「行优先贪心提示」机器人验证（l01 18 步通关），其余关卡未逐关自动通关，也未做真人试玩与难度曲线评估。
- 特殊块连锁引爆由四组 `specialCases` 样例覆盖，未对全部特殊块组合做穷举测试。