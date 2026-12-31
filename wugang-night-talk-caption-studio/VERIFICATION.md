# 验证记录（VERIFICATION）

## 1. 复跑方法

在本题包根目录（`wugang-night-talk-caption-studio/`）执行（Node ≥ 22；自检只需 Node ≥ 18）：

```
node verify.mjs              # 自检：期望末行 CHECK 127/127 PASS，退出码 0
node tests/e2e_cdp.mjs       # 无头 Chrome CDP 端到端：期望末行 E2E 52/52 PASS，退出码 0（需本机 Chrome 或 Edge）
node -e "const e=require('./site/app.js'); console.log(JSON.stringify(e.frameState(17.45)))"   # 单点手算核对
```

`tests/e2e_cdp.mjs` 用 Node 内置 WebSocket / fetch 驱动本机 Chrome（`--headless=new --remote-debugging-port`），不依赖任何 npm 包；可用环境变量 `CHROME_PATH` 指定浏览器、`CDP_PORT` 指定端口（默认 9487）。运行时会把 9 张截图重拍到 `screenshots/`。

## 2. 最近一次实测结果（2026-12-31，Node v24.16.0，Windows，本机 Chrome 无头）

### 2.1 自检 `node verify.mjs`

```
CHECK 127/127 PASS      (exit 0)
```

覆盖：15 个必需文件存在且非空；rubric 恰 14 条（V1–V4 / F1–F6 / Q1–Q4）且每条有判定与验证方法；台词表 19 条 ≥ 16、4 种样式齐全、5 位说话人（不含旁白 4 位 ≥ 3）、总时长 70.0 ≥ 60、升序不重叠、`end > start`、19 条全部在字数上限内；样式表恰 4 种且与引擎 `STYLES` 全等；引擎导出面齐全；worked.json 12 个时间点用 `frameState(t)` 复算（容差 1e-3）、超长 / 未超限与时间格式判定一致；静态扫描无外链 / `fetch(` / `XMLHttpRequest` / 本地存储 / `eval` / `new Function` / `document.write` / `Math.random` / `Date.now(` / 内联 `style=` / `<style>` 块 / 位图；`site/captions.js` 与 `assets/captions.json` 全等；`index.html` 引用的本地资源与 `app.js` 用到的元素 id 全部存在；设计代币 16 色与 7 条对比度；文档禁用词扫描 14 个文本文件；README 记录自检命令、授权与未覆盖范围。

### 2.2 独立复算（不经过 `site/app.js`）

验收时另写独立脚本，按 `assets/rules.md` 的公式、`assets/styles.json` 与 `assets/captions.json` 从零实现 `frameState(t)`、`overflowInfo` 与 `formatTime`，再与 `assets/worked.json` 逐字段比对：

- 8 个有激活字幕的时间点各 1 条激活记录（0.2 / 2.9 / 6.9 / 12.6 / 14.95 / 17.45 / 27.0 / 69.9，含入场中途、退场中途与稳定展示）逐字段全部一致，另 4 个空档点（6.5 / 21.4 / 65.4 / 70.0）激活列表均为空；最大数值差 **0.0001**（容差 1e-3）；
- 2 条超长 + 2 条限内样式的字数、上限、溢出与超出字数全部一致；5 个时间格式样例全部一致；
- 台词表结构：19 条 / 4 样式 / 4 位非旁白说话人 / 70 s / 无重叠 / 无超限；rubric 分组 V4 / F6 / Q4；全目录 15 个文本文件无禁用词、无位图。

### 2.3 无头 Chrome 端到端 `node tests/e2e_cdp.mjs`

```
E2E 52/52 PASS      (exit 0)
```

分为 11 组：

- A 初始骨架（8 项）：标题、lang / 唯一 h1 / 地标 / skip 链接、舞台 Canvas 960×540、时间轴 960×64、初始 t=0 激活 c01、列表 19 行与计数、列表顺序与 `captions.json` 一致、aria-live / `role="status"` / 时间轴 `role="slider"` + `tabindex=0` / 所有按钮可读名称 / 警告条 `role="alert"`、仅 4 个 file:// 本地请求无外链；
- B 播放控制（12 项）：+0.1s / +1s / −0.1s / −1s 按钮，→ ×2、Shift+→、Shift+← 键盘，End → 70.0 显示空档，Home → 0，点播放 / 暂停（`aria-pressed` true → false，暂停后时间不再走），空格播放 / 暂停，末尾按钮，重播（回 0 并开始播放）；
- C `?t=` 与跳转（5 项）：`?t=12.6` → 激活 c04 且列表仅 c04 高亮；输入 27 跳转 → c08；输入 99 夹到 70.0；
- D 时间轴（4 项）：点击中点 → t≈35.0；从 30% 拖到最右 → t≈69.3（时间轴绘制左右留白内）；`aria-valuenow / aria-valuetext / aria-valuemax` 随 t 更新；
- E 列表联动（4 项）：点击 c06 行 → t=17.6 且 is-selected / is-active；点击 c04 行 → t=10.4；
- F 筛选（4 项）：样式「引语条」→ 5 行；叠加说话人「老秦」→ 仅 c04；筛选不影响舞台（t=27.0 仍显示 c08）；回「全部」→ 19 行；
- G 编辑与超长（6 项）：选中 c06 显示原文与上限 34；改成 40 字 → 警告条「超长警告：当前 40 字，超过对话条上限 34 字（超出 6 字）…」且列表行文本实时变化、`is-over` 行标记、内存数据同步；点「还原这一条」恢复原文且警告消失；刷新页面改动消失；
- H 导出（4 项）：在 t=27.0 点「导出当前帧 PNG」→ 触发 `<a download>`，文件名 `wugang-ep7-00-27-0.png`，dataURL 为 `data:image/png` 且 > 50 KB；说明文字更新为「已导出当前帧 PNG：00:27.0（文件名含时间码）。」；WebM 按钮启用 / 禁用与 `captureStream` + `MediaRecorder` 能力一致；舞台 Canvas `toDataURL` 非空白；
- I 1440 布局（3 项）：无横向溢出；舞台卡与面板两栏并排；6 张截图；
- J 390 布局（3 项）：无横向溢出；面板在舞台下方单列；可见按钮高度均 ≥ 40px；2 张截图；
- K reduced-motion（1 项）与全程无 console error / 未捕获异常（1 项）。

### 2.4 截图人工复核（`screenshots/`，9 张）

| 文件 | 内容 | 复核结论 |
|---|---|---|
| `desktop-1440-t00.2-chapter-enter.png` | t=0.2 章节角标入场中途 | 左上角水青底深字角标略小（入场 88%），夜港背景完整，状态栏「入场进度 88%」 |
| `desktop-1440-t06.5-gap.png` | t=6.5 空档 | 画面只有夜港背景，状态「当前：空档」 |
| `desktop-1440-t06.9-dialogue-enter.png` | t=6.9 对话条入场中途 | 底部胶囊对话条略低且半透明（入场 49%），珊瑚色「老秦」名牌与台词可读 |
| `desktop-1440-t12.6-quote.png` | t=12.6 引语条稳定展示 | 顶部宽幅深底卡 + 水青竖条 + 大引号，两行台词，列表仅 c04 高亮 |
| `desktop-1440-t17.45-nameplate-exit.png` | t=17.45 名牌条退场中途 | 左下角名牌条向左偏移且半透明（退场 13%），暖黄竖条 + 主标题 + 身份小字 |
| `desktop-1440-t27.0-chapter.png` | t=27.0 章节角标稳定展示 | 左上角「第二章 · 雾起」，列表 c08 高亮 |
| `desktop-1440-full.png` | 1440 整页 | 两栏布局、页头、操作说明与页脚完整 |
| `mobile-390-t17.45.png` | 390 宽首屏 | 单列、舞台等比缩小、两行大按钮，无横向溢出 |
| `mobile-390-full.png` | 390 宽整页 | 单列滚动，列表与编辑区正常 |

### 2.5 验收过程中发现并修正的问题

1. `rubric.md` V1 标题错别字「四种子幕条」→「四种字幕条」（不影响判定口径）。
2. Capy 交付时只在 Node 最小 DOM 桩里跑过界面冒烟，未在真实浏览器里验证；验收阶段补写 `tests/e2e_cdp.mjs`（真实无头 Chrome 52 项）并重拍 9 张截图，README 的「尚未验证」段随之更新为真实浏览器实测结论。
3. `tests/e2e_cdp.mjs` 首版有三处测试脚本自身口径问题（暂停后时间断言、时间轴右端留白换算、40 字样例实际 35 字、导出说明不含文件名），已修正测试脚本，页面代码本身无需改动。

## 3. 尚未自动验证 / 未覆盖的边界

- **WebM 真实录制**：只验证了按钮启用 / 禁用与能力判断逻辑，未在真实浏览器里点录并打开生成的 `.webm` 视频；不同浏览器对 `MediaRecorder` 编码支持不同（Safari 会按设计禁用），该按钮不计入 rubric 硬性判定。
- **PNG 文件本体**：验证了下载触发、文件名与 dataURL 为 PNG 且非空；未在图像查看器里逐一打开下载文件（截图同源画面已人工复核）。
- **字体差异**：折行按字体度量逐字断行，不同操作系统字体回退下折行位置可能相差一字；几何、颜色、透明度与公式无关字体，不受影响。
- **音画同步 / 实时录制帧率**：不在本题范围。
- **reduced-motion 的视觉呈现**：验证了该模式下页面正常加载、无报错、c04 正常显示；背景冻结的观感以代码与规格核对为主，未单独截图对比。