/* 老年大字字幕 · 预览脚本（零依赖；纯函数在前，界面在后） */
(function (global) {
  "use strict";

  var ELDER = {
    canvas: { w: 960, h: 540, safe: 48 },
    style: {
      fontSize: 44, fontWeight: 700, lineHeightRatio: 1.6, lineHeight: 70,
      textColor: "#FFFFFF", backdrop: "#0B1026", backdropOpacity: 0.94,
      backdropRadius: 18, padX: 32, padY: 28, boxW: 800, maxLines: 3, safe: 48,
      bottomLimit: 480
    },
    reading: { cps: 4.5, minDur: 2.4, gap: 0.4 }
  };

  var SAMPLES = [
    { id: "e01", speaker: "老秦", text: "这条水路我摇了二十六年，闭着眼也知道哪块礁石会响。", start: 0.0, end: 4.4, note: "长句两分句" },
    { id: "e02", speaker: "阿禾", text: "雾一起来，灯就成了唯一的坐标。", start: 4.8, end: 5.8, note: "快语速 1.0 秒" },
    { id: "e03", speaker: "柳姨", text: "档案馆里还留着当年的航线图，边角都卷了。", start: 10.0, end: 14.0, note: "21 字长句" },
    { id: "e04", speaker: "柳姨", text: "她说过，渡轮不是交通工具，是全城人的夜灯。", start: 14.4, end: 18.6, note: "三个分句" },
    { id: "e05", speaker: "陈伯", text: "调度室的钟慢了两分钟，我们等钟也等人。", start: 19.0, end: 22.8, note: "短分句合并" },
    { id: "e06", speaker: "老秦", text: "等雾散了，我再把这条航线走一遍，看看那些老礁石还在不在原来的地方。", start: 23.2, end: 29.0, note: "超长 34 字" },
    { id: "e07", speaker: "旁白", text: "雾港夜话，今晚就聊到这里。", start: 29.4, end: 31.0, note: "收尾短句" }
  ];

  var PUNCT = "，。；：！？、,;!?";

  function round1(n) { return Math.round(n * 10) / 10; }
  function round2(n) { return Math.round(n * 100) / 100; }

  /* 单字宽度（em）：全角 1.0、ASCII 字母数字 0.6、ASCII 标点 0.5、空格 0.3（保守估计） */
  function charEm(ch) {
    var code = ch.codePointAt(0);
    if (ch === " ") return 0.3;
    if (code >= 0x2e80) return 1.0;
    if (/[A-Za-z0-9]/.test(ch)) return 0.6;
    return 0.5;
  }

  function measureWidth(text, fontSize) {
    var chars = Array.from(String(text));
    var sum = 0;
    for (var i = 0; i < chars.length; i++) sum += charEm(chars[i]);
    return round2(sum * fontSize);
  }

  /* 按标点切成“分句”，标点跟在前一分句末尾 */
  function splitClauses(text) {
    var chars = Array.from(String(text).trim());
    var out = [], cur = "";
    for (var i = 0; i < chars.length; i++) {
      cur += chars[i];
      if (PUNCT.indexOf(chars[i]) >= 0) { out.push(cur); cur = ""; }
    }
    if (cur) out.push(cur);
    return out;
  }

  /* 语义换行：分句贪心合行；单个分句超宽时按字硬拆 */
  function wrapElder(text, maxWidth, fontSize) {
    var lines = [], cur = "";
    var clauses = splitClauses(text);
    for (var i = 0; i < clauses.length; i++) {
      var cl = clauses[i];
      if (measureWidth(cur + cl, fontSize) <= maxWidth) { cur += cl; continue; }
      if (cur) { lines.push(cur); cur = ""; }
      if (measureWidth(cl, fontSize) <= maxWidth) { cur = cl; continue; }
      var parts = splitLongClause(cl, maxWidth, fontSize);
      for (var k = 0; k < parts.length - 1; k++) lines.push(parts[k]);
      cur = parts[parts.length - 1];
    }
    if (cur) lines.push(cur);
    return fixOrphanPunctuation(lines);
  }

  /* 单个分句超过行宽：逐字贪心拆；若拆成两段且末段不足 4 字，改为两段尽量均分 */
  function splitLongClause(cl, maxWidth, fontSize) {
    var chars = Array.from(cl), parts = [], part = "";
    for (var j = 0; j < chars.length; j++) {
      if (part && measureWidth(part + chars[j], fontSize) > maxWidth) { parts.push(part); part = chars[j]; }
      else part += chars[j];
    }
    if (part) parts.push(part);
    if (parts.length === 2 && Array.from(parts[1]).length < 4) {
      var n = chars.length, mid = Math.ceil(n / 2);
      while (mid > 1 && (measureWidth(chars.slice(0, mid).join(""), fontSize) > maxWidth || measureWidth(chars.slice(mid).join(""), fontSize) > maxWidth)) mid--;
      if (mid > 1) return [chars.slice(0, mid).join(""), chars.slice(mid).join("")];
    }
    return parts;
  }

  /* 硬拆后若末行只剩标点或单字，从上一行借一个字下来，避免「。」单独成行 */
  function fixOrphanPunctuation(lines) {
    for (var i = 1; i < lines.length; i++) {
      var chars = Array.from(lines[i]);
      var onlyPunct = chars.every(function (c) { return PUNCT.indexOf(c) >= 0; });
      var prev = Array.from(lines[i - 1]);
      if ((onlyPunct || chars.length === 1) && prev.length > 1) {
        var moved = prev.pop();
        lines[i - 1] = prev.join("");
        lines[i] = moved + lines[i];
      }
    }
    return lines;
  }

  function charCount(text) { return Array.from(String(text).replace(/\s+/g, "")).length; }

  /* 慢读所需时长：max(最少 2.4 秒, 字数 / 4.5)，向上取到 0.1 秒 */
  function requiredDuration(text) {
    var need = Math.max(ELDER.reading.minDur, charCount(text) / ELDER.reading.cps);
    return Math.ceil(need * 10 - 1e-9) / 10;
  }

  /* 逐条排版 + 时长：原时长不足时延长，后续顺延并保持 0.4 秒间隔 */
  function elderLayout(text) {
    var s = ELDER.style, c = ELDER.canvas;
    var lines = wrapElder(text, s.boxW - s.padX * 2, s.fontSize);
    var widths = lines.map(function (l) { return measureWidth(l, s.fontSize); });
    var maxW = widths.reduce(function (a, b) { return Math.max(a, b); }, 0);
    var boxH = lines.length * s.lineHeight + s.padY * 2;
    var boxX = (c.w - s.boxW) / 2;
    var boxY = s.bottomLimit - boxH;
    var safeOk = boxX >= s.safe && boxX + s.boxW <= c.w - s.safe && boxY >= s.safe && boxY + boxH <= c.h - s.safe;
    var widthOk = maxW <= s.boxW - s.padX * 2;
    return {
      lines: lines, widths: widths, maxLineWidth: maxW, lineCount: lines.length,
      box: { x: boxX, y: boxY, w: s.boxW, h: boxH },
      fontSize: s.fontSize, lineHeight: s.lineHeight, lineHeightRatio: s.lineHeight / s.fontSize,
      textX: boxX + s.padX, maxLines: s.maxLines, maxWidth: s.boxW - s.padX * 2,
      safeOk: safeOk && widthOk, overflow: lines.length > s.maxLines || !(safeOk && widthOk)
    };
  }

  function elderSchedule(samples) {
    var out = [], prevEnd = null;
    for (var i = 0; i < samples.length; i++) {
      var s = samples[i];
      var orig = round1(s.end - s.start);
      var req = requiredDuration(s.text);
      var dur = Math.max(orig, req);
      var start = prevEnd === null ? s.start : Math.max(s.start, round1(prevEnd + ELDER.reading.gap));
      var end = round1(start + dur);
      var lay = elderLayout(s.text);
      out.push({
        id: s.id, speaker: s.speaker, text: s.text, note: s.note || "",
        origStart: s.start, origEnd: s.end, origDuration: orig, required: req, duration: dur,
        start: start, end: end, extended: dur > orig + 1e-9, shifted: start > s.start + 1e-9,
        chars: charCount(s.text), layout: lay
      });
      prevEnd = end;
    }
    return out;
  }

  function hexToRgb(hex) {
    var h = String(hex).replace("#", "");
    if (h.length === 3) h = h.split("").map(function (c) { return c + c; }).join("");
    var n = parseInt(h, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  function rgbToHex(rgb) {
    return "#" + rgb.map(function (v) { return ("0" + Math.round(v).toString(16)).slice(-2); }).join("").toUpperCase();
  }
  function mixOver(fgHex, alpha, bgHex) {
    var f = hexToRgb(fgHex), b = hexToRgb(bgHex);
    return rgbToHex([0, 1, 2].map(function (i) { return f[i] * alpha + b[i] * (1 - alpha); }));
  }
  function lin(v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }
  function luminance(hex) {
    var c = hexToRgb(hex);
    return 0.2126 * lin(c[0]) + 0.7152 * lin(c[1]) + 0.0722 * lin(c[2]);
  }
  function contrastRatio(a, b) {
    var la = luminance(a), lb = luminance(b);
    return round2((Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05));
  }
  /* 底衬压在场景底色的最不利颜色上：暗场 #0B1026、亮场 #F2F5F7 */
  var SCENE_BG = { dark: "#0B1026", light: "#F2F5F7" };
  function backdropContrast(bgKey) {
    var comp = mixOver(ELDER.style.backdrop, ELDER.style.backdropOpacity, SCENE_BG[bgKey]);
    return { composite: comp, ratio: contrastRatio(ELDER.style.textColor, comp) };
  }

  var engine = {
    ELDER: ELDER, SAMPLES: SAMPLES, SCENE_BG: SCENE_BG,
    charEm: charEm, measureWidth: measureWidth, splitClauses: splitClauses, wrapElder: wrapElder,
    charCount: charCount, requiredDuration: requiredDuration, elderLayout: elderLayout, elderSchedule: elderSchedule,
    hexToRgb: hexToRgb, mixOver: mixOver, luminance: luminance, contrastRatio: contrastRatio, backdropContrast: backdropContrast
  };
  if (typeof module !== "undefined" && module.exports) module.exports = engine;
  if (typeof global !== "undefined") global.ELDER_ENGINE = engine;

  /* ---------- 界面段（仅浏览器） ---------- */
  if (typeof document === "undefined") return;

  var FONT = '"PingFang SC","Microsoft YaHei","Noto Sans SC",system-ui,sans-serif';
  var ST = ELDER.style, CV = ELDER.canvas;
  var SCHEDULE = elderSchedule(SAMPLES);
  var TOTAL = SCHEDULE[SCHEDULE.length - 1].end;
  var el = function (id) { return document.getElementById(id); };
  var stage = el("stage"), ctx = stage && stage.getContext ? stage.getContext("2d") : null;
  var reduceMotion = (typeof window.matchMedia === "function") && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var dpr = Math.min(3, Math.max(1, window.devicePixelRatio || 1));
  var state = { t: 0, playing: false, bg: "dark", safe: false, lastTs: 0, raf: 0 };

  function setup() {
    stage.width = Math.round(CV.w * dpr); stage.height = Math.round(CV.h * dpr);
    if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  setup();

  function rgba(hex, alpha) { var c = hexToRgb(hex); return "rgba(" + c[0] + "," + c[1] + "," + c[2] + "," + alpha + ")"; }
  function roundRect(c2, x, y, w, h, r) {
    var rr = Math.min(r, w / 2, h / 2);
    c2.beginPath();
    c2.moveTo(x + rr, y);
    c2.arcTo(x + w, y, x + w, y + h, rr);
    c2.arcTo(x + w, y + h, x, y + h, rr);
    c2.arcTo(x, y + h, x, y, rr);
    c2.arcTo(x, y, x + w, y, rr);
    c2.closePath();
  }

  function drawScene(c2, bg) {
    var W = CV.w, H = CV.h, g;
    if (bg === "dark") {
      g = c2.createLinearGradient(0, 0, 0, H * 0.62);
      g.addColorStop(0, "#070B1C"); g.addColorStop(1, "#1B2140");
      c2.fillStyle = g; c2.fillRect(0, 0, W, H * 0.62);
      c2.fillStyle = "rgba(255,210,122,0.16)"; c2.beginPath(); c2.arc(770, 112, 62, 0, Math.PI * 2); c2.fill();
      c2.fillStyle = "#FFD27A"; c2.beginPath(); c2.arc(770, 112, 30, 0, Math.PI * 2); c2.fill();
      c2.fillStyle = "#0E1430";
      c2.beginPath(); c2.moveTo(0, H * 0.62); c2.lineTo(0, 300); c2.quadraticCurveTo(120, 250, 260, 300); c2.quadraticCurveTo(360, 268, 470, 305); c2.lineTo(470, H * 0.62); c2.closePath(); c2.fill();
      g = c2.createLinearGradient(0, H * 0.62, 0, H);
      g.addColorStop(0, "#12305A"); g.addColorStop(1, "#070B1C");
      c2.fillStyle = g; c2.fillRect(0, H * 0.62, W, H * 0.38);
      c2.fillStyle = "rgba(255,210,122,0.5)";
      for (var i = 0; i < 5; i++) c2.fillRect(736 - i * 8, 352 + i * 18, 68 + i * 16, 4);
      c2.fillStyle = "#070B1C"; c2.fillRect(60, 330, 150, 10); c2.fillRect(80, 340, 8, 62); c2.fillRect(176, 340, 8, 62);
      c2.fillStyle = "#FFD27A"; c2.beginPath(); c2.arc(90, 322, 8, 0, Math.PI * 2); c2.fill();
    } else {
      g = c2.createLinearGradient(0, 0, 0, H * 0.62);
      g.addColorStop(0, "#DFEEF7"); g.addColorStop(1, "#F7FAFC");
      c2.fillStyle = g; c2.fillRect(0, 0, W, H * 0.62);
      c2.fillStyle = "rgba(255,233,176,0.55)"; c2.beginPath(); c2.arc(770, 112, 68, 0, Math.PI * 2); c2.fill();
      c2.fillStyle = "#FFE9B0"; c2.beginPath(); c2.arc(770, 112, 32, 0, Math.PI * 2); c2.fill();
      c2.fillStyle = "#B9CBDA";
      c2.beginPath(); c2.moveTo(0, H * 0.62); c2.lineTo(0, 296); c2.quadraticCurveTo(130, 240, 270, 300); c2.quadraticCurveTo(370, 262, 480, 304); c2.lineTo(480, H * 0.62); c2.closePath(); c2.fill();
      g = c2.createLinearGradient(0, H * 0.62, 0, H);
      g.addColorStop(0, "#CFE0EC"); g.addColorStop(1, "#EEF5F9");
      c2.fillStyle = g; c2.fillRect(0, H * 0.62, W, H * 0.38);
      c2.fillStyle = "rgba(255,233,176,0.7)";
      for (var k = 0; k < 5; k++) c2.fillRect(736 - k * 8, 352 + k * 18, 68 + k * 16, 4);
      c2.fillStyle = "#8FA7BC"; c2.fillRect(60, 330, 150, 10); c2.fillRect(80, 340, 8, 62); c2.fillRect(176, 340, 8, 62);
      c2.fillStyle = "#5E7890"; c2.beginPath(); c2.arc(90, 322, 8, 0, Math.PI * 2); c2.fill();
    }
  }

  function activeAt(t) {
    for (var i = 0; i < SCHEDULE.length; i++) if (t >= SCHEDULE[i].start && t < SCHEDULE[i].end) return SCHEDULE[i];
    return null;
  }

  function drawElder(c2, item, t) {
    var lay = item.layout, op = 1;
    if (!reduceMotion) {
      op = Math.min(1, (t - item.start) / 0.25 + 0.05, (item.end - t) / 0.25 + 0.05, 1);
      if (op < 0) op = 0;
    }
    c2.save();
    c2.globalAlpha = op;
    c2.fillStyle = rgba(ST.backdrop, ST.backdropOpacity);
    roundRect(c2, lay.box.x, lay.box.y, lay.box.w, lay.box.h, ST.backdropRadius);
    c2.fill();
    c2.lineWidth = 2; c2.strokeStyle = "rgba(255,255,255,0.22)";
    roundRect(c2, lay.box.x + 1, lay.box.y + 1, lay.box.w - 2, lay.box.h - 2, ST.backdropRadius - 1);
    c2.stroke();
    c2.fillStyle = ST.textColor;
    c2.font = "700 " + ST.fontSize + "px " + FONT;
    c2.textAlign = "left"; c2.textBaseline = "middle";
    var y = lay.box.y + ST.padY + ST.lineHeight / 2;
    for (var i = 0; i < lay.lines.length; i++) {
      c2.fillText(lay.lines[i], lay.textX, y + i * ST.lineHeight);
    }
    c2.restore();
  }

  function drawSafe(c2) {
    c2.save();
    c2.strokeStyle = "#7FD8A0"; c2.lineWidth = 2; c2.setLineDash([10, 8]);
    c2.strokeRect(ST.safe + 1, ST.safe + 1, CV.w - ST.safe * 2 - 2, CV.h - ST.safe * 2 - 2);
    c2.setLineDash([]);
    c2.fillStyle = "#7FD8A0"; c2.font = "600 15px " + FONT; c2.textAlign = "left"; c2.textBaseline = "top";
    c2.fillText("安全区 48 px：" + ST.safe + "," + ST.safe + " → " + (CV.w - ST.safe) + "," + (CV.h - ST.safe), ST.safe + 10, ST.safe + 8);
    c2.restore();
  }

  function draw() {
    if (!ctx) return;
    ctx.clearRect(0, 0, CV.w, CV.h);
    drawScene(ctx, state.bg);
    var item = activeAt(state.t);
    if (item) drawElder(ctx, item, state.t);
    if (state.safe) drawSafe(ctx);
  }

  function addRow(dl, label, value, cls) {
    var dt = document.createElement("dt"); dt.textContent = label;
    var dd = document.createElement("dd"); dd.textContent = value;
    if (cls) dd.className = cls;
    dl.appendChild(dt); dl.appendChild(dd);
  }
  function addCheck(ul, ok, title, detail) {
    var li = document.createElement("li");
    li.className = ok ? "check ok" : "check bad";
    var b = document.createElement("strong"); b.textContent = (ok ? "✓ " : "✗ ") + title;
    var sp = document.createElement("span"); sp.textContent = detail;
    li.appendChild(b); li.appendChild(sp); ul.appendChild(li);
  }

  function showItemFor(t) {
    var cur = activeAt(t);
    var dl = el("readout"), ul = el("checks");
    dl.textContent = ""; ul.textContent = "";
    if (!cur) {
      el("cur-title").textContent = "空档（当前 t = " + t.toFixed(1) + " 秒）";
      addRow(dl, "状态", "两条字幕之间，无字幕显示");
      return;
    }
    var lay = cur.layout;
    var cDark = backdropContrast("dark"), cLight = backdropContrast("light");
    var minRatio = Math.min(cDark.ratio, cLight.ratio);
    el("cur-title").textContent = cur.id + " · " + cur.speaker + (cur.extended ? "（原时长已延长）" : "");
    addRow(dl, "台词", cur.text);
    addRow(dl, "字号 / 行距", ST.fontSize + " px / " + ST.lineHeight + " px（" + lay.lineHeightRatio.toFixed(1) + " 倍）");
    addRow(dl, "分行（" + lay.lineCount + " 行）", lay.lines.map(function (l) { return "「" + l + "」"; }).join(" / "));
    addRow(dl, "每行估算宽度", lay.widths.map(function (x) { return x.toFixed(1); }).join(" / ") + " px（上限 " + lay.maxWidth + " px）");
    addRow(dl, "底衬矩形", "x=" + lay.box.x + " y=" + lay.box.y + " " + lay.box.w + "×" + lay.box.h + "（安全区内：" + (lay.safeOk ? "是" : "否") + "）", lay.safeOk ? "ok" : "bad");
    addRow(dl, "停留时长", cur.duration.toFixed(1) + " 秒（原 " + cur.origDuration.toFixed(1) + " 秒；" + cur.chars + " 字 ÷ 4.5 字/秒，最少 2.4 秒 → 需 " + cur.required.toFixed(1) + " 秒）", cur.duration + 1e-9 >= cur.required ? "ok" : "bad");
    addRow(dl, "底衬对比度", "暗场 " + cDark.ratio.toFixed(2) + ":1 / 亮场 " + cLight.ratio.toFixed(2) + ":1（亮场合底 #" + cLight.composite.slice(1) + "，≥ 7:1）", minRatio >= 7 ? "ok" : "bad");
    addRow(dl, "时间码", cur.start.toFixed(1) + " → " + cur.end.toFixed(1) + " 秒" + (cur.shifted ? "（因上一条延长已顺延）" : ""));

    var wrapOk = lay.lineCount <= ST.maxLines && lay.maxLineWidth <= lay.maxWidth && lay.safeOk;
    var wrapDetail = lay.lines.length > 1
      ? "在语义边界换行（" + lay.lines.slice(0, -1).map(function (l) { return "「" + l.slice(-1) + "」"; }).join("、") + " 之后），共 " + lay.lineCount + " 行，最宽 " + lay.maxLineWidth.toFixed(1) + " px ≤ " + lay.maxWidth + " px；底衬完全落在安全区内"
      : "整句一行放下（" + lay.maxLineWidth.toFixed(1) + " px ≤ " + lay.maxWidth + " px），底衬完全落在安全区内";
    addCheck(ul, wrapOk, "语义换行、不溢出安全区", wrapDetail);
    addCheck(ul, cur.duration + 1e-9 >= cur.required, "停留时长足够慢读", (cur.extended ? "原 " + cur.origDuration.toFixed(1) + " 秒不足，已自动延长到 " + cur.duration.toFixed(1) + " 秒" : "停留 " + cur.duration.toFixed(1) + " 秒") + " ≥ 所需 " + cur.required.toFixed(1) + " 秒（4.5 字/秒，最少 2.4 秒）");
    addCheck(ul, minRatio >= 7, "高对比底衬，亮暗画面都可读", "纯白字压在 " + Math.round(ST.backdropOpacity * 100) + "% 不透明 #0B1026 底衬上：亮场最不利 " + cLight.ratio.toFixed(2) + ":1、暗场 " + cDark.ratio.toFixed(2) + ":1，均 ≥ 7:1（WCAG AAA）");
    addCheck(ul, lay.lineHeightRatio >= 1.5, "行距宽松不挤", "行高 " + ST.lineHeight + " px = " + lay.lineHeightRatio.toFixed(1) + " × 字号 44 px（≥ 1.5 倍）；底衬高 " + lay.box.h + " px，上下内边距各 " + ST.padY + " px");
  }

  function buildTable() {
    var tb = el("table-body");
    tb.textContent = "";
    SCHEDULE.forEach(function (it, idx) {
      var tr = document.createElement("tr");
      if (idx === currentIndex()) tr.className = "is-current";
      var cells = [
        it.id, it.speaker, it.text, it.layout.lines.join(" / "), String(it.layout.lineCount),
        it.layout.maxLineWidth.toFixed(1) + " px", String(it.chars),
        it.origDuration.toFixed(1) + " → " + it.duration.toFixed(1) + " 秒" + (it.extended ? "（延长）" : ""),
        it.layout.safeOk && !it.layout.overflow ? "✓ 安全区内" : "✗ 越界"
      ];
      cells.forEach(function (c, ci) {
        var td = document.createElement("td");
        td.textContent = c;
        if (ci === 0 || ci === 4) td.className = "mono";
        if (ci === 8) td.className = it.layout.safeOk ? "ok" : "bad";
        tr.appendChild(td);
      });
      tb.appendChild(tr);
    });
  }

  function currentIndex() {
    var cur = activeAt(state.t);
    return cur ? SCHEDULE.indexOf(cur) : -1;
  }

  function setT(t) {
    var total = TOTAL + 0.5;
    state.t = t < 0 ? 0 : (t >= total ? 0 : t);
    refresh();
  }
  function refresh() {
    draw();
    showItemFor(state.t);
    buildTable();
    var cur = activeAt(state.t);
    var p = cur ? Math.max(0, Math.min(100, ((state.t - cur.start) / (cur.end - cur.start)) * 100)) : 0;
    el("prog").value = Math.round(p);
    el("prog-text").textContent = cur ? ((state.t - cur.start).toFixed(1) + " / " + (cur.end - cur.start).toFixed(1) + " 秒") : ("空档 · t=" + state.t.toFixed(1) + " 秒");
  }
  function gotoIndex(i) {
    var n = SCHEDULE.length;
    var it = SCHEDULE[((i % n) + n) % n];
    setT(it.start + 0.45);
  }

  function tick(ts) {
    if (!state.playing) return;
    if (!state.lastTs) state.lastTs = ts;
    var dt = Math.min(0.1, (ts - state.lastTs) / 1000);
    state.lastTs = ts;
    state.t += dt;
    if (state.t >= TOTAL + 0.5) state.t = 0;
    refresh();
    state.raf = requestAnimationFrame(tick);
  }
  function setPlaying(on) {
    state.playing = !!on;
    var btn = el("btn-play");
    btn.setAttribute("aria-pressed", on ? "true" : "false");
    btn.textContent = on ? "⏸ 暂停" : "▶ 播放";
    if (on) { state.lastTs = 0; state.raf = requestAnimationFrame(tick); }
    else if (state.raf) { cancelAnimationFrame(state.raf); state.raf = 0; }
  }

  function bind(id, fn) { var b = el(id); if (b) b.addEventListener("click", fn); }
  bind("btn-prev", function () { setPlaying(false); var i = currentIndex(); gotoIndex(i < 0 ? SCHEDULE.length - 1 : i - 1); });
  bind("btn-next", function () { setPlaying(false); var i = currentIndex(); gotoIndex(i < 0 ? 0 : i + 1); });
  bind("btn-play", function () { if (!reduceMotion) setPlaying(!state.playing); });
  bind("btn-bg", function () {
    state.bg = state.bg === "dark" ? "light" : "dark";
    el("btn-bg").textContent = state.bg === "dark" ? "背景：暗场夜港" : "背景：亮场白雾";
    refresh();
  });
  bind("btn-safe", function () {
    state.safe = !state.safe;
    el("btn-safe").setAttribute("aria-pressed", state.safe ? "true" : "false");
    el("btn-safe").textContent = state.safe ? "安全区辅助线：开" : "安全区辅助线：关";
    refresh();
  });

  var params = new URLSearchParams(window.location.search);
  var pi = parseInt(params.get("i") || "0", 10);
  if (isNaN(pi) || pi < 0 || pi >= SCHEDULE.length) pi = 0;
  state.bg = params.get("bg") === "light" ? "light" : "dark";
  state.safe = params.get("safe") === "1";
  if (state.bg === "light") el("btn-bg").textContent = "背景：亮场白雾";
  if (state.safe) { el("btn-safe").setAttribute("aria-pressed", "true"); el("btn-safe").textContent = "安全区辅助线：开"; }
  if (reduceMotion) { el("btn-play").disabled = true; el("btn-play").textContent = "播放（已减弱动效）"; }
  state.t = SCHEDULE[pi].start + 0.45;
  refresh();
})(typeof window !== "undefined" ? window : globalThis);