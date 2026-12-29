# 潮汐提灯人 · Tide Lamplighter（参考成品说明）

打开 `index.html` 即可游玩：直接双击（file://）或用任意静态服务器托管本目录。零构建、零依赖、零联网。

## 操作

| 操作 | 键盘 | 触摸（窄屏 ≤ 760px 或粗指针触屏设备） |
|---|---|---|
| 移动 | ← → 或 A D | ◀ / ▶ 按钮 |
| 跳跃（按住跳得更高） | 空格 / W / ↑ | 「提灯」按钮 |
| 提灯滑翔（空中下落时按住） | 按住空格 / W / ↑ | 按住「提灯」按钮 |
| 暂停 | Esc 或 P | 「暂停」按钮 |
| 静音 | M（任何界面） | 暂停面板里的「静音」 |
| 返回上一层 | Q（暂停时回选关；选关时回标题）；Esc 在选关回标题、在暂停时继续 | 暂停面板里的「返回选关」 |
| 标题菜单 | ↑ ↓ / W S 移动光标 · Enter / 空格确认（默认「开始巡灯」直接进第一关；「选择关卡」进选关；「音效：开 / 关」切换静音）；数字 1 / 2 / 3 直接进关；也可点击按钮 | 点按钮（或点触摸「提灯」= 空格，等同确认当前项） |
| 选关 | ← → 选择后按 Enter / 空格；或数字 1 / 2 / 3 直接进关；Esc / Q 返回标题；也可鼠标点击卡片直接进关 | 点卡片 |

流程：标题（三项菜单：「开始巡灯」/「选择关卡」/「音效：开·关」，默认选中第一项）→ Enter / 空格 / 点击「开始巡灯」或数字 1–3 → 直接进入对应关卡；点击「选择关卡」（或 ↓ / S 移动光标后按 Enter）→ 选关 → 进关（开局关卡横幅共 2.4 秒：淡入 0.35 秒、停留约 1.55 秒、淡出 0.5 秒，不阻塞操作）→ 抵达「灯塔之门」→ 结算（S / A / B / C；Enter / 空格：下一关，末关回选关；R：重来；Esc / Q：返回选关）。

## 核心规则速查

- 手感参数见 `game.js` 的 `CFG` 与 `brief.md` 1.2 表（RUN 250、JUMP_V 670、GRAVITY 2000、GLIDE_FALL 150、OIL_DRAIN 20、OIL_REFILL 45、OIL_MIN 12、OIL_JAR 45、STOMP_BOUNCE 420、CRUMBLE_DELAY 0.55、CRUMBLE_RESPAWN 2.4 等 24 项）。
- 满跳约 112px（能上 3 格，上不了 4 格）；短按提前松开上限高度约十几像素。
- 提灯滑翔：下落中按住跳跃键；油 ≥ 12 才能展开；滑翔限速 150px/s、耗油 20/s；油 < 12 自动收灯；落地回油 45/s；灯油罐 +45。
- 灯笼蟹：只能从上往下踩头击败并反弹（vy = −420）；侧面或下方接触阵亡。
- 碎木台：踩上 0.55 秒后塌落，2.4 秒后复原；浮标随潮汐起伏且可站立。
- 风带：上升气流持续把角色向上加速（不按跳跃键也会被托起，松开跳跃键也不会把上升速度截断），上升速度上限 420px/s（WIND_UP_MAX）；逆风带是水平向左的加速度加轻微上托，按住方向键仍能前进。滑翔只在下落中（vy > 30）按住跳跃键时生效，与风带没有额外联动。
- 第三关：越过潮汐石碑（x ≥ 6.2 格）触发大潮，水位基准以 0.30 格/秒从 15.8 格涨到 6.2 格（32 秒到顶），潮汐周期变 3.4 秒；阵亡后大潮复位。
- 阵亡：落水或被蟹撞到 → 阵亡 +1，冻结 0.35 秒后在起点或最近存档点重生，灯油回满，1.25 秒无敌。
- 评级：用时比 ≤ 1 且阵亡 ≤ 1 得 2 分（≤ 1.35 得 1.1，≤ 1.8 得 0.5）；萤贝 100% 得 1.5 分（≥ 60% 得 0.8）；零阵亡得 0.5 分；总分 ≥ 3.4 S、≥ 2.4 A、≥ 1.4 B、其余 C。
- 存档：`localStorage["tide-lamplighter-best-v1"]` 按关 id 保存三项最优（最短用时及该次阵亡数 / 最多萤贝 / 最高评价）；静音状态存 `localStorage["tide-lamplighter-muted"]`。

## 文件

- `index.html`：画布 960×544、触摸按钮 #touch（四个按钮均带 aria-label）、键盘提示；按 levels.js → audio.js → game.js 顺序加载。
- `style.css`：深色舞台、画布等比缩放；媒体查询 `(hover: none) and (pointer: coarse), (max-width: 760px)` 命中时显示 #touch，按钮最小高度 44px。
- `src/levels.js`：`window.TL_DATA = { TILE: 32, WORLDS: [...] }`，与 `assets/levels.json` 同源。
- `src/audio.js`：`window.TLAudio = { unlock, play, toggleMute, isMuted }`，WebAudio 实时合成，无音频文件。
- `src/game.js`：固定步长 1/120s 物理、渲染、界面、输入与 `window.TL_DEBUG`。

## 调试接口 window.TL_DEBUG

| 接口 | 说明 |
|---|---|
| `cfg` | 只读的 CFG 参数对象 |
| `state()` | 当前状态：scene、levelIndex、menuIndex、muted、bestIds；关卡中另有 levelId、time、shellCount、shellTotal、deaths、oil、gliding、waterY、waterBase、surgeOn、player{x,y,vx,vy,onGround,invincible,respawnT,oil,gliding,riding}、crumble[]、buoys[]、shells[]、jarsLeft、enemies[]、respawn、goal、clear |
| `startLevel(i)` | 进入第 i 关（0/1/2） |
| `teleport(px, py)` | 把玩家传送到像素坐标（px 为水平中心，py 为脚底） |
| `press(code)` / `release(code)` / `releaseAll()` | 模拟键盘按下 / 松开（ArrowLeft、ArrowRight、Space、Escape、KeyQ、Enter 等） |
| `groundAt(px, py)` | 返回 y ≥ py − 2 的最近可站立平台顶面 y（像素）；已塌落的碎木台视为不存在；找不到返回 null（省略 py 时从最上方找起） |
| `click(x, y)` | 以画布逻辑坐标模拟点击（用于点卡片 / 按钮） |

## 备注

- 游戏不读取任何外部资源；页面无 console 报错。
- 首次按键或点击后才会创建 / 恢复 AudioContext（符合浏览器自动播放策略）。
- 画面与数值的权威定义在 `src/game.js` 的 CFG 与 `src/levels.js` 的 WORLDS；设计说明见 `../assets/design-notes.md`。
