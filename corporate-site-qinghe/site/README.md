# 青禾庭院设计工作室 · 官网（参考成品 / 第 3 部分）

> 纯静态多页企业官网：HTML + CSS + 原生 JavaScript，**零依赖、零构建、零网络请求、零位图、零外链字体**。
> 代码授权 MIT；文案、数据、插画与文档授权 CC-BY-4.0（见根目录 [`LICENSE`](../LICENSE) 与 [`SOURCES.md`](../SOURCES.md)）。
> 本站为原创虚构示例：工作室、人物、案例、评价、电话、地址、邮箱均为演示内容。

## 1. 如何运行（干净环境，30 秒）

**方式 A（推荐，静态服务器）**——在 `<item>/` 目录下：

```bash
python -m http.server 8792 --bind 127.0.0.1 --directory site
# 浏览器打开 http://127.0.0.1:8792/index.html
# 或 npx serve site -l 8792
```

**方式 B（直接打开文件）**：双击 `site/index.html` 也能浏览全部页面（`file://`），但 `localStorage` 在个别浏览器下对 `file://` 有限制，端到端验收请用方式 A。

运行环境：任意现代浏览器（Chrome / Edge / Firefox / Safari 近两年版本）。无需 Node、无需安装依赖、无需联网、无账号。

## 2. 页面与功能地图

| 页面 | 文件 | 关键内容 |
|---|---|---|
| 首页 | `index.html` | hero（主标题、2 CTA、3 数据、程序绘制 SVG 庭园插画与徽标）→ 服务 3 卡 → 精选案例 3 张（数据渲染）→ 流程 4 步 → 评价 3 条 → CTA 横幅 |
| 案例 | `cases.html` | 5 个筛选按钮（`aria-pressed`）→ 状态文字（`role="status"`）→ 8 张卡片（内联 SVG 插画）→ 空状态容器 |
| 服务与报价 | `pricing.html` | 3 个套餐卡（全案设计「最受欢迎」）→ 预算估算器（`#estimator`，实时结果 `aria-live="polite"`）→ 4 条 FAQ（`details/summary`，首条展开）→ CTA |
| 关于我们 | `about.html` | 品牌故事 → 3 条原则 → 3 位团队成员 → 5 条时间线 |
| 联系我们 | `contact.html` | 预约表单（7 个控件，6 条校验规则）→ 成功面板（编号 `QH-YYYYMMDD-NNNN`）→ 右侧联系方式 + 「本机最近提交」 |
| 404 | `404.html` | 「这条小径还没有铺好。」+ 返回首页 / 查看案例 |

**通用组件**：顶栏（品牌标识、5 项导航、主题切换、CTA「预约测量」、汉堡按钮）；页脚（品牌简介、站点、服务、联系、版权行 + 动态年份）；「跳到主要内容」链接；面包屑。

## 3. 目录结构

```text
site/
├── index.html  cases.html  pricing.html  about.html  contact.html  404.html
├── css/style.css        设计变量（浅/深）、布局、组件、响应式断点、focus-visible、prefers-reduced-motion
├── js/
│   ├── data.js          window.QH_DATA（与 assets/site-data.json 逐字段一致）
│   ├── budget.js        window.QH_BUDGET.calc（纯函数，Node 也可 require）
│   └── main.js          initTheme / initNav / initCases / renderFeatured / initEstimator / initLeadForm
├── assets/favicon.svg   内联风格的小图标（与页面内品牌标识同源）
└── README.md            本文件
```

每个 HTML 页面的 `<head>` 里有一段内联脚本，在样式加载前读取 `localStorage["qinghe-theme"]`（无记录则用 `prefers-color-scheme`）并写入 `<html data-theme>`，从而避免深色用户刷新时闪白。

## 4. 需求 ↔ 实现 ↔ 验证对照表（R1–R16）

> “自检”= `node tests/selfcheck.mjs`；“e2e”= `python tests/e2e_playwright.py`（62 项，见 `VERIFICATION.md`）；“手动”= 打开页面按步骤操作即可判定。

| 编号 | 需求摘要 | 实现位置（文件 · 符号） | 如何验证 |
|---|---|---|---|
| R1 | 多页纯静态、零依赖、相对链接互达 | 6 个 HTML；每页底部按 `js/data.js → js/budget.js → js/main.js` 加载 3 个经典脚本 | 自检 §1、§2（无外链、无 import/module）、§7（站内链接存在）；e2e §6（6 页遍历 0 报错） |
| R2 | 品牌视觉与设计变量 | `css/style.css` 的 `:root` 与 `:root[data-theme="dark"]`；`main.js` 的 `applyTheme` | 自检 §4（26 个颜色 + 布局 + 断点与 tokens 对比）；e2e §1、§2 |
| R3 | 顶栏、导航、`aria-current`、skip link、四栏页脚 | 各页 `header.site-header` / `footer.site-footer`；`.skip-link` | e2e §1（导航 5 项、首个 Tab 聚焦 skip link）、§6（aria-current 遍历）；自检 §7 |
| R4 | 首页六段结构 | `index.html`；`main.js` 的 `renderFeatured` | e2e §1（精选 3 张、h1、标题）；截图 01；手动对照 `assets/wireframes.svg` |
| R5 | 8 个案例数据渲染 + 程序生成 SVG 插画 | `data.js` `cases`；`main.js` 的 `caseCard` / `artSvg` | 自检 §3（8 个、每类 2 个、深比较）；e2e §3（卡片信息完整）；§1（SVG 全部合规） |
| R6 | 案例筛选 | `main.js` 的 `applyFilter` / `renderCases`；`cases.html` 的 `.chip[data-filter]` | e2e §3（点击 + 键盘 + 状态文字 + 空状态）、§7（手机触摸筛选） |
| R7 | 3 个套餐卡 + 4 条 FAQ | `pricing.html`（由 `data.js` 的 `packages` / `faq` 生成） | e2e §4（pkg=3、featured=1、faq=4、open=1）；自检 §3 |
| R8 | 关于页：故事、3 原则、3 成员、5 时间线 | `about.html` | e2e §6（h1、team=3、timeline=5）；截图 09 |
| R9 | 联系表单：校验、焦点、localStorage、编号 | `main.js` 的 `RULES` / `validateField` / `validateLead` / `saveLead` / `newLeadId` / `renderRecent` / `initLeadForm` | e2e §5（13 项断言）、§7（手机提交）；自检 §4（存储键） |
| R10 | 响应式断点与列数切换 | `css/style.css` 的 `@media (max-width: 980 / 880 / 720 / 420px)` | e2e §1、§3、§7（overflow=0；手机单列坐标断言）；自检 §7（断点存在） |
| R11 | 可访问性与语义 | 全部 HTML（`lang`、h1、`main`、aria-*、label）；`style.css` `:focus-visible` / `prefers-reduced-motion` | e2e §1（skip link、SVG 合规 0）、§6（每页 1 个 h1、aria-current）；自检 §2、§7 |
| R12 | 深浅主题：跟随系统、手动、持久化、无闪回 | `<head>` 内联脚本；`main.js` 的 `currentTheme` / `applyTheme` / `initTheme` | e2e §2（切换、aria-pressed、localStorage、刷新保持、切回）；自检 §4 |
| R13 | 预算估算器：纯函数 + 实时 + 越界夹取 | `js/budget.js` 的 `calc` / `round100` / `clamp`；`main.js` 的 `initEstimator` | 自检 §5（公式 9 项）；e2e §4（默认值、与函数逐字比较、越界夹取与恢复、aria-live） |
| R14 | 汉堡菜单 ARIA 与关闭逻辑 | `main.js` 的 `initNav`；`style.css` 的 `@media (max-width: 880px)` | e2e §7（默认收起、点开、Esc 关闭并还焦点、点链接跳转后收起）；§1（桌面隐藏汉堡） |
| R15 | 手机端表单单列、触摸目标、全流程 | `style.css` `.btn / .chip / .nav-toggle / .control` 尺寸；`@media (max-width: 720px)` 的 `.form-grid` | e2e §7（单列表单坐标断言、手机完整提交成功）；截图 06–08、10、11 |
| R16 | 零报错、零外链、localStorage 异常安全、纯函数可单测 | `try/catch` 包裹全部 `localStorage` 调用；无网络 API；`budget.js` UMD 导出 | 自检 §2、§5、§7；e2e 全流程监听 console/pageerror/response（各节 0 报错 / 0 个 ≥ 400 响应） |

## 5. 关键实现说明

- **主题无闪回**：CSS 默认是浅色变量，`<head>` 内联脚本在首帧前把 `data-theme` 设好，深色样式通过 `:root[data-theme="dark"]` 覆盖，不依赖 JS 加载完成。
- **估算器**：`budget.js` 是 UMD 风格纯函数（浏览器挂 `window.QH_BUDGET`，Node 里 `module.exports`）；所有常量与 `assets/design-tokens.json` 的 `estimator` 一致。界面在 `input` / `change` 事件上重算，结果区用 `aria-live="polite" aria-atomic="true"` 让读屏整块播报。
- **表单**：`RULES` 数组把字段 id、错误元素 id、校验函数、错误文案放在一起；提交时全量校验、聚焦第一处错误；失焦校验单字段；已标红字段在输入时即时复核。
- **可访问性**：所有内联 SVG 图标 `aria-hidden="true"`，案例插画 `role="img" + aria-label`；交互控件的状态只通过 ARIA 属性表达（`aria-pressed`、`aria-expanded`、`aria-current`、`aria-invalid`、`aria-live`）。
- **响应式**：所有宽度使用 `minmax(0, 1fr)` 网格与 `flex-wrap`，避免长内容撑破网格造成横向滚动；手机端页头图标按钮宽度压缩、隐藏 CTA 与主题文字。

## 6. 测试

```bash
# 1) 零依赖自检（必跑，约 1 秒，退出码 0 即通过；在交付包任意位置执行均可）
node tests/selfcheck.mjs

# 2) 浏览器端到端验收（可选；需要 Python 3.9+、playwright 和本机 Chrome/Edge）
#    先在 <item>/ 目录启动静态服务器：
python -m http.server 8792 --bind 127.0.0.1 --directory site
#    再运行（默认访问 http://127.0.0.1:8792/，截图写入 <item>/screenshots/）：
python tests/e2e_playwright.py
#    可选参数：--url http://127.0.0.1:8792/  --shots screenshots  --headed
#    退出码 0 = 62 项全过
```

e2e 只在桌面 1440×900 与手机 390×844（触摸）两个视口上跑真实点击 / 输入 / 键盘操作；写入的 `localStorage` 只存在于测试浏览器上下文里。

## 7. 截图清单（`screenshots/`）

| 文件 | 内容 |
|---|---|
| 01-home-desktop.png | 首页首屏（1440×900，浅色，skip link 处于聚焦态） |
| 02-home-dark.png | 首页首屏（深色主题） |
| 03-cases-filter.png | 案例页筛选「私家庭院」后的 2 张卡片与状态文字 |
| 04-pricing-estimator.png | 报价页估算器：商业景观 / 200㎡ / 新中式 + 自动灌溉 + 雨水回收 |
| 05-contact-success.png | 联系页提交成功面板（预约编号）与「本机最近提交」 |
| 06-mobile-home.png | 手机 390×844 首页（导航收起） |
| 07-mobile-menu.png | 手机端汉堡菜单展开（5 个导航项） |
| 08-mobile-cases.png | 手机端案例页单列卡片 |
| 09-about-desktop.png | 关于页（桌面） |
| 10-mobile-pricing.png | 手机端报价页估算器结果（露台与屋顶） |
| 11-mobile-contact-success.png | 手机端提交成功面板 |

## 8. 已知边界

- 联系表单不会真正发送邮件或短信——记录只写入当前浏览器的 `localStorage`（键 `qinghe-leads-v1`），这是题目“纯静态、无后端”的直接结果；接入真实后端时可把 `initLeadForm` 的成功分支替换为一次接口调用。
- 主题默认跟随系统，仅在用户点击切换后写入 `localStorage`；清除站点数据会恢复跟随系统。
- 浏览器禁用 `localStorage` 时主题切换只在当前页面生效、表单仍可校验但记录不持久（所有访问都有 `try/catch`）。
