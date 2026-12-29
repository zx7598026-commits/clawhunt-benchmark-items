# 验证记录（VERIFICATION.md）

本文件记录《「拾光」护眼台灯 · 3D 产品展示台》题包的实际运行结果，供验收时对照复现。所有数字都来自本机真实运行，不是估算。

## 1. 验证环境

| 项目 | 值 |
|---|---|
| 操作系统 | Windows（64 位，PowerShell 7） |
| Node.js | v24.16.0（自检要求 ≥ 18，仅用内置模块，零 npm 依赖） |
| Python | 3.11.9；Playwright；浏览器通道 Chrome（本机已装，无头模式） |
| 浏览器渲染参数 | `--enable-unsafe-swiftshader --use-angle=swiftshader --ignore-gpu-blocklist`（SwiftShader 软件渲染 WebGL，无真实 GPU） |
| 浏览器视口 | 桌面 1440×900；移动端 390×844（@2x、触屏、移动模式） |
| 运行日期 | 2026-12-30（北京时间） |
| 网络 | 自检全程离线；e2e 以 `file://` 直接打开 `showcase/index.html`，不访问任何网络地址 |
| 仓库对应提交 | 见第 6 节（题包位于仓库 `showcase-3d-lamp/` 目录） |

## 2. 自检（tests/selfcheck.mjs）

复跑命令（题包根目录）：

    node tests/selfcheck.mjs

末尾输出：

    自检结果：45 通过 / 0 失败

逐组统计（本次实际输出）：

| 组 | 内容 | 通过 / 总数 |
|---|---|---|
| 数据镜像 | `data.js` 与 `assets/product-data.json` 深比较一致；`data.js` 头部注明由源文件生成 | 2 / 2 |
| 成品禁用项与静态约束 | 9 项必备文件齐全；无位图与字体文件；无 `fetch(`、`XMLHttpRequest`、`WebSocket`、`sendBeacon`、`importScripts`、`EventSource`、`@import`、`@font-face`、内联 `style=` 属性、`innerHTML`、`document.write`、凭证类字样、`eval(`、`new Function`；无外部链接（仅允许 SVG 命名空间） | 17 / 17 |
| HTML 结构 | 无协议相对 / 绝对外链资源；按 data → math → geometry → renderer → scene → app 顺序加载 6 个脚本；含 18 个挂载点；`zh-CN` 且声明 viewport；favicon 为 data URI | 5 / 5 |
| CSS 令牌与响应式 | 使用 design-tokens 的 9 个颜色值；定义 3 套颜色与 3 档色温样式；含响应式断点与减少动效偏好 | 3 / 3 |
| 尺寸与装配几何 | 灯罩顶部 0.42 m；灯罩直径 0.18 m；底座直径 0.16 m；下灯臂 0.30 m 后倾 22°、末端 ≈ (0, 0.3042, -0.1274)；上灯臂 0.28 m 前倾 68°、灯罩中心 z ≈ 0.1322；灯臂截面 22 × 16 mm；转轴半径 0.017 m；5 个部件独立变换；爆炸依次上移；5 个热点锚点在包围盒内；爆炸时灯罩热点上移；网格索引不越界、法线已归一 | 12 / 12 |
| 数学与投影 | lookAt 目标点投影到画面中心（NDC ≈ 0，w > 0）；相机后方点 w ≤ 0；`invert(view) × view = 单位矩阵`；`rotateX(90°)` 把 +Y 转到 +Z | 4 / 4 |
| 三视图素材 | SVG 为 1200×560 且含正 / 侧 / 俯三组；标注 420 / Ø180 / Ø160 / 300 / 280 / 22° / 68° | 2 / 2 |
| 合计 | | **45 / 45** |

说明：自检在沙箱中加载 `showcase/js/math.js`、`geometry.js`、`scene.js` 实算几何极值与矩阵；扫描成品目录时跳过 `showcase/screenshots/` 下的 PNG 截图。

## 3. e2e（tests/e2e_playwright.py）

复跑命令（题包根目录）：

    python -X utf8 tests/e2e_playwright.py

末尾输出：

    E2E 结果：33 通过 / 0 失败；截图 15 张 → …\showcase\screenshots

逐组统计（本次实际输出）：

| 组 | 内容 | 通过 / 总数 |
|---|---|---|
| 加载、默认状态与结构 | WebGL 渲染器就绪且无脚本错误；默认状态为月白 / 自然光 / 开灯 80% / 未爆炸 / 热点开 / 静态视角 yaw 0.62、pitch 0.20、dist 1.78；规格区渲染 10 项且含 850 与 420；颜色按钮 3 个、色温按钮 3 个、热点按钮 5 个 | 4 / 4 |
| 机身颜色与色温 | 切到黛蓝 + 冷白并更新 `aria-pressed`；切到松绿 + 暖光 | 2 / 2 |
| 亮度与灯光 | 亮度滑杆 30% 生效且 `#dimOut` 同步；关灯后 `lampOn=false`、按钮文案与 `aria-pressed` 同步；再次点击恢复开灯 | 3 / 3 |
| 爆炸视图与热点 | 爆炸 50% 生效、输出同步、灯罩热点上移；爆炸 100% 热点继续上移；点击环形 LED 热点弹出说明卡片（标题 / 正文含 850 lm / `aria-expanded`）；关闭按钮收起卡片并清除选中；热点开关一次隐藏 5 个热点 | 5 / 5 |
| 拖拽与俯仰钳制 | 拖拽 120 px / 40 px 后 yaw 减约 0.78、pitch 加约 0.18；上拖钳制在 -0.09；下拖钳制在 1.08 | 3 / 3 |
| 缩放 | 滚轮向前距离减小；连续滚动钳制在 1.6 m；反向滚动钳制在 4.2 m；双指间距 260 → 320 px 时距离乘以 0.8125（误差 < 0.01） | 4 / 4 |
| 复位 | 「复位视角」按钮 700 ms 后回到 0.62 / 0.20 / 1.78（误差 < 0.01）；双击画布同样复位 | 2 / 2 |
| 键盘 | `←` 每次 yaw −0.12；`+` 缩小距离 10%；`0` 键复位；滑杆聚焦时方向键把亮度从 100% 调到 95% 且相机 yaw 不变 | 4 / 4 |
| 自动旋转与可访问性 | 无 `static` 参数时 yaw 持续增大（0.8 s 增量 0.05–0.45 rad）；`prefers-reduced-motion: reduce` 时自动旋转关闭且 yaw 不变；Tab 可聚焦且样式表定义了 `:focus-visible` | 3 / 3 |
| 手机 390×844 | `scrollWidth == innerWidth == 390` 无横向溢出；画布宽 ≥ 350 px、高 ≥ 300 px；爆炸 + 热点卡片（触控调光条）正常 | 3 / 3 |
| 合计 | | **33 / 33** |

e2e 每次运行都会重新生成 `showcase/screenshots/` 下的 15 张截图；本包随附的截图即由最近一次 33 / 33 的运行生成。

## 4. 截图与关键数值

### 4.1 15 张截图（实际文件尺寸）

| 文件 | 视口 | 像素尺寸 | 内容 |
|---|---|---|---|
| `01_desktop_default.png` | 1440×900 | 1440×900 | 默认首屏：月白、自然光、开灯 80%、热点开 |
| `02_desktop_indigo_cool.png` | 1440×900 | 1440×900 | 黛蓝 + 冷白 5000 K |
| `03_desktop_pine_warm.png` | 1440×900 | 1440×900 | 松绿 + 暖光 3000 K |
| `04_desktop_dim_30.png` | 1440×900 | 1440×900 | 亮度 30% |
| `05_desktop_lamp_off.png` | 1440×900 | 1440×900 | 关灯 |
| `06_desktop_explode_50.png` | 1440×900 | 1440×900 | 爆炸视图 50% |
| `07_desktop_explode_100.png` | 1440×900 | 1440×900 | 爆炸视图 100% |
| `08_desktop_hotspot_tip.png` | 1440×900 | 1440×900 | 环形 LED 热点说明卡片 |
| `09_desktop_dragged_view.png` | 1440×900 | 1440×900 | 拖拽后的视角 |
| `10_desktop_zoomed_out.png` | 1440×900 | 1440×900 | 缩放至最远 4.2 m |
| `11_desktop_reset.png` | 1440×900 | 1440×900 | 复位后的初始视角 |
| `12_desktop_after_keys.png` | 1440×900 | 1440×900 | 键盘操作后 |
| `13_mobile_default.png` | 390×844 @2x | 780×3320（全页） | 手机默认布局 |
| `14_mobile_explode_tip.png` | 390×844 @2x | 780×1688 | 手机爆炸 70% + 说明卡片 |
| `15_mobile_pine_off.png` | 390×844 @2x | 780×3320（全页） | 手机松绿 + 冷白 + 关灯 |

### 4.2 几何与相机（由自检与 e2e 实算复核）

| 量 | 数值 |
|---|---|
| 整灯高 / 灯罩直径 / 底座直径 / 底座厚 | 0.42 m / 0.18 m / 0.16 m / 0.026 m |
| 下灯臂 | 长 0.30 m，绕 X 后倾 22°，末端 ≈ (0, 0.3042, -0.1274) m |
| 上灯臂 | 长 0.28 m，前倾 68°，灯罩中心 z ≈ 0.1322 m |
| 灯臂截面 / 转轴半径 / 环形 LED 半径 | 0.022 × 0.016 m / 0.017 m / 0.066 m |
| 爆炸偏移 | 底座 0；下灯臂沿自身轴向 0.07 m；转轴 0.11 m；上灯臂沿自身轴向 0.15 m；灯罩 (0, 0.19, 0.06) m |
| 相机初始值 | FOV 30°，目标 (0, 0.215, 0)，yaw 0.62 rad，pitch 0.20 rad，dist 1.78 m |
| 俯仰范围 / 距离范围 | -0.09 ~ 1.08 rad / 1.6 ~ 4.2 m |
| 拖拽灵敏度 / 自动旋转 | 水平 0.0065 rad/px、俯仰 0.0045 rad/px；自动 0.32 rad/s，拖动暂停，松手 3 秒恢复 |
| 键盘步长 | yaw ±0.12 rad；pitch ±0.08 rad；缩放 ×0.9 / ÷0.9；复位缓动 420 ms |

### 4.3 软件渲染下的观察

- 本机无头 Chrome 使用 SwiftShader 软件渲染，帧率明显低于真实 GPU：监听 0.8 s 实测自动旋转 yaw 从 0.67312 增到 0.80112（增量 0.128 rad，约为 0.32 rad/s 理论值的 50%）。e2e 因此断言 0.8 s 增量落在 0.05–0.45 rad，而不是写死 0.256 rad；在真实 GPU 上以 `requestAnimationFrame` 的 `dt` 计算，速度为 0.32 rad/s。
- 冒烟运行时控制台只出现软件渲染器的 `GL Driver ReadPixels` 性能提示与 `glBlitFramebufferANGLE ... feedback loop` 警告，没有脚本错误；`window.__showcase.errors` 为空，e2e 全程 `pageerror` 为 0。
- 双指捏合由脚本派发合成 `PointerEvent` 验证；e2e 以 `file://` 直接打开成品，因此 `file://` 离线运行路径本身已被覆盖。

## 5. 无法自动验证 / 本机未测的项

以下内容**未能在本机自动验证**，验收时请自行确认或视为已知边界：

| 项目 | 状态 | 说明 |
|---|---|---|
| 真实 GPU 下的帧率、流畅度与低端设备性能 | 未测 | 本机用 SwiftShader 软件渲染完成交互与截图，未在独立显卡 / 核显与低端手机上测帧率 |
| Firefox、Safari、iOS Safari 等非 Chromium 浏览器 | 未测 | e2e 只在 Chrome 上运行；成品只使用标准 WebGL 1.0、GLSL ES 1.00 与经典脚本语法，但未逐一实测 |
| 真机触屏的拖拽与捏合手感 | 未测 | 双指捏合以合成指针事件验证逻辑，未在真实手机 / 触屏上测手势 |
| 真实读屏软件（NVDA / VoiceOver / 讲述人）的播报效果 | 未测 | 只自动验证了 `aria-label`、`aria-pressed`、`aria-expanded`、`aria-live` 属性与 `:focus-visible` 样式是否存在，未测实际朗读听感 |
| 颜色对比度（WCAG AA 具体比值） | 未自动验证 | 颜色逐一与 `design-tokens.json` 对齐并目视检查截图，脚本未计算对比度比值 |
| 视觉审美、光照质感等主观感受 | 无法自动验证 | 提供 15 张截图（`showcase/screenshots/`）供人工判断 |
| 网络请求抓包计数 | 未单独统计 | 静态扫描确认无网络 API、无外链、无位图与字体；页面以 `file://` 打开可正常渲染，未用抓包工具逐条计数 |

## 6. 与仓库 commit 的对应方式

- 题包在仓库中位于 `showcase-3d-lamp/` 目录（仓库 https://github.com/zx7598026-commits/clawhunt-benchmark-items ）。
- 本次验证（自检 45 / 45、e2e 33 / 33）运行时的题包内容，与提交 `531d6c85ed6a423052ef777ed1efc290d1fced5d` 中 `showcase-3d-lamp/` 目录的内容一致：该提交收录了验证完成时的全部题包文件（含 15 张截图），验证后未改动题包内任何实现、素材或测试。
- 该提交之后仅有一次只针对本文件的提交：把上一版本文件里的哈希标记替换为上述完整 commit 哈希（不涉及任何其它文件）。
- 复核方法：检出 `531d6c85ed6a423052ef777ed1efc290d1fced5d`（或其后任一提交）后进入 `showcase-3d-lamp/`，运行 `node tests/selfcheck.mjs` 与 `python -X utf8 tests/e2e_playwright.py`，应分别得到 45 / 45 与 33 / 33；若后续提交改动了题包内文件，以新提交上重跑的结果为准。
