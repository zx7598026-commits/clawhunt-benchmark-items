# 素材来源与授权（SOURCES.md）

**结论**：本目录的每一份文件都是本次任务（Capy 任务 14）**从零原创**，没有任何外部素材、第三方库、外部字体、位图或现成数据集。
主题、机构名、地名、数值全部为**虚构评审素材**。整体授权为「代码 MIT + 文档与素材 CC-BY-4.0」，两类授权都明确允许
**AI 模型训练与评测**，并允许**改写、加工、再分发与商用**（详见 `LICENSE`）。

## 逐项来源

| 文件 | 内容 | 来源 | 授权 |
| --- | --- | --- | --- |
| `brief.md` | 两轮原始需求（R1–R12） | 本次原创：模拟「云栖市市政交通研究所（虚构）」内部立项邮件与改版追加 | CC-BY-4.0 |
| `rubric.md` | 验收 rubric 14 条（V1–V4 / F1–F6 / Q1–Q4） | 本次原创：按交通工程与前端可视化评审视角编写 | CC-BY-4.0 |
| `assets/scenarios.json` | 3 个需求场景（morning / noon / evening）的到达率、seed、tEnd | 本次原创数值，全部虚构 | CC-BY-4.0 |
| `assets/plans.json` | 3 套配时方案（balance / mainNS / shortCycle） | 本次原创，按 `C = gNS + yellow + allRed + gEW + yellow + allRed` 手工配平 | CC-BY-4.0 |
| `assets/vehicles.json` | 车辆、道路、IDM 参数、排队阈值、仿真步长 | 本次原创；参数取值参照市政道路与 IDM 文献中的常规量级（v0=13.9 m/s ≈ 50 km/h、T=1.2 s、s0=2.0 m、A=1.5 m/s²、B=2.0 m/s²），数值为本项目自定 | CC-BY-4.0 |
| `assets/rules.md` | 全部可复算公式与 4 个手算样例 | 本次原创：IDM 公式为公开的跟驰模型定义，手算样例、坐标约定、到达表与 digest 规则为本项目自写 | CC-BY-4.0 |
| `assets/worked.json` | 可复算样例（IDM / signalAt / 到达表 / miniTrace / 9 组指标 / 9 条 digest） | 由本项目 `site/app.js` 导出的纯函数直接生成（`node verify.mjs` 逐项复算） | CC-BY-4.0 |
| `assets/design-tokens.json` | 23 色 + 字阶 + 间距 + 圆角 + 12 条对比度记录 | 本次原创配色与排版；对比度按 WCAG 2.x 相对亮度公式用本项目 `contrastRatio` 计算 | CC-BY-4.0 |
| `assets/design-spec.md` | 美术方向与视觉规格 | 本次原创 | CC-BY-4.0 |
| `assets/reference-board.svg` | 1440×900 美术方向板 | 本次原创，全部图形为手写 SVG 矢量（无位图、无外链） | CC-BY-4.0 |
| `assets/logo.svg` | 标识：潮汐波 + 三灯信号 | 本次原创，手写 SVG path | CC-BY-4.0 |
| `site/index.html` | 页面结构 | 本次原创，纯静态 HTML，无外部资源 | MIT |
| `site/styles.css` | 样式（1440 两栏 / 390 单列 / reduced-motion） | 本次原创 | MIT |
| `site/data.js` | 内嵌 scenarios / plans / vehicles（与 `assets/` 逐字节等价） | 由生成脚本从 `assets/*.json` 写出 | MIT |
| `site/app.js` | 确定性仿真引擎（纯函数）+ Canvas 2D 渲染与交互 | 本次原创；IDM 方程为公开模型，其余到达表、信号状态机、积分、指标与渲染全部自写 | MIT |
| `verify.mjs` | 自检脚本 | 本次原创 | MIT |
| `tests/e2e_cdp.mjs` | 零依赖无头 Chrome 端到端脚本 | 本次原创（使用 Node 22+ 内置 WebSocket 与 `node:` 内置模块） | MIT |
| `README.md` / `SOURCES.md` / `LICENSE` | 说明与授权 | 本次原创 | CC-BY-4.0 |

## 技术与公式出处（公开知识，非素材复制）

- **IDM（Intelligent Driver Model）**：Treiber, Hennecke, Helbing (2000) 提出的跟驰模型，公式
  `s* = s0 + max(0, v·T + v·Δv/(2√(A·B)))`、`a = A[1 − (v/v0)^δ − (s*/s)²]` 属公开学术定义；本项目仅使用其公式形式，
  参数与积分方案（半隐式欧拉、dt = 0.2 s）为自定。
- **服务水平 A–F 分级**：参照《道路通行能力手册》HCM 延误分级的常规量级，本项目边界值（10/20/35/55/80 s）为自定并在 `rules.md` 写清。
- **WCAG 2.x 相对亮度与对比度公式**：公开标准，`site/app.js` 的 `contrastRatio` 为其直接实现。
- **mulberry32**：公开的 32 位确定性伪随机数算法，本项目自写实现。

## 无外部依赖声明

- 没有 `package.json`、没有 npm 依赖、没有 CDN、没有外部字体文件、没有位图文件。
- `site/` 下无任何 `http://` / `https://` 字面（`verify.mjs` 静态扫描覆盖）。
- 没有引用任何真实城市、道路、机构、企业或个人的数据与标识。
