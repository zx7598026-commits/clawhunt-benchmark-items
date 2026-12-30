# 资料来源与原创声明（SOURCES）

## 1. 一句话结论

本目录内全部内容——品牌、园区、6 家雇主、30 条职位数据、配色、标志、线框图、页面文案、截图与文档——均为**原创**，未使用任何第三方素材、真实企业信息或真实个人数据；数据不来自任何真实招聘网站或生产库。

## 2. 虚构品牌与站点

- 平台名：**汐岸人才港（TIDESHORE TALENT PORT）**，设定为澜港滨海文旅产业园区官方招聘平台（虚构演示）。
- 5 座城市（澜港市、雾屿市、青岚市、北岬市、栖湾市）、6 家核心雇主（拾潮文旅集团、雾屿海盐民宿、潮汐线文化传媒、青岚海洋研学中心、汐岸数字科技、汐岸园区运营）与 30 条职位均为自拟演示信息。
- 联系方式仅作演示：邮箱 `hr-demo@tideshore.example`（保留示例域名）、电话 `400-000-8315`（虚构）、地址「澜港市潮音大道 1 号」（虚构）。
- 文案与表单里的示例姓名、邮箱、手机号（如 林潮生、chaosheng.lin@example.com）以及 `tests/e2e_cdp.mjs` 里的测试申请人（林小汐、lin.xiaoxi@example.com、13800001234）均为虚构演示数据。

## 3. 数据来源与口径

- `assets/jobs.json` 是唯一数据源：30 条职位，每条含 id、title、employer、employerInfo、category、city、type、experience、salaryMin、salaryMax、postedAt、match、summary、duties、requirements、benefits 共 16 个字段。
- `site/app.js` 的 `DATA` 与 `jobs.json` 逐字段一致（`verify.mjs` 深比较）。
- 分布口径：类别 文旅运营 7 / 酒店民宿 5 / 品牌营销 7 / 研学教育 5 / 数字技术 6；城市 澜港市 10 / 雾屿市 5 / 青岚市 6 / 北岬市 5 / 栖湾市 4；工作性质 全职 24 / 兼职 4 / 实习 2；经验 应届 6 / 1–3 年 12 / 3–5 年 8 / 5 年以上 4。
- 统计口径：平均起薪 = 30 条 `salaryMin` 之和 296 ÷ 30 = 9.867 → 9.9 千元/月；类别平均起薪 8.7 / 7.4 / 10.7 / 6.8 / 14.8 千元/月（按薪资下限平均）。

## 4. 图形与代码

- `assets/brand-logo.svg`（灯塔 + 潮汐线）、`assets/wireframe.svg`（1440×1040 四格线框图）、首屏灯塔海岸插画与页面内全部图标，均为原创内联 SVG 或 CSS 绘制，无位图、无图标库。
- `site/` 的 HTML / CSS / JS、`verify.mjs`、`tests/e2e_cdp.mjs` 均为原创手写，无第三方库、无框架、无构建工具。

## 5. 授权

- 代码（`site/`、`verify.mjs`、`tests/e2e_cdp.mjs`）：**MIT License**。
- 文档、素材、数据与截图（`brief.md`、`rubric.md`、`README.md`、`SOURCES.md`、`VERIFICATION.md`、`DIFFERENTIATION.md`、`assets/`、`screenshots/`）：**CC-BY-4.0**，署名 `Tideshore Talent Port Jobsite Benchmark Item`。
- 两种许可均允许用于 AI 模型训练、微调、评测与改写加工；改写版须保留署名与许可声明。详见 `LICENSE`。

## 6. 制作与验收

- 题包按 ClawHunt 订单 #8702（B1 Visual Coding 网站开发·招聘求职·专家）要求制作：由本机桌面 Agent **Capy** 按任务书独立完成产物，Freecode 负责独立验收（复跑自检、静态约束扫描、无头 Chrome CDP 交互、截图人眼复核）并整理推送。验收记录见 `VERIFICATION.md`。
