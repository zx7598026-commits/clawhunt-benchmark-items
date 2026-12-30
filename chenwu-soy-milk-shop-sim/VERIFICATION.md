# 验收记录（VERIFICATION）

> 结论：自检 **227 / 227** 通过；无头 Chrome 浏览器验收 **26 / 26** 通过、控制台报错 0、退出码 0；验收截图 9 张（`screenshots/` 下 e2e 运行时截图 4 张 + 归档截图 5 张），均经人眼复核。全部检查零成本复现（只需 Node 与本机 Chrome，不联网、不装 npm 依赖）。
>
> 验收过程中发现并修复了 2 处产品缺陷（见第 5 节）：结算误计未解锁商品、帮助弹窗 `hidden` 被 `display` 覆盖。修复由 Freecode 在验收阶段完成，`game/app.js` 与 `game/styles.css` 各改 1 行（`clawhunt/capy_work/t4_simshop/game/` 与仓库目录同步）。

## 1. 环境

| 项 | 值 |
|---|---|
| 系统 | Windows（win32），2026-12-31 验收 |
| Node | v24.16.0（自检、e2e 与截图脚本均零 npm 依赖） |
| 浏览器 | 本机 Chrome，无头模式（`--headless=new` + CDP，由测试脚本自行启动与关闭） |
| 桌面视口 | 1440 × 900，设备像素比 1 |
| 手机视口 | 390 × 844，设备像素比 2，mobile |
| 成品 | game/index.html，file:// 直接打开，无服务器、无构建 |

## 2. 复现命令（均在 chenwu-soy-milk-shop-sim/ 下执行）

    node verify.mjs            # 零依赖自检 → 末行 CHECK 227/227 PASS，退出码 0
    node tests/e2e_cdp.mjs     # 无头 Chrome 交互验收 → 末行 SUMMARY 26/26 PASS | consoleErrors=0，退出码 0
    node tests/shots_cdp.mjs   # 归档截图 5 张 → screenshots/shot-05..09（可选）

## 3. 已运行并通过的检查

### 3.1 自检脚本（验收方已亲自复跑）

- `node verify.mjs` → `CHECK 227/227 PASS`，退出码 0（在制作产物目录 `t4_simshop/` 与仓库目录各跑一次，结果一致）。
- `node --check game/app.js` → 退出码 0。
- 覆盖：交付文件齐全；brief 的 R1–R12 与两轮演进（第一轮初版委托 / 第二轮体验评审追加）；rubric 恰好 14 条（视觉 Q1–Q4 / 功能 Q5–Q10 / 定量 Q11–Q14）且每条有是/否判定与验证方法；文档无占位标记；商品 12 款与事件 12 个字段完整；`app.js` 的 PRODUCTS / EVENTS / RULES 与三份 JSON 深比较一致；`design-tokens.json` 与 `styles.css` 浅 / 深各 12 个变量逐项相等；30 组对比度 ≥ 4.5:1；事件排期、顾客数、吸引力、解锁数量、第 1 天手算样例、缺货 / 无上架 / 产能上限 + 事件奖励、评级边界、确定性与不修改入参；纯静态约束。

### 3.2 独立静态扫描（Freecode 另行编写，不依赖制作方脚本）

- 对 `game/index.html`、`game/styles.css`、`game/app.js` 全文扫描：无 `http(s)://`、无 `fetch(`、无 `XMLHttpRequest`、无 `localStorage` / `sessionStorage`、无内联 `style=` 属性、无 `<style>` 块、无位图引用、无 `data:image`、无 `@import`、无 `<img>`、无 `eval` / `new Function`、无 `document.write`。
- `index.html` 共 61 个 id，`app.js` 通过 `$()` 引用的 id 全部存在；文档 10 个（brief、rubric、README、assets 下 md / json / svg）均无未完成的临时标记（英文待办类标记、中文占位词等）。

### 3.3 浏览器端到端（`tests/e2e_cdp.mjs`，Freecode 编写，26 项）

| 编号 | 检查内容 | 结果 |
|---|---|---|
| T1 | 标题屏：唯一 h1、品牌徽标 + 插画 2 个 SVG、无位图、3 个按钮 / 下拉、主屏与结束屏隐藏（`hidden` 且 computed display none） | PASS |
| T2 | 帮助弹窗：打开焦点进关闭按钮，Esc 关闭并还焦点，关闭后 computed display none | PASS |
| T3 | 深浅主题切换：`data-theme` dark ↔ light，`--c-bg` `#1a1510` ↔ `#fbf6ec`，`aria-pressed` | PASS |
| T4 | 标准模式开局：第 1/30 天、¥200、口碑 50、目标 ¥1500、采购阶段、早高峰 130%、阶段步骤 `aria-current="step"`，定价 / 结算面板 display none | PASS |
| T5 | 采购表 12 行：口碑 50 解锁 p01–p06 有输入框，其余 6 行锁定无输入 | PASS |
| T6 | 预算约束：30+30=¥210 超 ¥200 禁用并提示「预算不足」，改 30+20=¥180 恢复 | PASS |
| T7 | 采购确认（Q12 备货）：合计 ¥123、余 ¥77、进入定价、库存 59 份、上架 6 款 | PASS |
| T8 | 定价吸引力：下限 120% / 上限 60%；越界自动钳回（99→6、1→3）；6 款默认最低价 3,4,4,2,8,6 | PASS |
| T9 | 全下架：按钮禁用并提示「请至少上架 1 款商品」，恢复 6 款后可用 | PASS |
| T10 | 第 1 天结算（Q12 手算样例）：顾客 52、营收 ¥259、当日采购 ¥123、租金 ¥30、利润 ¥106、口碑 50→51（+1）、资金 ¥306，明细 6 行，状态「售罄」 | PASS |
| T11 | 图表与日志联动：资金折线 1 点、销量柱 1 根、流水日志 1 条，空态文案隐藏 | PASS |
| T12 | 下一天：第 2/30 天、原料涨价、回采购阶段且 6 款备货清零、资金 ¥306 | PASS |
| T13 | 第 2 天全缺货结算：原料涨价（额外成本 ¥10）→ 利润 −¥40、资金 ¥266、口碑 49、图表 2 点 / 2 柱 / 2 日志 | PASS |
| T13b | 第 3 天（晴天）状态：资金 ¥266、口碑 49、图表 2 点 / 2 柱 / 2 日志 | PASS |
| T14 | 第 3 天定价面板取消全部上架 → 禁用；恢复上架 → 可用；结算后进入结算阶段 | PASS |
| T15 | 第 4 天：网红探店、资金 ¥236、口碑 47（第 3 天全缺货 −2） | PASS |
| T16 | 第 4 天定价面板取消全部上架 → 禁用并提示，恢复后可用 | PASS |
| T17 | 连续 0 备货经营 → 资金为负，进入结束屏：评级「破产」、标题「铺子没能撑下去」、7 项统计、按钮「再来一局」 | PASS |
| T18 | 再来一局：回标题屏、焦点回到「开始新游戏」；重新开局为第 1/30 天 ¥200 口碑 50，图表与日志为空态 | PASS |
| T20 | 刷新后回浅色主题（无持久化）；挑战模式：¥150、口碑 45、目标 ¥1800、第 1 天早高峰 | PASS |
| T21 | 手机 390×844：无横向滚动（scrollWidth = clientWidth = 390），按钮高度 ≥ 44px | PASS |
| T23 | 可见性：帮助弹窗打开 display flex、Esc 后 none；标题屏 / 结束屏 / 非当前阶段 display none | PASS |
| T22 | 控制台零报错（Runtime.exceptionThrown / console.error / Log error 均为 0） | PASS |
| S1–S3 | 运行时截图：标题屏、定价面板、结算与图表、手机首屏（写入 `screenshots/e2e-01..04`） | PASS |

> 说明：T13 / T13b / T15 的期望值按修复后的实际规则重算——第 2 天事件「原料涨价」带额外成本 ¥10，因此利润 −¥40、资金 306 − 30 − 10 = ¥266；第 3 天口碑 49 时只解锁 p01–p04（p05 / p06 需口碑 50），全缺货后再 −2 到 47、资金 236。

### 3.4 截图人眼复核（9 张）

- `e2e-01-title.png` 标题屏：品牌徽标、唯一 h1、难度下拉、两按钮、3 条事实、原创 SVG 晨雾店铺插画，无重叠无溢出。
- `e2e-02-pricing.png` 定价面板：6 款商品、上架勾选、售价输入、吸引力 120%、库存与区间列对齐。
- `e2e-03-charts.png` 结算后的资金走势（1 点 ¥306）、每日销量（1 柱 59）、流水日志（第 1 天 早高峰 客流 52 销量 59 营收 ¥259 利润 ¥106 资金 ¥306）。
- `e2e-04-mobile.png` 手机 390：4 张状态卡 2×2、步骤条、事件横幅、采购表纵向可读，无横向溢出。
- `shot-05-help-dialog.png` 玩法说明弹窗（标题屏上方，关闭按钮带焦点环）；`shot-06-purchase.png` 采购备货（Q12 备货、合计 ¥123、剩余 ¥77）；`shot-07-settle.png` 结算明细（9 项摘要：事件、顾客 52、营收 ¥259、当日采购 ¥123、租金 ¥30、额外成本 ¥0、利润 ¥106、口碑 50 → 51、资金 ¥306；商品明细 6 行全「售罄」）；`shot-08-dark.png` 深色主题主屏；`shot-09-end.png` 破产结束屏（破产、铺子没能撑下去、第 10 天结算后资金为负 −¥9、7 项统计、再来一局 / 查看规则）。

## 4. 制作方自检与实测

- 制作方（Capy）回复：`node --check game/app.js` 退出码 0、`node verify.mjs` 末行 `CHECK 227/227 PASS`；其自述局限为未做真实浏览器视觉与交互走查、未测 Firefox / Safari 与读屏软件、帮助弹窗为自定义遮罩、进度不持久化。
- 验收方复跑一致；上述局限在 3.3 与第 6 节中逐项处理或标注。

## 5. 验收阶段发现并修复的缺陷（Freecode）

### 5.1 结算误计未解锁商品（`game/app.js`，真产品 bug）

- **现象**：按 rubric Q12 手算样例在浏览器中第 1 天备货 13 / 10 / 10 / 8 / 8 / 10 并全部最低售价结算，得到利润 −¥8、资金 ¥192、口碑 48，而期望是 ¥106 / ¥306 / 51；明细里 p07–p12（口碑未达 55+ 尚未解锁）各显示「缺货 4 份」。
- **根因**：`startGame` 把 12 款商品的 `state.onSale` 全部初始化为 `true`；`settleDay` 只要 `onSale[id]` 为真就计入上架。定价面板只渲染已解锁商品，但结算把 6 款未解锁商品当作「已上架、无库存」，它们分摊了需求权重并触发缺货 → 口碑 −2。`verify.mjs` 的 Q12 / Q13 场景只向 `onSale` 传入已解锁商品，因此 227 项未捕获。
- **修复**（`settleDay` 选品循环，1 行）：

      if (input.onSale && input.onSale[pr.id] && pr.unlockRep <= rep) {

  （原为 `if (input.onSale && input.onSale[pr.id]) {`）——只统计当前口碑已解锁的商品，与采购表 / 定价面板的「解锁」口径一致。
- **回归**：`node verify.mjs` 两处目录均 227/227；Node 直接调用 `settleDay`（12 款 onSale 全 true）得到 customers 52、sold 59、revenue 259、purchaseCost 123、rent 30、profit 106、newRep 51、newCash 306、rows 6；第 2 天原料涨价 → profit −40、cash 266、rep 49；第 3 天（口碑 49，仅 4 款解锁）全缺货 → profit −30、cash 246（起始 276 时）→ 实际流程第 4 天资金 ¥236、口碑 47。浏览器 e2e T7 / T10 / T13 / T15 / T17 / T18 全部通过。

### 5.2 帮助弹窗关闭后仍显示（`game/styles.css`，真产品 bug）

- **现象**：e2e 首轮截图复核发现「标题屏」截图里玩法说明弹窗仍打开并遮住标题；而 `#help-dialog.hidden === true`、e2e 焦点断言均通过。用户按 Esc 或点「关闭」后弹窗不会消失。
- **根因**：`.dialog-overlay` 声明 `display: flex`，类选择器优先级高于 UA 的 `[hidden] { display: none }`，`hidden` 属性不再生效。
- **修复**（`styles.css` 在 Dialog 段前新增 1 行）：

      [hidden] { display: none !important; }

- **回归**：新增 e2e 检查 T23（弹窗打开时 display flex、Esc 后 none；标题屏 / 结束屏 / 非当前阶段 display none）；重拍 `e2e-01-title.png` 复核标题屏已正常显示，其余 8 张截图人眼复核无异常。e2e 26/26 PASS。

### 5.3 测试脚本本身的判据修正（非产品缺陷）

- T1 由「`#screen-title svg` ≥ 2」改为「全页 svg ≥ 2」（品牌徽标在页头、插画在标题屏）；T10 汇总文本比较前统一去空白；T17 结束屏标题匹配「没能撑下去」；T18 焦点期望改为实际行为（回到触发「再来一局」后的「开始新游戏」）；T20 reload 返回值不再当作 JSON；T14 / T16 改为按当前口碑动态取已解锁商品（口碑 49 时只有 p01–p04）；T13 / T13b / T15 期望值按原料涨价额外成本 ¥10 重算。

## 6. 未能自动验证 / 已知边界

- 未在 Firefox、Safari 上实测（仅本机 Chrome 无头）；未用真实读屏软件（NVDA / VoiceOver）验证，ARIA 仅经 DOM 层检查（`aria-current`、`aria-pressed`、`aria-live`、`aria-modal`、焦点归还）。
- 未在真实触屏手机上做手势走查；手机端仅经 390×844 设备模拟与截图复核。
- 进度只保存在内存，刷新即重开（题目禁止浏览器存储，故无持久化测试）。
- 帮助弹窗为自定义遮罩（`.dialog-overlay` + `role="dialog"` + `aria-modal="true"`），未使用原生 `<dialog>`；未做焦点陷阱。
- 无音效；图形全部为内联 SVG / CSS。
- 固定种子事件排期（非真随机）为设计选择，不是随机性测试。
