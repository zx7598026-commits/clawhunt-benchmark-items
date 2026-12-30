# 验收记录（VERIFICATION）

> 结论：自检 **705 / 705** 通过；无头 Chrome 浏览器验收 **36 / 36** 通过（T1–T18 及子项 + S1–S4b）、控制台报错 0、外部请求 0、退出码 0；截图 9 张（`screenshots/` 下 e2e 运行时截图 4 张 + 归档截图 5 张），均经人眼复核。全部检查零成本复现（只需 Node 22+ 与本机 Chrome / Edge，不联网、不装 npm 依赖）。
>
> 验收过程中发现并修复了 **3 处产品缺陷**（其中 1 处为阻断级：浏览器里 `module is not defined` 导致整个界面不初始化）、1 处自检脚本位图扫描范围问题、1 处帮助文案与引擎行为不一致，以及 4 处 e2e 测试脚本自身的问题（见第 5 节）。修复由 Freecode 在验收阶段完成，`game/app.js`、`game/index.html`、`verify.mjs` 与题包文档同步更新，`clawhunt/capy_work/t7_match3/` 与仓库目录保持一致。

## 1. 环境

| 项 | 值 |
|---|---|
| 系统 | Windows（win32），2026-12-31 验收 |
| Node | v24.16.0（自检、e2e 与截图脚本均零 npm 依赖） |
| 浏览器 | 本机 Chrome，无头模式（`--headless=new` + CDP，由测试脚本自行启动与关闭） |
| 桌面视口 | 1440 × 900，设备像素比 1 |
| 手机视口 | 390 × 844，设备像素比 2，mobile |
| 成品 | game/index.html，file:// 直接打开，无服务器、无构建 |

## 2. 复现命令（均在 hongpu-matchworks/ 下执行）

    node verify.mjs            # 零依赖自检 → 末行 CHECK 705/705 PASS，退出码 0
    node tests/e2e_cdp.mjs     # 无头 Chrome 交互验收 → 末行 SUMMARY 36/36 PASS，退出码 0
    node tests/shots_cdp.mjs   # 归档截图 5 张 → screenshots/shot-01..05（可选）

## 3. 已运行并通过的检查

### 3.1 自检脚本 `verify.mjs`（705 项，验收方已亲自复跑）

1. 交付文件齐全、`game/` 只含 index.html / styles.css / app.js、`assets/` 只允许 .json / .md / .svg、`assets/` 与 `game/` 内零位图；
2. `rubric.md` 恰好 14 条（视觉 4 / 功能 6 / 定量 4），每条含判定与验证方法；
3. 文档禁用词扫描、`brief.md` 两轮需求与 R1–R12 齐备、品牌名与 12 个关卡名；
4. 12 个关卡字段合法性（种子、元素 5–7 种、步数 10–40、三类目标、石头越界检查、难度标签）、id 唯一且为 l01–l12、三种目标与三种元素数均出现、seed 互不相同、至少 3 关带石头、7 种元素 index 为 0–6；
5. `rules.json` 的结构（8×8、LCG 参数、基础分 10、生成 / 引爆奖励 30/40/50 与 25/35/45、特殊块编码 10/20/30/40、九个小节、手算示例、四组特殊块样例、操作序列）；
6. `game/app.js` 内嵌的 `ASSET_LEVELS / ASSET_RULES / ASSET_TOKENS` 与 `assets/` 三个 JSON 深比较相等；
7. 引擎复算：`handCalc`（交换 (2,2)↔(3,2)：30 分、剩余 9 步、消除 3 格、collected [0,3,0,0,0]、结束 LCG 状态 3598587174、最终棋盘字符串）；`specialCases` 四组（line4 → tile 11 于索引 28、70 分；rainbow5 → tile 40 于索引 28、100 分；bombLT → tile 31 于索引 27、90 分；rainbowSwap → 单次 15 格 150 分、两环合计 210 分）；`sampleSequence`（l01 18 步 → 1005 分、剩余 2 步、消除 76、最大连击 3、collected [21,10,24,10,11]、特殊块 1、重排 0、won、最终棋盘字符串）；12 关初始棋盘无三连、有可行交换、两次生成逐格相等、初始零态；无效交换换回且不扣步；非相邻 / 对角返回 `not-adjacent`；石头返回 `stone`；三类目标进度；步数用尽判 `lost` 且不再接受交换；目标达成优先判 `won`；
8. `design-tokens.json` 与 CSS 的 13 个语义色、7 种元素底色与字形色、圆角、版心、触控尺寸、棋盘最大宽度、三个断点逐一对应；浅 / 深各 17 组语义对比度与 7 组元素字形对比度复算 ≥ 4.5 且与记录值一致；
9. 页面结构：`lang="zh-CN"`、唯一 `h1`、四个地标、skip 链接、`role="grid"`、`role="gridcell"`、`aria-live`、`role="status"`、棋盘文字说明、`<dialog>` 帮助弹窗、元素与特殊块符号齐全；`app.js` 引用的元素 id 全部存在于 HTML；
10. 行为要点：`createGame / trySwap / findMatches / findMove / expandSpecials / chooseSpecial / applyGravityRefill`、重排计数、引擎导出（CommonJS 下）、指针拖动、方向键、Escape、关闭帮助归还焦点、`dataset.theme` 主题切换、暂停逻辑、每格 `aria-label`、目标进度；
11. 禁用项扫描：无 `http(s)://` 外链（SVG 命名空间除外）、无 `fetch / XMLHttpRequest`、无本地存储、无 `eval / new Function / document.write`、无 `Math.random / Date.now`、无内联 `style` 属性与 `<style>` 块、无 `<img>` 与 `<canvas>`、无 CSS `url()`；
12. README 覆盖运行方法、自检结果、处置授权与四部分文件。

### 3.2 浏览器端到端验收 `tests/e2e_cdp.mjs`（36 项，验收方已亲自复跑）

测试以浏览器内 `createGame(ASSET_LEVELS.levels[i])` + `trySwap` 作为引擎 oracle：每次界面操作后，把状态条 8 项统计、选中 / 提示高亮格、64 格 `aria-label`、目标进度数值与文案、暂停状态逐项与 oracle 复算结果比较。

| 编号 | 检查内容 | 结果 |
|---|---|---|
| T1 | 首屏：唯一 h1、品牌「虹珀棋园 HONGPU MATCHWORKS」+ 内联 SVG、浅色默认、12 关按钮、64 格 DOM 网格、无 img 无 canvas、帮助弹窗默认关闭、skip 链接 | 通过 |
| T1b | 桌面 1440 两栏版式：卡片圆角 18px、关卡按钮 12px、棋盘宽 560px、`--tap` 44px、无横向滚动、4 个地标 | 通过 |
| S1 | 首屏截图 e2e-01-home.png | 通过 |
| T2 | 初始棋盘 64 格 `aria-label` 与 `createGame(l01)` 逐格一致；分数 0、步数 20、目标 0 / 1000、进度 0；仅 (0,0) 可 Tab | 通过 |
| T3 | 12 个关卡按钮的 id / 名称与 levels.json 逐项一致，初始仅 l01 `aria-pressed=true` | 通过 |
| T4 | 主题切换：浅 `#fbf6ec` → 深 `#131019`（按钮「浅色」`aria-pressed=true`，body 与格子底色均变化）→ 再切回浅色 | 通过 |
| T5 | 帮助弹窗：点「玩法说明」→ `dialog[open]`、标题「玩法说明」、初始焦点在关闭按钮；Esc 关闭并归还焦点；H 键开关 | 通过 |
| T6 | 提示一步：高亮 2 格（虚线描边）与引擎 `findMove` 首个可行交换一致，状态条给出坐标 | 通过 |
| T7 | 点击提示两格：第一格选中，第二格交换后统计与 64 格等于 `trySwap`，状态条「消除 N 格…+X 分」 | 通过 |
| T8 | l01 按提示逐手通关：18 步、1005 分、剩 2 步、消除 76 格、最大连击 3、`won`，与 `sampleSequence` 完全一致，每步逐格比对 | 通过 |
| T8b–T8c | 通关后状态条 `is-win`、64 格全部禁用；再点「提示一步」与棋盘均被忽略 | 通过 |
| S3 | 通关截图 e2e-03-light-l01-won.png | 通过 |
| T9 | 「下一关」→ l02 潮蓝收集：标题 / 说明 / 目标 / 20 颗潮蓝 / 18 步 / 棋盘与 `createGame(l02)` 一致 | 通过 |
| T10 | 无效交换：换回原棋盘、分数 0 / 步数 18 不变、状态条「交换无效：…已换回（不扣步数）。」warn、取消选中 | 通过 |
| T10b | 选择规则：选中 → 点不相邻格改选并提示 → 再点同格取消选中，步数仍 18 | 通过 |
| T11 | 真实鼠标拖动（mousePressed → 两次 mouseMoved → mouseReleased）相邻两格即交换，不产生重复交换，界面 = 引擎 | 通过 |
| T11b | 拖动交换后，下一次真实鼠标点击 (0,0) 能正常选中（不吞点击） | 通过（修复后） |
| T12 | 键盘：聚焦首格 Enter 选中 → 方向键移动焦点 → 空格完成交换；界面 = 引擎且选中态清空 | 通过 |
| T12b | Esc 取消选中；焦点在 (0,0) 时按 ↑ / ← 不越界 | 通过 |
| T13 | l05 霜白与石：初始棋盘与 `createGame(l05)` 一致；(3,3) / (4,4) 石头 `disabled`、显示 ▩、`aria-disabled=true`、`aria-label` 写明石头，2 格禁用、仅 (0,0) 可 Tab | 通过 |
| T13b | 真实鼠标点击石头格 (3,3)：不选中、不计步、状态条与 64 格标签不变 | 通过（断言修正后） |
| T13c | 方向键跳过石头：(3,2) 按 → 焦点落到 (3,4)（仅它 `tabIndex=0`），再按 ← 回到 (3,2) | 通过（修复后） |
| S2 | 深色主题 + l05 + 提示高亮截图 e2e-02-dark-l05-stones-hint.png | 通过 |
| T13d | 深色切回浅色 +「新游戏」回 l01，分数 0、步数 20、棋盘与 l01 初始一致 | 通过 |
| T14 | l02 收集目标：连续两次提示交换，每步「目标进度 cur / 20」、进度条百分比 = 引擎 `collected[1]` | 通过 |
| T14b | 暂停 / 继续：遮罩显示、按钮变「继续」、64 格禁用、状态「已暂停…」；暂停时点提示与真实点击棋盘均无效；点遮罩恢复；P 键可暂停再恢复 | 通过 |
| T15 | R 键重开本关：l02 分数归 0、步数回 18、已消除 0、状态「已重开本关。」 | 通过 |
| T15b | 逐一点击 12 个关卡按钮：标题 / 说明 / 目标角标 / 步数 / 目标进度 / 棋盘 64 格 = `createGame(该关)`，石头数与 levels.json 一致 | 通过 |
| T15c | 关卡导航：l12「下一关」回 l01；l01「上一关」到 l12；「新游戏」回 l01；操作区「下一关」到 l02；「重开本关」清空进度并提示 | 通过 |
| T16 | prefers-reduced-motion=reduce：媒体查询命中、棋盘格过渡时长 ≈ 0（1e-06s）、提示格 `animation-name=none` / 无脉冲阴影；提示与交换逻辑照常 | 通过 |
| T17 | 手机 390×844：`scrollWidth` 390 无横向滚动；棋盘与舞台在视口内；64 格高 ≥ 44px（宽 36.3px）、10 个按钮高 ≥ 44px、12 个关卡按钮高 ≥ 44px；8 项统计无截断 | 通过 |
| S4 | 手机 390×844 截图 e2e-04-mobile.png | 通过 |
| T18 | 网络请求仅本地 file://（index.html / styles.css / app.js），零 http(s) 外链请求（实测 9 个请求、外链 0） | 通过 |
| T18b | 全流程控制台零错误、零未捕获异常 | 通过（修复后） |
| S4b | 四张过程截图归档齐全（全部 > 25KB） | 通过 |

### 3.3 截图（`screenshots/`，9 张，均人工复核）

| 文件 | 内容 | 复核 |
|---|---|---|
| e2e-01-home.png / shot-01-home.png | 1440×900 浅色首屏，l01 初见虹珀，目标 1000 分 · 入门 | 页头品牌、唯一 h1、导语、当前关卡行、左侧 8 × 8 棋盘（七种元素底色与字形可辨）、右侧 12 关按钮与实时统计、页脚正常；无横向滚动 |
| e2e-02-dark-l05-stones-hint.png | 深色主题 + l05 霜白与石 + 提示高亮（棋盘滚动到视口内） | 深色背景 `#131019` 下七种元素与浅色描边清晰；(3,3) / (4,4) 两块石头显示为灰色 ▩；提示两格 (0,4) / (0,5) 为琥珀色虚线描边；状态条与图例可见 |
| e2e-03-light-l01-won.png | 浅色 l01 通关（状态条滚入视口） | 状态条绿色「通关！本关得分 1005 分（消除 3 格，+30 分）。可以进入下一关或重开刷分。」；统计 1005 / 剩余 2 / 目标 1005 / 1000 / 已消除 76 / 最大连击 3 / 当前连击 1 / 重排 0；进度条 100% |
| e2e-04-mobile.png / shot-05-mobile.png | 390×844 手机首屏 | 无横向滚动；单栏布局；棋盘 8 列完整可见，触控区高度足够；标题折两行正常 |
| shot-02-help-dialog.png | 玩法说明弹窗（操作方式、特殊块与计分） | 全文可见、无溢出，关闭按钮在弹窗内，遮罩与焦点清晰 |
| shot-03-dark-l05-stones-hint.png | 深色 l05 + 提示高亮（顶部视图） | 与 e2e-02 同一状态，页头、当前关卡行、棋盘、关卡按钮与统计同屏 |
| shot-04-light-l07-progress.png | 浅色 l07 双石回廊走 3 步后 | 四块石头 (2,2) / (2,5) / (5,2) / (5,5) 为灰色 ▩，分数 360、剩余步数 21、目标 360 / 1500；提示两格 (0,4) / (0,5) 虚线圈出 |

## 4. 修复前后对照

| 现象 | 修复前 | 修复后 |
|---|---|---|
| 浏览器打开 game/index.html | 控制台 `Uncaught ReferenceError: module is not defined`（app.js 第 474 行）；界面 IIFE 不执行，棋盘 0 格、关卡按钮 0 个、页面只剩静态文案 | `module.exports` 仅在 CommonJS 下执行；64 格、12 个关卡按钮、状态行「已载入 l01 初见虹珀…」全部正常，控制台 0 错误 |
| 拖动交换后下一次点击 | `suppressClick` 保持 true，下一次点格被吞 | pointerup 里 `setTimeout(0)` 复位；拖动照常交换、下一次点击正常选中 |
| l05 / l07 / l11 / l12 方向键 | 焦点设到 disabled 的石头格，`focus()` 无效，棋盘内没有 `tabIndex=0` 的格子，键盘导航卡住 | 沿方向跳过 disabled 格再落脚；边界不越界；T13c 通过 |
| verify 位图扫描 | 扫描整个目录，加入 `screenshots/` 后自检失败 | 只扫 `assets/` 与 `game/` 两个交付目录，705 / 705 通过 |

## 5. 验收过程中发现并修复的问题

| # | 问题 | 修复 | 复验 |
|---|---|---|---|
| 1 | **阻断级**：`game/app.js` 末尾 `module.exports = {...}` 未判断 `module` 是否存在；浏览器中抛 `ReferenceError`，后面的 `if (typeof document !== "undefined")` 界面段整体不执行，页面打开是空棋盘、无法游玩。Capy 仅用 Node 桩 + `require` 验证过，未发现 | 改为 `if (typeof module !== "undefined" && module.exports) { module.exports = {...}; }`，并加注释说明仅 CommonJS 导出；`clawhunt/capy_work/t7_match3/game/app.js` 同步 | verify 705/705；e2e T1–T18 全部通过；控制台 0 错误 |
| 2 | 拖动交换吞下一次点击：pointerup 设 `suppressClick = true`，但跨格拖动的 click 落在 `#board` 容器上而非格子，`onCellClick` 不会被调用，标志永不复位 | pointerup 中 `suppressClick = true` 后追加 `setTimeout(function () { suppressClick = false; }, 0);`（click 事件先于宏任务到达，仍能抑制同一次拖动的重复交换） | T11、T11b 通过 |
| 3 | 带石头关卡键盘导航卡死：方向键把 `focusR / focusC` 设到 disabled 石头格，`focus()` 不生效，且 `paintAll` 把 `tabIndex=0` 给了石头格，棋盘内无任何可 Tab 格 | keydown 改为沿方向 `while` 跳过 `cellEls[r][c].disabled` 的格子，越界则直接返回、不改焦点 | T13c 通过（(3,2) → 跳过 (3,3) 石头 → (3,4)） |
| 4 | `verify.mjs` 的位图扫描把 `screenshots/`、`tests/` 也当成交付目录，加入归档截图后自检失败 | 位图扫描限定在 `assets/` 与 `game/`，提示文案改为「成品与素材目录（assets/、game/）不允许位图文件」 | 两处 verify 均 705/705 |
| 5 | 帮助弹窗文案「若棋盘没有可行步，会自动重排」暗示点提示会触发重排；实际引擎是在有效交换结算稳定后才重排，提示按钮只提示 | `game/index.html` 改为「若结算后棋盘没有可行步，会自动重排。」（两处同步） | 文案与 rules.json `reshuffle.when` 一致；verify 705/705 |
| 6 | e2e 脚本自身：`cellSel` 模板引号转义错误，生成的表达式含字符串拼接片段，`Runtime.evaluate` 报 `r is not defined` | 改为 `String.fromCharCode(34)` 拼接属性选择器 | T7 起全部通过 |
| 7 | e2e 脚本自身：主题切换后只等 140ms 就读 `getComputedStyle(.cell).backgroundColor`，而背景过渡 0.18s + body 过渡 0.25s，读到中间值 `rgb(52,49,55)` | 等待改为 420ms（产品行为正确，不改产品） | T4 通过 |
| 8 | e2e 脚本自身：`diffOracle` 把界面「当前连击」`#stat-chain` 与引擎 `maxChain` 比较，串联步骤（当前 1 < 最大 3）误报 | 改为与 oracle 本次交换的 `chains.length` 比较；「最大连击」仍与 `maxChain` 比较 | T8、T14 通过；T8 实测 18 步 1005 分 |
| 9 | e2e 脚本自身：T13b 原假设真实点击石头会触发状态条「石头格不能交换…」；实际石头是 `disabled` 按钮，浏览器不派发 click，`onCellClick` 不会被调用，状态条保持「已载入 l05…」 | 断言改为「不选中、不计步、状态条与标签不变」；`app.js` 中 `onCellClick` 的 STONE 分支保留为防御代码（例如程序化调用时） | T13b 通过 |
| 10 | 通关截图 e2e-03 在 1440×900 视口里只拍到棋盘上半部，状态条「通关！…」在视口外 | 截图前把 `#status-bar` `scrollIntoView({block:"center"})`，使通关文案、统计与进度条同屏 | 复核第 3.3 节 |

## 6. 尚未验证之处（遗留边界）

- 浏览器只在 Windows 上的 Chrome 无头模式实测；Firefox、Safari 与有头浏览器的视觉细节（例如 `color-mix()`、`<dialog>` 默认样式、`conic-gradient` 万能块）尚未逐一验证。
- 未用真实读屏软件（NVDA / VoiceOver）朗读验证，只按 ARIA 属性、`aria-live`、`aria-label` 与角色断言；64 格按钮的 Tab 顺序与读屏提示语未真人试听。
- 手机端用 390×844 视口模拟（设备像素比 2、mobile），未在真机触摸屏上验证触摸拖动与页面滚动手势的冲突；拖动用鼠标事件（pointerdown / pointermove / pointerup）验证。
- 关卡平衡只用「行优先贪心提示」机器人验证（l01 18 步 1005 分通关），其余 11 关只验证了初始棋盘、目标与切换一致性，未逐关自动通关，也未做真人试玩与难度曲线评估。
- 特殊块连锁引爆（特殊块炸到特殊块、万能块与特殊块交换、多环引爆）在引擎层有实现，并由 `specialCases` 四组样例（line4 / rainbow5 / bombLT / rainbowSwap）覆盖；e2e 的 18 步通关里出现 1 个特殊块，但未对全部特殊块组合做穷举测试。
- 石头格 `disabled` 后不可聚焦，键盘用户用方向键跳过；`onCellClick` 中的石头提示分支在真实浏览器交互中不会触发，仅作防御。
- 画面使用系统字体渲染通用 Unicode 字形（◆ ● ▲ ✦ ✹ ❋ ◈ ▩），不同系统字体下字形观感可能略有差异；Windows Chrome 下已复核 9 张截图。