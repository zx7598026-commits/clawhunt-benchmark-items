# 验收 rubric · 虹珀棋园（HONGPU MATCHWORKS）

共 14 条：视觉 4 条（Q1–Q4）、功能 6 条（Q5–Q10）、定量 4 条（Q11–Q14）。每条均为「是 / 否」可判定陈述。

评分建议：三类全部为「是」即通过；定量条（Q11–Q14）为硬门槛，任一为「否」需返工后复验收。

## 一、视觉（4 条）

### Q1 棋盘与元素为 DOM 网格 + CSS 绘制，七种元素在浅 / 深主题下与设计变量一致，特殊块与石头可辨
**判定（是/否）**：棋盘是 8 × 8 的 DOM 按钮网格（`role="grid"`，每格一个 `button`，无 Canvas、无位图、无第三方库）；七种元素底色与字形色取自 `design-tokens.json` 的 `elements`，浅 / 深主题各一套；石头显示为 `▩` 灰底、直线块带 ↔ / ↕ 条纹、爆炸块带内圈阴影与 ✸、万能块为彩环 ✦；图例列出 7 种元素与特殊块。
**验证方法**：打开 `game/index.html`，用浏览器开发者工具确认棋盘由 64 个 `button.cell` 组成、切换深浅主题元素配色同步；`verify.mjs` 检查 HTML 中 `role="grid"`、图例 7 个元素与 7 个特殊符号，CSS 中 `--el-0-bg`…`--el-6-ink` 浅 / 深两套与 tokens 逐一相等，且无 `<canvas>`、`<img>`、`url(`。

### Q2 版式、品牌与组件层级符合设计规范
**判定（是/否）**：唯一 `h1` 为「交换两颗元素，点亮一整片连珠」；页头有内联 SVG 品牌标志与「虹珀棋园 / HONGPU MATCHWORKS」字样；桌面 1440 宽为左棋盘右侧栏两栏（`≥1025px`）；卡片圆角 18px、控件圆角 12px、版心 1240px、棋盘最大宽度 560px，与 `assets/design-spec.md` 第 5–7 节一致。
**验证方法**：在 1440 × 900 视口对照 `assets/wireframe.svg` 的 A/B 区块与设计规范；`verify.mjs` 检查仅有一个 `<h1>`、存在 `header`/`nav`/`main`/`footer`、CSS 中 `--radius: 18px`、`--radius-sm: 12px`、`--wrap: 1240px`、`--board-max: 560px` 与断点 1024 / 900 / 640。

### Q3 响应式：1440 与 390 宽均无横向滚动，按钮、关卡按钮与棋盘格触控尺寸不小于 44px
**判定（是/否）**：390 × 844 视口下棋盘、状态条、关卡网格、统计与操作按钮上下堆叠且 `document.documentElement.scrollWidth <= 390`；`.btn`、`.level-btn`、`.cell` 的最小高度或高度均 ≥ 44px。
**验证方法**：浏览器设备模式切到 390 × 844 检查滚动条与元素高度；`verify.mjs` 检查 CSS 中 `--tap: 44px`，`.btn` / `.level-btn` 使用 `min-height: var(--tap)`、`.cell` 使用 `min-height: var(--tap)`，并存在 1024 / 900 / 640 三个媒体查询。

### Q4 深浅主题切换即时生效，17 组语义对比度与 14 组元素字形对比度均 ≥ 4.5:1
**判定（是/否）**：点击页头「深色 / 浅色」按钮，`html[data-theme]` 在 `light` / `dark` 间切换，按钮 `aria-pressed` 与文字同步，元素底色只靠 CSS 变量切换、无需刷新；tokens 中记录的对比度与复算一致且全部 ≥ 4.5。
**验证方法**：手动切换主题观察棋盘配色变化；`verify.mjs` 用 WCAG 2.1 相对亮度公式复算 `design-tokens.json` 中 `contrast`（浅 / 深各 17 组）与 `elementContrast`（浅 / 深各 7 组）记录值，误差 ≤ 0.05 且全部 ≥ 4.5，并核对 CSS 的 13 个语义色与 tokens 逐一相等。

## 二、功能（6 条）

### Q5 12 个关卡与 `assets/levels.json` 逐项一致，可点击切换与上一关 / 下一关，切换即按该关种子重置
**判定（是/否）**：关卡区显示 12 个按钮，按钮文字与 `levels.json` 的 `id`、`name` 逐项一致，计数角标为 12；点击任一行后标题与说明更新、分数归零、步数回到该关 `moves`、棋盘回到该关种子生成的初始局面；「上一关 / 下一关」首尾循环。
**验证方法**：逐个点击 12 个关卡按钮核对标题与步数；`verify.mjs` 检查 `app.js` 内嵌的 `ASSET_LEVELS` 与 `assets/levels.json` 深比较相等，关卡数为 12、id 为 l01–l12 且唯一，并用 `createGame` 重新生成每关棋盘与首步可行交换非空。

### Q6 交换、三连消除、下落补位、连锁倍率与计分完整走通，无效交换换回且不扣步
**判定（是/否）**：点击相邻两格且形成 ≥3 连时，格子消除、上方元素下落、顶部按 LCG 补位，得分按 `10 × n × chain` 累加、步数减 1；点击不相邻的两格会改选新格，再点已选中格取消；交换后没有三连时两格换回、状态条提示「交换无效」且步数不变；连锁时状态条显示「连锁 ×N」。
**验证方法**：在页面上手动完成一次有效交换与一次无效交换并观察状态条与统计；`verify.mjs` 用 `trySwap` 复算 `rules.json` 的 `handCalc`（w 例：交换 (2,2) 与 (3,2) 得 30 分、剩余步数 9、消除 3 格、collected = [0,3,0,0,0]）以及 `sampleSequence`（l01 18 步 → 1005 分、剩余 2 步、状态 won）。

### Q7 四类特殊块的生成与引爆规则与 `rules.json` 一致
**判定（是/否）**：4 连直线生成直线块、5 连生成万能块、L / T 形生成爆炸块，仅在连锁第 1 环生成 1 个且优先取交换落点；引爆时直线块清整行或整列、爆炸块清 3 × 3、万能块与带色元素交换时清掉该色全部元素；特殊块奖励与引爆奖励按 `rules.json` 计入得分。
**验证方法**：`verify.mjs` 用 `rules.json` 的 `specialCases` 四组棋盘分别复算：line4 得 70 分并生成 tile 11 于索引 28、rainbow5 得 100 分并生成 tile 40 于索引 28、bombLT 得 90 分并生成 tile 31 于索引 27、rainbowSwap 第 1 环清 15 格得 150 分共 2 环合计 210 分；页面端在带四连的局面中手动验证一次直线块生成与引爆。

### Q8 提示、无解重排、暂停 / 继续与重开 / 新游戏可用
**判定（是/否）**：点「提示一步」后两个可行交换格显示虚线描边，状态条给出坐标；无可行步的棋盘在一次结算后自动重排并在状态条说明且「重排次数」+1；「暂停」后棋盘出现遮罩与「已暂停 · 点击继续」按钮且格子禁用，点遮罩按钮或再点「暂停 / 继续」恢复；「重开本关」清空进度，「新游戏」回到 l01。
**验证方法**：页面手动操作逐项观察；`verify.mjs` 检查 HTML 含 `btn-hint`、`btn-pause`、`btn-resume`、`pause-overlay`、`btn-restart`、`btn-new`、`status-bar`；`app.js` 含 `findMove` 提示、`reshuffle` 计数与 `togglePause`；并断言 `findMove` 返回值在带石头关卡（l05 / l07 / l11 / l12）中也不会落在石头格。

### Q9 通关 / 失败判定与实时统计、目标进度条随操作更新
**判定（是/否）**：统计区显示关卡、分数、剩余步数、目标进度、已消除格数、最大连击、当前连击、重排次数八项，并在每次交换后更新；目标进度条 `progress` 的 `value` 与 `cur / target` 百分比一致；达成目标时状态条显示「通关！」，步数用尽未达成时显示「步数用尽」且不弹阻塞窗口；三种目标类型（目标分数 / 收集指定元素 / 总消除格数）都能正确判定。
**验证方法**：`verify.mjs` 检查 HTML 含八个统计 `dd` 与 `progress#goal-progress`、`aria-live="polite"`、`role="status"`；用引擎分别复算三种目标类型的 `goalProgress`（l01 targetScore、l02 collect color 1、l03 clear）。

### Q10 无障碍、键盘操作、帮助弹窗与减少动态效果齐全
**判定（是/否）**：`lang="zh-CN"`、唯一 `h1`、四个地标、skip 链接、状态条 `role="status"`、统计区 `aria-live`、棋盘 `role="grid"`、每格 `role="gridcell"` 的 `button` 且运行时写入 `aria-label`（行、列、元素名、特殊类型 / 石头）；方向键移动焦点、Enter / 空格选中与交换、Esc 取消选中；`dialog#help-dialog` 支持 Esc / 按钮 / 遮罩关闭并归还焦点；`prefers-reduced-motion` 下过渡与脉冲动画关闭。
**验证方法**：页面用键盘走完「选中 → 交换 → 取消选中」，按 H 打开说明后按 Esc 确认焦点回到「玩法说明」；`verify.mjs` 检查上述 HTML 属性、`app.js` 的 `onCellClick`、`keydown`、`ArrowUp/ArrowDown/ArrowLeft/ArrowRight`、`Escape`、`closeHelp` + `focus()`、`dataset.theme`，以及 CSS 的 `prefers-reduced-motion` 媒体查询。

## 三、定量（4 条）

### Q11 手算示例与引擎实现完全一致
**判定（是/否）**：按 `assets/rules.json` 的 `handCalc`（8 × 8、5 色、种子 777、无石头、moves = 10），交换 (2,2) 与 (3,2) 后：得分 30、剩余步数 9、已消除 3、最大连击 1、collected = [0,3,0,0,0]、`rng.state = 3598587174`，最终棋盘字符串与 `expected.board` 完全一致。
**验证方法**：`verify.mjs` 以 `require("./game/app.js")` 载入引擎，用 `makeRng(777)` 与给定棋盘构造对局，调用 `trySwap(game, level, 2,2,3,2)` 后逐项比对 `expected`。

### Q12 完整操作序列复算与 l01 预期一致，且每关初始棋盘无三连、至少有一步可行
**判定（是/否）**：对 l01 按 `rules.json` 的 `sampleSequence.swaps` 依次交换 18 步，最终回到 `score = 1005`、`movesLeft = 2`、`cleared = 76`、`maxChain = 3`、`collected = [21,10,24,10,11]`、`specialsMade = 1`、`reshuffles = 0`、`status = "won"`，棋盘字符串与 `expected.board` 一致；12 个关卡的初始棋盘都没有现成三连，且都至少有一个可行交换。
**验证方法**：`verify.mjs` 用 `createGame(level)` 后依次调用 `trySwap` 复算并逐项断言；再对 12 关断言 `findMatches(board).length === 0` 且 `findMove(board)` 非空，并断言两次独立生成同一关的棋盘逐格相等（确定性）。

### Q13 成品与素材的数值口径一致，且不含任何外部依赖
**判定（是/否）**：`game/app.js` 内嵌的 `ASSET_LEVELS`、`ASSET_RULES`、`ASSET_TOKENS` 与 `assets/` 三个 JSON 深比较相等；棋盘 8 × 8、LCG 参数 1664525 / 1013904223 / 4294967296、基础分 10、特殊块奖励与 `rules.json` 一致；`game/` 与 `assets/` 内不出现 `http(s)://` 引用（SVG 命名空间除外）、`fetch`、`XMLHttpRequest`、`localStorage`、`sessionStorage`、内联 `style` 属性、`<style>` 块、位图、`eval`、`new Function`、`document.write`、`Math.random`、`Date.now`、`<canvas>`、`<img>`。
**验证方法**：`verify.mjs` 逐项深比较、正则扫描与目录遍历；`assets/` 只允许 `.json` / `.md` / `.svg`。

### Q14 确定性数值特征：连锁、特殊块与重排、目标进度阈值可复算
**判定（是/否）**：`verify.mjs` 复算得到：
- 5 连棋盘 `rainbow5` 在第 1 环清 5 格得 `10 × 5 × 1 + 50 = 100` 分，并生成 tile 40；
- L 形棋盘 `bombLT` 第 1 环清 5 格得 `10 × 5 × 1 + 40 = 90` 分，并生成 tile 31 于索引 27；
- 万能块交换 `rainbowSwap` 第 1 环清 15 格（14 颗同色 + 万能块）得 150 分，共 2 环合计 210 分；
- 12 个关卡中，贪心按 `findMove` 行优先顺序逐手交换，l01 在 18 步内通关（得分 1005 ≥ 目标 1000）。
**验证方法**：`verify.mjs` 对上述四组固定输入断言精确分数与特殊块编码，并以 l01 贪心序列断言 `status === "won"` 与 `movesLeft === 2`；这些数值与 `assets/rules.json` 的 `specialCases`、`sampleSequence` 及 `assets/levels.json` 的参数一一对应，改动公式或参数都会使该条变为「否」。
