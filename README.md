# ClawHunt Visual Coding 评测题库（原创）

本仓库收录十八道完全原创的「Visual Coding」评测题，一题一个目录。每题都是四部分齐全的完整评测题：**原始需求（两轮或三轮演进）+ 输入素材 + 可运行参考成品 + 14 条是/否 rubric**，并附素材来源、许可、验证记录与去重说明。

## 题目一览

| 目录 | 题目 | 场景 · 题型 | 参考成品 | 零依赖自检 | 浏览器端到端 |
|---|---|---|---|---|---|
| [`platformer-gear-postman/`](platformer-gear-postman/) | 《齿轮小邮差》 | Visual Coding · 网页游戏 · 平台跳跃 · 专家 | 纯静态 Canvas 2D 平台跳跃游戏：3 关 + 双阶段 Boss「发条巨鸦」+ 14 种 WebAudio 合成音效 + 手机触摸面板 + localStorage 最佳记录 | `node tests/selfcheck.mjs` → **84 / 84** | `python tests/e2e_playwright.py` → **39 / 39** |
| [`corporate-site-qinghe/`](corporate-site-qinghe/) | 《青禾庭院设计工作室》品牌官网 | Visual Coding · 网站开发 · 企业官网 · 中等 | 纯静态 6 页官网：深浅双主题无闪回 + 预算估算器纯函数 + 表单校验与本地记录 + 响应式 + 可访问性 | `node tests/selfcheck.mjs` → **157 / 157** | `python tests/e2e_playwright.py` → **62 / 62** |
| [`projectile-motion-lab/`](projectile-motion-lab/) | 《弹道实验室 · 抛体运动仿真台》 | Visual Coding · 物理与工程仿真 · 抛体运动 · 专家 | 纯静态互动实验台：四颗星球重力 + 解析解与 RK4 数值积分（二次阻力 + 风）+ 最多 3 发叠加对比 + 高度/速率双曲线 + 五关靶心挑战计分 + CSV 与 0.1 s 数据表导出 | `node tests/selfcheck.mjs` → **337 / 337** | `python -X utf8 tests/e2e_playwright.py` → **111 / 111** |
| [`corporate-site-chengchuan/`](corporate-site-chengchuan/) | 《澄川储能 · 工商业储能系统官网》 | Visual Coding · 网站开发 · 企业官网 · 专家 | 纯静态 6 页数据驱动官网：3 款储能产品 11 行对比表 + 配变容量选型向导 + 峰谷套利收益测算（纯函数引擎）与 10 年累计净收益 canvas 曲线 + 10 条案例筛选/排序/汇总 + 询价校验与报价编号 + 本机记录 20 条 + 深浅主题与移动端 | `node tests/selfcheck.mjs` → **570 / 570** | `python -X utf8 tests/e2e_playwright.py` → **206 / 206** |
| [`platformer-tide-lamplighter/`](platformer-tide-lamplighter/) | 《潮汐提灯人》 | Visual Coding · 网页游戏 · 平台跳跃 · 专家 | 纯静态 Canvas 2D 平台跳跃游戏：3 关（萤贝 14 / 20 / 9）+ 提灯滑翔与灯油管理 + 碎木台 / 潮汐浮标 / 风带 + 第三关大潮追击 + S / A / B / C 评级与 localStorage 三项最优 + WebAudio 合成音效 + 手机触摸面板 + 真实按键通关机器人 | `node tests/selfcheck.mjs` → **258 / 258** | `python -X utf8 tests/e2e_playwright.py` → **138 / 138** |
| [`showcase-3d-lamp/`](showcase-3d-lamp/) | 《「拾光」护眼台灯 · 3D 产品展示台》 | Visual Coding · 3D 场景 · 产品展示 · 中等 | 纯静态原生 WebGL 1.0 3D 产品展示台：零第三方库手写矩阵 / 几何 / 三套着色器 + 轨道相机拖拽 / 滚轮 / 双指 / 键盘 + 自动转台 + 机身三色与三档色温 + 亮度滑杆 + 五部件爆炸视图 + 5 个投影热点与说明卡片 + 响应式与减少动效 | `node tests/selfcheck.mjs` → **45 / 45** | `python -X utf8 tests/e2e_playwright.py` → **33 / 33** |
| [`dashboard-web-traffic/`](dashboard-web-traffic/) | 《流量罗盘 · 网站流量分析看板》 | Visual Coding · 数据看板 · 网站流量分析 · 专家 | 纯静态网站流量分析看板：150 天 × 6 渠道 × 7 字段确定性数据 + 6 项 KPI（0.5 进位与环比好/坏）+ Canvas 2D 趋势折线面积图（上一窗口虚线、异常日标注、悬浮提示）与设备环形图 + 始终全渠道的渠道排行联动 + 4 步漏斗 + 7×24 分时热力（并列峰值遍历取第一）+ 静态留存队列 + 热门页面排序保留原排名 + CSV 导出 + 双主题与键盘无障碍 | `node tests/selfcheck.mjs` → **45 / 45** | `python -X utf8 tests/e2e_playwright.py` → **104 / 104** |
| [`tideshore-talent-port-jobsite/`](tideshore-talent-port-jobsite/) | 《汐岸人才港 · 澜港滨海文旅产业园区招聘平台》 | Visual Coding · 网站开发 · 招聘求职 · 专家 | 纯静态单页招聘平台：30 条虚构职位（5 类别 × 5 城市 × 3 性质 × 4 经验）+ 关键词与 5 组组合筛选 + 3 种排序（最新 / 薪资上限降序 / 匹配度）+ 6 条/页分页 + 列表↔详情联动 + 内存收藏与仅看收藏 + 2 张内联 SVG 柱状图 + 7 字段申请校验与 AP-YYYYMMDD-NNNN 回执编号 + 深浅主题与 390px 手机端 | `node verify.mjs` → **206 / 206** | `node tests/e2e_cdp.mjs` → **22 / 22** |
| [`chenwu-soy-milk-shop-sim/`](chenwu-soy-milk-shop-sim/) | 《晨雾豆浆铺 · 街角早餐店经营模拟》 | Visual Coding · 网页游戏 · 经营模拟 · 中等 | 纯静态 30 天回合制经营模拟：每日「采购备货 → 定价上架 → 营业结算」三步 + 12 款早餐商品（按口碑解锁）+ 12 种固定种子街区事件 + 口碑与客流模型 + 180 分钟产能 + S / A / B / C / 破产评级 + 2 张内联 SVG 图表（资金走势、每日销量）+ 流水日志 + 深浅主题与 390px 手机端 | `node verify.mjs` → **227 / 227** | `node tests/e2e_cdp.mjs` → **26 / 26** |
| [`stardust-theater-particles/`](stardust-theater-particles/) | 《星屑剧场 · SVG 粒子光影互动展台》 | Visual Coding · SVG 与动画 · 粒子效果 · 中等 | 纯静态内联 SVG 粒子展台：12 个场景预设（6 种行为）+ 固定种子 LCG 与 60Hz 固定步长物理 + 6 个实时调节滑块 + 点击 / 拖动 24 颗爆发粒子 + 6 项实时统计 + 深浅主题 + 帮助弹窗与焦点管理 + prefers-reduced-motion 暂停载入 + 390px 手机端 | `node verify.mjs` → **297 / 297** | `node tests/e2e_cdp.mjs` → **26 / 26** |
| [`wave-propagation-lab/`](wave-propagation-lab/) | 《澜图波动实验室 · 波动传播交互仿真台》 | Visual Coding · 物理与工程仿真 · 波动传播 · 中等 | 纯静态二维波动传播仿真台：120 × 80 网格 Canvas 2D 七档色带 + 确定性显式差分引擎（fixed / free / absorbing 三种边界、矩形障碍、脉冲 / 谐波 / 平面波三类波源）+ 12 个工况预设 + 5 项实时滑块 + 点击 / 拖动注波 + 6 项实时统计与能量折线 + 色带显示增益 colorGain + 深浅主题与无障碍 | `node verify.mjs` → **570 / 570** | `node tests/e2e_cdp.mjs` → **29 / 29** |
| [`hongpu-matchworks/`](hongpu-matchworks/) | 《虹珀棋园 HONGPU MATCHWORKS · 消除解谜网页游戏》 | Visual Coding · 网页游戏 · 消除解谜（三消） · 中等 | 纯静态 8 × 8 DOM 棋盘三消解谜：64 个 `button.cell` + CSS 变量绘制 7 种元素 + 固定 LCG 确定性引擎（初始生成避开三连、交换 / 匹配 / 特殊块引爆 / 下落补位 / 无解重排 / 三类目标）+ 四类特殊块（横纵直线块、爆炸块、万能块）+ 12 关 l01–l12（5–7 色、三类目标、4 关带固定石头）+ 提示一步 / 暂停 / 重开 / 12 关切换 + 点击 / 拖动 / 键盘三种操作 + 深浅主题与 44px 触控 + 390px 手机端 | `node verify.mjs` → **705 / 705** | `node tests/e2e_cdp.mjs` → **36 / 36** |
| [`qingheng-greenway-chart-replica/`](qingheng-greenway-chart-replica/) | 《一城绿道，十二个月的夜骑曲线 · 参考设计复刻》 | Visual Coding · 数据图表复刻 · 参考设计稿复刻 · 专家 | 纯静态内联 SVG 数据图表复刻：1200 × 1600 原创矢量参考稿 + 48 条记录（12 月 × 4 绿道）+ 4 张 KPI 卡 + 4 个图表（趋势折线面积、排名条形、月度堆叠、夜骑占比热力格）+ 几何常量与 `niceTicks` 刻度算法可复算 + 悬停 / 键盘读数 + 图例系列开关 + 图表 ↔ 数据表切换 + 筛选 / 4 种排序 / 复位 + 响应式与减少动效 | `node verify.mjs` → **737 / 737** | `node tests/e2e_cdp.mjs` → **61 / 61** |
| [`xianyue-vinyl-night-market/`](xianyue-vinyl-night-market/) | 《弦月唱片行「黑胶夜市 2027」· 设计稿像素级复刻》 | Visual Coding · 视觉复刻 · 参考设计复刻 · 设计稿像素级复刻 · 专家 | 纯静态单页活动官网复刻：1440 × 4820 原创矢量参考稿 + 18 语义色 + 12 列栅格几何常量 + 8 组阵容 / 12 个摊位 / 3 档票 / 6 条 FAQ 确定性数据 + 阵容舞台 × 日期筛选 + 摊位品类筛选 + 两日时间表 tab（键盘左右键）+ 票档步进与满 500 减 40 合计 + FAQ 手风琴 + 内联 SVG 主视觉（黑胶 + 月相 + 轨道）+ ticker 与减少动效 + 响应式与 44px 触控 | `node verify.mjs` → **671 / 671** | `node tests/e2e_cdp.mjs` → **59 / 59** |
| [`wugang-night-talk-caption-studio/`](wugang-night-talk-caption-studio/) | 《雾港夜话》第 7 期〈末班渡轮〉· 字幕条动效工作台 | Visual Coding · 代码生成视频 · 字幕条 · 专家 | 纯静态 Canvas 2D 字幕条工作台：19 条台词 / 4 种样式与入退场动效 / 程序绘制 960×540 夜港背景 / 自绘时间轴点击与拖动 seek / 逐条编辑与超长校验 / 导出当前帧 PNG / 1440 两栏与 390 单列 | `node verify.mjs` → **127 / 127** | `node tests/e2e_cdp.mjs` → **52 / 52** |
| [`yunling-mineral-hall/`](yunling-mineral-hall/) | 《云岭矿物馆 · 晶体与岩层可交互 3D 展厅》 | Visual Coding · 3D 场景 · 可交互展厅 · 困难 | 纯静态原生 WebGL 1.0 第一人称 3D 展厅：3 个相连展厅 + 2 条连廊 / 10 件程序化展品 / 键盘·按钮·拖动·28 秒导览漫游与撞墙夹取 / 3D→屏幕热点按深度收敛（≤13 m 胶囊、更远圆点）与 44 px 最近锚点拾取 / 资料卡五入口联动 / 小地图 / 日光与夜展 / WebGL 降级 / reduced-motion / 1440 两栏与 390 单列 | `node verify.mjs` → **150 / 150** | `node tests/e2e_cdp.mjs` → **87 / 87** |
| [`inkland-particles/`](inkland-particles/) | 《墨岭 · 粒子山水台》 | Visual Coding · 3D 场景 · 粒子艺术 · 专家 | 纯静态原生 WebGL 1.0 点精灵水墨粒子山水：12000 颗墨点四形态（远山叠嶂 / 飞瀑流泉 / 墨梅疏影 / 云气散锋）× 三色板 + 72 秒 9 节拍展演 + 毛笔力场（聚墨 / 飞白）+ 轨道相机 + 6000 / 12000 / 20000 三档 + 可手算的确定性粒子引擎（mulberry32 / 墨色分档 / 投影 / digest / timelineAt） | `node verify.mjs` → **168 / 168** | `node tests/e2e_cdp.mjs` → **50 / 50** |
| [`tideway-traffic-signal-lab/`](tideway-traffic-signal-lab/) | 《潮汐大道 · 信号交叉口车流仿真台》 | Visual Coding · 物理与工程仿真 · 交通流 · 困难 | 纯静态 Canvas 2D 交通流微观仿真台：四进口道各 2 条直行车道 + 两相位六段信号（NS / EW 绿 → 黄 → 全红，含 offset）+ IDM 跟驰与红灯停止线约束 + 黄灯两难区 + mulberry32 确定性到达表 + 3 场景 × 3 配时方案 9 组 600 s 仿真（通过量 / 延误 / 排队 / LOS A–F 可逐项复算）+ 俯视图与时序图双画布 + 时间轴拖动重放、速度档、车辆检视与全套键盘 | `node verify.mjs` → **143 / 143** | `node tests/e2e_cdp.mjs` → **83 / 83** |

十八题在题型（平台跳跃游戏 ×2 vs 企业官网 ×2 vs 物理教育仿真（单抛体 vs 交通流微观仿真） vs 实时 3D 产品展示 vs 数据看板 vs 招聘求职平台 vs 回合制经营模拟 vs SVG 粒子动效展台 vs 二维网格场仿真（波动传播） vs 格子棋盘消除解谜 vs 参考设计稿复刻的数据图表 vs 整页活动官网设计稿像素级复刻）、交付物（Canvas 单页游戏 ×2 vs 静态多页站点 ×2 vs 交互式数值仿真台 vs 原生 WebGL 单页展示台 vs 纯 DOM + Canvas 2D 图表的分析看板 vs 纯 SVG 图元动效展台 vs Canvas 2D 逐格填色的波场仿真台）、素材与验证方式上均不重叠；两题平台跳跃在题材（蒸汽机械齿轮工坊 vs 潮汐海岬奇幻）、核心机制（双阶段 Boss 战 vs 提灯滑翔 + 灯油管理 + 大潮追击）、角色与关卡上也不同，两题企业官网之间在行业（庭院景观 vs 工商业储能）、页面骨架、交互引擎（无计算引擎 vs 真算的纯函数引擎）与素材策略上均有实质差异，《「拾光」护眼台灯》则以手写 WebGL 渲染管线、3D 投影热点与爆炸装配为独有核心；《流量罗盘》是仓库首个数据分析看板题，以 6,300 格确定性数据的统一口径（0.5 进位、并列峰值遍历规则、派生指标先取整再算占比）、八区块联动、CSV 逐字节导出与全键盘 / 减少动效可访问性为独有核心，详见各自的 `DIFFERENTIATION.md`。《汐岸人才港》是仓库首个招聘求职题，以 30 条确定性职位数据、5 组组合筛选与匹配度排序、申请表单逐字段校验与回执编号、31 组对比度 ≥ 4.5:1 的深浅双主题为独有核心。《晨雾豆浆铺》是仓库首个经营模拟游戏题，与两道平台跳跃（动作手感、关卡与 Boss / 滑翔机制）不同，考的是 30 天回合制经营闭环：12 款商品按口碑解锁、12 种固定种子街区事件、180 分钟产能、口碑与客流模型、S / A / B / C / 破产评级，以及两张内联 SVG 图表与流水日志的逐日联动，详见 `chenwu-soy-milk-shop-sim/DIFFERENTIATION.md`。《星屑剧场》是仓库首个纯 SVG 图元粒子与动效展台题，与平台跳跃（动作手感 / 关卡）、经营模拟（回合决策）、3D 展示（WebGL 管线）和物理仿真（单抛体解析解与数值积分）都不同，以可手算的确定性粒子引擎（LCG + 六种行为 + 固定步长积分 + wrap / respawn 边界）、12 个场景预设、6 个滑块实时调参、点击 / 拖动爆发与 6 项实时统计为独有核心，详见 `stardust-theater-particles/DIFFERENTIATION.md`。《澜图波动实验室》是仓库首个二维网格偏微分场仿真题，与单抛体物理仿真（解析解 + RK4）和 SVG 粒子展台（独立粒子互不耦合）不同，以 120 × 80 格点的显式差分波动引擎、三种边界（固定 / 自由 / Mur 吸收）、矩形障碍、脉冲 / 谐波 / 平面波三类波源、12 个工况预设、5 项实时调节、色带显示增益与 570 项自检 + 29 项无头浏览器验收为独有核心，详见 `wave-propagation-lab/DIFFERENTIATION.md`。《虹珀棋园》是仓库首个格子棋盘消除解谜（三消）游戏题，也是首个「回合式离散状态转移 + 整数计分 + 固定 LCG 确定性重演」的题：8 × 8 的 64 个 `button.cell`（零 Canvas / WebGL / 位图），交换相邻两格形成三连，四类特殊块在连锁中逐格引爆，12 关覆盖 5–7 色、三类目标与 4 关固定石头，无解自动重排，l01 按提示 18 步走到 1005 分的操作序列可被引擎逐格复算，配 705 项自检 + 36 项无头浏览器验收与 9 张截图，详见 `hongpu-matchworks/DIFFERENTIATION.md`。
《墨岭 · 粒子山水台》是仓库第二道 3D 场景原生 WebGL 1.0 题、首个「3D 粒子艺术」题：与《星屑剧场》（2D 内联 SVG 图元、数百颗粒子、无相机）不同，本题以单个 gl.POINTS 绘制调用渲染 1.2 万颗软圆点水墨粒子，考四形态生成器、墨分五色分档、弹簧 + 阻尼 + 流场 + 毛笔力场积分、透视轨道相机与 9 节拍相机 / 形态 / 色板联合展演；与《拾光台灯》（单件产品网格）、《云岭矿物馆》（第一人称漫游展厅）同为原生 WebGL 1.0 但渲染对象与交互完全不同，且引擎纯函数可手算、可复算（verify 168 项 + e2e 50 项），详见 `inkland-particles/DIFFERENTIATION.md`。
《一城绿道，十二个月的夜骑曲线》是仓库首个「参考设计复刻 · 数据图表复刻」题：委托方给出 1200 × 1600 原创矢量参考设计稿、设计规格与 48 条确定性数据，考的是按参考稿逐项对齐版式网格、配色、字阶、刻度与图形几何并把坐标换算写成可复算的纯函数；与开放式分析看板《流量罗盘》（Canvas 2D 多区块联动、CSV 导出）和粒子动效《星屑剧场》（持续运动）不同，本题全部图形为 `app.js` 按数据现场生成的内联 SVG（零 Canvas、零位图），`reference.svg` 自带 `data-chart` / `data-value` / `data-kpi` 属性构成「参考稿 ↔ 引擎 ↔ 页面 DOM」三方一致的验收链，配 737 项自检 + 61 项无头浏览器验收与 13 张截图，详见 `qingheng-greenway-chart-replica/DIFFERENTIATION.md`。
《弦月唱片行「黑胶夜市 2027」》是仓库第二道「参考设计复刻」题，也是第一道「设计稿像素级复刻」题：与《一城绿道》复刻数据图表（坐标系、刻度、图例与数据表）不同，本题复刻的是一张 1440 × 4820 的整页活动官网设计稿——页头、巨型叠排 hero 与内联 SVG 主视觉（黑胶 + 月相 + 轨道）、滚动 ticker、阵容 4×2、摊位 4×3、两日时间表、三档票务与 6 条 FAQ，考的是按设计规格对齐 12 列栅格、字阶、卡片、四态样式与断点，并补齐舞台 × 日期筛选、摊位筛选、时间表 tab、票务步进满减与手风琴五类交互；`reference.svg` 带 `data-section` / `data-lineup` / `data-vendor` / `data-ticket` / `data-faq` 属性，与 `assets/data.json`、`site/app.js` 纯函数和页面 DOM 构成四方一致验收链，配 671 项自检 + 59 项无头浏览器验收与 12 张截图，详见 `xianyue-vinyl-night-market/DIFFERENTIATION.md`。
《雾港夜话》第 7 期〈末班渡轮〉· 字幕条动效工作台是仓库第一道「代码生成视频 · 字幕条」题：以虚拟时间 `t` 驱动的逐帧确定性渲染为核心——19 条原创台词、4 种字幕条样式（名牌条 / 引语条 / 对话条 / 章节角标）各带入退场动效，叠加在 Canvas 2D 现场绘制的夜港背景上；`assets/rules.md` 公式、`site/app.js` 纯函数（`captionsAt` / `easeValue` / `frameState` / `overflowInfo` / `formatTime`）与 `assets/worked.json` 手算样例三方逐值一致；配 127 项自检 + 52 项无头浏览器验收与 9 张截图，详见 `wugang-night-talk-caption-studio/DIFFERENTIATION.md`。

《云岭矿物馆 · 晶体与岩层可交互 3D 展厅》是仓库第一道「第一人称多厅漫游 + 可交互展品」的原生 WebGL 1.0 3D 展厅题：与《「拾光」护眼台灯》轨道相机展示单件产品不同，本题考在三个相连展厅与两条连廊里自由走动（W/A/S/D/Q/E、屏幕按钮、拖动、28 秒导览）时的透视投影、撞墙夹取与门洞穿行，10 件展品每帧投影为可点热点并按深度收敛（≤13 m「圆点 + 展品名」胶囊、更远只留圆点），点热点与点画布共用 44 px 最近锚点拾取；`assets/rules.md` 公式、`showcase/app.js` 纯函数与 `assets/worked.json` 三方逐值一致（另有独立 float64 复算），配 150 项自检 + 87 项无头 Chrome 端到端验收（含 28 秒真实导览、390 触控模拟、WebGL 降级、reduced-motion）与 12 张截图，详见 `yunling-mineral-hall/DIFFERENTIATION.md`。

《潮汐大道 · 信号交叉口车流仿真台》是仓库第一道「交通流 · 信号交叉口微观仿真」题：与《弹道实验室》（独立抛体、解析解 + RK4）、《澜图波动实验室》（连续介质网格场）、《雾港夜话》（虚拟时间插值播放）不同，本题是多车耦合的 IDM 跟驰（自由流项 + 跟驰交互项 + 红灯停止线项，加速度钳制 [−6, A]）叠加两相位六段信号与黄灯两难区判定，固定步长 0.2 s 从 0 s 重放到任意时刻；3 场景 × 3 配时方案共 9 组 600 s 仿真的通过量 / 平均延误 / 平均排队 / 最大排队 / 服务水平与 digest 全部写入 `assets/worked.json` 并可被第三方脚本逐项复算，配 143 项自检 + 83 项无头 Chrome 端到端验收与 8 张截图，详见 `tideway-traffic-signal-lab/DIFFERENTIATION.md`。


## 每题目录结构

```text
<item>/
├── README.md              四部分导航、30 秒上手、目录结构、授权
├── brief.md               原始需求（两轮演进 + R 编号 + R→实现→rubric 映射表）
├── assets/                输入素材（设计规范 / 数据 / 线框图 / 说明）
├── game/、site/、showcase/、dashboard/ 或 wave/  可运行参考成品 + 自己的 README + 截图（dashboard/ 另含 css/、js/、screenshots/）
├── tests/
│   ├── selfcheck.mjs      零依赖自检（只需 Node）
│   ├── pilot.js           真实按键通关机器人 Node 入口（仅《潮汐提灯人》，调用 pilot_driver.py）
│   ├── e2e_playwright.py  浏览器端到端验收（Playwright + 本机 Chrome/Edge）
│   ├── e2e_cdp.mjs        浏览器端到端验收（Node 22+ 内置 WebSocket + 本机 Chrome 无头 CDP，零 npm 依赖；《汐岸人才港》《晨雾豆浆铺》《星屑剧场》《澜图波动实验室》《虹珀棋园》《一城绿道》《弦月唱片行》《雾港夜话》《云岭矿物馆》《墨岭 · 粒子山水台》《潮汐大道》）
│   └── shots_cdp.mjs      归档截图（同一 CDP 方式，零依赖；《晨雾豆浆铺》《星屑剧场》《澜图波动实验室》《虹珀棋园》《一城绿道》）
├── rubric.md              14 条「是/否」rubric（视觉 4 / 功能 6 / 定量 4）
├── SOURCES.md             素材来源、授权与虚构声明
├── LICENSE                MIT（代码）+ CC-BY-4.0（非代码内容）
├── VERIFICATION.md        复跑方法、最近一次实测结果、未能自动验证项
├── DIFFERENTIATION.md     去重与差异化说明
└── 截图                   齿轮小邮差与潮汐提灯人在 game/screenshots/（各 16 张）；青禾官网、弹道实验室与澄川储能在 screenshots/（各 11 张）；拾光台灯在 showcase/screenshots/（15 张）；流量罗盘在 dashboard/screenshots/（13 张）；晨雾豆浆铺、汐岸人才港、星屑剧场、澜图波动实验室与虹珀棋园在各自 screenshots/（各 9 张）；《一城绿道》在 screenshots/（13 张：7 张归档 + 6 张 e2e 运行时）；《弦月唱片行》在 screenshots/（12 张：10 张归档 + 2 张 e2e 运行时）；《雾港夜话》在 screenshots/（9 张，e2e 运行时写出）；《云岭矿物馆》在 screenshots/（12 张，e2e 运行时写出：1440 九张 + 390 三张）；《墨岭》在 screenshots/（9 张：7 张 1440×900 四形态三色板实渲染 + 390 手机全页 + 无 WebGL 降级）；《潮汐大道》在 screenshots/（8 张：1440 六张 + 390 全页 + reduced-motion）
```

## 快速验证

```bash
# 《齿轮小邮差》：参考成品可直接用浏览器打开 game/index.html，或：
cd platformer-gear-postman
python -m http.server 8791 --bind 127.0.0.1 --directory game
node tests/selfcheck.mjs                 # 84 / 84
python tests/e2e_playwright.py           # 39 / 39（需 Python 3.9+、playwright、本机 Chrome/Edge）

# 《青禾庭院》官网：
cd corporate-site-qinghe
python -m http.server 8792 --bind 127.0.0.1 --directory site
node tests/selfcheck.mjs                 # 157 / 157
python tests/e2e_playwright.py           # 62 / 62

# 《弹道实验室 · 抛体运动仿真台》：
cd projectile-motion-lab
python -m http.server 8891 --bind 127.0.0.1 --directory site
node tests/selfcheck.mjs                 # 337 / 337
python -X utf8 tests/e2e_playwright.py   # 111 / 111

# 《澄川储能 · 工商业储能系统官网》：
cd corporate-site-chengchuan
python -m http.server 8893 --bind 127.0.0.1 --directory site
node tests/selfcheck.mjs                 # 570 / 570
python -X utf8 tests/e2e_playwright.py   # 206 / 206

# 《潮汐提灯人》：
cd platformer-tide-lamplighter
python -m http.server 8895 --bind 127.0.0.1 --directory game
node tests/selfcheck.mjs                 # 258 / 258
python -X utf8 tests/e2e_playwright.py   # 138 / 138
node tests/pilot.js                      # 第三关真实按键通关，末行 PILOT_JSON 含 "ok": true

# 《「拾光」护眼台灯 · 3D 产品展示台》：参考成品可直接双击 showcase/index.html，或：
cd showcase-3d-lamp
python -m http.server 8897 --bind 127.0.0.1 --directory showcase
node tests/selfcheck.mjs                 # 45 / 45
python -X utf8 tests/e2e_playwright.py   # 33 / 33（需本机已装 Chrome；截图 15 张）

# 《流量罗盘 · 网站流量分析看板》：参考成品可直接用浏览器打开 dashboard/index.html（file:// 即可，无需服务器），或：
cd dashboard-web-traffic
node tests/selfcheck.mjs                 # 45 / 45（仅需 Node，零依赖）
python -X utf8 tests/e2e_playwright.py   # 104 / 104（需本机已装 Chrome；截图 13 张）

# 《汐岸人才港 · 招聘求职平台》：参考成品可直接用浏览器打开 site/index.html（file:// 即可，无需服务器），或：
cd tideshore-talent-port-jobsite
node verify.mjs                          # 206 / 206（仅需 Node，零依赖）
node tests/e2e_cdp.mjs                   # 22 / 22（需 Node 22+ 与本机 Chrome，无需 Playwright；运行时截图 3 张）

# 《晨雾豆浆铺 · 街角早餐店经营模拟》：参考成品可直接用浏览器打开 game/index.html（file:// 即可，无需服务器），或：
cd chenwu-soy-milk-shop-sim
node verify.mjs                          # 227 / 227（仅需 Node，零依赖）
node tests/e2e_cdp.mjs                   # 26 / 26（需 Node 22+ 与本机 Chrome，无需 Playwright；运行时截图 4 张）
node tests/shots_cdp.mjs                 # 归档截图 5 张（screenshots/shot-05..09）

# 《星屑剧场 · SVG 粒子光影互动展台》：参考成品可直接用浏览器打开 stage/index.html（file:// 即可，无需服务器），或：
cd stardust-theater-particles
node verify.mjs                          # 297 / 297（仅需 Node，零依赖）
node tests/e2e_cdp.mjs                   # 26 / 26（需 Node 22+ 与本机 Chrome，无需 Playwright；运行时截图 4 张）
node tests/shots_cdp.mjs                 # 归档截图 5 张（screenshots/shot-01..05）

# 《澜图波动实验室 · 波动传播交互仿真台》：参考成品可直接用浏览器打开 wave/index.html（file:// 即可，无需服务器），或：
cd wave-propagation-lab
node verify.mjs                          # 570 / 570（仅需 Node，零依赖）
node tests/e2e_cdp.mjs                   # 29 / 29（需 Node 22+ 与本机 Chrome，无需 Playwright；运行时截图 4 张）
node tests/shots_cdp.mjs                 # 归档截图 5 张（screenshots/shot-01..05）

# 《虹珀棋园 HONGPU MATCHWORKS · 消除解谜网页游戏》：参考成品可直接用浏览器打开 game/index.html（file:// 即可，无需服务器），或：
cd hongpu-matchworks
node verify.mjs                          # 705 / 705（仅需 Node，零依赖）
node tests/e2e_cdp.mjs                   # 36 / 36（需 Node 22+ 与本机 Chrome，无需 Playwright；运行时截图 4 张）
node tests/shots_cdp.mjs                 # 归档截图 5 张（screenshots/shot-01..05）

# 《一城绿道，十二个月的夜骑曲线 · 参考设计复刻》：参考成品可直接用浏览器打开 site/index.html（file:// 即可，无需服务器），或：
cd qingheng-greenway-chart-replica
node verify.mjs                          # 737 / 737（仅需 Node，零依赖）
node tests/e2e_cdp.mjs                   # 61 / 61（需 Node 22+ 与本机 Chrome，无需 Playwright；运行时截图 6 张）
node tests/shots_cdp.mjs                 # 归档截图 7 张（screenshots/shot-01..07）

# 《弦月唱片行「黑胶夜市 2027」· 设计稿像素级复刻》：参考成品可直接用浏览器打开 site/index.html（file:// 即可，无需服务器），或：
cd xianyue-vinyl-night-market
node verify.mjs                          # 671 / 671（仅需 Node，零依赖）
node tests/e2e_cdp.mjs                   # 59 / 59（需 Node 22+ 与本机 Chrome，无需 Playwright；同时写出 12 张截图）

# 《雾港夜话》第 7 期〈末班渡轮〉· 字幕条动效工作台：参考成品可直接用浏览器打开 site/index.html（file:// 即可，无需服务器），或：
cd wugang-night-talk-caption-studio
node verify.mjs                          # 127 / 127（仅需 Node，零依赖）
node tests/e2e_cdp.mjs                   # 52 / 52（需 Node 22+ 与本机 Chrome，无需 Playwright；同时写出 9 张截图）

# 《云岭矿物馆 · 晶体与岩层可交互 3D 展厅》：参考成品可直接用浏览器打开 showcase/index.html（file:// 即可，需 WebGL 1.0，无需服务器），或：
cd yunling-mineral-hall
node verify.mjs                          # 150 / 150（仅需 Node，零依赖）
node tests/e2e_cdp.mjs                   # 87 / 87（需 Node 22+ 与本机 Chrome，无需 Playwright；同时写出 12 张截图，含 28 秒真实导览）

# 《墨岭 · 粒子山水台》：参考成品可直接用浏览器打开 inkland/index.html（file:// 即可，需 WebGL 1.0，无需服务器），或：
cd inkland-particles
node verify.mjs                          # 168 / 168（仅需 Node，零依赖）
E2E_SHOTS=screenshots node tests/e2e_cdp.mjs   # 50 / 50（需 Node 22+ 与本机 Chrome；同时写出手机全页与无 WebGL 降级两张截图）

# 《潮汐大道 · 信号交叉口车流仿真台》：参考成品可直接用浏览器打开 site/index.html（file:// 即可，无需服务器），或：
cd tideway-traffic-signal-lab
node verify.mjs                          # 143 / 143（仅需 Node，零依赖）
node tests/e2e_cdp.mjs                   # 83 / 83（需 Node 22+ 与本机 Chrome，无需 Playwright）
```

## 授权与声明

- **代码 MIT，非代码内容 CC-BY-4.0**：允许复制、修改、再分发、商用，并明确允许用于 AI 模型训练、评测与改写；再分发请保留各题 `LICENSE` 中的署名。
- 全部内容为**原创**；工作室、人物、案例、评价、电话、地址等均为**虚构示例**，不含真实生产数据、有效凭证、个人隐私或第三方受限素材。
- 十八套参考成品均**零依赖、零外链、零位图**（插画/图标/音效全部程序生成，弹道实验室与澄川储能用内联 SVG 与 Canvas 2D 现场绘制，拾光台灯由原生 WebGL 1.0 实时渲染，流量罗盘的折线面积图与环形图由 Canvas 2D 按数据现场绘制），《汐岸人才港》《晨雾豆浆铺》《星屑剧场》与《澜图波动实验室》的图表、标志、插画、粒子与波场均为 Canvas 2D 或内联 SVG / CSS（零位图、零外链），《虹珀棋园》的 8 × 8 棋盘、7 种元素、特殊块与品牌标志为 64 个 DOM 按钮 + CSS 变量 + 内联 SVG（零 Canvas、零位图、零外链）；《一城绿道》的 4 个图表（趋势折线面积、排名条形、月度堆叠、热力格）由 `site/app.js` 按 48 条数据与固定几何公式现场生成内联 SVG（零 Canvas、零位图、零外链）；《弦月唱片行》的整页活动官网为纯静态 HTML + CSS + `site/app.js`，主视觉为内联 2D SVG（零 Canvas、零位图、零外链）；《雾港夜话》的夜港背景、文字字幕条与时间轴全部由 `site/app.js` 用 Canvas 2D 按虚拟时间现场绘制（零位图、零外链、零随机数）；《云岭矿物馆》的三个展厅、两条连廊、10 座展台与 10 件展品全部由 `showcase/app.js` 用原生 WebGL 1.0 按固定几何参数程序化建模并着色（零模型文件、零贴图、零随机数），每帧投影到屏幕的热点按钮由 DOM 绘制（零位图、零外链）；《墨岭》的四个形态、三色板与全部粒子由 `inkland/app.js` 用原生 WebGL 1.0 点精灵按固定种子程序化生成并实时积分渲染（零模型文件、零贴图、零随机数、零位图、零外链）；《潮汐大道》的十字路口俯视图（路面、车道线、停止线、斑马线、车辆、刹车灯、信号灯头、排队条）与时序折线图全部由 `site/app.js` 用 Canvas 2D 按当前仿真状态现场绘制（零位图、零外链、零 WebGL）；按各自 README 直接打开或启动静态服务器即可运行。
