# 潮汐大道 · 信号交叉口车流仿真台

云栖市市政交通研究所（虚构）为虚构路口「潮汐大道 × 月湾路」做的网页版**交通流物理仿真**评审演示：
四进口道各 2 条直行车道、两相位信号（NS / EW，绿 → 黄 → 全红）、IDM 跟驰 + 红灯停止线约束、黄灯两难区判定、
确定性到达表、排队 / 延误 / 服务水平统计、3 场景 × 3 配时方案即时对比、Canvas 2D 俯视图 + 时序图、可拖动时间轴、车辆检视与全套键盘操作。
**所有物理量都是虚拟仿真时间 t 的确定性纯函数**，可逐项复算。全部数据虚构，不含真实生产数据。

---

## 1. 目录清单（30 个文件）

```
tideway-traffic-signal-lab/
├── brief.md                      原始需求：两轮（第一轮 R1–R6 立项，第二轮 R7–R12 评审改版）
├── rubric.md                     验收 rubric：恰好 14 条（视觉 V1–V4 + 功能 F1–F6 + 定量 Q1–Q4）
├── README.md                     本文件
├── SOURCES.md                    素材来源与授权逐项说明
├── LICENSE                       双授权：代码 MIT + 文档素材 CC-BY-4.0（覆盖 AI 训练与评测、允许改写）
├── DIFFERENTIATION.md            去重与差异化说明
├── VERIFICATION.md               复跑方法、最近一次实测结果、未能自动验证项
├── verify.mjs                    自检脚本（Node 直接跑，末行 CHECK n/n PASS）
├── tests/
│   └── e2e_cdp.mjs               零依赖端到端脚本（本机无头 Chrome + 内置 WebSocket，末行 E2E n/n PASS）
├── screenshots/                  8 张归档 PNG（1440 初始 / t=125 s / t=300 s / noon × mainNS t=320 s / 时序图 + 对照表 + 车辆检视 / 帮助弹窗 / 390 全页 / reduced-motion）
├── assets/
│   ├── scenarios.json            恰好 3 个场景：morning / noon / evening（到达率、seed、tEnd=600）
│   ├── plans.json                恰好 3 套配时：balance / mainNS / shortCycle（均已配平周期）
│   ├── vehicles.json             车辆 / 道路 / IDM / 排队阈值 / 步长等参数
│   ├── rules.md                  全部复算公式 + 4 个手算样例 + 9 组指标表
│   ├── worked.json               可复算样例（IDM 9 / signalAt 12 / 到达表 / miniTrace 42 行 / 指标 9 / digest 9）
│   ├── design-tokens.json        23 色 + 字阶 + 间距 + 圆角 + 12 条对比度记录（全部 ≥ 4.5）
│   ├── design-spec.md            美术方向与视觉规格（1440 两栏 / 390 单列 / 无障碍 / reduced-motion）
│   ├── reference-board.svg       1440×900 美术方向板（自绘矢量）
│   └── logo.svg                  标识（潮汐波 + 三灯信号，自绘 path）
└── site/                         参考成品（纯静态，4 个文件）
    ├── index.html                页面结构（无外链、无内联 style、无 <style>）
    ├── styles.css                样式（1440 两栏 / 390 单列 / 焦点可见 / reduced-motion）
    ├── data.js                   内嵌 scenarios / plans / vehicles（与 assets/*.json 完全一致）
    └── app.js                    确定性仿真引擎（纯函数，可被 Node require）+ Canvas 2D 渲染与交互
```

共 **30 个文件**：根目录 8（brief / rubric / README / SOURCES / LICENSE / DIFFERENTIATION / VERIFICATION / verify.mjs）+ tests 1 + assets 9 + site 4 + screenshots 8。交付成品（`assets/` 与 `site/`）零位图；`screenshots/` 只是归档截图，不参与运行。

---

## 2. 运行方法（无需构建、无需服务器、无 npm）

1. **看成品**：直接双击 `site/index.html`（`file://` 即可运行；也可拖进任意现代浏览器）。
   - 打开后自动播放（4× 速度档），按 `Space` 暂停；拖动时间轴到任意时刻；点侧栏按钮切场景 / 方案 / 速度档；
     鼠标悬停或点击俯视图中的车辆检视；按 `H` 看帮助。
2. **跑自检**（Node 20+，零依赖）：

```bash
cd t14_trafficflow
node verify.mjs
```

3. **跑端到端**（Node 22+，需要本机 Chrome；可用 `CHROME_PATH` 覆盖浏览器路径）：

```bash
cd t14_trafficflow
node tests/e2e_cdp.mjs
```

4. **单独复算某一项**（示例）：

```bash
node -e "const e=require('./site/app.js');const fs=require('fs');const D={scenarios:JSON.parse(fs.readFileSync('assets/scenarios.json','utf8')).scenarios,plans:JSON.parse(fs.readFileSync('assets/plans.json','utf8')).plans,vehicles:JSON.parse(fs.readFileSync('assets/vehicles.json','utf8'))};console.log(e.simulate('morning','balance',D));console.log(e.signalAt(D.plans[0],50));"
```

---

## 3. 自检结果

| 命令 | 末行结果 | 说明 |
| --- | --- | --- |
| `node verify.mjs` | `CHECK 143/143 PASS` | 退出码 0；覆盖文件齐备、rubric 14 条、brief R1–R12、场景 / 方案 / 车辆参数、worked.json 全量复算（general 1e-4 / IDM 1e-3 / 位置 1e-3）、digest 确定性、data.js 与 assets 全等、site 静态扫描 15 类禁止项、无位图、对比度 ≥ 6 条且 ≥ 4.5、禁用词扫描、README / LICENSE / SOURCES 要求 |
| `node tests/e2e_cdp.mjs` | `E2E 83/83 PASS` | 退出码 0；无头 Chrome 1440×1000 → 390×844，覆盖 canvas 像素非单色与播放后变化、初始读数、播放 / 暂停 / 重置、速度档、scrub 与 `advanceTo` 对齐、真实拖动滑杆、三场景切换、三方案切换（指标不同）、键盘 Space / 1–3 / Q W E / R / ← → / H / Esc、车辆悬停 / 点击 / 移出 / Tab 聚焦方向键切换、帮助弹窗与焦点归还、1440 两栏、390 无横向溢出且按钮 ≥ 44 px、reduced-motion 不自动播放但可拖时间轴与步进、console error 0、无外部网络请求 |

复核锚点（与 `assets/rules.md` 第 9 节、`rubric.md` Q1–Q4 一致）：

- IDM：自由流 `v=10 → 1.0982`；跟驰 `v=12, vLead=8, gap=20 → −2.7662`；红灯 `v=10, p=30 → −1.9645`。
- `signalAt(balance, 50) → {EW, green, 26}`；`signalAt(shortCycle, 0) → {EW, green, 1}`。
- 9 组指标（t = 600 s）：morning balance `407 / 2442 vph / 14.494 s / avgQueue 5.528 / maxQ 23 / B`，…，
  evening mainNS `382 / 2292 vph / 23.152 s / avgQueue 9.332 / maxQ 34 / C`（全表见 `rules.md` 与 `worked.json`）。
- `digest(morning × balance).checksum = 415180.2331`；两次独立运行逐位相同。

**Freecode 验收（2027-01-02）**：本机复跑 `node verify.mjs` 143/143、`node tests/e2e_cdp.mjs` 83/83；另写独立脚本（自写 IDM / signalAt / mulberry32 到达表，不调用 verify.mjs）复算 130 项——125 项逐位一致，5 项 checksum 恒等式差值 0.001–0.0033 为 4 位舍入误差（≤0.005 内成立）；无头 Chrome 真实渲染截 8 张图逐张人眼核验通过，归档在 `screenshots/`。详见 `VERIFICATION.md`。

---

## 4. 素材来源与授权

- **来源**：全部文件本次原创（详见 `SOURCES.md`）。IDM 公式、HCM 延误分级量级、WCAG 对比度公式、mulberry32 属公开知识，
  参数与数值为本项目自定；无任何外部素材、第三方库、外部字体、位图或现成数据集；主题 / 机构 / 地名 / 数值全部虚构。
- **授权**：代码（`site/*.js`、`*.html`、`*.css`、`verify.mjs`、`tests/e2e_cdp.mjs`）**MIT**；
  文档、数据、规则与 SVG 素材 **CC-BY-4.0**。两类授权均**明确覆盖 AI 模型训练与评测，并允许改写、加工、再分发与商用**
  （`LICENSE` 有专门条款）。署名：「云栖市市政交通研究所（虚构）· 潮汐大道题包」。

---

## 5. 已知限制与未覆盖范围（如实说明）

> 下列 1–3 项是 Capy 交付时自报的未覆盖范围；Freecode 验收时已补做「独立复算」与「真实渲染截图人眼核验」，其余仍成立的限制见 `VERIFICATION.md` 第 5 节。

1. **真实 GPU / 其它浏览器未验证**：端到端只在**本机无头 Chrome（`--headless=new`，`--disable-gpu`，软件光栅）**上跑过，
   未在 Firefox / Safari / 移动端真实浏览器、真实 GPU 或真实触屏上验证；`devicePixelRatio` 只通过 CDP 设备覆盖间接验证过 1 与 2。
2. **Canvas 视觉未被像素级比对**：e2e 只断言「采样颜色数 ≥ N」「播放前后签名不同」「暂停后签名冻结」，
   没有做截图比对；配色、灯头光晕、斑马线间距等视觉细节只能靠目视验收（本机无人工目视录像）。
3. **真实鼠标拖动只做了一个落点**：滑杆的真实拖动断言落在 240–420 s 区间；精确到 0.2 s 步长的对齐由「设置值 + 派发 input 事件」的方式验证。
4. **键盘事件通过 CDP 派发**：等价于真实按键但非物理键盘；输入法（IME）组合键、屏幕阅读器（NVDA / VoiceOver）实际播报未验证。
5. **仿真模型是评审演示级**：单向 2 车道、无转向 / 行人 / 公交站、两相位固定配时、无饱和流率与启动损失时间标定、
   无车头时距随机性（到达间隔是确定性指数分布抽样）；默认参数为常规量级，未做现场标定，数值不可用于真实路口设计。
6. **对照表口径**：三方案对照小表展示的是「完整 600 s 仿真结束」的指标，不是当前 `t` 的瞬时值；当前 `t` 的指标由读数区给出（页面已有提示文案）。
7. **未覆盖项**：`verify.mjs` 未校验 SVG 的视觉呈现（只校验结构）；`tests/e2e_cdp.mjs` 未覆盖「播到 600 s 自动停在末尾」的长时间等待路径
   （该路径由 `advanceTo` 与 `state.playing` 逻辑保证，未在 e2e 中断言）；未做性能基准（9 组 `simulate` 实测约 0.1 s，未设更严阈值）。
8. **数据是虚构的**：所有到达率、配时、延误与服务水平仅用于评审演示与练习，不代表任何真实路口。
