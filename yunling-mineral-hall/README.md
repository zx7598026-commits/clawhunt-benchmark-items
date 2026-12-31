# 云岭矿物馆 · 晶体与岩层可交互 3D 展厅

> 3D 场景 · 可交互展厅 · Visual Coding · 困难（原创题包）。场馆「云岭矿物馆」、出品方「砾光科普事务所」、展厅名、展品、化学式、硬度、产地与馆标全部为本题虚构，无真实场馆、无真实馆藏、无第三方素材。

## 一、这是什么

一道完整的「3D 场景 · 可交互展厅」困难题：原始需求、输入素材、参考成品、验收 rubric 四部分齐全，干净环境离线可跑、可逐条判定、可复算。

1. **原始需求**：`brief.md`（两轮 R1–R12：基础委托 + 改版追加）；
2. **输入素材**：`assets/` 下的展品清单、展厅布局与导览路线、设计代币、设计规范、规则公式与手算样例、原创馆标、手算样例数据；
3. **参考成品**：`showcase/` 下的纯静态网页，**只用原生 WebGL 1.0** 渲染三个相连展厅与 10 件程序化展品，支持第一人称自由漫游（键盘 W / A / S / D / Q / E、屏幕按钮、拖动转头）、点击拾取与资料卡、每帧投影并随深度收敛的热点、小地图联动、28 秒导览、日光 / 夜展灯光切换、WebGL 降级提示与 `prefers-reduced-motion` 适配；
4. **验收 rubric**：`rubric.md`（恰好 14 条：视觉 4 / 功能 6 / 定量 4，每条含判定与验证方法）。

## 二、目录清单（32 个文件）

```
t11_exhibition/
├── brief.md                 原始需求 R1–R12（两轮）
├── rubric.md                验收 rubric 14 条（视觉 4 / 功能 6 / 定量 4）
├── README.md                本文件：导航、运行、验证、授权
├── SOURCES.md               资料来源与原创声明
├── VERIFICATION.md          验证记录：自检 / 独立复算 / 端到端 / 截图 / 修复记录 / 未覆盖范围
├── DIFFERENTIATION.md       去重说明：与仓库已有题包的差异
├── LICENSE                  双授权：代码 MIT，文档与素材 CC-BY-4.0
├── verify.mjs               自检脚本（node verify.mjs，150 项）
├── assets/
│   ├── exhibits.json        10 件虚构展品（3 厅，4 / 4 / 2）
│   ├── hall.json            展厅 bounds、4 门洞、2 连廊、10 展台、初始相机、8 路点 28 秒导览、两套灯光
│   ├── design-tokens.json   16 色 + 字阶 / 间距 / 圆角 + 14 条对比度记录
│   ├── design-spec.md       坐标系、投影、几何、着色器、热点、小地图、响应式与无障碍规范
│   ├── rules.md             投影 / 拾取 / 导览 / 碰撞 / 灯光公式 + 4 个手算样例
│   ├── brand-logo.svg       原创馆标（晶簇 + 山岭剪影）
│   └── worked.json          10 相机状态 / 100 条投影 / 6 个拾取 / 4 个移动样例 / 3 条时间格式 / 2 套灯光
├── showcase/
│   ├── index.html           页面结构（无内联样式、无外链）
│   ├── styles.css           设计变量、1440 两栏 → 390 单列、热点远景圆点、reduced-motion
│   ├── data.js              globalThis.EXHIBIT_DATA 与 HALL_DATA（与 assets 全等）
│   └── app.js               纯函数引擎（可 require）+ 原生 WebGL 1.0 渲染与交互
├── tests/
│   └── e2e_cdp.mjs          无头 Chrome 端到端脚本（87 项断言，A–M 段，同时生成 screenshots/）
└── screenshots/             12 张归档截图（1440×900 × 9、390×844 × 3）
```

## 三、运行方法

**打开参考成品**：无需构建、无需安装依赖、不联网。

- 直接双击或用浏览器打开 `showcase/index.html`（`file://` 即可；页面不发起任何网络请求）；
- 或者起任意静态服务器：`npx serve showcase` / `python -m http.server` 后访问 `index.html`；
- 需要浏览器支持 WebGL 1.0；不支持时画布位置会显示文字提示，资料卡 / 列表 / 小地图仍可用。

**跑题包自检**：在 `t11_exhibition/` 目录下执行

```
node verify.mjs
```

末行输出 `CHECK 150/150 PASS`，退出码 0。

**跑端到端验收**（需本机装有 Chrome 或 Edge；约 2.5 分钟，其中 28 秒导览为真实计时）：

```
node tests/e2e_cdp.mjs
```

末行输出 `E2E 87/87 PASS`，退出码 0；同时重写 `screenshots/` 下 12 张截图。脚本自行启动临时用户目录的无头 Chrome，无 npm 依赖。

**手动复核单个数值**：

```
node -e "const e=require('./showcase/app.js'); const h=require('./assets/hall.json'); console.log(e.tourCameraAt(2.5,h.tour))"
```

## 四、验证结果

最后一次实跑（Node v24.16.0，Windows，无头 Chrome 159）：

| 验证 | 结果 |
|---|---|
| `node verify.mjs` | **CHECK 150/150 PASS** |
| 独立 float64 复算（对照 `rules.md` 逐值复算 `worked.json`） | **PASS**：相机最大差 3.75e-5，在屏投影最大差 2.00e-4 px，离屏远点最大 2.80e-3 px，拾取 2.00e-4，移动 0，`data.js` 与 `assets` 全等 |
| `node tests/e2e_cdp.mjs` | **E2E 87/87 PASS**（13 段 A–M） |
| `node --check`（app.js / data.js / tests/e2e_cdp.mjs） | 全部通过 |
| 截图目视复核 | 12 张全部符合预期，详见 `VERIFICATION.md` 第 5 节 |

**自检 9 组摘要**：四部分与文件齐全；rubric 恰 14 条；展品数据合法（10 件 / 3 厅 / 4-4-2）；展厅数据合法（4 门洞、2 连廊带 `walkBounds` + `openX`、导览 8 路点末点 28.0 秒、两套灯光）；引擎导出面齐全；`worked.json` 复算（10 相机 / 100 投影 / 6 拾取 / 4 移动 / 3 时间格式 / 2 灯光）全部一致；静态扫描无外链、无存储、无随机数、无第三方库、`assets/` 与 `showcase/` 无位图、只用原生 WebGL、HTML 无内联样式；`data.js` 与 assets 全等、元素 id 对得上、含降级与无障碍结构；设计代币 16 色与 14 条对比度达标、馆标自绘、全部文本无禁用词。

**端到端 13 段**：A 初始状态（10 个热点按钮，初始可见 6 个 e05–e10，均为 24 px 远景圆点）；B 真实渲染（像素颜色 138 种、亮度标准差 21.7，0.45 s 后画面有变化）；C 键盘漫游穿三厅 + 夹墙；D 屏幕按钮按住连续移动；E 拖动转头且 pitch 夹在 ±32°；F 资料卡五入口 + Esc / 空白 / 关闭按钮；G 28 秒导览播放、接管暂停、重播、到站（e10 恢复「圆点 + 展品名」胶囊）；H 日光 ↔ 夜展（同机位 75.5% 采样像素明显不同，平均通道差 20.1）；I 操作说明弹窗；J 1440 两栏 + Tab 焦点顺序；K WebGL 不可用降级；L 390 单列 + 44 px 触控圆点（触摸点 e06 打开「紫霄晶球」，触摸拖动 yaw 90→100.8°、pitch 0→4.5°、页面未滚动）；M `prefers-reduced-motion`（导览按钮禁用且保持「自动导览已停用」，键盘仍可漫游）。全程无 console error。

**验收期间发现并修复的问题**（详见 `VERIFICATION.md` 第 6 节）：

1. `app.js` 读取连廊 `openX` 时布尔值丢失 → 修正为 `c.openX === true`，`worked.json` / `rules.md` / `rubric.md` 同步为 `[8.4, 1.65, 0]`；
2. 初始视角 6 个远处展品热点在画面中央堆叠、点错展品 → 增加深度收敛（≤ 13 m 显示「圆点 + 展品名」胶囊，更远只留圆点，桌面 24 px / 移动 44 px）与 `hotspotClick` 按 44 px 阈值取最近可见锚点；
3. `prefers-reduced-motion` 下导览按钮文案被主循环覆盖 → `updateHud` 尊重 `reduceMotion`；
4. `verify.mjs` 位图检查口径改为只扫描 `assets/` 与 `showcase/`（`screenshots/` 为归档截图）。

## 五、素材来源与授权

- **全部原创**：展厅布局、10 件展品及其虚构化学式 / 硬度 / 产地 / 说明、导览路线、配色、馆标、全部文档与代码均为本题包作者为本次委托编写；无第三方素材、无真实数据、无个人隐私；详见 `SOURCES.md`。
- **授权**（全文见 `LICENSE`）：
  - 代码（`showcase/`、`verify.mjs`、`tests/` 与引擎逻辑）：**MIT License**；
  - 文档与素材（`brief.md`、`rubric.md`、`README.md`、`SOURCES.md`、`VERIFICATION.md`、`DIFFERENTIATION.md`、`assets/` 下的 JSON / Markdown / SVG、`screenshots/`）：**CC-BY-4.0**；
  - 以上授权均覆盖 AI 模型训练与评测用途，并允许改写加工与再分发（保留出处即可）。
- **字体**：页面只用系统字体栈，不加载任何外链字体文件。

## 六、已知取舍

- 坐标系为右手系 +X 右 / +Y 上 / −Z 前，yaw 增大表示向右转；`rules.md` 与 `design-spec.md` 写明完整约定；
- 可行走区域按「展厅矩形内缩 0.45 + 连廊 `walkBounds` 仅 z 向内缩、`openX` 方向开放」处理，门洞高度不进碰撞（相机眼高 1.65 < 门高 3.2）；
- 展品与展厅几何全部用固定角度与固定尺寸拼出（无随机数），每次渲染完全一致；
- 热点按深度收敛：深度 ≤ 13 m 为胶囊，更远为圆点；点热点与点画布共用 `pickExhibit`（44 px 阈值最近可见锚点），键盘激活选中按钮自身；
- 小地图用内联 SVG 由 JS 写入 `innerHTML` 生成，不依赖 `createElementNS`，避免出现命名空间外链字符串；
- `worked.json` 的相机 / 投影 / 拾取数值由引擎 float32 矩阵产生，独立 float64 复算差异在 1e-4 至 3e-3 量级（离屏远点），屏内均在 2e-4 px 内，远小于判定容差。

## 七、未覆盖范围（如实列出）

- 仅在 Chrome 159 无头模式（SwiftShader 软件 WebGL）验证；Firefox、Safari、Edge 及旧版浏览器未测；
- 读屏软件（NVDA / VoiceOver）实际朗读未测，只验证了 `aria-live` 文本、`aria-label` / `aria-pressed` / `role="dialog"` 与 Tab 顺序；
- 真机触摸未测（390 触控用 DevTools 触摸模拟 + `Input.dispatchTouchEvent` 验证）；
- GPU 帧率与性能未量化（无头环境为软件渲染），低端设备上的 draw call 表现未知；
- 只验证了 DPR=1（1440 视口）与 DPR=2（390 模拟）两档，其它缩放比例未逐档实拍；
- 画质（夜展点光观感、展品造型辨识度）只做目视复核，无量化指标。