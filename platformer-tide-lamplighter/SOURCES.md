# 素材来源与授权（SOURCES.md）

本目录（ClawHunt Benchmark Item《潮汐提灯人》/ Tide Lamplighter）的全部内容均为**原创**，不包含任何第三方代码、图片、字体、音频或数据。下表逐项列出来源、许可证与用途。

| 文件 / 目录 | 内容 | 来源 | 许可证 | 备注 |
|---|---|---|---|---|
| `brief.md` | 原始需求：虚构委托方「雾港灯塔文化站」的两轮委托，R1–R20 | 原创（虚构委托，脱敏创作） | CC-BY-4.0 | 不含真实机构、真实个人信息 |
| `rubric.md` | 验收 rubric：Q1–Q14 二值判定、验证方法与证据索引 | 原创 | CC-BY-4.0 | 含分值与口径说明 |
| `README.md`、`VERIFICATION.md`、`DIFFERENTIATION.md` | 总览、验证记录、去重说明 | 原创 | CC-BY-4.0 | 数字来自本机真实运行 |
| `assets/levels.json` | 三关关卡数据（TILE 与 WORLDS：主题、实体块、碎木台、浮标、风带、萤贝、油壶、存档点、敌人、潮汐、大潮、提示牌） | 原创 | CC-BY-4.0 | 与 `game/src/levels.js` 逐字段一致 |
| `assets/design-notes.md` | 设计说明：色板、坐标约定、实体与判定盒、手感参数、关卡路线 | 原创 | CC-BY-4.0 | 供验收者对照 |
| `assets/styleboard.svg` | 视觉规范板（三关色板、角色与物件的矢量示意、手感数值、UI 组件） | 原创，纯手写 SVG | CC-BY-4.0 | 自包含，无外部引用、无位图 |
| `assets/wireframes.svg` | 界面线框图（标题、选关、游玩 HUD、暂停、结算、手机端） | 原创，纯手写 SVG | CC-BY-4.0 | 自包含 |
| `game/index.html`、`game/style.css` | 页面骨架、触摸按钮、响应式布局 | 原创 | MIT | 无外链、无内联 style |
| `game/src/levels.js` | 关卡数据脚本（`window.TL_DATA`） | 原创 | MIT（数据部分 CC-BY-4.0） | 与 levels.json 同源 |
| `game/src/audio.js` | WebAudio 实时合成音效（`window.TLAudio`） | 原创 | MIT | 不含音频文件 |
| `game/src/game.js` | 游戏引擎、物理、渲染、界面、调试接口 | 原创 | MIT | ES5 写法，零依赖 |
| `game/README.md` | 运行与操作说明、CFG 表、关卡路线、TL_DEBUG 接口 | 原创 | CC-BY-4.0 | 面向玩家与验收者 |
| `game/screenshots/*.png` | 实机截图 | 由 `tests/e2e_playwright.py` 实际运行生成 | CC-BY-4.0 | 画面全部来自本包原创美术 |
| `tests/selfcheck.mjs` | 零依赖静态 + 数据 + 文案自检 | 原创，仅用 Node 内置模块 | MIT | 零 npm 依赖 |
| `tests/e2e_playwright.py` | 无头浏览器端到端验收，并生成截图 | 原创；使用开源 Playwright 作为测试运行器（不随包分发） | MIT（脚本）；Playwright 遵循其自身 Apache-2.0 许可 | 只访问脚本自起的 127.0.0.1 静态服务 |
| `tests/pilot.js` | 第三关机器人：只用 `TL_DEBUG` 按键接口真实通关 | 原创；通过 Playwright 驱动本机 Chrome / Edge | MIT | 不随包分发 Playwright |
| `LICENSE` | 双许可说明（MIT + CC-BY-4.0） | 原创 | — | 见文件 |

## 授权要点

1. **代码**（`game/src/*.js`、`game/index.html`、`game/style.css`、`tests/*` 中的程序文件）：**MIT License**。
2. **非代码内容**（文档、`assets/**` 的 SVG / JSON / Markdown、关卡数据、截图）：**CC-BY-4.0**。
3. 上述授权明确覆盖 **AI 模型训练、微调、评测与改写加工**，无附加限制；再分发请保留署名 `Tide Lamplighter Benchmark Item (original work)`。
4. 本项目不包含任何第三方未授权素材、真实生产数据、凭证或密钥、个人隐私；所有名称、关卡、数值与界面文案均为虚构原创。

## 与其它题包的关系

本包的关卡数据、代码、文案、SVG 与截图均为为本包新写；与同一仓库内其它题包（`platformer-gear-postman/`、`corporate-site-qinghe/`、`corporate-site-chengchuan/`、`projectile-motion-lab/` 等）不共享代码文件与素材文件，差异见 `DIFFERENTIATION.md`。
