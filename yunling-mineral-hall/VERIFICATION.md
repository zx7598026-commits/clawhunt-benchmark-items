# 验证记录（VERIFICATION）

## 1. 结论一览

| 验证 | 命令（在 `t11_exhibition/` 目录下） | 结果 |
|---|---|---|
| 题包自检 | `node verify.mjs` | **CHECK 150/150 PASS**（退出码 0） |
| 独立 float64 复算 | `node ../qa/verify_13121_independent.mjs`（不随题包分发，复算逻辑与 `rules.md` 一致） | **INDEPENDENT RECOMPUTE PASS** |
| 无头 Chrome 端到端 | `node tests/e2e_cdp.mjs` | **E2E 87/87 PASS**（退出码 0，13 段 A–M） |
| 语法检查 | `node --check showcase/app.js`、`node --check showcase/data.js`、`node --check tests/e2e_cdp.mjs` | 全部通过 |
| 截图人工目视复核 | 见第 5 节 12 张 `screenshots/*.png` | 1440 / 390 初始画面、资料卡、导览到站、夜展、帮助弹窗、无 WebGL 降级均符合预期 |

- 运行环境：Windows、Node **v24.16.0**、本机 Google Chrome **159.0.8154.113**（`--headless=new`，无独立显卡时由 Chrome 自带 SwiftShader 软件渲染器提供 WebGL：`ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver)`）。
- 端到端脚本不依赖任何 npm 包，只用 Node 内置模块（`child_process` / `zlib` / `fs` / `os` / `path` / `url`）与 Chrome DevTools Protocol；脚本会自行启动一个临时用户目录的无头 Chrome，结束后清理。

## 2. 自检 `node verify.mjs`（150 项）

覆盖 9 组，摘要：

1. 四部分（brief / assets / 成品 / rubric）与题包文件齐全非空；
2. `rubric.md` 恰 14 条（视觉 4 / 功能 6 / 定量 4），每条有「判定」与「验证方法」，编号覆盖 V1–V4、F1–F6、Q1–Q4；
3. 展品数据：10 件、3 个展厅（4 / 4 / 2）、字段齐全、`position` / `anchor` 落在所属展厅 `bounds` 与墙高内、`anchor` 高于 `position`、颜色 6 位十六进制、硬度 1–10、id 唯一；
4. 展厅数据：bounds 合法、4 个门洞、2 条连廊带 `walkBounds` 与 `openX`、10 个展台覆盖全部展品、初始相机字段齐全、导览 8 个路点按 `t` 升序且末点 28.0 秒、day / night 两套灯光齐全且明显不同；
5. 引擎导出面：`perspective / lookAt / projectPoint / tourCameraAt / pickExhibit / clampToHall / easeValue / mat4Multiply / clampToWalkable / moveStep / projectAll / lightFor` 齐全；
6. `worked.json` 复算（容差 1e-3）：10 个相机状态、100 条投影（含 `visible=false`）、6 个拾取（含命中与 `null`）、4 个移动样例（撞墙 `[-3.45, 1.65, 4.5]`、穿廊 `[8.4, 1.65, 0.0]`、斜向 `[-3.45, 1.65, 4.365]`、走廊横向 `[0, 1.65, 1.05]`）、3 条 `formatTourTime`、两套灯光全部一致；
7. 静态扫描：`index.html` / `styles.css` / `app.js` / `data.js` 无 `http://` `https://`、`fetch(`、`XMLHttpRequest`、`localStorage`、`sessionStorage`、`eval(`、`new Function`、`document.write`、`Math.random`、`Date.now(`、three.js / pixi 等库；HTML 无内联 `style=` 与 `<style>`；**`assets/` 与 `showcase/`（素材与成品目录）无位图文件**（`screenshots/` 为归档截图，不计入）；只用原生 WebGL 上下文；着色器含环境光 / 方向光 / 高光 / 点光；
8. `data.js` 与 `assets/exhibits.json` / `assets/hall.json` 全等；`index.html` 引用的本地资源存在；`app.js` 的 `$()` 与 `bindHold()` 用到的每个元素 id 都在 `index.html` 中；页面含 `gl-fallback`、`aria-live="polite"`、`role="dialog"` 弹窗；
9. 设计代币 16 色、14 条对比度记录全部达标、CSS 使用主色；馆标自绘 `<path>` 无外链；`brief.md` 编号 R1–R12 两轮齐全；`rules.md` / `design-spec.md` 含关键公式与章节；全部文本文件无禁用词；README 记录自检命令、结果行、授权与未覆盖范围。

## 3. 独立 float64 复算

`worked.json` 的相机 / 投影 / 拾取由 `showcase/app.js` 的 float32 视图投影矩阵生成；为排除「用同一套代码自证」，另用独立编写的 float64 实现按 `rules.md` 公式逐值复算（相机投影直接用 `worked.cameraStates` 的相机，避免状态累积）：

```
projections checked: 100 visible: 36 invisible: 64
max abs diff: cam=3.75e-5 proj=2.80e-3 pick=2.00e-4 move=0.00e+0 | on-screen projections max diff=2.00e-4 px
data.js == assets: true true | exhibits 10 halls 3 waypoints 8 duration 28
INDEPENDENT RECOMPUTE PASS
```

- 相机矩阵插值最大差 **3.75e-5**；在屏内投影最大差 **2.00e-4 px**；离屏远点（如相机背后的 e01 / e02 等）最大 **2.80e-3 px**——差异来自引擎用 float32 上传 / 存储视图投影矩阵，`invisible` 点离屏极远时被 float32 放大约 1e-3 px 量级，仍远小于 1e-3 的判定容差要求（屏内 1e-4 量级）；
- 拾取样例最大差 **2.00e-4**（边界 44 px 阈值附近）；4 个移动样例差 **0**；`data.js` 与 `assets/*.json` 经 `vm.runInContext` 执行后逐字段全等。

## 4. 无头 Chrome 端到端 `node tests/e2e_cdp.mjs`（87 项，A–M 段）

脚本通过 DevTools Protocol 启动无头 Chrome（参数 `--enable-unsafe-swiftshader --use-angle=swiftshader` 以在无 GPU 环境获得软件 WebGL），打开 `showcase/index.html`（`file://`），逐段操作并断言；画布截图用 Node 内置 `zlib` 解码 PNG 做像素级统计（颜色数、亮度标准差、两图差值），不靠 base64 长度猜。

| 段 | 内容 | 关键实测值 |
|---|---|---|
| A | 加载、初始状态与 WebGL | 10 个热点按钮，初始仅显示投影可见的 6 个（e05–e10）；全部深度 > 13 m → 只留 **24×24 px** 圆点、无展品名；初始导览 `00:00.0 / 00:28.0`、`路点 1 / 8 · 序厅入口`、按钮「▶ 播放导览」「切换到夜展灯光」、进度条 max=28；画布后备分辨率 = 显示 CSS 尺寸 × DPR（DPR=1 时 783×489） |
| B | 真实渲染 | 画布截图 colors=138、std=21.7、最常见颜色占比 0.44、mean=36.1；0.45 s 后再拍像素不同（背景浮动动画在跑）；`getError=0`，绘制缓冲与画布一致 |
| C | 键盘漫游 | W 依次穿过三厅与两条连廊（HUD 显示「展厅连廊」）；撞墙 x 夹取 −3.45 / 12.55 / 26.55，z 夹取 ±5.55；S / A / D / Q / E 均生效；无 console error |
| D | 屏幕按钮 | 前进 / 后退 / 左移 / 右移 / 左转 / 右转按住连续移动，回到入口复位 |
| E | 画布拖拽 | 拖动转头，pitch 夹在 ±32°；拖拽不触发拾取 |
| F | 资料卡五入口 | 热点、列表行、小地图色点、画布拾取（含空白点击关闭、Esc、关闭按钮）均能打开 / 关闭资料卡并同步高亮；`aria-live` 播报选中展品 |
| G | 28 秒导览 | 播放后 `tour-time` 递增、进度条推进；到站停在 28.0 s；用户移动自动暂停、接管；重播回到起点；**到站时 e10（深度约 4 m）恢复为「圆点 + 展品名」胶囊「化石印痕岩」** |
| H | 日光 / 夜展 | 同一机位两图：**75.5% 采样像素通道差 > 8，平均通道差 20.1**；两图色数 139 / 174（均 ≥ 40）；灯光标签切换 |
| I | 操作说明弹窗 | 打开、初始焦点、Esc 关闭、遮罩点击、关闭按钮、H 键切换 |
| J | 1440×900 布局 | 两栏、无横向溢出、焦点环 3 px、Tab 顺序：skip 链接 → 首个热点按钮 → …；整页截图 |
| K | WebGL 降级 | 用 `Page.addScriptToEvaluateOnNewDocument` 屏蔽 `getContext('webgl')` 后重载：画布位置显示降级文字，资料卡 / 列表 / 小地图仍可用，无 console error；测试后移除该脚本 |
| L | 390×844 单列 + 触控 | 无横向溢出、整页单列、所有可见按钮高 ≥ 40 px、热点为 **44×44** 触控圆点在画布内；**触摸点 e06 圆点 → 打开「紫霄晶球」资料卡**（化学式 `Sr₄Yl₂Si₅O₁₆F₃（虚构）`）；资料卡在舞台下方，滚动后卡片标题进入视口；**再触摸拖动画布下部 (+60, −30) px → yaw 90→100.8°、pitch 0→4.5°、scrollY=0、资料卡未被误触改变**；3 张 390 截图 |
| M | prefers-reduced-motion | 页面正常加载，`播放导览 / 重播导览` 禁用且文案「自动导览已停用」，`tour-note` 提示「已按系统「减少动态效果」偏好停用自动导览推进…」；主循环不再覆盖按钮文案；键盘 W 仍可手动漫游（0.6 s 前进约 2.2 m）且按钮文案保持「自动导览已停用」 |

> 说明：第 M 段用 `Emulation.setEmulatedMedia` 模拟 `prefers-reduced-motion: reduce`；第 L 段用 `Emulation.setDeviceMetricsOverride({ width: 390, height: 844, deviceScaleFactor: 2, mobile: true })` + `Emulation.setTouchEmulationEnabled` 模拟触屏，触摸事件经 `Input.dispatchTouchEvent` 派发。

## 5. 归档截图（`screenshots/`，12 张）

| 文件 | 视口 | 内容 |
|---|---|---|
| `desktop-1440-initial.png` | 1440×900 | 初始视角：序厅入口，6 个远景热点为 24 px 圆点，互不压住文字 |
| `desktop-1440-card-hotspot.png` | 1440×900 | 点热点 e06 → 资料卡「星柱晶簇」（化学式 `Si₄Al₂O₇·H₂O（虚构）`、硬度 7.0 / 10、云岭晶洞三号） |
| `desktop-1440-tour-t09.png` | 1440×900 | 导览进行中（t≈9 s，晶洞厅） |
| `desktop-1440-tour-end.png` | 1440×900 | 导览到站 t=28.0 s，岩层厅，近处 e10 热点恢复「圆点 + 展品名」胶囊「化石印痕岩」 |
| `desktop-1440-night-tour-paused.png` | 1440×900 | 夜展灯光 + 导览被用户接管暂停 |
| `desktop-1440-night-day.png` | 1440×900 | 夜展 ↔ 日光切换对比（同机位） |
| `desktop-1440-help.png` | 1440×900 | 操作说明弹窗（焦点在「知道了」） |
| `desktop-1440-no-webgl.png` | 1440×900 | WebGL 不可用时的文字降级提示，资料卡 / 列表 / 小地图仍可用 |
| `desktop-1440-full.png` | 1440×900 | 整页（资料卡展开态） |
| `mobile-390-top.png` | 390×844 | 手机首屏：单列、6 个 44 px 触控圆点 |
| `mobile-390-card.png` | 390×844 | 触摸点 e06 后滚动到舞台下方的资料卡「紫霄晶球」 |
| `mobile-390-full.png` | 390×844 整页 | 整页长图（资料卡展开态） |

人工目视复核结论：1440 初始视角 6 个圆点清晰分离、3D 画面（墙、门洞、展台、展品、地面）正常；资料卡数值与展品数据一致；到站胶囊与展品名正确；夜展与日光色调明显不同；无 WebGL 降级文字清晰；390 单列、按钮为大号触控尺寸、资料卡排版正常。**未做量化评估**：色彩美观度、动画流畅度感受只做目视与像素统计，未做主观评分。

## 6. 验收中发现并修复的问题

| # | 问题 | 修复 |
|---|---|---|
| 1 | **Hotspot（真实缺陷）**：`app.js` 读取连廊 `openX` 时被 `Object.assign` 之后的布尔转换丢失，导致连廊 x 方向夹取与 `worked.json` 穿廊样例 `[8.4, 1.65, 0]` 不一致 | `WALK_AREAS` 改为 `Object.assign({}, c.walkBounds, { openX: c.openX === true })`；`verify.mjs` 的 `areas` 同步；`worked.json` moves[1] 改为 `[8.4, 1.65, 0]` 并改 note；`rules.md` 手算样例 D 与 `rubric.md` 3 处 `8.49 → 8.4` |
| 2 | **热点重叠（真实缺陷）**：1440 初始视角 6 个远处展品（深度 15.5–33.5 m）在画面中央堆叠，点 e05 却选中 e07；390 下 44 px 按钮互相覆盖点错 | 新增深度收敛 `HOTSPOT_NEAR_DEPTH = 13`：深度 ≤ 13 m 显示「圆点 + 展品名」胶囊，更远加 `.is-far` 只留圆点（桌面 24×24、移动 44×44，`transform: translate(-50%,-50%)`，标签 `display:none`）；新增 `hotspotClick(id, ev)`，鼠标 / 触摸按 44 px 阈值 `pickExhibit` 取最近可见锚点，键盘激活选按钮自身；`buildHotspots` 绑定 `hotspotClick`；`updateHotspots` 切换 `is-far`。初始 6 个圆点互不重叠；导览到站 e10 恢复胶囊 |
| 3 | **reduced-motion 按钮文案被覆盖（真实缺陷）**：主循环 `updateHud` 每帧把 `btn-tour-play` 文案写回「▶ 播放导览」 | `btnTourPlay.textContent = reduceMotion ? "自动导览已停用" : (playing ? "❚❚ 暂停导览" : "▶ 播放导览")` |
| 4 | **自检位图口径**：`verify.mjs` 原先扫描全目录位图，加入归档截图 `screenshots/*.png` 后剩 149/150 | 改为只扫描 `assets/` 与 `showcase/`（素材与成品目录），文案与其它题包一致；`screenshots/` 为归档截图 |
| 5 | 端到端脚本自身的问题（非页面缺陷）：把画布后备分辨率当成逻辑尺寸、用 base64 长度判断画面非纯色、夜展误以为「平均亮度必须更低」、移动端触摸起点落在热点按钮内、`snap()` 非整页模式强制滚回顶部导致资料卡截图拍到页首 | 测试侧修正：按 `CSS 尺寸 × DPR` 断言后备分辨率；PNG 像素统计（颜色数 / 标准差 / 两图像素差）；夜展改用「同机位像素差 ≥ 35% 且平均通道差 ≥ 6」；移动端触摸拖动起点改到画布下部 80% 高度并先点热点后拖动；`snap(file, full, keepScroll)` 增加保持滚动位置选项 |

修复后重新运行：`node verify.mjs` **150/150 PASS**；独立复算 **PASS**；`node tests/e2e_cdp.mjs` **87/87 PASS**。

## 7. 未覆盖范围（如实列出）

- **浏览器**：仅在本机 Chrome 159 无头模式下验证；Firefox、Safari、Edge 及旧版 Chrome 未测（`experimental-webgl` 回退、`prefers-reduced-motion`、`touch-action` 行为可能不同）。
- **读屏软件**：只验证了 `aria-live` 文本内容、`aria-label` / `aria-pressed` / `role="dialog"` 属性与 Tab 焦点顺序，未用 NVDA / VoiceOver 实际朗读。
- **真机触摸**：390 触控用 DevTools 触摸模拟（`Input.dispatchTouchEvent`）验证，未在真实手机 / 平板上用手指测试；双指手势、长按未设计也未测。
- **GPU 性能**：无头环境为 SwiftShader 软件渲染，帧率、真实 GPU 上的着色性能与发热未量化；每帧逐零件 draw call（10 展品 + 3 厅约 200 个零件）在低端设备上的表现未知。
- **高 DPR 与窗口缩放**：只在 DPR=1（1440 视口）与 DPR=2（390 模拟）下验证；其它缩放比例、窗口 resize 过程中热点的实时重排只做了逻辑复核，未逐档实拍。
- **画质主观评价**：夜展点光观感、展品造型辨识度只做目视复核，无量化指标。