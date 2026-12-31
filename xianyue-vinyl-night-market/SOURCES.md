# 资料来源与原创声明（SOURCES）

## 1. 一句话结论

本目录内全部内容——虚构独立唱片店「弦月唱片行 XIANYUE RECORDS」、虚构活动「黑胶夜市 2027」（2027.05.15—16，虚构场地「滨江旧纱厂 3 号仓」）、虚构设计工作室「折线事务所」、8 组虚构阵容与曲风、12 个虚构摊位、3 档票与权益、6 条 FAQ、1440 × 4820 整页参考设计稿 `assets/reference.svg`、设计规格 `assets/design-spec.md`、数据 `assets/data.json`、手算样例 `assets/worked.json`、设计变量 `assets/design-tokens.json`、品牌标志 `assets/brand-logo.svg`、两轮需求 `brief.md`、`rubric.md`、网页代码 `site/`、自检 `verify.mjs`、浏览器端到端脚本 `tests/e2e_cdp.mjs`、归档截图 `screenshots/` 与全部文档——均为**原创自编**，未使用任何第三方素材、字体文件、图标库、图片、数据集、真实品牌、真实音乐人、真实地址或真实个人数据。

## 2. 虚构品牌与设定

- 名称：**弦月唱片行（XIANYUE RECORDS）**，设定为虚构独立唱片店；每年五月在虚构场地「滨江旧纱厂 3 号仓」举办两日「黑胶夜市」，2027 年场次为 5 月 15 日（周六）与 16 日（周日），每日 13:00–22:00。整页设计稿由虚构设计工作室「折线事务所」定稿，委托事项是把设计稿像素级复刻成可交互的单页活动官网（虚构演示委托，两轮沟通 R1–R12，纯静态、无后端、无第三方库）。
- 品牌徽标 `assets/brand-logo.svg` 与页头内联标志（圆角方底 + 唱片音轨 + 珊瑚橙音环 + 酸性黄月牙）为自绘；参考设计稿、页面主视觉（黑胶唱片 + 月相 + 轨道 + 星点，内联 SVG）、卡片、按钮、图标与全部文案均为自绘 / 自写；无位图、无外部字体文件、无图标库。
- 8 组阵容（雾岛电台、蓝盐三重奏、月台十四、慢车司机、北纬三十度、猫眼石小组、珊瑚噪点、夜航船）与 12 个摊位（月纹黑胶社、沟槽档案、转速三十三、深烘夜车、唱片与拿铁、盐汽水吧、折页印刷所、铅字回响、墨迹地图、蜡线与针、月相陶作、针脚唱片柜）均为虚构，如与现实中任何乐队、店铺、品牌同名纯属巧合。

## 3. 数据来源与口径

- `assets/data.json`：确定性自编数据——`meta`（活动名、日期、场地、开放时间、口号、ticker 词条）；2 个舞台（主舞台 main / 露台舞台 terrace）；2 天（周六 sat 2027-05-15 / 周日 sun 2027-05-16）；8 组阵容（id a01–a08，字段 name / genre / stage / day / start / end / origin / blurb / colorKey）；12 个摊位（id v01–v12，摊号 A01–D03，品类 黑胶 / 咖啡 / 印刷 / 手作 各 3 个）；3 档票（早鸟单日票 ¥128、双日通票 ¥228、黑胶收藏套票 ¥388，每档 `perTier` 4 及其权益列表）；6 条 FAQ；`orderRules`（minPerTier 0、maxPerTier 4、discountThreshold 500、discountAmount 40、currency ¥）；两日时间表 `schedule.sat` / `schedule.sun` 各 4 行。
- 分布口径：主舞台 5（a01、a02、a03、a05、a08）/ 露台舞台 3（a04、a06、a07）；周六 4（a01–a04）/ 周日 4（a05–a08）；主舞台+周六 3、露台+周六 1、主舞台+周日 2、露台+周日 2；全部演出在 13:00–22:00 内且无时间冲突。
- 票务口径：小计 = Σ 单价 × 数量；小计 ≥ ¥500 立减 ¥40；合计 = 小计 − 减额；每档 0–4 张（越界夹取）。手算样例：1 张早鸟 = 128 / 0 / 128；1 张早鸟 + 2 张双日 = 584 → −40 → 544；1 张双日 + 1 张套票 = 616 → −40 → 576；三档各 1 张 = 744 → −40 → 704。
- 版式口径（`assets/design-spec.md`）：1440 画布、左右边距 96、内容宽 1248、12 列、列宽 82、列间距 24，`colX(i) = 96 + 106 × i`（colX(0)=96、colX(3)=414、colX(11)=1262），`spanW(n) = 106 × n − 24`（spanW(4)=400、spanW(6)=612、spanW(12)=1248）；主视觉几何 `HERO_GEOM`（黑胶外圆 cx248 cy320 r232、音轨 200/172/144/116、标贴 74、中心孔 7；轨道 r296、卫星点 24° 处 (518.41, 199.61)；月相 cx486 cy142 r58、掩膜圆 cx504 cy132 r46）；断点 1024 / 900 / 640；锚点 `scroll-margin-top: 104px`。
- `assets/worked.json`：手算样例——网格 6 条、阵容筛选 6 组（id 列表）、摊位筛选 5 组（摊号列表）、票务 4 组（期望张数 / 小计 / 满减 / 合计与每档小计）、主视觉几何 4 条、时间表 2 日；由 `site/app.js` 导出的纯函数复算，并由 `verify.mjs` 逐项对照。
- 参考设计稿 `assets/reference.svg`（1440 × 4820）由同一套规格常量与数据编写并固化为静态 SVG，图形元素带 `data-section` / `data-lineup` / `data-vendor` / `data-ticket` / `data-faq` 等属性，供「参考稿 ↔ 规格 / 数据 ↔ 引擎 ↔ 页面 DOM」一致性核对。
- 设计变量 `assets/design-tokens.json`：18 个语义色（含 8 个指定品牌色：墨黑 #101014、纸白 #F3EBDD、珊瑚橙 #FF5A3C、酸性黄 #E8FF59、紫罗兰 #6C4CE0、薄荷绿 #58D6B0、深墨 #1B1B22、纸白二号 #E9DFCC）、4 个强调色、字阶、间距、圆角、12 列网格常量与 20 组对比度记录；正文类对比度 ≥ 4.5:1、大号标题 ≥ 3.0:1。

## 4. 未使用第三方内容

- 无第三方库、无 CDN / 外链、无外部字体文件（仅系统字体栈）、无图标库、无位图（`assets/` 与 `site/` 内 0 个位图文件）、无外部数据集、无 AI 生成图片；全部图形为内联 SVG 与 CSS。
- 页面不使用 `fetch` / `XMLHttpRequest` / `localStorage` / `sessionStorage` / `eval` / `new Function` / `document.write` / `Math.random` / `Date.now` / `new Date`，不引用外部资源；HTML 的 `script` 与 `link` 只指向本地 `app.js` 与 `styles.css`。
- 归档截图 `screenshots/` 为本机无头 Chrome 打开 `site/index.html` 后的真实渲染截图，仅作验证记录，不被页面或 `verify.mjs` 引用。

## 5. 来源可追溯方式

- 每个数值可沿「`assets/data.json` / `assets/design-tokens.json` → `site/app.js` 纯函数（`colX` / `spanW` / `filterLineup` / `filterVendors` / `buildSchedule` / `computeOrder` / `clampQty` / `formatMoney` / `orbitPoint` / `vinylOuter`）→ `assets/worked.json` 手算样例 → `assets/reference.svg` 图形属性与文案 → `site/` 渲染出的 DOM 与交互状态」链条逐项复算：`node verify.mjs` 671 项、`node tests/e2e_cdp.mjs` 59 项。
- 实跑记录、验收修正与未覆盖范围见 `VERIFICATION.md`；与仓库内其他题目的差异见 `DIFFERENTIATION.md`。