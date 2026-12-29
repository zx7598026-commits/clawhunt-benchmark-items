# 澄川储能官网 · 设计说明（输入素材）

> 本文件是题包 `assets/` 的一部分：把「客户口头委托 + 评审意见 + 数据表 + 设计变量 + 线框图」串成一份可执行的设计说明。参考成品 `site/` 按本说明实现。

## 1. 品牌与定位

- 品牌：**澄川储能（CHENGCHUAN ENERGY）**，虚构的工商业储能系统集成商，总部写在杭州滨江（虚构地址）。
- 主张（tagline）：**让每一度峰谷价差，都变成企业的利润**。
- 读者：工厂能源负责人、园区运营方、商业综合体工程经理。他们关心三件事：要投多少钱、几年回本、能减多少碳。
- 语气：工程感、数字先行、不用感叹号堆情绪；所有对外数字都能在 `assets/site-data.json` 里找到出处。

## 2. 信息架构（6 个页面）

| 页面 | 文件 | 目标 | 关键区块 |
|---|---|---|---|
| 首页 | `site/index.html` | 30 秒说清「我们是谁、能省多少、怎么开始」 | 首屏（标题 + 两个按钮 + 内联 SVG 插画）、4 项数据卡、3 张痛点卡、3 张产品卡、速算入口、4 步服务流程、3 个精选案例、FAQ |
| 产品与选型 | `site/products.html` | 比较 3 个型号，并按配变容量给出建议 | `#compare-table` 规格对比表、`#sizer` 选型向导 |
| 收益测算 | `site/calculator.html` | 用纯函数把参数换成钱和碳 | `#calc-form` 参数面板、7 项读数、`#cf-chart` 十年累计净收益曲线、口径说明 |
| 项目案例 | `site/cases.html` | 按行业 / 地区 / 型号 / 关键词找相似项目 | 筛选栏、汇总条 `#cs-summary`、案例网格 `#cs-list`、空态 `#cs-empty` |
| 获取报价 | `site/contact.html` | 收集询价线索并给出报价编号 | `#quote-form` 七字段 + 逐字段错误提示、成功面板 `#quote-success`、最近提交 `#lead-list` |
| 404 | `site/404.html` | 站内迷路时回到首页或测算 | 说明 + 三个入口按钮 |

所有页面共用同一顶栏（品牌、5 个导航项、主题切换、移动端菜单按钮）与同一页脚（品牌、导航、联系方式、合规说明）。`body[data-page]` 取 `home / products / calculator / cases / contact / notfound`，脚本据此只初始化当前页需要的模块。

## 3. 视觉系统

### 3.1 配色（与 `design-tokens.json` 一一对应）

- 语义色 13 个：`--c-bg`、`--c-surface`、`--c-surface-2`、`--c-ink`、`--c-muted`、`--c-line`、`--c-accent`、`--c-accent-ink`、`--c-accent-2`、`--c-accent-2-ink`、`--c-ok`、`--c-warn`、`--c-grid`，另加图表系列色 `--chart-1`、`--chart-2`、`--chart-3`。
- 浅色（默认）：冷灰底 `#f2f5f7` + 白卡片 + 深墨蓝文字 `#0d1b28`；主色用**青绿** `#07756e` 表示「省钱 / 正向 / 可点击」，琥珀 `#e8a100` 只留给数值强调（回收期、读数卡），避免满屏都是强调色。
- 深色：底 `#0b131b`，卡片 `#121d28`，主色提亮为 `#3fd0c2`，琥珀提亮为 `#f6bf4a`；深色不是简单反色，而是把文字对比度维持在 4.5:1 以上（正文 `#e8eef4` 对 `#121d28` 约 12:1）。
- 主题切换：`#btn-theme` 点击后在 `html[data-theme]` 上写 `light` 或 `dark`，同时写入 `localStorage["cc-theme"]`；没有记录时跟随系统 `prefers-color-scheme`。页面加载时脚本在 `<head>` 内联同步执行，避免深浅闪烁。

### 3.2 字体、间距与形状

- 字体栈：`--font-sans`（Segoe UI / 苹方 / 微软雅黑 / system-ui），数字读数使用 `--font-mono`（Cascadia Mono / SFMono / Consolas），中文标题不引入任何网络字体。
- 间距刻度：`--space-1 … --space-8` = 4 / 8 / 12 / 16 / 24 / 32 / 48 / 64 px；页面区块统一用 `--space-7`（48px）作上下留白，手机端降到 `--space-6`（32px）。
- 圆角：卡片 `--r-lg` 20px、控件 `--r-md` 12px、小标签 `--r-sm` 8px、胶囊按钮 `--r-pill` 999px。
- 版心 `--wrap` = 1180px；断点 1024 / 880 / 640 / 420 px。
- 触控目标 `--tap` = 44px：所有按钮、导航链接、输入框、滑块高度不小于 44px。

### 3.3 图形语言（零位图）

- 首屏右侧是一幅内联 SVG：一台液冷一体柜 + 两块光伏板 + 一条「谷充 → 峰放」的能量流虚线，用 `--c-accent`、`--c-accent-2` 与 `--c-line` 三个变量上色，随主题自动换色。
- 图标全部是同一套 24×24 线框 SVG（`stroke="currentColor"`、`stroke-width="1.8"`、无填充），内联在 HTML 里，不引用任何图片文件。
- 案例卡不使用插画，而是数据驱动：每张卡顶部是一条按型号着色的色带（C100 青绿 / C250 琥珀 / C500 紫），中间是年节省的大号数字，底下是行业、地区、型号与回收期标签。
- 站点图标写在每个页面 `<head>` 的 `<link rel="icon">` 里，是 URL 编码的 `data:image/svg+xml`（青绿圆角方块 + 白色闪电），不产生任何单独的文件请求，也不是位图。

## 4. 数据模型（`assets/site-data.json` → `site/js/data.js`）

`site/js/data.js` 由 `assets/site-data.json` 原样生成（UMD：浏览器挂 `window.CC_DATA`，Node 下 `require` 可得同一对象），自检用深比较确认两者逐字段相等。

| 顶层键 | 内容 | 用途 |
|---|---|---|
| `brand` | 名称、拉丁名、主张、简介、电话、邮箱、地址、营业时间 | 顶栏、页脚、联系页 |
| `heroStats` | 4 项数据（3 款、10 个、8000 次、90 分钟） | 首页数据卡 |
| `models` | 3 个型号：功率 / 容量 / 效率 / 单价（元/Wh）/ 循环寿命 / 质保 / 适用配变 / 3 条特点 | 产品卡、规格表、选型、测算 |
| `calc` | 默认值、价差与天数与 kVA 的上下限和步长、选型比例 0.15 与时长 2h、CO₂ 因子 0.5703、年限 10、年运维率 0.015 | 表单范围、计算口径 |
| `industries` / `regions` | 含 `all` 的首项 + 6 个行业 / 5 个地区 | 案例筛选、联系表单下拉 |
| `cases` | 10 条案例：标题、行业、地区、型号、年份、年节省（万元）、回收期（年）、亮点 | 案例页、首页精选 3 条 |
| `process` | 4 步服务流程 | 首页流程区 |
| `faq` | 4 条问答 | 首页与测算页 |

## 5. 关键交互

1. **移动导航**：宽度 ≤ 880px 时导航折叠；`#btn-nav` 控制 `aria-expanded`，菜单打开时点击链接或按 Esc 关闭。
2. **选型向导**（products.html）：`#sz-kva` 范围 315–2500、步长 5、默认 630；输入时即时更新 `#sz-power`、`#sz-capacity`、`#sz-model`、`#sz-note`，并同步 `#sz-kva-out` 的读数。
3. **收益测算**（calculator.html）：`#cf-model`、`#cf-spread`、`#cf-cycles`（radio）、`#cf-days` 任一改变即重算；`#cf-reset` 回到 `calc.defaults`；`?model=c250` 等查询参数在首屏预选型号；canvas 绑定 DPR 重绘，窄屏下坐标轴标签自动减少到 3 个。
4. **案例筛选**（cases.html）：行业 / 地区 / 型号下拉 + 关键词输入（`#cs-search`，输入即筛选）+ 排序（年节省高→低、回收期短→长、容量大→小）+ `#cs-reset`；结果数写入 `#cs-summary`，0 条时显示 `#cs-empty` 并隐藏列表。
5. **询价表单**（contact.html）：提交时用 `Calc.validateLead` 校验，错误逐字段写到 `#err-<字段>` 并把 `aria-invalid="true"` 标到对应输入；首个错误字段获得焦点；全部通过后生成 `CC-YYYYMMDD-NNNN` 编号，显示成功面板，把记录追加到 `localStorage["cc-leads-v1"]`（最多 20 条，新的在前），并在 `#lead-list` 回显。手机号只用于本地校验，不发送到任何服务器。

## 6. 可访问性

- 每页第一个可聚焦元素是「跳到主要内容」链接（`.skip`）；主内容 `<main id="main">`。
- 顶栏用 `<header>`、导航用 `<nav aria-label="主导航">` 并给当前页链接加 `aria-current="page"`；每个页面有唯一的 `<h1>`。
- 所有表单控件有可见 `<label for>`；错误提示通过 `aria-describedby` 关联，状态区 `role="status" aria-live="polite"`；滑块有 `aria-valuetext` 说明当前读数。
- 焦点可见：`:focus-visible` 3px 实线外框 + 2px 偏移；对比度：正文 ≥ 4.5:1，大号数字与按钮文字 ≥ 4.5:1。
- 动效只在进入视口时轻微淡入，`prefers-reduced-motion: reduce` 时全部关闭；滚动行为在减少动效下为 `auto`。
- 禁用 JavaScript 时：内容与表格仍可读，测算页显示「启用 JavaScript 后可交互测算」的 `noscript` 提示，表单不假装成功。

## 7. 技术约束

- 纯静态：只用 HTML、CSS 变量与原生 JavaScript（ES2017 语法），无构建步骤、无包管理器、无第三方库、无外链、无位图、无 `fetch` / XHR / WebSocket / sendBeacon。
- 脚本为经典脚本（非 ES module），UMD 导出：`window.CC_DATA` 与 `window.Calc`；`site/js/app.js` 依赖前两者。
- 存储键：主题 `cc-theme`，询价记录 `cc-leads-v1`；其余状态只存在内存。
- 全部数值口径集中在 `site/js/calc.js`，`app.js` 不重复实现公式。

## 8. 与其他题目的区分

- 与《青禾庭院》（企业官网·中等）：同为企业官网题型，但行业（园林设计 → 工商业储能）、信息架构（无电商式预算估算，改为配变选型 + 峰谷套利测算 + 案例筛选 + 询价单）、技术重点（无 per-case 插画，改为纯函数计算与 canvas 曲线）、配色（墨绿米白 → 冷灰青绿琥珀）全部不同。详见 `DIFFERENTIATION.md`。
