# 验收 rubric · 澜图波动实验室（LANTU WAVE LAB）

共 14 条：视觉 4 条（Q1–Q4）、功能 6 条（Q5–Q10）、定量 4 条（Q11–Q14）。每条均为「是 / 否」可判定陈述。

评分建议：三条类别的条目全部为「是」即通过；定量条（Q11–Q14）为是/否硬门槛，任一为「否」需返工后复验收。

## 一、视觉（4 条）

### Q1 波场用 Canvas 2D 逐格填色，七档色带在浅 / 深主题下与设计变量一致，障碍与波源清晰可辨
**判定（是/否）**：主波场是 720 × 480 的 `<canvas id="wave-canvas">`，按 120 × 80 网格逐格 `fillRect`；浅色使用 `waveLight`、深色使用 `waveDark` 的 7 个颜色；障碍格用主题 `ink` 实心块绘制，波源位置用 `accent2` 圆点标注；着色档位取 bandIndex(波高 × 预设的色带增益 colorGain)：平面波、驻波与谐波点源工况为 1×，纯脉冲工况为 6×，增益只影响着色、不改变统计与手算；色带图例的 7 格与色带逐档同色。
**验证方法**：打开 `wave/index.html`，切换深浅主题并对照 `assets/design-tokens.json` 中 `waveLight` / `waveDark` 的 7 个色值；`verify.mjs` 检查 CSS 中 `--wave-0`…`--wave-6` 与 tokens 一致、`app.js` 的 `ASSET_TOKENS.waveLight` / `waveDark` 长度为 7、`bandIndex` 将 −1…+1 映射到 0…6、每个预设的 colorGain 合法，并离线复算 12 个预设运行 60 步后偏离静水色带的格数（可见性门槛）。

### Q2 页面层级、品牌与版式符合设计规范
**判定（是/否）**：页面唯一 `h1` 为「把一池水，变成看得见的声波」；页头有内联 SVG 品牌标志与「澜图波动实验室 / LANTU WAVE LAB」字样；桌面 1440 宽为「左侧波场 + 右侧控制栏」两栏（`≥1025px`）；卡片圆角 16px、控件圆角 10px、版心 1240px，与 `assets/design-spec.md` 第 4–6 节一致；没有位图。
**验证方法**：在 1440 × 900 视口打开页面，对照 `assets/wireframe.svg` 的 A/B 区块与 `assets/design-spec.md`；`verify.mjs` 检查 HTML 只有一个 `<h1>`、存在 `header`/`nav`/`main`/`footer`、CSS 中 `--radius: 16px`、`--radius-sm: 10px`、`--wrap: 1240px` 与断点 1024 / 900 / 640。

### Q3 响应式：390 宽竖屏无横向滚动，触控目标不小于 44px
**判定（是/否）**：在 390 × 844 视口下波场、图例、预设、滑块、统计全部上下堆叠可见，`document.documentElement.scrollWidth <= 390`；所有按钮、预设按钮、滑块点击区域高度 ≥ 44px。
**验证方法**：浏览器设备模式切到 390 × 844，检查横向滚动条与元素高度；`verify.mjs` 检查 CSS 中 `--tap: 44px`，且 `.btn`、`.preset-btn`、滑块 `input[type="range"]` 的 `min-height`/`height` 使用 `var(--tap)`，并存在 1024 / 900 / 640 三个媒体查询。

### Q4 浅 / 深主题切换即时生效，16 组关键文字对比度均 ≥ 4.5:1
**判定（是/否）**：点击页头「深色 / 浅色」按钮，`html[data-theme]` 在 `light` 与 `dark` 间切换，按钮 `aria-pressed` 与文字同步，CSS 变量与 Canvas 色带同时换色且无需刷新；正文、次要文字、按钮文字等 16 组组合对比度 ≥ 4.5。
**验证方法**：手动切换主题观察页面与波场同时换色；`verify.mjs` 用 WCAG 相对亮度公式复算 `design-tokens.json` 浅 / 深各 16 组前景/背景组合的对比度，并要求 CSS 中 13 个语义色与 tokens 逐一相等。

## 二、功能（6 条）

### Q5 12 个工况预设与 `assets/presets.json` 逐项一致，可点击切换与上一个 / 下一个，切换即重置波场
**判定（是/否）**：预设区显示 12 个按钮，按钮文字与 `presets.json` 的 `id`、`name` 逐项一致，计数角标为 12；点击任一预设后标题与说明文字更新，时间步回到 0、总能量回到 0.00；「上一个 / 下一个」在首尾循环。
**验证方法**：在页面上逐个点击 12 个预设并核对标题；`verify.mjs` 检查 `app.js` 内嵌的 `ASSET_PRESETS` 与 `assets/presets.json` 深比较相等、预设数 ≥ 10、id 唯一且为 w01–w12。

### Q6 五项滑块范围、步长与 `assets/rules.json` 的 `limits` 一致，拖动即时生效
**判定（是/否）**：波速系数 0.1–0.5 / 步长 0.05、阻尼 0.96–1 / 0.005、激励幅度 0.25–2 / 0.25、连续源频率 8–60 / 2、时间倍率 0.25–2 / 0.25；每个滑块有 `<label for>` 与 `<output>` 实时数值；拖动后运行中的波场或后续激励立即采用新值，无需暂停。
**验证方法**：`verify.mjs` 解析 HTML 中五个 `input[type="range"]` 的 `min` / `max` / `step`，与 `rules.json` 的 `limits` 逐项比对；页面手动拖动并观察输出数值与波场变化。

### Q7 播放控制、快捷键与玩法说明弹窗可用，关闭后焦点归还
**判定（是/否）**：点击「开始 / 暂停」切换运行状态，按钮文字在「开始 / 暂停」间切换，「已暂停 · 按空格继续」徽章在暂停时显示、运行时隐藏；空格切换播放，R 重置，H 打开玩法说明，Esc 或按钮或遮罩关闭说明，关闭后焦点回到「玩法说明」按钮。
**验证方法**：手动按键与点击操作；`verify.mjs` 检查 HTML 存在 `btn-play`、`btn-reset`、`btn-help`、`help-dialog`（`dialog` 元素）、`pause-badge`，`app.js` 绑定了 `keydown` 且处理 `Space`、`r/R`、`h/H`、`Escape` 与 `closeHelp` 里的 `focus()`。

### Q8 在波场上点击或拖动注入脉冲，鼠标与触摸均可用，障碍格被忽略
**判定（是/否）**：在画布任意位置点击或按住拖动，指针所在格点被叠加 `1.0 × 激励幅度` 的波高并立刻可见；指针落在障碍格时不产生任何变化；触摸拖动（`touch-action: none`）与鼠标行为一致。
**验证方法**：在页面上点击中心区域与障碍格（如 w03 的墙体）观察差异；`verify.mjs` 检查 HTML 画布有 `touch-action: none`（CSS）、`app.js` 监听 `pointerdown` / `pointermove`，注入量使用 `rules.json` 的 `interaction.injectAmp`（1.0）并乘 `ampMul`。

### Q9 六项实时统计与能量曲线随运行和调节更新，暂停时帧率为 0
**判定（是/否）**：统计区显示时间步、总能量 Σu²、峰值波高 max|u|、活跃格数、帧率 fps、帧计数六项；运行时随时间步增加而更新；能量折线（内联 SVG `polyline`）随步数推进变化；暂停时帧率显示 0 且帧计数不再增加。
**验证方法**：运行 10 秒观察六项读数变化与折线起伏，再暂停确认帧率为 0；`verify.mjs` 检查 HTML 含六个统计 `dd`（`stat-step`、`stat-energy`、`stat-peak`、`stat-active`、`stat-fps`、`stat-frames`）与 `#energy-line`、`#energy-area`。

### Q10 临界提示、暂停徽章、页面隐藏停步、减少动态效果默认暂停与无障碍基线齐全
**判定（是/否）**：波速系数到 0.50、阻尼到 0.96、激励幅度到 0.25× 时提示行出现对应文字；`lang="zh-CN"`、唯一 `h1`、`header`/`nav`/`main`/`footer`、skip 链接、状态行与统计区 `aria-live`、画布 `role="img"` + `aria-label` + 文字说明（`aria-describedby`）；`visibilitychange` 后帧率显示 0；`prefers-reduced-motion` 时默认暂停并显示提示文字。
**验证方法**：分别把三个滑块拖到上限 / 下限查看提示行；系统开启「减少动态效果」后刷新页面确认默认暂停；`verify.mjs` 检查上述 HTML 属性与 `app.js` 中的 `visibilitychange`、`prefers-reduced-motion`、`hint` 相关代码，以及 CSS 的 `@media (prefers-reduced-motion: reduce)`。

## 三、定量（4 条）

### Q11 第 1 步演算示例与引擎实现完全一致（w01 静水单脉冲）
**判定（是/否）**：按 `assets/rules.json` 的 `handCalc`，w01（fixed、C=0.40、damping=0.998、amplitudeMul=1.0、脉冲 amp=1.0 位于 x=60,y=40）第 1 步后：中心格 u=1.35728，四邻 u=0.15968，总能量 1.94，峰值 1.36，活跃格数 5。
**验证方法**：`verify.mjs` 以 `require("./wave/app.js")` 载入引擎，`createEngine(presets[0])` 后执行一次 `stepOnce`，比对 `handCalc.expected` 的五个数值（格点值误差 < 1e-9）。

### Q12 仿真完全确定性，且不由随机数或系统时间驱动
**判定（是/否）**：相同预设与参数下连续两次从零运行到同一步数，所有格点值与统计值逐位相等；`wave/app.js` 不含 `Math.random`、`Date.now`、`eval`、`new Function`、`document.write`；初值与激励均为解析公式（`rules.json` 的 `lcg` 参数仅作改写备用，当前未使用）。
**验证方法**：`verify.mjs` 对 w12 运行 150 步两次并比对全部 9600 个格点；对 `wave/` 下三个文件做禁用关键字扫描。

### Q13 成品与素材的数值口径一致，且不依赖任何外部资源
**判定（是/否）**：`wave/app.js` 内嵌的 `ASSET_PRESETS`、`ASSET_RULES`、`ASSET_TOKENS` 与 `assets/` 下三个 JSON 深比较相等；网格 120 × 80、单帧最多 4 步、注入振幅 1.0 与 `rules.json` 一致；`wave/` 与 `assets/` 内不出现 `http://` / `https://` 资源引用，不出现 `fetch`、`XMLHttpRequest`、`localStorage`、`sessionStorage`、内联 `style` 属性、`<style>` 块、位图文件（png / jpg / webp / gif / ico）。
**验证方法**：`verify.mjs` 逐项深比较、正则扫描与目录遍历；素材目录只允许 `.json` / `.md` / `.svg`。

### Q14 边界与阻尼的数值特征与设计预期一致（吸收不反射、强阻尼归零、固定边界保能量）
**判定（是/否）**：用 `verify.mjs` 复算得到：w07（吸收边界，脉冲）300 步后总能量 0.26、400 步后 0.12 且小于 300 步的值（波被吸收而非反射回场）；w11（damping=0.97）120 步后总能量 0.05、240 步后 0.00；w01（固定边界）40 步后总能量 1.91（≥ 1.5，能量留在场中来回反射）。
**验证方法**：`verify.mjs` 运行上述三组固定步数并断言能量阈值（w07 300 步 energy ≈ 0.26 且 400 步 energy < 0.30 且 400 步 < 300 步；w11 240 步 energy === 0；w01 40 步 energy ≥ 1.5）。阈值与 `assets/rules.json` 的差分公式和 `assets/presets.json` 对应工况参数一一对应，任何改动公式或参数都会使该条变为「否」。
