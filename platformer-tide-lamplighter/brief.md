# 原始需求 · 《潮汐提灯人》（Tide Lamplighter）

## 0. 委托背景

- **委托方（虚构）**：雾港灯塔文化站「潮汐节」线上活动小组。
- **一句话**：做一个打开浏览器就能玩的原创 2D 平台跳跃小游戏——玩家扮演「提灯人」，提着潮汐提灯穿过退潮后的滩涂、沉船湾与潮眼，沿途收集「萤贝」、补充「灯油」，在涨潮和大潮淹没栈道之前抵达每一关的「灯塔之门」。
- **形态**：纯静态网页游戏，HTML5 Canvas 960×544 固定逻辑分辨率 + 原生 JavaScript（ES5 风格、经典脚本、零构建、零第三方库、零联网请求）。直接把 `game/index.html` 拖进浏览器即可游玩，也可以放在任意静态服务器下。
- 本需求按真实委托写成两轮：**第一轮**是可玩原型（三关、移动跳跃、收集、终点与结算）；**第二轮**是试玩反馈后的追加与修改（提灯滑翔与灯油、碎木台、潮汐浮标、风带、第三关大潮追击、评级与存档、暂停、静音、移动端触控、调试接口等）。两轮都做才算完成。

## 1. 第一轮委托（初版，可玩原型）

### 1.1 技术与交付形态

1. 入口 `game/index.html`：`<canvas id="game" width="960" height="544">`，按经典脚本顺序加载 `src/levels.js` → `src/audio.js` → `src/game.js`（不用 ES Module、不用 fetch、不引用任何外部 URL）。
2. 逻辑采用固定步长：`STEP = 1/120` 秒，用累加器把每帧 dt 切成若干 1/120 步推进物理，再渲染一次；标签页切回时不能出现「瞬移」或穿透。
3. 所有关卡数据集中在 `game/src/levels.js`（挂到 `window.TL_DATA`，含 `TILE: 32` 与 `WORLDS` 数组），并与 `assets/levels.json` 逐字段一致（同一份数据的两种载体）。
4. 画面分辨率 960×544，横向卷轴，摄像机水平跟随玩家（带缓动、限制在世界范围内）；背景按远 / 中景做视差。
5. 世界尺寸：第一关 58 列、第二关 68 列、第三关 58 列，高均为 17 行，每格 32px。
6. 完成三关后能从选关回到第一关再玩；刷新页面后保留各关最佳记录（`localStorage`）。

### 1.2 核心操作与手感（数值必须可复现）

| 参数（CFG 键） | 值 | 含义 |
|---|---|---|
| RUN | 250 | 地面最大水平速度（px/s） |
| ACCEL / AIR_ACCEL | 2700 / 2100 | 地面 / 空中水平加速度（px/s²） |
| FRICTION / AIR_DRAG | 2600 / 520 | 地面摩擦 / 空中阻力减速度（px/s²） |
| GRAVITY / MAX_FALL | 2000 / 820 | 重力加速度（px/s²）/ 最大下落速度（px/s） |
| JUMP_V / JUMP_CUT | 670 / 220 | 起跳初速度（向上，px/s）/ 提前松开跳跃键时的上升速度截断 |
| COYOTE / JUMP_BUFFER | 0.10 / 0.12 | 土狼时间（离开平台后仍可起跳）/ 跳跃输入缓冲（秒） |
| GLIDE_FALL | 150 | 提灯滑翔时的最大下落速度（px/s） |
| OIL_MAX / OIL_DRAIN / OIL_REFILL / OIL_MIN / OIL_JAR | 100 / 20 / 45 / 12 / 45 | 灯油上限 / 滑翔每秒消耗 / 落地每秒回油 / 展开滑翔所需最低油量 / 每个灯油罐补充量 |
| STOMP_BOUNCE / HURT_FREEZE / INVINCIBLE_TIME | 420 / 0.35 / 1.25 | 踩头反弹初速度 / 受伤冻结时间（秒）/ 重生后无敌时间（秒） |
| SHELL_RADIUS / CRUMBLE_DELAY / CRUMBLE_RESPAWN | 26 / 0.55 / 2.4 | 吸附萤贝的半径（px）/ 碎木台踩上后塌落延时（秒）/ 碎木台复原时间（秒） |
| WIND_UP_MAX | 420 | 上升气流把玩家向上托起的速度上限（px/s） |

- **移动**：← → 或 A D；**跳跃**：空格 / W / ↑（按住跳得更高，提前松开则上升速度被截到 220）。满跳高度按公式 v²/(2g) = 670²/4000 ≈ 112 px（约 3.5 格），即可以跳上比脚底高 3 格的平台，跳不上 4 格。
- **土狼时间**与**跳跃缓冲**都要生效：离开平台边缘 0.10 秒内仍可起跳；落地前 0.12 秒内按下的跳跃在落地瞬间生效。
- 顶到实心块下沿时垂直速度归零，不会卡进方块。

### 1.3 关卡内容（第一轮）

| 关卡 | id | 列数 | 达标用时 parTime | 萤贝总数 | 特点 |
|---|---|---|---|---|---|
| 第一关 · 余烬滩 | ember-shore | 58 | 55 秒 | 14 | 教学关：台阶、缺口、碎木台、浮标、两只灯笼蟹；有一个存档点 |
| 第二关 · 沉船湾 | wreck-bay | 68 | 85 秒 | 20 | 船骨般的窄平台、上升气流、逆风带、四个浮标、四只灯笼蟹；两个存档点 |
| 第三关 · 潮眼 | eye-of-tide | 58 | 95 秒 | 9 | 高差大的「灯阶」、风带、大潮追击；没有存档点 |

- 每关有起点（start）与终点「灯塔之门」（goal）；玩家碰到终点即通关。
- 关卡底部是海：涨潮时水面会周期起伏；掉进水里或被灯笼蟹撞到都算**阵亡**（详见第二轮 R11）。
- 每一关加载时显示一张关卡横幅（关卡名 + 副标题 + 「达标｜萤贝｜油壶」一行），共显示 2.4 秒（开头 0.35 秒淡入、结尾 0.5 秒淡出，中间停留），不阻塞操作。

## 2. 第二轮委托（试玩反馈后的追加与修改）

试玩后委托方提出以下修改，均须实现：

1. **提灯滑翔**：空中下落（vy > 30）时按住跳跃键展开提灯，下落速度被限制为 150px/s；滑翔需要灯油 ≥ 12（OIL_MIN），滑翔中每秒耗油 20，油量低于 12 自动收起；落地后每秒回油 45，直到 100；吃到灯油罐立即 +45。HUD 显示灯油条、OIL_MIN 刻度，以及「提灯滑翔中… / 空中按住跳跃 = 滑翔 / 灯油不足，落地回油」状态提示。
2. **碎木台**：踩上去 0.55 秒后塌落（塌前抖动并播提示音），2.4 秒后原位复原；塌落/复原期间不能当作实心平台。
3. **潮汐浮标**：浮标随本关潮汐正弦上下浮动（浮标也是可站立的平台）；玩家站在浮标上时随它一起升降。
4. **风带**：第二关有上升气流（竖直向上加速度）与逆风带（向左的加速度 + 轻微上托），第三关有一道强上升风带；进入风带后风持续把角色向上加速（不按跳跃键也会被托起，松开跳跃键也不会把上升速度截断），上升速度不超过 420px/s（WIND_UP_MAX）；滑翔只在下落时按住跳跃键生效，与风带没有额外联动。
5. **第三关大潮**：玩家越过「潮汐石碑」（x ≥ triggerX 6.2 格）后大潮启动：水位基准从 15.8 格以 0.30 格/秒匀速涨到 6.2 格（到顶后不再上涨），潮汐周期由 4.8 秒变为 3.4 秒，并弹出横幅「大潮来了！」+ 音效。玩家阵亡后大潮退回起点并停止。
6. **评级与存档**：结算按用时 / 萤贝收集率 / 阵亡数给 S / A / B / C 评价；把每关的「最短用时（及该次阵亡数）/ 最多萤贝 / 最高评价」三项分别取优写入 `localStorage["tide-lamplighter-best-v1"]`，刷新后选关卡与结算页仍显示；破最短用时记录时标记「新纪录」。
7. **暂停**：游戏中按 Esc 或 P 暂停，面板提供「继续 / 重来 / 静音开关 / 返回选关」，可用鼠标或触摸点击；Q 键在选关与暂停时返回上一层（暂停 → 选关，选关 → 标题），选关时 Esc 同样返回标题。
8. **静音**：M 键切换静音，状态存入 `localStorage["tide-lamplighter-muted"]`，任何界面都弹一条短提示（toast），文案随状态变化：「已静音（再按 M 开启音效）」/「已取消静音（音效开启）」。
9. **移动端触控**：窄屏（≤ 760px）或粗指针触屏设备（`(hover: none) and (pointer: coarse)`）在画布下方显示四个按钮「◀ / ▶ / 暂停 / 提灯」，按下/松开映射为对应按键；画布等比缩放，页面不出现横向滚动。
10. **调试接口**：`window.TL_DEBUG` 暴露只读配置 `cfg`、只读状态 `state()`、`startLevel(i)`、`teleport(px, py)`、`press(code)` / `release(code)` / `releaseAll()`、`groundAt(px, py)`、`click(x, y)`，供自动化验收与机器人脚本使用；正常游玩不依赖它。

## 3. 两轮需求汇总（R 编号总表，共 20 条）

| 编号 | 需求 | 落地位置（实现） | 对应 rubric |
|---|---|---|---|
| R1 | 标题画面与启动：显示游戏名《潮汐提灯人 / Tide Lamplighter》、副标题、操作提示与三项菜单「开始巡灯（Enter）/ 选择关卡（S）/ 音效：开·关（M）」；默认选中「开始巡灯」，按 Enter、空格或点击它（或按数字 1 / 2 / 3）直接进入对应关卡；↑ ↓ / W S 移动光标后按 Enter / 空格执行选中项（选择关卡 → 进入选关；音效 → 切换静音）；也可直接点击「选择关卡」进入选关 | game.js drawTitle / handleMenuInput | Q1、Q12 |
| R2 | 三关与选关：余烬滩（58 列、达标 55s、萤贝 14）、沉船湾（68 列、达标 85s、萤贝 20）、潮眼（58 列、达标 95s、萤贝 9）；选关三张卡片均可直接进入，显示最佳时间、评价、萤贝；← → 选择后按 Enter / 空格或数字 1–3 进入，Esc / Q 返回标题，点卡片直接进关 | levels.js WORLDS；drawSelect | Q1、Q13 |
| R3 | 移动与跳跃：按 CFG 表实现加减速、摩擦、重力、最大下落速度、跳跃初速、松键截断、土狼时间与跳跃缓冲 | game.js updatePlayer（CFG） | Q2 |
| R4 | 提灯滑翔与灯油：下落中按住跳跃键滑翔（限速 150px/s），灯油 ≥ 12 才能展开，滑翔耗油 20/s，落地回油 45/s，油尽自动收起 | game.js updatePlayer / CFG | Q3 |
| R5 | 萤贝、灯油罐与存档点：靠近萤贝（半径 26px）即收集并计数；灯油罐 +45（不超 100）；碰到存档点石碑后阵亡从该处重生 | game.js collectibles / checkpoints | Q4 |
| R6 | 灯笼蟹：在给定范围内来回巡逻；从上方踩头击败并反弹（vy = −420）；侧面或下方接触受伤阵亡 | game.js updateEnemies | Q5 |
| R7 | 碎木台：踩上 0.55 秒后塌落，2.4 秒后复原；塌落期间不可站立 | game.js crumbles | Q6 |
| R8 | 潮汐与浮标：每关水面按 tide（base / amp / period / phase）正弦起伏；浮标随潮汐升降且可站立，玩家随之升降 | game.js tide / buoys | Q6 |
| R9 | 风带：上升气流（fy −3550 / −3500）与逆风带（fx −1900、fy −800）；风带内持续受风加速，上升气流不按跳跃也会把角色托起，上升速度不超过 420px/s（WIND_UP_MAX）；滑翔与风带无额外联动 | levels.js winds；game.js updatePlayer 风带段 | Q6 |
| R10 | 第三关大潮：越过潮汐石碑（triggerX 6.2 格）后大潮启动，水位基准以 0.30 格/秒从 15.8 涨到 6.2（到顶停住），周期改为 3.4 秒，弹「大潮来了！」横幅与音效 | game.js surge / updateTide | Q7 |
| R11 | 阵亡与重生：落水或被灯笼蟹撞到记 1 次阵亡，冻结 0.35 秒后在起点或最近存档点重生，灯油回满，重生后 1.25 秒无敌；第三关同时把大潮复位 | game.js hurtPlayer / respawnPlayer | Q7 |
| R12 | 终点、结算与存档：碰到灯塔之门结算，按用时比、萤贝率、阵亡数计算 S / A / B / C 评价；每关三项最优写入 localStorage["tide-lamplighter-best-v1"]，刷新保留 | game.js finishLevel / computeRank | Q8 |
| R13 | 暂停：Esc / P 打开暂停面板，提供继续、重来、静音开关、返回选关，可点击；恢复后计时不跳变 | game.js drawPause / runAction | Q9、Q12 |
| R14 | HUD 与关卡横幅：左上显示关卡名、萤贝 x/y、用时、达标用时、阵亡数；灯油条带 OIL_MIN 刻度与状态文字；进入关卡时显示横幅（关卡名 + 副标题 + 达标｜萤贝｜油壶） | game.js drawHUD / drawIntroBanner | Q9 |
| R15 | 音频：WebAudio 合成音效（界面、跳跃、滑翔、萤贝、灯油、踩头、受伤、存档点、碎木台、大潮、胜利等），首次交互后解锁，无任何外部音频文件；M 键静音，状态持久化到 localStorage["tide-lamplighter-muted"]，切换时弹 toast | audio.js TLAudio；game.js toggleMute | Q10 |
| R16 | 视觉风格：每关一套主题（10 个色键：skyTop / skyBottom / far / mid / solid / solidTop / solidSide / accent / water / waterGlow），包含渐变天空、视差远中景、实心块顶面高光与侧面、水面渐变与泡沫亮线、粒子、角色提灯造型、粒子与短提示 | levels.js theme；game.js draw* | Q1、Q9 |
| R17 | 移动端与响应式：窄屏（≤ 760px）或粗指针触屏设备（`(hover: none) and (pointer: coarse)`）显示触摸按钮（◀ / ▶ 映射 ← →；暂停映射 Esc；提灯映射空格：在标题等同确认默认项「开始巡灯」直接进第一关，在关卡中按住为跳跃 / 滑翔），按住映射对应按键，松开释放；画布等比缩放且页面无横向滚动 | index.html #touch；game.js bindTouch；style.css | Q11 |
| R18 | 可访问性与键盘：canvas 带 aria-label 与 tabindex；全部流程可只用键盘完成（标题与选关：方向键 / WASD 选光标、Enter / 空格确认，数字 1–3 直接进关，Esc / Q 返回；游玩：方向键或 AD 移动、空格 / W / ↑ 跳跃与滑翔、Esc / P 暂停；暂停：Esc / P / Enter 继续、R 重来、Q 回选关；结算：Enter / 空格下一关或回选关、R 重来、Esc / Q 回选关；M 任何界面静音）；按钮有 aria-label；提供可见的键盘操作说明 | index.html；game.js keydown/keyup | Q12 |
| R19 | 调试接口 window.TL_DEBUG：cfg、state()、startLevel(i)、teleport(px, py)、press(code)、release(code)、releaseAll()、groundAt(px, py)、click(x, y)，供验收脚本与机器人使用 | game.js 末尾 TL_DEBUG | Q14 |
| R20 | 工程与交付：零依赖零外链零联网；levels.json 与 levels.js 同源；README / 设计说明 / SOURCES / LICENSE（MIT + CC-BY-4.0）/ VERIFICATION / DIFFERENTIATION；selfcheck、e2e、pilot 脚本与截图 | 题包根目录与 tests/ | Q13、Q14 |

## 4. 交付清单（承接方必须提交）

```text
platformer-tide-lamplighter/
├─ brief.md  rubric.md  README.md  SOURCES.md  LICENSE  VERIFICATION.md  DIFFERENTIATION.md
├─ assets/  levels.json  design-notes.md  styleboard.svg  wireframes.svg
├─ game/    index.html  style.css  src/levels.js  src/audio.js  src/game.js  README.md  screenshots/（实机截图）
└─ tests/   selfcheck.mjs  e2e_playwright.py  pilot.js  pilot_driver.py
```

- `assets/styleboard.svg` 与 `assets/wireframes.svg` 必须是自包含 SVG（无外部引用、无位图）。
- 截图须来自真实运行（e2e 生成），至少覆盖：标题、选关、三关开始与游玩、滑翔、暂停、结算、大潮、手机端。

## 5. 约束与非目标

- **不做**：联网排行榜、账号系统、内购、多人模式、关卡编辑器、第三方引擎（Phaser / PixiJS 等）或任何构建工具。
- **禁止**：任何 http(s)/ftp 外链、fetch / XMLHttpRequest / WebSocket / sendBeacon / EventSource、@import、@font-face、位图或字体文件、内联 `style="…"` 属性、凭证或密钥字样、真实个人信息。
- **音效**全部由 WebAudio 振荡器与噪声实时合成；图像全部由 Canvas 2D 指令绘制，不使用图片素材。
- 代码风格保持 ES5 兼容写法（`var`、`function`），不使用 ES Module。
- 难度只来自关卡设计与手感，不靠堆砌数值或超长代码。

## 6. 如何判定「做完了」

1. 直接用浏览器打开 `game/index.html`（或任意静态服务器）可完成：标题 → 选关 → 三关全部可通关 → 结算 → 回选关 → 刷新后记录仍在。
2. 手感数值与上表一致：满跳约 112px（能上 3 格、上不了 4 格）；滑翔时最大下落速度 150px/s；滑翔耗油、落地回油、油尽收灯；踩头反弹、碎木台 0.55s / 2.4s；第三关大潮 0.30 格/秒从 15.8 涨到 6.2 并在阵亡后复位。
3. 第 4 部分的 `rubric.md` 中 Q1–Q14 全部可判定为「是」。
4. `tests/` 下三道脚本在本机（Node ≥ 18；Python 3.9+ 与 Playwright、本机 Chrome / Edge）全绿：`node tests/selfcheck.mjs`、`python -X utf8 tests/e2e_playwright.py`、`node tests/pilot.js`（`pilot.js` 是 Node 入口，调用同目录 `pilot_driver.py`；机器人仅用 `window.TL_DEBUG` 的 `state` 读状态、`press` / `release` / `releaseAll` 注入真实按键打过第三关，不用 teleport）。
5. 全程零 console error / pageerror，全部请求指向本机静态服务。
