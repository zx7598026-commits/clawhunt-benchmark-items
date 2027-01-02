# 验收 rubric（rubric.md）

> 适用对象：《潮汐大道 · 信号交叉口车流仿真台》（`site/` 参考成品 + `assets/` 素材与规则）。
> 共 **14 条**：**视觉 V1–V4（4 条）+ 功能 F1–F6（6 条）+ 定量 Q1–Q4（4 条）**。
> 每条都能用「是 / 否」判定，并写明**判定条件**与**验证方法**（可从界面、`node verify.mjs`、`node tests/e2e_cdp.mjs` 或手算复现）。
> 由交通工程 / 前端可视化从业者视角设计：先看画面是否真能讲清信号控制，再校验物理量与数字是否可复算。

---

## 视觉（V1–V4）

### V1 · 俯视图完整且可读（Canvas 2D 自绘，非 3D / WebGL / 位图）

- **判定**：`site/index.html` 打开后主画布 `#topview` 立即呈现完整十字路口——路面、车道分隔虚线、停止线、斑马线、进口道标签、
  圆角矩形车辆（四进口道分色）、刹车灯（减速车车尾红条）、四角信号灯头（当前亮灯带光晕）、各进口道排队条；无空白闪烁、无残影；
  `getContext("webgl")` 未出现，`site/` 内无位图文件。
- **验证**：肉眼打开页面；`node tests/e2e_cdp.mjs` 中「主画布已绘制真实像素（采样颜色 ≥ 6 种）」与「时序图已绘制」两项 ok；
  `node verify.mjs` 的静态扫描项（无位图 / 无 WebGL 上下文）。**是 / 否**：八类元素齐备且像素非单色 → 是。

### V2 · 信号相位、灯色与剩余时间一眼可辨

- **判定**：俯视图四角灯头亮灯位置与侧栏「相位名 + 灯色胶囊 + 剩余秒数」一致；相位在 NS 绿 → 黄 → 全红 → EW 绿 → 黄 → 全红间轮转；
  读数区显示 `mm:ss` 当前时刻与 `10:00` 总时长；读数区层级清晰（相位 → 通过量 / 平均延误 → 排队 / LOS → 场景方案 → 对照表 → 车辆检视）。
- **验证**：把时间轴拖到 `t = 0 / 50 / 100 / 300`，与 `assets/rules.md` 第 3 节手算的 `signalAt` 结果逐条对照
  （balance：NS 绿 36 s → EW 绿 26 s → NS 绿 16 s → EW 绿 16 s）。**是 / 否**：4 个时刻相位与灯色全部一致 → 是。

### V3 · 时序图与三方案对照的信息可视化

- **判定**：第二画布 `#chart` 绘出排队总数（蓝）与平均延误（橙）两条折线、当前时刻竖线、横轴 `mm:ss` 刻度，随播放 / 拖动刷新；
  侧栏「三方案对照」表格 3 行齐全（通过量 / 平均延误 / 平均排队 / LOS），当前方案行高亮，且与当前场景对应。
- **验证**：切到任一场景，对照表的 `throughputVph` 与 `assets/rules.md` 第 9 节的 9 组指标一致
  （例如 morning：balance 2442 / mainNS 2454 / shortCycle 2442 辆/时）。**是 / 否**：3 行数字与表格一致且当前行高亮 → 是。

### V4 · 版式与无障碍视觉规格

- **判定**：1440 px 宽为两栏（画布 + 约 360 px 侧栏，实测 360 px）；390 px 宽单列、`scrollWidth ≤ 窗口宽`、全部可见按钮高度 ≥ 44 px；
  正文 / 读数 / 按钮文字对比度 ≥ 4.5；焦点可见（`#FFC53D` 3 px 描边）；帮助弹窗为 `role="dialog" aria-modal="true"` 且打开时焦点在弹窗内。
- **验证**：`node tests/e2e_cdp.mjs` 中「1440 宽为两栏」「390 宽无横向溢出」「390 宽全部按钮高度 ≥ 44 px」「弹窗打开时焦点在弹窗内」等项；
  `assets/design-tokens.json` 的 12 条对比度记录经 `contrastRatio` 复核全部 ≥ 4.5。**是 / 否**：全部为真 → 是。

---

## 功能（F1–F6）

### F1 · 播放 / 暂停 / 重置 / 速度档

- **判定**：点击播放后仿真时刻递增、画布像素随时间变化；再次点击冻结；重置回到 `00:00` 且通过量 0；
  速度档 1× / 4× / 16× / 32× 可切换（按钮 `aria-pressed` 与状态行同步），32× 在同样现实时间内推进明显快于 1×；播到 600 s 自动停在末尾。
- **验证**：点击播放 / 暂停 / 重置三键观察；`e2e_cdp.mjs` 的「点击播放后仿真时刻增长」「暂停后仿真时刻冻结」「32× 推进明显快于 1×」等项。
- **是 / 否**：四项行为全部成立 → 是。

### F2 · 可拖时间轴与确定性重放

- **判定**：拖动 `#scrub` 到任意 t 时自动暂停，读数与从头播放到 t 完全一致（`advanceTo` 从 0 按 dt 重放，`t < 当前` 时先重置）；
  拖回 0 时读数全部归零。
- **验证**：`e2e_cdp.mjs` 把滑杆拖到 120 s 后比较 DOM 读数与 Node 端 `advanceTo(createSim(...), 120)` 的 `metrics`
  （morning/balance：passed 66、avgDelay 8.4 s、LOS A）；再真实鼠标拖动到约 60%，比较落点读数与 `advanceTo` 结果。**是 / 否**：两处一致 → 是。

### F3 · 三场景 × 三方案切换即重算

- **判定**：3 个场景按钮 + 3 个方案按钮（含快捷键 1–3 / Q W E）切换后都**从 0 s 重新仿真**，读数、俯视图、时序图、对照表同步更新；
  同场景换方案时指标确实变化（例：morning 在 t=300 时 balance passed 206、mainNS 195、shortCycle 204；600 s 时 407 / 409 / 407）。
- **验证**：`e2e_cdp.mjs`「点击 noon 按钮 → 场景说明含平峰且时间归零」「t=300 时 mainNS 通过量（195）与 balance（206）不同」等项。
- **是 / 否**：六种切换均生效且指标变化 → 是。

### F4 · 车辆检视

- **判定**：悬停俯视图中的车辆 → 高亮 + 检视卡显示 `{id, approach, lane, speed, accel, distToStop, delay}`；鼠标移出画布取消高亮；
  点击车辆选中并保持（移出后仍显示），点击空白取消；Tab 聚焦检视卡后 `← / →` 在活跃车列表内切换目标车；
  检视里的 `speed / accel / distToStop` 与引擎该时刻的值一致。
- **验证**：`e2e_cdp.mjs` 的 6 项检视断言（悬停 / 移出 / 点击 / 空白 / 聚焦首车 / 方向键切换）。**是 / 否**：全部为真 → 是。

### F5 · 键盘操作与帮助弹窗

- **判定**：`Space` 播放/暂停、`1/2/3` 场景、`Q/W/E` 方案、`R` 重置、`←/→` ±1 s、`H`（或 `?`）打开帮助、`Esc` 关闭；
  弹窗 `role="dialog"` + `aria-modal="true"`，打开时焦点入弹窗、关闭归还帮助按钮；`aria-live` 播报切换结果；按钮均有 `aria-pressed`。
- **验证**：`e2e_cdp.mjs` 键盘相关断言（含焦点去向断言「关闭后焦点归还帮助按钮 → btn-help」）。**是 / 否**：全部为真 → 是。

### F6 · reduced-motion 与零外链运行

- **判定**：`prefers-reduced-motion: reduce` 下**不自动播放**、播放按钮 `disabled` 且有说明条，仍可拖时间轴、`← →` 步进、切场景 / 方案；
  直接双击 `site/index.html`（`file://`）即可运行，全程 console error 为 0、无任何外部网络请求，`data.js` 与 `assets/` 三个 JSON 完全一致。
- **验证**：`e2e_cdp.mjs` 的 reduced-motion 5 项与「全程 console error / pageerror = 0」「全程无外部网络请求（仅 file:// 本地资源）」；
  `node verify.mjs` 的 `data.js 与 assets 全等` 项。**是 / 否**：全部为真 → 是。

---

## 定量（Q1–Q4）

### Q1 · IDM 与信号函数的复算一致性

- **判定**：`assets/worked.json` 的 9 条 IDM 样例与 12 条 `signalAt` 样例，用 `site/app.js` 的 `idmAccel` / `signalAt` 复算，
  `expectedAccel` 容差 1e-3（IDM）、`remaining` 等整数字段完全相等。锚点值：
  自由流 `v=10 → 1.0982`；跟驰 `v=12, vLead=8, gap=20 → −2.7662`；红灯 `v=10, p=30 → −1.9645`；
  `balance` 在 `t=50` → `{EW, green, 26}`；`shortCycle` 在 `t=0` → `{EW, green, 1}`。
- **验证**：`node verify.mjs` 的 `worked.idmSamples` / `worked.signalSamples` 复算项；也可用 `rules.md` 第 5 节手算逐项复核。
  **是 / 否**：全部在容差内 → 是。

### Q2 · 到达表与微型仿真的可复算性

- **判定**：`arrivalTable(morning, "N")` 前 12 辆的 `{t, lane, id}` 与 `worked.json` 完全一致（首车 `t = 1.157, lane 1, id N1`）；
  morning 四进口道 600 s 到达总数为 `N 158 / S 135 / E 65 / W 64`；`miniTrace` 的 42 行（6 车 × 7 个采样时刻）`p` 容差 1e-3、`v` 容差 1e-3。
- **验证**：`node verify.mjs` 的 `worked.arrivalSamples` 与 `worked.miniTrace` 复算项。**是 / 否**：全部在容差内 → 是。

### Q3 · 9 组指标表与确定性 digest

- **判定**：3 场景 × 3 方案的 `passed / throughputVph / avgDelay / avgQueue / maxQueue / los` 与下表完全一致；
  同一 `(scenario, plan)` 两次独立 `simulate` 的 `digest`（含 `checksum`）**逐位相同**；
  `checksum = round4(sumP + 10·sumV + 1000·passed + delaySum)` 可由 digest 自身字段复算。
- **验证**：`node verify.mjs` 的 `worked.metricsTable` / `worked.digests` 复算项与「两次独立跑 morning × balance digest 相同」项；
  9 组 `simulate` 合计应在 1–2 秒内完成（实测约 0.1 s）。

| 场景 | 方案 | passed | throughputVph | avgDelay (s) | avgQueue | maxQueue | LOS | digest checksum |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| morning | balance | 407 | 2442 | 14.494 | 5.528 | 23 | B | 415180.2331 |
| morning | mainNS | 409 | 2454 | 15.005 | 6.031 | 20 | B | 418081.4633 |
| morning | shortCycle | 407 | 2442 | 12.394 | 4.199 | 18 | B | 414506.2929 |
| noon | balance | 370 | 2220 | 14.102 | 5.4 | 17 | B | 376893.2506 |
| noon | mainNS | 378 | 2268 | 18.384 | 7.339 | 29 | B | 386915.3441 |
| noon | shortCycle | 377 | 2262 | 10.499 | 3.103 | 13 | B | 382616.3632 |
| evening | balance | 371 | 2226 | 14.86 | 5.488 | 29 | B | 379364.3119 |
| evening | mainNS | 382 | 2292 | 23.152 | 9.332 | 34 | C | 393610.6445 |
| evening | shortCycle | 383 | 2298 | 13.394 | 4.373 | 18 | B | 390864.3487 |

**是 / 否**：9 行逐字段一致且 digest 可复算 → 是。

### Q4 · 配时方案周期配平与语义合理性

- **判定**：三套方案满足 `C = gNS + yellow + allRed + gEW + yellow + allRed`（balance 36+3+1+36+3+1 = 80；
  mainNS 56+3+1+32+3+1 = 96；shortCycle 27+3+1+25+3+1 = 60），`gNS, gEW ≥ 15`、`yellow = 3`、`allRed ∈ [1,3]`、`offset ∈ [0, C)`；
  三场景到达率体现主次关系（morning 南北 920/900 vs 东西 380/420；noon 四向 580–620；evening 东西 880/900 vs 南北 400/420）；
  场景 `seed` 互不相同、`tEnd` 统一 600 s；服务水平边界与 `rules.md` 第 7 节一致（A <10 … F ≥80）。
- **验证**：`node verify.mjs` 的 `scenarios / plans / vehicles` 结构项与周期公式项。**是 / 否**：全部成立 → 是。

---

## 判定汇总

14 条全部为「是」→ 参考成品可按「可交付水准」验收；任一条为「否」即退回，附上该条的验证输出（`verify.mjs` 的 FAIL 行或 `e2e_cdp.mjs` 的 FAIL 行）作为整改依据。
