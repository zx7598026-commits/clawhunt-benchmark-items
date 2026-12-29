/* 青禾 · 预算估算器（纯函数，无 DOM 依赖；浏览器与 Node 均可加载） */
(function (root) {
  var RATES = { courtyard: 620, terrace: 780, commercial: 860, wellness: 720 };
  var STYLES = { natural: 1.0, modern: 1.08, wabi: 1.18, chinese: 1.15 };
  var EXTRAS = { irrigation: 12000, lighting: 9000, smart: 6800, rain: 15000 };
  var TYPE_NAMES = { courtyard: "私家庭院", terrace: "露台与屋顶", commercial: "商业景观", wellness: "康养花园" };

  function round100(v) { return Math.round(v / 100) * 100; }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  function calc(input) {
    input = input || {};
    var type = RATES[input.type] ? input.type : "courtyard";
    var style = STYLES[input.style] ? input.style : "natural";
    var area = Number(input.area);
    if (!isFinite(area)) area = 80;
    area = clamp(Math.round(area), 10, 2000);
    var extras = [];
    (input.extras || []).forEach(function (k) { if (EXTRAS[k] && extras.indexOf(k) < 0) extras.push(k); });
    var base = area * RATES[type] * STYLES[style];
    var extraSum = extras.reduce(function (s, k) { return s + EXTRAS[k]; }, 0);
    var mid = base + extraSum;
    var low = round100(mid * 0.9), high = round100(mid * 1.1);
    // 工期：基础 18 天 + 6 天/100㎡（按类型系数），取整到 5 天
    var days = Math.ceil((18 + area / 100 * 6 * (RATES[type] / 620)) / 5) * 5;
    var designFee = round100(mid * 0.06);
    return { type: type, typeName: TYPE_NAMES[type], style: style, area: area, extras: extras, low: low, high: high, designFee: designFee, days: days, mid: round100(mid) };
  }

  function yuan(n) { return "¥" + Number(n).toLocaleString("zh-CN"); }

  var api = { calc: calc, yuan: yuan, RATES: RATES, STYLES: STYLES, EXTRAS: EXTRAS };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (root) root.QH_BUDGET = api;
})(typeof window !== "undefined" ? window : (typeof globalThis !== "undefined" ? globalThis : this));
