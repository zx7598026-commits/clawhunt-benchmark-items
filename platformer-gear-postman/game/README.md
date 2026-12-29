# 齿轮小邮差 · Gear Postman（参考成品 / 第 3 部分）

> 原创 2D 像素风平台跳跃网页游戏：纯 HTML5 Canvas + 原生 JavaScript，**零依赖、零构建、零网络请求、零位图/音频文件**。
> 代码授权 MIT，画面/关卡数据/文案授权 CC-BY-4.0（见仓库根目录 [`LICENSE`](../LICENSE) 与 [`SOURCES.md`](../SOURCES.md)）。

## 1. 如何运行（干净环境，30 秒）

**方式 A（推荐，双击即可）**：直接用 Chrome / Edge / Firefox 打开 `game/index.html`（`file://` 协议可运行，无需服务器）。

**方式 B（本地静态服务器，可选）**：

```bash
# 在 <item>/ 目录下任选其一
python -m http.server 8791 --bind 127.0.0.1 --directory game
# 或
npx serve game -l 8791
# 然后浏览器打开 http://127.0.0.1:8791/index.html
```

运行环境：任意现代浏览器（Chrome / Edge / Firefox / Safari 近两年版本）。无需 Node、无需安装依赖、无需联网、无账号。

## 2. 操作

| 动作 | 键盘 | 触摸（手机） | 鼠标 |
|---|---|---|---|
| 移动 | ← → 或 A D | ◀ ▶ 按住 | — |
| 跳跃 / 二段跳 | 空格 / ↑ / W（按住更高；空中再按一次二段跳） | 「跳跃」按住 | — |
| 冲刺（短暂无敌） | Shift 或 J（地面、空中各一次，冷却 0.7s） | 「冲刺」 | — |
| 暂停 / 继续 | Esc 或 P | 无（菜单按钮可点） | 点击按钮 |
| 暂停菜单内 | ↑↓ 选择 + Enter；R 重开；Q 返回选关 | 点按钮 | 点击按钮 |
| 静音 | M | — | 标题菜单「静音」 |
| 菜单确认 | Enter；选关界面数字键 1–3 直达；Esc 返回 | 点按菜单/卡片 | 鼠标点击 |

**Boss「发条巨鸦」打法（第三关）**：走到钟楼右侧唤醒它。它在空中悬停游走，随后蓄力并水平俯冲。两种伤害方式：① 跳起（二段跳）在最高点附近**按冲刺**穿过它；② 从上方**踩它的头顶**（会弹起并恢复二段跳、冲刺次数）。上升途中从下方碰到它不会受伤，但下落时既没踩到也没冲刺就会被撞伤。耐久 ≤ 3 时进入第二阶段：每次悬停吐 3 发扇形发条弹——用冲刺无敌帧穿过去，或小跳让弹从脚下飞过。击败后终点门解锁，走进去即可通关。

三关目标：晨钟街（16 齿轮 / 达标 60s，教学）→ 发条工厂（22 齿轮 / 达标 95s，移动平台与成排尖刺）→ 钟楼之心（12 齿轮 / 达标 90s，Boss 关）。齿轮全收集 + 用时 ≤ 达标 + 阵亡 ≤ 1 可得 S；评价规则见 `computeRank`。

## 3. 目录结构

```
game/
├── index.html          页面骨架：<canvas id="game" width=960 height=544 tabindex=0 aria-label>、#touch 触摸面板、键盘提示、内联 SVG favicon
├── style.css           深色外壳、画布 16:9 等比缩放（aspect-ratio: 960/544）、触摸面板显示规则、prefers-reduced-motion
├── src/
│   ├── levels.js       window.GP_DATA = { TILE, WORLDS }（与 assets/levels.json 逐字段一致）
│   ├── audio.js        window.GPAudio：WebAudio 实时合成 14 种音效 + 静音开关（localStorage: gear-postman-muted）
│   └── game.js         CFG 数值、输入、物理、碰撞、敌人、Boss、关卡状态机、Canvas 绘制、GP_DEBUG 测试钩子
├── screenshots/        自动验收脚本运行时生成的实机截图（01–15，16 为预置示例记录）
└── README.md           本文件
```

`game.js` 内部按“数据 → 逻辑 → 绘制 → 菜单 → 主循环”排列；所有可调数值集中在文件顶部的 `CFG`；所有关卡内容只来自 `WORLDS`，代码里没有任何写死的关卡坐标。

## 4. 需求 ↔ 实现 ↔ 验证对照表（R1–R20）

> “自检”= `node tests/selfcheck.mjs`；“e2e”= `python tests/e2e_playwright.py` 中的检查项（见 `VERIFICATION.md` 的完整清单）；“手动”= 打开页面按步骤操作即可判定。

| 编号 | 需求摘要 | 实现位置（文件 · 符号） | 如何验证 |
|---|---|---|---|
| R1 | 纯静态零依赖，file:// 可运行 | `index.html` 按顺序加载 3 个经典脚本；无 fetch/import/module/外链 | 自检 §2；手动：双击 `index.html` 即可玩；e2e：全程 0 报错、0 个 404 |
| R2 | 960×544 等比缩放、全代码美术、favicon | `style.css` `canvas{aspect-ratio:960/544;height:auto}`；`drawSolid`/`drawScenery`/`drawPlayer` 等全部 Canvas 绘制；`index.html` 的 data: URI favicon | e2e §1、§9（无 404、无横向滚动）；手动：拖动窗口宽度画面不裁切 |
| R3 | 标题画面双入口，键鼠可操作 | `drawTitle`、`button`、`processClick`、`runAction("title_start"/"title_select")` | e2e §2（Enter 进入第一关）、§9（触摸点「开始投递」）；手动：↑↓ + Enter |
| R4 | 32px 网格横向卷轴、镜头跟随不回头 | `TILE=32`、`buildLevel`、`L.camX = lerp(camX, clamp(px - VW*0.42, 0, worldW - VW), 6dt)` | 手动：向右跑，镜头平滑跟随 |
| R5 | 移动、土狼时间、输入缓冲、可变跳高、二段跳 | `CFG`（RUN/ACCEL/AIR_ACCEL/FRICTION/GRAVITY/MAX_FALL/JUMP_V/DOUBLE_V/JUMP_CUT/COYOTE/JUMP_BUFFER）、`updatePlayer` 的跳跃段 | e2e §3：`__measureJump(false/true)` 实测单跳 116px、二段跳 206px；自检 §4 数值 |
| R6 | 冲刺：无敌帧、冷却、可穿敌、可伤 Boss | `CFG.DASH_*`、`updatePlayer` 冲刺段（`dashQueued`、`dashAirUsed`、`invincible = max(inv, DASH_TIME + DASH_KEEP)`） | e2e §3：`__measureDash` 实测 maxVx=640、无敌帧、冷却 > 0、位移 ≥ 80px |
| R7 | 单向平台、移动平台、尖刺、齿轮、提示牌、终点 | `buildLevel`（`oneWay = h===1 且悬空`；movers 也 oneWay）、`updateMovers`（三角波往返 + `p.riding` 随动）、`updatePickups`（齿轮半径 27 吸附、存档点、终点门） | e2e §2（从下方跳上浮空平台并站稳）、§6（第二关移动平台可玩）；手动：从平台正下方起跳会穿上去 |
| R8 | 存档点与重生（冻结、无敌、次数） | `hurtPlayer`（HURT_FREEZE 0.35s）、`respawnPlayer`（回到 `L.respawn`，`invincible = INVINCIBLE_TIME`）、`updatePickups`（存档点 36×72 触发区） | e2e §4：掉入缺口 → deaths=1 → 在起点重生且 invincible>0 |
| R9 | 巡逻敌人：踩头 / 冲刺击败、无敌帧穿过 | `updateEnemies`（范围往返；`dashTimer>0 → killEnemy`；`vy>0 且 prevBottom ≤ box.y+10 → 踩头弹起`；`invincible>0` 穿过） | 手动：第一关第 1 个发条兵踩头或冲刺击败；第二关 5 个敌人 |
| R10 | 三关数据驱动 | `src/levels.js` 的 `WORLDS`（`assets/levels.json` 同源） | 自检 §3：深比较一致、齿轮 16/22/12、达标 60/95/90 |
| R11 | 暂停菜单三选项、静音、失焦清键、全局短提示 | `drawPause`、`handleMenuInput`（PLAY 下 Esc/KeyP → pause；PAUSE 下 Esc 继续、R 重开、Q 回选关）、`toggleMute` + `drawToast`、`window.blur → keysDown.clear()` | e2e §5：Esc 暂停、Esc 继续、暂停中 Q 返回选关；手动：M 静音出现「已静音 · 再按 M 恢复声音」提示 |
| R12 | 结算面板、S/A/B/C 评价、localStorage 记录 | `finishLevel`、`computeRank`、`loadBests`/`saveBests`（`STORE_KEY = "gear-postman-best-v1"`）、`drawClear`、`drawSelect` | e2e §6、§8：结算 scene=clear、写入 localStorage、刷新后记录仍在（3 关齐全） |
| R13 | WebAudio 合成全部音效，M 静音，无音频文件 | `src/audio.js`（`tone`/`noise` 合成 `SFX`：ui、jump、doubleJump、dash、gear、stomp、kill、hurt、checkpoint、bossHit、bossShot、bossDown、win、unlock）、`GPAudio.unlock/toggleMute` | 自检 §2/§4（无音频文件、存在 AudioContext）；e2e 用 `--mute-audio` 跑完全程且 0 报错（静音环境不崩） |
| R14 | 手机触摸面板与 Pointer Events、全输入可完成 | `index.html #touch` 四个按钮（data-key）、`game.js` 对 `#touch button` 绑定 pointerdown/up/cancel/leave（写 `keysDown`）+ `.held` 样式、`style.css` 的 `@media (hover:none) and (pointer:coarse), (max-width:760px)` | e2e §9：390×844 触摸视口 overflow=0、#touch 为 flex、触摸点「开始投递」进第一关、按住跳跃+右移 x 前进、无脚本错误 |
| R15 | 全中文、系统字体、键盘/鼠标/触摸全流程、ARIA、reduced-motion | `index.html` `aria-label`/`tabindex`、`aria-label` 触摸按钮、`font-family` 系统栈、`style.css` 的 `prefers-reduced-motion` | 自检 §2；e2e §5（鼠标点卡片）、§8（键盘进入选关）、§9（触摸）；手动：Tab 聚焦画布有金色描边 |
| R16 | Boss 发条巨鸦：两阶段、俯冲、弹幕、受击无敌、终点锁 | `buildLevel`（boss 初始化：anchorX、`anchorY = y*32 + 32`）、`updateBoss`（enter→hover→windup→dive→return；阶段 2 发射弹幕每 3 发接蓄力；碰撞：冲刺/踩头伤害、上升不受伤、下落才受伤）、`shootBoss`、`damageBoss`（受击无敌 0.65s、≤3 血进二阶段 + 1.1s 无敌缓冲）、`updatePickups`（终点门 `(!boss \|\| bossDefeated)` 才触发） | e2e §7：Boss 苏醒（hp 6）→ 站上终点不通关（终点锁）→ 机器人真实按键击败（经历 phase 2、约 45–75s、3 次独立试跑全部成功）→ 到终点通关；手动：按第 2 节打法 |
| R17 | 开场横幅、事件横幅、顶部短提示 | `startLevel`（`introT = 2.4`）、`drawHUD` 开场横幅段、`L.banner`（存档点 / Boss 苏醒 / 二阶段 / 击败）、`flashText`（重生提示）、`drawToast`（静音提示） | e2e 截图 02、06、07（开场横幅）、08（Boss 苏醒横幅）、09（二阶段）、10（击败横幅） |
| R18 | 选关卡片信息与多种输入 | `drawSelect`（编号、关名、副标题、达标时间、齿轮数、最佳、未通关提示）、`handleMenuInput`（← →、Enter、Digit1–3、Esc） | e2e §5（鼠标点卡片）、§7（鼠标点第 3 张卡片）、§8（键盘）；截图 05、13、13b、16 |
| R19 | 最佳成绩三项分别取最优；「下一关」仅在有下一关时出现 | `finishLevel` 内记录合并段（最短用时 / 最多齿轮 / 最高评价分别取优）、`drawClear`（`if (c.hasNext) actions.push(clear_next)`） | e2e §6（第一关有下一关：Enter 进第二关）、§7（第三关无下一关：Esc 返回选关）；手动：同一关刷两次不同成绩，选关卡片三列各自取优 |
| R20 | 固定步长 1/120s、dt 上限、0 报错、0 404 | `STEP = 1/120`、`frame`（`dt = min(0.05, …)`，`while (acc >= STEP && guard < 9)`）、e2e 全程监听 console/pageerror/response | e2e §1、§7（桌面端 0 报错/0 404）；自检 §4（STEP） |

## 5. Boss 战设计说明（为什么这样写）

- **判定顺序**（`updateBoss` 末尾）：`enter` 状态与重生冻结期不结算碰撞 → 无重叠直接返回 → Boss 受击无敌期间不结算 → 冲刺中 → 下落且上一帧脚底在 Boss 头顶以上 → 仅当玩家也在下落（`vy >= 0`）才受伤。这样“起跳途中从下方擦过”不会莫名其妙掉血，玩家能把注意力放在“跳到高点按冲刺”这个可学会的时机上。
- **可通关性**：`tests/pilot.js` 是只注入真实按键（Space / Shift / 方向键）的自动试玩机器人，靠 `GP_DEBUG.state()` 读取 Boss 位置与状态来选起跳时机，不做任何直接伤害调用。它会在每次悬停开始后、预计冲刺瞬间 Boss 水平位置落在冲刺扫过的范围内时起跳，并在弹幕快打到脚下时小跳躲避。三次独立试跑分别用时 45s / 75s / 42s（17–32 次起跳、3–6 次阵亡）；e2e 中的一次为 64s、23 次起跳、0 次阵亡。
- **手感细节**：单向平台使“从下方跳上悬空平台”不再顶头；Boss 悬停高度（208–240px）低于二段跳顶点（约 202px 上升 → 玩家顶部到 y≈250），因此二段跳 + 冲刺必定能够到 Boss 的碰撞盒。

## 6. 测试

```bash
# 1) 零依赖自检（必跑，约 1 秒，退出码 0 即通过）
node tests/selfcheck.mjs

# 2) 浏览器端到端验收（可选；需要 Python 3.9+、playwright 和本机 Chrome/Edge）
#    先在 <item>/ 目录启动静态服务器（见第 1 节方式 B，端口 8791），再运行：
python tests/e2e_playwright.py
#    可选：--url http://127.0.0.1:8791/index.html  --shots game/screenshots  --headed
#    脚本会重写 game/screenshots/ 下的 01–15 号截图；退出码 0 = 39 项全过
```

e2e 通过 `window.GP_DEBUG`（只读 `state()`、`startLevel(i)`、`teleport(x, yFeet)`、`press/release`、`cfg`）注入真实按键并读取状态；`teleport` 只在三处用于“把角色放到终点前/回到地面”以缩短测试时间，不改变任何进度、收集或战斗逻辑。因此截图 12（第一关结算）与 13/13b（选关记录）里第一、二关的用时是测试耗时（如 00:00.58），**不代表正常游玩成绩**；16 号截图是用预置示例记录展示的正常状态。

## 7. 截图清单（`game/screenshots/`）

| 文件 | 内容 |
|---|---|
| 01-title.png | 标题画面 |
| 02-level1-intro.png | 第一关开场横幅 |
| 03-level1-play.png | 第一关：跳上第一块浮空平台并收集齿轮 |
| 04-pause.png | 暂停遮罩 |
| 05-select.png | 选关画面（通关前，三张卡片“尚未通关”） |
| 06-level2-start.png | 第二关开场（移动平台、巡逻发条兵、成排尖刺） |
| 07-level3-start.png | 第三关开场（钟楼之心） |
| 08-boss-awake.png | 发条巨鸦苏醒（血条 6/6） |
| 09-boss-phase2.png | 第二阶段：扇形发条弹 + 血条 3/6 |
| 10-boss-down.png | 击败横幅「发条巨鸦被击败！」，终点解锁 |
| 11-clear-level3.png | 第三关结算面板 |
| 12-clear-level1.png | 第一关结算面板（测试定位通关，用时为测试耗时） |
| 13-select-records.png | 三关均有最佳记录的选关画面（同上，前两关用时为测试耗时） |
| 13b-select-after-reload.png | 刷新页面后记录仍在 |
| 14-mobile-title.png | 手机竖屏 390×844：标题 + 触摸面板 |
| 15-mobile-play.png | 手机竖屏：第一关游玩中 + 触摸面板 |
| 16-select-demo.png | `tests/demo_state.py` 预置示例记录后的选关画面（仅展示正常记录样式） |

## 8. 已知边界

- 不支持手柄；没有在线排行榜；无多语言（界面为中文）。
- 触摸面板只在粗指针设备或宽度 ≤ 760px 时显示；桌面端用键盘/鼠标。
- 音频依赖 WebAudio：首次点击/按键后才发声（浏览器自动播放策略），静音或无声卡环境下静默运行不报错。
- `GP_DEBUG` 是随游戏发布的自动化测试钩子，不参与正常玩法；如用于比赛/评分场景可删除 `window.GP_DEBUG` 定义（e2e 将无法运行，其余不受影响）。
