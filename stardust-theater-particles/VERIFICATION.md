# 验收记录（VERIFICATION）

> 结论：自检 **297 / 297** 通过；无头 Chrome 浏览器验收 **26 / 26** 通过、控制台报错 0、退出码 0；截图 9 张（`screenshots/` 下 e2e 运行时截图 4 张 + 归档截图 5 张），均经人眼复核。全部检查零成本复现（只需 Node 22+ 与本机 Chrome，不联网、不装 npm 依赖）。
>
> 验收过程中发现并修复了 3 处产品缺陷（见第 5 节）：帮助弹窗 `hidden` 被 `display:flex` 覆盖、「上一个 / 下一个 / 恢复默认」小按钮触控高度只有 36px、减少动态效果提示文案被下一帧状态刷新覆盖。修复由 Freecode 在验收阶段完成，`stage/styles.css` 改 2 处、`stage/app.js` 改 4 处（`clawhunt/capy_work/t5_particles/stage/` 与仓库目录同步）。

## 1. 环境

| 项 | 值 |
|---|---|
| 系统 | Windows（win32），2026-12-31 验收 |
| Node | v24.16.0（自检、e2e 与截图脚本均零 npm 依赖） |
| 浏览器 | 本机 Chrome，无头模式（`--headless=new` + CDP，由测试脚本自行启动与关闭） |
| 桌面视口 | 1440 × 900，设备像素比 1 |
| 手机视口 | 390 × 844，设备像素比 2，mobile |
| 成品 | stage/index.html，file:// 直接打开，无服务器、无构建 |

## 2. 复现命令（均在 stardust-theater-particles/ 下执行）

    node verify.mjs            # 零依赖自检 → 末行 CHECK 297/297 PASS，退出码 0
    node tests/e2e_cdp.mjs     # 无头 Chrome 交互验收 → 末行 SUMMARY 26/26 PASS | consoleErrors=0，退出码 0
    node tests/shots_cdp.mjs   # 归档截图 5 张 → screenshots/shot-01..05（可选）

## 3. 已运行并通过的检查

### 3.1 自检脚本（验收方已亲自复跑）

- `node verify.mjs` → `CHECK 297/297 PASS`，退出码 0（在制作产物目录 `t5_particles/` 与仓库目录各跑一次，结果一致）。
- `node --check stage/app.js` → 退出码 0（由 Capy 自检与 verify 第 6 节复跑）。
- 覆盖：交付文件齐全；brief 的 R1–R12 与两轮演进（第一轮初版委托 / 第二轮展览评审追加）；rubric 恰好 14 条（视觉 Q1–Q4 / 功能 Q5–Q10 / 定量 Q11–Q14）且每条有是/否判定与验证方法；文档无遗留的临时标记；12 个预设字段完整性与计数上下限；LCG、世界尺寸、爆发与步长参数；`app.js` 的 `SCENES` / `META` / `RULES` 与 JSON 深比较一致；`design-tokens.json` 与 `styles.css` 浅 / 深各 14 个变量逐项相等；34 组对比度 ≥ 4.5:1；断点、圆角、版心、触控尺寸；LCG 手算样例、s01 前 3 颗粒子初值、默认 60 颗统计与 1 tick 推进、orbit / fountain / ripple / burst 初值、wrap 与 respawn 边界、动能随大小倍率缩放、重复确定性、参数化步进样例；滑块 `min/max/step` 与 rules 一致；纯静态约束。

### 3.2 独立静态扫描（Freecode 另行编写，不依赖制作方脚本）

- 对 `stage/index.html`、`stage/styles.css`、`stage/app.js` 全文扫描：无 `http(s)://`、无 `fetch(`、无 `XMLHttpRequest`、无 `localStorage` / `sessionStorage`、无 `Math.random` / `Date.now`、无内联 `style=` 属性、无位图引用、无 `data:image`、无 `@import`、无 `<img>`、无 Canvas、无 `eval` / `new Function`、无 `document.write`。
- `index.html` 共 45 个 id，`app.js` 通过 `$()` 引用的 36 个 id 全部存在；文档 9 个（brief、rubric、README、assets 下 6 个）均无遗留的临时标记。

### 3.3 浏览器端到端（tests/e2e_cdp.mjs，Freecode 编写，26 项）

| 编号 | 检查内容 | 结果 |
|---|---|---|
| T1 | 首屏：唯一 h1「把一束光，拆成会呼吸的星屑」、品牌「星屑剧场 / STARDUST THEATER」、默认深色、`#stage-svg` viewBox 0 0 1000 600、`#particle-layer` 60 个 `circle.particle`、无 `<img>` 无 `<canvas>`、帮助弹窗 `hidden` 且 computed display none、状态行含 运行中 / 当前预设：萤火夜航 / 粒子 60 颗 | PASS |
| T2 | 帮助弹窗：打开 display flex、焦点进 `btn-help-close`、role=dialog / aria-modal=true；Esc 关闭且焦点回 `btn-help`；关闭按钮关闭后焦点回 `btn-rules`；关闭后 display none | PASS |
| T3 | 深浅主题：`--c-bg` `#070b1c` ↔ `#f7f4fb`、`--c-accent` `#ff7a59` ↔ `#c13b20`；`aria-pressed` true ↔ false、文字 浅色 ↔ 深色、`aria-label` 切换到浅色主题 ↔ 切换到深色主题 | PASS |
| T4 | 12 个预设逐一点击：名称、`#stat-scene`、圆点数 60/80/100/90/70/120/70/80/60/50/90/140、`aria-pressed` 唯一、帧计数归 0；回到 s01 | PASS |
| T5 | 上一个 / 下一个循环：s01 上一个 → s12 星尘微风（140 颗）；下一个 → s01；s01 下一个 → s02 流星坠落（80 颗） | PASS |
| T6 | 暂停：按钮 开始展演 / `aria-pressed=false` / 暂停徽章可见 / 状态行「已暂停」；重置后统计 60 · 萤火夜航 · 0.80 · 7.46 · FPS 0 · 帧 0，统计 6 项齐全 | PASS |
| T6b | 暂停 350ms 后帧计数仍为 0 | PASS |
| T6c | 恢复展演：按钮 暂停展演 / `aria-pressed=true` / 徽章 is-hidden / 状态行 运行中，帧计数开始增长 | PASS |
| T7 | 运行中帧计数持续增长；暂停后冻结（380ms 不变）且 FPS 归 0；状态行「已暂停」 | PASS |
| T8 | 恢复默认：六个滑块与粒子回到 s01 默认（60 颗、1.00×、大小 1.0×、风力 0.00、重力 0.00、圆点 60），帧计数 0、动能 7.46、速度 0.80 | PASS |
| T8b | 运行中按 R：帧计数 0、动能 7.46、速度 0.80、粒子 60 | PASS |
| T9 | 滑块属性：count 20–300/10、speed 0.25–2.5/0.25、wind −0.3–0.3/0.05、gravity −0.4–0.6/0.05、drag 0.9–1/0.01、size 0.5–2/0.1，均为 range | PASS |
| T10 | 数量滑块：120 → 输出 / 统计 / 圆点 120、帧计数归 0 后继续推进；20 → 提示「已到最小粒子数 20」且帧归 0；300 → 300 颗且提示恢复；回到 60 | PASS |
| T11 | 大小倍率 2 → 输出 2.0×、总动能 7.46 → 14.92（线性 2.000×）；速度 / 风力（含 −0.20）/ 重力 / 阻尼 / 大小输出 1.50×/0.10/0.20/0.95/1.5×，改这些滑块不重置帧计数 | PASS |
| T12 | 点击舞台爆发：60 → 84；拖动（pointermove buttons>0）再 +24 → 108；松开后移动不再增加；约 80 tick 后爆发粒子全部消散回到 60 颗 | PASS |
| T13 | 键盘：空格切换 暂停 / 运行；H 打开帮助且焦点进 `btn-help-close`；Esc 关闭并把焦点还给 `btn-next`；R 重置帧计数 | PASS |
| T14 | 手机 390×844：scrollWidth = clientWidth = 390，无横向滚动；`btn-play/reset/rules/help/theme/prev/next`、12 个预设、6 个滑块高度均 ≥ 44px；舞台不超出视口；默认深色 s01 60 颗 | PASS |
| T14b | 手机端帮助弹窗：宽 358 ≤ 390、高 743 完整落在视口内、焦点进关闭按钮、Esc 后 display none | PASS |
| T15 | prefers-reduced-motion：载入即暂停（开始展演 / `aria-pressed=false` / 徽章可见 / 状态行含「减少动态效果」/ 帧计数 0 不推进）；按空格后开始展演、帧计数增长 | PASS |
| T15b | 常规偏好刷新后恢复默认：深色、运行中、不写 localStorage / sessionStorage | PASS |
| T16 | 纯静态：全程仅请求本目录 `index.html` / `styles.css` / `app.js`，无任何 http(s) 外部请求 | PASS |
| T17 | 控制台零报错（Log error / exception / console.error 均为 0） | PASS |
| S1–S4 | 运行时截图：深色首屏、浅色 + 节拍喷泉 + 点击爆发（124 颗）、深色 + 星环轨道 + 暂停徽章、手机首屏（写入 `screenshots/e2e-01..04`） | PASS |

### 3.4 截图人眼复核（9 张）

- `e2e-01-home.png` / `shot-01-home.png` 深色首屏：品牌徽标、唯一 h1、三个按钮、状态行、SVG 舞台（同心圆 + 星点 + 60 颗彩色圆点）、右侧场景预设 12 个按钮（当前项高亮）与实时调节面板，无重叠无溢出。
- `shot-02-help-dialog.png` 帮助弹窗：遮罩压暗背景、卡片居中不溢出、关闭按钮带焦点环、操作与确定性规则文案完整，背景页面无变形。
- `shot-03-fountain-light.png` 浅色 + 节拍喷泉：浅色背景与文字对比清晰、底部喷泉粒子群可见、当前预设高亮在「节拍喷泉」。
- `shot-04-burst-s09.png` 深色 + 霓虹爆点：点击后 84 颗粒子围绕点击位置散开，状态行显示 粒子 84 颗。
- `e2e-03-paused-orbit.png` 深色 + 星环轨道暂停：舞台中央「已暂停 · 按空格继续」徽章、按钮变「开始展演」、状态行「已暂停」。
- `e2e-02-burst-light.png` 浅色 + 节拍喷泉 + 点击爆发：124 颗（100 + 24）粒子可见，无控件重叠。
- `e2e-04-mobile.png` / `shot-05-mobile.png` 手机 390：标题换行正常、三按钮通栏 44px 高、舞台与文字无横向溢出。

### 3.5 未能自动验证项

见第 6 节。

## 4. 最近一次实测结果（2026-12-31，修复后）

| 命令 | 结果 |
|---|---|
| `node verify.mjs` | 末行 `CHECK 297/297 PASS`，退出码 0（t5_particles 与仓库目录一致） |
| `node tests/e2e_cdp.mjs` | 末行 `SUMMARY 26/26 PASS`、`consoleErrors=0`，退出码 0 |
| `node tests/shots_cdp.mjs` | `DONE 5 shots`，退出码 0，写入 `screenshots/shot-01..05` |

## 5. 验收中修复的缺陷

1. **帮助弹窗 `hidden` 失效**（`stage/styles.css`）：`#help-dialog` 带 `hidden` 属性，但 `.dialog-overlay { display: flex; ... }` 的作者样式覆盖了浏览器默认的 `[hidden] { display: none }`，载入即显示遮罩弹窗。修复：在 `.is-hidden` 规则后补 `[hidden] { display: none !important; }`。e2e T1 / T2 / T14b 覆盖。
2. **小按钮触控高度不足**（`stage/styles.css`）：`.btn-small { min-height: 36px; }` 使「上一个 / 下一个 / 恢复默认」在手机 390 宽下只有 36px 高，低于 44px 触控目标。修复：改为 `min-height: var(--tap);`（44px）。e2e T14 覆盖（prev / next 高度 44px）。
3. **减少动态效果提示被覆盖**（`stage/app.js`）：`init()` 在 reduced-motion 下写入的状态行文案「已按系统「减少动态效果」偏好暂停载入…」会被动画循环 `raf()` 中的 `updateStatus()`（因 `frameCount = 0`，`0 % 15 === 0` 每帧成立）立即覆盖成「已暂停 · …」。修复：`state` 新增 `reducedNotice`，`updateStatus()` 在 `reducedNotice && !running` 时输出减少动态效果文案，`setRunning()` 时清除；删掉 `init()` 里的手工覆写。e2e T15 覆盖。

修复后 `node verify.mjs` 仍为 297/297 PASS，e2e 26/26 PASS；`clawhunt/capy_work/t5_particles/stage/` 与仓库 `stardust-theater-particles/stage/` 同步。

## 6. 未测边界与已知限制

- 未在 Firefox / Safari 上实测（仅本机 Chrome 无头模式）；`color-mix()`、`@media (prefers-reduced-motion: reduce)`、Pointer Events 在旧版浏览器上的表现未验证。
- 未用真实读屏软件（NVDA / VoiceOver）走查；帮助弹窗是自定义遮罩（`role="dialog"` + `aria-modal="true"` + 焦点管理），不是原生 `<dialog>`，未做 Tab 焦点圈闭，弹窗打开时 Tab 可以移到背景控件。
- 未做真实帧率性能采样；FPS 读数依赖浏览器 `requestAnimationFrame` 调度，无头环境下的数值不代表真机。
- 点击 / 拖动爆发会消费 LCG 状态：交互后的粒子序列与未交互的纯手算序列不再一致，属预期（README 已说明）。
- 手机端仅验证 390 × 844 视口；平板宽度（640–1024）未单独截图。