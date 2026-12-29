# 参考成品 · 弹道实验室（site/）

《弹道实验室 · 抛体运动仿真台》的可运行参考实现：纯静态页面，零构建、零第三方库、零网络请求。
对应需求见 [../brief.md](../brief.md) 的 R1–R16，验收口径见 [../rubric.md](../rubric.md) 的 Q1–Q14。

## 1. 如何运行

任选一种方式（都不需要 Node 构建，也不需要联网）：

```powershell
# 方式 A：直接双击 index.html（file:// 协议也能完整运行，因为没有网络请求 / 模块加载）
start index.html

# 方式 B：起一个本地静态服务（推荐，端口任选空闲的，例如 8891）
cd site
python -m http.server 8891 --bind 127.0.0.1
# 浏览器打开 127.0.0.1:8891/index.html
```

运行自动化验收（在题包根目录 `projectile-motion-lab/` 下）：

```powershell
node tests/selfcheck.mjs                          # 零依赖静态 + 数值自检，Node ≥ 18
python -X utf8 tests/e2e_playwright.py            # 无头浏览器端到端验收，并重新生成 ../screenshots/ 的 11 张截图
```

> e2e 需要 Python 3.9+、`pip install playwright` 以及本机 Chrome 或 Edge；脚本会自己在 127.0.0.1 挑一个空闲端口起静态服务，不占用 8792。

## 2. 文件说明

| 文件 | 作用 |
|---|---|
| `index.html` | 单页结构：首屏、实验台 `#lab`、多弹对比 `#compare`、目标挑战 `#challenge`、数据表 `#data`、说明 `#notes`；只引入 3 个本地脚本，无内联脚本、无内联事件、无外链 |
| `css/style.css` | 全部样式：33 个 `:root` / `:root[data-theme="dark"]` 变量（与 `assets/design-tokens.json` 逐项对应）、5 个 `@media`（1040 / 860 / 640 / 420 px 与 `prefers-reduced-motion`）、`:focus-visible`、`.skip-link`、`--tap: 44px` |
| `js/data.js` | `window.DATA`：环境、阻力档、参数范围、默认值、对比上限、曲线色、计分规则、5 个关卡；与 `assets/experiments.json` 逐字段一致（Node 下也可 `require`） |
| `js/physics.js` | `window.PHYS`：纯函数物理模块（UMD）——`idealSolution` 解析解、`simulate` RK4 数值积分（二次阻力 + 风）、`energy` / `energyDrift`、`closestApproach`、`hitScore`、`toCsv`、`normParams`，以及常量 `RINGS` / `SCORES` / `MAX_T` / `MAX_SAMPLES` |
| `js/app.js` | 界面逻辑：控件同步、预测与发射（`requestAnimationFrame` 逐帧播放）、暂停 / 继续 / 单步 +0.02 s / 重置、保存对比（≤ 3）、CSV 导出、三块 Canvas 绘制、主题持久化、挑战计分与关卡切换、Esc 收起数据表；并暴露 `window.__lab` 只读调试接口供 e2e 读取状态 |

### 数据驱动与改动方式

- 关卡、靶位、环境重力、阻力档、滑块范围与默认值都在 `js/data.js` 里，**改数据不需要改代码**。
- `js/data.js` 的内容就是 `assets/experiments.json` 的 JSON 原样赋值给 `window.DATA`；改完 JSON 后把同样的内容同步进 `data.js` 即可（自检第 3 节会逐字段深比较，确保二者一致）。
- 颜色只出现在 `css/style.css` 的变量与 `js/data.js` 的 3 个曲线色（`seriesColors`）中；`app.js` 与 `physics.js` 不硬编码颜色，Canvas 绘制时用 `getComputedStyle` 读取 CSS 变量，切换主题后画布随之重绘。
- 不保存任何用户数据到网络：主题写入 `localStorage` 的 `lab-theme` 键（读写都包在 `try/catch` 中）；对比轨迹与关卡成绩只存在内存里，刷新即清空。

### 调试接口 `window.__lab`（只供测试读取，不参与界面逻辑）

`params`、`shot`（`time / running / launched / finished / mode / levelId / target / score / params / summary`）、`saved`、`levels`、`totalScore`、`dataOpen`、`theme`，以及方法 `launch() / step() / reset() / save() / clear() / setMode(mode) / selectLevel(id) / applyTheme(theme)`。

## 3. R1–R16 → 实现 → 证据对照表

| 需求 | 实现位置（本目录） | 自检（tests/selfcheck.mjs） | e2e（tests/e2e_playwright.py） | 截图 |
|---|---|---|---|---|
| R1 参数滑块 v₀ 10–80 / θ 5–85 / h₀ 0–50（步长 1） | `index.html` 的 `#in-v0 / #in-angle / #in-h0`；`app.js` `buildSelects` 从 `DATA.limits` 回写 min/max/step | 第 2 节：4 个滑块有 label、min/max/step/value 与 limits 一致；第 3 节逐滑块比对 | 第 2 节「4 个滑块都有 label」；第 4 节改 v0 / θ / h₀ 后读数同步 | 01、08 |
| R2 四颗星球重力 | `data.js` `environments`：地球 9.81 / 月球 1.62 / 火星 3.71 / 木星 24.79；`index.html` `#in-env` | 第 3 节：4 个环境 id 与 g 值 | 第 4 节切换到月球后读数 855.3 / 123.5 / 24.69 | 01 |
| R3 发射 / 暂停 / 继续 / 重置 | `app.js` `launchOrToggle`、`resetShot`；`#btn-launch`（表单 submit）、`#btn-reset` | 第 2 节：`#btn-launch` 为 submit 按钮；第 7 节 README 覆盖 | 第 5 节：发射 → 飞行中 → 暂停 → 继续 → 已落地 → 重置；第 11 节键盘 Enter 发射 | 02 |
| R4 单步 +0.02 s | `app.js` `STEP_SECONDS = 0.02`、`stepOnce`；`#btn-step` 仅暂停时可用 | 第 2 节：`#btn-step` 存在且初始 disabled | 第 5 节：暂停后两次单步各 +0.02 s（误差 ≤ 0.002 s） | 02 |
| R5 场景画布（轨迹、地面、发射点、靶环） | `index.html` `#stage` canvas；`app.js` `drawStage` | 第 2 节：3 个 canvas 均 role=img + aria-label；第 1 节：site/ 不引用位图 | 第 1 节：#stage 非纯色（不同颜色 ≥ 4）；第 10 节挑战靶环 | 01、02、05、06 |
| R6 读数面板（射程 / 最大高度 / 飞行时间 / 实时） | `index.html` `#read-range / #read-apex / #read-tflight / #read-live`；`app.js` `renderReadouts`、`updateLiveOnly` | 第 5 节数值与界面显示一一对应 | 第 3 节初始 91.7 m / 22.9 m / 4.32 s；第 5 节落地实时读数 4.32 s · 0.0 m · 30.0 m/s | 01、02 |
| R7 aria-live 状态播报（未发射 / 飞行中 / 已暂停 / 已落地） | `#flight-status` `role=status aria-live=polite`；`#save-msg` `role=status` | 第 2 节：aria-live 区域恰 2 个、`#flight-status` 用 polite | 第 5 节逐状态断言文本；第 8 节保存提示文本 | 02 |
| R8 理想解析解与读数一致 | `physics.js` `idealSolution`；`app.js` 真空时在 `#sub-method` 注明解析解与 RK4 一致 | 第 5 节：默认 91.7431 / 22.9358 / 4.3248，7 个角度闭式对照、带 h₀ 对照、k=0 时 RK4 与解析解相对误差 < 1e-4 | 第 3、4 节读数（91.7 / 22.9 / 4.32；163.1 / 40.8 / 5.77；141.2 / 20.4 / 4.08；108.6 / 42.9 / 5.12） | 01、03 |
| R9 响应式（1440×900 与 390×844） | `style.css` 4 个宽度断点（1040 / 860 / 640 / 420）；`app.js` resize 重绘 | 第 4 节：4 个断点均出现在 `@media` | 第 13 节：390×844 无横向滚动（scrollWidth − innerWidth ≤ 1）、完整流程后仍无横向滚动 | 01、08、09、10、11 |
| R10 可访问性基础（跳过链接、label、焦点可见、触控 ≥ 44 px、减少动态效果） | `.skip-link`、`:focus-visible`、`--tap: 44px`；`app.js` `reduceMotion` | 第 2 节：跳过链接、focus-visible、`.btn` / 滑块 / 下拉 / 关卡按钮高度 ≥ --tap；第 4 节 --tap = 44px；第 2 节 prefers-reduced-motion 样式与脚本 | 第 2 节：跳过链接是 body 首个链接、所有按钮有名称、canvas 有 aria-label；第 13 节 21 个控件高度 ≥ 44 px；第 14 节 reduce 下发射即落地 | 01、08 |
| R11 主题切换与持久化 | `app.js` `initTheme` / `applyTheme`，写 `<html data-theme>` 与 `localStorage.lab-theme`；`#btn-theme` | 第 2 节：initTheme / applyTheme / data-theme / lab-theme 读写；第 4 节浅色深色各 12 色 + 3 个曲线色与 tokens 逐一相同 | 第 9 节：浅色 → 深色 → localStorage=dark → 刷新仍深色 → 切回浅色 | 07 |
| R12 二次空气阻力与风 | `physics.js` `simulate`（RK4，a = −k·|v相对|·v相对 − (0, g)）；`data.js` 4 档阻力；`#in-drag`、`#in-wind` | 第 5 节：k=0.002 / 0.008 / 0.02 数值、单调性、h₀=0 的 42 组工况阻力 ≤ 真空、风 −10…+10 单调、k=0 时风无效、步长收敛、能量衰减 | 第 7 节：k=0.008 无风 60.2 / 18.0 / 3.82，顺风 +8 → 72.1，逆风 −8 → 46.5，真空 + 风 8 → 91.7；第 12 节阻力 + 顺风发射落地 72.1 m | 06 |
| R13 多弹对比（最多 3 发，超限提示） | `data.js` `maxSaved = 3`；`app.js` `saveShot` / `removeSaved` / `clearSaved`；`#compare-body`、`#save-msg` | 第 3 节 maxSaved = 3；第 2 节 `#save-msg` role=status | 第 6 节：保存 1/3 → 2/3 → 3/3 → 第 4 次提示「轨迹已达上限（最多 3 发）」→ 删除 1 条 2/3 → 清空 0/3 | 04、11 |
| R14 双曲线（高度 y(t) 与速率 v(t)） | `index.html` `#chart-height`、`#chart-speed` 与 2 个 figcaption；`app.js` `drawChart`、`renderCharts` | 第 2 节：两张曲线图有 figcaption（高度 / 速率）；第 1 节：site/ 不引用位图 | 第 1 节：两块曲线画布非纯色；第 12 节深色下重绘 | 03、07、09 |
| R15 五关靶心挑战计分（100 / 60 / 30 / 0，每关 3 次，总分 500） | `data.js` `levels`、`scoreRules`；`physics.js` `closestApproach` / `hitScore`；`app.js` `scoreShot` / `selectLevel` / `nextLevel` / `retryLevel` | 第 3 节：5 关数据 + 5 个参考解均 100 分；第 5 节：hitScore 10 个边界值；第 6 节：closestApproach 命中 / 未命中 / 空靶 | 第 10 节：进挑战锁参数；L1 30/45/0 → 100；L2 30/45/0 → 脱靶 0；L4 32/40/0 → 100、70/40/0 与 20/45/0 脱靶 → 机会用完 → 再次发射被拦 → 重置回 3 次；L3 / L5 锁定信息；L5 45/38/8 → 100（总分 300） | 05、10 |
| R16 CSV 导出与 0.1 s 数据表 | `physics.js` `toCsv`；`app.js` `exportCsv`、`renderDataTable`、`setDataOpen`；`#btn-csv`、`#btn-data`、`#data-panel`、`#data-body` | 第 5 节：CSV 表头、行数、首末行、6 列小数位、月球长飞行 CSV；第 2 节：Escape 收起、`[hidden]` 规则 | 第 8 节：数据表 45 行、收起 / 展开、Esc 收起且焦点回到按钮、CSV 下载文件名 `projectile-earth-v0-30-angle-45-h0-0.csv`、866 行、6 列、末行 4.325,91.74,0.00 | 03、09 |

## 4. 截图清单（../screenshots/，由 e2e 自动生成；下表为文件名去掉扩展名，实际均为 png 图像）

| 文件 | 内容 |
|---|---|
| `01-home-desktop` | 1440×900 首屏：标题、卖点、数据卡与线框插画 |
| `02-launched-desktop` | 默认参数发射后飞行中的实验台（场景、读数、曲线、数据表） |
| `03-chart-data-desktop` | 落地后的双曲线与读数（实时读数停在 4.32 s） |
| `04-compare-desktop` | 保存 3 发后的对比表（真空 30/45、真空 40/45、中阻力 + 顺风 8） |
| `05-challenge-hit-desktop` | 第 1 关命中靶心 +100 后的挑战面板（总分 100、下一关按钮） |
| `06-drag-wind-desktop` | 中阻力 k=0.008 + 顺风 +8 m/s 落地后的场景与读数（72.1 m） |
| `07-theme-dark-desktop` | 深色主题下的实验台 |
| `08-mobile-home` | 390×844 首屏 |
| `09-mobile-chart` | 移动端发射落地后的曲线与读数 |
| `10-mobile-challenge` | 移动端第 1 关命中靶心后的挑战面板 |
| `11-mobile-compare` | 移动端保存 3 发后的对比表 |

## 5. 已知边界

- 月球上 80 m/s、85° 这样的极端工况在仿真上限 90 s 内不会落地：状态显示「到达 90 s 上限」，读数为截断时刻的值，不报错（见 `tests/selfcheck.mjs` 第 6 节）。
- 飞行超过 12 s 的轨迹输出采样会自动降密一次（间隔从 0.005 s 变为 0.01 s），保证样点数不超过 `2 × MAX_SAMPLES` 且覆盖到落地；CSV 与数据表按实际采样输出。
- 对比轨迹与挑战成绩只保存在内存，刷新页面即清空；只有主题会持久化到 `localStorage`。
- 字体使用系统字体栈（无网络字体）；Canvas 用 2D API 直接绘制，不依赖任何图形库。

## 6. 许可

本目录代码为原创实现，以 MIT 许可发布；页面文案、线框与视觉以 CC-BY-4.0 发布，署名 `Projectile Lab Benchmark Item`。详见 [../LICENSE](../LICENSE) 与 [../SOURCES.md](../SOURCES.md)。
