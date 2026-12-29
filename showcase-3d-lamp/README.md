# 「拾光」护眼台灯 · 3D 产品展示台（showcase-3d-lamp）

> 3D 场景 · 产品展示 · 中等题包 —— 原始需求、输入素材、可参考成品、验收标准四部分齐全，干净环境离线可跑、可逐条判定。

这是「拾光照明」（虚构委托方）《「拾光」护眼台灯 SG-L1》项目的完整题包：一个用**原生 WebGL 1.0** 实时渲染的 3D 产品展示页，覆盖轨道相机、机身三色、三档色温、亮度调节、爆炸视图、5 个部件热点、键盘操作、响应式布局与完整的自动化验收。

## 目录结构

    showcase-3d-lamp/
    ├── README.md                  ← 本文件：导航、运行、验证、授权
    ├── brief.md                   ← ① 原始需求：两轮委托、R1–R16 逐条、R→实现→rubric 映射表
    ├── assets/                    ← ② 输入素材
    │   ├── product-data.json          产品规格、尺寸、颜色、色温、部件与热点文字（唯一数据源）
    │   ├── design-tokens.json         深色舞台的 9 个颜色、圆角、阴影、字体栈、断点
    │   ├── orthographic-views.svg     三视图（正视 / 侧视 / 俯视，1200×560，标注 7 个关键尺寸与角度）
    │   └── design-notes.md            造型语言、色彩材质、光、交互原则与去重要点
    ├── showcase/                  ← ③ 可参考成品（纯静态，零构建、零第三方库、零网络请求）
    │   ├── index.html                 页面骨架（无内联样式，按依赖顺序加载 6 个脚本）
    │   ├── style.css                  深色舞台样式、3 色 × 3 色温、响应式与减少动效偏好
    │   ├── js/
    │   │   ├── data.js                window.SHIGUANG_DATA：与 assets/product-data.json 逐字段一致
    │   │   ├── math.js                4×4 矩阵、透视、lookAt、求逆、法线矩阵、投影
    │   │   ├── geometry.js            盒体、车削体、圆柱、圆环、平面、截锥网格生成
    │   │   ├── renderer.js            三套着色器：实体、地面光斑与阴影、光锥
    │   │   ├── scene.js               台灯建模、爆炸偏移、5 个热点锚点
    │   │   └── app.js                 状态、相机、指针 / 滚轮 / 键盘交互、控件同步、调试接口
    │   ├── README.md                  运行方式、操作表、文件说明、调试接口
    │   └── screenshots/               15 张实际截图（桌面 12 张 + 手机 3 张）
    ├── rubric.md                  ← ④ 验收标准：Q1–Q14（视觉 4 / 功能 6 / 定量 4），逐条「是 / 否」口径
    ├── tests/
    │   ├── selfcheck.mjs              零依赖静态、数据、几何、数学与素材自检（Node ≥ 18，45 项）
    │   └── e2e_playwright.py          无头 Chrome 端到端验收（33 项），并重新生成 15 张截图
    ├── SOURCES.md                 ← 素材来源与授权（逐项表）
    ├── LICENSE                    ← 代码 MIT + 文档与美术 CC-BY-4.0，覆盖训练 / 评测 / 改写
    ├── VERIFICATION.md            ← 实际验证记录：自检 45 / 45、e2e 33 / 33、无法自动验证项
    └── DIFFERENTIATION.md         ← 去重说明：与仓库其余五题及外部同类作品的差异

四部分对应关系：**原始需求** = [brief.md](brief.md)；**输入素材** = [assets/](assets/)；**可参考成品** = [showcase/](showcase/)；**验收标准** = [rubric.md](rubric.md)。配套的 [SOURCES.md](SOURCES.md)、[LICENSE](LICENSE)、[VERIFICATION.md](VERIFICATION.md)、[DIFFERENTIATION.md](DIFFERENTIATION.md) 与 [showcase/screenshots/](showcase/screenshots/) 用于来源授权、验证复现与去重核对。

## 快速开始

在题包根目录（showcase-3d-lamp/）下：

    # 1) 打开参考成品：直接双击 showcase/index.html 即可（无 fetch、无模块加载，file:// 也完整运行）
    start showcase/index.html

    # 2) 或者起一个本地静态服务（端口任选空闲的，例如 8897）
    cd showcase
    python -m http.server 8897 --bind 127.0.0.1
    # 浏览器打开 http://127.0.0.1:8897/index.html

复跑自动化验证（都从题包根目录执行）：

    node tests/selfcheck.mjs                          # 零依赖，Node ≥ 18，约 1 秒
    python -X utf8 tests/e2e_playwright.py            # 需要 Python 3.9+、Playwright、本机已装 Chrome

- 自检末行输出「自检结果：45 通过 / 0 失败」，有失败时退出码 1。
- e2e 用本机 Chrome（无头模式、SwiftShader 软件渲染）打开 `showcase/index.html`，重新生成 `showcase/screenshots/` 的 15 张截图，末行输出「E2E 结果：33 通过 / 0 失败；截图 15 张」。
- 实际通过数与验证环境见 [VERIFICATION.md](VERIFICATION.md)。

## 题包亮点

- **零第三方库的真 3D**：没有 three.js 或任何 CDN，矩阵库、几何生成、三套 GLSL 着色器、轨道相机与拾取投影全部写在 `showcase/js/` 里；画面由浏览器实时计算，不是预渲染图。
- **尺寸可复核**：整灯高 420 mm、灯罩 Ø180 mm、底座 Ø160 mm、下灯臂 300 mm 后倾 22°、上灯臂 280 mm 前倾 68° 等全部落在 `scene.js` 的建模参数与 `tests/selfcheck.mjs` 的数值断言里。
- **数据驱动**：规格区 10 项、3 种机身色、3 档色温、5 个部件与热点文字全部来自 `assets/product-data.json` 的生成镜像 `showcase/js/data.js`，由自检深比较守护。
- **能拆、能讲、能验收**：爆炸视图五部件沿各自轴向分离，热点随部件移动并逐帧投影；33 项 e2e 覆盖拖拽、双指、滚轮、键盘、复位、主题偏好的减少动效与手机 390×844 无横向溢出。
- **零外链、零位图、零构建**：成品目录只有 HTML / CSS / JS；站点图标为内联 data-URI SVG，字体只用系统字体栈，离线可完整运行。
- **可判定验收**：[rubric.md](rubric.md) 的 14 条全部给出「是 / 否」口径、验证方法与同时指向自检与 e2e 的证据索引。

## 验收时怎么看

1. 读 [brief.md](brief.md) 的 R1–R16 与映射表，了解两轮委托范围。
2. 打开 [showcase/index.html](showcase/index.html) 按 [showcase/README.md](showcase/README.md) 的操作表逐条试用；或直接看 [showcase/screenshots/](showcase/screenshots/) 的 15 张截图。
3. 用 [rubric.md](rubric.md) 的 Q1–Q14 逐条判定；每条的证据索引指向自检与 e2e 的具体断言。
4. 复跑 `node tests/selfcheck.mjs` 与 `python -X utf8 tests/e2e_playwright.py`，对照 [VERIFICATION.md](VERIFICATION.md)。
5. 用 [SOURCES.md](SOURCES.md)、[LICENSE](LICENSE)、[DIFFERENTIATION.md](DIFFERENTIATION.md) 核对来源、授权与不重复性。

## 技术栈与环境

- 成品：HTML5 + CSS 变量 + 原生 JavaScript（经典脚本、IIFE、ES5 语法风格）+ WebGL 1.0（GLSL ES 1.00）。
- 自检：Node.js ≥ 18，只用内置模块（`fs`、`path`、`vm`），零 npm 依赖。
- e2e：Python 3.9+、Playwright（仅作测试运行器，不随包分发）与本机 Chrome。
- 无网络请求、无 CDN、无网络字体、无统计脚本、无凭证。

## 授权与许可

- **代码**（`showcase/index.html`、`showcase/style.css`、`showcase/js/*.js`、`tests/*`、`assets/product-data.json`、`assets/design-tokens.json`）：**MIT License**。
- **文档、美术与截图**（本 README、`brief.md`、`rubric.md`、`SOURCES.md`、`VERIFICATION.md`、`DIFFERENTIATION.md`、`LICENSE`、`showcase/README.md`、`assets/orthographic-views.svg`、`assets/design-notes.md`、`showcase/screenshots/*.png`）：**CC-BY-4.0**，署名 Shiguang Desk Lamp Benchmark Item。
- 两种许可均明确允许用于 AI 训练、评测与改写。完整文本与范围见 [LICENSE](LICENSE)，逐项来源见 [SOURCES.md](SOURCES.md)。
- 本包不含任何真实生产数据、凭证、密钥或隐私信息；「拾光照明」与产品「拾光护眼台灯 SG-L1」均为虚构示例。
