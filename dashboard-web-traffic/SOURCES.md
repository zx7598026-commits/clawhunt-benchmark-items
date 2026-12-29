# 资料来源与原创声明（SOURCES）

## 1. 一句话结论

本目录内全部数据、界面文案、线框图、截图与文档均为**原创**，不含任何真实网站、真实用户或第三方素材；流量数据由确定性生成器 tests/gen_data.mjs 以 seed 20261230 一次性生成，可逐字节复现。

## 2. 虚构站点

- 站点名：栖岸笔记（qiannote.example）——示例域名，不解析、不指向任何真实站点。
- 业务设定：独立内容博客，内容为笔记、专题、指南与周刊；渠道分为直接访问、自然搜索、社交媒体、外部引荐、邮件订阅、付费推广 6 类。
- 10 个页面路径（/、/notes/*、/topics/*、/guides/*、/about、/subscribe 等）与全部标题为自拟演示文案。

## 3. 数据生成

| 项 | 说明 |
|---|---|
| 生成器 | tests/gen_data.mjs（零依赖 Node 脚本，仅用 node:fs / node:path / node:crypto） |
| 随机种子 | 20261230（写入 assets/traffic-data.json 的 meta.seed） |
| 日期范围 | 2026-08-03 → 2026-12-30，共 150 天，升序 |
| 每日结构 | 6 渠道 × 7 字段（visitors / visits / pageviews / bounces / durationSec / engaged / conversions），全部非负整数，共 6,300 格 |
| 时间权重 | hourly.weights：7 × 24 = 168 个 6 位小数权重，总和为 1；周六与周日 20 时权重并列最高（0.013258） |
| 设备占比 | deviceMix：6 渠道 × 3 设备（desktop / mobile / tablet），每渠道三项之和为 1 |
| 页面份额 | pages：10 个页面，share 合计 0.778 |
| 留存 | retention：8 个周队列 × D0–D7，D0 恒为 100.0，静态基准 |
| 异常日 | anomalies：3 条（2026-09-17 峰值、2026-11-03 谷值、2026-12-12 峰值） |
| 产物 | assets/traffic-data.json（223,340 B）及两个镜像 dashboard/js/data.js、dashboard/js/tokens.js |
| SHA-256（traffic-data.json） | a944acfd1d3a6b5ff4e420bd69f9d42dae8afb49b231e4af80490d1660da3d9f |

重新生成（在题包根目录执行 node tests/gen_data.mjs）会同时重写 assets/traffic-data.json、dashboard/js/data.js 与 dashboard/js/tokens.js；生成后自检会校验字节数与哈希。

## 4. 素材清单与来源

| 文件 | 来源 | 说明 |
|---|---|---|
| assets/traffic-data.json | 原创生成 | tests/gen_data.mjs，seed 20261230 |
| assets/design-tokens.json | 原创 | 颜色、字体栈、间距、设备色、热力 8 级色阶、留存色阶阈值 |
| assets/metrics-spec.md | 原创 | 指标口径，与 dashboard/js/metrics.js 对齐 |
| assets/wireframe.svg | 原创 | 手写 SVG 线框图（桌面 1440 + 手机 390 两档），不含脚本、不含位图、不含外链 |
| dashboard/js/*.js、css/style.css、index.html | 原创 | 零第三方库、零字体文件、零位图或图标字体；图标由内联 SVG 路径或文字字符构成 |
| dashboard/screenshots/*.png（13 张） | 原创截图 | 由 tests/e2e_playwright.py 驱动本机 Chrome 对 dashboard/index.html 截取 |

## 5. 未使用的素材

- 无第三方 JS / CSS 库、无 CDN、无外部字体（字体栈仅引用系统字体名）、无位图、无音视频。
- 无真实公司名、品牌名、商标、Logo、人物或用户数据。
- 页面标题、文章主题（远程办公、手冲咖啡、城市漫步、秋季书单等）均为常见生活话题的原创虚构标题，不对应任何真实文章。

## 6. 许可与署名

- 代码：MIT。
- 数据、界面文案、线框图、截图与文档：CC-BY-4.0。
- 署名：**Flow Compass Traffic Dashboard Benchmark Item**。
- 许可全文与适用范围见同目录 LICENSE。

## 7. 可复现性声明

任何人只要持有本目录并在题包根目录依次运行 node tests/gen_data.mjs、node tests/selfcheck.mjs、python -X utf8 tests/e2e_playwright.py，就应得到与 VERIFICATION.md 记录一致的数据哈希、45 / 45 自检结果、104 / 104 断言结果与 13 张截图。Node 版本差异不会影响生成结果（生成器只使用确定性整数与固定种子的伪随机数）。
