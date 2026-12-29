# 《潮汐提灯人》· 平台跳跃 · Visual Coding 网页游戏 · 专家（#01023 / #9950）

> 一道完整的「Visual Coding · 网页游戏 · 平台跳跃 · 专家」评测题：**原始需求 + 输入素材 + 可运行参考成品 + 14 条是/否 rubric** 四部分齐全，附来源授权、验证记录与去重说明。
> 全部内容原创；代码 MIT，非代码内容 CC-BY-4.0（明确允许 AI 训练、评测与改写）。

## 四部分导航

| 部分 | 路径 | 内容 |
|---|---|---|
| ① 原始需求 | [`brief.md`](brief.md) | 虚构委托方「雾港灯塔文化站」的两轮委托：第一轮可玩原型、第二轮试玩反馈后的追加与修改；R1–R20 总表与 R→实现→rubric 映射、交付清单、约束与非目标 |
| ② 输入素材 | [`assets/`](assets/) | [`styleboard.svg`](assets/styleboard.svg) 视觉规范板 · [`wireframes.svg`](assets/wireframes.svg) 六张界面线框 · [`levels.json`](assets/levels.json) 三关数据 · [`design-notes.md`](assets/design-notes.md) 坐标、字段与关卡事实 |
| ③ 参考成品 | [`game/`](game/) · [`game/README.md`](game/README.md) | 纯静态、零依赖的 2D 平台跳跃游戏《潮汐提灯人》：三关（余烬滩 14 萤贝 / 沉船湾 20 / 潮眼 9）、提灯滑翔与灯油、碎木台、潮汐浮标、风带、第三关大潮追击、S/A/B/C 评级与 localStorage 最佳记录、WebAudio 合成音效、手机触摸面板。**双击 `game/index.html` 即可运行**；实机截图在 [`game/screenshots/`](game/screenshots/) |
| ④ 验收 rubric | [`rubric.md`](rubric.md) | 14 条二值（是/否）判定，按视觉 / 功能 / 定量 / 工程分组；每条带判定口径、验证方法与证据索引 |

配套文档：[SOURCES.md](SOURCES.md)（素材来源与授权）· [LICENSE](LICENSE)（MIT + CC-BY-4.0）· [VERIFICATION.md](VERIFICATION.md)（复跑方法与最近一次结果）· [DIFFERENTIATION.md](DIFFERENTIATION.md)（去重说明）· [`game/screenshots/`](game/screenshots/)（实机截图）。

## 30 秒上手

```bash
# 1) 直接运行：用 Chrome / Edge / Firefox 打开 game/index.html（file:// 可运行）
#    或启动本地静态服务器：
python -m http.server 8791 --bind 127.0.0.1 --directory game
#    → http://127.0.0.1:8791/index.html

# 2) 零依赖自检（只需 Node ≥ 18，约 1 秒，退出码 0 即通过）
node tests/selfcheck.mjs

# 3) 浏览器端到端验收（需 Python 3.9+、playwright、本机 Chrome 或 Edge）
#    脚本自己在 127.0.0.1 挑空闲端口托管 game/，不联网，并重新生成 game/screenshots/ 下截图
python -X utf8 tests/e2e_playwright.py

# 4) 第三关机器人（Node 入口：按候选顺序找 Python 3 并调用 tests/pilot_driver.py；
#    机器人只用真实按键通关、不用 teleport；需与 e2e 相同的 Python 依赖，自己起服务与无头浏览器）
node tests/pilot.js
```

## 目录结构

```text
platformer-tide-lamplighter/
├─ brief.md  rubric.md  README.md  SOURCES.md  LICENSE  VERIFICATION.md  DIFFERENTIATION.md
├─ assets/  levels.json  design-notes.md  styleboard.svg  wireframes.svg
├─ game/    index.html  style.css  README.md
│  ├─ src/  levels.js  audio.js  game.js
│  └─ screenshots/  01–16（e2e 实际运行生成）
└─ tests/   selfcheck.mjs  e2e_playwright.py  pilot.js  pilot_driver.py
```

## 关键数值（详见 brief.md 1.2）

- CFG 24 项：RUN 250、ACCEL 2700、AIR_ACCEL 2100、FRICTION 2600、AIR_DRAG 520、GRAVITY 2000、MAX_FALL 820、JUMP_V 670、JUMP_CUT 220、COYOTE 0.10、JUMP_BUFFER 0.12、GLIDE_FALL 150、OIL_MAX 100、OIL_DRAIN 20、OIL_REFILL 45、OIL_MIN 12、OIL_JAR 45、STOMP_BOUNCE 420、HURT_FREEZE 0.35、INVINCIBLE_TIME 1.25、SHELL_RADIUS 26、CRUMBLE_DELAY 0.55、CRUMBLE_RESPAWN 2.4、WIND_UP_MAX 420。
- 满跳高度 v² / (2g) = 670² / 4000 ≈ 112.25 px（能上 3 格，上不了 4 格）。
- 第三关大潮：越过 6.2 格后水位基准以 0.30 格/秒从 15.8 格涨到 6.2 格（32 秒到顶），潮汐周期 3.4 秒；阵亡后复位。
- 评级 computeRank：用时比 ≤ 1 且阵亡 ≤ 1 得 2（≤ 1.35 得 1.1，≤ 1.8 得 0.5），萤贝 100% 得 1.5（≥ 60% 得 0.8），零阵亡得 0.5；≥ 3.4 S、≥ 2.4 A、≥ 1.4 B、其余 C。

## 自动化验收

- `tests/selfcheck.mjs`：零依赖静态 / 数据 / 文案自检（Node ≥ 18），末行输出「==== 自检结果：N / N 项通过 ====」，本次 **258**。
- `tests/e2e_playwright.py`：无头 Chrome / Edge 端到端验收（桌面 1100×720、手机 390×844 触屏），逐节检查并重新生成 `game/screenshots/` 下 16 张截图；末行输出「==== 结果：M / M 项通过 ====」，本次 **138**。
- `tests/pilot.js`：Node 入口，按候选顺序查找本机 Python 3（`PILOT_PYTHON` → 本机已知环境 → `python3` → `python`）并调用同目录的 `pilot_driver.py`；驱动启动 127.0.0.1 静态服务与无头 Chrome / Edge，页面内机器人只用 `window.TL_DEBUG` 的 `state()` 读状态、press / release / releaseAll 注入真实按键（**不用 teleport**），按路线 起点 → P1 → G1 →（跃过水面落）P2 → P3 → 跳进上升风带被托举落 P4 → P5 →（满跳跃过 P6）P7 → 终点平台，在真实步进下打过第三关「潮眼」；末行打印含 `"ok": true` 的 `PILOT_JSON` 行，本次 **通关**（游戏内用时约 7.3 秒、阵亡 0 次、萤贝 6 / 9、A 级，8 个落点全部命中，末行 `"ok": true`）**。
- 最近一次实测记录、环境与 commit 对应见 [VERIFICATION.md](VERIFICATION.md)。

## 许可与合规

- 代码：MIT；文档、美术、关卡数据与截图：CC-BY-4.0。两者均明确允许复制、修改、再分发与 **AI 模型训练 / 评测**。
- 全部内容原创（虚构委托方与品牌、手写 SVG、WebAudio 实时合成音效、Canvas 即时绘制美术）；不含第三方未授权素材、真实个人数据、凭证或密钥、外部 URL。
- 与仓库内其它题包不重复，见 [DIFFERENTIATION.md](DIFFERENTIATION.md)。
