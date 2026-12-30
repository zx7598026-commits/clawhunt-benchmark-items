/* 青桁数据社 · 城市绿道夜骑年报 · 参考设计复刻
 * 纯逻辑（刻度、换算、聚合、KPI、排序、筛选、几何）不依赖 DOM，末尾 module.exports 导出供 verify.mjs 复算。
 */
const DATA = {"brand":{"name":"青桁数据社","en":"QINGHENG DATA DESK","report":"城市绿道夜骑年报","note":"虚构数据新闻工作室的演示数据集，全部数值自编。"},"meta":{"title":"一城绿道，十二个月的夜骑曲线","subtitle":"2025 年青桁市四条骑行绿道使用量 · 夜骑占比与平均时长","source":"青桁数据社《2025 城市绿道夜骑年报》· 虚构演示数据","unitRides":"千次","year":2025},"corridors":[{"id":"river","name":"江堤线","short":"江堤"},{"id":"wutong","name":"梧桐环线","short":"梧桐"},{"id":"harbor","name":"旧港线","short":"旧港"},{"id":"station","name":"车站线","short":"车站"}],"months":[{"index":1,"label":"1月"},{"index":2,"label":"2月"},{"index":3,"label":"3月"},{"index":4,"label":"4月"},{"index":5,"label":"5月"},{"index":6,"label":"6月"},{"index":7,"label":"7月"},{"index":8,"label":"8月"},{"index":9,"label":"9月"},{"index":10,"label":"10月"},{"index":11,"label":"11月"},{"index":12,"label":"12月"}],"records":[{"month":1,"corridor":"river","rides":36,"nightShare":0.26,"durationMin":41.2},{"month":1,"corridor":"wutong","rides":28.5,"nightShare":0.31,"durationMin":32.2},{"month":1,"corridor":"harbor","rides":21.1,"nightShare":0.4,"durationMin":27.2},{"month":1,"corridor":"station","rides":24.8,"nightShare":0.36,"durationMin":35.2},{"month":2,"corridor":"river","rides":38.3,"nightShare":0.26,"durationMin":41.3},{"month":2,"corridor":"wutong","rides":30.4,"nightShare":0.31,"durationMin":32.3},{"month":2,"corridor":"harbor","rides":22.4,"nightShare":0.4,"durationMin":27.3},{"month":2,"corridor":"station","rides":26.4,"nightShare":0.36,"durationMin":35.3},{"month":3,"corridor":"river","rides":47.6,"nightShare":0.27,"durationMin":41.6},{"month":3,"corridor":"wutong","rides":37.7,"nightShare":0.32,"durationMin":32.6},{"month":3,"corridor":"harbor","rides":27.9,"nightShare":0.41,"durationMin":27.6},{"month":3,"corridor":"station","rides":32.8,"nightShare":0.37,"durationMin":35.6},{"month":4,"corridor":"river","rides":55.1,"nightShare":0.28,"durationMin":41.9},{"month":4,"corridor":"wutong","rides":43.7,"nightShare":0.33,"durationMin":32.9},{"month":4,"corridor":"harbor","rides":32.3,"nightShare":0.42,"durationMin":27.9},{"month":4,"corridor":"station","rides":38,"nightShare":0.38,"durationMin":35.9},{"month":5,"corridor":"river","rides":62.6,"nightShare":0.28,"durationMin":42.2},{"month":5,"corridor":"wutong","rides":49.7,"nightShare":0.33,"durationMin":33.2},{"month":5,"corridor":"harbor","rides":36.7,"nightShare":0.42,"durationMin":28.2},{"month":5,"corridor":"station","rides":43.2,"nightShare":0.38,"durationMin":36.2},{"month":6,"corridor":"river","rides":68.4,"nightShare":0.29,"durationMin":42.4},{"month":6,"corridor":"wutong","rides":54.3,"nightShare":0.34,"durationMin":33.4},{"month":6,"corridor":"harbor","rides":40.1,"nightShare":0.43,"durationMin":28.4},{"month":6,"corridor":"station","rides":47.2,"nightShare":0.39,"durationMin":36.4},{"month":7,"corridor":"river","rides":71.9,"nightShare":0.29,"durationMin":42.5},{"month":7,"corridor":"wutong","rides":57,"nightShare":0.34,"durationMin":33.5},{"month":7,"corridor":"harbor","rides":42.2,"nightShare":0.43,"durationMin":28.5},{"month":7,"corridor":"station","rides":49.6,"nightShare":0.39,"durationMin":36.5},{"month":8,"corridor":"river","rides":69.6,"nightShare":0.29,"durationMin":42.4},{"month":8,"corridor":"wutong","rides":55.2,"nightShare":0.34,"durationMin":33.4},{"month":8,"corridor":"harbor","rides":40.8,"nightShare":0.43,"durationMin":28.4},{"month":8,"corridor":"station","rides":48,"nightShare":0.39,"durationMin":36.4},{"month":9,"corridor":"river","rides":61.5,"nightShare":0.28,"durationMin":42.1},{"month":9,"corridor":"wutong","rides":48.8,"nightShare":0.33,"durationMin":33.1},{"month":9,"corridor":"harbor","rides":36,"nightShare":0.42,"durationMin":28.1},{"month":9,"corridor":"station","rides":42.4,"nightShare":0.38,"durationMin":36.1},{"month":10,"corridor":"river","rides":55.1,"nightShare":0.28,"durationMin":41.9},{"month":10,"corridor":"wutong","rides":43.7,"nightShare":0.33,"durationMin":32.9},{"month":10,"corridor":"harbor","rides":32.3,"nightShare":0.42,"durationMin":27.9},{"month":10,"corridor":"station","rides":38,"nightShare":0.38,"durationMin":35.9},{"month":11,"corridor":"river","rides":45.2,"nightShare":0.27,"durationMin":41.5},{"month":11,"corridor":"wutong","rides":35.9,"nightShare":0.32,"durationMin":32.5},{"month":11,"corridor":"harbor","rides":26.5,"nightShare":0.41,"durationMin":27.5},{"month":11,"corridor":"station","rides":31.2,"nightShare":0.37,"durationMin":35.5},{"month":12,"corridor":"river","rides":37.1,"nightShare":0.26,"durationMin":41.2},{"month":12,"corridor":"wutong","rides":29.4,"nightShare":0.31,"durationMin":32.2},{"month":12,"corridor":"harbor","rides":21.8,"nightShare":0.4,"durationMin":27.2},{"month":12,"corridor":"station","rides":25.6,"nightShare":0.36,"durationMin":35.2}]};

const GEOM = {
  trend: { view: [1120, 340], x0: 72, x1: 1096, y0: 36, y1: 284, targetTicks: 5 },
  ranking: { view: [548, 340], x0: 104, x1: 520, barY0: 64, rowPitch: 60, barH: 30, targetTicks: 4 },
  stacked: { view: [548, 340], x0: 56, x1: 530, y0: 48, y1: 272, barW: 24, targetTicks: 5 },
  heat: { view: [1120, 300], x0: 72, x1: 1096, y0: 56, cellH: 44, gap: 4, binMin: 0.25, binStep: 0.04, bins: 5 }
};

const SKYLINE = [0.25, 0.29, 0.33, 0.37, 0.41, 0.45];

function round(n, digits) {
  const p = Math.pow(10, digits);
  return Math.round((n + Number.EPSILON) * p) / p;
}
function round1(n) { return round(n, 1); }
function round2(n) { return round(n, 2); }
function round3(n) { return round(n, 3); }

function niceTicks(maxValue, targetTicks) {
  if (!(maxValue > 0)) return { max: 1, step: 1, ticks: [0, 1] };
  const rawStep = maxValue / targetTicks;
  const magnitude = Math.pow(10, Math.floor(Math.log10(rawStep)));
  const residual = rawStep / magnitude;
  let nice;
  if (residual <= 1) nice = 1;
  else if (residual <= 2) nice = 2;
  else if (residual <= 2.5) nice = 2.5;
  else if (residual <= 5) nice = 5;
  else nice = 10;
  const step = nice * magnitude;
  const max = Math.ceil(maxValue / step - 1e-9) * step;
  const ticks = [];
  for (let v = 0; v <= max + 1e-9; v += step) ticks.push(round(v, 6));
  return { max: round(max, 6), step: round(step, 6), ticks: ticks };
}

function pctText(v) { return Math.round(v * 100) + "%"; }
function fmtRides(v) { return round1(v).toFixed(1); }
function fmtShare(v) { return Math.round(v * 100) + "%"; }
function fmtMinutes(v) { return round1(v).toFixed(1); }

function corridorOrder() { return DATA.corridors.map(function (c) { return c.id; }); }
function corridorById(id) { return DATA.corridors.find(function (c) { return c.id === id; }); }
function corridorName(id) { const c = corridorById(id); return c ? c.name : id; }

function recordsFor(state) {
  const corridor = state && state.corridor && state.corridor !== "all" ? state.corridor : null;
  const hidden = (state && state.hidden) || [];
  return DATA.records.filter(function (r) {
    if (corridor && r.corridor !== corridor) return false;
    if (hidden.indexOf(r.corridor) >= 0) return false;
    return true;
  });
}

function totalByMonth(records) {
  const out = DATA.months.map(function (m) { return { month: m.index, value: 0 }; });
  records.forEach(function (r) { out[r.month - 1].value += r.rides; });
  out.forEach(function (o) { o.value = round1(o.value); });
  return out;
}

function totalByCorridor(records) {
  const map = {};
  corridorOrder().forEach(function (id) { map[id] = 0; });
  records.forEach(function (r) { map[r.corridor] += r.rides; });
  corridorOrder().forEach(function (id) { map[id] = round1(map[id]); });
  return map;
}

function weightedNight(records) {
  let w = 0, n = 0;
  records.forEach(function (r) { w += r.rides * r.nightShare; n += r.rides; });
  return n > 0 ? round4(w / n) : 0;
}
function weightedDuration(records) {
  let w = 0, n = 0;
  records.forEach(function (r) { w += r.rides * r.durationMin; n += r.rides; });
  return n > 0 ? round(w / n, 1) : 0;
}
function round4(n) { return round(n, 4); }

function computeKpis(records) {
  const totals = totalByMonth(records);
  let total = 0;
  totals.forEach(function (t) { total += t.value; });
  let peak = { month: 1, value: -1 };
  totals.forEach(function (t) { if (t.value > peak.value) peak = { month: t.month, value: t.value }; });
  return {
    total: round1(total),
    peakMonth: peak.month,
    peakValue: peak.value,
    nightShare: round3(weightedNight(records)),
    duration: weightedDuration(records),
    recordCount: records.length
  };
}

function trendGeometry(records) {
  const g = GEOM.trend;
  const totals = totalByMonth(records);
  const maxValue = Math.max.apply(null, totals.map(function (t) { return t.value; }));
  const ticks = niceTicks(maxValue, g.targetTicks);
  const plotW = g.x1 - g.x0;
  const plotH = g.y1 - g.y0;
  const points = totals.map(function (t) {
    const x = g.x0 + (t.month - 1) * plotW / 11;
    const y = g.y1 - (t.value / ticks.max) * plotH;
    return { month: t.month, value: t.value, x: round2(x), y: round2(y) };
  });
  let line = "";
  points.forEach(function (p, i) { line += (i === 0 ? "M" : "L") + p.x + " " + p.y; });
  const area = points.length
    ? line + " L" + points[points.length - 1].x + " " + g.y1 + " L" + points[0].x + " " + g.y1 + " Z"
    : "";
  return { max: ticks.max, step: ticks.step, ticks: ticks.ticks, points: points, linePath: line, areaPath: area, y0: g.y0, y1: g.y1, x0: g.x0, x1: g.x1 };
}

function rankingGeometry(records, sortKey) {
  const g = GEOM.ranking;
  const totals = totalByCorridor(records);
  const shareBy = {};
  corridorOrder().forEach(function (id) {
    const mine = records.filter(function (r) { return r.corridor === id; });
    shareBy[id] = mine.length ? weightedNight(mine) : 0;
  });
  const items = corridorOrder().filter(function (id) { return totals[id] > 0; }).map(function (id) {
    return { id: id, name: corridorName(id), value: totals[id], nightShare: round3(shareBy[id]) };
  });
  const key = sortKey || "rides-desc";
  items.sort(function (a, b) {
    if (key === "rides-asc") return a.value - b.value || a.id.localeCompare(b.id);
    if (key === "night-desc") return b.nightShare - a.nightShare || b.value - a.value || a.id.localeCompare(b.id);
    if (key === "night-asc") return a.nightShare - b.nightShare || b.value - a.value || a.id.localeCompare(b.id);
    return b.value - a.value || a.id.localeCompare(b.id);
  });
  const maxValue = items.length ? Math.max.apply(null, items.map(function (i) { return i.value; })) : 0;
  const ticks = niceTicks(maxValue, g.targetTicks);
  const plotW = g.x1 - g.x0;
  const rows = items.map(function (it, i) {
    const y = g.barY0 + i * g.rowPitch;
    const width = (it.value / ticks.max) * plotW;
    return {
      id: it.id, name: it.name, value: it.value, nightShare: it.nightShare,
      x: g.x0, y: y, width: round2(width), labelX: round2(g.x0 + width + 8), rowIndex: i
    };
  });
  return { max: ticks.max, step: ticks.step, ticks: ticks.ticks, rows: rows, sortKey: key, x0: g.x0, x1: g.x1 };
}

function stackedGeometry(records) {
  const g = GEOM.stacked;
  const totals = totalByMonth(records);
  const maxValue = Math.max.apply(null, totals.map(function (t) { return t.value; }));
  const ticks = niceTicks(maxValue, g.targetTicks);
  const plotH = g.y1 - g.y0;
  const band = (g.x1 - g.x0) / 12;
  const visible = corridorOrder().filter(function (id) {
    return records.some(function (r) { return r.corridor === id; });
  });
  const segments = [];
  const columns = [];
  for (let m = 1; m <= 12; m++) {
    const x = g.x0 + (m - 1) * band + (band - g.barW) / 2;
    let cursor = g.y1;
    const order = [];
    visible.forEach(function (id) {
      const rec = records.find(function (r) { return r.month === m && r.corridor === id; });
      if (!rec) return;
      const h = (rec.rides / ticks.max) * plotH;
      const y = cursor - h;
      segments.push({ month: m, corridor: id, value: rec.rides, x: round2(x), y: round2(y), width: g.barW, height: round2(h), order: order.length });
      order.push(id);
      cursor = y;
    });
    const total = totals[m - 1].value;
    columns.push({ month: m, x: round2(x), width: g.barW, total: total, top: round2(g.y1 - (total / ticks.max) * plotH) });
  }
  return { max: ticks.max, step: ticks.step, ticks: ticks.ticks, segments: segments, columns: columns, x0: g.x0, x1: g.x1, y0: g.y0, y1: g.y1 };
}

function heatBin(value) {
  const g = GEOM.heat;
  const idx = Math.floor((value - g.binMin) / g.binStep + 1e-9);
  if (idx < 0) return 0;
  if (idx > g.bins - 1) return g.bins - 1;
  return idx;
}

function heatGeometry(records) {
  const g = GEOM.heat;
  const colW = (g.x1 - g.x0) / 12;
  const cells = [];
  DATA.corridors.forEach(function (cor, r) {
    for (let m = 1; m <= 12; m++) {
      const rec = records.find(function (x) { return x.month === m && x.corridor === cor.id; });
      const value = rec ? rec.nightShare : null;
      const x = g.x0 + (m - 1) * colW;
      const y = g.y0 + r * g.cellH;
      cells.push({
        month: m, corridor: cor.id, row: r, col: m - 1,
        value: value, bin: value === null ? -1 : heatBin(value),
        x: round2(x + g.gap / 2), y: round2(y + g.gap / 2),
        width: round2(colW - g.gap), height: round2(g.cellH - g.gap),
        cx: round2(x + colW / 2), cy: round2(y + g.cellH / 2)
      });
    }
  });
  return { cells: cells, x0: g.x0, x1: g.x1, y0: g.y0, cellH: g.cellH, colW: round2(colW), gap: g.gap };
}

function tableRows(records) {
  const order = corridorOrder();
  const list = records.slice().sort(function (a, b) {
    return a.month - b.month || order.indexOf(a.corridor) - order.indexOf(b.corridor);
  });
  return list.map(function (r) {
    return {
      month: r.month, monthLabel: r.month + "月", corridor: r.corridor, corridorName: corridorName(r.corridor),
      rides: round1(r.rides), nightShare: r.nightShare, nightLabel: fmtShare(r.nightShare), durationMin: r.durationMin
    };
  });
}

const engine = {
  DATA: DATA,
  GEOM: GEOM,
  niceTicks: niceTicks,
  round1: round1,
  round2: round2,
  round3: round3,
  fmtRides: fmtRides,
  fmtShare: fmtShare,
  fmtMinutes: fmtMinutes,
  corridorOrder: corridorOrder,
  corridorName: corridorName,
  recordsFor: recordsFor,
  totalByMonth: totalByMonth,
  totalByCorridor: totalByCorridor,
  weightedNight: weightedNight,
  weightedDuration: weightedDuration,
  computeKpis: computeKpis,
  trendGeometry: trendGeometry,
  rankingGeometry: rankingGeometry,
  stackedGeometry: stackedGeometry,
  heatBin: heatBin,
  heatGeometry: heatGeometry,
  tableRows: tableRows
};

if (typeof module !== "undefined" && module.exports) {
  module.exports = engine;
}

/* ---------- 界面驱动（不参与复算；仅在浏览器中运行） ---------- */
if (typeof document !== "undefined") {
  (function () {
    const $ = function (id) { return document.getElementById(id); };
    const DEFAULT_READOUT = "将指针移到图形上，或用 Tab 逐点聚焦，这里会显示该点精确数值。";
    const SORT_LABEL = {
      "rides-desc": "骑行量降序", "rides-asc": "骑行量升序",
      "night-desc": "夜骑占比降序", "night-asc": "夜骑占比升序"
    };
    const els = {
      wrapTrend: $("wrap-trend"), wrapRanking: $("wrap-ranking"), wrapStacked: $("wrap-stacked"), wrapHeat: $("wrap-heat"),
      readout: $("readout"), charts: $("charts"), tableView: $("table-view"),
      tableBody: $("table-body"), tableCaption: $("table-caption"), tableNote: $("table-note"),
      selCorridor: $("sel-corridor"), selSort: $("sel-sort"), conditionLine: $("condition-line"),
      btnView: $("btn-view"), btnReset: $("btn-reset"), btnHelp: $("btn-help"), btnHelpClose: $("btn-help-close"),
      helpDialog: $("help-dialog"), legendStacked: $("legend-stacked"),
      noteTrend: $("note-trend"), extraTrend: $("extra-trend"), noteRanking: $("note-ranking"), noteStacked: $("note-stacked"),
      kpiRow: document.querySelector(".kpi-row"),
      kpiTotal: $("kpi-total"), kpiTotalNote: $("kpi-total-note"),
      kpiPeak: $("kpi-peak"), kpiPeakNote: $("kpi-peak-note"),
      kpiNight: $("kpi-night"), kpiNightNote: $("kpi-night-note"),
      kpiDuration: $("kpi-duration"), kpiDurationNote: $("kpi-duration-note")
    };

    const state = { corridor: "all", hidden: [], sort: "rides-desc", view: "chart" };

    function esc(s) {
      return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
    }
    function visibleRecords() { return recordsFor(state); }
    function seriesName(id) { return corridorName(id); }
    function visibleCorridors(records) {
      return corridorOrder().filter(function (id) { return records.some(function (r) { return r.corridor === id; }); });
    }
    function scopeText() {
      const hiddenNames = state.hidden.map(seriesName);
      return (state.corridor === "all" ? "全部线路" : seriesName(state.corridor)) +
        (hiddenNames.length ? "（隐藏：" + hiddenNames.join("、") + "）" : "") +
        " · 排序：" + SORT_LABEL[state.sort];
    }

    function setReadout(text) {
      els.readout.textContent = text;
      els.readout.classList.add("is-active");
    }
    function resetReadout() {
      els.readout.textContent = DEFAULT_READOUT;
      els.readout.classList.remove("is-active");
    }

    function tipAttrs(text) {
      return ' class="{cls}" tabindex="0" data-tip="' + esc(text) + '"';
    }

    function buildTrend(records) {
      const g = GEOM.trend;
      const t = trendGeometry(records);
      const plotH = g.y1 - g.y0;
      let s = '<svg viewBox="0 0 1120 340" preserveAspectRatio="xMidYMid meet" role="img" aria-label="月度骑行量趋势折线图：' +
        t.points.length + ' 个月的数据点，纵轴 0 到 ' + t.max + ' 千次，步长 ' + t.step + '">';
      t.ticks.forEach(function (tk, i) {
        const y = (g.y1 - (tk / t.max) * plotH).toFixed(2);
        s += '<line class="' + (i === 0 ? "grid-line" : "grid-dash") + '" x1="' + g.x0 + '" y1="' + y + '" x2="' + g.x1 + '" y2="' + y + '"/>';
        s += '<text class="axis-text" x="' + (g.x0 - 12) + '" y="' + (Number(y) + 4).toFixed(2) + '" text-anchor="end">' + tk + '</text>';
      });
      t.points.forEach(function (p) {
        s += '<text class="month-text" x="' + p.x + '" y="296" text-anchor="middle">' + p.month + ' 月</text>';
      });
      s += '<path class="trend-area" d="' + t.areaPath + '"/>';
      s += '<path class="trend-line" d="' + t.linePath + '"/>';
      t.points.forEach(function (p) {
        const tip = p.month + " 月 · 四条绿道合计 " + fmtRides(p.value) + " 千次（" + scopeText() + "）";
        s += '<circle cx="' + p.x + '" cy="' + p.y + '" r="4.5" class="hit trend-dot" tabindex="0" data-tip="' + esc(tip) + '"/>';
      });
      s += '</svg>';
      return s;
    }

    function buildRanking(records) {
      const g = GEOM.ranking;
      const rk = rankingGeometry(records, state.sort);
      let s = '<svg viewBox="0 0 548 340" preserveAspectRatio="xMidYMid meet" role="img" aria-label="各绿道年度骑行量排名条形图：横轴 0 到 ' + rk.max + ' 千次，步长 ' + rk.step + '">';
      rk.ticks.forEach(function (tk, i) {
        const x = (g.x0 + (tk / rk.max) * (g.x1 - g.x0)).toFixed(2);
        s += '<line class="' + (i === 0 ? "grid-line" : "grid-dash") + '" x1="' + x + '" y1="48" x2="' + x + '" y2="300"/>';
        s += '<text class="axis-text" x="' + x + '" y="322" text-anchor="middle">' + tk + '</text>';
      });
      rk.rows.forEach(function (r) {
        const tip = r.name + " · 年度 " + fmtRides(r.value) + " 千次 · 加权夜骑占比 " + fmtShare(r.nightShare);
        s += '<rect class="hit rank-bar s-' + r.id + '" x="' + r.x + '" y="' + r.y + '" width="' + r.width + '" height="30" rx="6" tabindex="0" data-tip="' + esc(tip) + '"/>';
        s += '<text class="cat-text" x="' + (r.x - 10) + '" y="' + (r.y + 20) + '" text-anchor="end">' + esc(r.name) + '</text>';
        s += '<text class="rank-value" x="' + r.labelX + '" y="' + (r.y + 20) + '">' + fmtRides(r.value) + '</text>';
      });
      s += '</svg>';
      return s;
    }

    function buildStacked(records) {
      const g = GEOM.stacked;
      const st = stackedGeometry(records);
      const plotH = g.y1 - g.y0;
      let s = '<svg viewBox="0 0 548 340" preserveAspectRatio="xMidYMid meet" role="img" aria-label="月度构成堆叠柱状图：12 个月，每列按可见绿道自下而上堆叠，纵轴 0 到 ' + st.max + ' 千次，步长 ' + st.step + '">';
      st.ticks.forEach(function (tk, i) {
        const y = (g.y1 - (tk / st.max) * plotH).toFixed(2);
        s += '<line class="' + (i === 0 ? "grid-line" : "grid-dash") + '" x1="' + g.x0 + '" y1="' + y + '" x2="' + g.x1 + '" y2="' + y + '"/>';
        s += '<text class="axis-text" x="' + (g.x0 - 10) + '" y="' + (Number(y) + 4).toFixed(2) + '" text-anchor="end">' + tk + '</text>';
      });
      st.columns.forEach(function (c) {
        s += '<text class="month-text" x="' + (c.x + g.barW / 2).toFixed(2) + '" y="290" text-anchor="middle">' + c.month + ' 月</text>';
      });
      st.segments.forEach(function (seg) {
        const tip = seg.month + " 月 · " + seriesName(seg.corridor) + " " + fmtRides(seg.value) + " 千次（当月合计 " + fmtRides(columnTotal(seg.month, st)) + "）";
        s += '<rect class="hit stack-seg s-' + seg.corridor + '" x="' + seg.x + '" y="' + seg.y + '" width="' + seg.width + '" height="' + seg.height + '" tabindex="0" data-tip="' + esc(tip) + '"/>';
      });
      s += '</svg>';
      return s;
    }
    function columnTotal(month, st) {
      const col = st.columns.find(function (c) { return c.month === month; });
      return col ? col.total : 0;
    }

    function buildHeat(records) {
      const g = GEOM.heat;
      const ht = heatGeometry(records);
      let s = '<svg viewBox="0 0 1120 300" preserveAspectRatio="xMidYMid meet" role="img" aria-label="夜骑占比热力格：12 个月乘 4 条绿道，共 48 格，按占比分为 5 档">';
      const colW = (g.x1 - g.x0) / 12;
      for (let m = 1; m <= 12; m++) {
        const cx = g.x0 + (m - 1) * colW + colW / 2;
        s += '<text class="month-text" x="' + cx.toFixed(2) + '" y="42" text-anchor="middle">' + m + ' 月</text>';
      }
      DATA.corridors.forEach(function (c, r) {
        const cy = g.y0 + r * g.cellH + g.cellH / 2 + 4;
        s += '<text class="cat-text" x="62" y="' + cy + '" text-anchor="end">' + esc(c.name) + '</text>';
      });
      ht.cells.forEach(function (c) {
        if (c.value === null) return;
        const tip = c.month + " 月 · " + seriesName(c.corridor) + " · 夜骑占比 " + fmtShare(c.value) + "（第 " + (c.bin + 1) + " 档）";
        s += '<rect class="hit heat-cell heat-' + c.bin + '" x="' + c.x + '" y="' + c.y + '" width="' + c.width + '" height="' + c.height + '" rx="6" tabindex="0" data-tip="' + esc(tip) + '"/>';
        s += '<text class="heat-text ht-' + c.bin + '" x="' + c.cx + '" y="' + (c.cy + 4).toFixed(2) + '" text-anchor="middle">' + Math.round(c.value * 100) + '%</text>';
      });
      s += '</svg>';
      return s;
    }

    function buildLegend() {
      els.legendStacked.innerHTML = "";
      DATA.corridors.forEach(function (c) {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "legend-btn";
        b.setAttribute("data-series", c.id);
        b.setAttribute("aria-pressed", state.hidden.indexOf(c.id) >= 0 ? "false" : "true");
        const sw = document.createElement("span");
        sw.className = "sw s-" + c.id;
        const lb = document.createElement("span");
        lb.textContent = c.name;
        b.appendChild(sw);
        b.appendChild(lb);
        b.addEventListener("click", function () {
          const idx = state.hidden.indexOf(c.id);
          if (idx >= 0) {
            state.hidden.splice(idx, 1);
          } else {
            // 至少保留一条有记录的可见系列：当前只剩这一条时不允许再隐藏
            if (visibleCorridors(visibleRecords()).length <= 1) return;
            state.hidden.push(c.id);
          }
          render();
        });
        els.legendStacked.appendChild(b);
      });
    }

    function renderKpis(records) {
      const k = computeKpis(records);
      els.kpiTotal.textContent = k.total.toFixed(1);
      els.kpiTotalNote.textContent = "千次 · 约 " + (k.total / 10).toFixed(1) + " 万次";
      els.kpiPeak.textContent = k.peakMonth + " 月";
      els.kpiPeakNote.textContent = k.peakValue.toFixed(1) + " 千次 / 当月";
      els.kpiNight.textContent = Math.round(k.nightShare * 100) + "%";
      els.kpiNightNote.textContent = "加权占比 · " + k.recordCount + " 条记录";
      els.kpiDuration.textContent = k.duration.toFixed(1) + " 分钟";
      els.kpiDurationNote.textContent = k.recordCount + " 条月度线路记录";
      const cards = els.kpiRow.querySelectorAll(".kpi");
      const tips = [
        "年度骑行总量 " + k.total.toFixed(1) + " 千次（约 " + (k.total / 10).toFixed(1) + " 万次）",
        "峰值月份 " + k.peakMonth + " 月，当月 " + k.peakValue.toFixed(1) + " 千次",
        "夜骑占比（按骑行量加权）" + Math.round(k.nightShare * 100) + "%",
        "平均单次时长（按骑行量加权）" + k.duration.toFixed(1) + " 分钟"
      ];
      for (let i = 0; i < cards.length; i++) cards[i].setAttribute("data-tip", tips[i]);
    }

    function renderTable(records) {
      const rows = tableRows(records);
      let html = "";
      rows.forEach(function (r) {
        html += "<tr><td>" + r.monthLabel + "</td><td><span class=\"td-swatch s-" + r.corridor + "\"></span>" + esc(r.corridorName) +
          "</td><td>" + r.rides.toFixed(1) + "</td><td>" + r.nightLabel + "</td><td>" + r.durationMin.toFixed(1) + "</td></tr>";
      });
      els.tableBody.innerHTML = html;
      els.tableCaption.textContent = rows.length + " 条月度线路记录（当前条件：" + scopeText() + "）";
      els.tableNote.textContent = "共 " + rows.length + " 条记录，字段：月份 / 线路 / 骑行量（千次）/ 夜骑占比 / 平均时长（分钟）";
    }

    function render() {
      const records = visibleRecords();
      renderKpis(records);
      const tr = trendGeometry(records);
      const rk = rankingGeometry(records, state.sort);
      const st = stackedGeometry(records);
      els.noteTrend.textContent = "单位：千次 · 纵轴 0–" + tr.max + "，步长 " + tr.step + " · 横轴 1–12 月";
      els.extraTrend.textContent = "合计 " + computeKpis(records).total.toFixed(1) + " 千次 · 峰值 " + tr.points.reduce(function (a, b) { return b.value > a.value ? b : a; }).value.toFixed(1) + " 千次";
      els.noteRanking.textContent = "单位：千次 · 横轴 0–" + rk.max + "，步长 " + rk.step + " · 排序：" + SORT_LABEL[state.sort];
      els.noteStacked.textContent = "单位：千次 · 纵轴 0–" + st.max + "，步长 " + st.step + " · 可见系列 " + visibleCorridors(records).length + " 条";
      els.conditionLine.textContent = "当前条件：" + scopeText() + " · 可见记录 " + records.length + " 条";
      buildLegend();
      if (state.view === "chart") {
        els.wrapTrend.innerHTML = buildTrend(records);
        els.wrapRanking.innerHTML = buildRanking(records);
        els.wrapStacked.innerHTML = buildStacked(records);
        els.wrapHeat.innerHTML = buildHeat(records);
      } else {
        renderTable(records);
      }
      els.charts.hidden = state.view !== "chart";
      els.tableView.hidden = state.view !== "table";
      els.btnView.textContent = state.view === "table" ? "图表" : "数据表";
      els.btnView.setAttribute("aria-pressed", state.view === "table" ? "true" : "false");
    }

    function bindReadout(root) {
      if (!root) return;
      root.addEventListener("mouseover", function (ev) {
        const el = ev.target && ev.target.closest ? ev.target.closest("[data-tip]") : null;
        if (el) setReadout(el.getAttribute("data-tip"));
      });
      root.addEventListener("mouseout", function (ev) {
        const el = ev.target && ev.target.closest ? ev.target.closest("[data-tip]") : null;
        if (el) resetReadout();
      });
      root.addEventListener("focusin", function (ev) {
        const el = ev.target && ev.target.closest ? ev.target.closest("[data-tip]") : null;
        if (el) setReadout(el.getAttribute("data-tip"));
      });
      root.addEventListener("focusout", function (ev) {
        const el = ev.target && ev.target.closest ? ev.target.closest("[data-tip]") : null;
        if (el) resetReadout();
      });
    }

    function toggleView() {
      state.view = state.view === "chart" ? "table" : "chart";
      resetReadout();
      render();
    }
    function resetAll() {
      state.corridor = "all";
      state.hidden = [];
      state.sort = "rides-desc";
      state.view = "chart";
      els.selCorridor.value = "all";
      els.selSort.value = "rides-desc";
      resetReadout();
      render();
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

    els.selCorridor.addEventListener("change", function () {
      state.corridor = els.selCorridor.value;
      if (state.corridor !== "all") {
        const idx = state.hidden.indexOf(state.corridor);
        if (idx >= 0) state.hidden.splice(idx, 1);
      }
      resetReadout();
      render();
    });
    els.selSort.addEventListener("change", function () { state.sort = els.selSort.value; resetReadout(); render(); });
    els.btnView.addEventListener("click", toggleView);
    els.btnReset.addEventListener("click", resetAll);
    els.btnHelp.addEventListener("click", openHelp);
    els.btnHelpClose.addEventListener("click", closeHelp);
    els.helpDialog.addEventListener("click", function (ev) { if (ev.target === els.helpDialog) closeHelp(); });

    [els.wrapTrend, els.wrapRanking, els.wrapStacked, els.wrapHeat, els.kpiRow].forEach(bindReadout);

    document.addEventListener("keydown", function (ev) {
      if (ev.metaKey || ev.ctrlKey || ev.altKey) return;
      const target = ev.target;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.tagName === "SELECT")) return;
      if (ev.key === "Escape") {
        if (els.helpDialog.hasAttribute("open")) closeHelp();
        return;
      }
      const k = ev.key.toLowerCase();
      if (k === "t") toggleView();
      else if (k === "r") resetAll();
    });

    render();
  })();
}
