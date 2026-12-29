# 素材来源与授权（SOURCES.md）

本文件逐项说明 `projectile-motion-lab/` 中每类内容的来源、作者与授权，供验收时核对「素材来源与授权」要求。

## 1. 总结论

- 全部内容（文字、数据、代码、线框、截图）为**原创**：由本仓库使用者在 2026-12-29 从零编写与绘制，未复制任何现有网站、模板、图库或他人题包。
- 物理部分只使用公开的**教科书**知识（高中与大学先修物理的抛体运动公式、二次阻力模型、经典四阶龙格–库塔法），属于公有领域的事实与公式，不构成对任何特定作品的复制。
- 授权：代码与数据文件以 **MIT** 许可发布；文档、线框与截图以 **CC-BY-4.0** 发布；署名实体为 `Projectile Lab Benchmark Item`。两种许可都覆盖 AI 训练、评测与改写（详见 [LICENSE](LICENSE)）。
- **无第三方**素材：没有任何第三方图片、图标、字体文件、音效、视频、脚本库、框架、CDN 资源、统计代码或网络字体；页面离线可完整运行。
- 本包**不含任何真实生产数据、凭证、密钥或隐私信息**：环境重力、阻力系数、靶位、关卡提示均为为教学目的设定的虚构数值；仓库与页面中不出现账号、令牌、邮箱、手机号、内网地址或真实用户记录。

## 2. 逐项来源

| 文件 / 目录 | 内容 | 来源 | 授权 | 备注 |
|---|---|---|---|---|
| `site/js/physics.js` | 解析解、RK4 积分、阻力与风、能量、最近距离、计分、CSV 生成 | 原创实现；公式来自公开教科书知识 | MIT | 无外部依赖，Node 与浏览器通用 |
| `site/js/data.js` | 4 个环境、4 档阻力、参数范围、默认值、5 个关卡与靶位 | 原创 | MIT | 与 `assets/experiments.json` 逐字段一致，由自检深比较 |
| `site/js/app.js` | 界面逻辑、Canvas 2D 绘制、挑战计分、主题与键盘交互 | 原创 | MIT | 不引用任何第三方库；颜色从 CSS 变量读取 |
| `site/index.html` | 页面结构、文案、内联 data-URI 图标 | 原创文字；图标为手写 SVG 路径 | MIT（代码）/ CC-BY-4.0（文案） | 无外链、无网络字体、无统计脚本 |
| `site/css/style.css` | 版式、配色、响应式断点、焦点样式 | 原创 | MIT | 33 个变量与 `assets/design-tokens.json` 对应 |
| `assets/design-tokens.json` | 浅色 / 深色各 12 个颜色、3 个曲线色、圆角、版心、断点、字体栈、间距、触控目标 44 px、键位映射 | 原创 | MIT | 「字体栈」只列系统已装字体的名称，不附带任何字体文件 |
| `assets/experiments.json` | 实验数据与关卡定义 | 原创虚构数据 | MIT | 重力常数（9.81 / 1.62 / 3.71 / 24.79 m/s²）是公开的近似物理常数 |
| `assets/wireframes.svg` | 四格低保真线框图（A 桌面主界面 / B 对比 / C 目标挑战 / D 手机竖屏） | 原创手写 SVG | CC-BY-4.0 | 只使用 XML 命名空间声明，无外链资源 |
| `assets/design-notes.md` | 设计说明：信息架构、视觉方向、交互、无障碍、去重要点 | 原创 | CC-BY-4.0 | — |
| `brief.md` | 原始需求（虚构委托方「长风科创实验室」两轮需求 R1–R16） | 原创 | CC-BY-4.0 | 委托方、人物、机构均为虚构 |
| `rubric.md` | 14 条可判定验收标准（视觉 4 / 功能 6 / 定量 4） | 原创 | CC-BY-4.0 | 定量值由 `tests/selfcheck.mjs` 实算复核 |
| `README.md`、`site/README.md`、`VERIFICATION.md`、`DIFFERENTIATION.md`、`LICENSE` | 导航、运行说明、验证记录、去重说明、许可 | 原创 | CC-BY-4.0 | — |
| `tests/selfcheck.mjs` | 零依赖自检脚本（Node 内置模块） | 原创 | MIT | 不联网，不安装依赖 |
| `tests/e2e_playwright.py` | 无头浏览器端到端验收脚本 | 原创 | MIT | 使用开源库 Playwright（Apache-2.0，仅作为测试运行器，不随包分发）与本机 Chrome / Edge |
| `screenshots/*.png`（11 张） | 由 `tests/e2e_playwright.py` 对参考成品实际截图 | 原创（工具截图） | CC-BY-4.0 | 截图中不含任何第三方商标或个人信息 |

## 3. 字体与图形说明

- 页面不加载任何字体文件，`--font-sans` 与 `--font-mono` 只是系统字体栈（如 Segoe UI、PingFang SC、Microsoft YaHei、Consolas 等），渲染结果依赖访问者本机已安装字体。
- 品牌图标、首屏插画、靶环与曲线全部由内联 SVG 或 Canvas 2D 代码实时绘制，没有位图素材。
- 截图由无头 Chrome 渲染参考成品得到，用于展示界面，不含真实用户数据。

## 4. 与现有作品的区别

本包与同一作者已公开的《青禾庭院》（企业官网）、《齿轮小邮差》（平台跳跃网页游戏）在场景、题型、交互与素材上均不重复，详见 [DIFFERENTIATION.md](DIFFERENTIATION.md)。

## 5. 复核方式

```powershell
node tests/selfcheck.mjs        # 第 1 节检查 site/ 无外链、无网络 API、无位图、无凭证字样
```

自检第 1 节会对 `site/` 的每个文件扫描 `http(s)://`、`//host` 协议相对地址、`fetch / XMLHttpRequest / WebSocket / sendBeacon`、位图扩展名以及 `cph_ / owner-key / webhook_secret / Bearer` 等凭证字样，任何一项命中都会失败。
