# 渲染规则与公式 · 《雾港夜话》第 7 期〈末班渡轮〉字幕条

本文件定义虚拟时间 `t`（秒，0 ≤ t ≤ 70.0）到画面状态的确定性映射。`site/app.js` 的 `captionsAt(t)`、`frameState(t)`、`overflowInfo(text, style)`、`formatTime(t)`、`easeValue(name, p)` 严格按本文件实现，`assets/worked.json` 为手算样例。

## 1. 字幕激活规则

- 字幕条目 `c` 的激活区间为 **`c.start ≤ t < c.end`**（左闭右开）。
- `t = 0` 时激活所有 `start = 0` 的条目（`c01`）；`t = 70.0`（总时长）时所有条目都满足 `t ≥ c.end`，激活列表为空 `[]`。
- 相邻条目可以首尾相接（前一条 `end` = 后一条 `start`），但不得重叠（`c[i].end ≤ c[i+1].start`）；台词表中有 3 段空档：6.2–6.8、21.2–21.6、65.0–65.8，空档内激活列表为空。
- 同一时刻激活的条目按台词表中的顺序返回；本数据集中任意时刻最多 1 条激活。

## 2. 入退场进度

每条字幕 `c` 命中样式 `st = STYLES.styles[c.style]`，样式给出 `enter.duration`（入场时长，秒）、`enter.easing`、`exit.duration`、`exit.easing`。

```
enterRaw  = clamp((t − c.start) / st.enter.duration, 0, 1)
exitRaw   = clamp((t − (c.end − st.exit.duration)) / st.exit.duration, 0, 1)
enterEased = ease(st.enter.easing, enterRaw)
exitEased  = ease(st.exit.easing, exitRaw)
```

当 `t` 早于 `c.end − st.exit.duration` 时 `exitRaw = 0`；当 `t ≥ c.end − st.exit.duration` 时退场开始，`t → c.end` 时 `exitRaw → 1`。

## 3. 缓动函数表

| 名称 | 公式（p ∈ [0,1]） |
| --- | --- |
| `linear` | `f(p) = p` |
| `easeOutCubic` | `f(p) = 1 − (1 − p)³` |
| `easeInCubic` | `f(p) = p³` |
| `easeInOutQuad` | `p < 0.5 ? 2p² : 1 − (−2p + 2)² / 2` |
| `easeOutQuad` | `f(p) = 1 − (1 − p)²` |
| `easeInQuad` | `f(p) = p²` |

所有缓动值保留 4 位小数（`Math.round(x * 10000) / 10000`）。

## 4. 各样式几何与透明度

样式锚点 `x, y, w, h` 取自 `assets/styles.json`；`dIn / dOut` 为入退场时长。

**名牌条 nameplate（slide）**：`enter.from = −40`，`exit.to = −40`，`dIn = 0.45`，`dOut = 0.3`
```
offsetX = −40·(1 − enterEased) + (−40)·exitEased
offsetY = 0,  scale = 1,  wipe = 1,  opacity = 1 − exitEased
```

**引语条 quote（wipe）**：`dIn = 0.6`，`dOut = 0.35`
```
wipe = min(enterEased, 1 − exitEased)      （横向擦除：绘制宽度 = w · wipe）
offsetX = offsetY = 0,  scale = 1,  opacity = 1
```

**对话条 dialogue（rise）**：`enter.from = 16`，`exit.to = −12`，`dIn = 0.35`，`dOut = 0.25`
```
offsetY = 16·(1 − enterEased) + (−12)·exitEased
offsetX = 0,  scale = 1,  wipe = 1,  opacity = enterEased · (1 − exitEased)
```

**章节角标 chapter（scale）**：`enter.from = 0.92`，`exit.to = 0.94`，`dIn = 0.4`，`dOut = 0.25`
```
scale = (0.92 + 0.08·enterEased) · (1 − 0.06·exitEased)
offsetX = offsetY = 0,  wipe = 1,  opacity = enterEased · (1 − exitEased)
```

`frameState(t)` 对每条激活字幕返回：
`{ id, style, speaker, text, enterRaw, enterEased, exitRaw, exitEased, x, y, w, h, offsetX, offsetY, scale, wipe, opacity }`，全部数值保留 4 位小数。

## 5. 手算样例（与 `assets/worked.json` 相同）

| t（秒） | 激活 | enterRaw / enterEased | exitRaw / exitEased | 关键结果 |
| --- | --- | --- | --- | --- |
| 0.2 | c01 chapter | 0.5 → 0.875（0.5/0.4，easeOutCubic：1−0.5³） | 0 / 0 | scale = 0.92 + 0.08×0.875 = 0.99，opacity = 0.875 |
| 2.9 | c01 chapter | 1 / 1 | 0.6 → 0.36（(2.9−2.75)/0.25，easeInQuad：0.6²） | scale = 1×(1−0.06×0.36) = 0.9784，opacity = 0.64 |
| 6.5 | （空档，6.2–6.8） | — | — | 激活列表 `[]` |
| 6.9 | c03 dialogue | 0.2857 → 0.4898（0.1/0.35，easeOutQuad：1−0.7143²） | 0 / 0 | offsetY = 16×(1−0.4898) = 8.1632，opacity = 0.4898 |
| 12.6 | c04 quote | 1 / 1 | 0 / 0 | wipe = 1，opacity = 1（稳定展示） |
| 14.95 | c05 nameplate | 0.3333 → 0.7037（0.15/0.45，easeOutCubic） | 0 / 0 | offsetX = −40×(1−0.7037) = −11.852，opacity = 1 |
| 17.45 | c05 nameplate | 1 / 1 | 0.5 → 0.125（(17.45−17.3)/0.3，easeInCubic：0.5³） | offsetX = −40×0.125 = −5，opacity = 0.875 |
| 21.4 | （空档，21.2–21.6） | — | — | `[]` |
| 27.0 | c08 chapter | 1 / 1 | 0 / 0 | scale = 1，opacity = 1 |
| 65.4 | （空档，65.0–65.8） | — | — | `[]` |
| 69.9 | c19 quote | 1 / 1 | 0.7143 → 0.8367（(69.9−69.65)/0.35，easeInOutQuad） | wipe = min(1, 1−0.8367) = 0.1633 |
| 70.0 | （总时长，区间左闭右开） | — | — | 激活列表 `[]` |

## 6. 超长判定

`overflowInfo(text, style)`：`count = Array.from(text).length`（按 Unicode 码点计数，中文标点同样计数），`limit = STYLES.styles[style].maxChars`，`overflow = count > limit`，`excess = max(0, count − limit)`。各样式上限：名牌条 26、引语条 46、对话条 34、章节角标 18。

手算样例：
- 引语条 `"雾一来……直到雾散。"`（49 字）→ `{ count: 49, limit: 46, overflow: true, excess: 3 }`；
- 对话条 `"末班船十一点半开……开船回家。"`（35 字）→ `{ count: 35, limit: 34, overflow: true, excess: 1 }`；
- 引语条 `"雾港夜话，今晚就聊到这里。"`（13 字）→ `{ count: 13, limit: 46, overflow: false, excess: 0 }`。

面板对超长条目显示警告条（当前字数 / 上限），列表行加警示标记；画面照常渲染，不做截断（由编辑自己改短）。

## 7. 时间格式化与边界

`formatTime(t)`：取 `tenths = Math.round(t × 10)`，`mm = floor(tenths / 600)`，`ss = floor((tenths % 600) / 10)`，`d = tenths % 10`，输出 `mm:ss.d`（两位分、两位秒、一位十分位）。
样例：`0 → "00:00.0"`、`6.5 → "00:06.5"`、`12.5 → "00:12.5"`、`59.96 → "01:00.0"`、`70 → "01:10.0"`。

边界行为：`t` 小于 0 时按 0 处理，大于 70 时按 70 处理；`End` 键到 70.0，`Home` 键到 0；播放到 70.0 后停止并允许重播（回到 0 播放）。UI 中的步进为 0.1 / 1 秒，步进后 `t` 限制在 [0, 70.0] 并保留 3 位小数。

## 8. 确定性

画面与状态只依赖 `t`、`CAPTIONS`、`STYLES` 与（编辑后的）台词文本；不使用随机数、系统时间或帧间隔。背景夜港的流动（水波、雾带）也只用 `t` 的正弦项，例如水波像素偏移 `sin(t × 0.8 + x × 0.03)`。
