# 验收 Rubric · 《潮汐提灯人》（第 4 部分）

> 共 14 条，均为二值判定（是 / 否）。每条给出「是」「否」两种口径、验证方法与证据索引；分组标注为视觉 / 功能 / 定量 / 工程。全部为「是」才算题包达标。

## 1. 判定表

### Q1 标题、选关与视觉完成度

- **分组**：视觉
- **判定口径**
  - 判定为「是」：打开 `game/index.html` 出现标题画面（游戏名《潮汐提灯人 / Tide Lamplighter》、副标题、操作提示与「开始巡灯 / 选择关卡 / 音效」三项菜单），画布 960×544 等比居中、无破图无空白；默认选中「开始巡灯」，按 Enter / 空格或点击它直接进入第一关；点击「选择关卡」（或 ↓ / S 移动光标后按 Enter / 空格）进入选关，三张关卡卡片均显示关卡名、副标题与达标 / 最佳数据，可点击或按 1 / 2 / 3 进入，Esc / Q 返回标题；三关主题各不相同，每关 theme 的 10 个色键（skyTop、skyBottom、far、mid、solid、solidTop、solidSide、accent、water、waterGlow）与 `assets/levels.json` 一致，画面有渐变天空、视差远 / 中景、实心块顶面与侧面区分、水面渐变与泡沫亮线、提灯人与灯笼蟹造型、粒子与短提示；全程无 console error / pageerror。
  - 判定为「否」：标题或选关缺失、点不动；任一关主题色与 levels.json 不一致；画面大面积空白或纯色；出现脚本报错。
- **验证方法**：复跑 `tests/e2e_playwright.py` 第 1、2 节（标题像素非纯色；标题按 Enter 直接进入第一关 ember-shore；暂停 Q 回选关、← → 切换选中卡、Esc 回标题；点击第 3 张卡进入 eye-of-tide；点击标题「选择关卡」进选关、选关按 1 进第一关）并对照截图 01–03；复跑 `tests/selfcheck.mjs` 第 3、4 节（主题 10 色键与取值）。
- **证据索引**：e2e 第 1、2 节；selfcheck 第 3、4 节；截图 01-title、02-select、03-ember-shore-start。

### Q2 移动与跳跃手感

- **分组**：定量
- **判定口径**
  - 判定为「是」：`CFG` 全部 24 个键与 brief 1.2 表一致（RUN 250、ACCEL 2700、AIR_ACCEL 2100、FRICTION 2600、AIR_DRAG 520、GRAVITY 2000、MAX_FALL 820、JUMP_V 670、JUMP_CUT 220、COYOTE 0.10、JUMP_BUFFER 0.12、GLIDE_FALL 150、OIL_MAX 100、OIL_DRAIN 20、OIL_REFILL 45、OIL_MIN 12、OIL_JAR 45、STOMP_BOUNCE 420、HURT_FREEZE 0.35、INVINCIBLE_TIME 1.25、SHELL_RADIUS 26、CRUMBLE_DELAY 0.55、CRUMBLE_RESPAWN 2.4、WIND_UP_MAX 420）；按 → 后水平速度在 0.25 秒内达到 250px/s 上限，松开后减速停下；满跳（按住跳跃键不松）最高点比起跳脚底高 110–115px（公式 670² / 4000 ≈ 112.25）；短按（起跳后 0.05 秒内松开）最高高度不足满跳的一半；第一关中角色可从地面跳上比脚底高 3 格的台面（如 [5,12,3,1]），跳不上高 4 格的台面；离开平台边缘 0.10 秒内仍可起跳（土狼时间）。
  - 判定为「否」：任一 CFG 值与表不符；满跳高度不在 110–115px；短按与满跳几乎一样高；上不了 3 格或能跳上 4 格。
- **验证方法**：复跑 `tests/e2e_playwright.py` 第 4 节（在余烬滩起点实测：满跳 rise、短按 rise、行走速度、3 格台阶落地、4 格台阶上不去）；查看 selfcheck 第 2 节 CFG 正则；pilot 全程只用 3 格以内的跳跃路线。
- **证据索引**：e2e 第 4 节；selfcheck 第 2 节；`game/src/game.js` 的 CFG 与 updatePlayer。

### Q3 提灯滑翔与灯油

- **分组**：功能
- **判定口径**
  - 判定为「是」：空中下落（vy > 30）时按住跳跃键进入滑翔（state.gliding 为 true），下落速度被限制为 150px/s（连续 1 秒采样 |vy| ≤ 151）；滑翔时灯油以 20/s 减少（滑翔 0.8 秒后 oil 减少 14–18）；灯油 < 12 时不能展开滑翔，滑翔中跌破 12 自动收起；落地后灯油以 45/s 回升至 100 为止；吃到灯油罐立即 +45 且不超过 100（state.jarsLeft 减 1）；HUD 灯油条按 oil / OIL_MAX 比例绘制，带 OIL_MIN 刻度与「提灯滑翔中… / 空中按住跳跃 = 滑翔 / 灯油不足，落地回油」状态文字。
  - 判定为「否」**：滑翔不能限速；滑翔不耗油或油尽仍能滑翔；落地不回油；灯油超过 100；HUD 无油条或状态文字。
- **验证方法**：复跑 `tests/e2e_playwright.py` 第 5 节（传送到第一关缺口上方，悬空按住空格 0.8 秒，记录 gliding、最大 |vy|、oil 降幅；落地 0.4 秒后 oil 回升；把油设至 100 后吃罐不溢出）；对照截图 05-glide；selfcheck 第 2 节 CFG 正则。
- **证据索引**：e2e 第 5 节；selfcheck 第 2 节；`game/src/game.js` 的滑翔与回油逻辑。

### Q4 萤贝、灯油罐与存档点

- **分组**：功能
- **判定口径**
  - 判定为「是」：三关萤贝数量分别为 14 / 20 / 9；角色中心靠近萤贝 26px 内即被收集，state.shellCount +1、HUD 萤贝 x/y 同步、被收集的萤贝 taken=true 且不再显示/不再计分；灯油罐第一关 2 个、第二关 4 个、第三关 5 个；第一关存档点 [35,14] 与第二关存档点 [32,14]、[54,14] 在触碰后把重生点更新到该石碑处；存档点之后阵亡会在该处重生（位置误差 ≤ 1 格）；第三关没有存档点。
  - 判定为「否」**：靠近不收集或同一颗能重复收集；油罐无效或数量不符；存档点不更新重生点；第三关出现存档点。
- **验证方法**：复跑 `tests/e2e_playwright.py` 第 6 节（在余烬滩依次走到萤贝 [6,11]、[7,11] 附近并跳到 [5,12] 台面与 [9,11] 台面收集 4 颗，核对 state.shellCount 与 shells[i].taken；传送到第一关存档点触发激活后落水，核对重生 x 在 35 格附近）；selfcheck 第 3 节核对三关 shells / oilJars / checkpoints 数量与坐标。
- **证据索引**：e2e 第 6 节；selfcheck 第 3 节；截图 03、04。

### Q5 灯笼蟹与受伤规则

- **分组**：功能
- **判定口径**
  - 判定为「是」：灯笼蟹在初始位置两侧各 range / 2 格范围内往返巡逻，不越界；从上方落到蟹头（上一时刻脚底在蟹身上沿之上且 vy > 0）→ 蟹被击败（enemies[i].alive 变 false）且玩家垂直速度变为约 −420（反弹）；随后从侧面或下方接触同一只（或另一只）蟹 → 阵亡（deaths +1，走 Q7 的重生规则）；第一关 2 只、第二关 4 只、第三关 2 只。
  - 判定为「否」**：踩头不击败或反弹速度明显不是 420；侧面接触不受伤；蟹走出巡逻范围；数量不符。
- **验证方法**：复跑 `tests/e2e_playwright.py` 第 7 节（传送到第一关第一只蟹正上方 40px 处让其自然下落踩头，核对 alive=false 且 vy∈[−445,−395]；再传送到另一只蟹的侧面 0px 处使其碰撞，核对 deaths +1）；pilot 只用跳跃越过蟹；selfcheck 第 3 节核对三关 enemies 数量。
- **证据索引**：e2e 第 7 节；selfcheck 第 3 节；`game/src/game.js` 的 updateEnemies / hurtPlayer。

### Q6 碎木台、浮标与风带

- **分组**：功能 / 定量
- **判定口径**
  - 判定为「是」：踩上碎木台后状态由 solid 进入 shaking，0.55 秒后变为 gone（塌落），塌落期间玩家不能站在上面（会下落）；再过 2.4 秒回到 solid 且可再次站立（state.crumble 数组反映各块状态）；浮标 y 随本关潮汐上下浮动（与 waterY 同相位或已知相位差，相邻 1 秒内可见位移，周期与关卡 tide.period 一致，L1 为 5.6 秒、L2 为 5.0 秒）；玩家站在浮标上时随浮标一起升降；逆风带（L2 的 [43,7,5,4]，fx −1900、fy −800）内按住 → 仍能向右移动（净加速度为正）；上升气流（L2 的 [28.5,4,1.5,7]，fy −3500；L3 的 [28,3,1,8]，fy −3550）持续把进入风带的玩家向上加速托起（不按跳跃键也生效，松开跳跃键也不会把上升速度截断），且上升速度被限制在 420px/s 以内（WIND_UP_MAX）。
  - 判定为「否」**：碎木台不塌、塌了不复原或塌了还能站；浮标不动或站上去滑落；逆风带里完全无法前进；上升气流托不起人或把玩家弹飞出界。
- **验证方法**：复跑 `tests/e2e_playwright.py` 第 8 节（第一关碎木台 [37,13,2]：传送站上去，0.2 秒内持续按住方向原地或停留，轮询 state.crumble 直到 gone 记时间；等到复原记时间；第一关浮标 [37,4]：两次采样 state.buoys[0] 与 waterY；第二关逆风带：传送进带内按 → 0.8 秒后 x 增加）；pilot 第三关实跑（P3 右缘起跳进入风带，被托举后落上 P4）；selfcheck 第 3 节核对 crumble / buoys / winds 数据。
- **证据索引**：e2e 第 8 节；pilot 输出；selfcheck 第 3 节；截图 04-ember-crumble(有碎木台抖动)。

### Q7 第三关大潮追击与阵亡重生

- **分组**：功能 / 定量
- **判定口径**
  - 判定为「是」：进入第三关后未越过 triggerX 6.2 格时 `state.surgeOn` 为 false、`waterBase` 为 15.8；传送到 x ≥ 6.2 格（如 400px）后 `surgeOn` 变 true，`waterBase` 从 15.8 以约 0.30 格/秒匀速下降（3 秒后落在 14.6–15.2 之间），最低到 6.2 后不再下降（再等 2 秒仍 ≥ 6.2），期间出现「大潮来了！」横幅；大潮启动后 4 秒内第一段平台（[0,14,9,3] 顶面 y = 448）被水面淹没，站在上面的玩家落水阵亡（deaths +1）；阵亡后大潮复位：`surgeOn` 为 false、`waterBase` 回到 15.8，玩家在起点重生；任意阵亡（落水或被蟹撞）都会 deaths +1、冻结 0.35 秒后重生，重生后 invincible > 0（约 1.25 秒递减），灯油回满 100；重生瞬间不再立刻再次阵亡。
  - 判定为「否」**：大潮不涨；上涨速率明显不是 0.30 格/秒；能涨过 6.2；阵亡不重置大潮；重生后无无敌、灯油不回满或马上二次阵亡。
- **验证方法**：复跑 `tests/e2e_playwright.py` 第 9 节（进入第三关记录初始 waterBase；teleport(400, 448) 后每 0.5 秒采样 waterBase 与 surgeOn 共 3 秒；继续等到阵亡；记录 deaths、重生位置、waterBase 复位；再核对 invincible 与 oil）；pilot 第三关在真实按键下跑赢大潮；selfcheck 第 2、3 节核对 surge 字段与 CFG。
- **证据索引**：e2e 第 9 节；pilot 输出（第三关通关、用时、阵亡）；截图 09-eye-of-tide-surge。

### Q8 结算、评级与本地存档

- **分组**：功能 / 定量
- **判定口径**
  - 判定为「是」：碰到灯塔之门后进入结算（scene = clear），结算面板显示用时、萤贝 x / y、阵亡数、评价 S / A / B / C、达标用时、最佳记录、「新纪录」标记（仅在破最短用时记录时出现）与「下一关」（非末关）或「返回选关」（末关）按钮；评级与 computeRank 公式一致：用时 / 达标 ≤ 1 且阵亡 ≤ 1 得 2 分（≤ 1.35 得 1.1，≤ 1.8 得 0.5，否则 0），萤贝收集率 100% 得 1.5 分（≥ 60% 得 0.8），阵亡 0 次得 0.5 分，总分 ≥ 3.4 为 S、≥ 2.4 为 A、≥ 1.4 为 B、其余 C；结算把本关三项最优写入 `localStorage["tide-lamplighter-best-v1"]`（最短用时及该次阵亡数 / 最多萤贝 / 最高评价分别取优）；刷新页面后 `state.bestIds` 含该关 id，选关卡片与结算面板仍显示最佳记录；重玩拿到更差成绩不会把已有最佳覆盖成更差。
  - 判定为「否」**：不结算或不写 localStorage；刷新后记录丢失；较差成绩覆盖了最佳；评级与公式不符；末关仍显示「下一关」或点了崩溃。
- **验证方法**：复跑 `tests/e2e_playwright.py` 第 10 节（第 2 关传送到终点：核对 clear.rank、localStorage、面板文字；刷新后 bestIds 仍含 wreck-bay；用 TL_DEBUG 重开第 2 关并传送到终点得到更差成绩，核对最佳未被降低；第 3 关通关后 hasNext=false，Enter 回选关）；pilot 第三关真实通关的 clear.rank 一并核对；selfcheck 第 2 节正则核对 computeRank 阈值。
- **证据索引**：e2e 第 10 节；pilot 输出；selfcheck 第 2 节；截图 08-clear-wreck-bay。

### Q9 HUD、关卡横幅与选关 / 暂停 / 结算界面

- **分组**：视觉
- **判定口径**
  - 判定为「是」：游戏中 HUD 左上显示关卡名、萤贝 x / y、用时、达标、阵亡；灯油条带 OIL_MIN 刻度与状态文字；进入每关时出现横幅面板（关卡名 + 副标题 + 「达标｜萤贝｜油壶」一行），关卡名不出现「第一关 · 第一关 · 余烬滩」这类重复拼接；选关卡标题与三张卡片排版整齐，副标题折行完整，最佳时间 / 评价 / 萤贝显示正确；暂停面板在半透明遮罩上提供「继续 / 重来 / 静音 / 返回选关」四个可点击项；结算面板居中显示用时、萤贝、阵亡、评价大字、达标、最佳、「新纪录」与按钮；以上界面在 960×544 内不溢出、文字不重叠、按钮可点击。
  - 判定为「否」**：HUD 缺失或数据不同步；关卡名重复拼接；文字溢出面板或互相遮挡；暂停 / 结算按钮点击无响应。
- **验证方法**：对照截图 02-select、03-ember-shore-start（横幅）、05-glide（HUD 油条）、06-pause、08-clear-wreck-bay、09-eye-of-tide-surge、11-clear-eye-of-tide；复跑 `tests/e2e_playwright.py` 第 2、11、12 节（暂停面板点击继续 / 重来 / 回选关，鼠标点卡片）；selfcheck 第 5 节核对 HUD 与短名文案函数。
- **证据索引**：e2e 第 2、11、12 节；selfcheck 第 5 节；截图 02、03、05、06、08、09、11。

### Q10 音频与静音记忆

- **分组**：功能
- **判定口径**
  - 判定为「是」**：`window.TLAudio` 提供 unlock / play / toggleMute / isMuted；首次按键或点击后创建或恢复 AudioContext（不因自动播放策略抛错）；按 M 或点击暂停面板的静音按钮切换静音，`state.muted` 同步变化并在任何界面弹出短提示 toast（文案含「静音」）；静音状态写入 `localStorage["tide-lamplighter-muted"]`（"1" / "0"），刷新后保持；静音时播放任何音效不报错；全部音效由 WebAudio 实时合成，不使用任何音频文件或外链。
  - 判定为「否」**：TLAudio 缺失或调用抛错；刷新后静音状态丢失；没有 toast 提示；引用外部音频。
- **验证方法**：复跑 `tests/e2e_playwright.py` 第 12 节（标题按 M → state.muted 为 true、toast 出现、localStorage 为 "1"；reload 后仍为 true；再按 M 恢复并写 "0"）；selfcheck 第 4 节核对 audio.js 的接口与无外部资源。
- **证据索引**：e2e 第 12 节；selfcheck 第 4 节；`game/src/audio.js`。

### Q11 移动端触控与响应式

- **分组**：视觉 / 功能 / 定量
- **判定口径**
  - 判定为「是」：390×844 触屏视口下 `#touch` 可见，含「◀」「▶」「暂停」「提灯」四个按钮，每个渲染高度 ≥ 44px 且可点按；按住「提灯」等价于按住空格（在标题等同确认默认项「开始巡灯」直接进入第一关，在关卡中按住为起跳 / 滑翔），按住「暂停」等价于 Esc，按住「▶ / ◀」等价于 → / ←（角色向右 / 向左移动）；canvas 等比缩放且显示宽度不超过视口（390 宽下为 372×211，比例 960:544）；页面 `scrollWidth` 等于 390，无横向滚动；桌面 1440×900 下 `#touch` 不可见；键盘提示与版权小字完整可读。
  - 判定为「否」**：手机看不到触摸按钮或任一按钮 < 44px；按了没有效果；页面横向滚动或画布溢出；桌面端也显示触摸按钮。
- **验证方法**：复跑 `tests/e2e_playwright.py` 第 13 节（390×844、dsf = 2、触屏上下文：量 #touch 与四个按钮尺寸；点标题「开始巡灯」直接进入第一关；在关卡中按住「▶」0.42 秒核对 x 增大 ≥ 40px；点「提灯」核对起跳；点「暂停」→ pause，点「继续巡灯」→ play，再点「暂停」后点「返回选关」→ select；量 canvas 尺寸与 scrollWidth）；对照截图 14–16；selfcheck 第 5 节核对 CSS 的 `(hover: none) and (pointer: coarse), (max-width: 760px)` 媒体查询与 #touch 规则。
- **证据索引**：e2e 第 13 节；selfcheck 第 5 节；截图 14-mobile-title、15-mobile-play、16-mobile-pause。

### Q12 可访问性与键盘全流程

- **分组**：工程 / 功能
- **判定口径**
  - 判定为「是」**：canvas 元素带非空 `aria-label` 与 `tabindex="0"`；四个触摸按钮都带 `aria-label`（或等价的可见文本）；只用键盘即可完成全流程：「标题（↑ ↓ / W S 选光标，Enter / 空格确认：默认「开始巡灯」或按数字 1–3 直接进关；或选「选择关卡」进选关，选关里 ← → 后 Enter / 空格或数字 1–3 进入，Esc / Q 回标题）→ 游玩（方向键或 AD 移动，空格 / W / ↑ 跳跃与滑翔，Esc / P 暂停，M 静音）→ 暂停面板（Esc / P / Enter 继续，R 重来，Q 回选关）→ 抵达灯塔之门结算（Enter / 空格进入下一关或回选关，R 重来，Esc / Q 回选关）」；页面有可见的键盘操作说明文字；所有按键操作不产生 console error / pageerror；界面文字与底色清晰可读。
  - 判定为「否」**：键盘无法到达某一界面；缺少 aria-label 或 tabindex；按键触发脚本报错；无键盘说明文字。
- **验证方法**：复跑 `tests/e2e_playwright.py` 第 2 节（键盘 Enter 进第一关、暂停 Q 回选关、← → 切换、Esc 回标题、点「选择关卡」、选关按 1 进关）与第 12 节（暂停后 Q 回选关、结算后 Enter）；`tests/pilot.js` 调用的驱动全程只用键盘事件语义的 press / release / releaseAll；selfcheck 第 5 节核对 index.html 的 aria-label、tabindex、#touch 按钮。
- **证据索引**：e2e 第 2、12 节；pilot 输出；selfcheck 第 5 节。

### Q13 数据同源、零外链与工程交付

- **分组**：工程 / 定量
- **判定口径**
  - 判定为「是」：`assets/levels.json` 与 `game/src/levels.js` 的 `TILE` 与 `WORLDS` 深比较完全相等，levels.js 以 `window.TL_DATA` 暴露；三关关键数据与 brief 一致（ember-shore：58 列、parTime 55、萤贝 14、油壶 2、碎木台 2、浮标 1、存档点 1、敌人 2；wreck-bay：68 / 85 / 20 / 4 / 3 / 4 / 2 / 4，风带 2 条；eye-of-tide：58 / 95 / 9 / 5 / 2 / 2 / 0 / 2，风带 1 条，surge {triggerX 6.2, rate 0.30, maxBase 6.2, period 3.4}）；三关 start 与 goal 下方都有实心块支撑，shells / oilJars 不落在实心块内部；游戏代码与页面中无 http(s) / ftp 外链，无 fetch / XMLHttpRequest / WebSocket / sendBeacon / importScripts / EventSource，无 @import / @font-face、无位图或字体文件、无内联 `style="…"` 属性、无凭证字样；题包具备 brief / assets / game / rubric 四部分及 README、SOURCES、LICENSE（代码 MIT + 文档美术 CC-BY-4.0，明确覆盖 AI 训练、评测与改写）、VERIFICATION、DIFFERENTIATION、game/README、assets/design-notes.md 与两份自包含 SVG；SOURCES 逐项列出原创来源。
  - 判定为「否」**：数据不同源；任一外链或网络 API；缺文档、缺许可或不覆盖训练 / 改写授权。
- **验证方法**：复跑 `node tests/selfcheck.mjs` 第 1、3、4、5、6 节；复跑 `tests/e2e_playwright.py` 第 14 节（全部请求均为本机 127.0.0.1）。
- **证据索引**：selfcheck 第 1、3、4、5、6 节；e2e 第 14 节；`SOURCES.md`、`LICENSE`、`VERIFICATION.md`。

### Q14 自动化验收与可复跑

- **分组**：工程
- **判定口径**
  - 判定为「是」**：在干净环境按 README 可复跑三道脚本——(1) `node tests/selfcheck.mjs` 末行输出「==== 自检结果：N / N 项通过 ====」，退出码 0，N 与 VERIFICATION.md 记录一致；(2) `python -X utf8 tests/e2e_playwright.py` 末行输出「==== 结果：M / M 项通过 ====」，退出码 0，并重新生成 `game/screenshots/` 下全部实机截图（每张 > 8KB 的有效 PNG）；(3) `node tests/pilot.js`（Node 入口，调用同目录 `pilot_driver.py`）仅通过 TL_DEBUG 的 state 与 press / release / releaseAll 按键接口在真实步进下操控角色打过第三关（游戏内用时 ≤ 120 秒、阵亡 ≤ 10 次），末行输出含 `"ok": true` 的 JSON；`window.TL_DEBUG` 提供 cfg、state、startLevel、teleport、press、release、releaseAll、groundAt、click 九个接口；VERIFICATION.md 记录本机实测数字、对应 commit 哈希与未测项。
  - 判定为「否」**：任一脚本无法运行或有失败项；pilot 不靠按键通关（例如直接 teleport 到终点）；TL_DEBUG 缺接口；文档数字与实测不符。
- **验证方法**：在题包根目录依次运行 `node tests/selfcheck.mjs`、`python -X utf8 tests/e2e_playwright.py`、`node tests/pilot.js`（第三个脚本按候选顺序查找本机 Python 3：环境变量 PILOT_PYTHON → 本机已知环境 → python3 → python，再调用 `tests/pilot_driver.py`；驱动自行启动 127.0.0.1 静态服务与无头 Chrome / Edge，依次尝试 channel=chrome / msedge / 自带内核，不联网，也不复用其它浏览器实例）；对照 `VERIFICATION.md`。
- **证据索引**：三道脚本的末行输出；`VERIFICATION.md`（环境、逐节结果、pilot JSON、commit 对应与未测项）；selfcheck 第 7 节汇总。

## 2. 不计入扣分的实现自由

- 颜色、字体、文案措辞、音效音色、粒子样式、关卡美术细节、UI 排版的微调，只要与 brief 的数值、结构与可访问性要求不冲突，均视为合格实现。
- HUD 各元素的具体位置与字号可调整；关卡名、副标题、提示语的标点与断行可调整。
- 关卡内部装饰（星空、浪花、萤火粒子）与附加的音效种类可增减。
- 允许在 CFG 之外增加纯装饰性常量；但 CFG 的 24 个键名与数值不得更改。

## 3. 常见「否」的误判提示

- **不要**把「用 TL_DEBUG 传送角色做测试」误判为作弊：e2e 用传送来高效覆盖边界；但 `tests/pilot.js` 必须只用按键接口真实通关，二者不同。
- **不要**要求滑翔时灯油匀速耗到 0：brief 规定油量 < 12 即自动收灯，因此滑翔结束时 oil 停在 0–12 之间是正常现象。
- **不要**把「第三关没有存档点、阵亡回起点」当作缺陷：这是 R5 / R10 / R11 的明确要求。
- **不要**把「站上碎木台 0.55 秒后塌落」误判为「平台 bug」：塌落前有抖动与提示音，2.4 秒后复原。
- **不要**在未越过 triggerX 的第三关起点等待大潮：大潮只在玩家越过潮汐石碑后才启动。
- **不要**把 `state.clear.rank` 为 B 或 A 当作失败：直接传送到终点（不收集萤贝）本来就拿不到 S。
- **不要**要求截图逐像素一致：截图由 e2e 重新生成，动画粒子与时间显示会有细微差别，只核对数量、大小与内容类别。
