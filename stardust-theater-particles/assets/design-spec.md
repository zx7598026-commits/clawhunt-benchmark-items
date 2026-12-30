# 星屑剧场 · 设计规范（Design Spec）

## 1. 品牌与气质
- 品牌名：星屑剧场（STARDUST THEATER），虚构的创意光影工作室「微光粒子工作室」出品的 SVG 粒子互动展台。
- 关键词：暗场、星尘、霓虹珊瑚、薄荷青、金色余晖、紫色极光。
- 所有图形均由内联 SVG 与 CSS 绘制（含粒子舞台的 `<circle>` 图元），不使用任何位图、Canvas 替代、图标库或 Web 字体。

## 2. 色彩（浅色 / 深色各 14 个语义色，与 `design-tokens.json` 一致）
| 语义 token | CSS 变量 | 浅色 | 深色 | 用途 |
| --- | --- | --- | --- | --- |
| bg | `--c-bg` | `#f7f4fb` | `#070b1c` | 页面底色 |
| surface | `--c-surface` | `#ffffff` | `#0e142c` | 卡片与面板 |
| surface2 | `--c-surface2` | `#ece7f7` | `#161f3e` | 次级底、标签、输入底 |
| ink | `--c-ink` | `#1a1830` | `#f2f5ff` | 正文与标题 |
| muted | `--c-muted` | `#55527a` | `#a4b0d0` | 次要文字 |
| line | `--c-line` | `#d5cfe8` | `#2a3760` | 描边与分割线 |
| accent | `--c-accent` | `#c13b20` | `#ff7a59` | 主按钮、当前预设、粒子色 0 |
| accentInk | `--c-accent-ink` | `#fff7f4` | `#1e0a05` | 主色上的文字 |
| accent2 | `--c-accent-2` | `#0e7d6d` | `#57e3c6` | 辅助色、成功态、粒子色 1 |
| accent2Ink | `--c-accent-2-ink` | `#f2fffb` | `#04241e` | 辅助色上的文字 |
| warm | `--c-warm` | `#9a6300` | `#ffd166` | 金色粒子（暖色） |
| cool | `--c-cool` | `#6a4bd1` | `#b28dff` | 紫色粒子（冷色） |
| ok | `--c-ok` | `#1f7a4d` | `#66e08f` | 运行中状态 |
| warn | `--c-warn` | `#b3333f` | `#ff7a8a` | 暂停/警戒状态 |

对比度：正文、次要文字、按钮文字与主/辅色文字的 16 组组合均 ≥ 4.5:1（由 `verify.mjs` 复算）。

## 3. 字阶与排版
- 字体栈：`"PingFang SC", "Microsoft YaHei", "Noto Sans CJK SC", system-ui, sans-serif`；数字读数等宽：`"Cascadia Mono", "SFMono-Regular", Consolas, monospace`。
- 字阶：h1 `clamp(2rem, 4vw, 3rem)`；h2 `1.25rem`；h3 `1rem`；正文 `16px / 1.6`；读数 `0.9rem`。
- 舞台标题使用细体与渐变文字（CSS 渐变，不使用图片）。

## 4. 间距与布局
- 间距刻度：4 / 8 / 12 / 16 / 24 / 32 / 48 px。
- 版心 `--wrap: 1240px`；留白 20px（≤640px 为 16px）。
- 圆角：卡片 `--radius: 18px`；控件 `--radius-sm: 10px`；胶囊按钮 999px。
- 断点：1024 / 900 / 640 px；触控目标 ≥ 44px（`--tap`）。
- 桌面布局：左侧主舞台（SVG viewBox 0 0 1000 600，自适应宽度）+ 右侧控制栏；移动端上下堆叠。

## 5. 界面结构
1. **页头**：品牌徽标与名称、主题切换、帮助按钮（玩法说明）。
2. **首屏引导条**：作品名、一句话说明、「开始展演 / 暂停」按钮、当前预设名与说明。
3. **SVG 粒子舞台**：`<svg viewBox="0 0 1000 600">`，内含：
   - 背景装饰：径向渐变光晕、网格圆环、星点（CSS animation / SMIL 缓慢旋转与呼吸）；
   - 粒子图层 `<g id="particle-layer">`：每颗粒子一个 `<circle>`，用 `cx` / `cy` / `r` / `opacity` 属性更新；
   - 暂停徽章与空态提示文字（通过 hidden / 透明度类切换）。
4. **场景预设栏**：12 个预设按钮，选中项 `aria-pressed="true"`，支持上一个 / 下一个。
5. **实时调节面板**：粒子数量、速度倍率、风力、重力、阻尼、粒子大小 6 个滑块（带当前数值与 min/max/step），以及「重置」按钮。
6. **实时统计卡**：当前粒子数、当前预设、平均速度、总动能、FPS、帧计数（`aria-live="polite"` 只在数值变化时更新）。
7. **帮助弹窗**：操作说明、键盘快捷键与公式摘要，Esc/按钮关闭并归还焦点。

## 6. 组件规范
- 按钮：主按钮主色底、次按钮描边、预设按钮胶囊形；当前选中使用 `aria-pressed="true"` 与主色描边。
- 滑块：原生 `<input type="range">`，带 `<label for>` 与 `<output>` 当前值；触控高度 ≥ 44px。
- 统计读数：等宽数字，放在 `dl` 中；统计区使用 `aria-live="polite"`。
- 弹窗：`role="dialog"` + `aria-modal="true"`；打开后焦点进入关闭按钮；Esc 关闭。
- 状态提示：暂停时舞台显示「已暂停」徽章；粒子数到最小值时提示「已到最小粒子数 20」；页面隐藏时动画自动停步并在恢复时继续。

## 7. 主题与可访问性
- 默认深色 `data-theme="dark"`；`#btn-theme` 在 dark / light 间切换，`aria-pressed` 同步，不写入任何存储。
- 粒子颜色以语义类（`.p-c0`–`.p-c3`）引用主题变量，切换主题时所有粒子无需重建即换色。
- skip 链接、唯一 `h1`、header/nav/main/footer 地标；键盘快捷键：空格暂停/继续、R 重置、H 打开帮助、Esc 关闭帮助（输入控件聚焦时光标键照常调节滑块，不拦截）。
- `prefers-reduced-motion: reduce` 时动画默认暂停载入并提示按空格开始；CSS 装饰动画关闭。

## 8. 确定性口径（与 `assets/rules.json` 一致）
- 固定种子 LCG：`next = (1664525 * state + 1013904223) mod 4294967296`，`u = next / m`；每颗粒子消费 6 个 `u`（x、y、角度、速度、大小、颜色索引）。
- 每 tick：`vx = (vx + wind) * drag`；`vy = (vy + gravity) * drag`；`x += vx * speedMul`；`y += vy * speedMul`；`age += 1`。
- 统计：平均速度 = `mean(hypot(vx, vy))`；总动能 = `Σ 0.5 * (r * sizeMul / 10) * (vx² + vy²)`；FPS = 最近 1000ms 内完成的 rAF 帧数。
