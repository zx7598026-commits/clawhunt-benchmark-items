# 验收 rubric · 《星屑剧场 · SVG 粒子光影互动展台》

> 恰好 14 条：视觉 4 条（Q1–Q4）+ 功能 6 条（Q5–Q10）+ 定量 4 条（Q11–Q14）。每条只判定「是」或「否」，14 条全「是」为满分交付。证据优先级：先看舞台画面与操作结果，再复跑 `node verify.mjs`，最后看源码与素材文档。

## 一、视觉（Q1–Q4）

### Q1 首屏与 SVG 舞台视觉
- **判定（是/否）**：是 = 打开 `stage/index.html` 首屏呈现品牌徽标（内联 SVG 四角星与轨道）、名称「星屑剧场 / STARDUST THEATER」、唯一 `h1`「把一束光，拆成会呼吸的星屑」、副标题、三个操作按钮（暂停 / 开始展演、重置、玩法说明）与状态行；主舞台是内联 `<svg id="stage-svg" viewBox="0 0 1000 600">`，粒子图层 `#particle-layer` 中每颗粒子都是一个 `<circle class="particle p-c*">` 图元（无整屏 Canvas）；舞台内有同心圆环、星点与径向渐变装饰，圆环与星点带 CSS 动画；页面无位图与破图，粒子清晰可见。
- **验证方法**：1440×900 打开页面检查首屏、舞台装饰与粒子；在元素面板确认 `#particle-layer` 下为 `<circle>` 子元素且没有 `<canvas>`；grep 页面无 `<img>` 与位图后缀。

### Q2 控制面板与统计面板版式
- **判定（是/否）**：是 = 桌面布局为左侧舞台（含标题与说明）+ 右侧三张面板（场景预设 / 实时调节 / 实时统计）；预设 12 个按钮 3 列排列且当前项高亮；6 个滑块各带 `label` 与等宽数值 `output`（粒子数量、速度倍率、风力、重力、阻尼、粒子大小）；统计 6 项读数（当前粒子数、当前预设、平均速度、总动能、FPS、帧计数）以 2 列卡片对齐，无文字重叠、无横向溢出；暂停徽章位于舞台中央且仅在暂停时显示。
- **验证方法**：在 1440×900 下检查右侧三面板与统计对齐；点击暂停检查 `#stage-paused` 的显示/隐藏；核对 `#out-count` / `#out-speed` / `#out-wind` / `#out-gravity` / `#out-drag` / `#out-size` 存在且随滑块变化。

### Q3 深浅主题、设计变量与对比度
- **判定（是/否）**：是 = 默认 `html[data-theme="dark"]`；点击 `#btn-theme` 在 dark / light 间切换，`aria-pressed` 同步、按钮文字在「浅色 / 深色」间切换，刷新后回到深色（不写任何存储）；`stage/styles.css` 浅色与深色各 14 个 `--c-*` 变量与 `assets/design-tokens.json` 逐项相等（深色 `--c-bg: #070b1c`、`--c-accent: #ff7a59`；浅色 `--c-bg: #f7f4fb`、`--c-accent: #c13b20`）；粒子颜色通过 `.p-c0`–`.p-c3` 引用 `--c-accent` / `--c-accent-2` / `--c-warm` / `--c-cool`，切主题时粒子颜色随之变化；`--radius: 18px`、`--radius-sm: 10px`、`--wrap: 1240px`、`--tap: 44px` 与 tokens 一致；正文、次要文字、按钮文字与各背景的 30 组对比度均 ≥ 4.5:1。
- **验证方法**：点击主题按钮读取 `getComputedStyle(document.documentElement).getPropertyValue('--c-bg')` 与粒子圆的 `fill`；运行 `node verify.mjs` 第 4 节（tokens 逐项比对与对比度）；确认 `app.js` 不含 `localStorage` / `sessionStorage`。

### Q4 响应式与可访问性
- **判定（是/否）**：是 = 390×844 视口下页面无横向滚动（`scrollWidth == clientWidth == 390`）；≤1024px 舞台与侧栏上下排列，≤900px 侧栏单列，≤640px 预设按钮两列、首屏按钮整行；按钮、预设按钮、滑块触控高度 ≥ 44px；页面 `lang="zh-CN"`、恰好 1 个 `h1`、存在 header / nav / main / footer 地标、第一个可聚焦元素是 `a.skip[href="#main"]`；舞台 SVG 有 `role="img"` 与 `aria-label`、装饰图层 `aria-hidden="true"`；状态行与统计区带 `aria-live="polite"`；系统开启「减少动态效果」时页面默认以暂停状态载入并提示按空格开始，CSS 装饰动画关闭。
- **验证方法**：开发者工具切到 390×844 测量 `scrollWidth` 与控件高度；运行 `node verify.mjs` 第 6 节（结构检查）与第 4 节对比度；模拟 reduced-motion 刷新确认状态行与暂停徽章。

## 二、功能（Q5–Q10）

### Q5 场景预设切换
- **判定（是/否）**：是 = 页面渲染 12 个预设按钮（s01–s12：萤火夜航、流星坠落、节拍喷泉、星环轨道、涟漪回声、极光绸带、樱花飘落、金粉旋涡、霓虹爆点、深海气泡、纸屑庆典、星尘微风）；点击任一项后该项 `aria-pressed="true"`、其余 `false`，舞台标题 `#scene-name` 与说明 `#scene-desc` 同步；粒子立即按该预设的默认数量、风力、重力、阻尼、速度倍率 1、大小倍率 1 重生，帧计数归零；「上一个 / 下一个」可在 12 个预设间循环切换（s01 上一个为 s12，s12 下一个为 s01）。
- **验证方法**：依次点击 3 个不同预设核对 `#scene-name`、`#stat-scene`、粒子数（60 / 80 / 100 等）与 `#stat-frames` 归零；点「上一个 / 下一个」各一次验证循环。

### Q6 播放控制、点击爆发与键盘
- **判定（是/否）**：是 = 点「暂停展演」后按钮文字变「开始展演」、`aria-pressed="false"`、舞台显示「已暂停 · 按空格继续」、帧计数停止增长、FPS 显示 0；再点恢复运行。点「重置」或按 R 后粒子回到种子初态且 `#stat-frames` 归 0。在舞台上点击（或触摸/拖动）后立即新增 24 颗爆发粒子（`#stat-count` 从 60 变 84），爆发粒子随 tick 老化并在 80 tick 后移除（回到 60）。键盘：空格切换暂停/继续、R 重置、H 打开帮助、Esc 关闭帮助。
- **验证方法**：走查上述按钮与键盘操作，观察 `#stat-count`、`#stat-frames`、`#stat-fps` 与暂停徽章；核对 `app.js` 中 `spawnBurstWorld` 使用 `RULES.interaction.burstCount = 24`、`burstLife = 80`。

### Q7 实时调节与边界
- **判定（是/否）**：是 = 6 个滑块的 `min` / `max` / `step` 与 `assets/rules.json` 的 `limits` 一致（count 20–300/10、speed 0.25–2.5/0.25、wind −0.3–0.3/0.05、gravity −0.4–0.6/0.05、drag 0.9–1.0/0.01、size 0.5–2.0/0.1）；拖动速度/风力/重力/阻尼/大小滑块时输出数值立即变化、粒子不重置（帧计数继续增加）；拖动粒子数量滑块时粒子按新数量与固定种子重新初始化、帧计数归零；粒子数量调到最小值 20 时提示「已到最小粒子数 20」；调整大小倍率后 `#stat-kinetic` 立即按新半径重算。
- **验证方法**：读取每个 range 的 `min` / `max` / `step` 属性对照 rules；分别拖动数量与其他滑块观察 `#stat-frames` 与 `#stat-count`；将数量拖到 20 观察提示文案。

### Q8 实时统计与 FPS 口径
- **判定（是/否）**：是 = 统计区持续显示 6 项读数并随调节/场景变化：`#stat-count` = 当前粒子总数（常驻 + 爆发）、`#stat-scene` = 预设名、`#stat-speed` = 平均速度（2 位小数）、`#stat-kinetic` = 总动能（2 位小数）、`#stat-fps` = 最近 1000ms 动画帧数（暂停/页面隐藏时为 0）、`#stat-frames` = 已执行物理 tick 数（暂停不计）；粒子数量或预设切换后 `#stat-speed` 与 `#stat-kinetic` 立即变化；FPS 运行稳定时为正整数，暂停 1 秒后变为 0。
- **验证方法**：运行与暂停各观察 2 秒比较 `#stat-fps` 与 `#stat-frames`；切换预设对比 `#stat-speed` / `#stat-kinetic`；运行 `node verify.mjs` 第 5 节验证统计公式实现。

### Q9 确定性物理与边界规则
- **判定（是/否）**：是 = 粒子初值与物理更新完全遵循 `assets/rules.json`：固定种子 20260101 的 LCG 每次消费 6 个 `u`；每 tick 依次执行 `vx=(vx+wind)×drag`、`vy=(vy+gravity)×drag`、`x+=vx×speedMul`、`y+=vy×speedMul`、`age+=1`；`boundary: "wrap"` 时坐标按 1000×600 取模环绕（例：x=999、vx=2、wind=0、drag=1、speedMul=1 推进 1 步后 x=1.00、y=0.00）；`boundary: "respawn"` 的预设（s03、s05、s09、s11）在 age ≥ life 时回到出生点并继续消费 LCG；代码不使用 `Math.random` / `Date.now` 驱动粒子。
- **验证方法**：运行 `node verify.mjs` 第 5 节（wrap、respawn、fountain/orbit 起点、确定性复算）；检查 `stage/app.js` 不含 `Math.random` 与 `Date.now`。

### Q10 帮助弹窗与临界状态
- **判定（是/否）**：是 = 点页头「玩法说明」或首屏「玩法说明（H）」打开帮助弹窗（`role="dialog"`、`aria-modal="true"`），内容含操作、快捷键与确定性公式，焦点进入关闭按钮；点关闭按钮、点遮罩或按 Esc 关闭并归还焦点到触发按钮；暂停时舞台显示暂停徽章且 FPS 为 0；最小粒子数显示提示；标签页隐藏时不再推进帧计数，恢复后继续；「减少动态效果」环境下默认暂停并提示开始方式。
- **验证方法**：键盘与鼠标分别走查弹窗打开、Esc 关闭与焦点归还；切换标签页 2 秒前后比较 `#stat-frames`；检查 `app.js` 的 `visibilitychange` 与 reduced-motion 逻辑。

## 三、定量（Q11–Q14）

### Q11 素材规模与同源一致
- **判定（是/否）**：是 = `assets/scenes.json` 含 12 个预设，每个预设都有 id、名称、behavior（六种之一）、count、speedMin/speedMax、gravity、wind、drag、life、sizeMin/sizeMax、colors（引用 warm / accent / accent2 / cool）、boundary、说明；`assets/rules.json` 含 LCG 参数（a=1664525、c=1013904223、m=4294967296、seed=20260101、drawsPerParticle=6）、世界 1000×600、六种行为定义、积分公式、交互爆发参数（24 颗 / 80 tick）、统计公式与滑块 limits；`assets/design-tokens.json` 浅色与深色各 14 个语义色；`stage/app.js` 的 `SCENES`、`META`、`RULES` 与 JSON 逐字段一致；`stage/styles.css` 的 14 个 `--c-*` 变量逐项一致。
- **验证方法**：运行 `node verify.mjs` 第 3、4 节（深比较 JSON 与导出对象、tokens 与 CSS 变量）。

### Q12 固定种子手算样例
- **判定（是/否）**：是 = 种子 20260101、场景 s01 萤火夜航、默认 60 颗粒子时：`lcgStep(20260101) = 375313056`、再下一步 `3100337535`；生成 3 颗粒子（18 个 u）后 LCG 状态为 `682587535`；前 3 颗粒子的初值为：
  - p1：x=87.384，y=433.112，vx=−1.0626，vy=−0.5220，r=2.239，颜色索引 0；
  - p2：x=152.424，y=106.349，vx=−1.0890，vy=0.0616，r=2.775，颜色索引 1；
  - p3：x=954.260，y=32.043，vx=−0.8892，vy=−0.5898，r=3.551，颜色索引 0。
  默认 60 颗粒子的初始统计：平均速度 0.80、总动能 7.46；推进 1 tick 后平均速度 0.80、总动能 7.38，p1 变为 x=86.3311、y=432.5928、vx=−1.0533、vy=−0.51938。
- **验证方法**：运行 `node verify.mjs` 第 5 节（用 `initParticles`、`stepParticles`、`computeStats` 按上述输入复算并逐项断言）。

### Q13 行为类型与统计公式复算
- **判定（是/否）**：是 = 六种行为与统计公式与引擎一致：
  - orbit（s04）第 1 颗粒子位置角由 u3 决定，x=381.31、y=241.70、vx=0.959、vy=−1.953、r=1.66（速度方向垂直于半径）；
  - fountain（s03）第 1 颗粒子起点 y=560、x=466.99、vx=0.302、vy=−6.913、r=2.20；
  - ripple（s05）与 burst（s09/s11）第 1 颗粒子起点均为舞台中心 (500, 300)；
  - 动能公式对大小倍率线性：同一组粒子 `sizeMul=2` 时总动能约为 `sizeMul=1` 时的 2 倍；
  - 统计口径 `平均速度 = mean(hypot(vx, vy))`、`总动能 = Σ 0.5 × (r × sizeMul ÷ 10) × (vx² + vy²)` 与 `computeStats` 输出一致；
  - respawn 预设 s05 粒子在 150 tick 后 age 归 0 且位置回到 (500, 300)。
- **验证方法**：运行 `node verify.mjs` 第 5 节（上述行为与统计断言）。

### Q14 确定性、参数范围与预设默认值
- **判定（是/否）**：是 = 相同种子与参数连续两次调用 `initParticles` 得到逐字段相同的粒子；对同一份粒子快照连续两次推进 1 tick 得到相同坐标与速度；`stepParticles` 按传入的 `wind` / `gravity` / `drag` / `speedMul` 精确执行（例如 s01 p1 在 wind=0.1、gravity=0.2、drag=0.9、speedMul=2 时的下一步可复算）；`META.countMin=20`、`countMax=300`、`countStep=10`，滑块属性与 rules.limits 一致；`SCENES.length=12`，s01 默认 count=60、s12 默认 count=140；`node verify.mjs` 末行输出 `CHECK n/n PASS` 且退出码为 0。
- **验证方法**：运行 `node verify.mjs` 第 5、6 节（重复调用深比较、参数化步进断言、滑块属性与预设默认值检查）。
