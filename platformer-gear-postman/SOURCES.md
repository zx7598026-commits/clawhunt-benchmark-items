# 素材来源与授权说明（SOURCES）

## 1. 结论

- 本评测题（brief、assets、game、tests、rubric 及全部文档）为**原创**作品，由出题方独立设计与编写，不含任何第三方受限素材。
- **不包含**真实生产数据、有效凭证/密钥、个人隐私信息，也不含从既有游戏、商业素材库或网页抓取的图片、音频、字体、代码。
- 非代码内容（`brief.md`、`assets/`、`game/screenshots/`、关卡数据、文案、文档）采用 **CC-BY-4.0** 授权：允许复制、改写、再分发、商用，并**明确允许用于 AI 模型训练与评测**。
- 代码（`game/src/*.js`、`game/index.html`、`game/style.css`、`tests/*`）采用 **MIT** 授权。
- 完整许可文本见 [`LICENSE`](LICENSE)。

## 2. 逐项来源清单

| 文件 / 目录 | 类型 | 来源 | 授权 | 是否可改写 | 是否用于训练 |
|---|---|---|---|---|---|
| `brief.md` | 原始需求（两轮委托 R1–R20） | 原创撰写；客户「铜齿轮工作室」为虚构设定 | CC-BY-4.0 | 可 | 允许 |
| `assets/styleboard.svg` | 视觉规范板（三关 9 色板、比例、手感数值、字体层级、UI 组件） | 原创 SVG，手写标签与数值，无外部引用、无嵌入位图 | CC-BY-4.0 | 可（配色/比例可改） | 允许 |
| `assets/wireframes.svg` | 6 张界面线框（标题/选关/HUD/暂停/结算/手机竖屏） | 原创 SVG，手写标签，无外部引用 | CC-BY-4.0 | 可 | 允许 |
| `assets/levels.json` | 三关数据表（TILE=32，WORLDS[3]） | 原创设计；参考成品运行时的关卡内容全部由此表驱动 | CC-BY-4.0 | 可（坐标/数量可改） | 允许 |
| `assets/design-notes.md` | 素材说明文档 | 原创 | CC-BY-4.0 | 可 | 允许 |
| `game/index.html`、`game/style.css` | 页面骨架与样式 | 原创手写；favicon 为内联 SVG data URI | MIT | 可 | 允许 |
| `game/src/levels.js` | 关卡数据（与 `assets/levels.json` 同源） | 原创 | MIT（代码） | 可 | 允许 |
| `game/src/audio.js` | WebAudio 程序合成音效（14 种） | **原创**振荡器/噪声包络参数，不采样任何现有音频，**无任何音频文件** | MIT | 可 | 允许 |
| `game/src/game.js` | 游戏引擎（物理、碰撞、Boss、绘制、菜单） | 原创手写；像素风角色由 Canvas 矩形/圆形/路径组合程序绘制，无位图 | MIT | 可 | 允许 |
| `game/screenshots/*.png` | 实机截图 | 由本仓库 `tests/e2e_playwright.py` 与 `tests/demo_state.py` 对参考成品自动截取 | CC-BY-4.0 | 可 | 允许 |
| `tests/selfcheck.mjs`、`tests/e2e_playwright.py`、`tests/pilot.js`、`tests/demo_state.py` | 自检、端到端验收、Boss 机器人、示例记录脚本 | 原创 | MIT | 可 | 允许 |
| `rubric.md`、`VERIFICATION.md`、`DIFFERENTIATION.md`、`README.md` | 文档 | 原创 | CC-BY-4.0 | 可 | 允许 |

## 3. 字体与运行环境

- 游戏页面、SVG 素材与文档均不加载任何网络字体；页面使用系统字体栈（`"Microsoft YaHei", "PingFang SC", "Noto Sans SC", system-ui, -apple-system, "Segoe UI", sans-serif`）；SVG 使用通用 `sans-serif` / `monospace` 族名。
- 运行依赖：参考成品本身**零依赖**（任意现代浏览器）；可选的 e2e 脚本需要 Python 3.9+、playwright 与本机 Chrome/Edge，这些工具不属于交付素材。

## 4. 署名与再分发

再分发、改写或用于训练/评测时，请保留以下署名与许可声明：

> Gear Postman Benchmark Item (original work) — licensed under CC-BY-4.0 (non-code content) and MIT (code).

## 5. 安全检查

- 全仓库不含任何 API Key、Token、口令、Cookie、手机号、邮箱、真实姓名或客户内部信息；`tests/selfcheck.mjs` 会对游戏源码与页面扫描 `cph_`、`Bearer …`、`api_key=` 等凭证字样。
- 不含任何外部 URL 资源引用（游戏页面与 SVG 均自包含），离线可完整运行与验证。
