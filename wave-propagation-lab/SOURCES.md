# 资料来源与原创声明（SOURCES）

## 1. 一句话结论

本目录内全部内容——虚构品牌「澜图波动实验室 LANTU WAVE LAB」、虚构展馆「澜图声学馆」（虚构地址「澄湾路 21 号声学展厅」）、12 个波动工况预设、确定性差分规则、设计变量与设计规范、品牌标志、线框图、页面文案、截图与文档——均为**原创**，未使用任何第三方素材、字体文件、图标库、图形库、真实企业信息或真实个人数据；差分规则与数值不来自任何真实仿真软件、声学产品或生产库。

## 2. 虚构品牌与设定

- 名称：**澜图波动实验室（LANTU WAVE LAB）**，设定为虚构展馆「澜图声学馆」的常设展区「看见声音」交互仿真台（虚构演示委托）。
- 品牌徽标（同心波纹 + 中心示波点）、色带图例、能量折线、线框图（桌面 1440 宽与手机竖屏）均为自绘内联 SVG / CSS，无位图、无图标库、无外部字体文件。
- 文案里的「馆方」「观众」等均为泛化描述，未使用任何真实姓名、机构、地址、邮箱或标识。

## 3. 数据来源与口径

- `assets/presets.json`：12 个工况预设 w01–w12，每个含 id、name、boundary（fixed / free / absorbing）、c（波速系数 0.40 或 0.45）、damping（0.970–0.9995）、freq（15–48）、colorGain（色带显示增益）、sources（脉冲 / 谐波 / 平面波源）、barriers（矩形障碍）与 description。默认 w01「静水单脉冲」；纯脉冲工况 w01 / w06 / w07 / w10 / w11 / w12 的 colorGain 为 6.0，其余为 1.0。
- `assets/rules.json`：网格 120 × 80（9600 格）；时间步 t 从 1 开始；内部格点 `u_next = (2·u_cur − u_prev + C²·(四邻和 − 4·u_cur)) × damping`，障碍格 u_next = 0；固定边界四边归零；自由边界越界邻居坐标钳制到格内；吸收边界用一阶 Mur 条件 `u_next[b] = (u_cur[inner] + k·(u_next[inner] − u_cur[b])) × damping`，`k = (C − 1)/(C + 1)`，四角归零；LCG 参数 a = 1664525、c = 1013904223、m = 4294967296、种子 20260101；单帧最多 4 步。
- 波源口径：单脉冲仅 t = 1 时 `u_cur += amp × amplitudeMul`；谐波点源每个时间步 `u_cur += amp × amplitudeMul × sin(2π · freq · t / 600)`；平面波在每个时间步的边界处理之后、交换之前，把驱动列写成 `u_next[y, x] = amp × amplitudeMul × sin(2π · freq · t / 600)`（Dirichlet 驱动列，障碍格除外）。时间尺度 600 步使频率 8–60 全部落在通过频带内。
- 显示口径：`rules.display` 说明「显示波高 v = clamp(u × colorGain, −1, 1)，色带档位 bandIndex(u × colorGain) 取 0–6」。colorGain 只影响着色，不改变 u_cur、总能量、峰值波高、活跃格数与手算示例。
- 手算样例（rules.handCalc，w01 第 1 步）：波源在 (60, 40)，C = 0.40、damping = 0.998；第 1 步中心格 u = 1.35728，四邻格 0.15968，总能量 1.94、峰值 1.36、活跃格数 5；相关数值由 `verify.mjs` 直接 require `wave/app.js` 复算比对。
- `wave/app.js` 内置的 `ASSET_PRESETS` / `ASSET_RULES` / `ASSET_TOKENS` 与 `presets.json`、`rules.json`、`design-tokens.json` 逐字段深比较一致（`verify.mjs` 校验），因此资产文件是唯一数据源。

## 4. 图形、代码与设计

- `assets/design-tokens.json` 定义浅 / 深各 13 个语义色、7 档波面色带（`waveLight` / `waveDark`）、字体栈、圆角、版心、断点（1025 / 1024 / 900 / 640）与触控尺寸（44px）；`wave/styles.css` 与之逐项对应（`verify.mjs` 校验），浅 / 深各 16 组对比度不低于 4.5:1。
- `assets/design-spec.md`、`assets/wireframe.svg`、`assets/brand-logo.svg` 为原创设计文档与矢量图。
- 波场由 `wave/app.js` 用 Canvas 2D 的 `fillRect` 按 6 × 6 像素逐格填色（画布 720 × 480），无 WebGL、无位图、无图表库。
- `wave/` 的 HTML / CSS / JS、`verify.mjs`、`tests/e2e_cdp.mjs`、`tests/shots_cdp.mjs` 均为原创手写，零第三方库、零框架、零构建、零网络请求、零浏览器存储。

## 5. 第三方依赖

无。成品在浏览器中直接打开 `wave/index.html` 即可运行；自检与浏览器验收脚本只依赖 Node ≥ 18（e2e 与截图脚本另需本机 Chrome 或 Edge，通过 CDP 驱动，不安装任何 npm 包、不联网）。

## 6. 许可

见 `LICENSE`：代码（`wave/`、`verify.mjs`、`tests/`）为 MIT；文档、素材与截图（`brief.md`、`rubric.md`、`README.md`、`SOURCES.md`、`VERIFICATION.md`、`DIFFERENTIATION.md`、`assets/`、`screenshots/`）为 CC-BY-4.0，署名 `Lantu Wave Lab Benchmark Item`。