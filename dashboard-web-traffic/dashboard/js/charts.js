// dashboard/js/charts.js —— 原生 Canvas 手绘图表（趋势折线 / 面积图 + 设备环形图），零第三方库
(function (root) {
  'use strict';

  function prep(canvas, cssW, cssH) {
    var dpr = Math.min(root.devicePixelRatio || 1, 2);
    canvas.width = Math.round(cssW * dpr);
    canvas.height = Math.round(cssH * dpr);
    var ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, cssW, cssH);
    return { ctx: ctx, w: cssW, h: cssH };
  }

  function niceMax(v) {
    if (!(v > 0)) { return 1; }
    var exp = Math.pow(10, Math.floor(Math.log10(v)));
    var f = v / exp;
    var step = f <= 1 ? 1 : (f <= 2 ? 2 : (f <= 2.5 ? 2.5 : (f <= 5 ? 5 : 10)));
    return step * exp;
  }

  // 趋势图几何（绘制与悬浮提示共用）
  function trendGeometry(w, h) {
    var padL = w < 520 ? 44 : 58, padR = 14, padT = 22, padB = 30;
    return { padL: padL, padR: padR, padT: padT, padB: padB, plotW: w - padL - padR, plotH: h - padT - padB };
  }
  function xFor(geom, i, n) { return geom.padL + (n <= 1 ? geom.plotW / 2 : geom.plotW * i / (n - 1)); }
  function yFor(geom, v, yMax) { return geom.padT + geom.plotH * (1 - (yMax > 0 ? v / yMax : 0)); }

  function linePath(ctx, pts) {
    ctx.beginPath();
    for (var i = 0; i < pts.length; i++) {
      if (i === 0) { ctx.moveTo(pts[i].x, pts[i].y); } else { ctx.lineTo(pts[i].x, pts[i].y); }
    }
  }

  function triangle(ctx, x, y, up, size, color) {
    ctx.beginPath();
    if (up) { ctx.moveTo(x, y - size); ctx.lineTo(x + size, y + size * 0.8); ctx.lineTo(x - size, y + size * 0.8); }
    else { ctx.moveTo(x, y + size); ctx.lineTo(x + size, y - size * 0.8); ctx.lineTo(x - size, y - size * 0.8); }
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
  }

  // m = { labels, values, prevValues|null, format(int)->string, anomalies:[{index, kind}], colors:{...}, title }
  function drawTrend(canvas, m) {
    var cssW = Math.max(280, Math.round(canvas.clientWidth || 640));
    var cssH = Math.round(canvas.clientHeight || 300);
    var p = prep(canvas, cssW, cssH);
    var ctx = p.ctx, w = p.w, h = p.h, c = m.colors;
    var n = m.labels.length;
    var geom = trendGeometry(w, h);
    var all = m.values.slice();
    if (m.prevValues && m.prevValues.length) { all = all.concat(m.prevValues); }
    var peak = 0;
    for (var a = 0; a < all.length; a++) { if (all[a] > peak) { peak = all[a]; } }
    var yMax = niceMax(peak * 1.06);
    var baseY = geom.padT + geom.plotH;
    ctx.font = c.font;
    ctx.textBaseline = 'middle';

    // 横向网格与 y 轴刻度
    for (var g = 0; g <= 4; g++) {
      var gy = geom.padT + geom.plotH * g / 4;
      ctx.strokeStyle = c.grid;
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(geom.padL, Math.round(gy) + 0.5); ctx.lineTo(geom.padL + geom.plotW, Math.round(gy) + 0.5); ctx.stroke();
      ctx.fillStyle = c.tick;
      ctx.textAlign = 'right';
      ctx.fillText(m.format(Math.round(yMax * (1 - g / 4))), geom.padL - 8, gy);
    }

    // x 轴日期刻度（首、尾 + 等距）
    var every = Math.max(1, Math.ceil(n / 6));
    ctx.textAlign = 'center';
    ctx.fillStyle = c.tick;
    var lastLabelX = -999;
    for (var xi = 0; xi < n; xi++) {
      var isLast = xi === n - 1;
      if (xi % every !== 0 && !isLast) { continue; }
      var px = xFor(geom, xi, n);
      if (isLast && px - lastLabelX < 46) { continue; }
      var label = m.labels[xi].slice(5);
      if (isLast) { ctx.textAlign = 'right'; ctx.fillText(label, Math.min(w - 2, px + 8), baseY + 16); ctx.textAlign = 'center'; }
      else { ctx.fillText(label, px, baseY + 16); }
      lastLabelX = px;
    }

    // 上一窗口（虚线）
    if (m.prevValues && m.prevValues.length === n) {
      var prevPts = [];
      for (var pi = 0; pi < n; pi++) { prevPts.push({ x: xFor(geom, pi, n), y: yFor(geom, m.prevValues[pi], yMax) }); }
      ctx.save();
      ctx.setLineDash([6, 5]);
      ctx.strokeStyle = c.prev;
      ctx.lineWidth = 1.8;
      ctx.lineJoin = 'round';
      linePath(ctx, prevPts);
      ctx.stroke();
      ctx.restore();
    }

    // 本期面积
    var pts = [];
    for (var i = 0; i < n; i++) { pts.push({ x: xFor(geom, i, n), y: yFor(geom, m.values[i], yMax) }); }
    if (pts.length) {
      ctx.beginPath();
      ctx.moveTo(pts[0].x, baseY);
      for (var k = 0; k < pts.length; k++) { ctx.lineTo(pts[k].x, pts[k].y); }
      ctx.lineTo(pts[pts.length - 1].x, baseY);
      ctx.closePath();
      ctx.fillStyle = c.fill;
      ctx.fill();
    }

    // 本期折线
    ctx.strokeStyle = c.line;
    ctx.lineWidth = 2.4;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    linePath(ctx, pts);
    ctx.stroke();

    // 数据点
    var r = n > 45 ? 2.1 : 3.1;
    for (var di = 0; di < pts.length; di++) {
      ctx.beginPath();
      ctx.arc(pts[di].x, pts[di].y, r, 0, Math.PI * 2);
      ctx.fillStyle = c.point;
      ctx.fill();
      ctx.strokeStyle = c.line;
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }

    // 异常日标注：竖虚线 + 顶部三角
    if (m.anomalies && m.anomalies.length) {
      for (var ai = 0; ai < m.anomalies.length; ai++) {
        var an = m.anomalies[ai];
        if (an.index < 0 || an.index >= n) { continue; }
        var ax = xFor(geom, an.index, n);
        var col = an.kind === 'dip' ? c.dip : c.spike;
        ctx.save();
        ctx.setLineDash([3, 4]);
        ctx.strokeStyle = col;
        ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.moveTo(ax, geom.padT - 2); ctx.lineTo(ax, baseY); ctx.stroke();
        ctx.restore();
        triangle(ctx, ax, geom.padT - 9, an.kind !== 'dip', 5, col);
      }
    }
    return { yMax: yMax, geom: geom };
  }

  function drawDonut(canvas, items, o) {
    var cssW = Math.round(canvas.clientWidth || 220);
    var cssH = Math.round(canvas.clientHeight || 220);
    var p = prep(canvas, cssW, cssH);
    var ctx = p.ctx, cx = cssW / 2, cy = cssH / 2, r = Math.min(cssW, cssH) * 0.345, lw = Math.max(18, r * 0.34);
    ctx.lineWidth = lw;
    ctx.strokeStyle = o.track;
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
    var start = -Math.PI / 2;
    var visible = items.filter(function (it) { return it.share > 0; });
    var gap = visible.length > 1 ? 0.03 : 0;
    for (var i = 0; i < visible.length; i++) {
      var sweep = visible[i].share / 100 * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(cx, cy, r, start + gap / 2, start + sweep - gap / 2);
      ctx.strokeStyle = visible[i].color;
      ctx.lineCap = 'butt';
      ctx.stroke();
      start += sweep;
    }
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = o.text;
    ctx.font = o.mono;
    ctx.fillText(o.centerValue, cx, cy - 7);
    ctx.fillStyle = o.muted;
    ctx.font = o.font;
    ctx.fillText(o.centerLabel, cx, cy + 14);
  }

  root.DashCharts = { drawTrend: drawTrend, drawDonut: drawDonut, trendGeometry: trendGeometry, xFor: xFor, niceMax: niceMax };
})(typeof window !== 'undefined' ? window : globalThis);
