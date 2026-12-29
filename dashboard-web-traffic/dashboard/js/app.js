// dashboard/js/app.js —— 流量罗盘看板的应用层：状态机、渲染、交互、CSV 导出（经典脚本，无模块、无第三方库）
(function () {
  'use strict';
  var M = window.TrafficMetrics;
  var C = window.DashCharts;
  var data = window.TRAFFIC_DATA;
  var tokens = window.DASH_TOKENS;

  var state = { days: data.meta.defaultWindow, channel: 'all', metric: data.meta.defaultMetric, theme: 'light', sortDir: 'desc' };
  var agg = null, trendModel = null;
  var el = {};
  var kpiRefs = {}, rankRefs = {}, heatRefs = [], retRefs = [], funnelRefs = [];
  var lastRankSig = '';
  var lastCsv = '';
  var CHANNEL_NAME = {};
  for (var ci = 0; ci < data.channels.length; ci++) { CHANNEL_NAME[data.channels[ci].id] = data.channels[ci].name; }
  var isMac = /Mac|iPhone|iPad/.test(navigator.platform || '');
  var CSV_SHORTCUT = isMac ? '⌘S' : 'Ctrl+S';

  function $(id) { return document.getElementById(id); }
  function mk(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) { n.className = cls; }
    if (text !== undefined && text !== null) { n.textContent = String(text); }
    return n;
  }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function cssVar(name) { return getComputedStyle(document.documentElement).getPropertyValue(name).trim(); }
  function hexToRgba(hex, alpha) {
    var h = String(hex).replace('#', '');
    if (h.length === 3) { h = h.charAt(0) + h.charAt(0) + h.charAt(1) + h.charAt(1) + h.charAt(2) + h.charAt(2); }
    var r = parseInt(h.slice(0, 2), 16), g = parseInt(h.slice(2, 4), 16), b = parseInt(h.slice(4, 6), 16);
    return 'rgba(' + r + ', ' + g + ', ' + b + ', ' + alpha + ')';
  }
  function announce(text) {
    if (!el.live) { return; }
    el.live.textContent = '';
    window.setTimeout(function () { el.live.textContent = text; }, 30);
  }

  function chartColors() {
    var t = tokens.colors[state.theme];
    return {
      line: t.accent, fill: hexToRgba(t.accent, 0.16), point: t.surface, grid: t.grid, tick: t.textMuted,
      text: t.text, prev: t.axis, spike: t.good, dip: t.bad, track: t.track, muted: t.textMuted,
      font: '12px ' + tokens.fontStack, mono: '700 21px ' + tokens.monoStack
    };
  }

  // ---------- 静态结构（只建一次） ----------
  function buildKpis() {
    for (var i = 0; i < M.KPI_META.length; i++) {
      var m = M.KPI_META[i];
      var card = mk('article', 'kpi-card');
      card.setAttribute('data-kpi', m.id);
      var label = mk('p', 'kpi-label', m.label);
      var value = mk('p', 'kpi-value', '—');
      value.setAttribute('data-role', 'value');
      var delta = mk('p', 'kpi-delta');
      var badge = mk('span', 'delta-badge flat', '—');
      var note = mk('span', 'delta-note', '较上一窗口');
      delta.appendChild(badge); delta.appendChild(note);
      var formula = mk('p', 'kpi-formula', m.formula);
      card.appendChild(label); card.appendChild(value); card.appendChild(delta); card.appendChild(formula);
      el.kpiGrid.appendChild(card);
      kpiRefs[m.id] = { card: card, value: value, badge: badge, note: note };
    }
  }

  function buildFunnel() {
    for (var i = 0; i < M.FUNNEL_META.length; i++) {
      var li = mk('li', 'funnel-step');
      var head = mk('div', 'funnel-head');
      var label = mk('span', 'funnel-label', M.FUNNEL_META[i].label);
      var value = mk('span', 'funnel-value', '—');
      head.appendChild(label); head.appendChild(value);
      var track = mk('div', 'funnel-track');
      var bar = mk('span', 'funnel-bar');
      track.appendChild(bar);
      var rate = mk('p', 'funnel-rate', '—');
      li.appendChild(head); li.appendChild(track); li.appendChild(rate);
      el.funnel.appendChild(li);
      funnelRefs.push({ value: value, bar: bar, rate: rate });
    }
  }

  function buildHeat() {
    var wrap = mk('div', 'heat-map');
    var head = mk('div', 'heat-row');
    head.appendChild(mk('span', 'heat-day', ''));
    for (var h = 0; h < 24; h++) { head.appendChild(mk('span', 'heat-hour', pad2(h))); }
    wrap.appendChild(head);
    for (var d = 0; d < 7; d++) {
      var row = mk('div', 'heat-row');
      var day = mk('span', 'heat-day', data.hourly.weekdays[d]);
      row.appendChild(day);
      var cells = [];
      for (var hr = 0; hr < 24; hr++) {
        var cell = mk('div', 'heat-cell');
        cell.setAttribute('data-day', String(d));
        cell.setAttribute('data-hour', String(hr));
        row.appendChild(cell); cells.push(cell);
      }
      wrap.appendChild(row); heatRefs.push(cells);
    }
    el.heatmap.appendChild(wrap);
    // 图例：低 → 高 8 级色块 + 汇总
    el.heatLegend.appendChild(mk('span', 'heat-legend-label', '少'));
    for (var s = 0; s < tokens.heat.length; s++) {
      var sw = mk('span', 'heat-swatch');
      sw.style.background = tokens.heat[s];
      el.heatLegend.appendChild(sw);
    }
    el.heatLegend.appendChild(mk('span', 'heat-legend-label', '多'));
    el.heatSummary = mk('span', 'heat-summary', '');
    el.heatLegend.appendChild(el.heatSummary);
  }

  function buildRetention() {
    var headRow = mk('tr');
    var th0 = mk('th', 'ret-left', '队列'); th0.scope = 'col'; headRow.appendChild(th0);
    var th1 = mk('th', 'ret-size', '新访客'); th1.scope = 'col'; headRow.appendChild(th1);
    for (var k = 0; k < data.retention.days.length; k++) { var th = mk('th', null, data.retention.days[k]); th.scope = 'col'; headRow.appendChild(th); }
    el.retentionHead.appendChild(headRow);
    for (var i = 0; i < data.retention.cohorts.length; i++) {
      var c = data.retention.cohorts[i];
      var tr = mk('tr');
      var thc = mk('th', 'ret-cohort ret-left', c.label); thc.scope = 'row'; tr.appendChild(thc);
      tr.appendChild(mk('td', 'ret-size', M.formatInt(c.size)));
      var refs = [];
      for (var d = 0; d < c.rates.length; d++) {
        var cell = mk('span', 'ret-cell', '');
        cell.setAttribute('data-cohort', String(i));
        cell.setAttribute('data-day', String(d));
        var td = mk('td'); td.appendChild(cell); tr.appendChild(td); refs.push(cell);
      }
      retRefs.push(refs); el.retentionBody.appendChild(tr);
    }
  }

  // ---------- 渲染 ----------
  function renderControls() {
    var segs = el.segBtns;
    for (var i = 0; i < segs.length; i++) { segs[i].setAttribute('aria-pressed', Number(segs[i].getAttribute('data-days')) === state.days ? 'true' : 'false'); }
    var chips = el.chips;
    for (var j = 0; j < chips.length; j++) { chips[j].setAttribute('aria-pressed', chips[j].getAttribute('data-channel') === state.channel ? 'true' : 'false'); }
    el.metricSelect.value = state.metric;
  }

  function renderRangeNote() {
    var r = '当前窗口 ' + agg.startDate + ' → ' + agg.endDate + '（' + agg.days + ' 天）';
    if (agg.prev) { r += ' · 上一窗口 ' + data.daily[agg.range.prevStart].date + ' → ' + data.daily[agg.range.prevEnd].date; }
    else { r += ' · 上一窗口：数据不足'; }
    r += ' · 渠道：' + (state.channel === 'all' ? '全部渠道' : CHANNEL_NAME[state.channel]);
    el.rangeNote.textContent = r;
  }

  function renderKpis() {
    var list = M.kpis(agg);
    for (var i = 0; i < list.length; i++) {
      var k = list[i], ref = kpiRefs[k.id];
      ref.value.textContent = k.display;
      var cls = 'delta-badge ' + (k.good === true ? 'good' : (k.good === false ? 'bad' : 'flat'));
      ref.badge.className = cls;
      ref.badge.textContent = k.deltaText;
      ref.note.textContent = k.delta === null ? '无对比窗口' : '较上一窗口';
      ref.card.setAttribute('aria-label', k.label + ' ' + k.display + '，环比 ' + k.deltaText + '。口径：' + k.formula);
    }
  }

  function seriesValue(row, metric) { return row[metric]; }

  function renderTrend() {
    var series = agg.series;
    var metric = state.metric, opt = M.METRIC_OPTIONS[0];
    for (var i = 0; i < M.METRIC_OPTIONS.length; i++) { if (M.METRIC_OPTIONS[i].id === metric) { opt = M.METRIC_OPTIONS[i]; } }
    var values = series.map(function (r) { return seriesValue(r, opt.id); });
    var prevValues = agg.prevSeries.length === series.length ? agg.prevSeries.map(function (r) { return seriesValue(r, opt.id); }) : null;
    var anomalies = [];
    var inRange = M.anomaliesInRange(data, agg.startDate, agg.endDate);
    for (var a = 0; a < inRange.length; a++) {
      for (var s = 0; s < series.length; s++) {
        if (series[s].date === inRange[a].date) { anomalies.push({ index: s, kind: inRange[a].kind, label: inRange[a].label, date: inRange[a].date }); }
      }
    }
    trendModel = { labels: series.map(function (r) { return r.date; }), values: values, prevValues: prevValues, anomalies: anomalies, metric: opt.id, metricLabel: opt.label };
    C.drawTrend(el.trendCanvas, { labels: trendModel.labels, values: values, prevValues: prevValues, format: M.formatInt, anomalies: anomalies, colors: chartColors() });
    el.trendCaption.textContent = '近 ' + agg.days + ' 天 · ' + opt.label + (prevValues ? ' · 对比前 ' + agg.days + ' 天' : ' · 无对比窗口');
    var peak = 0;
    for (var p = 1; p < values.length; p++) { if (values[p] > values[peak]) { peak = p; } }
    el.trendCanvas.setAttribute('aria-label', '流量趋势图：近 ' + agg.days + ' 天' + opt.label + '；首日 ' + series[0].date + ' 为 ' + M.formatInt(values[0]) + '，末日 ' + series[series.length - 1].date + ' 为 ' + M.formatInt(values[values.length - 1]) + '，峰值 ' + M.formatInt(values[peak]) + '（' + series[peak].date + '）' + (anomalies.length ? '，含 ' + anomalies.length + ' 个异常日标注' : '') + '。');
    hideTip();
  }

  function renderDevices() {
    var items = M.deviceSplit(data, agg);
    var devColors = tokens.devices || {};
    var sum = 0; for (var i = 0; i < items.length; i++) { items[i].color = devColors[items[i].id] || tokens.channels[data.channels[i % data.channels.length].id]; sum += items[i].visits; }
    var c = chartColors();
    C.drawDonut(el.deviceCanvas, items, { track: c.track, centerValue: M.formatInt(sum), centerLabel: '访问次数', text: c.text, muted: c.muted, font: c.font, mono: c.mono });
    el.deviceLegend.textContent = '';
    var parts = [];
    for (var k = 0; k < items.length; k++) {
      var it = items[k];
      var li = mk('li');
      li.setAttribute('data-device', it.id);
      var dot = mk('span', 'dot'); dot.style.background = it.color;
      li.appendChild(dot);
      li.appendChild(mk('span', 'legend-name', it.name));
      li.appendChild(mk('span', 'legend-value', M.formatInt(it.visits)));
      li.appendChild(mk('span', 'legend-share', '占 ' + M.formatPct(it.share)));
      el.deviceLegend.appendChild(li);
      parts.push(it.name + ' ' + M.formatPct(it.share));
    }
    el.deviceCanvas.setAttribute('aria-label', '设备分布环形图：' + parts.join('，') + '。');
  }

  function renderRank() {
    var rows = M.channelRank(data, agg);
    var sig = rows.map(function (r) { return r.id; }).join('|');
    if (sig !== lastRankSig) {
      el.channelRank.textContent = ''; rankRefs = {}; lastRankSig = sig;
      for (var i = 0; i < rows.length; i++) {
        var r = rows[i];
        var li = mk('li', 'rank-item');
        var btn = mk('button', 'rank-btn');
        btn.type = 'button';
        btn.setAttribute('data-channel', r.id);
        btn.setAttribute('data-rank', String(i + 1));
        var name = mk('span', 'rank-name');
        var dot = mk('span', 'dot');
        name.appendChild(dot); name.appendChild(mk('span', 'rank-text', r.name));
        var track = mk('span', 'rank-bar-track');
        var bar = mk('span', 'rank-bar');
        track.appendChild(bar);
        var value = mk('span', 'rank-value', '');
        btn.appendChild(name); btn.appendChild(track); btn.appendChild(value);
        li.appendChild(btn); el.channelRank.appendChild(li);
        rankRefs[r.id] = { btn: btn, bar: bar, value: value, dot: dot };
        (function (ch) { btn.addEventListener('click', function () { toggleChannel(ch); }); })(r.id);
      }
    }
    var maxVisits = rows[0] ? rows[0].visits : 1;
    for (var k = 0; k < rows.length; k++) {
      var row = rows[k], ref = rankRefs[row.id];
      ref.btn.setAttribute('aria-pressed', row.active ? 'true' : 'false');
      ref.btn.setAttribute('aria-label', '渠道 ' + row.name + '：访问次数 ' + M.formatInt(row.visits) + '，占 ' + M.formatPct(row.share) + (row.active ? '（已筛选，再按一次取消）' : '（按下筛选该渠道）'));
      ref.bar.style.width = (maxVisits > 0 ? row.visits / maxVisits * 100 : 0).toFixed(2) + '%';
      ref.bar.style.background = row.color;
      ref.dot.style.background = row.color;
      ref.value.textContent = M.formatInt(row.visits) + ' · ' + M.formatPct(row.share);
      ref.btn.setAttribute('data-visits', String(row.visits));
    }
  }

  function renderFunnel() {
    var steps = M.funnel(agg);
    for (var i = 0; i < steps.length; i++) {
      var s = steps[i], ref = funnelRefs[i];
      ref.value.textContent = M.formatInt(s.value);
      ref.bar.style.width = Math.max(1.5, s.fromFirst).toFixed(2) + '%';
      if (i === 0) { ref.rate.textContent = '起点：窗口内全部访问（100.0%）'; }
      else { ref.rate.textContent = '较上一步 ' + M.formatPct(s.fromPrev) + ' · 占首步 ' + M.formatPct(s.fromFirst); }
    }
  }

  function bucketIndex(ratio, n) {
    if (!(ratio > 0)) { return 0; }
    if (ratio >= 1) { return n - 1; }
    return Math.round(ratio * (n - 1));
  }

  function renderHeat() {
    var h = M.hourlyCells(data, agg);
    var scale = tokens.heat, highFrom = tokens.heatText.highFrom;
    for (var d = 0; d < 7; d++) {
      for (var hr = 0; hr < 24; hr++) {
        var v = h.cells[d][hr];
        var idx = bucketIndex(h.max > 0 ? v / h.max : 0, scale.length);
        if (v === h.max) { idx = scale.length - 1; }
        var cell = heatRefs[d][hr];
        cell.style.background = scale[idx];
        cell.style.color = idx >= highFrom ? tokens.heatText.high : tokens.heatText.low;
        var tip = data.hourly.weekdays[d] + ' ' + pad2(hr) + ':00–' + pad2(hr + 1) + ':00 · 约 ' + M.formatInt(v) + ' 次访问';
        cell.title = tip;
        cell.setAttribute('aria-label', tip);
        cell.setAttribute('data-value', String(v));
        if (d === h.topWeekday && hr === h.topHour) { cell.setAttribute('data-top', '1'); } else { cell.removeAttribute('data-top'); }
      }
    }
    var topText = data.hourly.weekdays[h.topWeekday] + ' ' + pad2(h.topHour) + ':00–' + pad2(h.topHour + 1) + ':00';
    el.heatCaption.textContent = '峰值：' + topText + '（约 ' + M.formatInt(h.max) + ' 次）· 单元格 = 窗口访问次数 × 权重，四舍五入';
    el.heatSummary.textContent = '窗口合计 ' + M.formatInt(h.sum) + ' 次 · 区间 ' + M.formatInt(h.min) + ' – ' + M.formatInt(h.max);
    el.heatmap.setAttribute('aria-label', '星期与小时分时访问热力图：峰值在' + topText + '，约 ' + M.formatInt(h.max) + ' 次访问。');
  }

  function renderRetention() {
    var R = data.retention, scale = tokens.heat, highFrom = tokens.heatText.highFrom;
    for (var i = 0; i < R.cohorts.length; i++) {
      var c = R.cohorts[i];
      for (var k = 0; k < c.rates.length; k++) {
        var rate = c.rates[k];
        var idx = bucketIndex((Math.min(100, Math.max(10, rate)) - 10) / 90, scale.length);
        var cell = retRefs[i][k];
        cell.textContent = rate.toFixed(1);
        cell.style.background = scale[idx];
        cell.style.color = idx >= highFrom ? tokens.heatText.high : tokens.heatText.low;
        var tip = c.label + ' 队列（' + M.formatInt(c.size) + ' 人）· ' + R.days[k] + ' 留存率 ' + rate.toFixed(1) + '%';
        cell.title = tip;
        cell.setAttribute('aria-label', tip);
        cell.setAttribute('data-rate', rate.toFixed(1));
      }
    }
  }

  function renderPages() {
    var pr = M.pageRows(data, agg);
    var rows = pr.rows.slice();
    if (state.sortDir === 'asc') { rows.reverse(); }
    el.pagesBody.textContent = '';
    for (var i = 0; i < rows.length; i++) {
      var r = rows[i];
      var tr = mk('tr');
      tr.setAttribute('data-path', r.path);
      tr.appendChild(mk('td', 'pages-rank', r.rank));
      var tdPage = mk('td');
      tdPage.appendChild(mk('span', 'page-title', r.title));
      tdPage.appendChild(mk('span', 'page-path', r.path));
      tr.appendChild(tdPage);
      tr.appendChild(mk('td', 'pages-num pageviews-cell', M.formatInt(r.pageviews)));
      tr.appendChild(mk('td', 'pages-num share-cell', M.formatPct(r.share * 100)));
      el.pagesBody.appendChild(tr);
    }
    el.pagesSort.textContent = state.sortDir === 'asc' ? '浏览量 ↑' : '浏览量 ↓';
    el.pagesSort.setAttribute('aria-pressed', state.sortDir === 'asc' ? 'true' : 'false');
    el.pagesSort.setAttribute('aria-label', state.sortDir === 'asc' ? '按浏览量升序（按下改为降序）' : '按浏览量降序（按下改为升序）');
    el.pagesCaption.textContent = '前 10 页面合计占窗口浏览量 ' + M.formatPct(pr.topShare * 100) + '（其余归入其他）';
  }

  function renderAnnotations() {
    var list = M.anomaliesInRange(data, agg.startDate, agg.endDate);
    el.annotations.textContent = '';
    if (!list.length) { el.annotations.appendChild(mk('li', 'anno-empty', '当前窗口内没有登记的异常日。')); return; }
    for (var i = 0; i < list.length; i++) {
      var a = list[i];
      var li = mk('li', 'anno ' + (a.kind === 'dip' ? 'anno-dip' : 'anno-spike'));
      li.appendChild(mk('span', 'anno-tag', a.kind === 'dip' ? '谷值' : '峰值'));
      li.appendChild(mk('time', null, a.date));
      li.appendChild(mk('span', 'anno-text', a.label));
      el.annotations.appendChild(li);
    }
  }

  function renderAll() {
    agg = M.aggregate(data, { days: state.days, channel: state.channel });
    renderControls(); renderRangeNote(); renderKpis(); renderTrend(); renderDevices(); renderRank(); renderFunnel(); renderHeat(); renderRetention(); renderPages(); renderAnnotations();
  }

  // ---------- 趋势图悬浮提示 ----------
  function hideTip() { if (el.trendTip) { el.trendTip.hidden = true; } }
  function showTip(idx) {
    if (!trendModel) { return; }
    var T = trendModel, tip = el.trendTip, n = T.labels.length;
    if (idx < 0) { idx = 0; } if (idx > n - 1) { idx = n - 1; }
    tip.textContent = '';
    tip.appendChild(mk('div', 'tip-date', T.labels[idx]));
    var r1 = mk('div', 'tip-row');
    r1.appendChild(mk('span', null, '本期' + T.metricLabel + '：'));
    r1.appendChild(mk('strong', null, M.formatInt(T.values[idx])));
    tip.appendChild(r1);
    if (T.prevValues) {
      var r2 = mk('div', 'tip-row');
      r2.appendChild(mk('span', null, '上一窗口：'));
      r2.appendChild(mk('strong', null, M.formatInt(T.prevValues[idx])));
      tip.appendChild(r2);
    }
    var an = null;
    for (var i = 0; i < T.anomalies.length; i++) { if (T.anomalies[i].index === idx) { an = T.anomalies[i]; } }
    if (an) { tip.appendChild(mk('div', 'tip-anno', (an.kind === 'dip' ? '▼ 谷值：' : '▲ 峰值：') + an.label)); }
    tip.hidden = false;
    var canvas = el.trendCanvas;
    var w = Math.round(canvas.clientWidth || 640), h = Math.round(canvas.clientHeight || 300);
    var geom = C.trendGeometry(w, h);
    var px = C.xFor(geom, idx, n);
    var tw = tip.offsetWidth || 170;
    var left = Math.round(px + 14);
    if (left + tw > w - 4) { left = Math.round(px - 14 - tw); }
    if (left < 4) { left = 4; }
    tip.style.left = left + 'px';
  }
  function onTrendPointer(ev) {
    if (!trendModel) { return; }
    var canvas = el.trendCanvas, rect = canvas.getBoundingClientRect();
    var w = Math.round(canvas.clientWidth || rect.width), h = Math.round(canvas.clientHeight || rect.height);
    var geom = C.trendGeometry(w, h);
    var x = ev.clientX - rect.left, y = ev.clientY - rect.top;
    if (x < geom.padL - 14 || x > w - geom.padR + 14 || y < 0 || y > h) { hideTip(); return; }
    var n = trendModel.labels.length;
    var ratio = (x - geom.padL) / geom.plotW;
    if (ratio < 0) { ratio = 0; } if (ratio > 1) { ratio = 1; }
    showTip(Math.round(ratio * (n - 1)));
  }

  // ---------- 交互动作 ----------
  function setDays(d) {
    if (state.days === d) { return; }
    state.days = d; renderAll(); announce('已切换至近 ' + d + ' 天窗口');
  }
  function setChannel(ch) {
    state.channel = ch; renderAll();
    announce(ch === 'all' ? '已清除渠道筛选，显示全部渠道' : '已筛选渠道：' + CHANNEL_NAME[ch]);
  }
  function toggleChannel(ch) {
    var hadFocus = rankRefs[ch] && document.activeElement === rankRefs[ch].btn;
    setChannel(state.channel === ch ? 'all' : ch);
    if (hadFocus) {
      var target = state.channel !== 'all' && rankRefs[state.channel] ? rankRefs[state.channel].btn : el.chips[0];
      target.focus();
    }
  }
  function setMetric(m) { state.metric = m; renderAll(); announce('趋势指标已切换为：' + metricLabel(m)); }
  function metricLabel(id) { for (var i = 0; i < M.METRIC_OPTIONS.length; i++) { if (M.METRIC_OPTIONS[i].id === id) { return M.METRIC_OPTIONS[i].label; } } return id; }
  function toggleSort() { state.sortDir = state.sortDir === 'desc' ? 'asc' : 'desc'; renderPages(); announce(state.sortDir === 'asc' ? '热门页面按浏览量升序' : '热门页面按浏览量降序'); }
  function setTheme(t) {
    state.theme = t;
    document.documentElement.setAttribute('data-theme', t);
    el.themeToggle.textContent = t === 'dark' ? '浅色主题' : '深色主题';
    el.themeToggle.setAttribute('aria-pressed', t === 'dark' ? 'true' : 'false');
    if (agg) { renderAll(); }
    announce(t === 'dark' ? '已切换到深色主题' : '已切换到浅色主题');
  }
  function downloadCsv() {
    if (!agg) { return; }
    var text = M.csvText(data, agg);
    lastCsv = text;
    var name = M.csvFileName(agg);
    try {
      var blob = new Blob([text], { type: 'text/csv;charset=utf-8' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url; a.download = name; a.rel = 'noopener';
      document.body.appendChild(a); a.click(); a.remove();
      window.setTimeout(function () { URL.revokeObjectURL(url); }, 2000);
    } catch (e) { announce('当前浏览器不支持直接下载，CSV 内容已生成在控制台调试接口 __dash.getCsv()'); }
    announce('已导出 CSV：' + name + '（' + agg.series.length + ' 行数据）');
  }

  // ---------- 事件绑定 ----------
  function bindEvents() {
    for (var i = 0; i < el.segBtns.length; i++) {
      (function (btn) { btn.addEventListener('click', function () { setDays(Number(btn.getAttribute('data-days'))); }); })(el.segBtns[i]);
    }
    for (var j = 0; j < el.chips.length; j++) {
      (function (btn) { btn.addEventListener('click', function () { setChannel(btn.getAttribute('data-channel')); }); })(el.chips[j]);
    }
    el.metricSelect.addEventListener('change', function () { setMetric(el.metricSelect.value); });
    el.themeToggle.addEventListener('click', function () { setTheme(state.theme === 'dark' ? 'light' : 'dark'); });
    el.exportCsv.addEventListener('click', downloadCsv);
    el.pagesSort.addEventListener('click', toggleSort);
    el.trendCanvas.addEventListener('pointermove', onTrendPointer);
    el.trendCanvas.addEventListener('pointerdown', onTrendPointer);
    el.trendCanvas.addEventListener('pointerleave', hideTip);
    el.trendCanvas.addEventListener('pointercancel', hideTip);
    document.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape' && state.channel !== 'all') {
        setChannel('all');
        var chipAll = el.chips[0]; if (chipAll) { chipAll.focus(); }
      }
    });
    var resizeTimer = 0;
    window.addEventListener('resize', function () {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(function () { if (agg) { renderTrend(); renderDevices(); if (!el.trendTip.hidden) { hideTip(); } } }, 120);
    });
  }

  function init() {
    el.kpiGrid = $('kpi-grid'); el.trendCanvas = $('trend-canvas'); el.trendTip = $('trend-tip'); el.trendCaption = $('trend-caption');
    el.annotations = $('annotations'); el.deviceCanvas = $('device-canvas'); el.deviceLegend = $('device-legend');
    el.channelRank = $('channel-rank'); el.funnel = $('funnel'); el.heatmap = $('hourly-heatmap'); el.heatCaption = $('heat-caption'); el.heatLegend = $('heat-legend');
    el.retentionHead = $('retention-head'); el.retentionBody = $('retention-body'); el.pagesBody = $('pages-body'); el.pagesSort = $('pages-sort'); el.pagesCaption = $('pages-caption');
    el.rangeNote = $('range-note'); el.live = $('status-live'); el.themeToggle = $('theme-toggle'); el.exportCsv = $('export-csv'); el.metricSelect = $('metric-select');
    el.segBtns = document.querySelectorAll('.seg-btn'); el.chips = document.querySelectorAll('.chip');
    document.documentElement.setAttribute('data-theme', state.theme);
    buildKpis(); buildFunnel(); buildHeat(); buildRetention();
    bindEvents();
    renderAll();
  }

  window.__dash = {
    state: state,
    getAgg: function () { return agg; },
    getTrendModel: function () { return trendModel; },
    getLastCsv: function () { return lastCsv; },
    setDays: setDays, setChannel: setChannel, setMetric: setMetric, setTheme: setTheme, toggleSort: toggleSort, exportCsv: downloadCsv
  };

  if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', init); } else { init(); }
})();
