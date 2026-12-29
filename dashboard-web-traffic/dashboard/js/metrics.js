// dashboard/js/metrics.js —— 指标口径纯函数引擎（浏览器 window.TrafficMetrics / Node require 共用）
// 口径见 assets/metrics-spec.md；四舍五入一律为 0.5 进位（Math.round）。
(function (root, factory) {
  var api = factory();
  if (typeof module !== 'undefined' && module.exports) { module.exports = api; }
  root.TrafficMetrics = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  var FIELDS = ['visitors', 'visits', 'pageviews', 'bounces', 'durationSec', 'engaged', 'conversions'];

  var KPI_META = [
    { id: 'visitors', label: '独立访客', formula: '窗口内每日独立访客之和（同一访客跨日重复计入）' },
    { id: 'visits', label: '访问次数', formula: '窗口内每日访问次数之和' },
    { id: 'pageviews', label: '浏览量', formula: '窗口内每日浏览量之和' },
    { id: 'avgDurationSec', label: '平均访问时长', formula: '总停留秒数 ÷ 访问次数' },
    { id: 'bounceRate', label: '跳出率', formula: '跳出次数 ÷ 访问次数 × 100%' },
    { id: 'convRate', label: '转化率', formula: '转化次数 ÷ 独立访客 × 100%' }
  ];

  var METRIC_OPTIONS = [
    { id: 'visits', label: '访问次数' },
    { id: 'pageviews', label: '浏览量' },
    { id: 'visitors', label: '独立访客' },
    { id: 'conversions', label: '转化次数' }
  ];

  function round1(x) { return Math.round(x * 10) / 10; }
  function round2(x) { return Math.round(x * 100) / 100; }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }

  function formatInt(n) {
    var s = String(Math.round(n));
    var neg = s.charAt(0) === '-';
    if (neg) { s = s.slice(1); }
    s = s.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return (neg ? '-' : '') + s;
  }

  function formatPct(x) { return (Math.round(x * 10) / 10).toFixed(1) + '%'; }

  function formatDuration(sec) {
    var t = Math.max(0, Math.round(sec));
    return Math.floor(t / 60) + ':' + pad2(t % 60);
  }

  function formatDelta(delta) {
    if (delta === null || delta === undefined) { return '—'; }
    var d = round1(delta);
    if (d === 0) { return '0.0%'; }
    return (d > 0 ? '+' : '-') + Math.abs(d).toFixed(1) + '%';
  }

  // 在 daily（按日期升序）里找到窗口：[end-days+1, end] 与其前一个等长窗口
  function rangeFor(daily, endDate, days) {
    var end = -1;
    for (var i = 0; i < daily.length; i++) {
      if (!endDate || daily[i].date <= endDate) { end = i; }
    }
    if (end < 0) { return null; }
    var start = Math.max(0, end - days + 1);
    var prevEnd = start - 1;
    var prevStart = prevEnd - days + 1;
    return {
      start: start, end: end, days: end - start + 1,
      prevStart: prevStart, prevEnd: prevEnd,
      hasPrev: prevStart >= 0 && prevEnd >= prevStart,
      startDate: daily[start].date, endDate: daily[end].date
    };
  }

  function emptyTotals() {
    return { visitors: 0, visits: 0, pageviews: 0, bounces: 0, durationSec: 0, engaged: 0, conversions: 0 };
  }

  function addRow(totals, row) {
    for (var k = 0; k < FIELDS.length; k++) { totals[FIELDS[k]] += row[FIELDS[k]]; }
  }

  function scopeChannels(data, channel) {
    if (channel && channel !== 'all') {
      for (var i = 0; i < data.channels.length; i++) {
        if (data.channels[i].id === channel) { return [data.channels[i].id]; }
      }
      return [];
    }
    return data.channels.map(function (c) { return c.id; });
  }

  function sumsFor(data, start, end, channel) {
    var totals = emptyTotals();
    if (start < 0 || end < start) { return totals; }
    var scope = scopeChannels(data, channel);
    for (var i = start; i <= end; i++) {
      var row = data.daily[i];
      for (var s = 0; s < scope.length; s++) { addRow(totals, row.byChannel[scope[s]]); }
    }
    return totals;
  }

  function seriesFor(data, start, end, channel) {
    var out = [];
    if (start < 0 || end < start) { return out; }
    var scope = scopeChannels(data, channel);
    for (var i = start; i <= end; i++) {
      var totals = emptyTotals();
      for (var s = 0; s < scope.length; s++) { addRow(totals, data.daily[i].byChannel[scope[s]]); }
      out.push({
        date: data.daily[i].date, weekday: data.daily[i].weekday,
        visitors: totals.visitors, visits: totals.visits, pageviews: totals.pageviews,
        bounces: totals.bounces, durationSec: totals.durationSec,
        engaged: totals.engaged, conversions: totals.conversions
      });
    }
    return out;
  }

  // 聚合：当前窗口 + 前一个等长窗口 + 逐日序列
  function aggregate(data, opts) {
    var days = opts.days || data.meta.defaultWindow;
    var channel = opts.channel || 'all';
    var endDate = opts.endDate || data.meta.endDate;
    var r = rangeFor(data.daily, endDate, days);
    var cur = sumsFor(data, r.start, r.end, channel);
    var prev = r.hasPrev ? sumsFor(data, r.prevStart, r.prevEnd, channel) : null;
    return {
      days: days, channel: channel, endDate: r.endDate, startDate: r.startDate,
      range: r, cur: cur, prev: prev,
      series: seriesFor(data, r.start, r.end, channel),
      prevSeries: r.hasPrev ? seriesFor(data, r.prevStart, r.prevEnd, channel) : [],
      channelsInScope: scopeChannels(data, channel)
    };
  }

  function pctChange(cur, prev) {
    if (prev === null || prev === undefined || prev === 0) { return null; }
    return round1((cur - prev) / prev * 100);
  }

  function kpiValues(t) {
    return {
      visitors: t.visitors,
      visits: t.visits,
      pageviews: t.pageviews,
      avgDurationSec: t.visits > 0 ? t.durationSec / t.visits : 0,
      bounceRate: t.visits > 0 ? t.bounces / t.visits * 100 : 0,
      convRate: t.visitors > 0 ? t.conversions / t.visitors * 100 : 0
    };
  }

  function kpis(agg) {
    var cur = kpiValues(agg.cur);
    var prev = agg.prev ? kpiValues(agg.prev) : null;
    return KPI_META.map(function (m) {
      var v = cur[m.id];
      var delta = prev ? pctChange(v, prev[m.id]) : null;
      var good = null;
      if (delta !== null) {
        if (Math.abs(delta) < 0.05) { good = null; }
        else if (m.id === 'bounceRate') { good = delta < 0; }
        else { good = delta > 0; }
      }
      var dir = delta === null ? 'flat' : (delta > 0 ? 'up' : (delta < 0 ? 'down' : 'flat'));
      var display;
      if (m.id === 'avgDurationSec') { display = formatDuration(v); }
      else if (m.id === 'bounceRate' || m.id === 'convRate') { display = formatPct(v); }
      else { display = formatInt(v); }
      return {
        id: m.id, label: m.label, formula: m.formula, value: v, display: display,
        delta: delta, deltaText: formatDelta(delta), dir: dir, good: good
      };
    });
  }

  // 渠道排行（永远按全部渠道对比；active 标记当前筛选）
  function channelRank(data, agg) {
    var rows = [];
    var total = 0;
    for (var i = 0; i < data.channels.length; i++) {
      var ch = data.channels[i];
      var t = sumsFor(data, agg.range.start, agg.range.end, ch.id);
      rows.push({ id: ch.id, name: ch.name, color: ch.color, visits: t.visits, conversions: t.conversions, share: 0, active: agg.channel === ch.id });
      total += t.visits;
    }
    for (var j = 0; j < rows.length; j++) { rows[j].share = total > 0 ? rows[j].visits / total * 100 : 0; }
    rows.sort(function (a, b) { return b.visits - a.visits || a.id.localeCompare(b.id); });
    for (var k = 0; k < rows.length; k++) { rows[k].rank = k + 1; }
    return rows;
  }

  // 设备分布：按渠道在各设备上的虚拟占比加权后，对窗口访问次数四舍五入
  function deviceSplit(data, agg) {
    var totalVisits = agg.cur.visits;
    var scope = agg.channelsInScope;
    var out = [];
    var sumVisits = 0;
    for (var d = 0; d < data.devices.length; d++) {
      var dev = data.devices[d];
      var weighted = 0;
      for (var s = 0; s < scope.length; s++) {
        var chId = scope[s];
        var t = sumsFor(data, agg.range.start, agg.range.end, chId);
        weighted += t.visits * data.deviceMix[chId][dev.id];
      }
      var visits = totalVisits > 0 ? Math.round(weighted) : 0;
      out.push({ id: dev.id, name: dev.name, visits: visits, share: 0 });
      sumVisits += visits;
    }
    for (var k = 0; k < out.length; k++) { out[k].share = sumVisits > 0 ? out[k].visits / sumVisits * 100 : 0; }
    return out;
  }

  // 7×24 分时矩阵：单元格 = 四舍五入(窗口访问次数 × 权重)
  function hourlyCells(data, agg) {
    var totalVisits = agg.cur.visits;
    var cells = [], max = -1, min = null, sum = 0, top = { weekday: 0, hour: 0 };
    for (var d = 0; d < 7; d++) {
      var row = [];
      for (var h = 0; h < 24; h++) {
        var w = data.hourly.weights[d][h];
        var v = Math.round(totalVisits * w);
        row.push(v); sum += v;
        if (v > max) { max = v; top = { weekday: d, hour: h }; }
        if (min === null || v < min) { min = v; }
      }
      cells.push(row);
    }
    return { cells: cells, max: max, min: min, sum: sum, topWeekday: top.weekday, topHour: top.hour };
  }

  var FUNNEL_META = [
    { id: 'visit', label: '访问次数' },
    { id: 'multi', label: '多页访问' },
    { id: 'engaged', label: '深度互动' },
    { id: 'convert', label: '完成转化' }
  ];

  // 四步漏斗：访问次数 → 多页访问（访问 − 跳出）→ 深度互动 → 完成转化
  function funnel(agg) {
    var t = agg.cur;
    var values = [t.visits, t.visits - t.bounces, t.engaged, t.conversions];
    var first = values[0] || 0;
    return FUNNEL_META.map(function (m, i) {
      var v = values[i];
      var prev = i === 0 ? v : values[i - 1];
      return {
        id: m.id, label: m.label, value: v,
        fromPrev: i === 0 ? 100 : (prev > 0 ? v / prev * 100 : 0),
        fromFirst: first > 0 ? v / first * 100 : 0
      };
    });
  }

  // 热门页面：页面浏览量 = 四舍五入(窗口浏览量 × share)，按浏览量降序排名
  function pageRows(data, agg) {
    var pv = agg.cur.pageviews;
    var rows = data.pages.map(function (p, i) {
      return { index: i, path: p.path, title: p.title, share: p.share, pageviews: Math.round(pv * p.share) };
    });
    rows.sort(function (a, b) { return b.pageviews - a.pageviews || b.share - a.share || a.index - b.index; });
    var topShare = 0;
    for (var i = 0; i < rows.length; i++) { rows[i].rank = i + 1; topShare += rows[i].share; }
    return { rows: rows, topShare: topShare };
  }

  function anomaliesInRange(data, startDate, endDate) {
    return data.anomalies.filter(function (a) { return a.date >= startDate && a.date <= endDate; });
  }

  var CSV_HEADER = '日期,独立访客,访问次数,浏览量,跳出次数,总停留秒数,深度互动,转化次数';
  function csvText(data, agg) {
    var lines = [CSV_HEADER];
    for (var i = 0; i < agg.series.length; i++) {
      var r = agg.series[i];
      lines.push([r.date, r.visitors, r.visits, r.pageviews, r.bounces, r.durationSec, r.engaged, r.conversions].join(','));
    }
    return lines.join('\n') + '\n';
  }

  function csvFileName(agg) {
    return 'qiannote-traffic-' + agg.days + 'd-' + agg.channel + '.csv';
  }

  return {
    FIELDS: FIELDS, KPI_META: KPI_META, METRIC_OPTIONS: METRIC_OPTIONS, FUNNEL_META: FUNNEL_META, CSV_HEADER: CSV_HEADER,
    round1: round1, round2: round2, formatInt: formatInt, formatPct: formatPct, formatDuration: formatDuration, formatDelta: formatDelta,
    rangeFor: rangeFor, sumsFor: sumsFor, seriesFor: seriesFor, aggregate: aggregate, pctChange: pctChange, kpis: kpis,
    channelRank: channelRank, deviceSplit: deviceSplit, hourlyCells: hourlyCells, funnel: funnel, pageRows: pageRows,
    anomaliesInRange: anomaliesInRange, csvText: csvText, csvFileName: csvFileName
  };
});
