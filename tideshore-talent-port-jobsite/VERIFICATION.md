# 验收记录（VERIFICATION）

> 结论：自检 **206 / 206** 通过；无头 Chrome 浏览器验收 **22 / 22** 通过、控制台报错 0；验收截图 9 张（`screenshots/` 下 6 张人眼复核截图 + 3 张 e2e 运行时截图）。全部检查均可在本机零成本复现（只需 Node 与本机 Chrome，不联网、不装 npm 依赖）。

## 1. 环境

| 项 | 值 |
|---|---|
| 系统 | Windows（win32），2026-12-30 验收 |
| Node | v24.16.0（自检与 e2e 均只需 Node，零 npm 依赖） |
| 浏览器 | 本机 Chrome，无头模式（`--headless=new` + CDP，由 `tests/e2e_cdp.mjs` 启动） |
| 桌面视口 | 1440 × 900，设备像素比 1 |
| 手机视口 | 390 × 844，设备像素比 2，mobile |
| 成品 | site/index.html，file:// 直接打开，无服务器、无构建 |

## 2. 复现命令（均在 tideshore-talent-port-jobsite/ 下执行）

    node verify.mjs            # 零依赖自检 → 末行 CHECK 206/206 PASS，退出码 0
    node tests/e2e_cdp.mjs     # 无头 Chrome 交互验收 → 末行 SUMMARY 22/22 PASS，退出码 0

## 3. 已运行并通过的检查

### 3.1 自检脚本（验收方已亲自复跑）

- `node verify.mjs` → `CHECK 206/206 PASS`，退出码 0（在制作产物目录与仓库目录各跑一次，结果一致）。
- 覆盖：交付文件齐全；brief 的 R1–R14 与三轮演进；rubric 恰好 14 条（视觉 4 / 功能 6 / 定量 4）且每条有是/否判定与验证方法；文档无禁用标记；`assets/jobs.json` 与 `site/app.js` 的 `DATA` 深比较一致；30 条职位各维度计数；`design-tokens.json` 与 `styles.css` 浅 / 深各 12 个变量逐项相等；31 组对比度 ≥ 4.5:1；断点、圆角、版心、触控尺寸；筛选 / 排序 / 分页 / 图表计数的确定性复算；申请表单全部校验边界与回执编号；纯静态约束（无外链 / fetch / XHR / 存储 / 内联 style / 位图）。

### 3.2 独立静态扫描（Freecode 另行编写，不依赖制作方脚本）

- 对 `site/index.html`、`site/styles.css`、`site/app.js` 全文扫描：无 `http(s)://`、无 `fetch(`、无 `XMLHttpRequest`、无 `localStorage` / `sessionStorage`、无内联 `style=` 属性、无 `<style>` 块、无位图引用（png / jpg / webp / gif / bmp / ico）、无 `data:image`、无 `@import`、无 `<img>`、无 `eval` / `new Function`。
- `index.html` 引用的资源仅 `styles.css` 与 `app.js`（其余 `href` 均为页内锚点）；`url(#sky)` 是内联 SVG 渐变引用，不发请求。
- 全部文档与代码无禁用标记。
- 数据独立复算：30 条、ID 唯一、`salaryMin < salaryMax` 全部成立；类别 7 / 5 / 7 / 5 / 6；城市 10 / 5 / 6 / 5 / 4；性质 24 / 4 / 2；经验 6 / 12 / 8 / 4；`salaryMin` 之和 296，均值 9.867 → 9.9；类别均值 8.7 / 7.4 / 10.7 / 6.8 / 14.8，与 README、rubric Q11 / Q12 一致。

### 3.3 无头 Chrome 交互验收（`tests/e2e_cdp.mjs`，22 / 22 PASS）

| 编号 | 检查 | 结果 |
|---|---|---|
| T1 | 首屏统计 30 在招 / 5 城市 / 5 类别 / 9.9 千 | 通过 |
| T2 | 初始列表 6 条 / 页，结果计数「共 30 个职位 · 第 1 / 5 页」 | 通过 |
| T3 | 城市柱值 10 / 5 / 6 / 5 / 4；类别平均起薪柱值 8.7 / 7.4 / 10.7 / 6.8 / 14.8 | 通过 |
| T4–T5 | 深色主题（`data-theme=dark`、`aria-pressed=true`、`--c-bg=#0c1a20`）并切回浅色 `#f4f7f8` | 通过 |
| T6 | 搜索「酒店」→ 6 条结果且每张卡含关键词 | 通过 |
| T7 | 类别筛选 → 7 个职位（第 1 / 2 页） | 通过 |
| T8 | 薪资从高到低：按薪资上限降序 30 / 28 / 26 / 25 / 24 / 22，前三为 j05（20–30）、j21（16–28）、j13（18–26），与 rubric Q6 一致 | 通过 |
| T9 | 分页第 2 页列表变化 | 通过 |
| T10–T11 | 收藏 +1 且 `aria-pressed=true`；仅看收藏 = 1 条 | 通过 |
| T12 | 点职位标题打开详情面板（`hidden=false`、正文 248 字） | 通过 |
| T13 | 详情「立即申请」把职位写入申请表单（j03，下拉 31 项） | 通过 |
| T14 | 缺项提交 → 6 条字段错误提示，回执不出现 | 通过 |
| T15 | 有效提交 → 回执可见，编号 `AP-20261230-0001`，字段错误清零 | 通过 |
| T16 | 「再投一份」→ 回执隐藏、职位复位 | 通过 |
| T17 | 390×844：`scrollWidth == clientWidth == 390`，菜单按钮可见且高 44px | 通过 |
| T18–T19 | 菜单展开（`.open`、`aria-expanded=true`）；Esc 收起并把焦点还给 `#btn-menu` | 通过 |
| T20 | 页面运行期间控制台 0 报错 | 通过 |
| S1–S2 | 运行时截图成功（桌面首屏、手机首屏） | 通过 |

### 3.4 截图人眼复核（Freecode）

- `screenshots/01-desktop-full.png`：整页（滚动触发全部区块显现后）无重叠、无破图、无横向溢出；首屏、统计卡、筛选栏、职位列表、分页、两张柱状图、申请表单、雇主网格与页脚完整。
- `screenshots/02-dark-hero.png`：深色主题首屏配色与对比正常。
- `screenshots/03-insights-charts.png`、`04-apply-form.png`、`05-employers.png`：图表、表单、雇主区排版正常。
- `screenshots/06-mobile-cards.png`、`e2e-03-mobile.png`：手机端单列卡片、页头与首屏正常。
- 说明：页面使用 IntersectionObserver 做滚动显现（`.reveal` → `.is-in`），离屏时尚未显现；逐屏滚动后 5 / 5 个区块全部显现，整页截图也在滚动后拍摄。对减少动画偏好与不支持 IntersectionObserver 的环境有直接显现的降级样式。

## 4. 未能自动验证 / 已知边界

- 未在 Firefox、Safari 上实测（仅本机 Chrome）。
- 未用真实读屏软件（NVDA / VoiceOver）走查；无障碍通过静态属性、键盘操作与 `aria-*` 状态断言验证。
- 收藏夹与深浅主题为内存态，刷新后回到初始（题目禁止 localStorage / sessionStorage）。
- 申请表单纯前端校验并生成回执编号，不发送、不保存数据；回执编号每次打开页面从 `0001` 起算（同一会话内递增）。
- 验收时曾出现一次脚本误报：首轮自写判据用「薪资下限」检查降序，而产品按「薪资上限」降序（与 rubric Q6 定义一致）；修正判据后通过，产品实现未作任何改动。

## 5. 截图清单

| 文件 | 内容 |
|---|---|
| screenshots/01-desktop-full.png | 桌面 1440×900 整页（滚动显现后） |
| screenshots/02-dark-hero.png | 深色主题首屏 |
| screenshots/03-insights-charts.png | 岗位分布与平均起薪图表 |
| screenshots/04-apply-form.png | 在线申请表单 |
| screenshots/05-employers.png | 六家核心雇主 |
| screenshots/06-mobile-cards.png | 手机 390×844 职位卡片与分页 |
| screenshots/e2e-01-desktop-hero.png、e2e-02-dark-hero.png、e2e-03-mobile.png | e2e 脚本运行时自动重拍 |
