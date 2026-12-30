/* 虹珀棋园 HONGPU MATCHWORKS · 确定性消除解谜引擎 + 界面驱动
 * 纯逻辑不依赖 DOM：LCG、棋盘生成、匹配检测、交换结算、下落补位、特殊块、重排、计分、目标。
 * 末尾通过 module.exports 导出，verify.mjs 用 require 复算手算示例与操作序列。
 */
const ASSET_LEVELS = {"brand":{"name":"虹珀棋园","en":"HONGPU MATCHWORKS","tagline":"交换两颗元素，点亮一整片连珠","studio":"半勺游戏社（虚构独立游戏工作室）","note":"所有关卡、元素与数值均为虚构演示数据，用于消除解谜网页游戏题包。"},"meta":{"version":"1.0.0","defaultLevel":"l01","boardRows":8,"boardCols":8,"goalTypes":["targetScore","collect","clear"]},"elements":[{"index":0,"id":"amber","name":"虹珀","glyph":"◆"},{"index":1,"id":"tide","name":"潮蓝","glyph":"●"},{"index":2,"id":"moss","name":"苔绿","glyph":"▲"},{"index":3,"id":"frost","name":"霜白","glyph":"✦"},{"index":4,"id":"ember","name":"焰橙","glyph":"✹"},{"index":5,"id":"vine","name":"藤紫","glyph":"❋"},{"index":6,"id":"sand","name":"砂金","glyph":"◈"}],"levels":[{"id":"l01","name":"初见虹珀","colors":5,"moves":20,"seed":11001,"goal":{"type":"targetScore","value":1000},"stones":[],"difficulty":"入门","description":"五种元素的入门棋局：在 20 步里拿到 1000 分，先熟悉三连与连锁。"},{"id":"l02","name":"潮蓝收集","colors":5,"moves":18,"seed":11002,"goal":{"type":"collect","color":1,"value":20},"stones":[],"difficulty":"轻松","description":"收集 20 颗潮蓝元素；四连生成的直线块能一次扫掉整行或整列。"},{"id":"l03","name":"清扫广场","colors":5,"moves":20,"seed":11003,"goal":{"type":"clear","value":65},"stones":[],"difficulty":"轻松","description":"不做指定元素，只要求消除 65 格：多制造连锁更划算。"},{"id":"l04","name":"藤紫实验","colors":6,"moves":22,"seed":11004,"goal":{"type":"collect","color":5,"value":18},"stones":[],"difficulty":"进阶","description":"六种元素下收集 18 颗藤紫；把同色连成五连可以换到万能块。"},{"id":"l05","name":"霜白与石","colors":6,"moves":24,"seed":11005,"goal":{"type":"targetScore","value":1500},"stones":[{"r":3,"c":3},{"r":4,"c":4}],"difficulty":"进阶","description":"棋盘中央嵌了两块石头，不能交换也不会被清除，落子要绕开它们；目标 1500 分。"},{"id":"l06","name":"砂金任务","colors":7,"moves":22,"seed":11006,"goal":{"type":"collect","color":6,"value":10},"stones":[],"difficulty":"进阶","description":"七种元素里只认砂金：用直线块与爆炸块一次带走多颗砂金，目标 10 颗。"},{"id":"l07","name":"双石回廊","colors":5,"moves":24,"seed":11007,"goal":{"type":"targetScore","value":1500},"stones":[{"r":2,"c":2},{"r":2,"c":5},{"r":5,"c":2},{"r":5,"c":5}],"difficulty":"挑战","description":"四块石头把棋盘分成九个区域，利用下落把它们上方的元素集中起来；目标 1500 分。"},{"id":"l08","name":"清扫回廊","colors":6,"moves":22,"seed":11008,"goal":{"type":"clear","value":70},"stones":[],"difficulty":"进阶","description":"六种元素下消除 70 格，连锁越多越省步数。"},{"id":"l09","name":"焰橙冲刺","colors":6,"moves":20,"seed":11009,"goal":{"type":"collect","color":4,"value":18},"stones":[],"difficulty":"挑战","description":"20 步内收集 18 颗焰橙，需要至少一次四连直线块。"},{"id":"l10","name":"七色棋局","colors":7,"moves":26,"seed":11010,"goal":{"type":"targetScore","value":1400},"stones":[],"difficulty":"挑战","description":"七种元素让自然三连变少，26 步内拿到 1400 分。"},{"id":"l11","name":"石阵清扫","colors":6,"moves":24,"seed":11011,"goal":{"type":"clear","value":95},"stones":[{"r":1,"c":1},{"r":1,"c":6},{"r":6,"c":1},{"r":6,"c":6}],"difficulty":"大师","description":"四角各一块石头的石阵里消除 95 格：用到爆炸块与万能块会更稳。"},{"id":"l12","name":"虹珀终章","colors":7,"moves":28,"seed":11012,"goal":{"type":"targetScore","value":1500},"stones":[{"r":3,"c":4},{"r":4,"c":3}],"difficulty":"大师","description":"终章棋局：七种元素、两块石头、28 步，拿到 1500 分。"}]};
const ASSET_RULES = {"version":"1.0.0","note":"虹珀棋园确定性规则：固定 8×8 棋盘、固定 LCG、固定匹配与结算顺序；给定关卡种子与交换序列即可复算。","board":{"rows":8,"cols":8,"empty":-1,"stone":-2,"index":"格点索引 = r * 8 + c（r 为行、c 为列，均从 0 开始，第 0 行在最上方）"},"tiles":{"normal":"0..colors-1 为普通元素（colors 为关卡元素种类数，5–7）：0 虹珀、1 潮蓝、2 苔绿、3 霜白、4 焰橙、5 藤紫、6 砂金","lineH":"10 + color：横向直线块，被消除时引爆整行","lineV":"20 + color：纵向直线块，被消除时引爆整列","bomb":"30 + color：爆炸块，被消除时引爆周围 3×3","rainbow":"40：万能块，没有颜色，不参与三连匹配；与普通块或带色特殊块交换时引爆","colorOf":"普通块与带色特殊块的颜色 = tile % 10；万能块与石头的颜色 = -1，不参与匹配"},"lcg":{"a":1664525,"c":1013904223,"m":4294967296,"next":"state = (1664525 * state + 1013904223) mod 4294967296（每一步都从上一次的 state 出发）","int":"取 [0, n) 整数 = floor(state / 4294967296 * n)，取自 next 之后的新 state","seed":"每关的 seed 字段，作为 LCG 的初始 state","note":"棋盘、补位与重排全部只用这条 LCG，不使用随机数与系统时间。"},"generation":{"order":"按行扫描 r = 0..7、每行按列 c = 0..7（行优先）","stone":"关卡 stones 列出的格子直接写为石头（-2），不抽取 LCG","draw":"对每个非石头格子执行 rng.nextInt(colors) 取一个候选元素","avoidTriple":"若候选元素会与左侧两格（c-1、c-2）或上方两格（r-1、r-2）组成三连，则作废并重新抽取；最多重抽 6 次（每次重抽都消耗一次 LCG）","fallback":"6 次都不合法时，按 0,1,2,…,colors-1 顺序取第一个不会形成三连的元素（不再消耗 LCG）","ensureMove":"整盘填完后检查：若存在现成三连或没有任何可行交换，则用当前 LCG 状态整盘重填，最多尝试 80 次，取第一次满足「无三连且有可行交换」的棋盘"},"matching":{"runs":"先按行扫描横向连续同色（颜色由 colorOf 决定）≥3 的极大段，再按列扫描纵向连续同色 ≥3 的极大段；万能块（40）与石头（-2）不参与匹配","elimination":"所有极大段覆盖的格子取并集作为本轮消除集合（同色 L 形、T 形会合并成一个集合）","triggerOrder":"集合内的带色特殊块按格点索引升序依次引爆；引爆新增的格子若含其它特殊块会继续引爆，直到没有新格子加入"},"swap":{"adjacency":"只有正交相邻（|r1-r2| + |c1-c2| = 1）的两格可以交换；石头、空格不可交换","validate":"普通交换后若棋盘没有任何 ≥3 连，则两格换回、不扣步数，返回原因 no-match","rainbowSwap":"任一格为万能块且另一格不是万能块（也不是石头）时，无需匹配直接生效：扣 1 步，消除盘面上所有与另一格同色的带色格子，加上万能块本身；随后照常检测连锁","consume":"确认交换有效后立即 movesLeft -= 1，再进入结算","status":"非 playing 状态、越界、不相邻、石头、空格、无匹配时返回 ok=false 并给出 reason"},"scoring":{"basePerTile":10,"chainMultiplier":"第 chain 环消除 n 格得分 = 10 × n × chain（chain 从 1 开始，连锁每多一环倍率 +1）","createBonus":{"line":30,"bomb":40,"rainbow":50},"triggerBonus":{"line":25,"bomb":35,"rainbow":45},"order":"单环得分 = 10 × 本环消除格数 × chain + 本环引爆的特殊块奖励 + 本环新生成特殊块的奖励（仅第 1 环可能生成）","cleared":"已消除格数 cleared += 本环消除集合大小（含被特殊块炸掉的格子）","collect":"收集计数 collected[color] += 本环消除集合中颜色为该 color 的格子数（含带色特殊块）","maxChain":"最大连击 maxChain = 所有交换里出现过的最大 chain；当前连击 currentChain = 最近一次交换的 chain","noNumericDrift":"所有分数、计数均为整数，不做浮点加权"},"gravity":{"direction":"对每一列 c = 0..7 独立处理：从最下方 r = 7 向上扫描，非空非石头格子压到该列当前最靠下的空位","stone":"石头位置固定不动，其上方与下方的格子分别向下压实，互不穿透","refill":"压实完成后，对每一列 c = 0..7 从 r = 7 向上，凡空格（-1）都用 rng.nextInt(colors) 补一个新元素；即补位消费 LCG 的顺序是「列从左到右、每列从下到上」"},"specials":{"creationWhen":"特殊块只在一次交换的连锁第 1 环生成，且只生成 1 个；后续连锁与万能块交换都不生成","priority":"同时满足多种条件时按 爆炸块 > 万能块 > 直线块 取一种","bomb":"本环同时存在横向 ≥3 与纵向 ≥3 的极大段且在某个格子相交（L / T 形）→ 在该交点生成爆炸块 bomb（30 + 该点颜色）；目标格优先取交换落点 (r2,c2)（若它在交点集合里），否则取行优先第一个交点","rainbow":"否则若存在长度 ≥5 的直线极大段 → 生成万能块（40）；目标格优先取交换落点（若它在该段内），否则取该段正中间一格（下标 floor(len/2)）","line":"否则若存在长度 = 4 的直线极大段 → 横向段生成横向直线块 lineH（10 + 颜色），纵向段生成纵向直线块 lineV（20 + 颜色）；目标格优先取交换落点（若它在该段内），否则取该段第 3 格（下标 2）","creationPlacement":"先移除本环消除集合里的全部格子，再把新特殊块写进目标格；它随后照常参与下落","effects":{"lineH":"引爆整行（该行全部非石头格子）","lineV":"引爆整列（该列全部非石头格子）","bomb":"引爆周围 3×3（行 r-1..r+1，列 c-1..c+1，越界裁剪，跳过石头）","rainbow":"被其它特殊块炸到时只移除自己，不额外清色；主动触发只发生在与普通块交换时"}},"reshuffle":{"when":"一次有效交换结算完且连锁稳定后：若目标未达成、步数仍大于 0、且 findMove 找不到任何可行交换，则自动重排","how":"用当前 LCG 状态整盘重填（与 generation 相同规则），最多尝试 80 次，取第一次满足「无现成三连且有可行交换」的棋盘；每次重排 reshuffles += 1","hint":"每次结算后的返回对象 hint 字段给出 findMove 找到的第一个可行交换（行优先扫描：先试向右换，再试向下换），供界面提示使用"},"goals":{"targetScore":"分数 ≥ value 即达成","collect":"collected[color] ≥ value 即达成","clear":"cleared ≥ value 即达成"},"status":{"won":"结算后目标达成 → status = won（优先于步数用尽）","lost":"结算后目标未达成且 movesLeft ≤ 0 → status = lost","playing":"其余情况保持 playing"},"handCalc":{"title":"第 1 步演算示例（5 色、种子 777、无石头）","seed":777,"colors":5,"moves":10,"rows":["01234012","12340123","23101234","34211340","40123401","01234012","12340123","23401234"],"swap":{"r1":2,"c1":2,"r2":3,"c2":2},"steps":["初始棋盘如上（8 行 × 8 列，数字为元素代号），没有任何三连；交换 (r2,c2)=1 与 (r3,c2)=2。","交换后第 3 行变成 3 4 1 1 1 3 4 0，出现横向三连（r3,c2）（r3,c3）（r3,c4），无其它三连。","第 1 环消除 3 格：得分 = 10 × 3 × 1 = 30；没有特殊块生成（段长 = 3）、没有特殊块引爆；cleared = 3，collected[1] = 3。","下落补位：三格都在第 3 行，因此第 2、3、4 列各向下压实一格，各在顶部（第 0 行）补一个新元素。","补位消费 LCG：seed = 777 → 第 1 次 next = 2307240148 → floor(2307240148 / 4294967296 × 5) = 2（补到第 2 列）；第 2 次 next = 3244385827 → 3（第 3 列）；第 3 次 next = 3598587174 → 4（第 4 列）。","补位后棋盘没有任何三连，连锁结束：total score = 30、movesLeft = 9、cleared = 3、maxChain = 1、collected = [0,3,0,0,0]、rng.state = 3598587174。"],"expected":{"ok":true,"scoreGained":30,"score":30,"movesLeft":9,"cleared":3,"maxChain":1,"collected":[0,3,0,0,0],"rngState":3598587174,"board":"01234012/12234123/23340234/34201340/40123401/01234012/12340123/23401234"}},"specialCases":{"note":"四组固定棋盘（5 色、种子 99、moves = 15、目标不设上限）用于核对特殊块规则；初始棋盘均无三连。","line4":{"rows":["01234012","12340123","23401234","40112103","34021401","01234012","12340123","23401234"],"swap":[2,4,3,4],"expected":{"createdKind":"lineH","createdTile":11,"createdIndex":28,"chain1Gained":70,"chain1Cleared":4}},"rainbow5":{"rows":["01234012","12340123","23401234","40113110","34021401","01234012","12340123","23401234"],"swap":[2,4,3,4],"expected":{"createdKind":"rainbow","createdTile":40,"createdIndex":28,"chain1Gained":100,"chain1Cleared":5}},"bombLT":{"rows":["01234012","12340123","23410234","40121302","34012401","01214012","12300123","23441234"],"swap":[2,3,3,3],"expected":{"createdKind":"bomb","createdTile":31,"createdIndex":27,"chain1Gained":90,"chain1Cleared":5}},"rainbowSwap":{"rows":["R1234012","12340123","23401234","40211310","34022401","01234012","12340123","23401234"],"swap":[0,0,0,1],"expected":{"chain1Cleared":15,"chain1Gained":150,"totalGained":210,"chainCount":2}}},"sampleSequence":{"levelId":"l01","note":"按 findMove 的行优先扫描顺序连续交换直到通关，用于整体复算；swaps 每项为 [r1, c1, r2, c2]。","swaps":[[0,1,1,1],[0,3,0,4],[0,5,0,6],[1,1,1,2],[0,1,1,1],[1,2,1,3],[0,1,1,1],[0,3,0,4],[0,3,1,3],[0,4,0,5],[0,1,0,2],[0,4,1,4],[0,3,1,3],[0,1,1,1],[1,2,2,2],[0,1,0,2],[2,1,2,2],[0,0,0,1]],"expected":{"score":1005,"movesLeft":2,"cleared":76,"maxChain":3,"collected":[21,10,24,10,11],"specialsMade":1,"reshuffles":0,"status":"won","board":"13441104/41320134/04412321/30233133/33404214/11044041/43143401/12332130"}}};
const ASSET_TOKENS = {"name":"虹珀棋园 · 设计变量","version":"1.0.0","description":"浅色 / 深色各 13 个语义色、7 种元素的棋盘配色（底色 + 字形色）、字体栈、圆角、版心、断点与触控尺寸；game/styles.css 的变量逐项与它对应。对比度记录由 WCAG 2.1 相对亮度公式算出，全部 ≥ 4.5。","light":{"bg":"#fbf6ec","surface":"#fffdf8","surface2":"#f1e8d6","ink":"#2a1f12","muted":"#6a5741","line":"#d9c9ae","accent":"#0b6a73","accentInk":"#f2fcfc","accent2":"#b3541e","accent2Ink":"#fff7f0","ok":"#256a41","warn":"#a8352a","cool":"#5a55c8"},"dark":{"bg":"#131019","surface":"#1c1725","surface2":"#272035","ink":"#f5efe4","muted":"#b3a593","line":"#3a3148","accent":"#4fd1c5","accentInk":"#06231f","accent2":"#f0a15a","accent2Ink":"#2a1503","ok":"#6fd39b","warn":"#ff8a7a","cool":"#a9a4ff"},"elements":[{"index":0,"id":"amber","name":"虹珀","glyph":"◆","light":{"bg":"#e0a020","glyph":"#2b1c00"},"dark":{"bg":"#f0b23a","glyph":"#2b1c00"}},{"index":1,"id":"tide","name":"潮蓝","glyph":"●","light":{"bg":"#2870c0","glyph":"#ffffff"},"dark":{"bg":"#4f9be6","glyph":"#06182b"}},{"index":2,"id":"moss","name":"苔绿","glyph":"▲","light":{"bg":"#2f8142","glyph":"#ffffff"},"dark":{"bg":"#5bbd6e","glyph":"#06210c"}},{"index":3,"id":"frost","name":"霜白","glyph":"✦","light":{"bg":"#e6ecf2","glyph":"#243447"},"dark":{"bg":"#dfe8f2","glyph":"#1c2a3a"}},{"index":4,"id":"ember","name":"焰橙","glyph":"✹","light":{"bg":"#b54612","glyph":"#fff8f2"},"dark":{"bg":"#ff7a45","glyph":"#2b0f02"}},{"index":5,"id":"vine","name":"藤紫","glyph":"❋","light":{"bg":"#7b56c9","glyph":"#ffffff"},"dark":{"bg":"#9b7ce8","glyph":"#150a33"}},{"index":6,"id":"sand","name":"砂金","glyph":"◈","light":{"bg":"#c9a227","glyph":"#2a2100"},"dark":{"bg":"#e0b84a","glyph":"#2a2100"}}],"contrast":{"light":{"ink/bg":14.96,"ink/surface":15.85,"ink/surface2":13.24,"muted/bg":6.39,"muted/surface":6.77,"muted/surface2":5.65,"accentInk/accent":6.05,"accent2Ink/accent2":4.71,"accent/surface":6.22,"accent/surface2":5.19,"accent2/surface":4.91,"cool/surface":5.79,"cool/surface2":4.84,"ok/surface":6.42,"ok/surface2":5.36,"warn/surface":6.44,"warn/surface2":5.38},"dark":{"ink/bg":16.44,"ink/surface":15.31,"ink/surface2":13.65,"muted/bg":7.81,"muted/surface":7.27,"muted/surface2":6.49,"accentInk/accent":8.88,"accent2Ink/accent2":8.24,"accent/surface":9.39,"accent/surface2":8.38,"accent2/surface":8.3,"cool/surface":7.88,"cool/surface2":7.02,"ok/surface":9.57,"ok/surface2":8.53,"warn/surface":7.65,"warn/surface2":6.82}},"elementContrast":{"light":["amber 7.27","tide 5.04","moss 4.84","frost 10.65","ember 5.19","vine 5.23","sand 6.6"],"dark":["amber 8.78","tide 6.11","moss 7.27","frost 11.77","ember 6.93","vine 5.74","sand 8.45"]},"font":{"sans":"\"PingFang SC\", \"Microsoft YaHei\", \"Noto Sans CJK SC\", system-ui, sans-serif","mono":"\"Cascadia Mono\", \"SFMono-Regular\", Consolas, monospace"},"radius":18,"radiusSm":12,"wrap":1240,"breakpoints":[1024,900,640],"tap":44,"board":{"cellRadius":10,"gap":4,"cols":8,"rows":8,"maxWidth":560},"shadow":"0 14px 34px rgba(42, 31, 18, 0.14)"};

const ROWS = 8;
const COLS = 8;
const EMPTY = -1;
const STONE = -2;
const RAINBOW = 40;

const SCORE = {
  basePerTile: 10,
  bonusLineTrigger: 25,
  bonusBombTrigger: 35,
  bonusRainbowTrigger: 45,
  bonusLineCreate: 30,
  bonusBombCreate: 40,
  bonusRainbowCreate: 50,
  maxChain: 50
};

function tileColor(t) {
  if (t < 0) return -1;
  if (t >= RAINBOW) return -1;
  return t % 10;
}

function specialKind(t) {
  if (t < 10) return "";
  if (t >= RAINBOW) return "rainbow";
  if (t >= 30) return "bomb";
  if (t >= 20) return "lineV";
  return "lineH";
}

function makeRng(state) {
  const rng = {
    state: state >>> 0,
    nextInt(n) {
      rng.state = (1664525 * rng.state + 1013904223) % 4294967296;
      return Math.floor((rng.state / 4294967296) * n);
    }
  };
  return rng;
}

function cloneCells(cells) {
  return cells.map(function (row) { return row.slice(); });
}

function stoneListOf(level) {
  return (level.stones || []).map(function (s) { return { r: s.r, c: s.c }; });
}

function stoneSet(stones) {
  const set = new Set();
  (stones || []).forEach(function (s) { set.add(s.r * COLS + s.c); });
  return set;
}

function fitsNoTriple(cells, r, c, t) {
  if (c >= 2 && cells[r][c - 1] === t && cells[r][c - 2] === t) return false;
  if (r >= 2 && cells[r - 1][c] === t && cells[r - 2][c] === t) return false;
  return true;
}

function fillBoard(cells, colors, stones, rng) {
  const stonesAt = stoneSet(stones);
  for (let r = 0; r < ROWS; r++) {
    cells[r] = [];
    for (let c = 0; c < COLS; c++) {
      if (stonesAt.has(r * COLS + c)) { cells[r][c] = STONE; continue; }
      let chosen = -1;
      for (let attempt = 0; attempt < 6; attempt++) {
        const t = rng.nextInt(colors);
        if (fitsNoTriple(cells, r, c, t)) { chosen = t; break; }
      }
      if (chosen < 0) {
        for (let t = 0; t < colors; t++) {
          if (fitsNoTriple(cells, r, c, t)) { chosen = t; break; }
        }
      }
      if (chosen < 0) chosen = 0;
      cells[r][c] = chosen;
    }
  }
  return cells;
}

function buildBoard(colors, stones, rng) {
  let board = null;
  for (let attempt = 0; attempt < 80; attempt++) {
    const cells = [];
    fillBoard(cells, colors, stones, rng);
    board = cells;
    if (findMatches(cells).length === 0 && findMove(cells)) return { cells: cells, ok: true };
  }
  return { cells: board, ok: false };
}

function findMatches(cells) {
  const runs = [];
  for (let r = 0; r < ROWS; r++) {
    let c = 0;
    while (c < COLS) {
      const color = tileColor(cells[r][c]);
      if (color < 0) { c += 1; continue; }
      let e = c + 1;
      while (e < COLS && tileColor(cells[r][e]) === color) e += 1;
      if (e - c >= 3) runs.push({ dir: "h", color: color, r: r, c: c, len: e - c });
      c = e;
    }
  }
  for (let c = 0; c < COLS; c++) {
    let r = 0;
    while (r < ROWS) {
      const color = tileColor(cells[r][c]);
      if (color < 0) { r += 1; continue; }
      let e = r + 1;
      while (e < ROWS && tileColor(cells[e][c]) === color) e += 1;
      if (e - r >= 3) runs.push({ dir: "v", color: color, r: r, c: c, len: e - r });
      r = e;
    }
  }
  return runs;
}

function runCells(run) {
  const out = [];
  for (let i = 0; i < run.len; i++) {
    out.push(run.dir === "h" ? run.r * COLS + run.c + i : (run.r + i) * COLS + run.c);
  }
  return out;
}

function cellAt(cells, idx) {
  return cells[Math.floor(idx / COLS)][idx % COLS];
}

function findMove(cells) {
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const a = cells[r][c];
      if (a === STONE) continue;
      if (c + 1 < COLS && cells[r][c + 1] !== STONE) {
        const b = cells[r][c + 1];
        cells[r][c] = b;
        cells[r][c + 1] = a;
        const hit = findMatches(cells).length > 0;
        cells[r][c] = a;
        cells[r][c + 1] = b;
        if (hit) return { r1: r, c1: c, r2: r, c2: c + 1 };
      }
      if (r + 1 < ROWS && cells[r + 1][c] !== STONE) {
        const b = cells[r + 1][c];
        cells[r][c] = b;
        cells[r + 1][c] = a;
        const hit = findMatches(cells).length > 0;
        cells[r][c] = a;
        cells[r + 1][c] = b;
        if (hit) return { r1: r, c1: c, r2: r + 1, c2: c };
      }
    }
  }
  return null;
}

function expandSpecials(cells, set) {
  const triggered = [];
  const done = new Set();
  let changed = true;
  while (changed) {
    changed = false;
    const list = Array.from(set).sort(function (a, b) { return a - b; });
    for (const idx of list) {
      if (done.has(idx)) continue;
      const t = cellAt(cells, idx);
      if (t < 10 || t >= RAINBOW) continue;
      done.add(idx);
      const kind = specialKind(t);
      const r = Math.floor(idx / COLS);
      const c = idx % COLS;
      const add = [];
      if (kind === "lineH") {
        for (let x = 0; x < COLS; x++) add.push(r * COLS + x);
      } else if (kind === "lineV") {
        for (let y = 0; y < ROWS; y++) add.push(y * COLS + c);
      } else {
        for (let y = Math.max(0, r - 1); y <= Math.min(ROWS - 1, r + 1); y++) {
          for (let x = Math.max(0, c - 1); x <= Math.min(COLS - 1, c + 1); x++) add.push(y * COLS + x);
        }
      }
      triggered.push({ idx: idx, kind: kind, row: r, col: c });
      for (const a of add) {
        const v = cellAt(cells, a);
        if (v === STONE || v === EMPTY) continue;
        if (!set.has(a)) { set.add(a); changed = true; }
      }
    }
  }
  triggered.sort(function (a, b) { return a.idx - b.idx; });
  return triggered;
}

function chooseSpecial(cells, runs, swapIdx) {
  const hs = runs.filter(function (x) { return x.dir === "h"; });
  const vs = runs.filter(function (x) { return x.dir === "v"; });
  const inter = [];
  for (const h of hs) {
    for (const v of vs) {
      if (v.c >= h.c && v.c < h.c + h.len && h.r >= v.r && h.r < v.r + v.len) inter.push(h.r * COLS + v.c);
    }
  }
  inter.sort(function (a, b) { return a - b; });
  if (inter.length) {
    const target = inter.indexOf(swapIdx) >= 0 ? swapIdx : inter[0];
    const color = tileColor(cellAt(cells, target));
    return { kind: "bomb", color: color, index: target, tile: 30 + color, bonus: SCORE.bonusBombCreate };
  }
  const fives = runs.filter(function (x) { return x.len >= 5; });
  if (fives.length) {
    const run = fives.find(function (x) { return runCells(x).indexOf(swapIdx) >= 0; }) || fives[0];
    const cellsIn = runCells(run);
    const target = cellsIn.indexOf(swapIdx) >= 0 ? swapIdx : cellsIn[Math.floor(run.len / 2)];
    return { kind: "rainbow", color: run.color, index: target, tile: RAINBOW, bonus: SCORE.bonusRainbowCreate };
  }
  const fours = runs.filter(function (x) { return x.len === 4; });
  if (fours.length) {
    const run = fours.find(function (x) { return runCells(x).indexOf(swapIdx) >= 0; }) || fours[0];
    const cellsIn = runCells(run);
    const target = cellsIn.indexOf(swapIdx) >= 0 ? swapIdx : cellsIn[2];
    const kind = run.dir === "h" ? "lineH" : "lineV";
    const tile = (kind === "lineH" ? 10 : 20) + run.color;
    return { kind: kind, color: run.color, index: target, tile: tile, bonus: SCORE.bonusLineCreate };
  }
  return null;
}

function applyGravityRefill(cells, game) {
  for (let c = 0; c < COLS; c++) {
    let write = ROWS - 1;
    for (let r = ROWS - 1; r >= 0; r--) {
      const t = cells[r][c];
      if (t === STONE) { write = r - 1; continue; }
      if (t === EMPTY) continue;
      if (write !== r) {
        cells[write][c] = t;
        cells[r][c] = EMPTY;
      }
      write -= 1;
    }
    for (let r = ROWS - 1; r >= 0; r--) {
      if (cells[r][c] === EMPTY) cells[r][c] = game.rng.nextInt(game.colors);
    }
  }
}

function goalProgress(game, level) {
  const goal = level.goal;
  let cur = 0;
  if (goal.type === "targetScore") cur = game.score;
  else if (goal.type === "collect") cur = game.collected[goal.color] || 0;
  else cur = game.cleared;
  return { cur: cur, target: goal.value, done: cur >= goal.value };
}

function createGame(level) {
  const rng = makeRng(level.seed);
  const stones = stoneListOf(level);
  const built = buildBoard(level.colors, stones, rng);
  const game = {
    levelId: level.id,
    colors: level.colors,
    cells: built.cells,
    stoneList: stones,
    rng: rng,
    score: 0,
    movesLeft: level.moves,
    cleared: 0,
    collected: new Array(level.colors).fill(0),
    maxChain: 0,
    currentChain: 0,
    reshuffles: 0,
    specialsMade: 0,
    status: "playing",
    boardOk: built.ok
  };
  return game;
}

function addToSet(set, cells, idx) {
  const v = cellAt(cells, idx);
  if (v === STONE || v === EMPTY) return;
  set.add(idx);
}

function resolveBoard(game, ctx) {
  const result = { chains: [], scoreGained: 0, cleared: 0 };
  let chain = 0;
  while (chain < SCORE.maxChain) {
    let runs = null;
    let set;
    if (chain === 0 && ctx.rainbow) {
      set = new Set();
      const idx = ctx.otherIdx;
      const t = ctx.otherTile;
      const color = tileColor(t);
      for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
          const v = game.cells[r][c];
          if (v >= 0 && tileColor(v) === color) set.add(r * COLS + c);
        }
      }
      addToSet(set, game.cells, ctx.rainbowIdx);
    } else {
      runs = findMatches(game.cells);
      if (runs.length === 0) break;
      set = new Set();
      for (const run of runs) {
        for (const idx of runCells(run)) addToSet(set, game.cells, idx);
      }
    }
    chain += 1;
    const triggered = expandSpecials(game.cells, set);
    let created = null;
    if (chain === 1 && !ctx.rainbow) created = chooseSpecial(game.cells, runs, ctx.swapIdx);
    const cellsCleared = set.size;
    let gained = SCORE.basePerTile * cellsCleared * chain;
    for (const tg of triggered) {
      gained += tg.kind === "bomb" ? SCORE.bonusBombTrigger : tg.kind === "lineV" || tg.kind === "lineH" ? SCORE.bonusLineTrigger : SCORE.bonusRainbowTrigger;
    }
    if (created) gained += created.bonus;
    game.score += gained;
    game.cleared += cellsCleared;
    const removedColors = {};
    for (const idx of set) {
      const v = cellAt(game.cells, idx);
      const col = tileColor(v);
      if (col >= 0) {
        game.collected[col] += 1;
        removedColors[col] = (removedColors[col] || 0) + 1;
      }
    }
    for (const idx of set) game.cells[Math.floor(idx / COLS)][idx % COLS] = EMPTY;
    if (created) {
      game.cells[Math.floor(created.index / COLS)][created.index % COLS] = created.tile;
      game.specialsMade += 1;
    }
    const before = game.cells.map(function (row) { return row.join(""); });
    applyGravityRefill(game.cells, game);
    const after = game.cells.map(function (row) { return row.join(""); });
    result.chains.push({
      chain: chain,
      cleared: cellsCleared,
      cells: Array.from(set).sort(function (a, b) { return a - b; }),
      triggered: triggered,
      created: created,
      gained: gained,
      removedColors: removedColors
    });
    result.scoreGained += gained;
    result.cleared += cellsCleared;
    game.currentChain = chain;
    game.maxChain = Math.max(game.maxChain, chain);
    if (chain >= 2 && before.join("|") === after.join("|")) break;
  }
  return result;
}

function finalizeGame(game, level) {
  const prog = goalProgress(game, level);
  if (prog.done) {
    game.status = "won";
  } else if (game.movesLeft <= 0) {
    game.status = "lost";
  } else {
    game.status = "playing";
  }
  return prog;
}

function trySwap(game, level, r1, c1, r2, c2) {
  if (game.status !== "playing") return { ok: false, reason: "not-playing", game: game };
  if (r1 < 0 || r1 >= ROWS || c1 < 0 || c1 >= COLS || r2 < 0 || r2 >= ROWS || c2 < 0 || c2 >= COLS) {
    return { ok: false, reason: "out-of-bounds", game: game };
  }
  if (Math.abs(r1 - r2) + Math.abs(c1 - c2) !== 1) return { ok: false, reason: "not-adjacent", game: game };
  const a = game.cells[r1][c1];
  const b = game.cells[r2][c2];
  if (a === STONE || b === STONE) return { ok: false, reason: "stone", game: game };
  if (a === EMPTY || b === EMPTY) return { ok: false, reason: "empty", game: game };

  game.cells[r1][c1] = b;
  game.cells[r2][c2] = a;

  const rainbowA = a === RAINBOW;
  const rainbowB = b === RAINBOW;
  const ctx = { swapIdx: r2 * COLS + c2, rainbow: false };
  if (rainbowA !== rainbowB) {
    const rainbowIdx = rainbowA ? r2 * COLS + c2 : r1 * COLS + c1;
    const otherIdx = rainbowA ? r1 * COLS + c1 : r2 * COLS + c2;
    const otherTile = cellAt(game.cells, otherIdx);
    if (otherTile !== RAINBOW) {
      ctx.rainbow = true;
      ctx.rainbowIdx = rainbowIdx;
      ctx.otherIdx = otherIdx;
      ctx.otherTile = otherTile;
    }
  }
  if (!ctx.rainbow && findMatches(game.cells).length === 0) {
    game.cells[r1][c1] = a;
    game.cells[r2][c2] = b;
    return { ok: false, reason: "no-match", game: game };
  }

  const beforeScore = game.score;
  game.movesLeft -= 1;
  const resolved = resolveBoard(game, ctx);
  let reshuffled = false;
  let nextMove = null;
  const prog = goalProgress(game, level);
  if (!prog.done && game.movesLeft > 0 && !findMove(game.cells)) {
    const built = buildBoardOnce(game, level);
    reshuffled = true;
    nextMove = findMove(game.cells);
    if (!built) nextMove = null;
  }
  finalizeGame(game, level);
  return {
    ok: true,
    reason: "ok",
    swap: { r1: r1, c1: c1, r2: r2, c2: c2 },
    chains: resolved.chains,
    scoreGained: game.score - beforeScore,
    clearedGained: resolved.cleared,
    reshuffled: reshuffled,
    hint: nextMove,
    progress: goalProgress(game, level),
    game: game
  };
}

function buildBoardOnce(game, level) {
  for (let attempt = 0; attempt < 80; attempt++) {
    const cells = [];
    fillBoard(cells, game.colors, game.stoneList, game.rng);
    if (findMatches(cells).length === 0 && findMove(cells)) {
      game.cells = cells;
      game.reshuffles += 1;
      return true;
    }
  }
  return false;
}

function boardToString(cells) {
  return cells.map(function (row) {
    return row.map(function (v) {
      if (v === STONE) return "#";
      if (v === EMPTY) return ".";
      if (v >= RAINBOW) return "R";
      if (v >= 30) return "B" + (v % 10);
      if (v >= 20) return "V" + (v % 10);
      if (v >= 10) return "H" + (v % 10);
      return String(v);
    }).join("");
  }).join("/");
}

/* 仅在 CommonJS（Node 复算脚本）下导出；浏览器里 module 未定义时跳过，避免中断后面的界面驱动。 */
if (typeof module !== "undefined" && module.exports) {
  module.exports = {
  ASSET_LEVELS: ASSET_LEVELS,
  ASSET_RULES: ASSET_RULES,
  ASSET_TOKENS: ASSET_TOKENS,
  ROWS: ROWS,
  COLS: COLS,
  EMPTY: EMPTY,
  STONE: STONE,
  RAINBOW: RAINBOW,
  SCORE: SCORE,
  tileColor: tileColor,
  specialKind: specialKind,
  makeRng: makeRng,
  fillBoard: fillBoard,
  buildBoard: buildBoard,
  findMatches: findMatches,
  findMove: findMove,
  chooseSpecial: chooseSpecial,
  expandSpecials: expandSpecials,
  applyGravityRefill: applyGravityRefill,
  createGame: createGame,
  trySwap: trySwap,
  goalProgress: goalProgress,
  boardToString: boardToString
  };
}

/* ---------- 界面驱动（不参与复算；仅在浏览器中运行） ---------- */
if (typeof document !== "undefined") {
  (function () {
    const LEVELS = ASSET_LEVELS.levels;
    const ELEMENTS = ASSET_LEVELS.elements;
    const $ = function (id) { return document.getElementById(id); };

    const els = {
      board: $("board"),
      pauseOverlay: $("pause-overlay"),
      btnResume: $("btn-resume"),
      btnRestart: $("btn-restart"),
      btnRestart2: $("btn-restart-2"),
      btnNew: $("btn-new"),
      btnHint: $("btn-hint"),
      btnPause: $("btn-pause"),
      btnPrev: $("btn-prev"),
      btnNext: $("btn-next"),
      btnNext2: $("btn-next-2"),
      btnTheme: $("btn-theme"),
      btnHelp: $("btn-help"),
      btnHelpClose: $("btn-help-close"),
      helpDialog: $("help-dialog"),
      levelList: $("level-list"),
      levelCount: $("level-count"),
      levelName: $("level-name"),
      levelDesc: $("level-desc"),
      levelChip: $("level-chip"),
      statusBar: $("status-bar"),
      heroLevel: $("hero-level"),
      heroGoal: $("hero-goal"),
      heroMoves: $("hero-moves"),
      statLevel: $("stat-level"),
      statScore: $("stat-score"),
      statMoves: $("stat-moves"),
      statGoal: $("stat-goal"),
      statCleared: $("stat-cleared"),
      statMaxchain: $("stat-maxchain"),
      statChain: $("stat-chain"),
      statReshuffles: $("stat-reshuffles"),
      goalProgress: $("goal-progress"),
      goalProgressText: $("goal-progress-text")
    };

    const cellEls = [];
    let levelIndex = 0;
    let game = null;
    let selected = null;
    let hintCells = [];
    let paused = false;
    let focusR = 0;
    let focusC = 0;
    let dragStart = null;
    let suppressClick = false;

    function currentLevel() { return LEVELS[levelIndex]; }

    function elementName(color) {
      const e = ELEMENTS[color];
      return e ? e.name : "元素" + color;
    }

    function specialName(kind) {
      if (kind === "lineH") return "横向直线块";
      if (kind === "lineV") return "纵向直线块";
      if (kind === "bomb") return "爆炸块";
      if (kind === "rainbow") return "万能块";
      return "";
    }

    function goalText(lv) {
      const g = lv.goal;
      if (g.type === "targetScore") return g.value + " 分";
      if (g.type === "collect") return "收集 " + g.value + " 颗" + elementName(g.color);
      return "消除 " + g.value + " 格";
    }

    function setStatus(text, cls) {
      els.statusBar.textContent = text;
      els.statusBar.className = "status-bar" + (cls ? " is-" + cls : "");
    }

    function cellLabel(r, c) {
      const t = game.cells[r][c];
      const head = "第 " + (r + 1) + " 行第 " + (c + 1) + " 列 ";
      if (t === STONE) return head + "石头，不可交换";
      if (t === EMPTY) return head + "空";
      const color = tileColor(t);
      const kind = specialKind(t);
      return head + elementName(color) + (kind ? "（" + specialName(kind) + "）" : "普通元素");
    }

    function glyphFor(t) {
      const kind = specialKind(t);
      if (kind === "lineH") return "↔";
      if (kind === "lineV") return "↕";
      if (kind === "bomb") return "✸";
      if (kind === "rainbow") return "✦";
      const color = tileColor(t);
      return ELEMENTS[color] ? ELEMENTS[color].glyph : "◇";
    }

    function paintAll() {
      const locked = paused || game.status !== "playing";
      for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
          const btn = cellEls[r][c];
          const t = game.cells[r][c];
          let cls = "cell";
          const color = tileColor(t);
          if (t === STONE) {
            cls += " stone";
          } else if (t >= 0) {
            const kind = specialKind(t);
            cls += kind === "rainbow" ? " kind-rainbow" : " el-" + color;
            if (kind && kind !== "rainbow") cls += " kind-" + kind;
          }
          const isSel = selected && selected.r === r && selected.c === c;
          if (isSel) cls += " selected";
          if (hintCells.some(function (h) { return h[0] === r && h[1] === c; })) cls += " hint";
          btn.className = cls;
          btn.textContent = t === STONE ? "▩" : (t >= 0 ? glyphFor(t) : "");
          btn.disabled = locked || t === STONE || t === EMPTY;
          if (t === STONE) btn.setAttribute("aria-disabled", "true");
          else btn.removeAttribute("aria-disabled");
          btn.setAttribute("aria-label", cellLabel(r, c));
          btn.setAttribute("aria-selected", isSel ? "true" : "false");
          btn.tabIndex = (r === focusR && c === focusC) ? 0 : -1;
        }
      }
    }

    function updateStats() {
      const lv = currentLevel();
      const prog = goalProgress(game, lv);
      els.statLevel.textContent = lv.id + " " + lv.name;
      els.statScore.textContent = String(game.score);
      els.statMoves.textContent = String(Math.max(0, game.movesLeft));
      els.statGoal.textContent = prog.cur + " / " + prog.target;
      els.statCleared.textContent = String(game.cleared);
      els.statMaxchain.textContent = String(game.maxChain);
      els.statChain.textContent = String(game.currentChain);
      els.statReshuffles.textContent = String(game.reshuffles);
      const pct = Math.max(0, Math.min(100, Math.round((prog.cur / prog.target) * 100)));
      els.goalProgress.value = pct;
      els.goalProgressText.textContent = "目标进度：" + prog.cur + " / " + prog.target + "（" + pct + "%）";
      els.heroLevel.textContent = lv.name;
      els.heroGoal.textContent = goalText(lv);
      els.heroMoves.textContent = String(Math.max(0, game.movesLeft));
    }

    function markLevelButtons() {
      const btns = els.levelList.querySelectorAll(".level-btn");
      for (let i = 0; i < btns.length; i++) {
        btns[i].setAttribute("aria-pressed", i === levelIndex ? "true" : "false");
      }
    }

    function startLevel(index, message) {
      levelIndex = (index + LEVELS.length) % LEVELS.length;
      game = createGame(currentLevel());
      selected = null;
      hintCells = [];
      paused = false;
      focusR = 0;
      focusC = 0;
      dragStart = null;
      els.levelName.textContent = currentLevel().name;
      els.levelDesc.textContent = currentLevel().description;
      els.levelChip.textContent = "目标：" + goalText(currentLevel()) + " · " + currentLevel().difficulty;
      els.btnPause.textContent = "暂停";
      els.btnPause.setAttribute("aria-pressed", "false");
      els.pauseOverlay.hidden = true;
      els.board.setAttribute("aria-label", "8 行 8 列消除棋盘，当前关卡 " + currentLevel().name);
      markLevelButtons();
      paintAll();
      updateStats();
      setStatus(message || ("已载入 " + currentLevel().id + " " + currentLevel().name + "：选择一格，再选相邻格交换。"), "");
    }

    function togglePause(force) {
      if (game.status !== "playing") return;
      paused = typeof force === "boolean" ? force : !paused;
      els.pauseOverlay.hidden = !paused;
      els.btnPause.textContent = paused ? "继续" : "暂停";
      els.btnPause.setAttribute("aria-pressed", paused ? "true" : "false");
      if (paused) setStatus("已暂停，点击棋盘上的「已暂停 · 点击继续」或按 P 继续。", "");
      else setStatus("继续游戏。", "");
      paintAll();
    }

    function attemptSwap(r1, c1, r2, c2) {
      if (paused || game.status !== "playing") return;
      const res = trySwap(game, currentLevel(), r1, c1, r2, c2);
      selected = null;
      hintCells = [];
      if (!res.ok) {
        paintAll();
        updateStats();
        setStatus(res.reason === "no-match" ? "交换无效：没有形成三连，已换回（不扣步数）。" : "这次交换不可行：" + res.reason + "。", "warn");
        return;
      }
      const chains = res.chains;
      const created = chains.filter(function (ch) { return ch.created; }).map(function (ch) { return ch.created.kind; });
      let msg = "消除 " + res.clearedGained + " 格";
      if (chains.length > 1) msg += "，连锁 ×" + chains.length;
      msg += "，+" + res.scoreGained + " 分";
      if (created.length) msg += "，生成" + created.map(specialName).join("、");
      let cls = "";
      if (game.status === "won") {
        msg = "通关！本关得分 " + game.score + " 分（" + msg + "）。可以进入下一关或重开刷分。";
        cls = "win";
      } else if (game.status === "lost") {
        msg = "步数用尽，目标未达成（" + msg + "）。点「重开本关」再来一次。";
        cls = "lose";
      } else if (res.reshuffled) {
        msg += "；棋盘无可行步，已自动重排";
      }
      setStatus(msg, cls);
      paintAll();
      updateStats();
      const fresh = els.board.querySelectorAll(".cell");
      for (let i = 0; i < fresh.length; i++) fresh[i].classList.add("fresh");
      setTimeout(function () {
        const cells2 = els.board.querySelectorAll(".cell");
        for (let i = 0; i < cells2.length; i++) cells2[i].classList.remove("fresh");
      }, 260);
    }

    function onCellClick(r, c) {
      if (suppressClick) { suppressClick = false; return; }
      if (paused || game.status !== "playing") return;
      if (game.cells[r][c] === STONE) {
        setStatus("石头格不能交换，也不能被消除。", "warn");
        return;
      }
      if (!selected) {
        selected = { r: r, c: c };
        focusR = r; focusC = c;
        hintCells = [];
        setStatus("已选中第 " + (r + 1) + " 行第 " + (c + 1) + " 列（" + elementName(tileColor(game.cells[r][c])) + "），再选上下左右相邻的一格交换。", "");
        paintAll();
        return;
      }
      if (selected.r === r && selected.c === c) {
        selected = null;
        setStatus("已取消选中。", "");
        paintAll();
        return;
      }
      const dist = Math.abs(selected.r - r) + Math.abs(selected.c - c);
      if (dist === 1) {
        const from = selected;
        attemptSwap(from.r, from.c, r, c);
        return;
      }
      selected = { r: r, c: c };
      focusR = r; focusC = c;
      setStatus("两格不相邻，已改选第 " + (r + 1) + " 行第 " + (c + 1) + " 列。", "");
      paintAll();
    }

    function showHint() {
      if (paused || game.status !== "playing") return;
      const mv = findMove(game.cells);
      if (!mv) {
        hintCells = [];
        setStatus("当前棋盘没有可行交换，请重开本关。", "warn");
        paintAll();
        return;
      }
      hintCells = [[mv.r1, mv.c1], [mv.r2, mv.c2]];
      setStatus("提示：交换第 " + (mv.r1 + 1) + " 行第 " + (mv.c1 + 1) + " 列与第 " + (mv.r2 + 1) + " 行第 " + (mv.c2 + 1) + " 列。", "");
      paintAll();
    }

    function toggleTheme() {
      const dark = document.documentElement.dataset.theme !== "dark";
      document.documentElement.dataset.theme = dark ? "dark" : "light";
      els.btnTheme.setAttribute("aria-pressed", dark ? "true" : "false");
      els.btnTheme.textContent = dark ? "浅色" : "深色";
    }

    function openHelp() {
      if (typeof els.helpDialog.showModal === "function") els.helpDialog.showModal();
      else els.helpDialog.setAttribute("open", "");
    }
    function closeHelp() {
      if (typeof els.helpDialog.close === "function") els.helpDialog.close();
      else els.helpDialog.removeAttribute("open");
      els.btnHelp.focus();
    }

    function buildBoard() {
      for (let r = 0; r < ROWS; r++) {
        cellEls[r] = [];
        const row = document.createElement("div");
        row.className = "board-row";
        row.setAttribute("role", "row");
        for (let c = 0; c < COLS; c++) {
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "cell";
          btn.setAttribute("role", "gridcell");
          btn.dataset.r = String(r);
          btn.dataset.c = String(c);
          btn.addEventListener("click", function () { onCellClick(r, c); });
          btn.addEventListener("focus", function () { focusR = r; focusC = c; });
          row.appendChild(btn);
          cellEls[r][c] = btn;
        }
        els.board.appendChild(row);
      }
    }

    function buildLevelButtons() {
      els.levelCount.textContent = String(LEVELS.length);
      for (let i = 0; i < LEVELS.length; i++) {
        const lv = LEVELS[i];
        const b = document.createElement("button");
        b.type = "button";
        b.className = "level-btn";
        b.setAttribute("aria-pressed", "false");
        const lid = document.createElement("span");
        lid.className = "lid";
        lid.textContent = lv.id;
        const nm = document.createElement("span");
        nm.textContent = lv.name;
        b.appendChild(lid);
        b.appendChild(nm);
        b.addEventListener("click", function () { startLevel(i); });
        els.levelList.appendChild(b);
      }
    }

    function bindEvents() {
      els.btnRestart.addEventListener("click", function () { startLevel(levelIndex, "已重开本关：" + currentLevel().id + " " + currentLevel().name + "。"); });
      els.btnRestart2.addEventListener("click", function () { startLevel(levelIndex, "已重开本关：" + currentLevel().id + " " + currentLevel().name + "。"); });
      els.btnNew.addEventListener("click", function () { startLevel(0, "新游戏：从 l01 初见虹珀重新开始。"); });
      els.btnHint.addEventListener("click", showHint);
      els.btnPause.addEventListener("click", function () { togglePause(); });
      els.btnResume.addEventListener("click", function () { togglePause(false); });
      els.btnPrev.addEventListener("click", function () { startLevel(levelIndex - 1); });
      els.btnNext.addEventListener("click", function () { startLevel(levelIndex + 1); });
      els.btnNext2.addEventListener("click", function () { startLevel(levelIndex + 1); });
      els.btnTheme.addEventListener("click", toggleTheme);
      els.btnHelp.addEventListener("click", openHelp);
      els.btnHelpClose.addEventListener("click", closeHelp);
      els.helpDialog.addEventListener("click", function (ev) { if (ev.target === els.helpDialog) closeHelp(); });

      els.board.addEventListener("pointerdown", function (ev) {
        const cell = ev.target && ev.target.closest ? ev.target.closest(".cell") : null;
        if (!cell) { dragStart = null; return; }
        dragStart = { r: Number(cell.dataset.r), c: Number(cell.dataset.c) };
        suppressClick = false;
      });
      els.board.addEventListener("pointerup", function (ev) {
        const cell = ev.target && ev.target.closest ? ev.target.closest(".cell") : null;
        if (dragStart && cell) {
          const r = Number(cell.dataset.r);
          const c = Number(cell.dataset.c);
          if ((r !== dragStart.r || c !== dragStart.c) && Math.abs(r - dragStart.r) + Math.abs(c - dragStart.c) === 1) {
            suppressClick = true;
            // 拖动的 click 只会落在棋盘容器上（不会进 onCellClick），用宏任务兜底复位，避免吞掉下一次点击。
            setTimeout(function () { suppressClick = false; }, 0);
            selected = null;
            attemptSwap(dragStart.r, dragStart.c, r, c);
          }
        }
        dragStart = null;
      });
      els.board.addEventListener("keydown", function (ev) {
        let dr = 0;
        let dc = 0;
        if (ev.key === "ArrowUp") dr = -1;
        else if (ev.key === "ArrowDown") dr = 1;
        else if (ev.key === "ArrowLeft") dc = -1;
        else if (ev.key === "ArrowRight") dc = 1;
        else return;
        ev.preventDefault();
        let r = focusR + dr;
        let c = focusC + dc;
        // 石头格是 disabled 按钮，无法获得焦点；沿方向跳过它们再落脚。
        while (r >= 0 && r < ROWS && c >= 0 && c < COLS && cellEls[r][c].disabled) {
          r += dr;
          c += dc;
        }
        if (r < 0 || r >= ROWS || c < 0 || c >= COLS) return;
        focusR = r;
        focusC = c;
        paintAll();
        cellEls[r][c].focus();
      });

      document.addEventListener("keydown", function (ev) {
        if (ev.metaKey || ev.ctrlKey || ev.altKey) return;
        const target = ev.target;
        const typing = target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable);
        if (typing) return;
        if (ev.key === "Escape") {
          if (els.helpDialog.hasAttribute("open")) { closeHelp(); return; }
          if (selected) { selected = null; setStatus("已取消选中。", ""); paintAll(); }
          return;
        }
        const k = ev.key.toLowerCase();
        if (k === "h") { if (els.helpDialog.hasAttribute("open")) closeHelp(); else openHelp(); }
        else if (k === "p") { togglePause(); }
        else if (k === "r") { startLevel(levelIndex, "已重开本关。"); }
      });
    }

    buildBoard();
    buildLevelButtons();
    bindEvents();
    startLevel(0);
  })();
}
