# 输入素材说明（assets/）

本目录是《弹道实验室 · 抛体运动仿真台》的**输入素材**，对应委托方「长风科创实验室」随需求一并提供的设计交接件。所有文件均为本项目原创，授权见仓库根目录 `LICENSE`（文档与美术 CC-BY-4.0）。

| 文件 | 用途 | 谁在用 |
| --- | --- | --- |
| `design-tokens.json` | 浅色 / 深色两套语义配色（12 个颜色键）、曲线色 `series`、圆角 `radius`、版心 `wrap`、四个断点、字体、间距刻度、触控目标尺寸 `target` | `site/css/style.css` 中的 CSS 自定义属性与它逐项相等（键 → 变量名见文件里的 `keyMap`） |
| `experiments.json` | 4 个星球重力预设、4 档阻力、参数范围与默认值、最多保存数、计分规则、5 关挑战的靶位与提示 | `site/js/data.js` 与它逐字段一致；界面上的下拉选项、滑块范围、关卡与靶环都从这里读取 |
| `wireframes.svg` | 四格低保真线框：A 桌面主界面、B 对比视图与超限提示、C 目标挑战、D 手机竖屏纵向顺序 | 布局与信息层级的依据；不要求像素级还原，但各区域、按钮与状态提示必须出现 |
| `design-notes.md` | 本文件：素材用途、字段约定、改写约定 | 人与模型阅读 |

## 一、design-tokens.json 字段约定

- 颜色键（浅色与深色各一套，键名相同）：`bg` 页面底色、`surface` 卡片底色、`surface2` 次级底色、`ink` 正文、`muted` 次要文字、`line` 描边、`accent` 主强调色、`accentInk` 强调色上的文字、`ok` 成功/命中、`warn` 警示、`sky` 画布天空、`grid` 网格线。
- `series`：三条对比轨迹的固定颜色顺序（第 1、2、3 发）。浅色与深色主题共用同一组曲线色，保证截图里同一条轨迹的颜色不随主题改变。
- `radius`（px）用于卡片与按钮圆角；`wrap`（px）是内容版心最大宽度；`breakpoints` 四个数值依次对应 `:root` 无媒体查询时的桌面、`≤1040px`、`≤860px`、`≤640px`、`≤420px` 的调整。
- `font.sans` / `font.mono` 为字体族字符串，原样写入 CSS 变量 `--font-sans` / `--font-mono`；不加载任何网络字体。
- `keyMap` 是颜色键到 CSS 变量名的映射（`surface2 → --surface-2`，`accentInk → --accent-ink`）。

## 二、experiments.json 字段约定

- `environments[]`：`id / name / g（m/s²）/ note`。g 取常见教科书近似值。
- `dragPresets[]`：`id / name / k（1/m）/ note`。阻力模型为二次阻力：`a = −k·|v相对|·v相对`，`v相对 = v − (风, 0)`；`k = 0` 时退化为理想抛体，与解析解一致。
- `limits`：滑块范围、步长与默认值（`v0` m/s、`angleDeg` 度、`h0` 米、`wind` m/s，风速沿 +x 为正）。
- `defaults`：初始参数（30 m/s、45°、h₀ = 0、地球、真空、无风）。
- `maxSaved`：对比区最多保存 3 发轨迹。
- `seriesColors`：与 `design-tokens.json` 的 `series` 相同（运行时以 data.js 的 `seriesColors` 为准）。
- `scoreRules`：靶环比例 `rings = [0.34, 0.67, 1.0]`（最近距离 ÷ 靶半径），对应 100 / 60 / 30 / 0 分；每关 3 次机会。
- `levels[]`：`id（1–5）/ name / environment / drag / wind / target { x, y, r } / attempts / hint`。关卡内**环境、阻力、风被锁定**，学员只能调 `v0`、`angleDeg`、`h0`。靶心位置都在对应关卡的参考抛物线（下降段）上，且上下浮空、不贴地。**参考解不写进素材**，由验收方按 `rubric.md` 与 `VERIFICATION.md` 中的记录复核。
- `notes`：坐标与模型的文字约定（x 向右、y 向上、发射点 (0, h₀)）。

## 三、改写约定（给后续二次加工的团队）

1. 可以自由改名、改配色、增删关卡、改常数；请保持 `experiments.json` 与 `site/js/data.js` 的字段一致（自检脚本会做深比较），并同步更新 `site/index.html` 中的静态文案与 `rubric.md` 的数值口径。
2. 新增关卡时，靶心必须落在某条合法参数组合的轨迹上或离其不超过 0.34·r，且在重力方向上浮空（`y − r ≥ r`）；把关卡参数与参考解一并记入 `VERIFICATION.md`。
3. 不要把任何外链资源、网络字体、统计脚本或真实数据写进 `site/`；本成品承诺零外链、零第三方依赖、离线可运行。
4. 素材与成品的署名格式见 `LICENSE`；转载或再分发时保留 `SOURCES.md` 与 `LICENSE`。
