# 验证方法与最近一次结果（VERIFICATION）

> 本文件记录**怎么复跑验证**、**每一项检查是什么**，以及**最近一次完整运行的真实输出摘要**。
> 运行日期：2026-12-29（UTC+8）。环境：Windows 11、Node v24、Python 3.11、本机 Chrome（headless，`--autoplay-policy=no-user-gesture-required`）、Playwright；视口 1440×900 与 390×844（触摸）。

## 1. 三层验证

| 层 | 命令 | 需要什么 | 耗时 | 退出码 |
|---|---|---|---|---|
| L1 静态自检 | `node tests/selfcheck.mjs` | 仅 Node（零依赖、不联网、不启动浏览器） | 约 1 秒 | 0 = 全过，1 = 有失败项 |
| L2 浏览器端到端 | `python tests/e2e_playwright.py` | Python 3.9+、playwright、本机 Chrome/Edge、本地静态服务器（`python -m http.server 8792 --bind 127.0.0.1 --directory site`） | 约 1–2 分钟 | 0 = 62 / 62 全过 |
| L3 人工目检（可选） | 打开 `screenshots/` 与 `assets/wireframes.svg` 对照 | 浏览器或图片查看器 | 数分钟 | 主观 |

e2e 可选参数：`--url http://127.0.0.1:8792/`、`--shots screenshots`、`--headed`。脚本会重写 `screenshots/` 下的 01–11 号截图（写入的 `localStorage` 只存在于测试浏览器上下文中）。Windows 下若控制台中文乱码，用 `cmd /c "set PYTHONUTF8=1&& python tests\\e2e_playwright.py > e2e.log 2>&1"`。

## 2. 最近一次结果摘要

### 2.1 L1 自检 `node tests/selfcheck.mjs`

**结果：157 / 157 项通过（全部 PASS，0 FAIL，退出码 0）。** 共 8 节：

1. 交付文件齐全：四部分所需 25 个文件全部存在；`screenshots/` 含 11 张有效 PNG（> 8KB，PNG 文件头校验）。
2. 零外链、零网络、零凭证：6 个页面与样式表无 `http(s)` 外链、无 `@import`；3 个 JS 无 `fetch` / `XHR` / `import` / `export` / `WebSocket` / `sendBeacon`；页面无 `type="module"`；每页按 `data.js → budget.js → main.js` 顺序加载 3 个经典脚本；无凭证字样；不引用任何位图；3 个 JS 通过 `node --check`。
3. 内容数据：`assets/site-data.json` 与 `site/js/data.js` 的 `QH_DATA` 逐字段深一致；8 个案例（4 类型各 2 个）、5 个分类（首项「全部」）、3 个套餐（恰 1 个 `best`，全案设计）、4 步流程、3 条评价、4 条 FAQ；案例字段完整（3 个标签、4 色 palette、`art`）；`studio` 字段完整且邮箱为 `.example` 虚构域名。
4. 设计变量与常量：`:root` 的 13 个颜色与 `tokens.colors.light` 逐一相等，`:root[data-theme="dark"]` 的 13 个颜色与 `tokens.colors.dark` 逐一相等；`--radius: 18px`、`--wrap: 1160px`；断点 980 / 880 / 720 / 420 与 `:focus-visible` / `prefers-reduced-motion` 均存在；`budget.js` 的 `RATES / STYLES / EXTRAS` 与 `tokens.estimator` 一致；`main.js` 含 6 个初始化函数并导出 `window.QH`，使用存储键 `qinghe-theme` / `qinghe-leads-v1`，localStorage 访问包在 `try/catch` 中。
5. 估算公式（Node 直接 `require` `budget.js` 实测）：默认 44600 / 54600 / 49600 / 3000 / 25；商业景观 200㎡ 新中式 + 灌溉 + 雨水 → 202300 / 247300 / 224800 / 13500 / 35；面积 5→10、9999→2000、`"abc"`→80、80.6→81、缺失→80；重复选配去重、未知选配忽略；未知类型/风格回落默认值；区间为未取整中值的 ±10%（四舍五入到百元）；`yuan(49600) = "¥49,600"`。
6. 编号闭合：`brief.md` 与 `site/README.md` 均覆盖 R1–R16；`rubric.md` 判定表恰 14 行、Q1–Q14 连续、每行含「是」「否」口径、视觉 4 / 功能 6 / 定量 4；`brief.md` 映射表引用全部 Q1–Q14。
7. 静态结构与素材：6 页站内 `href` 全部存在；每页 `lang="zh-CN"`、唯一 `<main id="main">` 与 `<h1>`、`title`、`meta description`、skip-link 在 `<header>` 之前；5 个导航页 `aria-current="page"` 唯一指向当前栏目、404 页不标记、每页主导航 5 项；静态 HTML 中 19 个内联 `<svg>` 全部有 `aria-hidden` 或 `role="img"+aria-label`（不合规 0 个）；`wireframes.svg` 自包含（xmlns / viewBox / 6 组 `<g>` 成对 / 14 个 `<text>` 成对 / 含 ①–⑥ / 无外链）；`design-notes.md` 关键词齐全。
8. 文档与许可：LICENSE 含 MIT 全文标题、CC-BY-4.0 与建议署名；SOURCES 关键词齐全且声明不含真实生产数据 / 个人隐私、可改写、无第三方受限素材；VERIFICATION 与 README 中记录的自检通过数（157 / 157）与本次实际总项数一致，并记录 e2e 62 / 62、截图说明与环境限制。

### 2.2 L2 端到端 `python tests/e2e_playwright.py`

**结果：62 / 62 项通过（全部 PASS，0 FAIL，退出码 0）。** 分组与实测值：

| 节 | 检查项摘要 | 实测值 |
|---|---|---|
| 1. 首页：结构、主题与导航（1440×900） | 标题与主标题；无控制台错误；默认浅色；精选案例 3 张；主导航 5 栏且 `aria-current`；桌面导航可见、汉堡隐藏；首个 Tab 聚焦 skip-link；无横向滚动；全部内联 SVG 合规 | bg=`rgb(246, 242, 232)`；overflow=0px；不合规 0 个 |
| 2. 深浅主题切换与持久化（5 项） | 点击切换 → `data-theme=dark`、`aria-pressed=true`、背景改变；写入 `qinghe-theme`；刷新后保持且无闪回；再点切回 light；全程无脚本错误 | dark bg=`rgb(15, 22, 18)`；`qinghe-theme=dark → light` |
| 3. 案例页：渲染、筛选、键盘（10 项） | 8 张卡片、5 个筛选按钮；初始仅「全部」选中、状态文字显示 8 个；点「私家庭院」→ 2 张 courtyard 且状态文字同步；点「露台与屋顶」（键盘 Enter）→ 2 张 terrace；「商业景观」「康养花园」各 2 张、空状态保持隐藏；回「全部」恢复 8 张含 4 类型；卡片信息完整；无横向滚动、无报错 | 「共 8 个案例 · 当前筛选「私家庭院」显示 2 个」；`['courtyard','courtyard']` |
| 4. 服务与报价页（9 项） | 3 个套餐（1 个「最受欢迎」）、4 条 FAQ（首条展开）；默认结果；结果区 `aria-live=polite` / `aria-atomic=true`；切到商业景观 / 200㎡ / 新中式 + 自动灌溉 + 雨水回收与 `QH_BUDGET.calc` 逐字一致；明细同步；面积 5 → 按 10㎡、`aria-invalid=true`、`data-clamped` 提示；面积 9999 → 按 2000㎡；恢复 120 → 取消越界提示与 `aria-invalid`；无报错 | 默认 `约 ¥44,600 – ¥54,600` / `¥49,600` / `约 25 天`；切换后 `约 ¥202,300 – ¥247,300` / `¥224,800` / 设计费 `¥13,500 起`；`200 ㎡ · 商业景观` / `自动灌溉、雨水回收` |
| 5. 联系表单（13 项） | 空表单 → 5 条字段错误（邮箱选填不报错）；焦点到 `#name`、`#form-status` 显示「还有 5 处需要修改，已定位到第一处。」；5 个控件 `aria-invalid=true`；失败不显示成功面板、不写存储；只留手机号错误 → 1 条且焦点在 `#phone`；改成 `138-0000-1234` 输入时自动清错；合法提交 → 成功面板 + 编号；`localStorage` 1 条、手机号去连字符为 13800001234；表单重置、错误清空；「本机最近提交」显示 1 条；刷新后仍保留；邮箱填 `abc` → 仅邮箱报错且不新增记录；无报错 | 示例编号 `QH-20261229-7037`；`{id, name:"王女士", phone:"13800001234", typeLabel:"私家庭院"}` |
| 6. 关于页、404、全站（5 项） | 关于页 h1「关于青禾」、3 位成员、5 条时间线、无横向滚动；404 页文案与两个链接可用；6 页各恰 1 个 h1、5 个导航页 `aria-current` 正确、404 不标记；全站无脚本错误 / 资源 404 | team=3 timeline=5 |
| 7. 手机 390×844 触摸（11 项） | 首页无横向滚动；汉堡显示、导航默认收起；点按展开（`aria-expanded=true`、`data-open=true`）；`Escape` 收起且焦点回到汉堡；点菜单「案例」跳转并保持收起；案例页 8 张卡片单列堆叠；触摸筛选「露台与屋顶」→ 2 张 terrace；报价页估算器切类型后更新（露台与屋顶）；联系页字段单列（称呼与手机号不同行）；手机端完整提交成功并写入 1 条；全程无报错 | overflow=0px；首两卡 x=18/18、y=551/1022、w=354；切换后 `约 ¥56,200 – ¥68,600` / `80 ㎡ · 露台与屋顶`；编号 `QH-20261229-5596` |

> 说明：e2e 每次运行都会生成新的随机编号与时间戳，上表中的编号是最近一次运行的实际值，重跑后编号会变化，但格式与断言不变。

## 3. 截图说明（`screenshots/`，11 张）

| 文件 | 内容 |
|---|---|
| `01-home-desktop.png` | 首页首屏（1440×900，浅色，skip-link 处于聚焦态） |
| `02-home-dark.png` | 首页首屏（深色主题，body 背景 `rgb(15, 22, 18)`） |
| `03-cases-filter.png` | 案例页筛选「私家庭院」后的 2 张卡片与状态文字 |
| `04-pricing-estimator.png` | 报价页估算器：**商业景观 / 200㎡ / 新中式 + 自动灌溉 + 雨水回收** 状态（约 ¥202,300 – ¥247,300），**不是初始值**；初始值（私家庭院 / 80㎡ / 自然野趣）为 `约 ¥44,600 – ¥54,600` 与 `约 25 天`，以 e2e §4 与自检 §5 为准 |
| `05-contact-success.png` | 联系页提交成功面板（预约编号）与「本机最近提交」 |
| `06-mobile-home.png` | 手机 390×844 首页（导航收起） |
| `07-mobile-menu.png` | 手机端汉堡菜单展开（5 个导航项） |
| `08-mobile-cases.png` | 手机端案例页单列卡片 |
| `09-about-desktop.png` | 关于页（桌面） |
| `10-mobile-pricing.png` | 手机端报价页估算器结果（露台与屋顶） |
| `11-mobile-contact-success.png` | 手机端提交成功面板 |

## 4. 逐条 rubric 的证据索引

| rubric | 主要证据 |
|---|---|
| Q1 | 自检 §4（26 个颜色 + 圆角 + 容器 + 断点）；e2e §1、§2；截图 01、02 |
| Q2 | 对照 `assets/wireframes.svg`；e2e §1、§3、§4、§6；截图 01、03、04、09 |
| Q3 | e2e §1（SVG 合规 0 个）、§3（卡片信息完整）；自检 §2（无位图）；截图 01、03、08 |
| Q4 | e2e §3、§7（overflow=0px、单列坐标、表单单列）；截图 06、08、10、11 |
| Q5 | 自检 §7（链接存在、aria-current、导航 5 项）；e2e §1、§6、§7（菜单开合 / Escape / 点链接） |
| Q6 | e2e §3（7 项筛选断言）、§7（手机触摸筛选）；截图 03、08 |
| Q7 | e2e §4（8 项断言）；截图 04、10 |
| Q8 | e2e §5（前 6 项：空表单、焦点、aria-invalid、单字段错误、即时清错）；`main.js` 的 `RULES` / `validateLead` / `setFieldError` |
| Q9 | e2e §5（成功路径 6 项 + 邮箱报错）、§7（手机提交）；截图 05、11 |
| Q10 | e2e §2（5 项断言）；`main.js` 的 `applyTheme` / `initTheme`；`<head>` 内联脚本 |
| Q11 | 自检 §5（20 项公式断言）；e2e §4（界面与 `QH_BUDGET.calc` 逐字比较） |
| Q12 | 自检 §3（数据规模与深比较）、§4（tokens ↔ CSS ↔ `budget.js` ↔ 存储键） |
| Q13 | 自检 §2（SVG 合规）、§7（lang / h1 / main / skip-link / aria-current）；e2e §1（首个 Tab 聚焦 skip-link、SVG 合规）、§6（全站 h1 与 aria-current） |
| Q14 | 自检 §1–§8 全部（零外链、零网络 API、脚本顺序、`node --check`、无位图、无凭证、try/catch、总数一致）；e2e 各节 0 控制台错误 / 0 个 ≥ 400 响应（62 / 62） |

## 5. 本机无法自动验证的项（如实声明）

以下项目**未在本次自动化中实测**，判定时请以对应手工步骤为准：

1. **Safari、Firefox、旧版 Edge 的渲染与行为**：e2e 仅使用本机 Chrome（Chromium 内核，`C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe`）以 headless 方式运行。`color-mix()`、`backdrop-filter`、`:focus-visible`、`<details>` 等特性在目标浏览器上的表现未逐一验证。
2. **真实手机 / 平板的触摸、软键盘与系统字体回退**：手机端只通过 Chromium 的 390×844 触摸仿真（`has_touch=True, is_mobile=True`）验证；真机上的地址栏高度、软键盘弹出时的滚动、iOS Safari 的 100vh 行为与安全区未测。
3. **真实操作系统的深色模式首帧表现**：e2e 验证了“手动切换 → 持久化 → 刷新后保持”的链路；“无存储记录时跟随 `prefers-color-scheme`”这一分支由 `<head>` 内联脚本实现，本次没有用 `color_scheme="dark"` 的独立上下文断言其首帧，也未做录屏级的闪烁检测；需要在系统深色模式下手工刷新确认。
4. **真实读屏软件（NVDA / JAWS / VoiceOver）与浏览器的无障碍树**：测试只断言了 ARIA 属性与 DOM 状态（`aria-live`、`aria-invalid`、`aria-expanded`、`aria-current`、`aria-pressed`），没有实际听取播报内容；“跳到主要内容”的真实键盘流转与焦点环外观也只做了部分断言和截图目检。
5. **浏览器缩放 200% / 400%、Windows 高对比度（强制颜色）模式、减少动态效果系统开关**：`prefers-reduced-motion` 规则已写入样式表并经静态检查，但未在系统开关打开的情况下做行为级验证。
6. **性能指标（Lighthouse / LCP / CLS）与视觉美感**：本题 rubric 不包含 Lighthouse 分数；插画、排版与配色的美观程度属于主观判断，只通过截图目检。
7. **真实网络传输与后端**：本站点设计为纯静态、无网络请求；表单只写入当前浏览器的 `localStorage`，不发送邮件或短信（非目标，见 `brief.md` §5）。

## 6. 一键复跑清单

```bash
# 在 <item>/ 目录下
node tests/selfcheck.mjs                     # 期望：==== 自检结果：157 / 157 项通过 ====，退出码 0

python -m http.server 8792 --bind 127.0.0.1 --directory site   # 终端 A（保持运行）
python tests/e2e_playwright.py               # 终端 B：期望 ==== 结果：62 / 62 项通过 ====，退出码 0，并重写 screenshots/01–11
```
