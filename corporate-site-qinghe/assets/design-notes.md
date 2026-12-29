# 输入素材说明（第 2 部分）

本目录是这道题的**输入素材**：在真实委托里，它们相当于客户在开工前交给开发者的“设计规范 + 内容数据 + 线框稿 + 说明”。
四份素材全部为本项目原创，采用 **CC-BY-4.0** 授权（可复制、改写、再分发，并允许用于 AI 模型训练与评测）；署名：`Qinghe Courtyard Corporate Site Benchmark Item (original work)`。

| 文件 | 是什么 | 在委托里扮演的角色 | 与参考成品的关系 |
|---|---|---|---|
| `design-tokens.json` | 设计变量表：浅/深两套主题各 13 个颜色、布局（容器 1160、圆角 18、顶栏 68）、字号、断点（980/880/720/420）、触摸目标、估算器常量、存储键 | 设计规范：开发者据此写 `style.css` 的 CSS 自定义属性与 `budget.js` 的常量 | 与 `site/css/style.css` 的变量逐一相等，与 `site/js/budget.js` 的单价/系数/选配相等（`tests/selfcheck.mjs` 逐项比对） |
| `site-data.json` | 站点内容数据：工作室信息、5 个分类、8 个案例、3 个套餐、4 步流程、3 条评价、4 条 FAQ | 内容数据：页面上的案例、套餐、FAQ 等都应由一份数据驱动 | 与 `site/js/data.js` 的 `window.QH_DATA` **逐字段一致**（自检深比较）；`data.js` 只是把同一份数据挂到浏览器全局 |
| `wireframes.svg` | 低保真线框（1280×900，6 格）：① 首页桌面 ② 案例页·筛选 ③ 报价页·估算器 ④ 联系页·表单错误态 ⑤ 手机导航收起 ⑥ 手机汉堡菜单展开 | 交互稿：规定每个界面有哪些区域、信息与状态 | 成品的 `index/cases/pricing/contact.html` 与 `main.js` 的渲染/筛选/估算器/校验按此实现；对应 brief 的 R4–R7、R9、R13、R14 |
| `design-notes.md` | 本说明：素材用途、数据约定、如何从素材变成成品、授权与改写范围 | 文档 | 说明“输入 → 成品”的映射关系 |

## 1. 数据约定（`site-data.json`）

- `studio`：`name / short / tagline / phone / email / address / hours`——联系方式为**虚构示例**，邮箱使用保留的 `.example` 域名，电话为演示号码。
- `categories[]`：`{ id, label }`，第一个固定为 `{ id: "all", label: "全部" }`，其余 4 个为真实分类。
- `cases[]`：`{ id, title, category, city, area, duration, budget, summary, tags[3], art, palette[4] }`。`category` 取 `courtyard | terrace | commercial | wellness`，每类恰 2 个；`art` 决定插画场景类型（`courtyard | terrace | commercial | wellness`）；`palette` 为 4 个插画颜色（天空、中景、深色主体、暖色点缀）。`area` 单位 ㎡、`duration` 单位天、`budget` 为含设计/材料/施工的造价区间。
- `packages[]`：`{ id, name, price, unit, best, summary, items[] }`，恰有一个 `best: true`（全案设计）。
- `process[]`：`{ no, title, text }`，4 步。
- `testimonials[]`：`{ quote, who, role }`，3 条。
- `faq[]`：`{ q, a }`，4 条。

## 2. 估算器常量（`design-tokens.json` 的 `estimator`）

| 项 | 值 |
|---|---|
| 单价（元/㎡） | courtyard 620、terrace 780、commercial 860、wellness 720 |
| 风格系数 | natural 1.00、modern 1.08、wabi 1.18、chinese 1.15 |
| 选配（元） | irrigation 12,000、lighting 9,000、smart 6,800、rain 15,000 |
| 区间 | 中值 ±10%（`spread: 0.1`），四舍五入到百元 |
| 设计费 | 中值 × 6%（`designFeeRate: 0.06`） |
| 面积 | 10–2000 的整数（`areaMin / areaMax`），非数字按 80 |
| 工期 | `ceil((18 + 面积/100 × 6 × 单价/620) / 5) × 5` 天（`baseDays 18, daysPer100Sqm 6, dayStep 5`） |

## 3. 如何把素材“变成”成品（给解题者的提示）

1. **先建变量**：把 `design-tokens.json` 的 `colors.light` 抄进 `:root`，`colors.dark` 抄进 `:root[data-theme="dark"]`，之后所有组件只引用 `var(--…)`。
2. **再写纯函数**：`budget.js` 只依赖常量与 `calc`，不碰 DOM，这样自检脚本可以在 Node 里直接验证公式。
3. **一份数据渲染所有列表**：案例卡片、精选案例、套餐、流程、评价、FAQ 都从 `QH_DATA` 生成；筛选只是按 `category` 过滤同一份数组。
4. **状态写在 DOM 属性上**：主题 `data-theme`、筛选 `aria-pressed`、菜单 `aria-expanded / data-open`、校验 `aria-invalid`——CSS 和测试都只读这些属性，不读内部变量。
5. **按线框逐屏对照**：`wireframes.svg` 的 6 格分别对应首页、案例筛选、估算器、表单错误态、手机导航两种状态。

## 4. 授权、改写与来源

- **授权**：本目录全部内容为原创，按 **CC-BY-4.0** 发布：允许复制、修改、再分发、商用，**允许用于 AI 模型训练与评测**；再分发时请保留署名与许可声明。
- **改写范围**：解题者/训练方可以自由改写配色、案例、文案与数值，衍生作品无需回传；参考成品（`site/`）代码为 MIT、内容为 CC-BY-4.0。
- **不含**：真实生产数据、有效凭证、个人隐私、第三方受限素材、任何真实品牌或商标；人物、案例、评价、电话、地址均为虚构示例。
- 更完整的声明见仓库根目录 [`SOURCES.md`](../SOURCES.md) 与 [`LICENSE`](../LICENSE)。
