/* 澜图波动实验室 · 确定性波动仿真引擎 + 界面驱动
 * 引擎函数（buildBarrierMap / createEngine / stepOnce / recomputeStats / bandIndex）
 * 不依赖 DOM，可在 Node 中直接 require 复算。
 */
const ASSET_PRESETS = {"brand":{"name":"澜图波动实验室","en":"LANTU WAVE LAB","tagline":"把一池水，变成看得见的声波","studio":"澜图声学馆（虚构展馆）","address":"虚构地址：澄湾路 21 号声学展厅","note":"所有工况、参数与说明均为虚构演示数据，用于波动传播交互仿真题包。"},"meta":{"version":"1.0.0","defaultPreset":"w01","gridCols":120,"gridRows":80,"defaultTimeScale":1},"presets":[{"id":"w01","name":"静水单脉冲","boundary":"fixed","c":0.4,"damping":0.998,"freq":18,"colorGain":6,"sources":[{"type":"impulse","x":60,"y":40,"amp":1}],"barriers":[],"description":"在固定边界的水面投下一颗石子：单个脉冲向四周扩散，撞到边界后反弹回来。"},{"id":"w02","name":"双源干涉","boundary":"absorbing","c":0.4,"damping":0.999,"freq":20,"colorGain":1,"sources":[{"type":"harmonic","x":42,"y":40,"amp":0.5},{"type":"harmonic","x":78,"y":40,"amp":0.5}],"barriers":[],"description":"两个同频点源左右并排：波峰相遇处加强、波谷相遇处抵消，形成干涉条纹。"},{"id":"w03","name":"平面波遇墙","boundary":"fixed","c":0.4,"damping":0.999,"freq":16,"colorGain":1,"sources":[{"type":"plane","x":3,"y":40,"amp":0.5}],"barriers":[{"x":92,"y":16,"w":4,"h":48}],"description":"从左边缘推进的平面波撞上一堵实心墙，被反射后与入射波叠加。"},{"id":"w04","name":"狭缝衍射","boundary":"absorbing","c":0.4,"damping":0.999,"freq":16,"colorGain":1,"sources":[{"type":"plane","x":3,"y":40,"amp":0.6}],"barriers":[{"x":62,"y":0,"w":4,"h":33},{"x":62,"y":47,"w":4,"h":33}],"description":"平面波穿过中间一道窄缝，出射后向两侧散开，形成弧形衍射波前。"},{"id":"w05","name":"腔体驻波","boundary":"fixed","c":0.45,"damping":0.9995,"freq":15,"colorGain":1,"sources":[{"type":"harmonic","x":60,"y":40,"amp":0.45}],"barriers":[],"description":"固定边界腔体里的中心连续源：入射波与反射波叠加，出现稳定的驻波节点与腹点。"},{"id":"w06","name":"自由边界回弹","boundary":"free","c":0.45,"damping":0.999,"freq":18,"colorGain":6,"sources":[{"type":"impulse","x":22,"y":16,"amp":1.1}],"barriers":[],"description":"自由边界不强制归零，脉冲打到池边后以同相位弹回。"},{"id":"w07","name":"无反射吸收","boundary":"absorbing","c":0.4,"damping":0.999,"freq":18,"colorGain":6,"sources":[{"type":"impulse","x":60,"y":40,"amp":1}],"barriers":[],"description":"吸收边界模拟无限大的水面：脉冲扩散出去后不再反射回来。"},{"id":"w08","name":"四源阵列","boundary":"absorbing","c":0.4,"damping":0.999,"freq":24,"colorGain":1,"sources":[{"type":"harmonic","x":36,"y":24,"amp":0.4},{"type":"harmonic","x":84,"y":24,"amp":0.4},{"type":"harmonic","x":36,"y":56,"amp":0.4},{"type":"harmonic","x":84,"y":56,"amp":0.4}],"barriers":[],"description":"四个同频点源排成矩形阵列，在中央形成对称的加强区与相消区。"},{"id":"w09","name":"高频涟漪","boundary":"absorbing","c":0.45,"damping":0.9995,"freq":48,"colorGain":1,"sources":[{"type":"harmonic","x":60,"y":40,"amp":0.55}],"barriers":[],"description":"高频连续源产生密集的同心圆涟漪，相邻波峰间距明显变短。"},{"id":"w10","name":"障碍回廊","boundary":"absorbing","c":0.4,"damping":0.999,"freq":18,"colorGain":6,"sources":[{"type":"impulse","x":18,"y":40,"amp":1.2}],"barriers":[{"x":40,"y":20,"w":4,"h":40},{"x":62,"y":20,"w":4,"h":40},{"x":84,"y":20,"w":4,"h":40}],"description":"三道挡板留出上下回廊，脉冲绕过障碍物后在其后方重新汇聚。"},{"id":"w11","name":"强阻尼衰减","boundary":"free","c":0.4,"damping":0.97,"freq":18,"colorGain":6,"sources":[{"type":"impulse","x":60,"y":40,"amp":1.2}],"barriers":[],"description":"阻尼调到 0.97，脉冲只扩散几格就迅速衰减，用来观察能量耗散。"},{"id":"w12","name":"双脉冲对撞","boundary":"fixed","c":0.45,"damping":0.999,"freq":18,"colorGain":6,"sources":[{"type":"impulse","x":28,"y":40,"amp":1},{"type":"impulse","x":92,"y":40,"amp":1}],"barriers":[],"description":"左右两端同时投下两个脉冲，相向而行，在中线相遇后彼此穿过并继续传播。"}]};
const ASSET_RULES = {"version":"1.0.0","note":"澜图波动实验室确定性差分规则：固定网格、固定差分公式、固定激励顺序，给定初始状态与参数即可手算复算。","grid":{"cols":120,"rows":80},"stability":{"maxC":0.7071,"recommendedMax":0.5,"note":"二维显式差分稳定条件为 C ≤ 1/√2 ≈ 0.7071；界面滑块上限取 0.50，留出安全余量。"},"initialState":"全部格点 u_cur = 0、u_prev = 0；第 1 步先施加波源，再计算 u_next。","stepOrder":["1. 施加波源：单脉冲与谐波点源把激励叠加到当前场 u_cur；平面波驱动列在边界处理之后、交换之前写入 u_next；","2. 更新内部格点（y = 1..rows-2，x = 1..cols-2）：u_next = (2*u_cur - u_prev + C^2*(四邻和 - 4*u_cur)) * damping；障碍格 u_next = 0；","3. 处理边界：按工况边界条件 fixed / free / absorbing 写入 u_next；","4. 交换：u_prev <- u_cur，u_cur <- u_next，时间步 t 加 1；","5. 统计：对新的 u_cur 计算总能量、峰值波高、活跃格数。"],"formulas":{"interior":"u_next[y,x] = (2 * u_cur[y,x] - u_prev[y,x] + C^2 * (u_cur[y,x-1] + u_cur[y,x+1] + u_cur[y-1,x] + u_cur[y+1,x] - 4 * u_cur[y,x])) * damping","obstacle":"障碍格 u_next = 0（始终固定不动）","boundaryFixed":"四条边上的格点 u_next = 0","boundaryFree":"四条边上的格点用内部公式更新，越界邻居坐标钳制到格内（零梯度镜像）","boundaryAbsorbing":"边上非角格：u_next[b] = (u_cur[inner] + k * (u_next[inner] - u_cur[b])) * damping，其中 k = (C - 1) / (C + 1)；四个角 u_next = 0","sourceImpulse":"当 t == 1 时：u_cur[y,x] += amp * amplitudeMul","sourceHarmonic":"每个时间步：u_cur[y,x] += amp * amplitudeMul * sin(2 * pi * freq * t / 600)，t 从 1 开始；频率单位＝周期数 / 600 步（freq = 20 时每 600 步走完 20 个周期，C = 0.40 时波长约 240 / freq 格）","sourcePlane":"每个时间步对每一行 y（障碍格除外）在边界处理之后、交换之前写入驱动列：u_next[y,x] = amp * amplitudeMul * sin(2 * pi * freq * t / 600)，t 从 1 开始；频率单位＝周期数 / 600 步（freq = 20 时每 600 步走完 20 个周期，C = 0.40 时波长约 240 / freq 格）；平面波是驱动列 Dirichlet 驱动，振幅有界"},"display":{"colorGain":"预设字段 colorGain 为色带显示增益：默认 1.0，纯脉冲类工况（w01 / w06 / w07 / w10 / w11 / w12）为 6.0；只影响色带着色，不改变 u_cur、能量、峰值、活跃格数与手算结果","bandIndex":"显示波高 v = clamp(u * colorGain, -1, 1)，色带档位 = round((v + 1) * 3)，取值 0..6（0 深蓝波谷，3 静水，5 琥珀，6 砖红波峰）","note":"谐波点源与平面波使用 / 600 的时间尺度，使滑块全范围（频率 8–60）都落在离散波动方程的通过频带内，波能够真实向外传播；平面波用驱动列（Dirichlet）写入，振幅有界；谐波点源为叠加式注入"},"stats":{"energy":"总能量 = Σ u_cur[i]^2（全部格点，保留 2 位小数）","peak":"峰值波高 = max(|u_cur[i]|)（保留 2 位小数）","active":"活跃格数 = 满足 |u_cur[i]| ≥ 0.01 的格点数","step":"时间步 = 已执行的差分推进次数（暂停不计）","fps":"最近 1000ms 内完成的 requestAnimationFrame 帧数；暂停或页面隐藏时显示 0","frameCount":"帧计数 = 已渲染的动画帧数（暂停不计）"},"interaction":{"injectAmp":1,"note":"点击或拖动波场时，在指针所在格点执行一次 u_cur[y,x] += 1.0（同样乘 amplitudeMul），随后继续按差分公式演化。"},"limits":{"cMin":0.1,"cMax":0.5,"cStep":0.05,"dampingMin":0.96,"dampingMax":1,"dampingStep":0.005,"ampMulMin":0.25,"ampMulMax":2,"ampMulStep":0.25,"ampMulDefault":1,"freqMin":8,"freqMax":60,"freqStep":2,"timeScaleMin":0.25,"timeScaleMax":2,"timeScaleStep":0.25,"timeScaleDefault":1},"frame":{"maxStepsPerFrame":4,"note":"每帧按时间倍率累加步数：acc += timeScale，当 acc ≥ 1 时执行 1 次差分推进并 acc -= 1（单帧最多 4 步）。"},"lcg":{"a":1664525,"c":1013904223,"m":4294967296,"seed":20260101,"note":"本仿真初值与激励均为解析公式，不使用随机数；若改写时加入随机扰动，须使用此 LCG 参数而非系统随机数。"},"handCalc":{"presetId":"w01","title":"第 1 步演算示例（w01 静水单脉冲，固定边界）","given":{"grid":"120 列 × 80 行","boundary":"fixed","C":0.4,"damping":0.998,"amplitudeMul":1,"source":"impulse，amp 1.0，中心格 x=60,y=40","initialState":"u_cur 与 u_prev 全部格点为 0，t=0"},"steps":["施加波源：u_cur[40,60] = 1.0，其余格点仍为 0。","内部：中心 u_next[40,60] = (2×1 − 0 + 0.16×(0 − 4×1)) × 0.998 = 1.36 × 0.998 = 1.35728。","内部：四邻 u_next[40,61] = u_next[40,59] = u_next[41,60] = u_next[39,60] = (0 − 0 + 0.16×(1 − 0)) × 0.998 = 0.15968。","其余内部格点自身与四邻均为 0，u_next = 0；固定边界四条边 u_next = 0。","统计（对交换后的新 u_cur）：总能量 = 1.35728² + 4 × 0.15968² = 1.9442 → 1.94；峰值波高 = 1.36；活跃格数 = 5（|u| ≥ 0.01）。"],"expected":{"step":1,"center":1.35728,"neighbor":0.15968,"energy":1.94,"peak":1.36,"active":5}}};
const ASSET_TOKENS = {"name":"澜图波动实验室 · 设计变量","version":"1.0.0","description":"浅色 / 深色各 13 个语义色、7 档波场色带、字体栈、圆角、版心、断点与触控尺寸；wave/styles.css 的变量逐项与它对应。","light":{"bg":"#f4f7fa","surface":"#ffffff","surface2":"#e8eef4","ink":"#10212c","muted":"#4f6472","line":"#c9d7e0","accent":"#0b6a8d","accentInk":"#f3fbff","accent2":"#a85a0e","accent2Ink":"#fff9f2","ok":"#2b7a4b","warn":"#b23a2d","cool":"#5b5bd6"},"dark":{"bg":"#0a1420","surface":"#101d2c","surface2":"#182a3c","ink":"#eaf3fa","muted":"#9fb4c4","line":"#2a4054","accent":"#4cc9f0","accentInk":"#05202e","accent2":"#ffb454","accent2Ink":"#2a1804","ok":"#6fd39b","warn":"#ff8a7a","cool":"#a5a0ff"},"waveLight":["#0b3558","#0b6a8d","#5ab6d6","#f3f6f8","#f4c46a","#e08a2e","#a8401c"],"waveDark":["#1b4f9c","#2f8fd6","#59c7e8","#0f1b28","#ffca6e","#ff9a3d","#ff5f45"],"font":{"sans":"\"PingFang SC\", \"Microsoft YaHei\", \"Noto Sans CJK SC\", system-ui, sans-serif","mono":"\"Cascadia Mono\", \"SFMono-Regular\", Consolas, monospace"},"radius":16,"radiusSm":10,"wrap":1240,"breakpoints":[1024,900,640],"tap":44,"shadow":"0 14px 34px rgba(10, 20, 32, 0.12)"};

const COLS = ASSET_RULES.grid.cols;
const ROWS = ASSET_RULES.grid.rows;
const N = COLS * ROWS;

function buildBarrierMap(barriers) {
  const map = new Uint8Array(N);
  (barriers || []).forEach(function (b) {
    const x0 = Math.max(0, b.x), x1 = Math.min(COLS, b.x + b.w);
    const y0 = Math.max(0, b.y), y1 = Math.min(ROWS, b.y + b.h);
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) map[y * COLS + x] = 1;
  });
  return map;
}

function createEngine(preset, params) {
  const base = {
    c: preset.c,
    damping: preset.damping,
    ampMul: ASSET_RULES.limits.ampMulDefault,
    freq: preset.freq,
    timeScale: ASSET_RULES.limits.timeScaleDefault
  };
  const p = Object.assign(base, params || {});
  return {
    presetId: preset.id,
    boundary: preset.boundary,
    sources: preset.sources.map(function (s) { return Object.assign({}, s); }),
    barrier: buildBarrierMap(preset.barriers),
    uCur: new Float64Array(N),
    uPrev: new Float64Array(N),
    uNext: new Float64Array(N),
    step: 0,
    params: p,
    stats: { energy: 0, peak: 0, active: 0 }
  };
}

function recomputeStats(state) {
  const u = state.uCur;
  let sumSq = 0, peak = 0, active = 0;
  for (let i = 0; i < N; i++) {
    const v = u[i];
    sumSq += v * v;
    const a = v < 0 ? -v : v;
    if (a > peak) peak = a;
    if (a >= 0.01) active += 1;
  }
  state.stats = {
    energy: Math.round(sumSq * 100) / 100,
    peak: Math.round(peak * 100) / 100,
    active: active
  };
  return state.stats;
}

function interiorNext(uCur, uPrev, i, c2, damping) {
  const nb = uCur[i - 1] + uCur[i + 1] + uCur[i - COLS] + uCur[i + COLS];
  return (2 * uCur[i] - uPrev[i] + c2 * (nb - 4 * uCur[i])) * damping;
}

function stepOnce(state) {
  const uCur = state.uCur, uPrev = state.uPrev, uNext = state.uNext, barrier = state.barrier;
  const c = state.params.c, damping = state.params.damping;
  const ampMul = state.params.ampMul, freq = state.params.freq;
  const c2 = c * c;
  const t = state.step + 1;

  // 1. 施加波源
  const phase = Math.sin(2 * Math.PI * freq * t / 600);
  for (let s = 0; s < state.sources.length; s++) {
    const src = state.sources[s];
    const add = src.amp * ampMul;
    if (src.type === "impulse") {
      if (t === 1) uCur[src.y * COLS + src.x] += add;
    } else if (src.type === "harmonic") {
      uCur[src.y * COLS + src.x] += add * phase;
    }
  }

  // 2. 更新内部格点
  for (let y = 1; y < ROWS - 1; y++) {
    const row = y * COLS;
    for (let x = 1; x < COLS - 1; x++) {
      const i = row + x;
      if (barrier[i]) { uNext[i] = 0; continue; }
      uNext[i] = interiorNext(uCur, uPrev, i, c2, damping);
    }
  }

  // 3. 处理边界
  const bd = state.boundary;
  if (bd === "fixed") {
    for (let x = 0; x < COLS; x++) {
      uNext[x] = 0;
      uNext[(ROWS - 1) * COLS + x] = 0;
    }
    for (let y = 0; y < ROWS; y++) {
      uNext[y * COLS] = 0;
      uNext[y * COLS + COLS - 1] = 0;
    }
  } else if (bd === "free") {
    const freeCell = function (x, y) {
      const i = y * COLS + x;
      if (barrier[i]) { uNext[i] = 0; return; }
      const xl = x > 0 ? x - 1 : 0;
      const xr = x < COLS - 1 ? x + 1 : COLS - 1;
      const yu = y > 0 ? y - 1 : 0;
      const yd = y < ROWS - 1 ? y + 1 : ROWS - 1;
      const nb = uCur[y * COLS + xl] + uCur[y * COLS + xr] + uCur[yu * COLS + x] + uCur[yd * COLS + x];
      uNext[i] = (2 * uCur[i] - uPrev[i] + c2 * (nb - 4 * uCur[i])) * damping;
    };
    for (let x = 0; x < COLS; x++) {
      freeCell(x, 0);
      freeCell(x, ROWS - 1);
    }
    for (let y = 1; y < ROWS - 1; y++) {
      freeCell(0, y);
      freeCell(COLS - 1, y);
    }
  } else {
    const k = (c - 1) / (c + 1);
    for (let x = 1; x < COLS - 1; x++) {
      let b = x, inn = x + COLS;
      uNext[b] = (uCur[inn] + k * (uNext[inn] - uCur[b])) * damping;
      b = (ROWS - 1) * COLS + x;
      inn = (ROWS - 2) * COLS + x;
      uNext[b] = (uCur[inn] + k * (uNext[inn] - uCur[b])) * damping;
    }
    for (let y = 1; y < ROWS - 1; y++) {
      let b = y * COLS, inn = y * COLS + 1;
      uNext[b] = (uCur[inn] + k * (uNext[inn] - uCur[b])) * damping;
      b = y * COLS + COLS - 1;
      inn = y * COLS + COLS - 2;
      uNext[b] = (uCur[inn] + k * (uNext[inn] - uCur[b])) * damping;
    }
    uNext[0] = 0;
    uNext[COLS - 1] = 0;
    uNext[(ROWS - 1) * COLS] = 0;
    uNext[(ROWS - 1) * COLS + COLS - 1] = 0;
  }

  // 3b. 平面波驱动列：按正弦设定下一时刻的列值（Dirichlet 驱动，障碍格除外）
  const srcs = state.sources;
  for (let s = 0; s < srcs.length; s++) {
    const src = srcs[s];
    if (src.type !== "plane") continue;
    const v = src.amp * ampMul * phase;
    for (let y = 0; y < ROWS; y++) {
      const i = y * COLS + src.x;
      if (!barrier[i]) uNext[i] = v;
    }
  }

  // 4. 交换
  const retired = state.uPrev;
  state.uPrev = state.uCur;
  state.uCur = state.uNext;
  state.uNext = retired;
  state.step = t;

  // 5. 统计
  recomputeStats(state);
  return state.stats;
}

function colorGain(preset) {
  return preset && typeof preset.colorGain === "number" && preset.colorGain > 0 ? preset.colorGain : 1;
}

function bandIndex(u) {
  let v = u;
  if (v < -1) v = -1;
  if (v > 1) v = 1;
  const idx = Math.round((v + 1) * 3);
  return idx < 0 ? 0 : idx > 6 ? 6 : idx;
}

const engineApi = {
  ASSET_PRESETS,
  ASSET_RULES,
  ASSET_TOKENS,
  COLS,
  ROWS,
  buildBarrierMap,
  createEngine,
  stepOnce,
  recomputeStats,
  bandIndex,
  colorGain
};

if (typeof module !== "undefined" && module.exports) {
  module.exports = engineApi;
}

if (typeof document !== "undefined") {
  (function () {
    const PRESETS = ASSET_PRESETS.presets;
    const LIMITS = ASSET_RULES.limits;
    const MAX_STEPS = ASSET_RULES.frame.maxStepsPerFrame;
    const INJECT_AMP = ASSET_RULES.interaction.injectAmp;
    const HISTORY_MAX = 160;

    const $ = function (id) { return document.getElementById(id); };
    const canvas = $("wave-canvas");
    const ctx = canvas.getContext("2d");
    const CELL_W = canvas.width / COLS;
    const CELL_H = canvas.height / ROWS;

    const els = {
      play: $("btn-play"),
      reset: $("btn-reset"),
      theme: $("btn-theme"),
      help: $("btn-help"),
      helpClose: $("btn-help-close"),
      helpDialog: $("help-dialog"),
      presetList: $("preset-list"),
      presetCount: $("preset-count"),
      prev: $("btn-prev-preset"),
      next: $("btn-next-preset"),
      curName: $("cur-name"),
      curDesc: $("cur-desc"),
      pauseBadge: $("pause-badge"),
      hint: $("hint-line"),
      statusPreset: $("status-preset"),
      statusState: $("status-state"),
      statStep: $("stat-step"),
      statEnergy: $("stat-energy"),
      statPeak: $("stat-peak"),
      statActive: $("stat-active"),
      statFps: $("stat-fps"),
      statFrames: $("stat-frames"),
      energyLine: $("energy-line"),
      energyArea: $("energy-area"),
      energySpan: $("energy-span"),
      rngC: $("rng-c"),
      rngDamping: $("rng-damping"),
      rngAmp: $("rng-amp"),
      rngFreq: $("rng-freq"),
      rngTime: $("rng-timescale"),
      outC: $("out-c"),
      outDamping: $("out-damping"),
      outAmp: $("out-amp"),
      outFreq: $("out-freq"),
      outTime: $("out-timescale")
    };

    let currentIndex = 0;
    let engine = null;
    let running = false;
    let dragging = false;
    let lastCell = -1;
    let acc = 0;
    let frameCount = 0;
    let fpsStamp = 0;
    let uiStamp = 0;
    const frameStamps = [];
    let history = [0];
    let palette = { bands: ASSET_TOKENS.waveLight, obstacle: ASSET_TOKENS.light.ink, marker: ASSET_TOKENS.light.accent2 };

    function currentPreset() { return PRESETS[currentIndex]; }

    function refreshPalette() {
      const dark = document.documentElement.dataset.theme === "dark";
      const tk = dark ? ASSET_TOKENS.dark : ASSET_TOKENS.light;
      palette = {
        bands: dark ? ASSET_TOKENS.waveDark : ASSET_TOKENS.waveLight,
        obstacle: tk.ink,
        marker: tk.accent2
      };
    }

    function render() {
      if (!engine) return;
      const u = engine.uCur, barrier = engine.barrier, bands = palette.bands;
      const gain = colorGain(currentPreset());
      ctx.fillStyle = palette.obstacle;
      for (let y = 0; y < ROWS; y++) {
        const row = y * COLS;
        for (let x = 0; x < COLS; x++) {
          const i = row + x;
          if (barrier[i]) continue;
          ctx.fillStyle = bands[bandIndex(u[i] * gain)];
          ctx.fillRect(x * CELL_W, y * CELL_H, CELL_W, CELL_H);
        }
      }
      ctx.fillStyle = palette.obstacle;
      for (let y = 0; y < ROWS; y++) {
        const row = y * COLS;
        for (let x = 0; x < COLS; x++) {
          if (barrier[row + x]) ctx.fillRect(x * CELL_W, y * CELL_H, CELL_W, CELL_H);
        }
      }
      ctx.fillStyle = palette.marker;
      for (let s = 0; s < engine.sources.length; s++) {
        const src = engine.sources[s];
        ctx.beginPath();
        ctx.arc(src.x * CELL_W + CELL_W / 2, src.y * CELL_H + CELL_H / 2, Math.min(CELL_W, CELL_H) * 0.62, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    function drawEnergy() {
      const n = history.length;
      let max = 1;
      for (let i = 0; i < n; i++) if (history[i] > max) max = history[i];
      const pts = [];
      const area = [];
      for (let i = 0; i < n; i++) {
        const x = n === 1 ? 0 : (i / (n - 1)) * 300;
        const y = 88 - (history[i] / max) * 78;
        pts.push(x.toFixed(1) + "," + y.toFixed(1));
        area.push((i === 0 ? "M" : "L") + x.toFixed(1) + " " + y.toFixed(1));
      }
      els.energyLine.setAttribute("points", pts.join(" "));
      els.energyArea.setAttribute("d", n > 1 ? area.join(" ") + " L300 90 L0 90 Z" : "");
      els.energySpan.textContent = "峰值 " + max.toFixed(2) + " · 最近 " + engine.step + " 步";
    }

    function updateReadouts(force) {
      if (!engine) return;
      const s = engine.stats;
      els.statStep.textContent = String(engine.step);
      els.statEnergy.textContent = s.energy.toFixed(2);
      els.statPeak.textContent = s.peak.toFixed(2);
      els.statActive.textContent = String(s.active);
      els.statFrames.textContent = String(frameCount);
      if (force) {
        els.statFps.textContent = "0";
      }
      drawEnergy();
    }

    function updateSliderOutputs() {
      const p = engine.params;
      els.outC.textContent = p.c.toFixed(2);
      els.outDamping.textContent = p.damping.toFixed(3);
      els.outAmp.textContent = p.ampMul.toFixed(2) + "×";
      els.outFreq.textContent = String(p.freq);
      els.outTime.textContent = p.timeScale.toFixed(2) + "×";
      els.rngC.value = String(p.c);
      els.rngDamping.value = String(p.damping);
      els.rngAmp.value = String(p.ampMul);
      els.rngFreq.value = String(p.freq);
      els.rngTime.value = String(p.timeScale);
    }

    function updateHints() {
      const p = engine.params;
      const msgs = [];
      if (p.c >= LIMITS.cMax - 1e-9) msgs.push("波速系数已到上限 0.50（二维稳定上限约 0.707）");
      if (p.damping <= LIMITS.dampingMin + 1e-9) msgs.push("阻尼已到最小 0.96：波形会很快平息");
      if (p.ampMul <= LIMITS.ampMulMin + 1e-9) msgs.push("激励幅度已到最小 0.25×");
      els.hint.textContent = msgs.join(" · ");
    }

    function markPresetButtons() {
      const btns = els.presetList.querySelectorAll(".preset-btn");
      for (let i = 0; i < btns.length; i++) {
        btns[i].setAttribute("aria-pressed", i === currentIndex ? "true" : "false");
      }
    }

    function setRunning(next) {
      running = next;
      els.play.textContent = running ? "暂停" : "开始";
      els.play.setAttribute("aria-pressed", running ? "true" : "false");
      els.statusState.textContent = running ? "运行中" : "已暂停";
      els.pauseBadge.hidden = running;
      ariaSync();
    }

    function ariaSync() {
      const p = currentPreset();
      const bdText = p.boundary === "fixed" ? "固定边界" : p.boundary === "free" ? "自由边界" : "吸收边界";
      canvas.setAttribute("aria-label", "波场：" + p.name + "，" + bdText + "，时间步 " + engine.step + "，峰值波高 " + engine.stats.peak.toFixed(2));
    }

    function applyPreset(index, preserveMotion) {
      currentIndex = (index + PRESETS.length) % PRESETS.length;
      const p = currentPreset();
      const prevParams = engine ? engine.params : null;
      engine = createEngine(p, {
        ampMul: prevParams && preserveMotion ? prevParams.ampMul : LIMITS.ampMulDefault,
        timeScale: prevParams && preserveMotion ? prevParams.timeScale : LIMITS.timeScaleDefault
      });
      acc = 0;
      history = [0];
      lastCell = -1;
      els.curName.textContent = p.name;
      els.curDesc.textContent = p.description;
      els.statusPreset.textContent = p.name;
      markPresetButtons();
      updateSliderOutputs();
      updateHints();
      updateReadouts(true);
      render();
      ariaSync();
    }

    function buildPresetButtons() {
      els.presetCount.textContent = String(PRESETS.length);
      for (let i = 0; i < PRESETS.length; i++) {
        const p = PRESETS[i];
        const b = document.createElement("button");
        b.type = "button";
        b.className = "preset-btn";
        b.setAttribute("aria-pressed", "false");
        const pid = document.createElement("span");
        pid.className = "pid";
        pid.textContent = p.id;
        const nm = document.createElement("span");
        nm.className = "pname";
        nm.textContent = p.name;
        b.appendChild(pid);
        b.appendChild(nm);
        b.addEventListener("click", function () { applyPreset(i, true); });
        els.presetList.appendChild(b);
      }
    }

    function pushHistory() {
      history.push(engine.stats.energy);
      if (history.length > HISTORY_MAX) history.shift();
    }

    function injectAtClient(clientX, clientY) {
      const rect = canvas.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      let gx = Math.floor(((clientX - rect.left) / rect.width) * COLS);
      let gy = Math.floor(((clientY - rect.top) / rect.height) * ROWS);
      if (gx < 0) gx = 0; if (gx > COLS - 1) gx = COLS - 1;
      if (gy < 0) gy = 0; if (gy > ROWS - 1) gy = ROWS - 1;
      const idx = gy * COLS + gx;
      if (idx === lastCell) return;
      lastCell = idx;
      if (engine.barrier[idx]) return;
      engine.uCur[idx] += INJECT_AMP * engine.params.ampMul;
      recomputeStats(engine);
      render();
      updateReadouts(false);
      if (engine.step === 0) {
        history[history.length - 1] = engine.stats.energy;
        drawEnergy();
      }
    }

    function stepSimulation() {
      let steps = 0;
      while (acc >= 1 && steps < MAX_STEPS) {
        stepOnce(engine);
        acc -= 1;
        steps += 1;
        if (engine.step % 6 === 0) pushHistory();
      }
      if (acc > MAX_STEPS) acc = 0;
      return steps;
    }

    function frame(ts) {
      window.requestAnimationFrame(frame);
      if (running) {
        acc += engine.params.timeScale;
        const steps = stepSimulation();
        if (steps > 0) {
          render();
          updateReadouts(false);
        }
        frameCount += 1;
        frameStamps.push(ts);
      }
      while (frameStamps.length && ts - frameStamps[0] > 1000) frameStamps.shift();
      if (ts - fpsStamp > 300) {
        fpsStamp = ts;
        els.statFps.textContent = running && !document.hidden ? String(frameStamps.length) : "0";
        els.statFrames.textContent = String(frameCount);
        ariaSync();
      }
      if (ts - uiStamp > 900) {
        uiStamp = ts;
        els.statFrames.textContent = String(frameCount);
      }
    }

    function bindSlider(input, output, key, fmt) {
      input.addEventListener("input", function () {
        const v = Number(input.value);
        engine.params[key] = v;
        output.textContent = fmt(v);
        updateHints();
        if (key === "c" || key === "damping") {
          els.outC.textContent = engine.params.c.toFixed(2);
          els.outDamping.textContent = engine.params.damping.toFixed(3);
        }
      });
    }

    function toggleTheme() {
      const dark = document.documentElement.dataset.theme !== "dark";
      document.documentElement.dataset.theme = dark ? "dark" : "light";
      els.theme.setAttribute("aria-pressed", dark ? "true" : "false");
      els.theme.textContent = dark ? "浅色" : "深色";
      refreshPalette();
      render();
    }

    function openHelp() {
      if (typeof els.helpDialog.showModal === "function") els.helpDialog.showModal();
      else els.helpDialog.setAttribute("open", "");
    }
    function closeHelp() {
      if (typeof els.helpDialog.close === "function") els.helpDialog.close();
      else els.helpDialog.removeAttribute("open");
      els.help.focus();
    }

    function init() {
      refreshPalette();
      buildPresetButtons();
      const prefersReduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      applyPreset(0, false);
      setRunning(false);
      if (prefersReduced) els.hint.textContent = "已按系统「减少动态效果」默认暂停，按空格或「开始」运行";

      els.play.addEventListener("click", function () { setRunning(!running); });
      els.reset.addEventListener("click", function () {
        const keepAmp = engine.params.ampMul, keepTime = engine.params.timeScale;
        applyPreset(currentIndex, true);
        engine.params.ampMul = keepAmp;
        engine.params.timeScale = keepTime;
        updateSliderOutputs();
        updateHints();
        updateReadouts(true);
      });
      els.theme.addEventListener("click", toggleTheme);
      els.help.addEventListener("click", openHelp);
      els.helpClose.addEventListener("click", closeHelp);
      els.helpDialog.addEventListener("click", function (ev) {
        if (ev.target === els.helpDialog) closeHelp();
      });
      els.prev.addEventListener("click", function () { applyPreset(currentIndex - 1, true); });
      els.next.addEventListener("click", function () { applyPreset(currentIndex + 1, true); });

      bindSlider(els.rngC, els.outC, "c", function (v) { return v.toFixed(2); });
      bindSlider(els.rngDamping, els.outDamping, "damping", function (v) { return v.toFixed(3); });
      bindSlider(els.rngAmp, els.outAmp, "ampMul", function (v) { return v.toFixed(2) + "×"; });
      bindSlider(els.rngFreq, els.outFreq, "freq", function (v) { return String(v); });
      bindSlider(els.rngTime, els.outTime, "timeScale", function (v) { return v.toFixed(2) + "×"; });

      canvas.addEventListener("pointerdown", function (ev) {
        dragging = true;
        lastCell = -1;
        if (canvas.setPointerCapture) { try { canvas.setPointerCapture(ev.pointerId); } catch (e) { /* 忽略捕获失败 */ } }
        injectAtClient(ev.clientX, ev.clientY);
        ev.preventDefault();
      });
      canvas.addEventListener("pointermove", function (ev) {
        if (!dragging) return;
        injectAtClient(ev.clientX, ev.clientY);
      });
      const endDrag = function () { dragging = false; lastCell = -1; };
      canvas.addEventListener("pointerup", endDrag);
      canvas.addEventListener("pointercancel", endDrag);

      document.addEventListener("keydown", function (ev) {
        if (ev.metaKey || ev.ctrlKey || ev.altKey) return;
        const target = ev.target;
        const typing = target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable);
        if (ev.key === "Escape") {
          if (els.helpDialog.hasAttribute("open")) { closeHelp(); }
          return;
        }
        if (typing) return;
        if (ev.code === "Space" || ev.key === " ") {
          if (target && target.tagName === "BUTTON") return;
          ev.preventDefault();
          setRunning(!running);
        } else if (ev.key === "r" || ev.key === "R") {
          els.reset.click();
        } else if (ev.key === "h" || ev.key === "H") {
          if (els.helpDialog.hasAttribute("open")) closeHelp(); else openHelp();
        }
      });

      document.addEventListener("visibilitychange", function () {
        if (document.hidden) {
          els.statFps.textContent = "0";
        }
      });

      window.requestAnimationFrame(frame);
    }

    init();
  })();
}
