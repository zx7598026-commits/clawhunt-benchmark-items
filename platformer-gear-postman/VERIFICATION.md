# 验证方法与最近一次结果（VERIFICATION）

> 本文件记录**怎么复跑验证**、**每一项检查是什么**，以及**最近一次完整运行的真实输出摘要**。
> 运行日期：2026-12-29（UTC+8）。环境：Windows 11、Node v24、Python 3.11、本机 Chrome（headless，960×544，`--mute-audio`）、Playwright。

## 1. 三层验证

| 层 | 命令 | 需要什么 | 耗时 | 退出码 |
|---|---|---|---|---|
| L1 静态自检 | `node tests/selfcheck.mjs` | 仅 Node（零依赖、不联网） | 约 1 秒 | 0 = 全过，1 = 有失败项 |
| L2 浏览器端到端 | `python tests/e2e_playwright.py` | Python 3.9+、playwright、本机 Chrome/Edge、本地静态服务器（`python -m http.server 8791 --bind 127.0.0.1 --directory game`） | 约 1–3 分钟（含 Boss 战） | 0 = 39/39 全过 |
| L3 Boss 稳定性 | `python qa/boss_game.py 3 100000`（仅出题方仓库有，可选） | 同 L2 | 约 3–8 分钟 | 看输出 |

e2e 可选参数：`--url http://127.0.0.1:8791/index.html`、`--shots game/screenshots`、`--headed`。脚本会在 `game/screenshots/` 重写 01–15 号截图；16 号由 `python tests/demo_state.py` 生成。Windows 下若控制台中文乱码，用 `cmd /c "set PYTHONUTF8=1&& python tests\\e2e_playwright.py > e2e.log 2>&1"`。

## 2. 最近一次结果摘要

### 2.1 L1 自检 `node tests/selfcheck.mjs`

**结果：全部通过（退出码 0）。** 共 7 节、84 项断言（84 / 84 通过）：

1. 四部分交付 20 个文件齐全、截图 ≥ 10 张且均为有效 PNG（> 8KB）。
2. 纯静态零依赖：无外链、无 `@import`/网络字体、无 `fetch`/XHR/`import`/`module`/WebSocket、3 个经典脚本顺序加载、无凭证字样、`node --check` 三个 JS 通过。
3. 关卡数据同源：`assets/levels.json` 与 `game/src/levels.js` 逐字段深比较一致；三关 id、齿轮 16/22/12、达标 60/95/90、Boss 配置 `hp=6, triggerX=21`。
4. 关键数值：CFG 21 项 + `BOSS_DIVE_SPEED [430,520]` / `BOSS_DIVE_TIME 0.55` / `BOSS_HOVER_TIME [1.15,0.8]`、`STORE_KEY="gear-postman-best-v1"`、`STEP=1/120`、AudioContext 且无音频文件后缀。
5. 编号闭合：brief 与 game/README 均覆盖 R1–R20；rubric 恰为 Q1–Q14、brief 引用全部 Q、每行含类别与是/否、三类各 ≥ 2 条。
6. SVG 素材自包含：xmlns / viewBox / 闭合 / 无外链；`<g>`、`<text>` 成对。
7. 来源与授权：LICENSE 含 MIT 与 CC-BY-4.0；SOURCES 关键词齐全；VERIFICATION 可复跑。

### 2.2 L2 端到端 `python tests/e2e_playwright.py`

**结果：39 / 39 项通过（全部 PASS，0 FAIL，退出码 0）。** 分组与实测值：

| 节 | 检查项摘要 | 实测值 |
|---|---|---|
| 1. 标题与资源 | 标题画面就绪；无控制台错误 / 404 | scene=title |
| 2. 第一关 | Enter 进第一关；按住 → 奔跑；从下方跳上第一块浮空平台并踩稳；收齐平台上方 2 枚齿轮；不输入时稳稳站立 | x=139；落点 x=245、脚底 feet=384；齿轮 2 枚；x=250 不动 |
| 3. 二段跳与冲刺 | 回到地面；单跳高度；二段跳更高且用满 2 段；冲刺速度 / 无敌 / 冷却 / 位移 | 单跳 **116px / 1 段**；二段跳 **207px / 2 段**；冲刺 **maxVx=640、dx=138px、冷却剩余 0.33s**、观察到无敌帧 |
| 4. 尖刺与重生 | 掉入缺口死亡并计数；起点重生并短暂无敌 | deaths=1；x=70、invincible=1.24 |
| 5. 暂停与鼠标 | Esc 暂停；Esc 继续；暂停中 Q 返回选关；鼠标点第 1 关卡片进入 | play → pause → play → select → play/0 |
| 6. 第一关结算与下一关 | 到达终点触发结算；写入 localStorage（bell-street）；Enter 进第二关；第二关可玩；第二关结算；写入 localStorage（clockwork-factory）；Esc 回选关 | scene=clear；记录 `{time:0.58, gears:0, rank:"A", deaths:0}`（测试定位通关耗时）；play/1、x=335；`{time:1.87, gears:0, rank:"B", deaths:1}`；select |
| 7. 第三关 Boss | 鼠标点第 3 关；越过 triggerX 苏醒；未击败时站上终点不通关（终点锁）；机器人真实按键击败（经历第二阶段）；击败后到达终点通关；三关记录均已保存；Esc 回选关；桌面端全程 0 报错 / 0 404 | hp=6、phase=1；终点锁 scene=play；**尝试 14 次 / 命中 5 次 / 被击倒 0 次 / 用时 38s**；三关记录齐全 |
| 8. 刷新后保留 | 刷新后从标题用键盘进入选关；最佳记录仍在 | bell-street=A、clockwork-factory=B、clocktower-heart=A |
| 9. 手机视口 390×844 | 无横向滚动；触摸面板显示；触摸「开始投递」进第一关；触摸按键可移动并跳跃；无脚本错误 | overflow=0px；#touch flex；play；x=333、deaths=0 |

### 2.3 L3 Boss 机器人稳定性（三次独立试跑，只注入真实按键）

| 试跑 | 结果 | 用时 | 阵亡 | 起跳次数 |
|---|---|---|---|---|
| 1 | boss-down | 45.1s | 3 | 17 |
| 2 | boss-down | 75.2s | 6 | 32 |
| 3 | boss-down | 42.4s | 3 | 19 |

均满足 R16「120s 内、≤ 10 次阵亡击败 Boss」。e2e 内的那一次为 38s / 0 阵亡 / 14 次起跳。

## 3. 逐条 rubric 的证据索引

| rubric | 主要证据 |
|---|---|
| Q1 | 截图 01、02、06、07；自检 §2；e2e §1、§9 |
| Q2 | 截图 05、08、09、16；线框 `assets/wireframes.svg`；e2e §8 |
| Q3 | 截图 14、15；e2e §9（overflow=0px、#touch flex、触摸可玩） |
| Q4 | 截图 04、10、11、12；e2e §5、§6、§7；`drawToast` 手动按 M |
| Q5 | e2e §2、§5、§6、§7、§8、§9 |
| Q6 | 自检 §4；e2e §3（单跳 116 / 二段跳 207 / 2 段） |
| Q7 | e2e §3（maxVx=640、无敌帧、冷却、dx=138）；e2e §7（Boss 仅冲刺/踩头可伤） |
| Q8 | e2e §2（单向平台落点与齿轮）、§4（尖刺）、§6（终点） |
| Q9 | e2e §4（deaths=1、重生 x=70、inv=1.24）；自检 §4 |
| Q10 | 手动（第一关教学敌人）；`updateEnemies`；自检 §4（STOMP_BOUNCE 430） |
| Q11 | e2e §7（苏醒、终点锁、机器人击败 38s、通关）；截图 08、09、10；L3 三次试跑 |
| Q12 | 自检 §3、§4 |
| Q13 | e2e §3 实测值 |
| Q14 | 自检 §2、§4、§7；e2e 全程 0 错 / 0 404；e2e §6、§8（localStorage）；e2e §7 与 L3；`audio.js` |

## 4. 本机无法自动验证、需人工确认的项

- 真实手机（iOS Safari / Android Chrome）上的触摸手感与 WebAudio 实际发声——e2e 用桌面 Chrome 的 390×844 触摸视口模拟，并用 `--mute-audio` 跑全程，只能证明“静音环境不报错”，不能证明音色听感。
- Firefox / Safari 桌面端表现——代码只用标准 Canvas 2D、Pointer Events、WebAudio 与 `localStorage`（全部有 try/catch），但本次只在 Chromium 上实测。
- 截图 12、13、13b 中前两关的用时是测试用 `teleport` 定位造成的测试耗时（00:00.58 / 00:01.86），正常记录样式见 16。

## 5. 复跑记录（模板）

```text
日期：
Node / Python / Chrome 版本：
node tests/selfcheck.mjs            → 退出码 ___，通过 ___ / ___ 项
python tests/e2e_playwright.py      → 退出码 ___，通过 ___ / 39 项；Boss：用时 ___s、阵亡 ___、起跳 ___
python tests/demo_state.py          → 生成 game/screenshots/16-select-demo.png
```
