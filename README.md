# ClawHunt Visual Coding 评测题库（原创）

本仓库收录四道完全原创的「Visual Coding」评测题，一题一个目录。每题都是四部分齐全的完整评测题：**原始需求（两轮演进）+ 输入素材 + 可运行参考成品 + 14 条是/否 rubric**，并附素材来源、许可、验证记录与去重说明。

## 题目一览

| 目录 | 题目 | 场景 · 题型 | 参考成品 | 零依赖自检 | 浏览器端到端 |
|---|---|---|---|---|---|
| [`platformer-gear-postman/`](platformer-gear-postman/) | 《齿轮小邮差》 | Visual Coding · 网页游戏 · 平台跳跃 · 专家 | 纯静态 Canvas 2D 平台跳跃游戏：3 关 + 双阶段 Boss「发条巨鸦」+ 14 种 WebAudio 合成音效 + 手机触摸面板 + localStorage 最佳记录 | `node tests/selfcheck.mjs` → **84 / 84** | `python tests/e2e_playwright.py` → **39 / 39** |
| [`corporate-site-qinghe/`](corporate-site-qinghe/) | 《青禾庭院设计工作室》品牌官网 | Visual Coding · 网站开发 · 企业官网 · 中等 | 纯静态 6 页官网：深浅双主题无闪回 + 预算估算器纯函数 + 表单校验与本地记录 + 响应式 + 可访问性 | `node tests/selfcheck.mjs` → **157 / 157** | `python tests/e2e_playwright.py` → **62 / 62** |
| [`projectile-motion-lab/`](projectile-motion-lab/) | 《弹道实验室 · 抛体运动仿真台》 | Visual Coding · 物理与工程仿真 · 抛体运动 · 专家 | 纯静态互动实验台：四颗星球重力 + 解析解与 RK4 数值积分（二次阻力 + 风）+ 最多 3 发叠加对比 + 高度/速率双曲线 + 五关靶心挑战计分 + CSV 与 0.1 s 数据表导出 | `node tests/selfcheck.mjs` → **337 / 337** | `python -X utf8 tests/e2e_playwright.py` → **111 / 111** |
| [`corporate-site-chengchuan/`](corporate-site-chengchuan/) | 《澄川储能 · 工商业储能系统官网》 | Visual Coding · 网站开发 · 企业官网 · 专家 | 纯静态 6 页数据驱动官网：3 款储能产品 11 行对比表 + 配变容量选型向导 + 峰谷套利收益测算（纯函数引擎）与 10 年累计净收益 canvas 曲线 + 10 条案例筛选/排序/汇总 + 询价校验与报价编号 + 本机记录 20 条 + 深浅主题与移动端 | `node tests/selfcheck.mjs` → **570 / 570** | `python -X utf8 tests/e2e_playwright.py` → **206 / 206** |

四题在题型（平台跳跃游戏 vs 企业官网 vs 物理教育仿真 vs 数据驱动的企业官网 + 工程计算器）、交付物（Canvas 单页游戏 vs 静态多页站点 vs 交互式数值仿真台）、素材与验证方式上均不重叠；两题企业官网之间在行业（庭院景观 vs 工商业储能）、页面骨架、交互引擎（无计算引擎 vs 真算的纯函数引擎）与素材策略上也均有实质差异，详见各自的 `DIFFERENTIATION.md`。

## 每题目录结构

```text
<item>/
├── README.md              四部分导航、30 秒上手、目录结构、授权
├── brief.md               原始需求（两轮演进 + R 编号 + R→实现→rubric 映射表）
├── assets/                输入素材（设计规范 / 数据 / 线框图 / 说明）
├── game/ 或 site/         可运行参考成品 + 自己的 README + 截图
├── tests/
│   ├── selfcheck.mjs      零依赖自检（只需 Node）
│   └── e2e_playwright.py  浏览器端到端验收（Playwright + 本机 Chrome/Edge）
├── rubric.md              14 条「是/否」rubric（视觉 4 / 功能 6 / 定量 4）
├── SOURCES.md             素材来源、授权与虚构声明
├── LICENSE                MIT（代码）+ CC-BY-4.0（非代码内容）
├── VERIFICATION.md        复跑方法、最近一次实测结果、未能自动验证项
├── DIFFERENTIATION.md     去重与差异化说明
└── 截图                   齿轮小邮差在 game/screenshots/（16 张）；青禾官网与弹道实验室在 screenshots/（各 11 张）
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
```

## 授权与声明

- **代码 MIT，非代码内容 CC-BY-4.0**：允许复制、修改、再分发、商用，并明确允许用于 AI 模型训练、评测与改写；再分发请保留各题 `LICENSE` 中的署名。
- 全部内容为**原创**；工作室、人物、案例、评价、电话、地址等均为**虚构示例**，不含真实生产数据、有效凭证、个人隐私或第三方受限素材。
- 四套参考成品均**零依赖、零外链、零位图**（插画/图标/音效全部程序生成，弹道实验室与澄川储能用内联 SVG 与 Canvas 2D 现场绘制），按各自 README 启动静态服务器即可运行。
