# VERIFICATION · 墨岭 · 粒子山水台

本题包由 Capy（任务 12）产出初稿 17 个文件，Freecode 做 Full 验收：修复 4 处实测缺陷、新增浏览器端到端脚本与归档截图，并补齐 DIFFERENTIATION.md / VERIFICATION.md。以下全部为 2027-01-01 在 Windows + Node v24.16.0 + Chrome 159 无头（SwiftShader 软件 WebGL，--enable-unsafe-swiftshader --ignore-gpu-blocklist）下的真实运行结果。

## 1. 复跑方法

在 inkland-particles/ 目录下：

    node verify.mjs                          # 零依赖自检，末行 CHECK 168/168 PASS，退出码 0
    node tests/e2e_cdp.mjs                   # 无头 Chrome 真实交互端到端，末行 E2E 50/50 PASS，退出码 0
    E2E_SHOTS=<目录> node tests/e2e_cdp.mjs  # 同上，并把手机全页与无 WebGL 降级两张图写到该目录

e2e 需要 Node 22+（内置 WebSocket）、本机 Chrome（默认 C:/Program Files/Google/Chrome/Application/chrome.exe，可用环境变量 CHROME_PATH 覆盖），不需要 Playwright 或任何 npm 包。

## 2. 最近一次实测结果

| 检查 | 命令 | 结果 |
| --- | --- | --- |
| 零依赖自检 | node verify.mjs | **168 / 168 PASS**（9 组：文件清单、rubric、场景数据、引擎导出面、worked 复算、静态扫描、data.js 全等、设计代币、文档结构、禁用词扫描） |
| 独立复算（Freecode 另写脚本，不复用 verify.mjs） | 独立脚本 | **633 项 0 不一致 PASS**：digest、投影（10 相机 × 9 点）、指针力、节拍插值、墨色分档 |
| 浏览器端到端 | node tests/e2e_cdp.mjs | **50 / 50 PASS**：A 桌面 1440 真实交互 40 项 + 手机 390 4 项；B reduced-motion 3 项；C WebGL 禁用降级 3 项 |
| 真实 WebGL 渲染读数 | 无头 Chrome 打开 inkland/index.html | canvas 964×603（1440×900 视口，DPR 1）；12000 档 56–57 fps；20000 档 57 fps；gl-fallback 隐藏；控制台 0 错误 |
| 人眼截图核验 | screenshots/shot-01…shot-07 | 四种形态 × 三种色板轮廓可辨，详见第 4 节 |

### 2.1 e2e 覆盖内容（50 项）

- **A. 桌面 1440×900（40 项）**：WebGL 真实渲染且 fallback 隐藏；默认读数 12000 颗 / 远山叠嶂 / 墨色 / 节拍 1/9；FPS 读数在走；无横向滚动；播放中步数推进；**暂停后时间、步数、相机读数逐字相同**；暂停按钮文案切换；四个形态按钮与 aria-live 播报；三个色板；三档粒子数（含 20000 档读数）；三条滑杆读数；笔触模式切换；**自转默认关 → 开（yaw 约 5°/s 绕转）→ 关（静止）**；画布悬停笔触不改变相机；**真实鼠标拖动 140px 改变 yaw**；**真实滚轮改变 dist**；相机复位回 yaw 18.0° / pitch 14.0° / dist 26.0；键盘 1–4 / 空格 / R / H / Esc；帮助弹窗内容含 毛笔 / 镜头 / 键盘 / 展演 / 无障碍；点「知道了」关闭；重播回到 00:0x 并重新播放；全程控制台 0 错误。
- **A. 手机 390×844 DPR 2（4 项，接在桌面段之后同一浏览器会话）**：无横向溢出；可见按钮高度均 ≥ 44px；画布仍在真实渲染（宽 > 300）；无控制台错误；写出 screenshots/e2e-mobile-390-full.png。
- **B. prefers-reduced-motion: reduce（3 项）**：不自动播放（时间停在 00:00.0），播放 / 重播按钮禁用并给出说明；仍可手动切形态；无控制台错误。
- **C. WebGL 不可用（3 项）**：拦截 getContext 返回 null 后，**#gl-fallback 可见（高度 > 40px）、有完整提示文案、画布隐藏**；侧栏按钮仍可点（切形态生效）；无未捕获异常；写出 screenshots/e2e-no-webgl-fallback.png。

## 3. Freecode 验收中修复的缺陷（均已同步数据、文档与断言）

1. **点精灵尺寸错误（画面像大墨团）**：着色器按 clamp(aSize × uFocal / depth, 1, 64) 以像素计，而 toneStyle.size 原填 1.5–3.2，被当作像素乘数后每颗墨点 50–110px，远山像黑气球、飞瀑像粗柱。修复：toneStyle.size 改为与世界坐标同量级 —— 焦 0.24 / 浓 0.185 / 重 0.145 / 淡 0.11 / 清 0.08 / 朱砂 0.15（alpha 不变），焦墨在 depth 26 处约 6.7px、清墨约 2.2px。同步 assets/rules.md（toneSize 段与像素算例）、assets/design-spec.md（墨档表与像素公式）、rubric.md V3。
2. **展演中飞瀑、墨梅被裁切**：第 3–6 拍相机 dist 原为 20–22，飞瀑下部与墨梅斜枝出画。修复：9 拍 dist 改为 26 / 26 / 27 / 25 / 23 / 22 / 25 / 24 / 27，重新生成 assets/worked.json 的 timeline（12 点）与 projections（10 相机 × 9 点），同步 verify.mjs 手算核对（t=12 dist 26.5）、rules.md 样例 D、design-spec.md 第 5 节表、rubric.md Q4。
3. **暂停没有真正冻结（真实功能缺口）**：原实现暂停后仍每帧推进物理步，且自转默认开、暂停时相机 yaw 持续漂移，与 rubric F2「暂停时时间、相机、粒子全部冻结」矛盾。修复：暂停时不再推进物理步（acc 清零）；自转默认关（按钮初始「自转：关」）、暂停与重播时自动关掉自转；自转仅在暂停 / 静止状态生效（4°/s）；暂停期间手动切形态 / 色板、拨流场与笔触滑杆、在画布上移动笔触会唤醒粒子继续游动约 90 个物理步（1.5 秒）再冻结，展演时间与相机不动。同步 assets/design-spec.md 新增「播放 / 暂停与冻结」「自转」「暂停时的手动操作」三条说明。
4. **WebGL 降级时提示不可见**：隐藏画布后 .stage-wrap 高度塌陷为 0，绝对定位的 #gl-fallback 被裁掉。修复：降级时给 .stage-wrap 加 is-fallback 类（min-height: 300px），提示块完整可见；e2e 增加「可见且有高度」断言。

另：verify.mjs 的「全目录无位图」扫描范围收窄为 assets/ 与 inkland/（screenshots/ 为归档截图），其余 167 项未改动。

## 4. 人眼截图核验（screenshots/，真实无头 Chrome 渲染，1440×900）

| 文件 | 内容 | 读数 |
| --- | --- | --- |
| shot-01-ridge-mo-t12.png | 远山叠嶂 · 墨色 · 节拍 2/9 | 12000 颗，57 fps，dist 26.6 |
| shot-02-fall-dai-t21.png | 飞瀑流泉 · 黛青 · 节拍 3/9 | 12000 颗，57 fps，dist 25.6，瀑布完整入画 |
| shot-03-plum-zhe-t37.png | 墨梅疏影 · 赭石 · 节拍 5/9 | 12000 颗，57 fps，斜枝 + 五瓣梅花 |
| shot-04-plum-mo-t45.png | 墨梅疏影 · 墨色 · 节拍 6/9 | 12000 颗，57 fps |
| shot-05-drift-dai-t54.png | 云气散锋 · 黛青 · 节拍 7/9 | 12000 颗，56 fps，三条横向云带 |
| shot-06-drift-zhe-t62.png | 云气散锋 · 赭石 · 节拍 8/9 | 12000 颗，57 fps |
| shot-07-ridge-end-t70.png | 收势 · 远山叠嶂 · 墨色 · 节拍 9/9 | 12000 颗，57 fps，yaw 20.0 / pitch 16.0 / dist 27.0 |
| e2e-mobile-390-full.png | 390 宽全页（e2e 写出） | 单列无横向溢出，按钮 ≥ 44px |
| e2e-no-webgl-fallback.png | WebGL 禁用降级（e2e 写出） | 提示块可见、画布隐藏、侧栏可点 |

核验结论：宣纸浅底 + 墨色五阶 + 朱砂点题（V1）；远山四层山脊、飞瀑上细下散水线加潭口水雾、墨梅斜枝五瓣花、云气三条云带彼此可辨（V2）；颗粒为软圆点、焦墨明显大于清墨、叠墨处变深且无方块（V3）；1440 两栏舞台 + 340px 侧栏、390 单列（V4）。

## 5. 未覆盖项（如实列出）

- **真实 GPU 硬件与其它浏览器内核**：只在 Windows 上以无头 Chrome + SwiftShader 软件 WebGL 跑过；Firefox / Safari / Edge 与真实显卡驱动未逐一实测（代码只依赖 WebGL 1.0 基础特性与 experimental-webgl 回退）。
- **真实触屏设备**：单指拖动环绕、触屏上的笔触力场未在实体手机上测试；e2e 的手机段用 390×844 视口模拟布局与渲染，不含真实触摸事件序列。
- **双指缩放**：设计上不提供（见 README 已知限制），缩放为滚轮与按钮。
- **帧率数字为软件渲染环境读数**：57 fps 为 SwiftShader 下的读数，真机 GPU 一般不低于此，但未做多设备性能矩阵；6000 / 8000 / 12000 / 20000 各档未逐档记录长时帧率曲线。
- **reduced-motion 与 WebGL 降级只在本机无头 Chrome 模拟验证**（setEmulatedMedia、拦截 getContext），未在系统级开启「减少动态效果」的真实桌面环境复核。
