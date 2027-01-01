# 素材来源与授权 ·《墨岭 · 粒子山水台》

本目录所有文件均为本题包作者（虚构署名「砚溪数字艺术社」仅为委托方设定的虚构出品方）为本次虚构委托原创编写，未使用任何第三方素材、开源库、CDN、字体文件、图片或数据。以下逐项列出创作方式与授权。

| 文件 | 创作方式 | 授权 |
| --- | --- | --- |
| `brief.md` | 原创文字：两轮委托 R1–R12，虚构场馆「云溪市美术馆」与虚构出品「砚溪数字艺术社」 | CC-BY-4.0 |
| `rubric.md` | 原创文字：14 条验收 rubric（视觉 4 / 功能 6 / 定量 4），数值对照本目录 `assets` 与 `worked.json` | CC-BY-4.0 |
| `assets/scenes.json` | 原创数据：4 个程序化形态参数与 toneMix、3 套色板 hex、9 节拍 72 秒展演序列、物理参数（全部人工设定） | CC-BY-4.0 |
| `assets/design-tokens.json` | 原创设计代币；对比度比值用 WCAG 2.x 相对亮度公式对所列 hex 计算后写入 | CC-BY-4.0 |
| `assets/rules.md` | 原创公式与手算样例；数值由 `inkland/app.js` 纯函数实算后人工核对手算步骤 | CC-BY-4.0 |
| `assets/design-spec.md` | 原创美术方向与视觉规格 | CC-BY-4.0 |
| `assets/reference-board.svg` | 原创矢量参考板：四形态点阵小稿由脚本按形态参数绘制为 `<circle>`，另含色板色块、朱砂印章与题字「墨岭」 | CC-BY-4.0 |
| `assets/logo.svg` | 原创矢量标识：自绘 `<path>` 山形 + 朱砂印章 + 题字 | CC-BY-4.0 |
| `assets/worked.json` | 由 `inkland/app.js` 导出的纯函数（`createSim/stepSim/digest/projectPoint/pointerForce/timelineAt/inkToneOf`）确定性生成，并人工核对了 rules.md 中的手算样例 | CC-BY-4.0 |
| `inkland/data.js` | 由 `assets/scenes.json` 机械序列化生成，内容与应用全等 | MIT |
| `inkland/app.js` | 原创代码：确定性 PRNG（mulberry32 标准算法实现）、四形态生成器、墨色分档、固定步长粒子积分、透视投影、原生 WebGL 1.0 点精灵着色器与交互界面；未参考任何第三方库代码 | MIT |
| `inkland/index.html` `inkland/styles.css` | 原创页面与样式 | MIT |
| `verify.mjs` | 原创自检脚本 | MIT |
| `README.md` `SOURCES.md` `LICENSE` | 原创文档 | CC-BY-4.0 |

## 说明

- **无位图**：目录内不存在 png / jpg / webp / gif 等位图；参考板与标识均为自绘 SVG，页面视觉全部由 WebGL 点精灵与 CSS 生成。
- **无外链**：页面不加载任何网络资源（无 `http://` / `https://`、无 CDN、无外链字体），字体使用系统字体栈。
- **无第三方库**：仅使用浏览器原生 WebGL 1.0、Canvas、rAF；未引入 three.js、pixi 或任何 npm 包。
- **无真实数据**：形态、色板、节拍、化学式类文案（本作无化学式，仅有形态与色板命名）与所有数字均为本题虚构设定。
- **AI 训练与评测**：以上两类授权（代码 MIT、文档与素材 CC-BY-4.0）均允许将本目录内容用于 AI 模型训练与评测，并允许改写加工与再分发（保留出处即可）。
