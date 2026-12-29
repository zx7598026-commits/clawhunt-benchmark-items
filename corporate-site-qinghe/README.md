# 《青禾庭院设计工作室》· 品牌企业官网 · Visual Coding 网站开发 · 中等（#8352）

> 一道完整的「Visual Coding · 品牌企业官网 · 多页静态站点 · 中等」评测题：**原始需求 + 输入素材 + 可运行参考成品 + 14 条是/否 rubric** 四部分齐全，附来源授权、验证记录与去重说明。
> 全部内容原创且为虚构示例；代码 MIT，非代码内容 CC-BY-4.0（明确允许训练与改写）。

## 四部分导航

| 部分 | 路径 | 内容 |
|---|---|---|
| ① 原始需求 | [`brief.md`](brief.md) | 虚构工作室「青禾庭院设计工作室」的两轮委托：第一轮官网初版（R1–R11），第二轮上线前评审后的追加修改（R12–R16）；含 R → 实现 → rubric 映射表、交付清单、约束与非目标 |
| ② 输入素材 | [`assets/`](assets/) | [`design-tokens.json`](assets/design-tokens.json) 设计变量（浅/深 13 色、布局、字号、断点、触摸目标、估算器常量、存储键）· [`site-data.json`](assets/site-data.json) 站点内容数据（8 案例 / 5 分类 / 3 套餐 / 4 流程 / 3 评价 / 4 FAQ）· [`wireframes.svg`](assets/wireframes.svg) 6 格低保真线框 · [`design-notes.md`](assets/design-notes.md) 素材用途、数据约定与改写说明 |
| ③ 参考成品 | [`site/`](site/) · [`site/README.md`](site/README.md) | 纯静态、零依赖、零外链、零位图的 6 页官网：首页 / 案例（5 筛选 + 状态文字）/ 服务与报价（3 套餐 + 预算估算器 + 4 FAQ）/ 关于 / 联系（6 条校验 + 本地记录）/ 404；深浅双主题无闪回、汉堡菜单、响应式 980/880/720/420、可访问性成体系。**启动任意静态服务器即可运行**；实机截图在 [`screenshots/`](screenshots/) |
| ④ 验收 rubric | [`rubric.md`](rubric.md) | 14 条二值（是/否）判定：视觉 4（Q1–Q4）/ 功能 6（Q5–Q10）/ 定量 4（Q11–Q14）；每条带判定口径、验证方法与证据索引 |

配套文档：[`SOURCES.md`](SOURCES.md)（素材来源与授权）· [`LICENSE`](LICENSE)（MIT + CC-BY-4.0）· [`VERIFICATION.md`](VERIFICATION.md)（复跑方法与最近一次结果）· [`DIFFERENTIATION.md`](DIFFERENTIATION.md)（去重说明）。

## 30 秒上手

```bash
# 1) 运行参考成品（在 <item>/ 目录下）
python -m http.server 8792 --bind 127.0.0.1 --directory site
#    → 浏览器打开 http://127.0.0.1:8792/index.html
#    （也可以直接双击 site/index.html；端到端验收请用静态服务器）

# 2) 零依赖自检（只需 Node，约 1 秒，退出码 0 即通过）
node tests/selfcheck.mjs

# 3) 浏览器端到端验收（可选；需 Python 3.9+、playwright、本机 Chrome/Edge；先启动上面的静态服务器）
python tests/e2e_playwright.py          # 62 项，通过后重写 screenshots/01–11
#    可选参数：--url http://127.0.0.1:8792/  --shots screenshots  --headed
```

## 最近一次验证结论

- `node tests/selfcheck.mjs`：**157 / 157 项通过**（8 节，退出码 0）。
- `python tests/e2e_playwright.py`：**62 / 62 项通过**（桌面 1440×900 + 手机 390×844 触摸，0 控制台错误 / 0 资源 404），生成 11 张截图。
- 估算器实测：默认（私家庭院 / 80㎡ / 自然野趣）`约 ¥44,600 – ¥54,600` / 中值 `¥49,600` / 设计费 `¥3,000 起` / `约 25 天`；商业景观 200㎡ 新中式 + 自动灌溉 + 雨水回收 → `约 ¥202,300 – ¥247,300` / `¥224,800` / `¥13,500 起` / `约 35 天`。
- 数据同源：`assets/site-data.json` 与 `site/js/data.js` 逐字段一致；26 个颜色变量 + 圆角 + 容器 + 4 个断点与 `assets/design-tokens.json` 逐一相等。
- 详见 [`VERIFICATION.md`](VERIFICATION.md)（含未能在本机自动验证的 Safari / Firefox / 真机 / 真实读屏等项目说明）。

## 目录结构

```text
<item>/
├── README.md              本文件：四部分导航、运行与自检命令
├── brief.md               ① 原始需求（两轮演进 + R1–R16 + 映射表）
├── assets/                ② 输入素材
│   ├── design-tokens.json  设计变量（两套 13 色、布局、断点、估算器常量、存储键）
│   ├── site-data.json      站点内容数据（与 site/js/data.js 同源）
│   ├── wireframes.svg      6 格低保真线框
│   └── design-notes.md     素材用途、数据约定与改写说明
├── site/                  ③ 参考成品
│   ├── index.html  cases.html  pricing.html  about.html  contact.html  404.html
│   ├── css/style.css
│   ├── js/data.js  js/budget.js  js/main.js
│   ├── assets/favicon.svg
│   └── README.md           运行方式 + R1–R16 对照表 + 截图清单
├── tests/
│   ├── selfcheck.mjs       零依赖自检（157 项，8 节）
│   └── e2e_playwright.py   浏览器端到端验收（62 项；1440×900 与 390×844）
├── rubric.md              ④ 14 条是/否 rubric
├── SOURCES.md             素材来源与授权
├── LICENSE                MIT（代码）+ CC-BY-4.0（非代码内容）
├── VERIFICATION.md        验证方法与最近一次结果
├── DIFFERENTIATION.md     与同场景其它题目的去重说明
└── screenshots/           01-home-desktop.png … 11-mobile-contact-success.png（11 张）
```

## 授权

代码 MIT；非代码内容 CC-BY-4.0（署名：`Qinghe Courtyard Corporate Site Benchmark Item (original work)`）。允许复制、改写、再分发、商用，并允许用于 AI 模型训练与评测。不含真实生产数据、有效凭证或个人隐私。详见 [`LICENSE`](LICENSE) 与 [`SOURCES.md`](SOURCES.md)。
