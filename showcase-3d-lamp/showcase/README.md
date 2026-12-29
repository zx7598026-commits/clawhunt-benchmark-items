# 「拾光」护眼台灯 SG-L1 · 3D 产品展示台（成品）

原生 WebGL 实时渲染的产品展示页，**零第三方库、零外链、零构建步骤**：双击 `index.html` 即可在浏览器中打开。

## 怎么打开

- 直接双击 `index.html`（`file://` 即可，不依赖网络与本地服务器）。
- 或在本目录运行 `python -m http.server 8000`，再用浏览器打开本机 8000 端口的首页。
- 需要支持 WebGL 1.0 的现代浏览器（Chrome / Edge / Firefox / Safari 均可）。无法启用 WebGL 时页面会显示提示，规格与调节面板仍可使用。

## 可以做什么

| 操作 | 效果 |
|---|---|
| 鼠标 / 单指拖动画面 | 绕台灯旋转视角（俯仰角限制在 -5° ~ 62°），松手 3 秒后恢复自动旋转 |
| 滚轮 / 双指捏合 | 缩放（1.6 m ~ 4.2 m） |
| 键盘 `←` `→` `↑` `↓` | 微调水平角 / 俯仰角；`+` `-` 缩放；`0` 复位视角；`Esc` 关闭热点说明 |
| 机身颜色：月白 / 黛蓝 / 松绿 | 机身与点缀件换色 |
| 色温：暖光 3000K / 自然光 4000K / 冷白 5000K | 环形 LED、灯罩底部发光、桌面光斑与光锥同步变色 |
| 亮度滑杆（5%–100%，步进 5） | 发光强度、光斑亮度与受光面照明同步变化 |
| 爆炸视图滑杆（0%–100%） | 底座不动；下灯臂、转轴关节、上灯臂、灯罩依次分离，热点随部件移动 |
| 灯光开关 | 关灯后 LED 熄灭、光斑与光锥消失，仅保留环境光塑形 |
| 热点开关 + 点击热点圆点 | 显示 / 隐藏 5 个部件热点；点击弹出该部件说明卡片 |
| 复位视角 | 420 ms 缓动回到初始视角（水平 0.62 rad、俯仰 0.20 rad、距离 1.78 m） |

## 文件结构

```
showcase/
├── index.html          页面骨架（无内联样式，脚本按依赖顺序加载）
├── style.css           样式（设计令牌来自 assets/design-tokens.json，含响应式与减少动效偏好）
├── js/
│   ├── data.js         由 assets/product-data.json 生成的唯一数据镜像（window.SHIGUANG_DATA）
│   ├── math.js         4×4 矩阵、透视、lookAt、求逆、法线矩阵、投影（window.SGM.M4）
│   ├── geometry.js     盒体、车削体、圆柱、圆环、平面、截锥网格生成（window.SGG）
│   ├── renderer.js     三套着色器：实体（主光 + 补光 + 高光 + 边缘光 + 台灯点光）、地面光斑 / 阴影、光锥（window.SGR）
│   ├── scene.js        台灯建模：底座、下灯臂 22°、转轴、上灯臂 68°、灯罩、环形 LED、爆炸偏移、热点锚点（window.SGScene）
│   └── app.js          状态、相机、指针 / 滚轮 / 键盘交互、控件绑定、热点投影、window.__showcase 调试接口
└── README.md
```

## 尺寸与角度从哪来

所有数值取自 `assets/product-data.json`（`dimensions` 与 `specs`）：高 420 mm、灯罩 Ø180 mm、底座 Ø160 mm、底座厚 26 mm、下灯臂 300 mm 后倾 22°、上灯臂 280 mm 前倾 68°、灯臂截面 22 × 16 mm、转轴半径 17 mm。三视图见 `assets/orthographic-views.svg`。

## 调试接口（供自动化验收使用）

`window.__showcase` 暴露：`state`（只读副本）、`set({colorId, cctId, lampOn, dim, explode, hotspotsOn, autoRotate, yaw, pitch, dist})`、`selectColor(id)`、`setCct(id)`、`setLamp(bool)`、`setDim(n)`、`setExplode(0..1)`、`setHotspots(bool)`、`setAutoRotate(bool)`、`setView({yaw, pitch, dist})`、`resetView()`、`openTip(id)`、`closeTip()`、`hotspotScreen(id)`（返回热点在画布内的像素坐标与可见性）、`drawOnce()`、`ready`、`errors`。

URL 查询参数（便于截图与复现）：`?static=1`（关闭自动旋转）、`color=`、`cct=`、`lamp=0|1`、`dim=`、`explode=0..100`、`hotspots=0|1`、`yaw=`、`pitch=`、`dist=`。

## 自检

在题目根目录运行 `node tests/selfcheck.mjs`（数据一致性、禁用项扫描、尺寸几何、数学库、素材标注），以及 `python tests/e2e_playwright.py`（真实 Chrome 交互与截图，需要本机已装 Playwright 与 Chrome）。

## 许可

代码 MIT；文档与美术（含本页文字与 `index.html` 中的品牌设定）CC-BY-4.0。品牌「拾光照明」与产品「拾光护眼台灯 SG-L1」为虚构示例。
