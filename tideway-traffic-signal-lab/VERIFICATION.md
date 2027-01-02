# VERIFICATION · 潮汐大道 · 信号交叉口车流仿真台

本题包由 Capy（任务 14）产出初稿 20 个文件，Freecode 做 Full 验收：本机复跑自检与端到端、另写独立脚本复算核心数值、无头 Chrome 真实渲染截图并人眼核验，随后补齐 `DIFFERENTIATION.md` / `VERIFICATION.md` / `screenshots/`，并把 `verify.mjs` 的位图扫描范围收窄到 `assets/` 与 `site/`（归档截图放在题包根 `screenshots/`）。以下全部为 2027-01-02 在 Windows + Node v24.16.0 + Chrome 无头（`--headless=new`，软件光栅）下的真实运行结果。

## 1. 复跑方法

在 `tideway-traffic-signal-lab/` 目录下：

    node verify.mjs               # 零依赖自检，末行 CHECK 143/143 PASS，退出码 0
    node tests/e2e_cdp.mjs        # 无头 Chrome 真实交互端到端，末行 E2E 83/83 PASS，退出码 0

参考成品可直接用浏览器打开 `site/index.html`（`file://` 即可，无需服务器）。e2e 需要 Node 22+（内置 WebSocket）与本机 Chrome（默认 `C:/Program Files/Google/Chrome/Application/chrome.exe`，可用环境变量 `CHROME_PATH` 覆盖），不需要 Playwright 或任何 npm 包。

## 2. 最近一次实测结果

| 检查 | 方式 | 结果 |
| --- | --- | --- |
| 零依赖自检 | `node verify.mjs`（题包根目录） | **143 / 143 PASS**：文件齐备、rubric 恰 14 条（V1–V4 / F1–F6 / Q1–Q4）、brief R1–R12 恰 12 条、场景 / 方案 / 车辆参数、`worked.json` 全量复算（IDM 9、signalAt 12、到达表、miniTrace、9 组指标、9 个 digest，容差 general 1e-4 / IDM 1e-3 / 位置 1e-3）、digest 确定性、`data.js` 与 `assets/*.json` 全等、site 静态扫描 15 类禁止项、`assets/` 与 `site/` 无位图、对比度、禁用词扫描、README / LICENSE / SOURCES 要求 |
| 独立复算 | Freecode 另写脚本（不调用 `verify.mjs`，自写 IDM / signalAt / mulberry32 到达表） | **130 项检查，125 项逐位一致；5 项 checksum 恒等式差值 0.001–0.0033（相对 37–42 万为 4 位舍入误差，≤0.005 容差内成立）**：IDM 9 条最大误差 4.7e-5；signalAt 12 条相位 / 灯色 / 剩余秒数全等；morning 到达数 N 158 / S 135 / E 65 / W 64 与首 12 条到达（首车 t=1.157 s，lane 1，N1）全等；9 组 600 s 指标（passed / throughputVph / avgDelay / avgQueue / maxQueue / los）与 digest 逐字段一致；`createSim + advanceTo` 与 `simulate()` 包装函数结果一致；morning × balance 两次独立运行 digest 逐位相同；9 组仿真合计 137 ms；`data.js` 键为 scenarios / plans / vehicles 且与 assets 全等；site 4 文件 × 16 类静态扫描 0 命中；`assets/`、`site/` 无位图；全包禁用词 0 命中 |
| 浏览器端到端 | `node tests/e2e_cdp.mjs`（本机无头 Chrome） | **83 / 83 PASS**：桌面 1440×1000 交互 70 项 + 手机 390×844 单列 3 项 + reduced-motion 7 项 + 全局 3 项（console error 0、外链请求 0、本地资源 4 个），详见 2.1 |
| 真实渲染人眼核验 | 无头 Chrome CDP 截 8 张图，逐张目视（`screenshots/shot-01…08`） | **通过**：俯视图完整可读、信号灯头 / 刹车灯 / 排队条 / 进口道标签齐备，时序图双折线 + 当前时刻竖线正确，三方案对照表 3 行且当前方案高亮，车辆检视卡数值随选中车变化，帮助弹窗与焦点正常，390 单列无溢出，reduced-motion 给说明且不自动播放；未发现需要返工的缺陷，详见第 4 节 |
| 复核锚点 | 与 `assets/rules.md`、`rubric.md` Q1–Q4 一致 | IDM 自由流 `v=10 → 1.0982`；跟驰 `v=12, vLead=8, gap=20 → −2.7662`；红灯 `v=10, p=30 → −1.9645`；`signalAt(balance, 50) → {EW, green, 26}`；morning × balance 407 辆 / 2442 vph / 14.494 s / avgQueue 5.528 / maxQ 23 / LOS B；evening × mainNS 382 辆 / 2292 vph / 23.152 s / avgQueue 9.332 / maxQ 34 / LOS C；morning × balance checksum 415180.2331 |

### 2.1 e2e 覆盖内容（83 项）

- **桌面 1440×1000（70 项）**：标题；主画布 `#topview` 为 960×640 × dpr 的 Canvas 2D、第二画布 `#chart` 960×200；载入后自动播放；主画布采样颜色 43 种、时序图 14 种（非单色）；初始时间 `00:00 / 10:00`、通过量 0、平均延误 0.0 s、四向排队全 0、LOS A、相位 NS / green 剩余 36.0 s；对照表 3 行且含 morning × balance 预期值；播放推进、播放后像素签名改变、再次点击暂停后时刻与像素均冻结；速度档 1× 与 32× 的 aria-pressed 与推进倍率；scrub 到 120 s 的通过量 66、平均延误 8.4 s、四向排队、LOS A 与 `advanceTo` 一致，scrub 回 0 归零；**真实拖动滑杆**落在 240–420 s（t=361.4，通过量 245 与 advanceTo 一致）；三场景按钮与键盘 1 / 2 / 3（对照表通行量 407 / 370 / 371）；三方案按钮与键盘 Q / W / E（t=300 通过量 balance 206、mainNS 195、shortCycle 204）；键盘 R、→ / ← 步进 ±1 s、Space 播放 / 暂停；车辆检视：悬停出卡（N22，approach / lane / speed 与引擎一致）、移出取消、点击保持、点空白取消、Tab 聚焦显示首车、→ / ← 切换、失焦回空态；帮助弹窗 H 打开（role=dialog aria-modal）、焦点入弹窗、Esc 关闭并归还按钮焦点、按钮开关；1440 两栏（侧栏 360 px）无横向溢出；全程 console error / pageerror 0、外部请求 0、本地资源覆盖 index.html / styles.css / data.js / app.js。
- **手机 390×844 DPR 2（3 项）**：`scrollWidth=390 / 390` 无横向溢出；侧栏在画布下方（单列）；13 个可见按钮高度最小 44.0 px。
- **prefers-reduced-motion: reduce（7 项）**：页面识别该偏好；不自动播放（t 保持 0）；播放按钮禁用并给出说明；仍可拖时间轴到 60 s（读数 22 与 advanceTo 一致）；仍可用 → 步进到 61 s；仍可切场景到 noon。
- **全局（3 项）**：console error / pageerror = 0；外部请求 0；本地资源覆盖 index.html / styles.css / data.js / app.js。

## 3. Freecode 验收时对题包做的改动

1. **`verify.mjs` 位图扫描收窄到交付目录**：原第 13 节对题包根递归扫描全部位图文件，归档截图放进 `screenshots/` 后会误报；改为只扫描 `assets/` 与 `site/`（交付成品仍零位图），断言名「assets/ 与 site/ 下无位图文件」不变，其余断言未动。
2. **补齐仓库标准件**：新增 `DIFFERENTIATION.md`、`VERIFICATION.md`、`screenshots/`（8 张归档 PNG：1440 初始 / t=125 s / t=300 s / noon × mainNS t=320 s / 时序图 + 对照表 + 车辆检视 / 帮助弹窗 / 390 全页 / reduced-motion），并在 README 第 1 节目录清单同步文件数（28 个文件）。
3. 题包内容（brief / rubric / assets / site / tests）本身未发现需要修改的缺陷。

## 4. 人眼截图核验记录（screenshots/shot-01…08）

| 截图 | 观察点 | 结果 |
| --- | --- | --- |
| shot-01-1440-t0-morning-balance | 首屏 1440×900：topview 十字路口、四角灯头、进口道标签、侧栏相位 / 读数 / 三场景 / 三方案 | 布局两栏、无横向溢出（1440/1440）、对照表 3 行；启动后 t≈0.2 s 自动播放正常 |
| shot-02-1440-morning-balance-t125 | t=125 s（EW green 剩 31 s）：通过 73、平均延误 10.3 s、排队 N 0 · S 1 · E 0 · W 0、LOS B | 俯视图与侧栏相位 / 读数一致；东西向绿灯放行、南北停在停止线后；刹车灯红条可见 |
| shot-03-1440-morning-balance-t300 | t=300 s：通过 206、平均延误 14.3 s、排队 7（N 4 · S 3 · E 0 · W 0）、LOS B | 北进口 4 辆蓝色、南进口 3 辆青色在停止线后排队，排队条长度与读数一致 |
| shot-04-1440-noon-mainNS-t320 | 切 noon + mainNS：方案说明与对照表高亮「南北主路优先」行，场景 / 方案按钮 aria-pressed=true | 切换即时生效、时间归零后拖到 t=320 s 正常 |
| shot-05-1440-chart-compare-inspector | 时序图（蓝线排队、橙线平均延误、白色当前时刻竖线、mm:ss 横轴）、三方案对照表、车辆检视卡 | 双折线只画到当前 t=02:05 的竖线处（符合「从 0 重放」口径）；检视卡显示 W7 / 车道 1 / 5.18 m/s / 1.33 m/s² / 35.3 s |
| shot-06-1440-help-modal | 帮助弹窗（遮罩、操作说明 8 条、关闭按钮） | 文案完整、居中对齐、背景变暗正常 |
| shot-07-mobile-390-full | 390×844 DPR 2 全页：单列排布、topview 缩至屏宽、时间轴与速度档、侧栏卡片、对照表、页脚 | `scrollWidth=390 / 390`、13 个可见按钮最小 44 px；无重叠或截断 |
| shot-08-1440-reduced-motion | reduced-motion 首屏 | 播放按钮禁用、显示说明「已按系统减少动态效果偏好停用自动播放…」、t 保持 00:00 |

## 5. 未能自动验证项与已知限制

1. **浏览器与设备**：e2e 只在本机无头 Chrome（软件光栅）上跑过；未验证 Firefox / Safari / 真实 GPU / 真实触屏 / 输入法组合键；屏幕阅读器实际播报未验证（只能确认 aria 属性与焦点行为）。
2. **Canvas 视觉**：e2e 只做像素采样断言（颜色数、播放前后签名变化、暂停冻结），没有截图级回归比对；视觉正确性由第 4 节人眼核验保证。
3. **长路径**：「播到 600 s 自动停在末尾」未在 e2e 中做 600 s 实时等待断言（由 `advanceTo` 与 `state.playing` 逻辑保证）；滑杆真实拖动只验证了一个落点（240–420 s 区间），0.2 s 级对齐由脚本设值 + input 事件验证。
4. **性能**：9 组完整 600 s 仿真在 Node 上合计约 137 ms，未设更严的性能基准阈值。
5. **模型定位**：评审演示级微观模型——单向 2 车道、无转向 / 行人 / 公交站、两相位固定配时、到达间隔为确定性指数分布抽样、参数未做现场标定；全部数据虚构，不可用于真实路口设计。
6. **反直觉结果**：morning 场景下 mainNS 总平均延误 15.0 s 略高于 balance 14.5 s（长周期拉长东西支路红灯等待），为模型与到达表的真实输出，已如实写入 `assets/rules.md` 与 `rubric.md` Q3。
