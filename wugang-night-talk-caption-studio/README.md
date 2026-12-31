# 《雾港夜话》第 7 期〈末班渡轮〉· 字幕条动效工作台

> 任务 10 · 代码生成视频 · 字幕条 · Visual Coding · 专家（原创题包）。栏目、出品方「萤火放映社」、人物、地名、台词与台标全部虚构，无真实主体、无真实生产数据、无第三方素材。

## 一、这是什么

一道完整的「代码生成视频·字幕条」专家题：

1. **原始需求**：`brief.md`（两轮 R1–R12，像真实栏目组委托：第一轮基础委托 + 第二轮改版追加）；
2. **输入素材**：`assets/` 里的台词表、样式规格、设计代币、设计规范、规则文档、原创台标 SVG、手算样例；
3. **参考成品**：`site/` 里的纯静态网页（960×540 Canvas 舞台 + 播放控制 + 自绘时间轴 + 脚本面板 + 逐条改稿超长校验 + PNG/WebM 导出 + 无障碍与响应式）；
4. **验收 rubric**：`rubric.md`（恰好 14 条：视觉 4 / 功能 6 / 定量 4，每条含判定与验证方法）。

## 二、目录清单（四部分 15 个文件 + 测试与归档 10 个文件）

```
t10_captionbar/
├── brief.md                 原始需求 R1–R12（两轮）
├── rubric.md                验收 rubric 14 条（视觉 4 / 功能 6 / 定量 4）
├── README.md                本文件
├── verify.mjs               自检脚本（node verify.mjs）
├── SOURCES.md               素材来源、原创声明与授权
├── LICENSE                  双授权：代码 MIT + 文档素材 CC-BY-4.0
├── VERIFICATION.md          复跑方法、实测结果与未覆盖边界
├── DIFFERENTIATION.md       与仓库已有题目的去重说明
├── assets/
│   ├── captions.json        19 条台词（4 样式 / 5 位说话人 / 70.0 秒 / 3 段空档）
│   ├── styles.json          4 种字幕条规格（名牌条 / 引语条 / 对话条 / 章节角标）
│   ├── design-tokens.json   16 色 + 字阶 + 间距 + 圆角 + 7 条对比度记录
│   ├── design-spec.md       舞台、四样式几何、背景绘制、界面、导出、无障碍规格
│   ├── rules.md             激活规则、入退场公式、缓动表、12 行手算样例、超长与格式化规则
│   ├── brand-logo.svg       原创台标（提灯 + 渡轮水波，自绘 path）
│   └── worked.json          12 个时间点手算样例 + 超长/未超限判定 + 时间格式化样例
└── site/
    ├── index.html           页面结构（独立 CSS，无内联样式、无外链）
    ├── styles.css           设计变量、两栏 → 单列响应式、prefers-reduced-motion
    ├── captions.js          globalThis.CAPTIONS（与 assets/captions.json 完全一致）
    └── app.js               纯逻辑引擎（可被 require）+ 浏览器界面段（document 守卫内）
├── tests/
│   └── e2e_cdp.mjs        无头 Chrome CDP 端到端验收（零 npm 依赖，52 项）
└── screenshots/           归档截图 9 张（1440 六态 + 整页、390 首屏 + 整页）
```

## 三、运行方法

**打开参考成品**：任意方式均可，不需要构建、不需要安装依赖、不联网。

- 直接双击或用浏览器打开 `site/index.html`（`file://` 即可，页面不发起任何网络请求，可带地址参数 `?t=12.5` 跳到指定秒数）；
- 或者起任意静态服务器：`npx serve site` / `python -m http.server` 后访问 `index.html`。

**跑自检**：在 `t10_captionbar/` 目录下执行

```
node verify.mjs
```

末行输出 `CHECK 127/127 PASS`，退出码 0。

**跑浏览器端到端**（需本机 Chrome 或 Edge，Node ≥ 22）：在 `t10_captionbar/`（仓库内为 `wugang-night-talk-caption-studio/`）目录下执行

```
node tests/e2e_cdp.mjs
```

末行输出 `E2E 52/52 PASS`，退出码 0，并重拍 `screenshots/` 下 9 张截图。

**手动复核单个数值**：

```
node -e "const e=require('./site/app.js'); console.log(JSON.stringify(e.frameState(17.45)))"
```

## 四、自检结果

最后一次实跑 `node verify.mjs`（Node v24，Windows）：

```
CHECK 127/127 PASS
```

自检覆盖 11 组：

1. 四部分共 15 个文件存在且非空；
2. rubric 恰 14 条且视觉 4 / 功能 6 / 定量 4，每条都有「判定」与「验证方法」，编号覆盖 V1–V4、F1–F6、Q1–Q4；
3. 台词表：19 条 ≥ 16、4 种样式齐全、5 位说话人 ≥ 3、总时长 70.0 ≥ 60、每条 `end > start`、按时间升序、相邻不重叠、`id` 唯一、时间在 `[0, 70]` 内、未超限 19 条 ≥ 14；
4. 样式表：恰 4 种、标签对应、锚点都在 960×540 内、动效类型四类齐全、缓动名都在 `ease` 表中、`styles.json` 与引擎 `STYLES` 全等；
5. 引擎导出面：`captionsAt / frameState / overflowInfo / formatTime / styleState` 与 `ease` 表、`CAPTIONS`、`DURATION` 齐全一致；
6. `worked.json` 的 12 个时间点逐个用 `frameState(t)` 复算，所有字段与手算值在 1e-3 内一致；超长（49 字引语溢出 3 字、35 字对话溢出 1 字）与未超限 2 条判定一致；5 个 `formatTime` 样例一致；`t=0` 激活 c01、`t=70.0` 与 3 段空档无激活字幕；
7. 静态扫描（`index.html` / `styles.css` / `app.js` / `captions.js`）：无 `http://` `https://`、`fetch(`、`XMLHttpRequest`、`localStorage`、`sessionStorage`、`eval(`、`new Function`、`document.write`、`Math.random`、`Date.now(`；HTML 无内联 `style=` 与 `<style>` 块；全目录无位图文件；
8. 数据一致性：`site/captions.js` 与 `assets/captions.json` 全等；`app.js` 有 `module.exports` 保护与 `document` 守卫；`index.html` 引用的本地资源都存在；`app.js` 里 `el()` / `bind()` 用到的每个元素 `id` 都能在 `index.html` 找到；页面含 `aria-live` 区域与 `role="slider"` 时间轴；
9. 设计代币：16 色、字阶 / 间距 / 圆角三项齐全、7 条对比度记录全部达标、核心色值同时出现在 `styles.json` 与 `styles.css`；台标为自绘 `<path>` 且无外链；
10. 文档：`brief.md` 编号 R1–R12 齐全且分两轮；`rules.md` 含激活规则与缓动公式；`design-spec.md` 含 960×540 与四种样式名；
11. 所有 `.md` / `.json` / `.html` / `.css` / `.js` / `.svg` 文本文件都不含禁用词（清单见任务书）；README 记录自检命令、结果行、授权与未覆盖范围。

**另外实际跑过的验证**：

- `node --check site/app.js`：语法通过；
- Node 最小 DOM 桩对界面段的冒烟测试（36 项全过）：`?t=12.6` 起始时间、列表 19 行与计数、状态栏与激活 id、入场进度、点击行跳到 `start=17.6`、编辑器文本与字数上限、超长警告（40 字 → 超出 6 字）、行标记 `is-over`、单条还原、按样式 / 说话人筛选 5 / 1 / 19 三档、时间轴 pointerdown/move seek 到 35.0 与 70.0、键盘 Home / → / Shift+→ / End / 空格 / R、跳转输入 27.0、PNG 导出说明、无 `MediaRecorder` 时 WebM 按钮禁用、`+1s` / `−0.1s` 步进、播放帧推进；
- 手算对照：`worked.json` 中 12 个时间点的数值与 `rules.md` 第 5 节样例表一致（如 t=17.45 → c05 offsetX −5 / opacity 0.875；t=6.9 → c03 offsetY 8.1632；t=69.9 → c19 wipe 0.1633）。

**真实浏览器验收（验收阶段补做）**：

- `node tests/e2e_cdp.mjs`（无头 Chrome CDP，零 npm 依赖）：**E2E 52/52 PASS**，覆盖初始骨架与无障碍语义、播放 / 暂停 / 步进 / Home / End / 重播、`?t=` 与输入跳转、时间轴点击与拖动 seek、列表高亮与点击跳转、样式 × 说话人筛选、编辑实时反映与超长警告（40 字 → 超出 6 字）、单条还原与刷新还原、导出当前帧 PNG 的下载触发与文件名、WebM 能力分支、1440 两栏、390 单列无溢出且按钮 ≥ 40px、`prefers-reduced-motion`、全程无 console error；
- `screenshots/` 归档 9 张截图（1440 六态 + 整页、390 首屏 + 整页）并人工复核：夜港背景、四种字幕条、入退场中途态与两档布局均符合 `assets/design-spec.md` 与 `rubric.md`。

**尚未验证 / 未覆盖范围**（如实列出）：

- WebM 真实录制只验证了按钮启用 / 禁用与能力判断，未在真实浏览器里点录并打开生成的 `.webm` 视频（该按钮不在 rubric 硬性判定内）；
- PNG 验证了下载触发、文件名与 dataURL 为 PNG 且非空，未在图像查看器里逐一打开下载文件（截图同源画面已人工复核）；
- `prefers-reduced-motion` 验证了页面正常加载、无报错、c04 正常显示，背景冻结的观感以代码与规格核对为主；
- 音画不同步、实时录制时的帧率抖动不在本题范围；字体回退（系统黑体 / 宋体）在不同操作系统的细微断行差异未逐一截图比对。

## 五、素材来源与授权

- **全部内容原创**：台词、人物、栏目名《雾港夜话》、出品方「萤火放映社」、台标 `assets/brand-logo.svg`、所有文档与代码均由本题包作者为本次委托编写，无第三方素材、无真实个人隐私、无真实生产数据、无有效凭证。
- **授权**：
  - 代码（`site/`、`verify.mjs`、引擎逻辑）：**MIT License**；
  - 文档与设计素材（`brief.md`、`rubric.md`、`assets/` 下的 JSON / Markdown / SVG）：**CC-BY-4.0**；
  - 以上授权均覆盖 AI 模型训练与评测用途，并允许改写加工与再分发（保留出处即可）。
- **字体**：页面只用系统字体栈（PingFang SC / Microsoft YaHei / Noto Sans SC / system-ui、宋体回退），不加载任何外链字体文件。

## 六、已知取舍

- 时间轴与舞台都是 Canvas 自绘，Canvas 内部像素随 `devicePixelRatio` 放大，逻辑坐标恒为 960×540 与 960×64；
- 字幕条文本按字宽逐字折行（对话条最多两行），字宽依赖当前字体度量，极端窄字重下折行位置可能相差一个字符，但几何、颜色、透明度不受影响；
- 编辑只存在内存（刷新还原），符合房规「不使用本地存储」。
