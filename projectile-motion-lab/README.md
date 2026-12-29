# 弹道实验室 · 抛体运动仿真台（projectile-motion-lab）

> 物理与工程仿真 · 抛体运动 · 专家题包 —— 原始需求、输入素材、可参考成品、验收标准四部分齐全，干净环境离线可跑、可逐条判定。

这是「长风科创实验室」（虚构委托方）《弹道实验室》项目的完整题包：一个纯静态的抛体运动互动实验台，覆盖四颗星球重力、二次空气阻力与风、多弹对比、双曲线、五关「命中靶心」挑战、CSV 与 0.1 s 数据表。

## 目录结构

    projectile-motion-lab/
    ├── README.md                  ← 本文件：导航、运行、验证、授权
    ├── brief.md                   ← ① 原始需求：两轮委托、R1–R16 逐条、R→实现→rubric 映射表
    ├── assets/                    ← ② 输入素材
    │   ├── design-tokens.json        浅 / 深两套颜色、圆角、版心、断点、字体栈、触控目标
    │   ├── experiments.json          环境重力、阻力档、参数范围、默认值、5 关靶位与计分规则
    │   ├── wireframes.svg            四格低保真线框图（桌面主界面 / 对比 / 挑战 / 手机竖屏）
    │   └── design-notes.md           设计说明：信息架构、视觉方向、交互、无障碍、去重要点
    ├── site/                      ← ③ 可参考成品（纯静态，零构建、零第三方库、零网络请求）
    │   ├── index.html
    │   ├── css/style.css
    │   ├── js/data.js                window.DATA：与 assets/experiments.json 逐字段一致
    │   ├── js/physics.js             window.PHYS：解析解 + RK4 数值积分 + 计分 + CSV
    │   ├── js/app.js                 界面逻辑、Canvas 绘制、挑战计分、主题持久化
    │   └── README.md                 运行方式、文件说明、R1–R16 → 实现 → 证据对照表
    ├── rubric.md                  ← ④ 验收标准：Q1–Q14（视觉 4 / 功能 6 / 定量 4），逐条「是 / 否」口径
    ├── tests/
    │   ├── selfcheck.mjs             零依赖静态 + 数据 + 物理数值自检（Node ≥ 18）
    │   └── e2e_playwright.py         无头浏览器端到端验收，并生成 screenshots/ 的 11 张截图
    ├── screenshots/               ← e2e 实际产出的 11 张界面截图（桌面 7 张 + 移动端 4 张）
    ├── SOURCES.md                 ← 素材来源与授权（逐项表）
    ├── LICENSE                    ← 代码 MIT + 文档与美术 CC-BY-4.0，覆盖训练 / 评测 / 改写
    ├── VERIFICATION.md            ← 实际验证记录：自检与 e2e 的完整输出与逐节统计
    └── DIFFERENTIATION.md         ← 去重说明：与已公开《青禾庭院》《齿轮小邮差》的差异

四部分对应关系：**原始需求** = [brief.md](brief.md)；**输入素材** = [assets/](assets/)；**可参考成品** = [site/](site/)；**验收标准** = [rubric.md](rubric.md)。配套的 [SOURCES.md](SOURCES.md)、[LICENSE](LICENSE)、[VERIFICATION.md](VERIFICATION.md)、[DIFFERENTIATION.md](DIFFERENTIATION.md) 与 [screenshots/](screenshots/) 用于来源授权、验证复现与去重核对。

## 快速开始

在题包根目录（projectile-motion-lab/）下：

    # 1) 打开参考成品：直接双击 site/index.html 即可（无 fetch / 无模块加载，file:// 也完整运行）
    start site/index.html

    # 2) 或者起一个本地静态服务（端口任选空闲的，例如 8891）
    cd site
    python -m http.server 8891 --bind 127.0.0.1
    # 浏览器打开 http://127.0.0.1:8891/index.html

复跑自动化验证（都从题包根目录执行）：

    node tests/selfcheck.mjs                          # 零依赖，Node ≥ 18，约数秒
    python -X utf8 tests/e2e_playwright.py            # 需要 Python 3.9+、pip install playwright、本机 Chrome 或 Edge

- 自检末行输出「==== 自检结果：N / N 项通过 ====」，有失败时退出码 1 并列出失败项。
- e2e 会自己挑一个空闲端口在 127.0.0.1 起静态服务，不占用常见端口，并重新生成 screenshots/ 下的 11 张截图；末行输出「==== 结果：N / N 项通过 ====」。
- 两项的实际通过数与逐节统计见 [VERIFICATION.md](VERIFICATION.md)。

## 题包亮点

- **物理正确可复核**：理想抛体用解析解，阻力 + 风用 RK4（步长 0.001 s，落地线性插值）；默认工况 91.7431 m / 22.9358 m / 4.3248 s 与界面 91.7 m / 22.9 m / 4.32 s 一一对应；真空下数值解与解析解相对误差 < 1e-4；有阻力时能量单调衰减（450 → 215.59 J/kg）、步长收敛（0.004 / 0.001 / 0.00025 s 射程一致）。
- **数据驱动**：环境、阻力档、滑块范围、默认值、5 关靶位、计分规则、对比上限、曲线色都在 site/js/data.js，与 assets/experiments.json 逐字段一致，由自检深比较守护。
- **零外链、零位图、零构建**：仅 HTML + CSS + 原生 JS；图形全部由内联 SVG 与 Canvas 2D 现场绘制；离线可完整运行。
- **可访问性与响应式**：跳过链接、全部控件有 label、可见焦点、触控 ≥ 44 px、prefers-reduced-motion 下直接给出最终轨迹；1440×900 双栏、390×844 单列无横向滚动。
- **可判定验收**：[rubric.md](rubric.md) 14 条全部给出「是 / 否」口径、验证方法与同时指向自检与 e2e 的证据索引；5 关参考解全部 100 分。

## 验收时怎么看

1. 读 [brief.md](brief.md) 的 R1–R16 与映射表，了解两轮委托范围。
2. 打开 [site/index.html](site/index.html) 按 [site/README.md](site/README.md) 的对照表逐条操作；或直接看 [screenshots/](screenshots/) 的 11 张截图。
3. 用 [rubric.md](rubric.md) 的 Q1–Q14 逐条判定；每条的证据索引指向自检与 e2e 的具体小节。
4. 复跑 node tests/selfcheck.mjs 与 python -X utf8 tests/e2e_playwright.py，对照 [VERIFICATION.md](VERIFICATION.md) 中记录的输出格式与逐节统计。
5. 用 [SOURCES.md](SOURCES.md)、[LICENSE](LICENSE)、[DIFFERENTIATION.md](DIFFERENTIATION.md) 核对来源、授权与不重复性。

## 技术栈与环境

- 成品：HTML5 + CSS 变量 + 原生 JavaScript（ES5 语法风格、IIFE、UMD 暴露 window.DATA / window.PHYS），Canvas 2D 绘图，localStorage 只存主题键 lab-theme。
- 自检：Node.js ≥ 18，只用内置模块（fs、path、child_process），零 npm 依赖。
- e2e：Python 3.9+、Playwright（仅作测试运行器，不随包分发）与系统 Chrome / Edge。
- 无网络请求、无 CDN、无网络字体、无统计脚本、无凭证。

## 授权与许可

- **代码**（site/index.html、site/css/style.css、site/js/*.js、tests/*、assets/design-tokens.json、assets/experiments.json）：**MIT License**。
- **文档、美术与截图**（本 README、brief.md、rubric.md、SOURCES.md、VERIFICATION.md、DIFFERENTIATION.md、LICENSE、site/README.md、assets/wireframes.svg、assets/design-notes.md、screenshots/*.png）：**CC-BY-4.0**，署名 Projectile Lab Benchmark Item。
- 两种许可均明确允许用于 AI 训练、评测与改写。完整文本与范围见 [LICENSE](LICENSE)，逐项来源见 [SOURCES.md](SOURCES.md)。
- 本包不含任何真实生产数据、凭证、密钥或隐私信息；「长风科创实验室」为虚构委托方。
