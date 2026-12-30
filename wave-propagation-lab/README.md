# 澜图波动实验室（LANTU WAVE LAB）· 波动传播交互仿真题包

一道 Visual Coding「物理与工程仿真 · 波动传播 · 中等」原创题包：委托方为虚构展馆「澜图声学馆」（虚构地址「澄湾路 21 号声学展厅」），成品是一个 120 × 80 网格上的二维波动传播交互仿真台，用 Canvas 2D 逐格填色把波高画成七档色带，支持 12 个工况预设、5 项实时调节、点击 / 拖动注波、三种边界、矩形障碍、实时统计与能量曲线、深浅主题与无障碍。

## 目录清单

| 路径 | 说明 |
| --- | --- |
| `brief.md` | 原始需求：两轮沟通 R1–R6 / R7–R12，含交付清单与验收口径 |
| `assets/presets.json` | 输入素材：12 个工况预设 w01–w12（波源、边界、障碍、波速系数、阻尼、频率、色带显示增益 colorGain、说明） |
| `assets/rules.json` | 输入素材：确定性差分规则、5 步更新顺序、三种边界写法、波源公式（相位 / 600 步）、`display` 显示增益口径、统计口径、交互与滑块上下限、第 1 步手算示例 `handCalc` |
| `assets/design-tokens.json` | 输入素材：浅 / 深各 13 个语义色、7 档波场色带、字体栈、圆角 16 / 10、版心 1240、断点 1025 / 1024 / 900 / 640、触控 44 |
| `assets/design-spec.md` | 输入素材：设计规范（色彩、色带、字阶、间距、布局、组件、无障碍、数值口径） |
| `assets/brand-logo.svg` | 输入素材：原创内联 SVG 品牌标志（同心波纹 + 中心示波点） |
| `assets/wireframe.svg` | 输入素材：桌面与手机线框图（A 波场 / B 预设 / C 统计与帮助 / D 手机竖屏） |
| `rubric.md` | 验收 rubric：恰好 14 条（视觉 4 / 功能 6 / 定量 4），每条是 / 否判定 + 验证方法 |
| `wave/index.html` | 参考成品：页面结构（页头、首屏、波面舞台、控制与统计、帮助弹窗） |
| `wave/styles.css` | 参考成品：CSS 变量、深浅主题、响应式、prefers-reduced-motion |
| `wave/app.js` | 参考成品：确定性波场引擎（可与 DOM 分离地 require 复算）+ 界面驱动 |
| `verify.mjs` | 自检脚本（Node ≥ 18，零 npm 依赖，570 项检查） |
| `tests/e2e_cdp.mjs` | 浏览器端到端验收（无头 Chrome + CDP，零 npm 依赖，29 项：T1–T25 功能与像素检查 + S1–S4 运行时截图） |
| `tests/shots_cdp.mjs` | 归档截图脚本（无头 Chrome + CDP，输出 5 张 `screenshots/shot-*.png`） |
| `screenshots/` | 验收截图 9 张：e2e 运行时 4 张（e2e-01…04）+ 归档 5 张（shot-01…05），已人工复核 |
| `SOURCES.md` | 资料来源与原创声明 |
| `VERIFICATION.md` | 验收记录（自检 570/570、e2e 29/29、修复记录、遗留边界） |
| `DIFFERENTIATION.md` | 与仓库内其他题包的差异化说明 |
| `LICENSE` | 双许可：代码 MIT + 文档 / 素材 / 截图 CC-BY-4.0 |
| `README.md` | 本文件 |

文件总数：28 个（文档与脚本 8：brief.md / rubric.md / README.md / SOURCES.md / VERIFICATION.md / DIFFERENTIATION.md / LICENSE / verify.mjs；素材 6；成品 3；测试脚本 2；截图 9 张 PNG）。交付目录 `assets/` 与 `wave/` 内位图 0 个；`screenshots/` 仅存放验收截图，不参与成品运行。

## 运行方法

- **参考成品**：直接双击 `wave/index.html` 用浏览器打开即可（纯静态、无外链、无网络请求）；或在该目录下用任意静态服务器打开 `wave/index.html`，例如 `npx serve wave`、`python -m http.server -d wave 8000`，然后访问 `http://localhost:8000/`。
- **自检脚本**：在本目录执行 `node verify.mjs`（Node ≥ 18）。全部通过时末行打印 `CHECK 570/570 PASS` 并以退出码 0 结束；有失败时打印 `FAILED: m / n` 与失败清单并以退出码 1 结束。
- **浏览器验收**：`node tests/e2e_cdp.mjs`（Node 22+，需本机 Chrome 或 Edge；可用环境变量 `CHROME_PATH` 指定路径，`CDP_PORT` 改调试端口，默认 9464）。末行 `SUMMARY 29/29 PASS · consoleErrors=0 · externalRequests=0`，退出码 0 为全部通过。
- **归档截图**：`node tests/shots_cdp.mjs`（默认端口 9465），重写 `screenshots/shot-01…05` 五张图；e2e 运行时另写 `screenshots/e2e-01…04` 四张。
- **引擎复算**：`wave/app.js` 在 Node 中可被 `require`，导出 `ASSET_PRESETS / ASSET_RULES / ASSET_TOKENS / COLS / ROWS / buildBarrierMap / createEngine / stepOnce / recomputeStats / bandIndex / colorGain`，自检脚本即用它对第 1 步手算示例、边界衰减、确定性与可见性逐项复算。

## 自检结果

执行 `node verify.mjs` 的实际输出末行：

```
CHECK 570/570 PASS
```

覆盖的检查项：

1. 四部分齐全、`wave/` 只含 index.html / styles.css / app.js、`assets/` 只允许 .json / .md / .svg、`assets/` 与 `wave/` 内零位图；
2. `rubric.md` 恰好 14 条（视觉 4 / 功能 6 / 定量 4），每条含判定与验证方法；
3. 文档禁用词扫描、`brief.md` 两轮需求与 R1–R12 齐备、品牌名；
4. 12 个预设字段合法性（边界、波速系数、阻尼、频率、波源、障碍、说明、colorGain）、id 唯一且为 w01–w12、三种边界与三类波源均覆盖、纯脉冲工况 colorGain 6.0 其余 1.0；
5. `rules.json` 的网格、稳定条件、5 步更新顺序、公式（波源 `/ 600` 时间尺度、不含 `/ 60` 残留）、`display` 显示增益说明、统计口径、注入振幅、单帧最大步数、LCG 参数与手算示例；
6. `wave/app.js` 内嵌的 `ASSET_PRESETS / ASSET_RULES / ASSET_TOKENS` 与 `assets/` 三个 JSON 深比较相等，`colorGain` 默认 1；
7. 确定性引擎复算：w01 第 1 步中心格 1.35728、四邻 0.15968、总能量 1.94、峰值 1.36、活跃格 5；w12 两次独立运行 150 步逐格相等；12 个预设各跑 60 步无 NaN / Infinity；吸收边界 w07（300 步 0.26 → 400 步 0.12 且继续衰减）、强阻尼 w11（120 步 0.05 → 240 步 0.00）、固定边界 w01（40 步 1.91）；`bandIndex` 将 −1 / 0 / +1 映射到 0 / 3 / 6 并钳制越界值；
8. 波场可见性：12 个预设各运行 60 步，按 `bandIndex(u × colorGain)` 统计偏离静水色带的格数并逐个不低于门槛（w01 500、w02 800、w03 800、w04 800、w05 500、w06 500、w07 500、w08 800、w09 150、w10 500、w11 50、w12 800）；
9. `design-tokens.json` 与 CSS 的 13 个语义色、7 档色带、圆角、版心、触控尺寸、四个断点逐一对应；浅 / 深各 16 组文字对比度全部 ≥ 4.5；
10. 页面结构：`lang="zh-CN"`、唯一 `h1`、四个地标、skip 链接、状态行与统计区 `aria-live`、画布 `role="img"` + `aria-label` + `aria-describedby`、`<dialog>` 帮助弹窗；`app.js` 引用的元素 id 全部存在于 HTML；
11. 五个滑块 `min / max / step` 与 `rules.limits` 逐项一致，各有 `label for` 与 `output`；
12. 行为要点：`requestAnimationFrame`、单帧最多 4 步、注波振幅、`pointerdown / pointermove`、`visibilitychange`、`prefers-reduced-motion`、`keydown` + `Escape`、关闭帮助后 `focus()`、`data-theme` 主题切换、引擎导出；
13. 禁用项扫描：无 `http(s)://` 外链（SVG 命名空间除外）、无 `fetch / XMLHttpRequest`、无本地存储、无 `eval / new Function / document.write`、无 `Math.random / Date.now`、无内联 `style` 属性与 `<style>` 块、无 `<img>` 与位图、无 CSS `url()`；
14. README 覆盖自检脚本、授权与四部分文件。

## 浏览器验收与截图

- `node tests/e2e_cdp.mjs`：29 项全部通过，覆盖首屏、帮助弹窗与键盘、主题切换、12 个预设切换与上一个 / 下一个、开始 / 暂停 / 重置、空格与 R 键、五个滑块与临界提示、暂停注波与拖动注波、墙内忽略、能量折线、无障碍、网络请求为零外链、控制台零错误、页面隐藏后帧率 0、手机 390×844 无横向滚动与触控 ≥ 44px、减少动态效果默认暂停、画布像素颜色多样性（T25：w02 九种、w01 七种），并输出 4 张运行时截图。
- `node tests/shots_cdp.mjs`：输出 5 张归档截图（浅色首屏、帮助弹窗、深色 w05 驻波、浅色 w10 障碍回廊、手机首屏）。
- 修复记录与逐张截图的复核结论见 `VERIFICATION.md` 第 3.3、4、5 节。

## 素材来源与授权

- 全部内容（需求文本、12 个工况、差分规则、设计变量、设计规范、品牌标志、线框图、网页代码、rubric、自检与验收脚本）均为本任务原创自编，不含真实机构、个人、地址或生产数据；展馆「澜图声学馆」、地址「澄湾路 21 号」、品牌「澜图波动实验室 / LANTU WAVE LAB」均为虚构。详见 `SOURCES.md`。
- 数学方法为公开的二维波动方程显式有限差分与一阶 Mur 吸收边界，属通用教科书方法，不含第三方代码或素材。
- 未使用任何第三方库、字体文件、图标库、图片或数据集；字体栈仅引用系统中文字体名。
- 授权：**代码（`wave/`、`verify.mjs`、`tests/`）采用 MIT License**；**文档与素材（`brief.md`、`rubric.md`、`README.md`、`SOURCES.md`、`VERIFICATION.md`、`DIFFERENTIATION.md`、`assets/` 下全部文件、`screenshots/`）采用 CC-BY-4.0**。两者均允许用于 AI 模型训练与评测，并允许改写加工，使用时请保留署名 `Lantu Wave Lab Benchmark Item`。

## 尚未验证之处

- 自检脚本与 e2e 在 Node 24 + Windows Chrome 无头模式下实测通过；Firefox、Safari 与有头浏览器的视觉细节尚未逐一验证。
- 未用真实读屏软件朗读验证，只按 ARIA 属性与角色断言；手机端为 390×844 视口模拟，未做真机触摸实测。
- 帧率读数依赖 `requestAnimationFrame` 时间戳，实际数值随设备性能变化；自检未覆盖帧率数值本身。
- 吸收边界与强阻尼工况长时间运行后波场按设计回到静水档，属预期行为；可见性门槛按 60 步统计。
- 指针坐标到格点的换算在 1440×900 与 390×844 两个视口验证，极端缩放比例尚未覆盖。