# 澜图波动实验室 · 设计规范（Design Spec）

## 1. 品牌与气质
- 品牌名：澜图波动实验室（LANTU WAVE LAB），虚构展馆「澜图声学馆」的互动实验台。
- 关键词：深水蓝、声波涟漪、示波器网格、琥珀色高亮、等距刻度线。
- 主波场由 Canvas 2D 逐格填色绘制；品牌标志、色带图例、能量曲线、示意图全部为内联 SVG / CSS，不使用位图、WebGL 或第三方库。

## 2. 色彩（浅色 / 深色各 13 个语义色，与 `design-tokens.json` 一致）
| 语义 token | CSS 变量 | 浅色 | 深色 | 用途 |
| --- | --- | --- | --- | --- |
| bg | `--c-bg` | `#f4f7fa` | `#0a1420` | 页面底色 |
| surface | `--c-surface` | `#ffffff` | `#101d2c` | 卡片与面板 |
| surface2 | `--c-surface2` | `#e8eef4` | `#182a3c` | 次级底、标签、输入底 |
| ink | `--c-ink` | `#10212c` | `#eaf3fa` | 正文与标题 |
| muted | `--c-muted` | `#4f6472` | `#9fb4c4` | 次要文字 |
| line | `--c-line` | `#c9d7e0` | `#2a4054` | 描边与分割线 |
| accent | `--c-accent` | `#0b6a8d` | `#4cc9f0` | 主按钮、当前工况、链接 |
| accentInk | `--c-accent-ink` | `#f3fbff` | `#05202e` | 主色上的文字 |
| accent2 | `--c-accent-2` | `#a85a0e` | `#ffb454` | 辅色、激励幅度、活跃读数 |
| accent2Ink | `--c-accent-2-ink` | `#fff9f2` | `#2a1804` | 辅色上的文字 |
| ok | `--c-ok` | `#2b7a4b` | `#6fd39b` | 运行中与正向读数 |
| warn | `--c-warn` | `#b23a2d` | `#ff8a7a` | 错误与临界提示 |
| cool | `--c-cool` | `#5b5bd6` | `#a5a0ff` | 能量曲线与次级强调 |

对比度：正文、次要文字、按钮文字与主/辅色文字的 16 组组合均 ≥ 4.5:1（由 `verify.mjs` 复算）。

## 3. 波场色带（7 档，负值 → 零 → 正值）
- 浅色主题 `waveLight`：`#0b3558 → #0b6a8d → #5ab6d6 → #f3f6f8（零） → #f4c46a → #e08a2e → #a8401c`
- 深色主题 `waveDark`：`#1b4f9c → #2f8fd6 → #59c7e8 → #0f1b28（零） → #ffca6e → #ff9a3d → #ff5f45`
- 映射：先算显示波高 v = u × colorGain（预设的色带增益，默认 1.0，纯脉冲工况 w01 / w06 / w07 / w10 / w11 / w12 为 6.0，只影响着色、不改变 u、统计与手算），把 v 限制在 [−1, 1] 后线性映射到 0–6 档（bandIndex(u × colorGain)），第 3 档（索引 3）表示接近零的平静水面；障碍格单独用 `ink` 静态色块绘制，波源位置用 `accent2` 小圆点标注。图例文字「显示波高 −1 波谷 → 0 静水 → +1 波峰」与帮助说明写明增益口径。
- 色带图例以 7 格内联 SVG 色块展示，颜色与色带完全一致，并在主题切换时同步更新。

## 4. 字阶与排版
- 字体栈：`"PingFang SC", "Microsoft YaHei", "Noto Sans CJK SC", system-ui, sans-serif`；数字读数等宽：`"Cascadia Mono", "SFMono-Regular", Consolas, monospace`。
- 字阶：h1 `clamp(1.9rem, 3.8vw, 2.8rem)`；h2 `1.2rem`；h3 `1rem`；正文 `16px / 1.6`；读数 `0.95rem`。

## 5. 间距与布局
- 间距刻度：4 / 8 / 12 / 16 / 24 / 32 / 48 px。
- 版心 `--wrap: 1240px`；页面留白 20px（≤640px 时 16px）。
- 圆角：卡片 `--radius: 16px`；控件 `--radius-sm: 10px`；胶囊按钮 999px。
- 断点：1024 / 900 / 640 px；触控目标 ≥ 44px（`--tap`）。
- 桌面：左侧主波场（Canvas 3:2，120×80 网格）+ 右侧控制栏三张面板；移动端上下堆叠。

## 6. 界面结构
1. 页头：徽标与名称、主题切换、玩法说明。
2. 首屏：h1「把一池水，变成看得见的声波」、一句说明、「开始 / 暂停」「重置」「玩法说明」、状态行（当前工况、运行状态、快捷键）。
3. 波场卡片：`<canvas id="wave-canvas">`（720×480 内部分辨率，显示 120×80 网格）、暂停徽章、图例（7 档色带 + 障碍 / 波源标记说明）、当前工况名与说明。
4. 侧栏：工况预设（12 按钮 + 上一个 / 下一个）、实时调节（5 个滑块）、实时统计（6 项读数）、能量曲线（内联 SVG 折线）。
5. 页脚：虚构品牌声明与许可。

## 7. 组件规范
- 按钮：主按钮主色底；次按钮描边；高度 ≥ 44px；禁用态降低透明度并解释。
- 预设按钮：胶囊形；当前项 `aria-pressed="true"` 且主色描边/填充；12 个按钮三列排列。
- 滑块：原生 range，带 `<label for>` 与 `<output>` 数值；触控高度 ≥ 44px。
- 统计卡：等宽读数，`dl` 结构；实时统计区 `aria-live="polite"`；每 15 步节流更新一次以减少读屏打扰。
- 帮助弹窗：`role="dialog"` + `aria-modal="true"`；Esc / 按钮 / 遮罩关闭并归还焦点。
- 临界提示：波速系数到 0.50 时提示「已到最大波速系数 0.50（稳定性上限内）」；阻尼到 0.96 提示「已到最小阻尼 0.96」；暂停时画布上显示「已暂停 · 按空格继续」徽章。

## 8. 主题与可访问性
- 默认浅色 `data-theme="light"`；`#btn-theme` 在 light / dark 间切换，`aria-pressed` 同步，文字在「深色 / 浅色」间切换，不写任何存储。
- 切换主题时 Canvas 立即改用新色带重绘；CSS 装饰动画（缓缓移动的扫描线）在 `prefers-reduced-motion` 下关闭。
- skip 链接、唯一 `h1`、header/nav/main/footer 地标；canvas 有 `role="img"`、`aria-label` 与 `aria-describedby` 文字说明；快捷键：空格暂停/继续、R 重置、H 帮助、Esc 关闭帮助。
- 系统开启「减少动态效果」时默认暂停载入并提示按空格开始；页面隐藏时停止步进，恢复后继续。

## 9. 数值口径（与 `assets/rules.json` 一致）
- 网格 120×80；内部格点 `u_next = (2*u_cur − u_prev + C²·(四邻和 − 4*u_cur)) × damping`，障碍格 u_next = 0。
- 边界：fixed 全零；free 越界邻居坐标钳制到格内；absorbing 边格 `u_next[b] = (u_cur[inner] + k·(u_next[inner] − u_cur[b])) × damping`，`k = (C − 1)/(C + 1)`，四角为 0。
- 激励：脉冲仅 t = 1 施加；连续谐波点源每个时间步叠加 `amp × amplitudeMul × sin(2π·freq·t/600)`；平面波由驱动列在边界处理之后、交换之前写入 `u_next[y, x] = amp × amplitudeMul × sin(2π·freq·t/600)`（障碍格除外）。时间尺度取 600 步，使频率 8–60 全部落在通过频带内；C = 0.40 时平面波波长约 240 ÷ freq 格。
- 显示：色带档位 = bandIndex(u_cur × colorGain)；纯脉冲工况 colorGain = 6.0，其余 1.0。
- 统计：总能量 = `Σ u_cur²`（2 位小数）；峰值波高 = `max|u_cur|`（2 位小数）；活跃格数 = `|u_cur| ≥ 0.01` 的格点数。
