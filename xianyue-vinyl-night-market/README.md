# 弦月唱片行「黑胶夜市 2027」· 设计稿像素级复刻题包

一道 Visual Coding「参考设计复刻 · 设计稿像素级复刻 · 专家」原创题包：虚构独立唱片店「弦月唱片行」（XIANYUE RECORDS）委托虚构设计工作室「折线事务所」把一张 1440 × 4820 的整页活动设计稿像素级复刻成可交互的单页活动官网。成品复刻页头、hero 主视觉（黑胶唱片 + 月相 + 轨道，内联 SVG）、滚动口号条、8 组阵容、12 个摊位、两日时间表、三档票务与 6 条 FAQ，并提供阵容筛选、摊位筛选、时间表切换、票务步进计算、FAQ 手风琴与锚点导航。

## 目录清单

| 路径 | 说明 |
| --- | --- |
| `brief.md` | 原始需求：两轮沟通 R1–R6 / R7–R12，含交付清单与验收口径 |
| `assets/reference.svg` | 输入素材：整页参考设计稿（1440 × 4820，9 个 `data-section` 区块、8 张阵容卡、12 张摊位卡、3 张票档卡、6 条 FAQ、4 行周六时间表） |
| `assets/design-spec.md` | 输入素材：像素级规格（12 列栅格、y 分区表、组件尺寸与四态、hero 几何、断点行为、筛选 / 时间表 / 票务口径、手算样例） |
| `assets/data.json` | 输入素材：meta、2 舞台、2 天、8 组阵容、12 个摊位、3 档票、6 条 FAQ、时间表与 `orderRules`（0–4 张、满 500 减 40） |
| `assets/worked.json` | 输入素材：手算样例（网格 6 条、阵容筛选 6 组、摊位筛选 5 组、票务 4 组、主视觉几何 4 条、时间表 2 日） |
| `assets/design-tokens.json` | 输入素材：18 个语义色、4 个强调色、字阶表、间距刻度、圆角刻度、12 列网格常量、20 组对比度记录 |
| `assets/brand-logo.svg` | 输入素材：原创「弦月唱片行」标志（月牙 + 唱片音轨） |
| `rubric.md` | 验收 rubric：恰好 14 条（V1–V4 视觉 / F1–F6 功能 / Q1–Q4 定量） |
| `site/index.html` | 参考成品：页面结构（页头、hero 内联 SVG、ticker、阵容、摊位、时间表、票务、FAQ、页脚） |
| `site/styles.css` | 参考成品：CSS 变量、12 列栅格、组件四态、响应式、prefers-reduced-motion |
| `site/app.js` | 参考成品：纯逻辑引擎（`colX` / `spanW` / `filterLineup` / `filterVendors` / `buildSchedule` / `computeOrder` / `formatMoney` / `clampQty` / `orbitPoint` / `vinylOuter`，`module` 存在时导出）+ DOM 界面驱动 |
| `verify.mjs` | 自检脚本（Node ≥ 18，零 npm 依赖） |
| `tests/e2e_cdp.mjs` | 真浏览器端到端脚本（无头 Chrome + CDP，零 npm 依赖，59 项检查） |
| `screenshots/` | 归档截图 12 张（1440 桌面 7、390 移动 3、交互状态 2），仅作验证记录 |
| `SOURCES.md` | 资料来源与原创声明 |
| `LICENSE` | 双许可：代码 MIT + 文档与素材 CC-BY-4.0 |
| `VERIFICATION.md` | 验证记录：实跑结果、验收修正与未覆盖范围 |
| `DIFFERENTIATION.md` | 与仓库已有题目及同场景选题的差异说明 |
| `README.md` | 本文件 |

文件总数：30 个（题包原有 13 个：文档与自检 4 + 素材 6 + 成品 3；验收补充 17 个：验证文档 4 + 端到端脚本 1 + 归档截图 12）。位图：`assets/` 与 `site/` 内 0 个，`screenshots/` 内 12 张归档 PNG。

## 运行方法

- **参考成品**：直接双击 `site/index.html` 用浏览器打开即可（纯静态、无外链、无网络请求、无 ES module、导出带 `module` 存在性判断、界面初始化在 `typeof document !== "undefined"` 段内）；或在该目录下用任意静态服务器打开 `site/index.html`，例如 `npx serve site`、`python -m http.server -d site 8000`，然后访问 `http://localhost:8000/`。
- **参考设计稿**：用浏览器打开 `assets/reference.svg` 即可看到 1440 × 4820 的整页设计稿。
- **自检脚本**：在本目录执行 `node verify.mjs`（Node ≥ 18）。全部通过时末行打印 `CHECK n/n PASS` 并以退出码 0 结束；有失败时打印 `FAILED: m / n` 与失败清单并以退出码 1 结束。
- **引擎复算**：`site/app.js` 在 Node 中可被 `require`，导出 `DATA / HERO_GEOM / colX / spanW / filterLineup / filterVendors / buildSchedule / computeOrder / clampQty / formatMoney / orbitPoint / vinylOuter`；`verify.mjs` 用它复算 `worked.json` 的全部样例。
- **端到端测试**：在本目录执行 `node tests/e2e_cdp.mjs`（需本机 Chrome 或 Edge，可用 `CHROME_PATH` / `CDP_PORT` 指定；脚本自带临时用户目录，不会动你的浏览器配置）。全部通过时末行打印 `E2E 59/59 PASS` 并以退出码 0 结束；同时把 12 张截图写入 `screenshots/`。

## 自检结果

执行 `node verify.mjs` 的实际输出末行：

```
CHECK 671/671 PASS
```

覆盖的检查项：

1. 交付文件齐全（题包 13 个）、`site/` 与 `assets/` 文件白名单、`assets/` 与 `site/` 零位图（扫描范围为交付内容目录；`screenshots/` 为验证归档，不计入）；
2. `rubric.md` 恰好 14 条（V4 / F6 / Q4），每条含判定与验证方法；
3. 文档禁用词扫描、`brief.md` 两轮需求与 R1–R12 齐备、客户品牌 / 活动名 / 承接工作室；
4. `data.json`：8 组阵容（名单、时间格式、13:00–22:00 内、无时间冲突）、分布 周六 4 / 周日 4、主舞台 5 / 露台 3、主+六 3、露+六 1、主+日 2、露+日 2；12 个摊位（摊位号 A01–D03、品类 A 黑胶 / B 咖啡 / C 印刷 / D 手作、各 3 个）；3 档票（128 / 228 / 388、限购 4、权益 ≥ 2）；6 条 FAQ；时间表 8 行并与阵容时间一致；
5. 引擎复算并对照 `worked.json`：`colX(0/3/11)=96/414/1262`、`spanW(3/4/6/12)=294/400/612/1248`；阵容 6 组筛选（8/5/3/4/4/3 及 id 列表）；摊位 5 组筛选（12/3/3/3/3 及摊位号）；票务 4 组（128；584→544；616→576；744→704 及张数 1/3/2/3）、小计 484 不满减 / 516 满减、`clampQty` 0–4、`formatMoney` ¥128 / ¥1,200 / ¥0 / ¥1,200,000；时间表周六 4（主 3 / 露 1，首末 13:30 / 20:30）、周日 4（主 2 / 露 2）；主视觉几何（黑胶外圆、轨道点 (518.41, 199.61)、月相与掩膜圆、音轨 200/172/144/116、标贴 74、中心孔 7、轨道 296）；同输入两次计算完全相等；
6. 设计变量与 CSS：18 个语义色逐一对应；20 组对比度复算达标且与记录一致；字阶 176 / 56 / 24 / 20 / 16 / 13 / 12 / 14；栅格常量 96 / 1248 / 82 / 24 / 106；`--content`、`--gutter`、`--tap`、圆角 20 / 24 / 12、display 176px、手机 88px、三个断点、`scroll-margin-top: 104px`、focus-visible 无 `outline: none`、disabled / active 态、`prefers-reduced-motion` 关闭 ticker 动画、4 列卡片 / 3 列票档 / sticky 页头；
7. 页面结构与无障碍：`lang="zh-CN"`、唯一 `h1`、四个地标、skip 链接、五个区块 id 与锚点 href、`aria-labelledby`、回到顶部、`role="status"` + `aria-live`、tablist / tab / aria-selected / tabpanel、主视觉 `role="img"`、装饰 SVG `aria-hidden`、chips 3 + 3 + 5 个、`app.js` 引用的元素 id 全部存在；hero SVG 含黑胶外圆 r232、轨道点、月相与掩膜、音轨半径与四种配色；
8. 行为要点：导出判断 `module`、初始化在 document 判断内、十个纯函数、`aria-pressed`、`aria-selected`、左右方向键、`aria-expanded` / `aria-controls`、`faqOpen`、步进器 `disabled`、`innerHTML` 现场生成；
9. 参考设计稿：画布 1440 × 4820、9 个区块、8 / 12 / 3 / 6 张卡片与 `data.json` 一一对应、票档价格 128 / 228 / 388、汇总示例「小计 ¥584 · 满减 −¥40 · 合计 ¥544」、周六时间表 4 行、11 种关键颜色、全部阵容名与摊位名、主视觉几何锚点；
10. 禁用项扫描：无 `http(s)://` 外链、无 `fetch / XMLHttpRequest`、无本地存储、无 `eval / new Function / document.write`、无 `Math.random / Date.now / new Date`、无内联 `style` 属性与 `<style>` 块、无 `<img>` / `<canvas>`、无 CSS `url()`、script / link 只引用本地文件；
11. README 覆盖运行方法、自检结果、授权与四部分文件。

真浏览器端到端：`node tests/e2e_cdp.mjs` → `E2E 59/59 PASS`（需本机 Chrome 或 Edge；10 组检查，consoleErrors = 0，请求仅 `index.html`、`styles.css`、`app.js` 三个本地文件）。

## 素材来源与授权

- 全部内容（需求文本、数据、参考设计稿、设计规格、手算样例、设计变量、品牌标志、网页代码、rubric、自检脚本）均为本任务原创自编；「弦月唱片行 / XIANYUE RECORDS」「黑胶夜市 2027」「滨江旧纱厂 3 号仓」「折线事务所」、8 组阵容与 12 个摊位名称均为虚构，不含真实机构、个人、地址或生产数据。
- 参考设计稿 `reference.svg` 为脚本按 `design-spec.md` 的几何常量与 `data.json` 现场生成的静态矢量稿，不是第三方素材。
- 未使用任何第三方库、字体文件、图标库、图片或数据集；字体仅用系统字体栈，图形全部为内联 SVG 与 CSS。
- 授权：**代码（`site/`、`verify.mjs`、`tests/e2e_cdp.mjs`）采用 MIT License**；**文档与素材（`brief.md`、`rubric.md`、`README.md`、`SOURCES.md`、`VERIFICATION.md`、`DIFFERENTIATION.md`、`assets/` 与 `screenshots/` 下全部文件）采用 CC-BY-4.0**，详见 `LICENSE`。两者均允许用于 AI 模型训练与评测，并允许改写加工，使用时请保留「弦月唱片行 XIANYUE RECORDS」署名。

## 已验证与未覆盖范围

**已验证**：

- 静态自检：`node verify.mjs` 在 Node 24 下全部通过（671 项）；`node --check site/app.js`、`node --check verify.mjs`、`node --check tests/e2e_cdp.mjs` 语法检查通过。
- 独立复算（验收方另写脚本，不复用 `verify.mjs` 断言）：70 项全部一致，含轨道点 (518.41, 199.61)、票务边界 512 / 484、`data.json` 与 `app.js` 内 `DATA` 全等。
- 真浏览器端到端（`node tests/e2e_cdp.mjs`，无头 Chrome + CDP，端口 9481，A–J 10 组）：**59 / 59 PASS**，`consoleErrors = 0`，请求仅 `index.html`、`styles.css`、`app.js` 三个本地文件。覆盖：
  - 加载与无障碍骨架：标题、`lang="zh-CN"`、唯一 `h1`、地标、skip 链接、6 个 `aria-labelledby` 区块、导航 5 个锚点、主视觉 SVG（`role="img"`、可读标签、viewBox 640×640、17 个圆）、4 个汇总区均在 `aria-live="polite"` 容器内；
  - 阵容筛选：默认 8 张；主舞台 5；叠加周六 3（a01–a03）且保留舞台选择；露台 + 周六 1（a04）；全部重置；周日 4；`aria-pressed` 同步；
  - 摊位筛选：默认 12；黑胶 / 咖啡 / 印刷 / 手作各 3 张、摊号 A01–D03 正确；计数「显示 3 / 12 个摊位」；回全部 12；
  - 时间表：默认周六 4 场（主 3 / 露 1）；点周日 4 场（主 2 / 露 2），每列内按时间与 `buildSchedule` 一致，`aria-selected` / `tabindex` / 面板 `aria-labelledby` 同步；左右方向键切换且焦点跟随；
  - 票务：初始 0 张与「−」禁用；早鸟 +1、双日 +2 → 票数 3、小计 ¥584、满减 −¥40、合计 ¥544；早鸟加到 4 张 → 票数 6、¥968 − ¥40 = ¥928 且「＋」禁用；递减 4 步 → 票数 2、¥356、无满减；再加 2 套票 + 1 双日 → 票数 5、¥1,360 − ¥40 = ¥1,320；清空归零；
  - FAQ：6 条为 `button` + `aria-controls`；默认只展开第 1 条（与 `brief.md` R10 / `rubric.md` F5 一致）；点第 3 条仅展开第 3 条；再点全部收起；再点第 1 条重新展开；键盘 Enter / 空格可展开与收起；
  - 1440 桌面：无横向滚动；内容宽 1248、左边距 96；阵容 4×2 宽 294、left 96 / 414 / 732 / 1050；摊位 12 张 3 行宽 294；票务 3 张同排宽 400、left 96 / 520 / 944（colX 0 / 4 / 8）；锚点 `#tickets` 标题不被固定页头遮住；
  - 390 移动：`scrollWidth = 390`、无越界元素；阵容单列 8 行；票档纵向堆叠；时间表两舞台上下排列；可见 chip / 按钮 / 步进器 / FAQ / tab 均 ≥ 44px；移动端票务步进 +1 早鸟 +2 双日 → ¥544；
  - 减少动态效果：默认 ticker 动画 `tickerScroll 30s`；`prefers-reduced-motion: reduce` 下动画 `none`、过渡 ≤ 0.001s、`scroll-behavior: auto`，筛选交互照常；
  - 控制台 / 网络：交互后重载仍正常；`consoleErrors = 0`；请求仅 3 个本地文件。
- 目视复核：`screenshots/` 12 张截图与 `assets/reference.svg`（无头 Chrome 以 1440 × 4820 渲染）逐区块对照，页头、hero（黑胶 + 月相 + 轨道 + 叠排标题）、ticker、阵容 4×2、摊位 4×3、时间表两列、票务 3 卡与汇总条、FAQ 首条展开、页脚均对应。

**未覆盖**：

- 未做图像级逐像素回归 diff：`reference.svg` 与页面按同一套规格常量编写，目视对照一致，但字体栅格化、抗锯齿与系统字体回退在不同操作系统上会有差异；
- 跨浏览器：仅在本机 Chrome 无头模式验证；Firefox、Safari 与移动端真实触摸设备上的表现未实测；
- 屏幕阅读器：`aria-*`、地标、role 与键盘操作已由 e2e 断言，但未用 NVDA / VoiceOver 实际朗读核对顺序与措辞；
- 参考稿为静态默认态（周六、无筛选、票务示例「小计 ¥584 · 满减 −¥40 · 合计 ¥544」），其余交互状态由成品与 `tests/e2e_cdp.mjs` 覆盖。
