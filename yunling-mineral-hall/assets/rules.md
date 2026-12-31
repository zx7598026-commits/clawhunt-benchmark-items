# 规则与公式 · 云岭矿物馆 3D 展厅

本文档列出所有可复算的公式与规则。`showcase/app.js` 顶部的纯函数引擎按本文实现，`assets/worked.json` 中的每个数值都可由这些函数复算（容差 1e-3）。

## 1. 坐标系与单位

- 右手系：**+X 向右，+Y 向上，−Z 为 yaw = 0 时的正前方**；单位 1 = 1 米。
- 相机位置 `pos = [x, y, z]`，眼高固定 `y = 1.65`；朝向用 `yaw`（偏航，度）与 `pitch`（俯仰，度，上为正）表示。
- 逻辑画布 `1440 × 900`（宽高比 1.6），显示时等比缩放并乘 `devicePixelRatio`。

## 2. 相机基向量

```
yawRad   = yaw × π / 180
pitchRad = pitch × π / 180

forward = [ sin(yawRad)·cos(pitchRad),  sin(pitchRad),  −cos(yawRad)·cos(pitchRad) ]
right   = [ cos(yawRad),                0,               sin(yawRad)               ]
target  = pos + forward
```

- yaw = 0 → 正前方 −Z；yaw = 90 → 正前方 +X。
- pitch 夹取在 `[−32°, +32°]`（见 `hall.json` 的 `movement.pitchMin / pitchMax`）。

### lookAt（视图矩阵，列主序 4×4）

```
zAxis = normalize(eye − target)
xAxis = normalize(cross(up, zAxis))      // up = [0, 1, 0]
yAxis = cross(zAxis, xAxis)

V = [ xAxis.x  yAxis.x  zAxis.x  0
      xAxis.y  yAxis.y  zAxis.y  0
      xAxis.z  yAxis.z  zAxis.z  0
      −dot(xAxis, eye)  −dot(yAxis, eye)  −dot(zAxis, eye)  1 ]   // 按列主序写入
```

### perspective（投影矩阵，fov 为竖直视场角，单位度）

```
f = 1 / tan(fovDeg × π / 360)          // fov = 60° → f = 1.732051
P = [ f/aspect  0  0                              0
      0         f  0                              0
      0         0  (far+near)/(near−far)          −1
      0         0  2·far·near/(near−far)          0 ]            // 列主序
```

取 `fov = 60°`、`aspect = 1440/900 = 1.6`、`near = 0.1`、`far = 80`，则
`P[0] = 1.082532`，`P[5] = 1.732051`，`P[10] = −1.002503`，`P[11] = −1`，`P[14] = −0.200250`。

## 3. 世界点 → 屏幕像素

```
VP    = P · V                                   // 列主序矩阵乘
clip  = VP · [wx, wy, wz, 1]ᵀ = [cx, cy, cz, cw]ᵀ
若 cw ≤ near：不可见，sx = sy = 0
否则：
  ndc.x = cx / cw,  ndc.y = cy / cw,  ndc.z = cz / cw
  sx    = (ndc.x × 0.5 + 0.5) × width
  sy    = (0.5 − ndc.y × 0.5) × height
  depth = cw                                    // 沿视线方向的深度（米）
  visible = (ndc.z ∈ [−1, 1]) ∧ (0 ≤ sx ≤ width) ∧ (0 ≤ sy ≤ height)
```

- 相机背后：`cw ≤ near` → `visible = false`。
- 视野外：投影点落在画布外 → `visible = false`。
- 所有输出保留 4 位小数（`round4`）。

## 4. 拾取（屏幕点 → 展品）

```
候选 = 所有 visible = true 的投影点
d_i  = √((sx_i − px)² + (sy_i − py)²)
若存在 d_i ≤ threshold（44 px，见 hall.json 的 pick.threshold）：
    返回 d_i 最小的展品 id
否则返回 null（点击空白处，关闭资料卡）
```

## 5. 导览相机插值（tourCameraAt）

`hall.json` 的 `tour.waypoints` 有 8 个路点，`duration = 28.0` 秒。

```
t' = clamp(t, 0, 28)
若 t' ≤ wp[0].t → 取 wp[0]；若 t' ≥ wp[last].t → 取 wp[last]
否则找到满足 wp[i].t ≤ t' ≤ wp[i+1].t 的段 i：
  u        = (t' − wp[i].t) / (wp[i+1].t − wp[i].t)
  eased    = easeValue(u) = u² · (3 − 2u)          // smoothstep
  pos      = wp[i].pos + (wp[i+1].pos − wp[i].pos) · eased      // 三分量分别线性插值
  yaw      = wp[i].yaw + (wp[i+1].yaw − wp[i].yaw) · eased
  pitch    = wp[i].pitch + (wp[i+1].pitch − wp[i].pitch) · eased
  segment  = i,  u = round4(u),  eased = round4(eased)
```

播到 `t' = 28.0` 停住并给出重播入口；`prefers-reduced-motion` 时不做自动推进（按钮禁用并说明）。

## 6. 移动与碰撞夹取

- 每帧位移 `dist = speed × dt`，`speed = 3.6 m/s`，样例固定步长 `dt = 0.1 s`（每步 0.36 m）。
- 方向（忽略 pitch）：

```
fwd   = [ sin(yawRad), 0, −cos(yawRad) ]      // 前 forward = 1，后 = −1
right = [ cos(yawRad), 0,  sin(yawRad) ]      // 右 strafe = 1，左 = −1
v     = normalize(fwd·forward + right·strafe)
next  = pos + v · dist
pos'  = clampToWalkable(next, areas, margin = 0.45)
```

### clampToWalkable（可行走区域 = 3 个展厅 + 2 条走廊）

- 展厅：对四条边各内缩 `margin = 0.45`（x ∈ [xMin+0.45, xMax−0.45]，z ∈ [zMin+0.45, zMax−0.45]）。
- 走廊：用 `walkBounds`，**x 方向不内缩**（`openX = true`，便于从门洞穿行），z 方向仍内缩 0.45 → z ∈ [−1.05, 1.05]。
- 若点在任一区域内 → 原样返回；否则对每个区域做逐轴夹取，取「到原点位移最小」的那个夹取结果。
- 单矩形版本 `clampToHall(pos, bounds, margin)` 四边都内缩，用于独立单元测试。

## 7. 灯光模式（day / night）

| 参数 | 日光 day | 夜展 night |
| --- | --- | --- |
| 环境光颜色 ambient | [0.62, 0.65, 0.72] | [0.30, 0.34, 0.54] |
| 环境光系数 ambientK | 0.55 | 0.50 |
| 方向光方向 dir | [0.35, 0.90, 0.25] | [−0.25, 0.85, 0.35] |
| 方向光颜色 dirColor | [1.00, 0.96, 0.86] | [0.95, 0.72, 0.42] |
| 方向光系数 dirK | 0.85 | 0.55 |
| 高光系数 specK | 0.45 | 0.85 |
| 高光指数 specPower | 24 | 48 |
| 展品点光系数 lampK | 0.0 | 0.95 |
| 清屏色 bg | [0.07, 0.09, 0.14] | [0.03, 0.04, 0.09] |

着色（片元，Blinn-Phong）：

```
颜色 = base · (ambient · ambientK + dirColor · dirK · max(N·L, 0))
     + dirColor · specK · pow(max(N·H, 0), specPower)
     + lampK · lampColor · max(N·Lp, 0) / (1 + 0.08 · dist²)      // 展品局部点光，仅夜展亮起
H = normalize(L + V)        // V 为片元到相机的单位向量
```

## 8. 边界规则

- 展厅/走廊边界：位置被夹在可行走区域内，永不穿墙；进入门洞时沿走廊 `z ∈ [−1.05, 1.05]` 通过。
- 导览 `t = 0` 取第一个路点；`t = 28.0` 取最后一个路点；`t` 超过总时长按 28.0 处理。
- 拾取 `threshold = 44 px`；恰好等于 44 也算命中（`d ≤ threshold`）。
- 点击空白处（`pickExhibit` 返回 `null`）→ 关闭资料卡。
- 时间格式化 `formatTourTime(t)`：`mm:ss.d`，十分位向下取整（`00:07.25 → 00:07.2`）。

## 9. 手算样例

### 样例 A：导览插值 `tourCameraAt(2.5)`

- 所在段：`wp[0]`（t=0，pos [−10.5, 1.65, 0]，yaw 90，pitch −4）到 `wp[1]`（t=4，pos [−6.5, 1.65, −1.2]，yaw 72，pitch −6）。
- `u = (2.5 − 0) / (4 − 0) = 0.625`
- `eased = 0.625² × (3 − 2×0.625) = 0.390625 × 1.75 = 0.683594`
- `x = −10.5 + (−6.5 − (−10.5)) × 0.683594 = −10.5 + 2.734376 = −7.7656`
- `z = 0 + (−1.2 − 0) × 0.683594 = −0.8203`
- `yaw = 90 + (72 − 90) × 0.683594 = 77.6953`
- `pitch = −4 + (−6 − (−4)) × 0.683594 = −5.3672`
- 结果：`pos = [−7.7656, 1.65, −0.8203]`，`yaw = 77.6953`，`pitch = −5.3672`，`segment = 0`，`u = 0.625`，`eased = 0.6836`（与 worked.json 一致）。

### 样例 B：投影 `e03` 锚点（相机 t=0，画布 1440×900）

- 相机：`pos = [−10.5, 1.65, 0]`，`yaw = 90`，`pitch = −4` → `forward = [0.995876, −0.069756, −0.060029]`，`target = pos + forward`。
- 世界点：`e03.anchor = [−5.5, 2.3, −4.4]`。
- `clip = [ −4.763140, 1.727199, 4.754599, 4.942478 ]` → `ndc = [−0.963715, 0.349460, 0.961987]`。
- `sx = (−0.963715 × 0.5 + 0.5) × 1440 = 26.1253`
- `sy = (0.5 − 0.349460 × 0.5) × 900 = 292.7429`
- `depth = 4.9425`，`ndc.z = 0.962 ∈ [−1, 1]`，落在画布内 → `visible = true`。
- 与 `worked.json` 的 `projections[t=0]` 中 e03 一致；同一状态下 e04 落在 `sx = 1413.8747`，e01/e02 在相机身后或画外 → `visible = false`。

### 样例 C：拾取与空白

- 相机 t=0：点 `(26.1253, 292.7429)` → 到 e03 的 `d = 0` → 返回 `e03`。
- 点 `(56.1253, 304.7429)` → `d = √(30² + 12²) = 32.311 ≤ 44` → 仍返回 `e03`。
- 点 `(720, 363.5879)`（e05 与 e06 锚点中点）→ 到最近锚点的距离约 215 px > 44 → 返回 `null`（空白，关闭资料卡）。

### 样例 D：移动与撞墙（`moveStep`，dt = 0.1，speed = 3.6，margin = 0.45）

- 起点 `[−4.0, 1.65, 4.5]`，`yaw = 90`（正前方 +X），`forward = 1`，每步 +0.36 m。
- 序厅 `h1.bounds.xMax = −3.0`，内缩后 `x ≤ −3.45`；`z = 4.5` 不在走廊 z 范围内，不能穿门洞。
- 第 1 步：`x = −3.64`（在范围内）；第 2 步：`x = −3.28 → 夹到 −3.45`；之后每步都停在 `−3.45`。
- 10 步后终点 `[−3.45, 1.65, 4.5]`（worked.json 的 `moves[0]`）。
- 对照：起点 `[−6.0, 1.65, 0.0]` 沿 z=0 直走 40 步（14.4 m）→ 穿过走廊 c12 进入晶洞厅，终点 `[8.4, 1.65, 0.0]`（`moves[1]`；走廊 x 方向不内缩，40 步 14.4 m 无夹取损失）。
