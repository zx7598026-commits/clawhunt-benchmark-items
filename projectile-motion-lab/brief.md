# 原始需求 · 《弹道实验室 · 抛体运动仿真台》

> 委托方：**长风科创实验室**（虚构机构，用于教学演示与基准评测，不对应任何真实单位）
> 任务类型：物理与工程仿真 · 抛体运动 · 专家
> 交付形态：纯静态网站（HTML + CSS + 原生 JavaScript，零构建、零第三方库、零网络请求，离线可运行）
> 配套文件：输入素材见 [assets/](assets/)，参考成品见 [site/](site/)，验收标准见 [rubric.md](rubric.md)

## 1. 背景

长风科创实验室要给中学与大学先修阶段的学生做一个「抛体运动」互动实验页：学生调一调初速度、发射角和发射高度，就能看到小球在地球、月球、火星、木星上划出怎样的抛物线；再打开空气阻力与风，比较理想解析解与数值积分的差别；最后用「命中靶心」小挑战检验直觉，并能导出数据做课后练习。

委托分**两轮**下达：第一轮（初版）先把单发实验台做对、做稳；第二轮（评审追加）加入阻力与风、多弹对比、双曲线、五关挑战、CSV 与数据表。两轮需求共同构成最终验收范围。

- **第一轮 · 初版委托**（2026-12-18）：单发抛体实验台——参数、发射控制、场景画布、读数、解析解、响应式、可访问性、主题。对应 R1–R11。
- **第二轮 · 评审追加**（2026-12-22）：把「能算」升级为「能比较、能挑战、能导出」——空气阻力与风、多弹对比、双曲线、五关靶心挑战、CSV 与 0.1 s 数据表。对应 R12–R16。

## 2. 第一轮需求（初版）

#### R1 参数滑块

提供 3 个滑块调节初速度 v₀（10–80 m/s，步长 1）、发射角 θ（5°–85°，步长 1）、发射高度 h₀（0–50 m，步长 1），每个滑块配 `<label for>`、当前值输出与范围提示；默认 v₀ = 30 m/s、θ = 45°、h₀ = 0。范围、步长与默认值必须由数据文件 `js/data.js` 驱动（与 `assets/experiments.json` 一致），不得散落在多处硬编码。

#### R2 四颗星球的重力

内置 4 个环境：地球 g = 9.81、月球 1.62、火星 3.71、木星 24.79（单位 m/s²）。用下拉框选择，切换后读数、曲线与数据表立即重算。

#### R3 发射 / 暂停 / 继续 / 重置

点「发射」后小球从发射点 (0, h₀) 沿预测轨迹飞行；飞行中按钮变「暂停」，暂停后变「继续」，落地后回到「发射」；点「重置」回到未发射的预测状态。整个流程只用一个主按钮，避免多个按钮状态互相打架。

#### R4 单步 +0.02 秒

暂停状态下可以点「单步 +0.02 s」把时间向前推进 0.02 秒并刷新场景与实时读数；飞行中、未发射或已落地时该按钮禁用。

#### R5 场景画布

用 Canvas 2D 画出带网格与刻度的场景：地面、发射点、发射方向指示、预测轨迹（虚线）与已播放轨迹（实线）、飞行中的小球；挑战模式下额外画出同心靶环。画布必须响应容器宽度变化重新绘制。

#### R6 读数面板

场景下方显示 4 组读数：射程 R（保留 1 位小数，单位 m）、最大高度 H（1 位小数，m）、飞行时间 T（2 位小数，s）、实时「时间 / 高度 / 速率」（t 2 位小数，y 1 位小数，速率 1 位小数）。未发射时是预测值，落地后改为「本次结果」，并在 `#sub-method` 说明预测方法（真空时注明解析解与 RK4 一致，有阻力时注明 k 与风）。

#### R7 状态播报（aria-live）

发射状态用带 `role="status"` 与 `aria-live="polite"` 的胶囊播报：未发射 / 飞行中 / 已暂停 / 已落地（超过 90 s 未落地时为「到达 90 s 上限」）。保存提示用单独的 `role="status"` 区域播报。全页 aria-live 区域不超过 2 个，避免重复朗读。

#### R8 理想解析解与读数一致

真空无风时给出教科书的解析解并与界面读数一致：R = v₀²·sin(2θ)/g、H = h₀ + v₀²·sin²θ/(2g)、T = (v₀·sinθ + √(v₀²·sin²θ + 2g·h₀)) / g。默认参数下 R = 91.7431 m、H = 22.9358 m、T = 4.3248 s（界面显示 91.7 m / 22.9 m / 4.32 s）。数值积分（RK4，步长 0.001 s）在真空下必须与解析解一致（相对误差 < 1e-4）。

#### R9 响应式

在 1440×900 桌面与 390×844 手机两种视口下完整可用：桌面双栏（左控件、右场景与曲线），窄屏单列（场景在上、控件在下），页面不出现横向滚动。断点取 1040 / 860 / 640 / 420 px。

#### R10 可访问性基础

- 页面第一个链接是「跳到主要内容」的跳过链接，聚焦后可见；`<main id="main">` 可被跳过链接定位。
- 每个滑块、下拉框都有 `<label for>` 关联；每张画布有 `role="img"` 与描述性 `aria-label`。
- 所有可交互控件有可见的 `:focus-visible` 焦点样式；按钮有可读名称。
- 主要按钮、滑块、下拉框、关卡按钮的触控高度不小于 44 px（CSS 变量 `--tap`）。
- 尊重 `prefers-reduced-motion: reduce`：开启后点「发射」直接给出最终轨迹与结果，不做逐帧动画。

#### R11 主题切换与持久化

右上角按钮在浅色与深色之间切换：切换时同时更新 `<html data-theme>`、按钮文字与 `aria-pressed`、`aria-label`，并写入 `localStorage` 的 `lab-theme` 键；再次打开页面时恢复上次选择。没有存储值时跟随系统 `prefers-color-scheme`。浅色与深色两套颜色都必须来自 `css/style.css` 的 CSS 变量，并与 `assets/design-tokens.json` 逐项一致。

## 3. 第二轮需求（评审追加）

#### R12 空气阻力与风

- 阻力下拉 4 档：真空 k = 0、轻阻力 0.002、中阻力 0.008、强阻力 0.02（单位 1/m）。
- 二次阻力模型：a = −k·|v相对|·v相对 − (0, g)，其中 v相对 = v − (风, 0)；用 RK4 数值积分，步长 0.001 s，落地时刻线性插值。
- 风速滑块 −10…+10 m/s（步长 0.5），沿 +x 方向为正（顺风）；**k = 0 时风不影响轨迹**。
- 有阻力时射程、最大高度、飞行时间随 k 增大而减小；顺风增射程、逆风减射程；可用单位质量机械能衰减（初始 450 J/kg，k = 0.008 终值约 215.6 J/kg）辅助判断积分可信度。
- 极端工况（月球 80 m/s、85° 在 90 s 内不落地；长飞行自动降密；非法输入钳制）不得报错或产生 NaN。

#### R13 多弹对比（最多 3 发）

一次发射完成后点「保存到对比」把该轨迹存入对比表（固定颜色，依次使用 3 个曲线色）；最多 3 发，第 4 次保存必须被拒绝并提示「轨迹已达上限（最多 3 发），请先清空对比或删除一条。」。每行末尾可「删除」单条，「清空对比」一次清空；已保存轨迹以半透明曲线叠加在场景与曲线上，表格列出参数与射程 / 最大高度 / 飞行时间。

#### R14 双曲线

实验台下方并排两张曲线图：高度 y(t) 与速率 |v|(t)，均以时间为横轴；已保存轨迹以固定颜色叠加，当前轨迹高亮，已发射时用竖虚线与圆点标出当前播放时刻。每张图配 `<figcaption>`（分别含「高度」「速率」）。主题切换后曲线随配色重绘。

#### R15 五关「命中靶心」挑战

- 5 个关卡（第 1 关 标准抛物线 / 第 2 关 高台抛射 / 第 3 关 月球任务 / 第 4 关 逆风投送 / 第 5 关 火星远征），靶位与锁定参数见 `js/data.js`。
- 进入挑战模式后，环境、阻力与风由当前关卡锁定并禁用相应控件，只开放初速度、发射角、发射高度；切换关卡时参数重置为默认值并套用本关锁定项。
- 落地后按整条轨迹与靶心的最近距离 d 与靶半径 r 的比值计分：d/r ≤ 0.34 靶心 100 分；≤ 0.67 内环 60 分；≤ 1.0 外环 30 分；否则脱靶 0 分。
- 每关 3 次机会，取最佳成绩计入总分（满分 500）；机会用完时再发射要被拦下并提示，提供「重置本关机会」；通关且不是最后一关时出现「下一关」。

#### R16 CSV 导出与 0.1 s 数据表

- 数据表按每 0.1 s 采样当前预测 / 实际轨迹，末行固定为落地瞬间（默认工况 45 行：t = 0.0 … 4.3 各一行 + 4.325 落地行）。
- 「收起数据表 / 展开数据表」按钮切换显示并同步 `aria-expanded`；按 `Esc` 收起；面板收起由 `[hidden]` 控制。
- 「导出 CSV」下载完整采样点（默认工况 866 行数据点，含落地行），表头固定为 `t,x,y,vx,vy,speed`，t 保留 3 位小数、其余 2 位；文件名形如 `projectile-earth-v0-30-angle-45-h0-0.csv`；导出后在保存提示区域反馈「已导出 CSV：N 个采样点。」。

## 4. R → 实现 → rubric 映射表

| 需求 | 实现位置 | 验收条目（rubric） |
|---|---|---|
| R1 参数滑块 | `site/index.html` #in-v0 / #in-angle / #in-h0；`site/js/data.js` limits；`site/js/app.js` buildSelects | Q5、Q1 |
| R2 四颗星球重力 | `site/js/data.js` environments；`#in-env` | Q7、Q5 |
| R3 发射 / 暂停 / 继续 / 重置 | `site/js/app.js` launchOrToggle / resetShot；`#btn-launch` / `#btn-reset` | Q6 |
| R4 单步 +0.02 s | `site/js/app.js` STEP_SECONDS / stepOnce；`#btn-step` | Q6 |
| R5 场景画布 | `site/index.html` #stage；`site/js/app.js` drawStage | Q2、Q9 |
| R6 读数面板 | `#read-range / #read-apex / #read-tflight / #read-live / #sub-method` | Q2、Q11 |
| R7 aria-live 状态播报 | `#flight-status`（role=status aria-live=polite）、`#save-msg`（role=status） | Q7、Q10 |
| R8 理想解析解与读数一致 | `site/js/physics.js` idealSolution / simulate；`#sub-method` | Q11 |
| R9 响应式 | `site/css/style.css` 断点 1040 / 860 / 640 / 420 | Q4、Q1 |
| R10 可访问性基础 | `.skip-link`、`:focus-visible`、`--tap: 44px`、`prefers-reduced-motion`、`app.js` reduceMotion | Q3、Q4、Q10 |
| R11 主题切换与持久化 | `app.js` initTheme / applyTheme；`localStorage` 键 `lab-theme`；#btn-theme | Q1、Q10 |
| R12 二次阻力与风 | `physics.js` simulate（RK4 + 阻力 + 风）；`data.js` dragPresets；`#in-drag` / `#in-wind` | Q7、Q12、Q13 |
| R13 多弹对比 ≤ 3 | `app.js` saveShot / removeSaved / clearSaved；`#compare-body`、`#save-msg` | Q8、Q14 |
| R14 双曲线 | `#chart-height` / `#chart-speed`；`app.js` drawChart | Q2、Q8 |
| R15 五关靶心挑战 | `data.js` levels / scoreRules；`physics.js` closestApproach / hitScore；`app.js` scoreShot / selectLevel / nextLevel / retryLevel | Q9、Q13、Q14 |
| R16 CSV 与 0.1 s 数据表 | `physics.js` toCsv；`app.js` exportCsv / renderDataTable / setDataOpen；`#btn-csv`、`#btn-data`、`#data-panel` | Q10、Q14 |

> 映射表说明：rubric 的 14 条按「视觉 Q1–Q4 / 功能 Q5–Q10 / 定量 Q11–Q14」分组，每条给出判定为「是」与「否」的口径、验证方法与证据索引，见 [rubric.md](rubric.md)。

## 5. 约束与非目标

**硬约束**

- 纯静态：只有 HTML + CSS + 原生 JavaScript（ES5 语法风格，无构建步骤），直接打开 `index.html` 即可运行。
- 零外链：不引用任何 CDN、网络字体、第三方脚本、图片或统计；不调用 `fetch / XMLHttpRequest / WebSocket / sendBeacon`。
- 零位图：图形由内联 SVG 与 Canvas 2D 现场绘制；站点图标用内联 data-URI SVG。
- 数据驱动：环境、阻力档、滑块范围与默认值、关卡靶位、计分规则、对比上限、曲线色集中在 `js/data.js`，并与 `assets/experiments.json` 逐字段一致。
- 物理正确：真空下数值解与解析解一致（相对误差 < 1e-4）；有阻力时能量单调损失；步长收敛。
- 不使用「占位」类文案：所有可见文字都是最终成品内容。
- 不泄露任何凭证：页面、脚本、文档中不得出现令牌、密钥、口令或私有接口地址。

**非目标（本轮不做）**

- 不做用户账号、登录、云端保存或排行榜；对比轨迹与挑战成绩只保存在当前页面内存中（刷新即清空）。
- 不做真实空气动力学（马赫数、雷诺数、升力、自转）；只做二次阻力 + 水平风的质点模型。
- 不做 3D、不做移动端原生 App、不做多语言切换（界面为简体中文）。
- 不写入 `localStorage` 的业务数据只有主题；不收集任何埋点或统计数据。

## 6. 交付物清单

| 类别 | 位置 |
|---|---|
| 原始需求（本文件） | `brief.md` |
| 输入素材 | `assets/design-tokens.json`、`assets/experiments.json`、`assets/wireframes.svg`、`assets/design-notes.md` |
| 可参考成品 | `site/index.html`、`site/css/style.css`、`site/js/data.js`、`site/js/physics.js`、`site/js/app.js`、`site/README.md` |
| 验收标准 | `rubric.md` |
| 自动化验证 | `tests/selfcheck.mjs`、`tests/e2e_playwright.py`、`screenshots/`（11 张） |
| 来源、许可与说明 | `SOURCES.md`、`LICENSE`、`VERIFICATION.md`、`DIFFERENTIATION.md`、`README.md` |
