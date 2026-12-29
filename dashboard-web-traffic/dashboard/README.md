# 流量罗盘 · 网站流量分析看板（参考成品）

《流量罗盘》是虚构站点「栖岸笔记」的网站流量分析看板：**纯静态、零第三方库、零网络请求、零构建**。直接用浏览器打开 `dashboard/index.html` 即可运行（file:// 即可，无需本地服务器）。

## 30 秒上手

1. 用 Chrome / Edge 打开 `dashboard/index.html`。
2. 顶部筛选栏切换 **时间窗口**（近 7 / 30 / 60 天）、**趋势指标**（访问次数 / 浏览量 / 独立访客 / 转化次数）与 **渠道**（全部渠道 + 6 个渠道）。
3. 点「渠道排行」中任意一行也能筛选该渠道；再点一次同一行或按 `Esc` 取消。
4. 右上角「深色主题 / 浅色主题」切换明暗；「导出 CSV」按当前窗口与渠道导出逐日数据。
5. 「热门页面」表头「浏览量 ↓」可切换升/降序（升序时保留原排名列）。

## 界面结构（自上而下）

| 区块 | 内容 |
|---|---|
| 顶栏 | 品牌标记、「栖岸笔记 · 虚构站点 · 演示数据」、主题切换、导出 CSV |
| 筛选栏 | 时间窗口（7 / 30 / 60 天）、趋势指标下拉、渠道 chip、窗口说明（当前窗口 → 上一窗口 → 渠道） |
| 核心指标 | 6 张 KPI 卡：独立访客、访问次数、浏览量、平均访问时长、跳出率、转化率；每张卡带环比徽标（好 / 坏 / 持平）、计算式与完整 aria-label |
| 流量趋势 | Canvas 折线 + 面积图：本期实线、上一窗口虚线、异常日垂直虚线与 ▲/▼ 标记、悬浮提示框、异常日说明列表 |
| 设备分布 | Canvas 环形图 + 图例（桌面端 / 手机 / 平板，访问次数与占比） |
| 渠道排行 | 6 个渠道按访问次数降序的条形列表（始终全渠道对比，可点击联动筛选） |
| 转化漏斗 | 4 步：访问次数 → 多页访问 → 深度互动 → 完成转化，带「较上一步 / 占首步」 |
| 分时热力图 | 7 星期 × 24 小时共 168 格，8 级色阶，峰值格描边并显示时间与约数 |
| 留存队列 | 8 个周队列 × D0–D7 的留存率热力表（静态基准数据） |
| 热门页面 | 10 行页面表：原排名、标题与路径、浏览量、占比；可按浏览量切换排序 |
| 页脚 | 虚构数据与零依赖声明 |

## 交互与可访问性

- 首次 `Tab` 聚焦「跳到主要内容」跳转链接；所有控件为原生 `button` / `select`，可用 `Enter` / `Space` 触发。
- `Esc`：清除渠道筛选并聚焦「全部渠道」chip。
- 关键状态用 `aria-pressed` 标记；Canvas 图表都带随数据更新的 `aria-label`；热力格与留存格带 `title` 与 `aria-label` 精确数值；`#status-live` 礼貌播报筛选与导出结果。
- 主题：浅色与深色两套变量（`html[data-theme]`），浅色正文对比度 16.65:1、次要文字 7.58:1；深色正文 15.89:1、次要文字 7.88:1。
- 动效：`prefers-reduced-motion: reduce` 时关闭过渡与动画，功能不变。
- 响应式断点：≤ 1100 px 时 KPI 由 6 列改 3 列、双栏改单栏；≤ 720 px 时 KPI 改 2 列，热力图、留存表与页面表在各自容器内横向滚动，页面本身无横向溢出。

## 调试接口（供验收脚本读取，不参与界面逻辑）

`window.__dash`：

- `state`：`{ days, channel, metric, theme, sortDir }`。
- `getAgg()`：当前聚合结果（当前窗口 / 上一窗口 / 逐日序列 / 上一窗口逐日序列）。
- `getTrendModel()`：`{ labels, values, prevValues, anomalies, metric, metricLabel }`。
- `getLastCsv()`：最近一次「导出 CSV」生成的完整文本。
- `setDays(d)`、`setChannel(ch)`、`setMetric(m)`、`setTheme(t)`、`toggleSort()`、`exportCsv()`：与界面按钮等价的动作。

## 文件结构

```text
dashboard/
├── index.html          单页骨架（静态语义结构，无内联样式）
├── README.md           本文件
├── css/style.css       主题变量、布局、组件与响应式（约 300 行）
├── js/
│   ├── data.js         window.TRAFFIC_DATA（assets/traffic-data.json 的镜像）
│   ├── tokens.js       window.DASH_TOKENS（assets/design-tokens.json 的镜像）
│   ├── metrics.js      指标纯函数引擎（UMD：window.TrafficMetrics / module.exports）
│   ├── charts.js       Canvas 2D 绘图（趋势折线 + 面积、设备环形图、整齐刻度）
│   └── app.js          状态、渲染与事件绑定
└── screenshots/        13 张验收截图（桌面 10 张 + 手机 3 张）
```

## 数据与口径

- 数据：`assets/traffic-data.json`，由 `tests/gen_data.mjs`（seed 20261230）确定性生成，同时重写 `dashboard/js/data.js` 与 `dashboard/js/tokens.js` 两个镜像。修改 `assets/design-tokens.json` 或生成器后，在题包根目录运行 `node tests/gen_data.mjs` 重新同步。
- 口径：见 `../assets/metrics-spec.md`（窗口、取整、KPI、排行、设备、热力、漏斗、页面、留存、异常日、CSV）。四舍五入一律 0.5 进位。

## 许可

- 代码：MIT（见题包根目录 `LICENSE`）。
- 数据、界面文案、截图与文档：CC-BY-4.0，署名 `Flow Compass Traffic Dashboard Benchmark Item`。
- 站点、页面、渠道与全部数值均为原创虚构内容，不含任何真实网站、用户或业务数据。
