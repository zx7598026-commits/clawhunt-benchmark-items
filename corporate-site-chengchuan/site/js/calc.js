/*!
 * 澄川储能官网 · calc.js — 选型 / 收益测算 / 案例筛选 / 询价校验 的纯函数集合
 * UMD：浏览器挂到 window.Calc；Node 下 const Calc = require("./calc.js")。不访问 DOM、不联网、不读写存储。
 * 口径与 assets/site-data.json 的 calc 字段一致：
 *   年放电量 = 容量 × 效率 × 循环 × 天数
 *   年收益   = 年放电量 × 峰谷价差
 *   投资     = 容量 × 单价（元/kWh）
 *   年运维   = 投资 × 年运维率（1.5%）
 *   年净收益 = 年收益 − 年运维
 *   回收期   = 投资 ÷ 年净收益（年净收益 ≤ 0 时为 Infinity）
 *   年减排   = 年放电量 × 0.5703 kg/kWh ÷ 1000（吨/年）
 *   10 年累计净收益（扣除初始投资）= 年净收益 × 年限 − 投资
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
  } else {
    root.Calc = factory();
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  var PHONE_RE = /^1\d{10}$/;
  var MAX_MESSAGE = 200;
  var MODEL_UNDECIDED = "undecided";

  function roundTo(x, digits) {
    var f = Math.pow(10, digits);
    return Math.round(x * f) / f;
  }
  function round1(x) { return roundTo(x, 1); }
  function pad(n, width) {
    var s = String(Math.abs(Math.floor(n)));
    while (s.length < width) { s = "0" + s; }
    return s;
  }
  function has(obj, key) { return Object.prototype.hasOwnProperty.call(obj, key); }
  function num(v) { return typeof v === "number" && isFinite(v); }

  /* ---------- 型号 ---------- */
  function modelById(models, id) {
    for (var i = 0; i < models.length; i++) {
      if (models[i].id === id) { return models[i]; }
    }
    return null;
  }
  function modelLabel(models, id) {
    if (id === MODEL_UNDECIDED) { return "暂不确定，请顾问推荐"; }
    var m = modelById(models, id);
    return m ? m.name + " " + m.sub : "";
  }

  /* ---------- 选型向导 ----------
   * 建议功率 = 配变容量 kVA × 0.15（保留 1 位小数）；建议容量 = 建议功率 × 2 小时。
   * 在 models 中取「额定功率 ≥ 建议功率 且 额定容量 ≥ 建议容量」的最小容量型号；都不满足时退回容量最大的型号并标 enough=false。
   */
  function recommend(data, kva) {
    var cfg = data.calc;
    var k = Number(kva);
    if (!num(k)) { return null; }
    k = Math.min(cfg.sizerKva.max, Math.max(cfg.sizerKva.min, k));
    var powerKw = round1(k * cfg.sizerPowerRatio);
    var capacityKwh = round1(powerKw * cfg.sizerHours);
    var sorted = data.models.slice().sort(function (a, b) { return a.capacityKwh - b.capacityKwh; });
    var pick = null;
    for (var i = 0; i < sorted.length; i++) {
      if (sorted[i].powerKw >= powerKw && sorted[i].capacityKwh >= capacityKwh) { pick = sorted[i]; break; }
    }
    var enough = !!pick;
    if (!pick) { pick = sorted[sorted.length - 1]; }
    var note = enough
      ? "按配变容量的 15% 取建议功率、按 2 小时取建议容量；" + pick.name + " 额定 " + pick.powerKw + " kW / " + pick.capacityKwh + " kWh，满足 " + powerKw + " kW / " + capacityKwh + " kWh 需求。"
      : "需求超过 " + pick.name + " 单套额定值，需多台并联或按方阵扩容，请联系商务顾问。";
    return {
      kva: k, powerKw: powerKw, capacityKwh: capacityKwh,
      modelId: pick.id, modelName: pick.name, modelSub: pick.sub,
      modelPowerKw: pick.powerKw, modelCapacityKwh: pick.capacityKwh,
      enough: enough, note: note
    };
  }

  /* ---------- 收益测算 ---------- */
  function arbitrage(input) {
    var capacityKwh = Number(input.capacityKwh);
    var efficiency = Number(input.efficiency);
    var spread = Number(input.spread);
    var cycles = Number(input.cycles);
    var days = Number(input.days);
    var pricePerKwh = Number(input.pricePerKwh);
    var co2Factor = Number(input.co2FactorKgPerKwh);
    var years = Math.max(0, Math.floor(Number(input.lifetimeYears)));
    var omRate = Number(input.omRatePerYear);

    var annualDischargeKwh = capacityKwh * efficiency * cycles * days;
    var annualRevenue = annualDischargeKwh * spread;
    var investment = capacityKwh * pricePerKwh;
    var annualOm = investment * omRate;
    var annualNet = annualRevenue - annualOm;
    var paybackYears = annualNet > 0 ? investment / annualNet : Infinity;
    var co2TonsPerYear = annualDischargeKwh * co2Factor / 1000;
    var lifetimeNet = annualNet * years - investment;
    var yearly = [];
    for (var y = 0; y <= years; y++) {
      yearly.push(roundTo(-investment + annualNet * y, 2));
    }
    return {
      annualDischargeKwh: annualDischargeKwh,
      annualRevenue: annualRevenue,
      investment: investment,
      annualOm: annualOm,
      annualNet: annualNet,
      paybackYears: paybackYears,
      co2TonsPerYear: co2TonsPerYear,
      lifetimeNet: lifetimeNet,
      yearly: yearly
    };
  }

  /* 用型号参数 + calc 默认值组装 arbitrage 输入；params 可覆盖 spread / cycles / days */
  function arbitrageForModel(data, modelId, params) {
    var m = modelById(data.models, modelId);
    if (!m) { return null; }
    var cfg = data.calc, d = cfg.defaults, p = params || {};
    var input = {
      capacityKwh: m.capacityKwh,
      efficiency: m.efficiency,
      spread: has(p, "spread") && num(Number(p.spread)) ? Number(p.spread) : d.spread,
      cycles: has(p, "cycles") && num(Number(p.cycles)) ? Number(p.cycles) : d.cycles,
      days: has(p, "days") && num(Number(p.days)) ? Number(p.days) : d.days,
      pricePerKwh: Math.round(m.pricePerWh * 1000),
      co2FactorKgPerKwh: cfg.co2FactorKgPerKwh,
      lifetimeYears: cfg.lifetimeYears,
      omRatePerYear: cfg.omRatePerYear
    };
    var r = arbitrage(input);
    r.input = input;
    r.modelId = m.id;
    return r;
  }

  /* ---------- 格式化（界面读数只走这四个函数） ---------- */
  function formatWan(yuan) {
    return (Number(yuan) / 10000).toFixed(2) + " 万元";
  }
  function formatPayback(years) {
    return isFinite(years) ? Number(years).toFixed(2) + " 年" : "无法回收";
  }
  function formatTons(tons) {
    return Number(tons).toFixed(1) + " t/年";
  }
  function formatKwh(kwh) {
    var n = Math.round(Number(kwh));
    var neg = n < 0;
    var s = String(Math.abs(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
    return (neg ? "-" : "") + s + " kWh";
  }

  /* ---------- 案例筛选 / 排序 / 汇总 ---------- */
  function filterCases(cases, query) {
    var q = query || {};
    var industry = q.industry || "all";
    var region = q.region || "all";
    var model = q.model || "all";
    var kw = String(q.keyword == null ? "" : q.keyword).trim().toLowerCase();
    return cases.filter(function (c) {
      if (industry !== "all" && c.industry !== industry) { return false; }
      if (region !== "all" && c.region !== region) { return false; }
      if (model !== "all" && c.model !== model) { return false; }
      if (kw && (c.title + " " + c.highlight).toLowerCase().indexOf(kw) === -1) { return false; }
      return true;
    });
  }

  var SORT_KEYS = ["saving", "payback", "capacity"];
  function sortCases(cases, key, models) {
    var list = cases.slice();
    var mode = SORT_KEYS.indexOf(key) === -1 ? "saving" : key;
    function cap(c) { var m = modelById(models || [], c.model); return m ? m.capacityKwh : 0; }
    list.sort(function (a, b) {
      if (mode === "payback") {
        return a.paybackYears - b.paybackYears || b.annualSavingWan - a.annualSavingWan || (a.id < b.id ? -1 : 1);
      }
      if (mode === "capacity") {
        return cap(b) - cap(a) || b.annualSavingWan - a.annualSavingWan || (a.id < b.id ? -1 : 1);
      }
      return b.annualSavingWan - a.annualSavingWan || a.paybackYears - b.paybackYears || (a.id < b.id ? -1 : 1);
    });
    return list;
  }

  function summarizeCases(cases) {
    var sum = 0, pay = 0;
    for (var i = 0; i < cases.length; i++) {
      sum += Number(cases[i].annualSavingWan) || 0;
      pay += Number(cases[i].paybackYears) || 0;
    }
    var n = cases.length;
    return {
      count: n,
      savingWan: round1(sum),
      paybackAvg: n ? roundTo(pay / n, 2) : 0
    };
  }

  function industryLabel(data, id) {
    for (var i = 0; i < data.industries.length; i++) {
      if (data.industries[i].id === id) { return data.industries[i].label; }
    }
    return "";
  }
  function regionLabel(data, id) {
    for (var i = 0; i < data.regions.length; i++) {
      if (data.regions[i].id === id) { return data.regions[i].label; }
    }
    return "";
  }

  /* ---------- 询价表单 ---------- */
  function validateLead(lead, data) {
    var l = lead || {};
    var errors = {};
    var name = String(l.name == null ? "" : l.name).trim();
    var company = String(l.company == null ? "" : l.company).trim();
    var phone = String(l.phone == null ? "" : l.phone).trim();
    var region = String(l.region == null ? "" : l.region);
    var model = String(l.model == null ? "" : l.model);
    var message = String(l.message == null ? "" : l.message).trim();

    if (name.length < 2) { errors.name = "请填写联系人姓名（至少 2 个字）。"; }
    if (company.length < 2) { errors.company = "请填写公司名称（至少 2 个字）。"; }
    if (!phone) {
      errors.phone = "请填写 11 位手机号。";
    } else if (!PHONE_RE.test(phone)) {
      errors.phone = "手机号格式不正确，应为 1 开头的 11 位数字。";
    }
    var regionOk = data.regions.some(function (r) { return r.id !== "all" && r.id === region; });
    if (!regionOk) { errors.region = "请选择所在地区。"; }
    var modelOk = model === MODEL_UNDECIDED || data.models.some(function (m) { return m.id === model; });
    if (!modelOk) { errors.model = "请选择意向型号。"; }
    if (l.consent !== true) { errors.consent = "请先阅读并勾选同意隐私说明。"; }
    if (message.length > MAX_MESSAGE) { errors.message = "备注不超过 200 字。"; }

    return { ok: Object.keys(errors).length === 0, errors: errors };
  }

  /* 报价编号 CC-YYYYMMDD-NNNN（本地日期 + 4 位序号，超 9999 回绕） */
  function makeQuoteId(date, seq) {
    var d = date instanceof Date ? date : new Date();
    var n = ((Math.floor(Number(seq) || 0) % 10000) + 10000) % 10000;
    return "CC-" + d.getFullYear() + pad(d.getMonth() + 1, 2) + pad(d.getDate(), 2) + "-" + pad(n, 4);
  }

  /* 最近记录列表：新记录放最前，最多保留 max 条（不修改入参） */
  function pushLead(leads, lead, max) {
    var limit = Math.max(1, Math.floor(Number(max) || 20));
    return [lead].concat(leads || []).slice(0, limit);
  }

  return {
    MODEL_UNDECIDED: MODEL_UNDECIDED,
    MAX_MESSAGE: MAX_MESSAGE,
    modelById: modelById,
    modelLabel: modelLabel,
    recommend: recommend,
    arbitrage: arbitrage,
    arbitrageForModel: arbitrageForModel,
    formatWan: formatWan,
    formatPayback: formatPayback,
    formatTons: formatTons,
    formatKwh: formatKwh,
    filterCases: filterCases,
    sortCases: sortCases,
    summarizeCases: summarizeCases,
    industryLabel: industryLabel,
    regionLabel: regionLabel,
    validateLead: validateLead,
    makeQuoteId: makeQuoteId,
    pushLead: pushLead
  };
});
