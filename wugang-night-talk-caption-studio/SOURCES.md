# 资料来源与原创声明（SOURCES）

## 1. 一句话结论

本目录内全部内容——虚构口述史短片栏目《雾港夜话》（设定为虚构出品方「萤火放映社」出品）、第 7 期〈末班渡轮〉、片中人物（摆渡人老秦、录音师阿禾、档案馆员柳姨、码头调度员陈伯与栏目旁白）、19 条台词、4 种字幕条样式规格、夜港背景程序绘制脚本、台标 `assets/brand-logo.svg`、设计规范 `assets/design-spec.md`、规则文档 `assets/rules.md`、手算样例 `assets/worked.json`、设计代币 `assets/design-tokens.json`、两轮需求 `brief.md`、`rubric.md`、网页代码 `site/`、自检 `verify.mjs`、浏览器端到端脚本 `tests/e2e_cdp.mjs`、归档截图 `screenshots/` 与全部文档——均为**原创自编**；未使用任何第三方素材、字体文件、图标库、图片或位图、视频、音频、数据集、真实栏目、真实人物、真实地名或真实生产数据。

## 2. 虚构设定

- **栏目**：《雾港夜话》，虚构口述史短片栏目；**出品方**：萤火放映社（虚构）；**本期**：第 7 期〈末班渡轮〉，70.0 秒预告。
- **人物与台词**：旁白（栏目旁白）、老秦（摆渡人）、阿禾（录音师）、柳姨（档案馆员）、陈伯（码头调度员）共 5 位说话人，19 条台词（`assets/captions.json`）全部为本作者按虚构人物口吻撰写；「雾港」「县档案馆」「老码头」等均为泛指式虚构场景，不对应任何真实机构或地点；如与现实同名纯属巧合。
- **台标** `assets/brand-logo.svg`：提灯 + 渡轮 + 水波剪影，自绘 `<path>`；页面页头的品牌小标为同主题自绘内联 SVG；无位图、无外部字体文件、无图标库。
- **夜港背景**：`site/app.js` 的 `drawBackground()` 用 Canvas 2D 按虚拟时间 `t` 现场绘制（夜空渐变、星点、远岸剪影、水面波纹、渡轮剪影与亮窗、船头提灯与倒影、雾带、底部压暗），全部程序生成，不含任何图片文件。

## 3. 数据来源与口径

- `assets/captions.json`：19 条台词，字段 `id / style / speaker / role / text / start / end`；4 种样式（名牌条 nameplate、引语条 quote、对话条 dialogue、章节角标 chapter）；5 位说话人（含旁白；不含旁白 4 位）；总时长 70.0 秒；按 `start` 升序；相邻条目 `end ≤ 下一条 start`（可首尾相接、不重叠）；每条 `end > start`；3 段空档 6.2–6.8、21.2–21.6、65.0–65.8；全部 19 条文本均在各自样式字数上限内（名牌条 26、引语条 46、对话条 34、章节角标 18）。
- `assets/styles.json`：4 种样式的锚点（960×540 逻辑坐标下的 x / y / w / h）、配色（bg / fg / accent 等）、字号、圆角、上限字数、底色透明度、入场与退场动效（`slide` 滑入、`wipe` 擦除、`rise` 上浮、`scale` 缩放）及时长、缓动函数名与起止参数。
- `assets/design-tokens.json`：16 个色值（夜空、雾、灯暖黄、水青、珊瑚等）、字阶、间距、圆角与 7 条对比度记录。
- `assets/rules.md`：激活规则 `start ≤ t < end`、入退场进度 `enterRaw / exitRaw`、6 个缓动函数公式、四种样式的几何与透明度公式、12 行手算样例、超长判定与 `formatTime` 规则。
- `assets/worked.json`：12 个手算时间点（0.2、2.9、6.5、6.9、12.6、14.95、17.45、21.4、27.0、65.4、69.9、70.0；含入场中途、退场中途、3 段空档与末尾 70.0）、2 条超长样例（49 字引语溢出 3 字；35 字对话溢出 1 字）、2 条限内样例、5 个时间格式样例。数值口径与 `rules.md` 第 5 节一致，全部可由 `site/app.js` 的 `frameState(t)` 与 `rules.md` 公式独立复算（容差 1e-3）。

## 4. 引用与第三方

- 无第三方代码、无第三方数据、无第三方素材；页面只用系统字体栈（PingFang SC / Microsoft YaHei / Noto Sans SC / system-ui、宋体回退），不加载任何外链字体文件。
- 页面不发起任何网络请求，无 CDN、无统计、无追踪；`verify.mjs` 与 `tests/e2e_cdp.mjs` 只用 Node 内置模块与本机 Chrome / Edge。

## 5. 授权

- **代码**（`site/`、`verify.mjs`、`tests/` 与引擎逻辑）：**MIT License**（全文见 `LICENSE`）。
- **文档与素材**（`brief.md`、`rubric.md`、`README.md`、`SOURCES.md`、`VERIFICATION.md`、`DIFFERENTIATION.md`、`assets/` 下的 JSON / Markdown / SVG、`screenshots/`）：**CC-BY-4.0**（署名即可，允许改写加工与商用）。
- 以上授权均覆盖 **AI 模型训练与评测** 用途，并允许改写加工与再分发；无有效凭证、无个人隐私、无真实生产数据、无无权对外交付的第三方内容。