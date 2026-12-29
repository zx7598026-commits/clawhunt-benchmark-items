# 澄川储能 · 工商业储能系统官网（corporate-site-chengchuan）

> 企业官网 · 工商业储能 · 专家题包 —— 原始需求、输入素材、可参考成品、验收标准四部分齐全，干净环境离线可跑、可逐条判定。

这是「澄川储能 CHENGCHUAN ENERGY」（虚构品牌）《澄川储能 · 工商业储能系统官网》项目的完整题包：一个纯静态、零依赖的 6 页企业官网，覆盖 3 款标准化储能产品（C100 / C250 / C500）的规格对比表与配变容量选型向导、峰谷套利收益测算与 10 年累计净收益曲线、10 个行业样板案例的筛选 / 排序 / 汇总、询价表单校验与报价编号、本机记录（最多 20 条）、以及深浅主题与移动端适配。

- 自动化验收：自检 570 / 570 项通过，e2e 206 / 206 项通过（2026-12-29 本机实测，明细见 [VERIFICATION.md](VERIFICATION.md)）。
- 关键参考数值：选型 630 kVA → 94.5 kW / 189 kWh / C100，1670 kVA → 250.5 kW / 501 kWh / C500；C100 默认年收益 4.37 万元、静态回收期 5.03 年、年减碳 35.6 t/年；C100 boost 工况 1.85 年；10 条案例默认合计年节省 150.2 万元、平均回收期 3.90 年。

## 目录结构

    corporate-site-chengchuan/
    ├── README.md                  ← 本文件：导航、运行、验证、授权
    ├── brief.md                   ← ① 原始需求：两轮委托、R1–R16 逐条、R→实现→rubric 映射表、约束与非目标
    ├── assets/                    ← ② 输入素材
    │   ├── site-data.json            3 款型号、10 条案例、6 行业 / 5 地区字典、测算默认值与范围、CO₂ 因子
    │   ├── design-tokens.json        浅 / 深各 13 色、系列色、圆角、版心、断点、触控目标、字体栈
    │   ├── wireframes.svg            1440×1020 四格线框图（首页 / 对比表与选型 / 收益测算 / 询价与手机竖屏）
    │   └── design-notes.md           设计说明：信息架构、视觉方向、交互口径、无障碍、去重要点
    ├── site/                      ← ③ 可参考成品（纯静态，零构建、零第三方库、零网络请求）
    │   ├── index.html                 首页（data-page=home）
    │   ├── products.html              产品与选型（对比表 + 选型向导）
    │   ├── calculator.html            收益测算（读数 + canvas 曲线）
    │   ├── cases.html                 项目案例（筛选 / 排序 / 汇总 / 空态）
    │   ├── contact.html               获取报价（表单校验 + 成功面板 + 本机记录）
    │   ├── 404.html                   页面未找到
    │   ├── css/style.css              浅 / 深主题变量、4 个断点、reduced-motion
    │   ├── js/data.js                 window.CC_DATA：与 assets/site-data.json 逐字段一致
    │   ├── js/calc.js                 window.Calc：选型 / 测算 / 案例 / 询价纯函数引擎
    │   ├── js/app.js                  界面逻辑、canvas 曲线、主题持久化、本机记录
    │   └── README.md                  运行方式、分层说明、页面与标识清单、R1–R16 对照表
    ├── rubric.md                  ← ④ 验收标准：Q1–Q14（视觉 4 / 功能 6 / 定量 4），逐条「是 / 否」口径
    ├── tests/
    │   ├── selfcheck.mjs             零依赖静态 + 数据 + 数值自检（Node ≥ 18，7 节 570 项）
    │   └── e2e_playwright.py         无头浏览器端到端验收（Python + Playwright，15 节 206 项），生成 11 张截图
    ├── screenshots/               ← e2e 实际产出的 11 张界面截图（桌面 9 张 + 手机 2 张）
    ├── SOURCES.md                 ← 素材来源与授权（逐项表）
    ├── LICENSE                    ← 代码 MIT + 文档与美术 CC-BY-4.0，覆盖训练 / 评测 / 改写
    ├── VERIFICATION.md            ← 实际验证记录：逐节统计、关键数值、未测声明、commit 对应
    └── DIFFERENTIATION.md         ← 去重说明：与已公开《青禾庭院》《齿轮小邮差》《弹道实验室》的差异

四部分对应关系：**原始需求** = [brief.md](brief.md)；**输入素材** = [assets/](assets/)；**可参考成品** = [site/](site/)；**验收标准** = [rubric.md](rubric.md)。配套的 [SOURCES.md](SOURCES.md)、[LICENSE](LICENSE)、[VERIFICATION.md](VERIFICATION.md)、[DIFFERENTIATION.md](DIFFERENTIATION.md)、[screenshots/](screenshots/)、[tests/selfcheck.mjs](tests/selfcheck.mjs) 与 [tests/e2e_playwright.py](tests/e2e_playwright.py) 用于来源授权、验证复现与去重核对。

## 快速开始

在题包根目录（corporate-site-chengchuan/）下：

    # 1) 打开参考成品：直接双击 site/index.html 即可（无 fetch / 无模块加载 / 无外链）
    start site/index.html

    # 2) 或者起一个本地静态服务（在 site/ 目录下执行，端口任选空闲的，例如 8893）
    python -m http.server 8893 --bind 127.0.0.1
    # 浏览器打开本机 8893 端口的 index.html

复跑自动化验证（都从题包根目录执行）：

    node tests/selfcheck.mjs                          # 零依赖，Node ≥ 18，约数秒
    python -X utf8 tests/e2e_playwright.py            # 需要 Python 3.9+、pip install playwright、本机 Chrome 或 Edge

- 自检末行输出「==== 自检结果：N / N 项通过 ====」，有失败时退出码 1 并列出失败项；本次为 570 / 570。
- e2e 会自己挑一个空闲端口在 127.0.0.1 起静态服务，不占用常见端口，并重新生成 screenshots/ 下的 11 张截图；末行输出「==== 结果：N / N 项通过 ====」，本次为 206 / 206。
- 两项的实际通过数与逐节统计见 [VERIFICATION.md](VERIFICATION.md)。

## 题包亮点

- **真算的纯函数引擎**：`site/js/calc.js` 不碰 DOM，Node 与浏览器通用；选型、测算、案例、询价四组函数与四个格式化函数全部由自检第 5 节 85 项数值断言锁定，e2e 再在真实页面上逐项比对 DOM 读数。
- **数据驱动、单一来源**：型号参数、案例、字典、测算默认值与 CO₂ 因子只在 `assets/site-data.json`，`site/js/data.js` 由它原样生成；浅色 13 色 + 深色 13 色与 `assets/design-tokens.json` 逐项相等。
- **零外链、零位图、零构建**：仅 HTML + CSS + 原生 JS（3 个经典脚本）；图形全部是内联 SVG、CSS 绘制或 canvas 现场绘制；离线可完整运行，无任何网络接口。
- **可访问性与响应式**：skip link、全部控件有 label、`aria-invalid` / `aria-live` / `aria-describedby`、可见焦点、触控 ≥ 44px、Esc 关菜单、prefers-reduced-motion；1440×900 双栏、390×844 单列 6 页零横向滚动。
- **可判定验收**：[rubric.md](rubric.md) 14 条全部给出「是 / 否」口径、验证方法与同时指向自检与 e2e 的证据索引；11 张截图由 e2e 实际产出。

## 验收时怎么看

1. 读 [brief.md](brief.md) 的 R1–R16 与映射表，了解两轮委托范围。
2. 打开 [site/index.html](site/index.html)（或看 [site/README.md](site/README.md) 的对照表逐条操作）；或直接看 [screenshots/](screenshots/) 的 11 张截图。
3. 用 [rubric.md](rubric.md) 的 Q1–Q14 逐条判定；每条的证据索引指向自检与 e2e 的具体小节。
4. 复跑 `node tests/selfcheck.mjs` 与 `python -X utf8 tests/e2e_playwright.py`，对照 [VERIFICATION.md](VERIFICATION.md) 中记录的输出格式与逐节统计。
5. 用 [SOURCES.md](SOURCES.md)、[LICENSE](LICENSE)、[DIFFERENTIATION.md](DIFFERENTIATION.md) 核对来源、授权与不重复性。

## 技术栈与环境

- 成品：HTML5 + CSS 变量 + 原生 JavaScript（ES5 语法风格、IIFE、UMD 暴露 window.CC_DATA / window.Calc），Canvas 2D 绘图，localStorage 只存主题键 `cc-theme` 与询价记录键 `cc-leads-v1`。
- 自检：Node.js ≥ 18，只用内置模块（fs、path、child_process），零 npm 依赖。
- e2e：Python 3.9+、Playwright（仅作测试运行器，不随包分发）与系统 Chrome / Edge。
- 无网络请求、无 CDN、无网络字体、无位图、无统计脚本、无凭证。

## 授权与许可

- **代码**（site/*.html、site/css/style.css、site/js/*.js、tests/*、assets/site-data.json、assets/design-tokens.json）：**MIT License**。
- **文档、美术与截图**（本 README、brief.md、rubric.md、SOURCES.md、VERIFICATION.md、DIFFERENTIATION.md、LICENSE、site/README.md、assets/wireframes.svg、assets/design-notes.md、screenshots/*.png）：**CC-BY-4.0**，署名 Chengchuan Energy Corporate Site Benchmark Item。
- 两种许可均明确允许用于 AI 训练、评测与改写。完整文本与范围见 [LICENSE](LICENSE)，逐项来源见 [SOURCES.md](SOURCES.md)。
- 本包不含任何真实生产数据、真实客户信息、凭证、密钥或隐私内容；「澄川储能 CHENGCHUAN ENERGY」为虚构品牌，地址、电话、邮箱、型号、案例与测算结果均为虚构演示信息。
