# 《齿轮小邮差》· 平台跳跃 · Visual Coding 网页游戏 · 专家（#01016 / #9943）

> 一道完整的「Visual Coding · 网页游戏 · 平台跳跃 · 专家」评测题：**原始需求 + 输入素材 + 可运行参考成品 + 14 条是/否 rubric** 四部分齐全，附来源授权、验证记录与去重说明。
> 全部内容原创；代码 MIT，非代码内容 CC-BY-4.0（明确允许训练与改写）。

## 四部分导航

| 部分 | 路径 | 内容 |
|---|---|---|
| ① 原始需求 | [`brief.md`](brief.md) | 虚构工作室「铜齿轮工作室」的两轮委托：第一轮 M1 基础试玩（R1–R12），第二轮试玩反馈后的追加修改（R13–R20）；含 R→实现→rubric 映射表、交付清单、约束与非目标 |
| ② 输入素材 | [`assets/`](assets/) | [`styleboard.svg`](assets/styleboard.svg) 视觉规范板（三关 9 色板、比例、手感数值、字体、UI 组件）· [`wireframes.svg`](assets/wireframes.svg) 6 张界面线框 · [`levels.json`](assets/levels.json) 三关数据表 · [`design-notes.md`](assets/design-notes.md) 素材说明与坐标约定 |
| ③ 参考成品 | [`game/`](game/) · [`game/README.md`](game/README.md) | 纯静态、零依赖的 2D 像素平台跳跃游戏《齿轮小邮差》：3 关（晨钟街 16 齿轮 / 发条工厂 22 齿轮 / 钟楼之心 12 齿轮 + 双阶段 Boss「发条巨鸦」）、14 种 WebAudio 合成音效、手机触摸面板、localStorage 最佳记录。**双击 `game/index.html` 即可运行**；实机截图在 [`game/screenshots/`](game/screenshots/) |
| ④ 验收 rubric | [`rubric.md`](rubric.md) | 14 条二值（是/否）判定：视觉 4 / 功能 7 / 定量 3；每条带判定口径、验证方法与证据索引 |

配套文档：[`SOURCES.md`](SOURCES.md)（素材来源与授权）· [`LICENSE`](LICENSE)（MIT + CC-BY-4.0）· [`VERIFICATION.md`](VERIFICATION.md)（复跑方法与最近一次结果）· [`DIFFERENTIATION.md`](DIFFERENTIATION.md)（去重说明）。

## 30 秒上手

```bash
# 1) 直接运行：用 Chrome / Edge / Firefox 打开 game/index.html（file:// 可运行）
#    或启动本地静态服务器：
python -m http.server 8791 --bind 127.0.0.1 --directory game
#    → http://127.0.0.1:8791/index.html

# 2) 零依赖自检（只需 Node，约 1 秒，退出码 0 即通过）
node tests/selfcheck.mjs

# 3) 浏览器端到端验收（可选；需 Python 3.9+、playwright、本机 Chrome/Edge；先启动上面的静态服务器）
python tests/e2e_playwright.py          # 39 项，通过后重写 game/screenshots/01–15

# 4) 生成选关示例记录截图（可选，需 playwright）
python tests/demo_state.py              # 写入示例最佳记录并截 game/screenshots/16-select-demo.png
```

## 最近一次验证结论

- `node tests/selfcheck.mjs`：**全部通过**（退出码 0）。
- `python tests/e2e_playwright.py`：**39 / 39 项通过**；Boss 机器人真实按键击败（尝试 14 次 / 命中 5 次 / 被击倒 0 次 / 用时 38s）；三次独立 Boss 试跑 45.1s / 75.2s / 42.4s 全部成功。
- 实测手感：单跳 116px、二段跳 207px、冲刺 maxVx=640 / 位移 138px / 冷却 0.70s。
- 详见 [`VERIFICATION.md`](VERIFICATION.md)。

## 目录结构

```text
<item>/
├── README.md              本文件：四部分导航、运行与自检命令
├── brief.md               ① 原始需求（两轮演进 + R1–R20 + 映射表）
├── assets/                ② 输入素材（styleboard.svg / wireframes.svg / levels.json / design-notes.md）
├── game/                  ③ 参考成品
│   ├── index.html  style.css
│   ├── src/levels.js  src/audio.js  src/game.js
│   ├── README.md          运行方式 + R1–R20 对照表 + Boss 设计说明 + 截图清单
│   └── screenshots/       01–16 实机截图
├── tests/
│   ├── selfcheck.mjs      零依赖自检
│   ├── e2e_playwright.py  39 项浏览器端到端验收（含真实按键的 Boss 机器人）
│   ├── pilot.js           Boss 自动试玩机器人（被 e2e 注入页面）
│   └── demo_state.py      预置示例记录并截 16-select-demo.png
├── rubric.md              ④ 14 条是/否 rubric
├── SOURCES.md             素材来源与授权
├── LICENSE                MIT（代码）+ CC-BY-4.0（非代码内容）
├── VERIFICATION.md        验证方法与最近一次结果
└── DIFFERENTIATION.md     与同场景其它题目的去重说明
```

## 授权

代码 MIT；非代码内容 CC-BY-4.0（署名：`Gear Postman Benchmark Item (original work)`）。允许复制、改写、再分发、商用，并允许用于 AI 模型训练与评测。不含真实生产数据、有效凭证或个人隐私。详见 [`LICENSE`](LICENSE) 与 [`SOURCES.md`](SOURCES.md)。
