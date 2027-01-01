# 墨岭 · 粒子山水台

> 任务 12 · 3D 场景 · 粒子艺术 · Visual Coding · 专家（原创题包）。虚构场馆「云溪市美术馆」开馆展《墨岭》、虚构出品方「砚溪数字艺术社」、四个形态、三套色板与全部文案均为原创虚构，无真实场馆、艺术家、作品或数据。

## 一、这是什么

一道完整的「3D 场景 · 粒子艺术」专家题：

1. **原始需求**：`brief.md`（两轮 R1–R12：基础委托 + 改版追加）；
2. **输入素材**：`assets/` 下的场景数据、设计代币、规则公式与手算样例、美术方向参考板、标识与手算样例数据；
3. **参考成品**：`inkland/` 下的纯静态网页，**只用原生 WebGL 1.0 点精灵**（无 three.js / pixi / 任何库）渲染约 1.2 万颗墨点组成的四种水墨山水形态，带 72 秒 9 节拍展演、毛笔力场、环绕相机、色板与粒子数切换；
4. **验收 rubric**：`rubric.md`（恰好 14 条：视觉 4 / 功能 6 / 定量 4，每条含判定与验证方法）。

## 二、目录清单（29 个文件：8 份根文档与脚本 + 1 测试 + 7 素材 + 4 成品 + 9 截图）

```
inkland-particles/
├── brief.md                  原始需求 R1–R12（两轮）
├── rubric.md                 验收 rubric 14 条（视觉 4 / 功能 6 / 定量 4）
├── README.md                 本文件
├── SOURCES.md                素材来源与授权逐项清单
├── LICENSE                   双授权（代码 MIT / 文档与素材 CC-BY-4.0）
├── verify.mjs                自检脚本（node verify.mjs）
├── DIFFERENTIATION.md        与仓库内其它粒子 / 3D 题的去重与差异化说明
├── VERIFICATION.md           复跑方法、实测结果、Freecode 验收修复记录、未覆盖项
├── tests/
│   └── e2e_cdp.mjs           无头 Chrome 端到端验收（50 项，零依赖，Node 22+）
├── assets/
│   ├── scenes.json           4 形态（ridge / fall / plum / drift）、3 色板（mo / dai / zhe）、9 节拍 72 秒、物理参数
│   ├── design-tokens.json    16 色 + 字阶 / 间距 / 圆角 + 12 条对比度记录
│   ├── rules.md              PRNG、形态生成、墨色分档、流场、指针力、积分、投影、digest、序列公式 + 5 个手算样例
│   ├── design-spec.md        美术方向、造型、墨档与点大小、相机、展演、界面、无障碍、性能
│   ├── reference-board.svg   原创美术方向参考板（1440×900：四形态点阵小稿 + 色板 + 印章 + 题字）
│   ├── logo.svg              原创标识（朱砂印章 + 山形）
│   └── worked.json           digest / 投影 / 指针力 / 节拍 / 墨色分档样例
├── inkland/
│   ├── index.html            页面结构（独立 CSS，无内联样式、无外链）
│   ├── styles.css            宣纸浅底主题、1440 两栏 → 390 单列、reduced-motion
│   ├── data.js               globalThis.INK_SCENES（与 assets/scenes.json 完全一致）
│   └── app.js                纯函数引擎（可 require）+ 原生 WebGL 1.0 点精灵渲染与交互
└── screenshots/              9 张归档截图（7 张 1440×900 四形态三色板实渲染 + 手机 390 全页 + 无 WebGL 降级）
```

## 三、运行方法

**打开参考成品**：无需构建、无需安装依赖、不联网。

- 直接双击或用浏览器打开 `inkland/index.html`（`file://` 即可；页面不发起任何网络请求）；
- 或者起任意静态服务器：`npx serve inkland` / `python -m http.server` 后访问 `index.html`；
- 需要浏览器支持 WebGL 1.0；不支持时画布位置会出现 `#gl-fallback` 文字提示，侧栏控件仍可点。

**跑自检**：在 `inkland-particles/` 目录下执行

```
node verify.mjs
```

末行输出 `CHECK 168/168 PASS`，退出码 0。

**跑浏览器端到端**（需 Node 22+ 与本机 Chrome，零 npm 依赖）：

```
node tests/e2e_cdp.mjs
```

末行输出 `E2E 50/50 PASS`，退出码 0；加环境变量 `E2E_SHOTS=<目录>` 可同时写出手机全页与无 WebGL 降级两张截图。

**手动复核单个数值**：

```
node -e "const e=require('./inkland/app.js');const s=require('./assets/scenes.json');console.log(e.timelineAt(s.sequence,12))"
```

## 四、自检结果

最后一次实跑 `node verify.mjs`（Node v24，Windows）：

```
CHECK 168/168 PASS
```

自检覆盖 9 组：

1. 四部分的 17 个原始文件存在且非空（brief / rubric / README / SOURCES / LICENSE / verify.mjs、assets 7 个、inkland 4 个）；
2. `rubric.md` 恰 14 条（视觉 4 / 功能 6 / 定量 4），每条有「判定」与「验证方法」，编号覆盖 V1–V4、F1–F6、Q1–Q4；
3. 场景数据：形态恰 4 个且 id 为 ridge / fall / plum / drift、`toneMix` 六项非负且和为 1、`bounds` 三轴有限递增、**生成器抽查 4000 颗/形态全部落在 bounds 内**；色板恰 3 套且 6 色 + paper 均为合法 hex；节拍 ≥ 8、t 严格递增、总时长 72 ≥ 64、字段齐全且 4 形态 3 色板都出现过；粒子档位 [6000, 12000, 20000]、默认 12000、dt = 1/60、物理参数为正、toneStyle 覆盖 6 档；
4. 引擎导出面：`mulberry32 / toneColor / toneOf / shapeTarget / inkToneOf / createSim / stepSim / advance / digest / flowAt / pointerForce / perspective / lookAt / projectPoint / orbitCamera / timelineAt / easeValue` 齐全，PRNG 与 ease 关键值、toneColor 与 toneOf 等价性正确；
5. `worked.json` 复算（容差 1e-4）：4 形态 × 0 / 60 / 120 步 digest（质心、惯性张量、速度和、checksum）、10 相机 × 9 世界点 = 90 条投影（含 32 条 `visible=false`，t=0 原点落在 720,450）、7 个指针力样例（吸引 / 排斥 / 零向量 / r = R 边界）、12 个 `timelineAt` 时间点（含节拍点与节拍之间、末尾 done）、4 形态前 600 颗墨色分档计数与 `toneMix × 600` 误差 ≤ 1 颗；形态生成与 createSim 的确定性复核；
6. 静态扫描（`index.html` / `styles.css` / `app.js` / `data.js`）：无 `http://` `https://`、`fetch(`、`XMLHttpRequest`、`localStorage`、`sessionStorage`、`eval(`、`new Function`、`document.write`、`Math.random`、`Date.now(`、three.js / pixi；HTML 无内联 `style=` 与 `<style>`；只用原生 WebGL 上下文；点精灵用 `gl_PointCoord` / `gl_PointSize` / `smoothstep`、开启混合与深度测试；无 `createTexture` / `texImage2D`（不做位图贴图）；全目录无位图文件；
7. `data.js` 的 `INK_SCENES` 与 `assets/scenes.json` 全等；`index.html` 引用的本地资源存在；`app.js` 里 `$()` / `bind()` 用到的每个元素 id 都在 `index.html` 中；页面含 `gl-fallback`、`aria-live="polite"`、`role="dialog"` 弹窗、`prefers-reduced-motion`；
8. 设计代币 16 色、12 条对比度全部达标、CSS 使用主色、色板 paper 与 tokens 一致；`reference-board.svg` 为 1440×900 自绘矢量、`logo.svg` 自绘 path 且都无外链；`brief.md` R1–R12 两轮齐全；`rules.md` 含关键公式与 ≥ 3 个手算样例；`design-spec.md` 覆盖墨色五阶 / 点精灵 / 布局 / 无障碍；`LICENSE` 双授权含训练条款；`SOURCES.md` 逐项列出；
9. 全部文本文件禁用词扫描；`README.md` 记录自检命令、结果行、授权与未覆盖范围。

**另外实际跑过的验证**（硬件与环境见 VERIFICATION.md）：

- `node --check inkland/app.js`：语法通过；
- Node 桩环境（假 DOM + 假 WebGL 上下文）对页面整条链路做冒烟测试，**35 项全过**：data.js 注入、默认读数（12000 颗 / 远山叠嶂 / 墨色 / 节拍 1/9）、播放推进与暂停冻结、形态 / 色板 / 档位按钮切换（含 `aria-live` 播报）、三条滑杆读数、笔触模式与自转开关、拖动 120px 改变 yaw、滚轮改变 dist、相机复位回 yaw 18.0°、键盘 1–4 / 空格 / H / Esc、帮助弹窗开关、重播、长播放进入后续节拍、画布 `aria-label` 更新；
- `worked.json` 的数值与 `rules.md` 第 10 节 5 个手算样例交叉核对（单步更新、指针力、投影、节拍插值、digest）；
- Freecode 另写的独立复算脚本（不复用 verify.mjs）：digest、投影、指针力、节拍、墨色分档 **633 项 0 不一致**；
- `node tests/e2e_cdp.mjs`（无头 Chrome 159 + SwiftShader 真实 WebGL）：**E2E 50/50 PASS** —— 桌面 1440 真实交互 40 项、手机 390×844 4 项、reduced-motion 3 项、WebGL 禁用降级 3 项；
- 真实渲染读数：canvas 964×603@1440×900，12000 档 56–57 fps、20000 档 57 fps，控制台 0 错误；人眼核验 screenshots/ 下 7 张 1440×900 形态截图（四形态三色板轮廓可辨）。

**Freecode 验收修复的缺陷**（初稿阶段自报的未验证项已在本机无头 Chrome 真实 WebGL 环境中补测，详见 `VERIFICATION.md`）：

1. **点精灵过大**：着色器按像素计点大小，而 toneStyle.size 原填 1.5–3.2 被当作像素乘数，每颗墨点 50–110px。已改为世界坐标量级 0.24 / 0.185 / 0.145 / 0.11 / 0.08（朱砂 0.15），同步 rules.md、design-spec.md、rubric.md V3。
2. **展演中飞瀑、墨梅被裁切**：第 3–6 拍相机 dist 原为 20–22。已把 9 拍 dist 改为 26 / 26 / 27 / 25 / 23 / 22 / 25 / 24 / 27，重新生成 worked.json 的 timeline 与 projections，同步 verify.mjs、rules.md、design-spec.md、rubric.md Q4。
3. **暂停没有真正冻结**：原实现暂停后仍推进物理步，且自转默认开导致相机漂移。已改为暂停时冻结物理步与相机、自转默认关且仅在暂停 / 静止状态生效；暂停期间手动切形态 / 色板、拨滑杆、移动笔触会唤醒粒子游动约 1.5 秒再冻结。同步 design-spec.md。
4. **WebGL 降级时提示不可见**：隐藏画布后容器高度塌陷。已给容器加 is-fallback（min-height: 300px），提示块完整可见。

**仍未覆盖**（如实列出）：

- **真实 GPU 硬件与其它浏览器内核**：只在 Windows 无头 Chrome 159 + SwiftShader 软件 WebGL 下实测；Firefox / Safari / Edge 与真实显卡驱动未逐一验证；
- **真实触屏设备**：390 宽仅以视口模拟布局与渲染，未做实体触屏的手势测试；双指缩放不在设计范围（见第六节）；
- **帧率数字为软件渲染读数**（12000 档 56–57 fps、20000 档 57 fps），未做多设备性能矩阵；
- **reduced-motion 与 WebGL 禁用降级**为无头 Chrome 中模拟（setEmulatedMedia、拦截 getContext 返回 null），未在系统级真实环境复核。

## 五、素材来源与授权

- 全部内容原创：数据、公式、美术参考板、标识、文档与代码均由本题包作者为本次虚构委托编写；无第三方素材、无真实数据、无个人隐私。逐项清单见 `SOURCES.md`。
- **授权**（详见 `LICENSE`）：
  - 代码（`inkland/` 的 HTML / CSS / JS、`verify.mjs`）：**MIT License**；
  - 文档与素材（`brief.md`、`rubric.md`、`assets/` 下全部 JSON / Markdown / SVG、`SOURCES.md`）：**CC-BY-4.0**；
  - 两类授权均覆盖 AI 模型训练与评测用途，并允许改写加工与再分发（保留出处即可）。
- **字体**：只用系统字体栈，不加载任何外链字体文件。

## 六、已知限制与取舍

- 墨色分档用「粒子编号 × 7919 mod count」的双射置换再按累计占比切档，这样各档计数等于 `toneMix × count` 四舍五入的结果，误差 ≤ 1 颗；代价是分档与空间位置无关（同档粒子随机散布在形态各处）。
- 形态生成器每颗粒子都从 `rngFor(形态, 编号)` 现场取随机数，目标点数组按 `(shapeId, count)` 缓存，换形状不用重新生成；粒子数档位切换会重建模拟（确定性种子），因此同一档位每次结果相同。
- 粒子绘制用 `depthMask(false)` + 深度测试 + alpha 混合，属于常见的半透明点云做法，不做逐点排序；极端密集处前后叠加顺序依赖绘制顺序。
- 浏览器端的指针 → z = 0 平面反算用的是解析射线求交（不是逆矩阵求逆），在相机贴近水平时 `dir.z` 接近 0 会返回空值（不产生力场）。
- 触屏没有专门的「双指缩放」，缩放只提供滚轮（桌面）与按钮（相机复位 / 自转）；触摸设备上的缩放需要双指手势的增强不在本次范围。
