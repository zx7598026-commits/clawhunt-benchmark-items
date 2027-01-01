# 验收 rubric · 墨岭 · 粒子山水台

共 14 条：视觉 4 条（V1–V4）、功能 6 条（F1–F6）、定量 4 条（Q1–Q4）。每条都是可用「是 / 否」判定的陈述，并写明判定方法。定量条全部可与 `assets/scenes.json`、`assets/rules.md`、`assets/worked.json` 以及 `inkland/app.js` 导出的纯函数逐项核对；`node verify.mjs` 会自动复算其中数值（容差 1e-4）。

---

## 视觉（4 条）

### V1【视觉】宣纸浅底 + 墨色五阶 + 朱砂点缀，画面有明显水墨浓淡层次
**判定**：在 ≥ 1280 宽窗口打开 `inkland/index.html`，画布为宣纸色（墨色色板 `#F3EFE6`）铺底，粒子呈纯黑到浅灰五档（焦 / 浓 / 重 / 淡 / 清），并有一小撮朱砂色（`#B23A2E`）点题（约占 2%–6%）；四边留白明显、画面中心为山水形态。切到「黛青」「赭石」后底色与粒子色随色板变化（`#EDF1EC` / `#F5EDE0`）。全部满足判「是」。
**验证方法**：浏览器打开页面各截一张，与 `assets/design-spec.md` 第 1 节、`assets/design-tokens.json` 对照；或检查 `scenes.json` 的 `palettes` 与 `toneStyle`。

### V2【视觉】四种形态轮廓可辨：远山叠嶂 / 飞瀑流泉 / 墨梅疏影 / 云气散锋
**判定**：依次点「远山叠嶂 / 飞瀑流泉 / 墨梅疏影 / 云气散锋」并等弹簧收敛约 1 秒：山形是四层起伏的山脊线、瀑布是自上而下的水线加潭口环形水雾、墨梅是左下到右上的斜枝加五瓣梅花、云气是三条横向云带。四种轮廓明显不同，与 `assets/reference-board.svg` 的四幅小稿一致。判「是」。
**验证方法**：浏览器四种形态各截一张；对照 `assets/design-spec.md` 第 2 节的造型与包围盒。

### V3【视觉】点精灵是软圆点、逐粒子大小与透明度不同、叠墨有层次且无硬边方块
**判定**：放大看或走近看，颗粒为边缘柔化的圆点（`gl_PointCoord` 软圆，非方形、无贴图）；焦墨颗粒明显大于清墨（toneSize 0.24 vs 0.08、alpha 0.95 vs 0.55）；密集处颜色叠深而不是出现方块或锯齿；背景宣纸色干净、无残影。判「是」。
**验证方法**：浏览器缩放页面或截图放大检查；对照 `assets/design-spec.md` 第 1、3 节与 `inkland/app.js` 的片元着色器。

### V4【视觉】1440 两栏（舞台 + 340px 侧栏）、390 单列无横向溢出、焦点可见、读数清晰
**判定**：(a) 1440×900 下左侧舞台卡 + 右侧约 340px 的四张卡片（展演序列 / 形态 / 墨色色板 / 粒子数与笔触），无横向滚动；(b) 390×844 下整页单列、`document.documentElement.scrollWidth <= window.innerWidth`、所有按钮高度 ≥ 44px；(c) Tab 走查：按钮、滑杆都有 3px 朱砂色焦点环；(d) 舞台下方读数为帧率 / 粒子数 / 形态 / 色板 / 节拍五个胶囊标签，状态行显示相机 yaw / pitch / dist 与步数。四条都满足判「是」。
**验证方法**：DevTools 切 1440 / 390 截图，执行 `document.documentElement.scrollWidth <= window.innerWidth`；Tab 手测。

---

## 功能（6 条）

### F1【功能】纯原生 WebGL 1.0 点精灵渲染，不依赖任何第三方库；WebGL 不可用时有友好提示
**判定**：页面只用 `canvas.getContext("webgl") || getContext("experimental-webgl")`；源码与网络面板无 three.js / pixi / 任何 CDN 请求；点精灵着色器用 `gl_PointCoord` 生成软圆点、普通 alpha 混合 + 深度测试；把 WebGL 禁用后刷新，画布位置出现 `#gl-fallback` 文字提示、控制台无未捕获异常，侧栏按钮仍可点。全部通过判「是」。
**验证方法**：浏览器查看源码与 Network 面板；DevTools 里屏蔽 WebGL 后刷新；`node verify.mjs` 的静态扫描与 `gl-fallback` 断言。

### F2【功能】展演序列：9 节拍 72 秒，播放 / 暂停 / 重播，显示节拍序号与进度，播完停在末尾
**判定**：点「播放展演」后有节拍标题、`mm:ss.d / 01:12.0`、进度条与「节拍 i / 9」实时推进；每到一个节拍自动换形态、换色板、把相机平滑推到新角度（相机读数随节拍变化）；点「暂停展演」时间、相机、粒子全部冻结；点到末尾停在最后节拍并提示可重播；「重播」回到 0 重新播放。暂停期间可手动切形态 / 色板（会自动保持暂停）。全部通过判「是」。
**验证方法**：浏览器手测（或让序列跑到 72 秒）；`node verify.mjs` 复算 `timelineAt` 12 个时间点。

### F3【功能】形态 / 色板 / 粒子数三组切换都会即时生效，且粒子不做瞬移
**判定**：点 4 个形态按钮（键盘 1–4 同效）→ 当前形态读数与按钮选中态同步、粒子约 0.5–1 秒内「游」到新形态（不是瞬间跳过去）；点 3 个色板按钮 → 粒子与宣纸底色同帧更换；点 6000 / 12000 / 20000 → 粒子数读数与画布颗粒密度变化；`aria-live` 播报每次切换。全部通过判「是」。
**验证方法**：浏览器手测；`node verify.mjs` 的界面冒烟用例（形态 / 色板 / 档位切换与播报文本）。

### F4【功能】指针毛笔力场：聚墨 / 飞白可切，强度与半径可调，滑杆实时生效
**判定**：在画布上移动鼠标（不按下）→ 半径内的粒子被吸向指针（聚墨）或推开（飞白），移开后弹簧把粒子拉回形态；「笔触模式」按钮在两者间切换且文案变化；三条滑杆（流场强度 0–2、笔触强度 0–4、笔触半径 0.5–9）拖动时右侧数值同步变化并立刻影响手感。判「是」。
**验证方法**：浏览器手测；`node verify.mjs` 的指针力样例（吸引 / 排斥 / 边界）与冒烟用例里的滑杆读数。

### F5【功能】环绕相机：拖动转头、滚轮缩放、自转开关、相机复位都在夹取范围内
**判定**：在画布上按住拖动（位移 > 6 px）→ yaw / pitch 变化，pitch 被夹在 −12°…60°；滚轮 → dist 在 8–48 之间缩放；「自转」开关在缓慢绕转与静止间切换；「相机复位」回到默认 `yaw 18° / pitch 14° / dist 26`；相机读数（yaw / pitch / dist）实时更新。全部通过判「是」。
**验证方法**：浏览器手测；`node verify.mjs` 冒烟用例（拖动 120px 改变 yaw、滚轮改变 dist、复位回 18.0°）。

### F6【功能】帮助弹窗、键盘快捷键、aria-live 播报、`prefers-reduced-motion` 降级、触控可用
**判定**：点「帮助」或按 `H` 打开 `role="dialog" aria-modal="true"` 弹窗，说明毛笔 / 镜头 / 键盘 / 展演 / 无障碍，点「知道了」或按 `Esc` 关闭；空格播放 / 暂停、`1`–`4` 切形态、`R` 复位相机；选中 / 切换后 `aria-live` 区域播报；系统开启「减少动态效果」时不自动播放（播放与重播按钮禁用并说明）、流场为 0；画布 `touch-action: none` 支持单指拖动环绕，所有按钮 ≥ 44px。全部通过判「是」。
**验证方法**：浏览器手测 + DevTools 模拟 `prefers-reduced-motion: reduce`；`node verify.mjs` 的弹窗 / aria-live / 滚轮 / 键盘断言。

---

## 定量（4 条）

### Q1【定量】digest 一致：ridge 240 颗，第 0 / 60 / 120 步的质心、惯性张量、速度与 checksum 与 worked.json 相同
**判定**：`createSim("ridge", 240, scenes, 20260101)` 后逐段 `advance(sim, "ridge", 240, scenes, scenes.sim, 60, null)`，`digest(sim)` 得：
- 第 0 步：`centroid = [−0.116709, 0.317263, 0.738755]`、`speedSum = 0`、`checksum = 94869.536873`、`Ixx = 3432.881311, Iyy = 14081.919932, Izz = 12593.932682, Ixy = −175.946244, Ixz = 331.543898, Iyz = −876.340844`；
- 第 60 步：`speedSum = 54.936286`；第 120 步：`speedSum = 21.278131`、`centroid = [−0.045916, 0.306265, 0.75872]`。
四个形态（ridge / fall / plum / drift）各 3 步共 12 组全部与 `assets/worked.json` 在 1e-4 内一致判「是」（定义见 `rules.md` 第 8 节）。
**验证方法**：`node verify.mjs` 的 digests 段落；`assets/rules.md` 第 10 节样例 E 列出同组数字。

### Q2【定量】屏幕投影一致：t=0 相机下原点落在 (720, 450)、深度 26；10 个相机 × 9 个世界点共 90 条一致
**判定**：`timelineAt(scenes.sequence, 0)` 的相机 → `orbitCamera` → `projectPoint`：
- 原点 `[0, 0, 0]` → `sx = 720, sy = 450, depth = 26, visible = true`；
- `[−10, −2, 0]` → `sx = 369.543354, sy = 493.961518, depth = 29.482222, visible = true`；
- `[8, 6, 0]` → `sx = 1093.177429, sy = 193.788762, depth = 22.149766, visible = true`；
- 相机背后的 `[0, 2, 60]`（depth ≤ near）→ `visible = false`；画面外的 `[90, 10, 0]`、`[0, −30, 0]` → `visible = false`。
`worked.json` 的 10 个相机状态（t = 0, 4, 12, 20, 28, 36, 44, 52, 60, 68）× 9 个点 = 90 条投影全部复算一致，其中 `visible = false` 共 32 条，判「是」。
**验证方法**：`node verify.mjs` 的 projections 段落；`assets/rules.md` 第 10 节样例 C。

### Q3【定量】指针力一致：`strength·(1 − r/R)²` 的 7 个样例（含 r = 0、r = R、r > R 与 attract / repel）
**判定**：`pointerForce(p, pointer)` 在以下样例给出：
- `p = [2,0,0]`、`R = 4, S = 2, attract` → `[−0.5, 0, 0]`；`repel` → `[0.5, 0, 0]`；
- `p = [0,0,0]`（r = 0）→ `[0, 0, 0]`；`p = [4,0,0]`（r = R）→ `[0, 0, 0]`；`p = [6,0,0]`（r > R）→ `[0, 0, 0]`；
- `p = [1.2, 0, 0.684]`、`R = 4, S = 1.8, attract` → `[−0.670268, 0, −0.382053]`（`d = 1.38125`，`w = 0.65469`，`f = 0.77151`）；
- `p = [3,0,0]`、`R = 4, S = 1.8, attract` → `[−0.1125, 0, 0]`（`w = 0.25`，`f = 1.8 × 0.0625`）。
7 条与 `worked.json` 的 `pointerForces` 全部在 1e-4 内一致判「是」。
**验证方法**：`node verify.mjs` 的 pointerForces 段落；`assets/rules.md` 第 10 节样例 A。

### Q4【定量】节拍插值与墨色分档一致：t=12 → yaw 11 / pitch 14 / dist 26.5；600 颗各档计数与 toneMix×600 误差 ≤ 1
**判定**：
- `timelineAt(scenes.sequence, 12)` → `beatIndex = 1, shape = "ridge", palette = "mo", camera = {yaw: 11, pitch: 14, dist: 26.5}, flow = 0.9, progress = 0.5, eased = 0.5, done = false`（手算：`u = (12−8)/(16−8) = 0.5`，`eased = 0.5²×(3−1) = 0.5`，yaw `42 + (−20−42)×0.5 = 11`，pitch `18 + (10−18)×0.5 = 14`，dist `26 + (27−26)×0.5 = 26.5`）；`timelineAt(…, 72)` → `done = true, beatIndex = 8, camera = {yaw: 20, pitch: 16, dist: 27}`；12 个采样点全部一致；
- 墨色分档（`inkToneOf` 前 600 颗）：ridge `{jiao 132, nong 156, zhong 120, dan 108, qing 60, zhu 24}`，fall `{84, 132, 132, 120, 108, 24}`，plum `{156, 168, 108, 84, 48, 36}`，drift `{48, 84, 108, 144, 204, 12}`，四者与 `toneMix × 600` 的误差均 ≤ 1 颗（实测为 0）。
以上两组全部一致判「是」。
**验证方法**：`node verify.mjs` 的 timeline 与 toneCounts 段落；`assets/rules.md` 第 4、9、10 节。

---

## 复核方式一览

| 检查 | 命令 | 期望 |
| --- | --- | --- |
| 全部 14 条自动复核 | `node verify.mjs` | 末行 `CHECK n/n PASS`，退出码 0 |
| 单值手算对照 | `node -e "const e=require('./inkland/app.js');const s=require('./assets/scenes.json');console.log(e.timelineAt(s.sequence,12))"` | 与 `assets/worked.json` 一致 |
| 页面冒烟 | 浏览器打开 `inkland/index.html` | 无控制台报错，按 F1–F6 手测 |
