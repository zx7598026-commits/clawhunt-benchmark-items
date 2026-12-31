# 验证记录（VERIFICATION）

## 1. 验证环境

- 操作系统：Windows（win32）；Node.js v24.16.0；无头 Chrome（`--headless=new`，CDP 调试端口 9481）；零 npm 依赖（`tests/e2e_cdp.mjs` 使用 Node 内置 `WebSocket` / `fetch`）。
- 页面以 `file://` 直接打开 `site/index.html`，未启动任何本地服务器；全部请求均为本地文件（`index.html`、`styles.css`、`app.js`）。

## 2. 复现命令（在本目录执行）

```text
node verify.mjs            # 静态与引擎自检，期望末行 CHECK 671/671 PASS，退出码 0
node tests/e2e_cdp.mjs     # 真浏览器端到端，期望末行 E2E 59/59 PASS，退出码 0（需本机 Chrome 或 Edge，可用 CHROME_PATH / CDP_PORT 指定）
node --check site/app.js   # 语法检查
```

## 3. 实跑结果

| 检查 | 执行方 | 结果 |
| --- | --- | --- |
| `node verify.mjs`（静态房规、数据分布、rubric 14 条、引擎复算 `worked.json`、参考稿一致、令牌与对比度、文档禁用词） | 出题方自检，验收方复跑 | **671 / 671 PASS**（多次复跑一致） |
| 独立复算脚本（验收方另写，不复用 `verify.mjs` 断言）：网格 6 项、数据计数与分布 14 项、时间与时间表一致 11 项、筛选 11 项、票务 9 组（含 0 张、满配 4/4/4、越界 9 与 −3、边界 512 / 484）、千分位格式化、轨道点与黑胶外圆、时间表构建、`data.json` 与 `app.js` 内 `DATA` 全等 | 验收方 | **70 / 70 一致**（轨道点 518.41, 199.61） |
| 独立静态扫描：`site/` 三文件扫描 18 类禁用模式（外链、`fetch(`、`XMLHttpRequest`、`localStorage`、`sessionStorage`、内联 `style` 属性、`<style>` 块、位图后缀、`eval`、`new Function`、`document.write`、`Math.random`、`Date.now`、`new Date`、`import`、`require(`、`@import`、`url(`）；全部文本文件扫描 6 个禁用词 | 验收方 | 命中 **0**；`<script src="app.js">` 与 `<link rel="stylesheet" href="styles.css">` 仅本地引用；`<img>` 0 个；`lang="zh-CN"`、唯一 `h1` |
| `node tests/e2e_cdp.mjs`（验收方新写的真浏览器端到端，A–J 10 组） | 验收方 | **59 / 59 PASS**，`consoleErrors = 0` |
| `screenshots/` 12 张截图（1440 桌面 7 张 + 390 移动 3 张 + 状态 2 张）渲染成图后与 `assets/reference.svg`（无头 Chrome 以 1440 × 4820 渲染）逐区块对照 | 验收方目视复核 | 页头、hero（黑胶 + 月相 + 轨道 + 叠排标题）、ticker、阵容 4×2、摊位 4×3、时间表两列、票务 3 卡与汇总条、FAQ 首条展开、页脚均与参考稿对应 |

### 3.1 `tests/e2e_cdp.mjs` 覆盖分组

- **A 加载与无障碍骨架**：标题、`lang`、唯一 `h1`、地标、skip 链接、6 个 `aria-labelledby` 区块、导航 5 锚点、主视觉 SVG（`role="img"`、可读标签、17 个圆）、4 个汇总区均在 `aria-live="polite"` 容器内。
- **B 阵容筛选**：默认 8 张与名单；主舞台 5；叠加周六 3（a01–a03）且保留舞台选择；露台 + 周六 1（a04）；日期回全部 → 露台 3；全部重置；周日 4；`aria-pressed` 同步。
- **C 摊位筛选**：默认 12；黑胶 / 咖啡 / 印刷 / 手作各 3 张且摊号 A01–D03 正确；计数「显示 3 / 12 个摊位」；回全部 12。
- **D 时间表**：默认周六 4 场（主 3 / 露 1）；点周日 4 场（主 2 / 露 2）、每列内按时间与 `buildSchedule` 一致、`aria-selected` / `tabindex` / 面板 `aria-labelledby` 同步；聚焦周日 tab 按 ← 回周六、按 → 回周日，焦点跟随。
- **E 票务**：初始 0 张与「−」禁用；早鸟 +1 → 128；双日 +2 → 票数 3、小计 ¥584、满减 −¥40、合计 ¥544，各档小计 ¥128 / ¥456 / ¥0；早鸟加到 4 张 → 票数 6、¥968 − ¥40 = ¥928，「＋」禁用；递减 4 步 → 票数 2、¥356、无满减；再加 2 套票 + 1 双日 → 票数 5、¥1,360 − ¥40 = ¥1,320（千分位）；清空归零、三档「−」禁用、读数回 0。
- **F FAQ**：6 条为 `button` + `aria-controls`；默认只展开第 1 条；点第 3 条 → 仅第 3 条；再点 → 全部收起；再点第 1 条 → 重新展开；Enter 展开第 2 条；空格收起。
- **G 1440 桌面**：无横向滚动；内容宽 1248、左边距 96；阵容 4×2 宽 294、left 96 / 414 / 732 / 1050；摊位 12 张 3 行宽 294；票务 3 张同排宽 400、left 96 / 520 / 944（colX 0 / 4 / 8）；锚点 #tickets 标题顶部（382）不被固定页头（底 89）遮住。
- **H 390 移动**：`scrollWidth = 390`，无越界元素（ticker 滚动带与 SVG 内部装饰除外）；阵容单列 8 行；票档 3 张纵向堆叠；时间表两舞台上下排列；全部可见 chip / 按钮 / 步进器 / FAQ / tab ≥ 44px；票务步进在移动端工作正常（+1 早鸟 +2 双日 → ¥544）。
- **I 减少动态效果**：默认 ticker 动画 `tickerScroll 30s`；`prefers-reduced-motion: reduce` 下 ticker 动画 `none`、过渡 ≤ 0.001s、`scroll-behavior: auto`；筛选交互照常。
- **J 控制台 / 网络**：交互后重载仍正常；请求仅 `index.html`、`styles.css`、`app.js` 三个本地文件；`consoleErrors = 0`。

## 4. 验收方修正记录

出题方（Capy）交付后，验收方（Freecode）复跑与复核中发现并处理了以下问题：

1. **时间表面板 `aria-labelledby` 未随 tab 切换更新**：`site/app.js` 的 `renderSchedule()` 只更新了 tab 的 `aria-selected` 与 `tabindex`，面板仍固定标注 `tab-sat`。已在 `renderSchedule()` 中补 `els.schedulePanel.setAttribute("aria-labelledby", "tab-" + state.scheduleDay)`，并写入 e2e 断言。
2. **`verify.mjs` 位图扫描范围过宽**：原脚本扫描整个交付目录，归档截图 `screenshots/` 加入后误报「交付目录不允许位图」。已把扫描收窄为交付内容目录 `assets/` 与 `site/`（题包要求的是素材与成品不含位图；`screenshots/` 为验证归档）。
3. **补充真浏览器验证与归档**：出题方交付时未在真实浏览器渲染实测（仅 Node 最小 DOM 桩），验收方新增 `tests/e2e_cdp.mjs` 与 12 张 `screenshots/` 截图，并据此复核了桌面 / 移动端版式、字符渲染、横向溢出、可点目标尺寸、锚点遮挡、ticker 动画与减少动态效果。

出题方交付说明中声称的 13 个文件、位图 0 个、`CHECK 671/671 PASS` 与 4 组票务手算（128；584→544；616→576；744→704）均经复跑属实；未发现数据、参考稿、rubric 与成品之间的不一致。

## 5. 已知局限与未覆盖范围

- **非逐像素截图 diff**：`reference.svg` 与页面按同一套规格常量编写，且验收方已将参考稿与页面截图并排目视对照，但未做图像级逐像素回归（字体栅格化、抗锯齿、系统字体回退在不同操作系统上会有差异）。
- **跨浏览器**：仅在本机 Chrome 无头模式验证；Firefox、Safari、移动端真实触摸设备上的表现未实测。
- **屏幕阅读器**：`aria-*` 属性、地标、role 与键盘操作均已由 e2e 断言，但未用 NVDA / VoiceOver 实际朗读核对顺序与措辞。
- **参考稿为静态默认态**：`reference.svg` 画的是周六默认、无筛选、票务示例为「小计 ¥584 · 满减 −¥40 · 合计 ¥544」的状态，其余交互状态由成品与 `tests/e2e_cdp.mjs` 覆盖。