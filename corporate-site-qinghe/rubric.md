# 验收 Rubric · 「青禾庭院」品牌企业官网（第 4 部分）

> **判定方式**：共 14 条，全部为**二值判定**（是 / 否），没有部分分。每条给出类别（视觉 / 功能 / 定量）、判定内容、明确的「是 / 否」口径、验证方法与证据。
> **通过标准**：14 条全部为「是」才算通过；任一条为「否」即判未达标（不设权重）。
> 类别分布：视觉 4 条（Q1–Q4）、功能 6 条（Q5–Q10）、定量 4 条（Q11–Q14）。
> 复跑命令：`node tests/selfcheck.mjs`（零依赖，必跑）与 `python tests/e2e_playwright.py`（浏览器实测，62 项）。最近结果见 [`VERIFICATION.md`](VERIFICATION.md)。

## 1. 判定表

| 编号 | 类别 | 判定内容 | 是（达标）/ 否（不达标）的判定口径 | 验证方法与证据 |
|---|---|---|---|---|
| Q1 | 视觉 | 品牌视觉与深浅两套主题符合设计变量 | **是**：`:root` 与 `:root[data-theme="dark"]` 的 13 个颜色变量与 `assets/design-tokens.json` 逐一相等；默认浅色下 body 背景为 `rgb(246, 242, 232)`，切到深色后为 `rgb(15, 22, 18)` 且卡片、文字、描边、按钮同步变化；首次访问无存储记录时跟随 `prefers-color-scheme`；头部内联脚本先设 `data-theme`，刷新深色时不闪回浅色。**否**：任一色值偏离、深色下仍有组件保持浅色底导致文字不可读、刷新后主题丢失或闪回。 | 自检 §4（变量与 tokens 对比）；e2e §1、§2（背景色、data-theme、刷新保持）；截图 `01-home-desktop.png`、`02-home-dark.png`；`site/css/style.css` 顶部变量块。 |
| Q2 | 视觉 | 首页与内页版面结构完整、与线框一致 | **是**：首页含 hero（eyebrow、主标题、导语、2 个 CTA、3 个数据、右侧插画与徽标）、服务 3 卡、精选案例 3 张、流程 4 步、评价 3 条、CTA 横幅；内页有页头（面包屑 + h1 + 导语）；案例页有筛选条 + 卡片网格；报价页有 3 个套餐（全案设计带「最受欢迎」角标）+ 估算器 + FAQ；关于页有故事、3 条原则、3 位成员、5 条时间线；联系页为表单 + 右侧信息栏；页脚四栏 + 版权行。**否**：任一区块缺失、线框规定的 CTA 或数据项缺失、版面出现明显重叠或错位。 | 对照 `assets/wireframes.svg`；截图 `01-home-desktop.png`、`03-cases-filter.png`、`04-pricing-estimator.png`、`09-about-desktop.png`；e2e §1、§3、§4、§6。 |
| Q3 | 视觉 | 案例卡片与程序生成插画 | **是**：8 张卡片各含一张内联 SVG 插画（`role="img"` + 以案例标题命名的 `aria-label`，按 4 种艺术类型绘制不同场景），无任何位图文件；卡片信息完整：类型标签、城市、标题、面积 ㎡、工期 天、造价、摘要、3 个要点标签；同页卡片风格统一，悬停有轻微上浮。**否**：使用位图/外链图片、插画缺少可访问名称、卡片缺 2 项以上信息。 | 截图 `01-home-desktop.png` 精选区、`03-cases-filter.png`、`08-mobile-cases.png`；e2e §1（SVG 全部合规）、§3（卡片信息）；自检 §2（无位图引用）。 |
| Q4 | 视觉 | 响应式布局：桌面三段列数、手机单列、无横向滚动 | **是**：1440px 下案例 3 列、hero 两栏；390px 下案例单列堆叠（首两张卡片同 x、第二张 y 明显更大、宽度 > 320px）、表单单列（手机号输入框在称呼下方）、导航收起为汉堡按钮；360–1440px 所有页面 `scrollWidth − clientWidth ≤ 0`；≤ 420px 隐藏顶栏 CTA。**否**：任一视口出现横向滚动、手机端仍是两列卡片、表单字段同行挤压、汉堡按钮不显示。 | e2e §3、§7（overflow=0px；单列坐标断言；单列表单断言）；截图 `06-mobile-home.png`、`08-mobile-cases.png`、`10-mobile-pricing.png`、`11-mobile-contact-success.png`。 |
| Q5 | 功能 | 多页站点与导航：互达、当前页标记、汉堡菜单开合 | **是**：6 个 HTML 页面均可访问（404 返回 200 的静态页）；5 个导航页的 `aria-current="page"` 唯一且指向当前栏目，404 页不标记；所有站内 `href` 指向存在的文件；桌面端导航横排可见、汉堡按钮 `display:none`；手机上导航默认收起（`aria-expanded="false"`），点汉堡展开（`true`、`data-open="true"`、面板可见），`Escape` 收起并把焦点还给按钮，点击面板外收起，点击菜单内链接跳转后收起。**否**：死链、当前页标记缺失或错位、桌上仍显示汉堡按钮、手机菜单无法用键盘关闭或关闭后焦点丢失。 | 自检 §7（站内链接全部存在）；e2e §1（桌面导航）、§6（aria-current 遍历）、§7（菜单开合 / Esc / 点链接跳转）；`site/js/main.js` 的 `initNav`。 |
| Q6 | 功能 | 案例筛选 | **是**：初始 8 张卡片、5 个筛选按钮、仅「全部」`aria-pressed="true"`、状态文字含「显示 8 个」；点「私家庭院」→ 恰 2 张且 `data-category` 全为 `courtyard`、状态文字「共 8 个案例 · 当前筛选「私家庭院」显示 2 个」、仅该按钮 `aria-pressed="true"`；键盘聚焦按钮按 Enter 同样生效；露台/商业/康养各 2 张；回到「全部」恢复 8 张、4 个类型齐全；`#case-empty` 在非空时保持隐藏。**否**：筛选后数量或类别错误、选中态不同步、键盘不可用、状态文字不更新。 | e2e §3（7 项筛选断言，含坐标类别列表）；e2e §7（手机触摸筛选）；截图 `03-cases-filter.png`、`08-mobile-cases.png`。 |
| Q7 | 功能 | 预算估算器交互 | **是**：初始显示 `约 ¥44,600 – ¥54,600` / `¥49,600` / 工期 `约 25 天`；修改类型、面积、风格或选配后无需提交即更新结果、中值、设计费、面积与类型、工期、已选配 6 项；结果区带 `aria-live="polite"` 与 `aria-atomic="true"`；面积填 5 → 按 10㎡ 计算、输入框 `aria-invalid="true"`、提示带 `data-clamped="true"` 且文字说明按 10㎡；填 9999 → 按 2000㎡；恢复 120 → `aria-invalid` 被移除、提示回到默认、结果 120 ㎡；提交按钮被拦截（`preventDefault`）不刷新页面。**否**：需要点按钮才更新、结果与明细不同步、越界值直接参与计算且无提示、恢复后仍标红。 | e2e §4（8 项断言）；截图 `04-pricing-estimator.png`、`10-mobile-pricing.png`；`site/js/main.js` 的 `initEstimator`。 |
| Q8 | 功能 | 联系表单校验与焦点管理 | **是**：空表单提交 → 5 条字段错误（称呼、手机号、项目类型、需求描述、同意勾选；邮箱选填不报错）、`#form-status` 显示「还有 5 处需要修改，已定位到第一处。」、焦点在 `#name`、5 个控件 `aria-invalid="true"`；只把手机号写错（12345）→ 仅 1 条错误且焦点在 `#phone`；改成 `138-0000-1234` 后输入时错误自动清除、`aria-invalid` 移除；选填邮箱填 `abc` → 仅邮箱报错。**否**：空表单能提交、错误数量或字段不对、焦点不跳到第一处错误、改正后错误不消失。 | e2e §5（7 项断言）；`site/js/main.js` 的 `RULES` / `validateLead` / `setFieldError`；`site/contact.html` 的 `aria-describedby` 关联。 |
| Q9 | 功能 | 提交成功、本地记录与手机端完整提交 | **是**：全部合法时显示 `#form-success`，`#lead-id` 匹配 `^QH-\d{8}-\d{4}$`；`localStorage["qinghe-leads-v1"]` 为数组且恰 1 条，字段 `id / name / phone（去空格与连字符）/ email / type / typeLabel / budget / message / at` 正确；表单重置、错误清空、`#form-status` 清空；`#recent-box` 可见并显示编号与称呼；刷新后记录仍在；失败提交不显示成功面板也不写存储；手机 390px 视口可完整填表并提交成功。**否**：编号格式不符、字段缺失或手机号未规范化、刷新记录丢失、失败也写库、手机端无法提交。 | e2e §5（成功路径 6 项）、§7（手机提交）；截图 `05-contact-success.png`、`11-mobile-contact-success.png`；`saveLead` / `renderRecent`。 |
| Q10 | 功能 | 主题切换与持久化 | **是**：点击 `#theme-toggle` → `data-theme="dark"`、`aria-pressed="true"`、`localStorage["qinghe-theme"]="dark"`、body 背景变为 `rgb(15, 22, 18)`；刷新后仍为 dark 且 `aria-pressed="true"`；再次点击切回 light、`aria-pressed="false"`、存储更新为 `"light"`、背景回到 `rgb(246, 242, 232)`；全过程 0 报错。**否**：按钮无状态反馈、主题不持久、刷新后 `aria-pressed` 与实际不符。 | e2e §2（5 项断言）；`site/js/main.js` 的 `applyTheme` / `initTheme`；`<head>` 内联脚本。 |
| Q11 | 定量 | 估算公式与纯函数结果精确 | **是**：`budget.js` 可在 Node 中直接 `require` 并调用 `calc`；`calc({type:"courtyard", area:80, style:"natural", extras:[]})` 返回 `low=44600, high=54600, mid=49600, designFee=3000, days=25`；`calc({type:"commercial", area:200, style:"chinese", extras:["irrigation","rain"]})` 返回 `low=202300, high=247300, mid=224800, designFee=13500, days=35`；`area=5` 按 10 计算、`area=9999` 按 2000 计算、`area="abc"` 按 80 计算；重复选配去重；浏览器界面显示的值与 `QH_BUDGET.calc` 的计算结果逐字一致。**否**：任一数值偏差、界面与函数结果不一致、越界不夹取或重复计费。 | 自检 §5（公式 9 项断言）；e2e §4（界面结果与函数期望逐字比较）；`site/js/budget.js`。 |
| Q12 | 定量 | 内容数据与设计变量规模精确 | **是**：`assets/site-data.json` 与 `site/js/data.js` 的 `QH_DATA` 逐字段深比较一致；8 个案例（每个类型恰 2 个）、5 个分类、3 个套餐（恰 1 个 `best:true`）、4 条 FAQ、4 步流程、3 条评价；4 个选配项；`design-tokens.json` 的颜色与 CSS 变量逐一相等，`radius=18`、`wrap=1160`、断点 980/880/720/420 均出现在样式表中；`budget.js` 的单价/系数/选配与 tokens 的 `estimator` 字段一致；存储键 `qinghe-theme` / `qinghe-leads-v1` 在 `main.js` 中存在。**否**：任一数量不符、两份数据不一致、tokens 与 CSS/JS 任一数值不一致。 | `node tests/selfcheck.mjs` §3、§4（逐项 PASS 才通过）。 |
| Q13 | 定量 | 可访问性定量指标 | **是**：6 个页面各自恰好 1 个 `<h1>`；`<html lang="zh-CN">`；每页有「跳到主要内容」链接且它是首个可聚焦元素、目标 `#main` 存在；所有内联 `<svg>` 均满足「`aria-hidden="true"`」或「`role="img"` 且有非空 `aria-label`」，不合规数为 0；5 个导航页各恰有 1 个导航链接带 `aria-current="page"`；表单 7 个控件都有 `label for` 或包裹式 `<label>`；`:focus-visible` 与 `prefers-reduced-motion` 规则存在；图标按钮（主题切换、汉堡、筛选）都有 `aria-label` 或可见文字。**否**：任一页 h1 数量不为 1、存在无可访问名称的 SVG 或按钮、skip link 缺失或不是首个焦点。 | 自检 §2、§7（静态结构）；e2e §1（首个 Tab 聚焦 skip link、SVG 合规数 0）、§6（全站 h1 与 aria-current）；`site/css/style.css`。 |
| Q14 | 定量 | 工程与健壮性 | **是**：6 个页面与 CSS 不含任何 `http(s)` 资源引用、无 `@import`；JS/HTML 不含 `fetch` / `XMLHttpRequest` / `import` / `module` / `WebSocket` / `sendBeacon`；每页按 data.js → budget.js → main.js 顺序加载 3 个经典脚本；3 个 JS 通过 `node --check`；无位图文件引用（无 `.png/.jpg/.webp` 等）；源码无凭证字样；`localStorage` 读写包裹在 `try/catch`；自检全部通过；e2e 62/62 通过且全程 0 控制台错误、0 个 ≥ 400 的响应。**否**：任一外链或网络请求、任一脚本错误 / 404、任一 JS 语法错误、敏感字样、e2e 有失败项。 | `node tests/selfcheck.mjs`（全部）；`python tests/e2e_playwright.py`（62 项）；`VERIFICATION.md`。 |

## 2. 不计入扣分的实现自由

- 具体插画形状与配色细节（案例插画只要风格统一且可访问名称正确）。
- 文案措辞、间距的细微调整（只要不偏离 `design-tokens.json` 的颜色、圆角、容器宽度与断点）。
- 「本机最近提交」显示 5 条或更多；成功面板文案措辞。

## 3. 常见误判提示

- 截图 `04-pricing-estimator.png` 展示的是「商业景观 / 200㎡ / 新中式 + 自动灌溉 + 雨水回收」状态（约 ¥202,300 – ¥247,300），不是初始值；初始值以 Q7、Q11 为准。
- e2e 每次运行都会写入它自己的浏览器上下文中的 `localStorage`，不影响你的日常浏览器。
- 页面在 `file://` 下也能打开，但 e2e 与自检以静态服务器（`http://127.0.0.1:8792/`）为准。
