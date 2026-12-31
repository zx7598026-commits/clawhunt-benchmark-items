# 验收 rubric · 弦月唱片行「黑胶夜市 2027」设计稿像素级复刻

共 14 条：视觉 V1–V4（4 条）、功能 F1–F6（6 条）、定量 Q1–Q4（4 条）。每条均为「是 / 否」可判定陈述；定量条为硬门槛，任一为「否」需返工后复验收。

## 一、视觉（V1–V4）

### V1 页头、hero 主视觉与口号条与参考设计稿对齐
**判定（是/否）**：页头高 88、墨黑底、左侧品牌标志 + 「弦月唱片行 / XIANYUE RECORDS」、五个锚点导航与珊瑚橙主 CTA；hero 墨黑底，巨型叠排标题「黑胶 / 夜市」（「夜市」为珊瑚橙 #FF5A3C）、酸性黄「2027」、日期「2027.05.15 — 05.16」、时间地点行、口号与双按钮、四枚信息标签；右侧内联 SVG 主视觉的黑胶外圆圆心 (248, 320) 半径 232、四圈音轨（200 / 172 / 144 / 116）、标贴半径 74、中心孔 7、轨道半径 296 与卫星点 (518.41, 199.61)、月牙由圆 (486, 142) r 58 减掩膜圆 (504, 132) r 46 得到；ticker 高 80、酸性黄底、深色文字循环滚动。容差：位置与尺寸与 `design-spec.md` 第 2–6 节一致，色值与令牌完全相等。
**验证方法**：浏览器 1440 宽对照 `assets/reference.svg` 的页头 / hero / ticker 区块与 `design-spec.md`；`verify.mjs` 检查 HTML 含 hero 标题两行、日期、地点与各 SVG 圆的 `cx/cy/r` 数值，CSS 中墨黑 / 纸白 / 珊瑚橙 / 酸性黄 / 紫罗兰 / 薄荷绿六色与令牌一致，ticker 高度 80。

### V2 阵容与摊位卡片网格与参考设计稿一致
**判定（是/否）**：阵容区纸白底，4 列 × 2 行共 8 张卡片，每卡 294 × 300、圆角 20、纸白二号底，含序号 `01`–`08`、舞台色圆点（主舞台珊瑚橙、露台舞台薄荷绿）、演出者名、曲风标签、分割线、时间、舞台与来源、简介；摊位区墨黑底，4 列 × 3 行共 12 张卡片，每卡 294 × 232、深墨底，含酸性黄摊位号标签 `A01`–`D03`、品类名、摊位名与特色说明。两区标题与导语和参考稿逐字一致。
**验证方法**：`verify.mjs` 检查 CSS 中卡片网格为 4 列、卡片尺寸与圆角、两区底色；检查 `reference.svg` 中 `data-card="lineup"` 为 8 个、`data-card="vendor"` 为 12 个且 id / 舞台 / 日期 / 品类 / 摊位号与 `data.json` 一一对应；页面手动核对卡片内容与顺序。

### V3 时间表、票务与 FAQ 区块的版式与状态样式与设计稿一致
**判定（是/否）**：时间表为纸白底、两个 tab（选中为墨黑实心 + 纸白文字）、主舞台与露台舞台两列、每行等宽时间 + 4px 舞台色竖条 + 演出者名 + 曲风；票务区纸白二号底，三张票档卡 400 × 252 圆角 24，各有彩色标记条、票名、价格、权益、44 × 44 步进器与小计，下方墨黑汇总条 88 高；FAQ 为纸白底，首条展开时墨黑底 + 纸白文字、其余折叠为纸白二号底 + 墨黑文字，右侧 `+` / `−` 指示。四态样式齐全：hover、focus-visible（3px 外描边，未使用 `outline: none`）、active、disabled。
**验证方法**：`verify.mjs` 检查 `reference.svg` 中 `data-ticket` 3 个且价格 128 / 228 / 388、`data-faq` 6 个且首条 `data-expanded="true"`、`data-schedule="sat"` 4 行（主舞台 3 / 露台 1）；检查 CSS 含 `:focus-visible`、`[disabled]`、`:hover`、`:active` 且无 `outline: none`；页面手动核对展开 / 选中状态。

### V4 配色、字阶与响应式在 1440 与 390 宽符合规范
**判定（是/否）**：18 个语义色（含 8 个指定品牌色）与令牌逐项相等，字阶 display 176 / h2 56 / h3 24 / lead 20 / body 16 / small 13 / eyebrow 12 / mono 14 与 `design-tokens.json` 的 `type` 一致；1440 宽沿用 12 列网格（内容 1248、列宽 82、列间距 24）；390 宽单列堆叠、无横向滚动、按钮 / chips / 步进器 / FAQ 按钮高度 ≥ 44px；所有文字对比度：正文类 ≥ 4.5、大号标题 ≥ 3.0。
**验证方法**：`verify.mjs` 比对 CSS 变量与 `design-tokens.json` 的 18 个颜色，复算 20 组对比度，检查 `--content: 1248px`、`--gutter: 24px`、`--tap: 44px`、三个断点 1024 / 900 / 640、`.btn` / `.chip` / `.tab` / `.step-btn` 的最小高度；浏览器 1440 与 390 检查版式与横向滚动。

## 二、功能（F1–F6）

### F1 阵容筛选：舞台与日期两组 chips 可叠加，计数与卡片同步，可重置
**判定（是/否）**：默认显示 8 张卡与「显示 8 / 8 组」；选「主舞台」得 5 张、选「露台舞台」得 3 张；选「周六」得 4 张、「周日」得 4 张；「主舞台 + 周六」得 3 张（雾岛电台、蓝盐三重奏、月台十四）；chip 的 `aria-pressed` 与 `data.json` 结果一致；「全部重置」恢复 8 张；无匹配时出现空态文案。
**验证方法**：页面逐一点击核对卡片数与文案；`verify.mjs` 用 `filterLineup` 复算 6 组样例（8 / 5 / 3 / 4 / 4 / 3 及其 id 列表）并与 `worked.json` 断言。

### F2 摊位筛选：品类 chips 同步计数与卡片，含空态
**判定（是/否）**：默认 12 张与「显示 12 / 12 个摊位」；黑胶 / 咖啡 / 印刷 / 手作各 3 张，摊位号分别为 A01–A03、B01–B03、C01–C03、D01–D03；`#vendor-empty` 在无结果时显示。
**验证方法**：页面点击五个 chip 核对卡片与计数；`verify.mjs` 用 `filterVendors` 复算 5 组样例的 stall 列表并与 `worked.json` 断言，检查 HTML 含 `vendor-empty` 元素。

### F3 时间表：周六 / 周日 tab 可点击与方向键切换，两个舞台分列重绘
**判定（是/否）**：默认选中周六，显示主舞台 3 行与露台舞台 1 行、计数「周六共 4 场：主舞台 3 场，露台舞台 1 场」；点「周日 05.16」后显示主舞台 2 行与露台舞台 2 行、计数随之更新；`aria-selected` 与 `tabindex` 同步；聚焦 tab 后按 ← / → 可切换并移动焦点。
**验证方法**：页面手动点击与按键；`verify.mjs` 用 `buildSchedule` 复算两日行数（4 / 4，主舞台 3+2、露台 1+2）与起点 / 终点时间，并与 `worked.json` 断言；检查 `app.js` 含 `ArrowLeft` / `ArrowRight` 与 `aria-selected`。

### F4 票务计算：步进器 0–4、边界禁用、满减与清空
**判定（是/否）**：三档票数量可用 − / + 在 0–4 之间调整，到 0 时 − 禁用、到 4 时 + 禁用；每档显示小计，汇总条实时显示票数、小计、满减与合计：1 张早鸟 → 小计 ¥128、满减 −¥0、合计 ¥128；1 张早鸟 + 2 张双日 → ¥584、−¥40、¥544；「清空」后全部归零、合计 ¥0。
**验证方法**：页面手动点击步进器核对；`verify.mjs` 用 `computeOrder` 复算 `worked.json` 的 4 组数量组合（128 / 584→544 / 616→576 / 744→704，张数 1 / 3 / 2 / 3）并断言 `clampQty` 边界（−1→0、9→4）。

### F5 FAQ 手风琴：一次只展开一条，可全部收起，键盘可操作
**判定（是/否）**：默认展开第一条（`aria-expanded="true"`、面板可见）；点另一条会收起前一条；再点已展开的一条则全部收起；按钮为原生 `button`，Enter / 空格可切换；`aria-controls` 指向对应面板 id。
**验证方法**：页面手动点击与键盘操作；`verify.mjs` 检查 HTML 含 `faq-list`，`app.js` 生成 `faq-btn` / `aria-expanded` / `aria-controls` / `role="region"` 并只允许一个 `faqOpen`；`reference.svg` 中 `data-faq` 为 6 个。

### F6 页头 / 页脚锚点、回到顶部、状态播报与减少动态效果
**判定（是/否）**：页头导航与页脚导航的 5 个锚点链接指向对应区块 id（lineup / vendors / schedule / tickets / faq），锚点区块 `scroll-margin-top: 104px` 不被固定页头遮挡；页脚有「回到顶部 ↑」；筛选计数、时间表计数与票务汇总区使用 `role="status"` / `aria-live="polite"`；`prefers-reduced-motion: reduce` 下 ticker 动画与过渡关闭。
**验证方法**：页面点击锚点与回到顶部；`verify.mjs` 检查 HTML 锚点 href 与区块 id 对应、`scroll-margin-top`、`aria-live`、`role="status"`，检查 CSS 的 `prefers-reduced-motion` 中 `.ticker-track { animation: none; }`。

## 三、定量（Q1–Q4）

### Q1 栅格公式与 `worked.json` 一致
**判定（是/否）**：`colX(i) = 96 + 106·i` → `colX(0)=96`、`colX(3)=414`、`colX(11)=1262`；`spanW(n) = 106·n − 24` → `spanW(3)=294`、`spanW(4)=400`、`spanW(6)=612`、`spanW(12)=1248`；`colX(11) + 82 = 1344 = 96 + 1248`。
**验证方法**：`verify.mjs` 以 `require("./site/app.js")` 载入 `colX` / `spanW`，对 `worked.json` 的 `grid` 6 条逐项断言，并断言 CSS 中 `--content: 1248px`、`--gutter: 24px` 与 `reference.svg` 中内容左右边 96 / 1344 一致（首张卡片 x=96、最末卡片右边 1344）。

### Q2 阵容 / 摊位筛选与时间表复算与 `worked.json` 一致
**判定（是/否）**：`filterLineup` 六组结果为 8 / 5 / 3 / 4 / 4 / 3 且 id 依次为 `a01…a08`、`a01,a02,a03,a05,a08`、`a04,a06,a07`、`a01,a02,a03,a04`、`a05,a06,a07,a08`、`a01,a02,a03`；`filterVendors` 五组为 12 / 3 / 3 / 3 / 3，摊位号 A01–A03、B01–B03、C01–C03、D01–D03；`buildSchedule` 周六 4 行（主舞台 3、露台 1，起点 13:30 / 16:00 / 19:00 / 20:30），周日 4 行（主舞台 2、露台 2）。
**验证方法**：`verify.mjs` 用 `filterLineup`、`filterVendors`、`buildSchedule` 复算并与 `worked.json` 的 `lineupFilters`、`vendorFilters`、`schedules` 逐项断言。

### Q3 票务计算与格式化复算与 `worked.json` 一致
**判定（是/否）**：四组数量 [1,0,0] / [1,2,0] / [0,1,1] / [1,1,1] 的结果分别为 张数 1 小计 128 满减 0 合计 128；张数 3 小计 584 满减 40 合计 544；张数 2 小计 616 满减 40 合计 576；张数 3 小计 744 满减 40 合计 704；边界：小计 499 不满减、500 减 40；`formatMoney(128)="¥128"`、`formatMoney(1200)="¥1,200"`、`formatMoney(0)="¥0"`；`clampQty(-1)=0`、`clampQty(9)=4`。
**验证方法**：`verify.mjs` 用 `computeOrder` 复算 4 组 `worked.orders` 并断言 subtotal / discount / total / count 与 lines；另测 499 / 500 边界与 `formatMoney`、`clampQty`。

### Q4 主视觉几何、参考稿数据与内嵌性检查全部通过
**判定（是/否）**：黑胶外圆 (248, 320) r 232、轨道点 (518.41, 199.61)、月相圆 (486, 142) r 58、掩膜圆 (504, 132) r 46 与 `worked.heroGeometry` 及页面 SVG 一致；`reference.svg` 为合法 SVG、宽 1440、含八大区块（`data-section` 9 个）与全部关键颜色、8 + 12 + 3 + 6 张卡片；`app.js` 内嵌 `DATA` 与 `data.json` 深比较相等；`site/` 三文件无外链 / fetch / XMLHttpRequest / 本地存储 / 内联 style / `<style>` 块 / 位图 / eval / `new Function` / `document.write` / `Math.random` / `Date.now`；导出前判断 `module` 存在、界面初始化位于 `typeof document !== "undefined"` 段内。
**验证方法**：`verify.mjs` 用 `vinylOuter` / `orbitPoint` / `HERO_GEOM` 复算四组几何并与 `worked.json`、页面 SVG 的圆属性比对；解析 `reference.svg` 的 `data-section` / `data-card` / `data-ticket` / `data-faq` / `data-schedule` 计数与数值；执行禁用项正则扫描与 `JSON.stringify` 深比较。
