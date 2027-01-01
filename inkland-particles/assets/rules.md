# 规则与公式 · 墨岭 · 粒子山水台

本文档列出所有可复算的公式与规则。`inkland/app.js` 顶部的纯函数引擎按本文实现，`assets/worked.json` 中的每个数值都可由这些函数复算（数值保留 6 位小数，容差 1e-4）。

## 1. 坐标系与单位

- 右手系：**+X 向右、+Y 向上、+Z 朝向观众**；相机默认位于 +Z 一侧看向 −Z。
- 逻辑画布 `1440 × 900`（16:10）；显示时等比缩放并乘 `devicePixelRatio`（上限 2）。
- 世界单位：1 = 画心到默认相机距离的 1/26；所有形态目标点位于 `|x| ≤ 13、|y| ≤ 10、|z| ≤ 6` 范围内。

## 2. 确定性 PRNG（mulberry32）

```
mulberry32(seed):
  a = seed >>> 0
  next():
    a = (a + 0x6D2B79F5) >>> 0
    t = a
    t = imul(t ^ (t >>> 15), t | 1)
    t = t ^ (t + imul(t ^ (t >>> 7), t | 61))
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296

rngFor(shapeId, index):
  seed = hashStr(shapeId) ^ imul(index + 1, 2654435761) ^ 17      （FNV-1a 32 位哈希）
```

所有随机量都由 `rngFor(形态, 粒子编号)` 现场生成，同一编号永远得到同一串随机数。

## 3. 四形态生成器（目标点）

每个形态由 `params` 驱动，生成器按顺序消耗该粒子的随机数：

- **ridge 远山叠嶂**
  ```
  layer = floor(r1 × layers)
  x     = −12 + 24 × r2
  h(x)  = max_k( peak_k.y × exp(−((x − peak_k.x) / peak_k.w)²) )      // 该层峰位高斯叠加
  y     = baseY + h(x) × r3^0.55 + layerLift[layer]
  z     = layerZ[layer] + (r4 − 0.5) × 0.9
  ```
- **fall 飞瀑流泉**：`r1 < sprayRatio` 时落到潭口环形水雾 `x = cos(θ)·ρ, z = sin(θ)·ρ·0.6, y = sprayY + (r−0.5)·1.2 − ρ·0.12`，`θ = 2π·r2, ρ = sprayR·√r3`；否则 `t = r1`，`y = top − (top − bottom)·t`，`x = (r2 − 0.5)·2·width·(0.35 + 1.1t)`，`z = (r3 − 0.5)·0.9`。
- **plum 墨梅疏影**：`r1 < blossomRatio` 时落在五瓣梅花上（选一朵花心 `blossoms[k]`，`angle = 花瓣号 × 72° + (r−0.5)·0.5`，`rad = blossomRadius·(0.35 + 0.65r)`）；否则沿折线 `branch` 按段长等概率取点，再加 `thickness·r` 的横向抖动。
- **drift 云气散锋**：`band = floor(r1 × bands)`，`x = (r2·2 − 1)·xSpread`，`y = bandY[band] + sin(x·waveFreq + band·1.3)·waveAmp + (r3 − 0.5)·1.6`，`z = (r4 − 0.5)·2·zSpread + sin(x·0.2)·0.6`。

目标点按 `(shapeId, count)` 缓存；`shapeTarget(shapeId, index, count, scenes)` 直接返回缓存里的第 index 个点。

## 4. 墨色分档（与 toneMix 误差 ≤ 1 颗）

```
stride = 7919（与 6000 / 12000 / 20000 / 240 都互素，保证 i ↦ (i·stride mod count) 是双射）
rank   = (i × stride) mod count
u      = (rank + 0.5) / count
tone   = 第一个满足 u < 累计占比（按 toneOrder：jiao, nong, zhong, dan, qing, zhu）的档
```

由于 `rank` 是 `0…count−1` 的排列，`u` 是均匀落在 `[0,1)` 的等距格点，因此每档计数 = `toneMix[tone] × count` 四舍五入的结果，误差 ≤ 1 颗（N = 600 时实测误差 0）。

## 5. 流场与指针力

```
flowAt(x, y, z, t, flowAmp):
  fx = sin(y·0.35 + t·0.7)·cos(z·0.27 − t·0.4)
  fy = sin(x·0.21 − t·0.5)·cos(y·0.42 + t·0.3)·0.6
  fz = cos(x·0.24 + t·0.6)·sin(z·0.33 + t·0.25)
  return [fx, fy, fz] × flowAmp

pointerForce(p, pointer):   // pointer = {x, y, z, radius R, strength S, mode}
  d = |pointer.pos − p|
  d ≥ R 或 R ≤ 0 或 d < 1e-9  →  [0, 0, 0]
  w = 1 − d / R
  f = S · w²
  mode = "attract"（聚墨）→  f · (pointer.pos − p) / d
  mode = "repel"（飞白）  → −f · (pointer.pos − p) / d
```

半径 R 为世界单位，屏幕上的指针位置按第 7 节反算到 z = 0 平面。

## 6. 固定步长积分（一步）

```
dt = 1/60, k = stiffness = 6.5, c = damping = 2.6, flowAmp = 流场滑杆 × 节拍 flow
for 每个粒子 i:
    F = k · (target_i − p_i) − c · v_i + flowAt(p_i, sim.t, flowAmp) + pointerForce(p_i, pointer)
    v_i ← v_i + F · dt
    p_i ← p_i + v_i · dt
sim.t ← sim.t + dt,  sim.steps ← sim.steps + 1
```

初始化：`p_i = target_i + (rand − 0.5)·2·0.35`，`v_i = 0`，`sim.t = 0`。每帧用 `requestAnimationFrame` 的时间戳累积，最多补 2 步（`maxSubSteps`）。

## 7. 相机、透视与屏幕投影

```
orbitCamera({yaw, pitch, dist, target = [0,0,0]}):
  yawR = yaw·π/180, pitchR = pitch·π/180
  eye  = target + dist · [ cos(pitchR)·sin(yawR), sin(pitchR), cos(pitchR)·cos(yawR) ]
  up   = [0, 1, 0]，fov = 45°，near = 0.1，far = 200
```

- yaw = 0 → 相机在 +Z 轴上正对画面（看向 −Z）；yaw 增大表示相机绕 +Y 逆时针公转。
- `perspective(fov, aspect, near, far)`：`f = 1 / tan(fov·π/360)`，`m[0] = f/aspect`，`m[5] = f`，`m[10] = (far+near)/(near−far)`，`m[11] = −1`，`m[14] = 2·far·near/(near−far)`（列主序）。
- `lookAt(eye, target, up)`：`z = normalize(eye − target)`，`x = normalize(up × z)`，`y = z × x`，最后一列平移取 `−x·eye, −y·eye, −z·eye`。

世界点 → 屏幕：

```
VP   = P · V（列主序）
clip = VP · [wx, wy, wz, 1]ᵀ = [cx, cy, cz, cw]ᵀ
cw ≤ near → 不可见，sx = sy = 0
否则 ndc = clip / cw
     sx = (ndc.x × 0.5 + 0.5) × width
     sy = (0.5 − ndc.y × 0.5) × height
     depth = cw
     visible = (ndc.z ∈ [−1, 1]) ∧ (sx ∈ [0, width]) ∧ (sy ∈ [0, height])
```

### 鼠标 → 世界（z = 0 平面，交互用）

```
f = normalize(target − eye),  r = normalize(f × up),  u = r × f
tanHalf = tan(fov / 2)
dir = normalize(f + r·ndcX·tanHalf·aspect + u·ndcY·tanHalf)
s = −eye.z / dir.z        // 若 s < 0 则无交点
world = eye + dir · s
```

### 点精灵大小

```
focal     = canvasHeight / (2 · tan(fov / 2))          // 900 高、45° → 1086.3961
pointSize = clamp( toneSize × focal / depth, 1, 64 )    // 帧缓冲像素
```

`toneSize` 取 `scenes.json` 的 `toneStyle`（焦 0.24 → 清 0.08，朱砂 0.15；单位与世界坐标一致）。例：焦墨 0.24、depth = 26、帧缓冲高 603（focal ≈ 727.8）→ 0.24 × 727.8 / 26 ≈ 6.7 px；清墨 0.08 约 2.2 px。

## 8. 摘要（digest）定义

对 `count` 个粒子（单位质量）：

```
centroid = (1/n) Σ p_i
Ixx = Σ (y'² + z'²),  Iyy = Σ (x'² + z'²),  Izz = Σ (x'² + y'²)      // 相对质心
Ixy = −Σ x'y',  Ixz = −Σ x'z',  Iyz = −Σ y'z'
speedSum = Σ |v_i|
checksum = Σ_j p[j] · (j + 1)                                          // j 为 p 数组下标
```

## 9. 展演序列插值

`sequence.beats` 9 个节拍（0, 8, …, 64 秒），`duration = 72`。

```
t' = clamp(t, 0, 72)
idx = 最大的 i 使 beats[i].t ≤ t'；shape / palette 取 beats[idx]
若 idx 为最后一拍 → 相机取最后一拍，progress = 1, eased = 1, done = true
否则：
  u = (t' − beats[idx].t) / (beats[idx+1].t − beats[idx].t)
  e = easeValue(u) = u² (3 − 2u)                // smoothstep
  yaw/pitch/dist/flow = lerp(beats[idx], beats[idx+1], e)
  progress = u, eased = e, done = false
```

## 10. 手算样例

### 样例 A · 指针力（`pointerForce`）

1. 粒子 `[2, 0, 0]`，笔触在原点 `R = 4`、`S = 2`、`attract`：`d = 2`，`w = 1 − 2/4 = 0.5`，`f = 2 × 0.25 = 0.5`，方向 `(0 − 2, 0, 0)/2 = (−1, 0, 0)` → **F = [−0.5, 0, 0]**。
2. 同上但 `repel` → **F = [0.5, 0, 0]**。
3. 粒子 `[4, 0, 0]`（`d = R`）→ `w = 0` → **F = [0, 0, 0]**；粒子 `[6, 0, 0]`（`d > R`）→ **F = [0, 0, 0]**；粒子 `[0, 0, 0]`（`d = 0`）→ **F = [0, 0, 0]**。
4. 粒子 `[1.2, 0, 0.684]`，`R = 4, S = 1.8`：`d = √(1.2² + 0.684²) = 1.38125`，`w = 1 − 1.38125/4 = 0.65469`，`f = 1.8 × 0.65469² = 0.77151`，方向 `−p/d = (−0.86879, 0, −0.49520)` → **F = [−0.670268, 0, −0.382053]**。

### 样例 B · 单步更新（ridge 第 0 颗，N = 240，无指针，flowAmp = 0.6，t = 0）

- 初始 `p = [11.442327, −1.946170, −3.462491]`，目标 `tgt = [11.610762, −1.863544, −3.322188]`，`v = 0`。
- 流场：`flowAt = [−0.224393, 0.165831, 0.503713]`。
- 合力 `F = 6.5·(tgt − p) + flow = [0.870434, 0.702900, 1.415682]`。
- `v' = F · dt = [0.014507, 0.011715, 0.023595]`。
- `p' = p + v' · dt = [11.442569, −1.945975, −3.462098]`。
- 该步全体的 `speedSum = 9.036252`（240 颗各贡献 `|v'|`）。

### 样例 C · 投影（t = 0 的相机，1440×900）

- 相机 `yaw 18°、pitch 14°、dist 26`：`eye = [8.671, 6.309, 23.345]`（保留 3 位）。
- 世界原点 `[0, 0, 0]` → **sx = 720, sy = 450, depth = 26, visible = true**（画面正中）。
- `[−10, −2, 0]` → `sx = 369.543354, sy = 493.961518, depth = 29.482222, visible = true`。
- `[8, 6, 0]` → `sx = 1093.177429, sy = 193.788762, depth = 22.149766, visible = true`。
- `[0, 2, 60]`（在相机背后，depth ≤ near）→ `sx = 0, sy = 0, visible = false`；`[90, 10, 0]`、`[0, −30, 0]` 落在画面外 → `visible = false`。

### 样例 D · 节拍插值（`timelineAt(sequence, 12)`）

- 所在节拍 idx = 1（t = 8，yaw 42 / pitch 18 / dist 26，flow 0.8），下一拍 idx = 2（t = 16，yaw −20 / pitch 10 / dist 27，flow 1.0）。
- `u = (12 − 8) / (16 − 8) = 0.5`，`eased = 0.5² × (3 − 1) = 0.5`。
- `yaw = 42 + (−20 − 42) × 0.5 = 11`，`pitch = 18 + (10 − 18) × 0.5 = 14`，`dist = 26 + (27 − 26) × 0.5 = 26.5`，`flow = 0.8 + (1.0 − 0.8) × 0.5 = 0.9`。
- 结果：`{beatIndex: 1, shape: "ridge", palette: "mo", camera: {yaw: 11, pitch: 14, dist: 26.5}, flow: 0.9, progress: 0.5, eased: 0.5, done: false}`。

### 样例 E · digest（ridge N = 240，未推进）

- `centroid = [−0.116709, 0.317263, 0.738755]`，`speedSum = 0`，`checksum = 94869.536873`。
- `Ixx = 3432.881311, Iyy = 14081.919932, Izz = 12593.932682, Ixy = −175.946244, Ixz = 331.543898, Iyz = −876.340844`。
- 第 60 步 `speedSum = 54.936286`，第 120 步 `speedSum = 21.278131`（弹簧收敛中，速度逐段衰减）。
