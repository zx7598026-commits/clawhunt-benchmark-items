# 计算规则与手算样例（rules.md）

> 本文件是《潮汐大道 · 信号交叉口车流仿真台》的**复算依据**：`site/app.js` 顶部的纯函数与本文档逐条对应，
> `assets/worked.json` 中的每一条期望值都可以用 `node verify.mjs` 现场复算。
> 全部参数见 `assets/vehicles.json`（下文简写为 `VEH`），场景见 `assets/scenarios.json`，配时方案见 `assets/plans.json`。
> 所有素材为虚构评审演示内容（云栖市市政交通研究所），不含任何真实数据。

---

## 1. 全局参数（来自 vehicles.json）

| 符号 | 含义 | 值 |
| --- | --- | --- |
| `halfWidth` | 道路半宽（正交双向各 2 车道） | 7 m |
| `lane.width` | 单车道宽 | 3.5 m |
| `lane.count` | 每进口道车道数（仅直行） | 2 |
| `stopLineDist` | 停止线到路口中心的距离 | 7 m（= halfWidth） |
| `L_in` | 进口道长度（从停止线向上游量） | 220 m |
| `exitDist` | 越过停止线后继续直行多远移除 | 25 m |
| `crosswalkWidth` | 斑马线宽（示意用） | 3 m |
| `vehicle.length` / `vehicle.width` | 车长 / 车宽 | 4.6 m / 1.9 m |
| `idm` | `v0, A, B, T, s0, delta` | 13.9 m/s, 1.5 m/s², 2.0 m/s², 1.2 s, 2.0 m, 4 |
| `queue.vQ` / `queue.Q_len` | 排队速度阈值 / 排队检测区长度 | 0.5 m/s / 60 m |
| `sim.dt` | 仿真步长 | 0.2 s |
| `sim.tEnd` | 仿真总时长 | 600 s |
| `sim.sampleEvery` | 时序图采样间隔（仿真秒） | 5 s（= 25 步；每 25 步向 `sim.history` 追加一点） |
| `sim.aMin` | 加速度下限 | −6 m/s² |
| `sim.freeFlowTravel` | `L_in / v0` | 15.827 s（220 / 13.9） |

`idm` 中的 `delta` 即 IDM 的加速度指数 δ。

---

## 2. 坐标系与弧长坐标

- **世界坐标**：单位米，路口中心为原点 `(0, 0)`；**x 轴向东为正，y 轴向南为正**（屏幕坐标同向，Canvas 无需翻转 y）。
- **进口道**：`N`（北进口，车自北向南行驶）、`S`、`E`、`W`，车道 `lane ∈ {0, 1}`。
- **车辆弧长坐标 `p`**：车**头**距本进口道停止线的**剩余距离**（m）。`p > 0` 表示尚未到达停止线，`p ≤ 0` 表示已通过停止线。
- 车道横向偏移 `off(lane) = 1.75 + 3.5 · lane`（即 1.75 m 或 5.25 m）。
- 世界坐标映射（`site/app.js` 的 `worldPos` 与浏览器端绘制一致）：

| 进口道 | 世界 x | 世界 y |
| --- | --- | --- |
| N | `−off(lane)` | `−(7 + p)` |
| S | `+off(lane)` | `+(7 + p)` |
| E | `+(7 + p)` | `+off(lane)` |
| W | `−(7 + p)` | `−off(lane)` |

- **屏幕映射**：`sx = 480 + x · 2.6`，`sy = 320 + y · 2.6`（逻辑画布 960×640，比例 2.6 px/m，停止线前约 123 m 在画内）。

---

## 3. 信号相位函数 `signalAt(plan, t)`

先把绝对仿真时刻折叠到周期内：

```
τ = ((t − offset) mod C + C) mod C        // 数学取模，结果落在 [0, C)
```

`plan` 满足 **C = gNS + yellow + allRed + gEW + yellow + allRed**（见 plans.json，三套方案均已配平）。

按顺序判断 τ 落在哪一段（返回 `{phase, light, remaining, tau, cycle}`）：

| τ 区间 | phase | light | remaining |
| --- | --- | --- | --- |
| `[0, gNS)` | `"NS"` | `"green"` | `gNS − τ` |
| `[gNS, gNS + yellow)` | `"NS"` | `"yellow"` | `gNS + yellow − τ` |
| `[gNS + yellow, gNS + yellow + allRed)` | `"ALL_RED"` | `"red"` | `gNS + yellow + allRed − τ` |
| `[gNS + yellow + allRed, + gEW)` | `"EW"` | `"green"` | `gNS + 2·yellow + allRed + gEW − τ` |
| 下一段 `+ yellow` | `"EW"` | `"yellow"` | 段末 − τ |
| 最后一段 `+ allRed` | `"ALL_RED"` | `"red"` | `C − τ` |

**灯色对进口道的可见性** `lightFor(state, approach)`：`N`、`S` 属 NS 组，仅当 `state.phase === "NS"` 时取 `state.light`；
`E`、`W` 属 EW 组，仅当 `state.phase === "EW"` 时取 `state.light`；其余情况一律为 `"red"`（全红清空阶段四向皆红）。

三套方案的周期结构（vehicles/plans 数据）：

| 方案 | C | gNS | yellow | allRed | gEW | yellow | allRed | offset | 配平校验 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `balance` 对称配时 | 80 | 36 | 3 | 1 | 36 | 3 | 1 | 0 | 36+3+1+36+3+1 = 80 ✔ |
| `mainNS` 南北主路优先 | 96 | 56 | 3 | 1 | 32 | 3 | 1 | 10 | 56+3+1+32+3+1 = 96 ✔ |
| `shortCycle` 短周期 | 60 | 27 | 3 | 1 | 25 | 3 | 1 | 5 | 27+3+1+25+3+1 = 60 ✔ |

### 手算样例 ④ · `signalAt` 在 4 个时刻（每方案 4 个，共 12 条，全部在 worked.json 的 signalSamples 中）

**balance（C=80, gNS=36, yellow=3, allRed=1, gEW=36, offset=0）**

- `t = 0` → τ = 0 → NS 绿段首 → `{phase:"NS", light:"green", remaining:36}`
- `t = 50` → τ = 50；50 ≥ 36+3+1 = 40 且 50 < 40 + 36 = 76 → EW 绿段 → `{phase:"EW", light:"green", remaining:76 − 50 = 26}`
- `t = 100` → τ = 100 mod 80 = 20 → NS 绿 → `remaining = 36 − 20 = 16`
- `t = 300` → τ = 300 mod 80 = 60 → EW 绿 → `remaining = 76 − 60 = 16`

**mainNS（C=96, gNS=56, yellow=3, allRed=1, gEW=32, offset=10）**

- `t = 0` → τ = (0 − 10) mod 96 = 86；56+3+1 = 60，60+32 = 92，86 ∈ [60, 92) → EW 绿 → `remaining = 92 − 86 = 6`
- `t = 50` → τ = 40 ∈ [0, 56) → NS 绿 → `remaining = 56 − 40 = 16`
- `t = 100` → τ = 90 ∈ [60, 92) → EW 绿 → `remaining = 92 − 90 = 2`
- `t = 300` → τ = 290 mod 96 = 290 − 3×96 = 2 → NS 绿 → `remaining = 56 − 2 = 54`

**shortCycle（C=60, gNS=27, yellow=3, allRed=1, gEW=25, offset=5）**

- `t = 0` → τ = (0 − 5) mod 60 = 55；27+3+1 = 31，31+25 = 56，55 ∈ [31, 56) → EW 绿 → `remaining = 56 − 55 = 1`
- `t = 50` → τ = 45 ∈ [31, 56) → EW 绿 → `remaining = 56 − 45 = 11`
- `t = 100` → τ = 95 mod 60 = 35 → EW 绿 → `remaining = 56 − 35 = 21`
- `t = 300` → τ = 295 mod 60 = 55 → EW 绿 → `remaining = 1`

---

## 4. 到达表 `arrivalTable(scenario, approach)`

确定性伪随机：每个进口道用独立的 `mulberry32(seed + 101 · approachIndex)`，`approachIndex` 取 `N=0, S=1, E=2, W=3`。

```
u  ← mulberry32 下一个 [0,1) 均匀数
gap = −ln(1 − u) / λ,   λ = rate / 3600   （辆/秒）
t   ← t + gap        （t 初值 0）
lane ← 再抽一个 u'：u' < 0.5 → 0，否则 1
id   ← 进口道字母 + 递增序号（N1、N2、…）
```

- 只保留 `t ≤ tEnd` 的到达；`t` 用 `round3` 保留 3 位小数；不同进口道的表互相独立。
- 例（morning, N, rate = 920 辆/时 → λ = 0.25556 辆/秒）：`seed = 20260101 + 0 = 20260101`，第一个 `u = 0.2559139896…`，
  `gap = −ln(1 − 0.2559139896) / 0.255555… = 0.29568 / 0.255556 = 1.1567 s` → 首车 `t = 1.157, lane = 1, id = "N1"`。
- 600 s 内的到达总数（worked.json `arrivalSamples.totals`）：morning `N 158 / S 135 / E 65 / W 64`。

---

## 5. IDM 跟驰加速度 `idmAccel(input, idm, aMin)`

输入 `{v, vLead, gap, hasLead, signalRed, p}`：
`v` 本车速度（m/s），`vLead` 前车速度，`gap` 前车**车尾**到本车**车头**的净距（m，已扣除车长），
`hasLead` 是否有前车约束，`signalRed` 本轮是否受红灯 / 黄灯停止线约束，`p` 车头距停止线剩余距离。

```
dv   = v − vLead
s*   = s0 + max(0, v·T + v·dv / (2·√(A·B)))                      // 期望跟驰间距
free = A · [1 − (v / v0)^delta]                                   // 自由流项
int  = hasLead   ? A · (s* / max(gap, 0.5))²            : 0       // 跟驰交互项
stop = signalRed ? A · (sStop* / max(p, 0.5))²          : 0       // 停止线约束项
       sStop* = s0 + max(0, v·T + v·v / (2·√(A·B)))               // 同 s* 但 dv := v
a    = clamp(free − int − stop, aMin, A)                          // aMin = −6
```

- **无前车**：`hasLead = false` → 交互项为 0。
- **只受停止线约束**：`signalRed = true` 时把停止线视为 `v = 0` 的静止前车，间距取 `p`（**不是 `p − l`**：
  停止线约束的是**车头**越线的瞬间，故净距 = 车头到停止线的距离 `p`）。
- **已越线（p ≤ 0）**：红灯不再约束（`stop = 0`）。
- `max(·, 0.5)` 防止除零；`gap = (v.p − lead.p) − vehicle.length`（前车位置也是车头坐标，净距需扣掉前车车长）。

### 手算样例 ① · 自由流 IDM

`v = 10, hasLead = false, signalRed = false`（v0=13.9, A=1.5, delta=4）：

```
(v/v0) = 10/13.9 = 0.7194245
(v/v0)^4 = 0.7194245⁴ = 0.2678799
free = 1.5 × (1 − 0.2678799) = 1.5 × 0.7321201 = 1.09818
a = 1.09818 − 0 − 0 = **1.0982** m/s²      ✔（worked.json 第 1 条）
```

补充：`v = v0 = 13.9` → `free = 1.5 × (1 − 1) = 0` → `a = 0` ✔（第 2 条）。

### 手算样例 ② · 跟驰（前车较慢）

`v = 12, vLead = 8, gap = 20, hasLead = true, signalRed = false, p = 150`：

```
dv = 12 − 8 = 4
2·√(A·B) = 2·√(1.5×2.0) = 2·1.7320508 = 3.4641016
v·T = 12 × 1.2 = 14.4
v·dv/(2√(AB)) = 12 × 4 / 3.4641016 = 48 / 3.4641016 = 13.8564
s* = 2.0 + max(0, 14.4 + 13.8564) = 30.2564
free = 1.5 × (1 − (12/13.9)⁴) = 1.5 × (1 − 0.5554754) = 0.66679
int  = 1.5 × (30.2564 / 20)² = 1.5 × 1.51282² = 1.5 × 2.28862 = 3.43294
a = 0.66679 − 3.43294 = **−2.7662** m/s²   ✔（worked.json 第 3 条）
```

同一状态若净距压到 `gap = 7` → `int = 1.5 × (30.2564/7)² = 28.026`，`a = 0.6668 − 28.026 = −27.359`，被钳制为 **−6** ✔（第 4 条）。

补充（第 5 条）：`v = 12, vLead = 14, gap = 16` → `dv = −2`，`v·dv/(2√(AB)) = −6.9282`，
`s* = 2 + max(0, 14.4 − 6.9282) = 9.4718`，`int = 1.5 × (9.4718/16)² = 0.5257`，`free = 0.6668` → `a = 0.1411`。

### 手算样例 ③ · 红灯停止线约束 + 3 步积分

`v = 10, hasLead = false, signalRed = true, p = 30`：

```
sStop* = s0 + max(0, v·T + v·v/(2√(AB))) = 2.0 + (12.0 + 100/3.4641016)
       = 2.0 + 12.0 + 28.86751 = 42.86751
stop   = 1.5 × (42.86751 / 30)² = 1.5 × 2.04180 = 3.06270
free   = 1.09818
a₀ = 1.09818 − 3.06270 = **−1.9645** m/s²   ✔（worked.json 第 6 条）
```

**半隐式（先速度后位置）欧拉积分，dt = 0.2 s**：

```
v_{k+1} = clamp(v_k + a_k · dt, 0, v0)
p_{k+1} = p_k − v_{k+1} · dt            （位置推进量 = 新速度 × dt，round4）
```

（符号：`p` 为距停止线剩余距离，前进使 `p` 减小。）

| 步 | 步首状态 (p, v) | a (m/s²) | v_{k+1} | p_{k+1} |
| --- | --- | --- | --- | --- |
| 1 | (30, 10) | −1.9645 | 10 − 0.392905 = 9.607095 | 30 − 1.921419 = 28.0786 |
| 2 | (28.0786, 9.607095) | −1.9127 | 9.224562 | 28.0786 − 1.844913 = 26.2337 |
| 3 | (26.2337, 9.224562) | −1.8779 | 8.848992 | 26.2337 − 1.769798 = 24.4639 |

（每步用步首 `p`、`v` 重新调用 `idmAccel`；第 2 步 `sStop* = 2 + (9.6071×1.2 + 9.6071²/3.4641) = 2 + 11.5285 + 26.6394 = 40.1679`，
`stop = 1.5 × (40.1679/28.0786)² = 3.0695`，`free = 1.5×(1−(9.6071/13.9)⁴) = 1.1568` → `a = −1.9127`。）

### 黄灯两难区判定

黄灯期间，`signalRed` 的取值由刹车距离决定：

```
signalRed = (v² / (2·B)) ≤ p        // 能在停止线前停住 → 当作红灯减速；否则继续通过（signalRed = false）
```

`B = 2.0 m/s²`。黄灯是否成立由 `lightFor(signalAt(plan, t), approach) === "yellow"` 且 `p > 0` 判定；
红灯（`"red"`）一律 `signalRed = true`（只要 `p > 0`）。

---

## 6. 一步推进 `stepAll(sim, veh)`（dt = 0.2 s）

顺序：

1. `sim.t += dt`（先推进时刻，`round3`）；`sim.step += 1`。
2. 把该步之前应到达的车辆按到达表生成：对每个进口道，`t ≤ sim.t` 的下一辆未被生成的到达依次入队
   （初始 `p = L_in = 220`，`v = v0`，`tArr = t`，`id` 来自到达表）。同一进口道同车道内按 `p` 降序排成队列。
3. 对每辆车计算约束：前车 = 同进口道同车道中 `p` 比它大的最近一辆（`gap = (v.p − lead.p) − l`，`hasLead`）；
   `signalRed` 按第 5 节的红 / 黄灯规则；调用 `idmAccel` 得 `a`，记录 `v.a = a`。
4. 积分：`v' = clamp(v + a·dt, 0, v0)`，`p' = round4(p − v'·dt)`。
5. 通过判定：`p' ≤ 0` 且此前未通过 → `tPass = sim.t`，`delay = (tPass − tArr) − L_in/v0`，
   `passed += 1`，`delaySum += delay`。
6. 移除：`p' ≤ −exitDist`（−25 m）的车辆从活跃列表删除。
7. 排队统计：`p > 0 且 p ≤ Q_len(60) 且 v < vQ(0.5)` → 计入该进口道队列；`queueTotal = Σ queues`。
8. 采样：每 25 步（= 5 s 仿真时间）向 `sim.history` 追加 `{t, queueTotal, avgDelay}`。

`advanceTo(sim, targetT, veh)`：若 `targetT < sim.t` 先 `resetSim(sim)`（回到 t=0、清空车辆、清 history 与计数），
再按 `dt` 步进到「下一步会超过 `targetT`」为止。因此**拖到任意 t 的结果与从头播放到 t 完全一致**。

`resetSim(sim)` 复用 `createSim(scenario, plan, veh)` 的初始状态（确定性、无时间依赖）。

---

## 7. 排队、延误与服务水平

- **排队车辆**：`p > 0`（尚未越过停止线）且 `p ≤ Q_len = 60`（在检测区内）且 `v < vQ = 0.5 m/s`。
- **延误**：`delay = (tPass − tArr) − L_in / v0`，其中 `tPass − tArr` 是这辆车的实际行程时间，`L_in / v0 = 15.827 s` 是自由流行程时间。
  （任务原文写作「通过时刻 − L_in/v0」，量纲须自洽：通过时刻必须理解为**行程时间** `tPass − tArr`。）
- **未通过车辆**：按当前时刻计已等待延误 `(sim.t − tArr) − L_in/v0`，仅用于车辆检视展示，**不进入**平均值。
- **平均延误** `avgDelay = delaySum / passed`（只对已通过车求均值；`passed = 0` 时记 0）。
- **服务水平** `levelOfService(avgDelaySec)`：

| 等级 | 平均延误区间（s） |
| --- | --- |
| A | `[0, 10)` |
| B | `[10, 20)` |
| C | `[20, 35)` |
| D | `[35, 55)` |
| E | `[55, 80)` |
| F | `[80, +∞)` |

边界归上一档：`< 10` 为 A，`= 10` 为 B。

---

## 8. `metrics(sim)` 与 `digest(sim)`

`metrics(sim)` 返回：

```
{ scenario, plan, t, passed, throughputVph, avgDelay, avgQueue, maxQ, queueTotal,
  queues: {N,S,E,W}, los, spawned, active, phase, light, remaining }
```

- `throughputVph = round3(passed / t × 3600)`（`t = 0` 记 0）。
- `avgDelay = passed ? round3(delaySum / passed) : 0`；`los = levelOfService(avgDelay)`。
- `avgQueue = round3(queueSum / step)`（`step` = 已推进的步数，即 `t / dt`）；`maxQ = maxQueue`。
- `phase / light / remaining` 直接取 `signalAt(plan, sim.t)` 中**当前可见相位**（`lightFor` 只影响车辆，不影响读数）。

`digest(sim)` 返回：

```
{ t, step, spawned, passed, active, sumP, sumV, delaySum, queueSum, maxQueue, checksum }
sumP = round3(Σ v.p)（活跃车）, sumV = round3(Σ v.v)（活跃车）, delaySum = round4(sim.delaySum), queueSum = round4(sim.queueSum),
checksum = round4(未取整的 sumP + 10·未取整的 sumV + 1000·passed + 未取整的 delaySum)
```

`simulate(scenarioId, planId, data)` = `createSim` + `advanceTo(sim, tEnd)` + `metrics`，共 3000 步。

---

## 9. 9 组完整指标（t = 600 s，用于 rubric 定量条与 verify 复算）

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

（`digest` 的完整字段见 `assets/worked.json` 的 `digests` 数组。）

---

## 10. 单进口道微型仿真 `miniTrace(plan, veh)`

用于核对积分与跟驰顺序的最小样例：6 辆车，初始 `p = 60, 50, 40, 30, 20, 10`，`v = 12`，同进口道同车道排队，
`plan = balance`，推进 30 步（6 s），每 5 步（1 s）采样一次 → 7 个采样时刻（step 0/5/10/15/20/25/30）× 6 车 = 42 行，
记录 `{step, t, id, p, v}`。前 6 行与第 5 步的行可在 `worked.json` 的 `miniTrace.rows` 中查到，例如第 5 步 `T1 → p = 51.3598, v = 6.9263`。
