# 原始需求 · 《「拾光」护眼台灯 · 3D 产品展示台》

> 委托方：**拾光照明**（虚构品牌，用于教学演示与基准评测，不对应任何真实单位）
> 任务类型：3D 场景 · 产品展示 · 中等
> 交付形态：纯静态网站（HTML + CSS + 原生 JavaScript + 原生 WebGL 1.0，零构建、零第三方库、零网络请求，离线可运行）
> 配套文件：输入素材见 [assets/](assets/)，参考成品见 [showcase/](showcase/)，验收标准见 [rubric.md](rubric.md)

## 1. 背景

拾光照明准备在众筹页与线下门店的触屏上，为新品「拾光」护眼台灯 SG-L1 放一个能转、能摸、能拆开看的 3D 产品展示台：顾客拖动画面就能 360° 看灯，点一下切换月白 / 黛蓝 / 松绿三种机身，调一调色温与亮度看桌面光斑的变化，再拉一根「爆炸视图」滑杆把五个部件拉开、点热点看每个部件的说明。

委托分**两轮**下达：第一轮（初版）把台灯本体、相机、灯光与基础交互做对；第二轮（评审追加）加入爆炸视图、部件热点、键盘操作、移动端与全套自动化验收。两轮需求共同构成最终验收范围。

- **第一轮 · 初版委托**（2026-12-20）：原生 WebGL 台灯模型（尺寸严格按三视图与数据文件）、轨道相机、拖拽 / 缩放 / 自动转台、开灯与三档色温、调光、机身换色、规格区、深色舞台视觉、响应式。对应 R1–R10。
- **第二轮 · 评审追加**（2026-12-26）：把「能看」升级为「能拆、能讲、能验收」——爆炸视图、5 个部件热点、键盘操作与复位、可访问性与降级、工程与自动化验证。对应 R11–R16。

## 2. 第一轮需求（初版）

#### R1 台灯模型与尺寸

用原生 WebGL 1.0 建模，不得引入 three.js 等第三方库。几何尺寸必须与 `assets/product-data.json` 的 `dimensions` 一致：**整灯高 420 mm、灯罩 Ø180 mm、灯罩高 46 mm、底座 Ø160 mm、底座厚 26 mm、下灯臂 300 mm 后倾 22°、上灯臂 280 mm 前倾 68°、灯臂截面 22 × 16 mm、转轴关节半径 17 mm**（建模单位 m，允许 ±0.3 mm 的浮点误差）。灯罩为浅穹顶车削体，环形 LED（环半径 66 mm）藏在灯罩下沿。

#### R2 轨道相机

透视相机，视野 30°，目标点 (0, 0.215, 0) m；初始视角 yaw = 0.62 rad、pitch = 0.20 rad、dist = 1.78 m；俯仰角钳制在 -0.09 ~ 1.08 rad，相机距离钳制在 1.6 ~ 4.2 m。

#### R3 拖拽旋转与自动转台

鼠标左键或单指拖动旋转视角（水平灵敏度 0.0065 rad/px，俯仰 0.0045 rad/px）；自动转台默认开启，角速度 0.32 rad/s，拖动时暂停，松手 3 秒后恢复。URL 加 `?static=1` 或系统开启「减少动态效果」时关闭自动旋转。

#### R4 缩放

滚轮缩放（每 100 单位约 14%）与双指捏合缩放，结果钳制在 1.6 ~ 4.2 m；缩放不改变目标点与角度。

#### R5 开灯与三档色温

三档色温预设来自 `cctPresets`：暖光 3000 K、自然光 4000 K、冷白 5000 K（默认自然光）。开灯时环形 LED 自发光、灯罩底部透光、桌面出现柔和光斑并有一束半透明光锥，颜色随色温变化；关灯后上述发光全部消失，只保留环境光与主光塑形。

#### R6 亮度调节

亮度滑杆范围 5%–100%、步进 5%、默认 80%，右侧 `output` 实时显示百分比；亮度同时作用于环形 LED 自发光、触控条微光、桌面光斑与光锥强度。滑杆聚焦时方向键只调滑杆，不触发相机。

#### R7 机身颜色

三色机身来自 `colors`：月白（moonwhite）、黛蓝（indigo）、松绿（pine）。切换后机身使用 `body` 色、转轴与触控条等点缀件使用 `accent` 色；当前颜色按钮 `aria-pressed="true"`。

#### R8 规格区

页面下方展示 `specs` 的 10 项规格（额定功率、光通量、显色指数、色温范围、调光范围、整灯重量、灯高、灯罩直径、底座直径、灯臂长度），数值、单位全部在运行时从 `window.SHIGUANG_DATA` 读取渲染，不得在 HTML 中写死。

#### R9 深色舞台视觉

页面背景 `#0E131A → #1B2430` 竖向渐变，舞台圆角 22 px 并带 18/48 的深阴影；右侧信息面板为半透明毛玻璃卡片；强调色 `#E2A45C`、强调亮色 `#F3BE7E`、正文 `#F2EFE8`、次要文字 `#A9B2BE`，与 `assets/design-tokens.json` 逐项一致；字体只用系统字体栈，不加载网络字体。

#### R10 响应式布局

宽度 > 960 px 时为双栏（左舞台、右面板）；≤ 960 px 时改为单列，舞台在上、面板在下；390 × 844 下不得出现横向滚动、文字重叠或被裁切的控件；规格网格在窄屏为两列。

## 3. 第二轮需求（评审追加）

#### R11 爆炸视图

一根 0%–100% 滑杆控制五个部件沿各自方向线性分离，右侧 `output` 显示百分比：底座不动；下灯臂沿自身轴向 0.07 m；转轴关节 0.11 m；上灯臂沿自身轴向 0.15 m；灯罩 + LED 模组沿 (0, 0.19, 0.06) m 方向偏移。100% 时五个部件在画面上互不遮挡，可看清装配关系；桌面光斑中心跟随灯罩水平偏移。

#### R12 部件热点

`hotspots` 里的 5 个热点（环形 LED 光源、转轴关节、触控调光条、配重底座、上灯臂）以圆点叠加在 3D 画布上，每帧用当前视图投影矩阵定位，锚点随对应部件一起做爆炸位移；转到相机背后或画布外时自动隐藏（`aria-hidden="true"`）。悬停 / 聚焦 / 选中时显示名称气泡；点击或键盘激活后弹出说明卡片（标题 + 正文），`×` 按钮、`Esc` 或再次点击空白可关闭。热点可一键整体隐藏。

#### R13 键盘操作

页面级快捷键：`←` `→` 每次改变 yaw 0.12 rad；`↑` `↓` 每次改变 pitch 0.08 rad；`+` / `-` 缩放 10%；`0` 复位视角；`Esc` 关闭热点卡片；双击画布等同复位。当焦点在滑杆等输入控件上时，方向键不得被相机拦截。

#### R14 状态同步与复位

所有控件必须与内部状态双向同步：点击、滑杆输入、键盘与 `window.__showcase.set(...)` 编程调用都要更新 `aria-pressed`、`output` 文本、滑杆位置与按钮文案。复位按钮与 `0` 键在 420 ms 内缓动回到初始视角并关闭热点卡片。

#### R15 可访问性与降级

画布有 `aria-label`；所有按钮为原生 `<button>`、可 Tab 到达并显示 `:focus-visible` 轮廓；输出用 `<output for>`；热点卡片为 `role="status" aria-live="polite"`；`prefers-reduced-motion: reduce` 时关闭自动旋转并去掉控件过渡。WebGL 不可用时显示降级提示（`#fallback`），颜色 / 色温面板与规格区仍可使用，不得抛出未捕获异常。

#### R16 工程约束与自动化验收

成品目录零外链（仅允许 SVG 命名空间与 favicon 的 data URI）、零网络请求、零第三方库、无内联 `style` 属性、无位图与字体文件、无 `fetch / XMLHttpRequest / WebSocket / sendBeacon / importScripts / EventSource`、无 `@import` / `@font-face`、无 `innerHTML / eval / new Function`、无凭证类字样。`js/data.js` 必须由 `assets/product-data.json` 生成并与之深比较一致。随题提供 `tests/selfcheck.mjs`（零依赖自检）与 `tests/e2e_playwright.py`（真实 Chrome 交互测试 + 截图），文档中不得出现未完成标记。

## 4. 需求 → 实现 → 验收映射

| 需求 | 主要实现位置 | 对应 rubric |
|---|---|---|
| R1 模型与尺寸 | `showcase/js/scene.js`（A1 = -22°、A2 = 68°、HEAD / JOINT / PIVOT、`hotspotWorld`）、`geometry.js` | Q1、Q2、Q11 |
| R2 轨道相机 | `showcase/js/app.js`（TARGET / HOME / DIST_MIN / PITCH_MAX、`camera()`） | Q2、Q12 |
| R3 拖拽与自动转台 | `app.js`（`bindPointer`、`frame`、`SPIN`、`autoResumeAt`、减少动效判断） | Q6、Q14 |
| R4 缩放 | `app.js`（wheel 与双指分支、距离钳制） | Q6、Q12 |
| R5 开灯与色温 | `scene.js`（`mats`、`draw`）、`renderer.js`（实体 / 地面 / 光锥着色器） | Q3、Q5、Q12 |
| R6 亮度 | `app.js`（`setDim`、`dimRange`）、`scene.js`（`lampK`） | Q5、Q7、Q13 |
| R7 机身颜色 | `app.js`（`selectColor`）、`style.css`（`.swatch[data-color=…]`） | Q1、Q7 |
| R8 规格区 | `app.js`（`buildUI` 渲染 `#specGrid`）、`js/data.js` | Q1、Q4、Q13 |
| R9 深色舞台视觉 | `style.css`（`:root` 变量与 tokens 一致）、`index.html` | Q1、Q3、Q13 |
| R10 响应式 | `style.css`（960 px 与 460 px 断点） | Q4、Q10 |
| R11 爆炸视图 | `scene.js`（`EXPLODE`、`partModel`）、`app.js`（`explodeRange`） | Q5、Q8、Q14 |
| R12 部件热点 | `app.js`（`updateHotspots`、`openTip`、`closeTip`）、`style.css`（`.hotspot*`、`.tip*`） | Q3、Q9、Q12 |
| R13 键盘操作 | `app.js`（`keydown`、`dblclick`） | Q6、Q9 |
| R14 状态同步与复位 | `app.js`（`syncUI`、`resetView`、`stepTween`） | Q7、Q10、Q14 |
| R15 可访问性与降级 | `index.html`（`aria-label`、`#fallback`）、`style.css`（`:focus-visible`、`prefers-reduced-motion`） | Q3、Q10 |
| R16 工程与验收 | `tests/selfcheck.mjs`、`tests/e2e_playwright.py`、`showcase/screenshots/` | Q11、Q12、Q13、Q14 |

> 映射表说明：rubric 的 14 条按「视觉 Q1–Q4 / 功能 Q5–Q10 / 定量 Q11–Q14」分组，每条给出判定为「是」与「否」的口径、验证方法与证据索引，见 [rubric.md](rubric.md)。

## 5. 约束与非目标

**硬约束**

- 纯静态：只有 HTML + CSS + 原生 JavaScript（经典脚本，无模块打包、无构建步骤），直接双击 `index.html` 即可运行。
- 零外链、零网络请求：不引用 CDN、网络字体、第三方脚本、图片；不调用 `fetch / XMLHttpRequest / WebSocket / sendBeacon / importScripts / EventSource`。
- 零位图、零字体文件：图形全部由 WebGL 实时计算；站点图标为内联 data-URI SVG；界面字体只用系统字体栈。
- 数据驱动：规格、颜色、色温、调光范围、部件与热点文字全部来自 `assets/product-data.json`，`js/data.js` 是它的生成镜像并与之逐字段一致。
- 无内联样式：HTML 中不写 `style="…"`，动态定位由脚本设置 `style.transform`。
- 所有可见文字都是最终成品内容，不出现未完成标记。
- 不泄露任何凭证：页面、脚本、文档中不得出现令牌、密钥、口令或私有接口地址。

**非目标（本轮不做）**

- 不做购物车、价格、下单、支付或登录；「立即购买」类按钮不在本展示台范围。
- 不做真实物理光照仿真（全局光照、软阴影贴图、折射）；用主光 + 补光 + 高光 + 边缘光 + 点光衰减近似。
- 不做多语言切换（界面为简体中文）、不做 URL 路由、不做本地存储持久化。
- 不加载外部 3D 模型（glTF / OBJ）；模型在代码里由参数化几何现场生成。

## 6. 交付物清单

| 类别 | 位置 |
|---|---|
| 原始需求（本文件） | `brief.md` |
| 输入素材 | `assets/product-data.json`、`assets/design-tokens.json`、`assets/orthographic-views.svg`、`assets/design-notes.md` |
| 可参考成品 | `showcase/index.html`、`showcase/style.css`、`showcase/js/{data,math,geometry,renderer,scene,app}.js`、`showcase/README.md` |
| 验收标准 | `rubric.md` |
| 自动化验证 | `tests/selfcheck.mjs`、`tests/e2e_playwright.py`、`showcase/screenshots/`（15 张） |
| 来源、许可与说明 | `SOURCES.md`、`LICENSE`、`VERIFICATION.md`、`DIFFERENTIATION.md`、`README.md` |
