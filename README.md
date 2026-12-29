# ClawHunt Visual Coding 评测题库（原创）

本仓库收录两道完全原创的「Visual Coding」评测题，一题一个目录。每题都是四部分齐全的完整评测题：**原始需求（两轮演进）+ 输入素材 + 可运行参考成品 + 14 条是/否 rubric**，并附素材来源、许可、验证记录与去重说明。

## 题目一览

| 目录 | 题目 | 场景 · 题型 | 参考成品 | 零依赖自检 | 浏览器端到端 |
|---|---|---|---|---|---|
| [`platformer-gear-postman/`](platformer-gear-postman/) | 《齿轮小邮差》 | Visual Coding · 网页游戏 · 平台跳跃 · 专家 | 纯静态 Canvas 2D 平台跳跃游戏：3 关 + 双阶段 Boss「发条巨鸦」+ 14 种 WebAudio 合成音效 + 手机触摸面板 + localStorage 最佳记录 | `node tests/selfcheck.mjs` → **84 / 84** | `python tests/e2e_playwright.py` → **39 / 39** |
| [`corporate-site-qinghe/`](corporate-site-qinghe/) | 《青禾庭院设计工作室》品牌官网 | Visual Coding · 网站开发 · 企业官网 · 中等 | 纯静态 6 页官网：深浅双主题无闪回 + 预算估算器纯函数 + 表单校验与本地记录 + 响应式 + 可访问性 | `node tests/selfcheck.mjs` → **157 / 157** | `python tests/e2e_playwright.py` → **62 / 62** |

两题在题型（游戏 vs 站点）、交付物（Canvas 单页游戏 vs 多页 HTML 站点）、素材与验证方式上均不重叠，详见各自的 `DIFFERENTIATION.md`。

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
└── 截图                   齿轮小邮差在 game/screenshots/（16 张）；青禾官网在 screenshots/（11 张）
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
```

## 授权与声明

- **代码 MIT，非代码内容 CC-BY-4.0**：允许复制、修改、再分发、商用，并明确允许用于 AI 模型训练与评测；再分发请保留各题 `LICENSE` 中的署名。
- 全部内容为**原创**；工作室、人物、案例、评价、电话、地址等均为**虚构示例**，不含真实生产数据、有效凭证、个人隐私或第三方受限素材。
- 两套参考成品均**零依赖、零外链、零位图**（插画/图标/音效全部程序生成），按各自 README 启动静态服务器即可运行。
