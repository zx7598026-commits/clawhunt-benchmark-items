# 资料来源与原创声明（SOURCES）

## 1. 一句话结论

本目录内全部内容——虚构品牌「虹珀棋园 HONGPU MATCHWORKS」、虚构委托方「青柠口袋」、虚构承接方「半勺游戏社」、12 个关卡 l01–l12、7 种元素设定、确定性规则与计分公式、设计变量与设计规范、品牌标志、线框图、页面文案、截图与文档——均为**原创**，未使用任何第三方素材、字体文件、图标库、游戏引擎、真实企业信息或真实个人数据；规则与数值不来自任何商业消除游戏、开源项目或生产数据。

## 2. 虚构品牌与设定

- 名称：**虹珀棋园（HONGPU MATCHWORKS）**，设定为虚构益智应用团队「青柠口袋」委托虚构独立游戏工作室「半勺游戏社」开发的 8 × 8 棋盘消除解谜网页游戏（虚构演示委托）。
- 品牌徽标（六边形棋格中的三颗宝石）、元素字形图例、关卡按钮、线框图（桌面 1440 宽与手机竖屏）均为自绘内联 SVG / CSS / 文本，无位图、无图标库、无外部字体文件。
- 文案里的「委托方」「工作室」「玩家」等均为泛化描述，未使用任何真实姓名、机构、地址、邮箱或标识。

## 3. 数据来源与口径

- `assets/levels.json`：12 个关卡 l01–l12，每个含 id、name、description、seed（11001–11012）、colors（5–7 种元素）、moves（18–28 步）、goal（targetScore / collect / clear 三类）、stones（固定石头坐标，l05 / l07 / l11 / l12 带石头，其余为空）、difficulty（入门 / 轻松 / 进阶 / 挑战）；另含 7 种元素 index 0–6 的名称、字形与说明。默认 l01「初见虹珀」（5 色、20 步、目标 1000 分）。
- `assets/rules.json`：固定 8 × 8 棋盘；LCG 参数 a = 1664525、c = 1013904223、m = 4294967296，初始 state 取关卡 seed，取 `[0, n)` 整数 = `floor(state / 4294967296 × n)`；生成按行优先、避开三连（最多重抽 6 次，再按 0…colors−1 取第一个合法值）、整盘检查无现成三连且有可行交换（最多 80 次）；匹配先横后纵取极大段并集；仅正交相邻可交换，无效交换换回且不扣步；万能块与带色块交换直接生效；特殊块编码 10 / 20 / 30 / 40（横向直线块 / 纵向直线块 / 爆炸块 / 万能块），石头 −2、空格 −1；计分基础分 10，第 c 环消除 n 格得 `10 × n × c`，生成奖励 30 / 40 / 50，引爆奖励 25 / 35 / 45；下落对每列从下往上压实（石头固定），补位按列从左到右、每列从下到上消费 LCG；重排在结算稳定后、目标未达成、步数仍大于 0 且 findMove 无解时触发，每次 `reshuffles += 1`；目标达成优先判 `won`，否则步数用尽判 `lost`。另附 `handCalc` 手算示例、四组 `specialCases` 与 l01 的 `sampleSequence`。
- 手算样例（rules.handCalc，5 色、种子 777、10 步、无石头）：交换 (2,2) 与 (3,2) 后第 1 环消除 3 格、得 30 分、剩余 9 步、消除 3 格、collected [0,3,0,0,0]、LCG 结束状态 3598587174、最终棋盘字符串 `01234012/12234123/23340234/34201340/40123401/01234012/12340123/23401234`；由 `verify.mjs` 直接 `require` `game/app.js` 复算比对。
- 特殊块样例（rules.specialCases，5 色、种子 99、15 步）：line4 → 索引 28 生成 tile 11、70 分；rainbow5 → 索引 28 生成 tile 40、100 分；bombLT → 索引 27 生成 tile 31、90 分；rainbowSwap → 单次 15 格 150 分、两环合计 210 分。
- 操作序列（rules.sampleSequence）：l01 按行优先贪心提示连续 18 步，得 1005 分、剩余 2 步、消除 76 格、最大连击 3、collected [21,10,24,10,11]、生成 1 个特殊块、重排 0 次、状态 `won`，与浏览器 e2e 中按提示逐手通关的实际结果逐项一致。
- `game/app.js` 内置的 `ASSET_LEVELS` / `ASSET_RULES` / `ASSET_TOKENS` 与 `levels.json`、`rules.json`、`design-tokens.json` 逐字段深比较一致（`verify.mjs` 校验），因此资产文件是唯一数据源。

## 4. 图形、代码与设计

- `assets/design-tokens.json` 定义浅 / 深各 13 个语义色、7 种元素各一套底色与字形色、对比度记录（浅 / 深各 17 组语义 + 7 组元素）、字体栈、圆角 18 / 12、版心 1240、棋盘最大宽度 560、触控尺寸 44px 与断点 1024 / 900 / 640；`game/styles.css` 与之逐项对应（`verify.mjs` 校验），全部文字对比度不低于 4.5:1。
- `assets/design-spec.md`、`assets/wireframe.svg`、`assets/brand-logo.svg` 为原创设计文档与矢量图。
- 棋盘 64 格为 8 行 × 8 列的 `button.cell`（`role="grid"` / `role="gridcell"`），元素底色、字形、描边与高亮全部由 CSS 变量绘制；元素字形使用通用 Unicode 符号（◆ ● ▲ ✦ ✹ ❋ ◈ ▩ ↔ ↕ ✸），由系统字体渲染，不随包分发字体文件；无 Canvas、无 WebGL、无位图、无第三方图形库。
- `game/` 的 HTML / CSS / JS、`verify.mjs`、`tests/e2e_cdp.mjs`、`tests/shots_cdp.mjs` 均为原创手写，零第三方库、零框架、零构建、零网络请求、零浏览器存储。

## 5. 第三方依赖

无。成品在浏览器中直接打开 `game/index.html` 即可运行；自检与浏览器验收脚本只依赖 Node ≥ 18（e2e 与截图脚本另需 Node 22+ 的本机 Chrome 或 Edge，通过 CDP 驱动，不安装任何 npm 包、不联网）。

## 6. 许可

见 `LICENSE`：代码（`game/`、`verify.mjs`、`tests/`）为 MIT；文档、素材与截图（`brief.md`、`rubric.md`、`README.md`、`SOURCES.md`、`VERIFICATION.md`、`DIFFERENTIATION.md`、`assets/`、`screenshots/`）为 CC-BY-4.0，署名 `Hongpu Matchworks Benchmark Item`（中文题名《虹珀棋园 HONGPU MATCHWORKS》）。