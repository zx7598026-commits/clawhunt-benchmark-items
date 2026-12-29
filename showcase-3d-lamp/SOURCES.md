# 素材来源与授权（SOURCES.md）

本文件逐项说明 `showcase-3d-lamp/` 中每类内容的来源、作者与授权，供验收时核对「素材来源与授权」要求。

## 1. 总结论

- 全部内容（文字、数据、代码、三视图、截图）为**原创**：由本仓库使用者在 2026-12-29 至 2026-12-30 从零编写与绘制，未复制任何现有网站、模板、3D 模型、图库或他人题包。
- 3D 部分只使用公开的**图形学与数学基础知识**：4×4 齐次矩阵、透视投影、lookAt 与求逆、法线矩阵、车削体 / 圆柱 / 圆环参数方程，以及 WebGL 1.0 与 GLSL ES 1.00 的公开规范，不构成对任何特定库或作品的复制。
- 授权：代码与数据文件以 **MIT** 许可发布；文档、三视图与截图以 **CC-BY-4.0** 发布；署名实体为 `Shiguang Desk Lamp Benchmark Item`。两种许可都覆盖 AI 训练、评测与改写（详见 [LICENSE](LICENSE)）。
- **无第三方素材**：没有任何第三方模型、贴图、位图、图标、字体文件、脚本库、框架、CDN 资源、统计代码或网络字体；页面离线可完整运行。
- 本包**不含任何真实生产数据、凭证、密钥或隐私信息**：品牌、产品、规格、颜色、色温与部件说明均为教学演示设定的虚构内容；仓库与页面中不出现账号、令牌、邮箱、手机号、内网地址或真实用户记录。

## 2. 逐项来源

| 文件 / 目录 | 内容 | 来源 | 授权 | 备注 |
|---|---|---|---|---|
| `showcase/js/math.js` | 4×4 矩阵、透视、lookAt、求逆、法线矩阵、投影 | 原创实现；公式来自公开数学与图形学基础知识 | MIT | 无外部依赖，浏览器与 Node 自检通用 |
| `showcase/js/geometry.js` | 盒体、车削体、圆柱、圆环、平面、截锥网格生成 | 原创实现 | MIT | 法线由代码归一，索引不越界 |
| `showcase/js/renderer.js` | 三套 GLSL 着色器（实体 / 地面 / 光锥）与 WebGL 绘制封装 | 原创实现 | MIT | 不使用任何着色器库或预编译资源 |
| `showcase/js/scene.js` | 台灯五部件建模、爆炸偏移、材质、热点世界坐标 | 原创 | MIT | 尺寸取自 `assets/product-data.json` |
| `showcase/js/app.js` | 状态、轨道相机、拖拽 / 滚轮 / 双指 / 键盘交互、控件同步、调试接口 | 原创 | MIT | 不引用任何第三方库；动态定位只设置 `style.transform` |
| `showcase/js/data.js` | `window.SHIGUANG_DATA` 数据镜像 | 由 `assets/product-data.json` 程序生成 | MIT | 与源文件逐字段一致，由自检深比较 |
| `showcase/index.html` | 页面结构、文案、内联 data-URI 站点图标 | 原创文字；图标为手写 SVG 路径 | MIT（代码）/ CC-BY-4.0（文案） | 无外链、无网络字体、无统计脚本 |
| `showcase/style.css` | 深色舞台版式、配色、3 色 × 3 色温样式、响应式断点、焦点样式 | 原创 | MIT | 9 个颜色值与 `assets/design-tokens.json` 对应 |
| `assets/product-data.json` | 产品名、规格、尺寸与建模参数、3 种颜色、3 档色温、5 个部件与热点文字 | 原创虚构数据 | MIT | 全包唯一数据源 |
| `assets/design-tokens.json` | 9 个颜色、圆角、阴影、字体栈、断点、舞台尺寸 | 原创 | MIT | 「字体栈」只列系统已装字体的名称，不附带任何字体文件 |
| `assets/orthographic-views.svg` | 三视图（正视 / 侧视 / 俯视）与尺寸标注 | 原创手写 SVG | CC-BY-4.0 | 只使用 XML 命名空间声明，无外链资源 |
| `assets/design-notes.md` | 设计说明：造型语言、色彩材质、光、交互原则、去重要点 | 原创 | CC-BY-4.0 | 与成品实现一致 |
| `brief.md` | 原始需求（虚构委托方「拾光照明」两轮需求 R1–R16） | 原创 | CC-BY-4.0 | 委托方、品牌与产品均为虚构 |
| `rubric.md` | 14 条可判定验收标准（视觉 4 / 功能 6 / 定量 4） | 原创 | CC-BY-4.0 | 数值由 `tests/selfcheck.mjs` 与 `tests/e2e_playwright.py` 实算复核 |
| `README.md`、`showcase/README.md`、`VERIFICATION.md`、`DIFFERENTIATION.md`、`LICENSE` | 导航、运行说明、验证记录、去重说明、许可 | 原创 | CC-BY-4.0 | — |
| `tests/selfcheck.mjs` | 零依赖自检脚本（Node 内置模块） | 原创 | MIT | 不联网，不安装依赖 |
| `tests/e2e_playwright.py` | 无头 Chrome 端到端验收脚本 | 原创 | MIT | 使用开源库 Playwright（Apache-2.0，仅作测试运行器，不随包分发）与本机 Chrome |
| `showcase/screenshots/*.png`（15 张） | 由 `tests/e2e_playwright.py` 对参考成品实际截图 | 原创（工具截图） | CC-BY-4.0 | 截图中不含任何第三方商标或个人信息 |

## 3. 字体与图形说明

- 页面不加载任何字体文件，字体栈只是系统已装字体的名称（如 Segoe UI、PingFang SC、Microsoft YaHei、Consolas 等），渲染结果依赖访问者本机字体。
- 台灯、地面光斑、光锥、阴影全部由 WebGL 着色器实时计算；三视图与热点圆点为 CSS / SVG 绘制；没有位图贴图或外部模型文件。
- 截图由无头 Chrome 在 SwiftShader 软件渲染下生成，用于展示界面，不含真实用户数据。

## 4. 与现有作品的区别

本包与同一作者已公开的《齿轮小邮差》《青禾庭院》《弹道实验室》《澄川储能》《潮汐提灯人》在场景、题型、交互、素材与验证方式上均不重复，详见 [DIFFERENTIATION.md](DIFFERENTIATION.md)。

## 5. 复核方式

```powershell
node tests/selfcheck.mjs        # 第 1–4 节检查 showcase/ 无外链、无网络 API、无位图与字体、无凭证字样、数据与令牌一致
```

自检会对 `showcase/` 的每个文件扫描 `http(s)://`（仅放行 SVG 命名空间声明）、`fetch(`、`XMLHttpRequest`、`WebSocket`、`sendBeacon`、`importScripts`、`EventSource`、`@import`、`@font-face`、内联 `style=` 属性、`innerHTML`、`document.write`、`eval(`、`new Function`、位图与字体扩展名以及凭证类字样；任何一项命中都会失败（`showcase/screenshots/` 下的 PNG 截图不参与扫描）。
