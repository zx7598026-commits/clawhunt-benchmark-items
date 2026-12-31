/* 雾港夜话 · 第 7 期〈末班渡轮〉· 字幕条动效工作台
 * 纯逻辑（缓动、字幕激活、逐帧状态、超长判定、时间格式化）不依赖 DOM；末尾 module.exports 导出供 verify.mjs 复算。
 * 画面完全由数据与虚拟时间 t 决定，不依赖系统时钟、不取随机数。
 */
const STYLES = {"version":"1.0.0","canvas":{"w":960,"h":540,"safe":48},"styles":{"nameplate":{"label":"名牌条","anchor":{"x":48,"y":398,"w":440,"h":92},"colors":{"bg":"#131A38","fg":"#FFF7E6","accent":"#FFD27A","sub":"#9AA6BF"},"fontSize":30,"subSize":18,"radius":14,"maxChars":26,"bgOpacity":0.9,"enter":{"type":"slide","from":-40,"duration":0.45,"easing":"easeOutCubic"},"exit":{"type":"slide","to":-40,"duration":0.3,"easing":"easeInCubic"}},"quote":{"label":"引语条","anchor":{"x":96,"y":64,"w":768,"h":172},"colors":{"bg":"#131A38","fg":"#FFF7E6","accent":"#3FB8B0","mark":"#3FB8B0"},"fontSize":28,"radius":18,"maxChars":46,"bgOpacity":0.88,"enter":{"type":"wipe","duration":0.6,"easing":"easeInOutQuad"},"exit":{"type":"wipe","duration":0.35,"easing":"easeInOutQuad"}},"dialogue":{"label":"对话条","anchor":{"x":180,"y":444,"w":600,"h":84},"colors":{"bg":"#131A38","fg":"#FFF7E6","accent":"#FF6B5A"},"fontSize":26,"radius":42,"maxChars":34,"bgOpacity":0.9,"enter":{"type":"rise","from":16,"duration":0.35,"easing":"easeOutQuad"},"exit":{"type":"rise","to":-12,"duration":0.25,"easing":"easeInQuad"}},"chapter":{"label":"章节角标","anchor":{"x":48,"y":48,"w":300,"h":56},"colors":{"bg":"#3FB8B0","fg":"#0B1026","accent":"#0B1026"},"fontSize":20,"radius":10,"maxChars":18,"bgOpacity":1,"enter":{"type":"scale","from":0.92,"duration":0.4,"easing":"easeOutCubic"},"exit":{"type":"scale","to":0.94,"duration":0.25,"easing":"easeInQuad"}}}};
const CAPTIONS = (typeof globalThis !== "undefined" && Array.isArray(globalThis.CAPTIONS)) ? globalThis.CAPTIONS : [{"id":"c01","style":"chapter","speaker":"旁白","role":"栏目旁白","text":"第一章 · 末班渡轮","start":0,"end":3},{"id":"c02","style":"nameplate","speaker":"老秦","role":"摆渡人","text":"老秦｜末班渡轮的摆渡人","start":3,"end":6.2},{"id":"c03","style":"dialogue","speaker":"老秦","role":"摆渡人","text":"末班船十一点半开，风大就再晚一刻。","start":6.8,"end":10.4},{"id":"c04","style":"quote","speaker":"老秦","role":"摆渡人","text":"这条水路我摇了二十六年，闭着眼也知道哪块礁石会响。","start":10.4,"end":14.8},{"id":"c05","style":"nameplate","speaker":"阿禾","role":"录音师","text":"阿禾｜随船录音师","start":14.8,"end":17.6},{"id":"c06","style":"dialogue","speaker":"阿禾","role":"录音师","text":"您把话筒递近一点，浪声太大会盖过人声。","start":17.6,"end":21.2},{"id":"c07","style":"quote","speaker":"阿禾","role":"录音师","text":"雾一起来，灯就成了唯一的坐标。","start":21.6,"end":26.4},{"id":"c08","style":"chapter","speaker":"旁白","role":"栏目旁白","text":"第二章 · 雾起","start":26.4,"end":29.4},{"id":"c09","style":"dialogue","speaker":"柳姨","role":"档案馆员","text":"档案馆里还留着当年的航线图，边角都卷了。","start":29.4,"end":33},{"id":"c10","style":"nameplate","speaker":"柳姨","role":"档案馆员","text":"柳姨｜县档案馆整理员","start":33,"end":35.8},{"id":"c11","style":"quote","speaker":"柳姨","role":"档案馆员","text":"她说过，渡轮不是交通工具，是全城人的夜灯。","start":35.8,"end":40.6},{"id":"c12","style":"dialogue","speaker":"老秦","role":"摆渡人","text":"最后一班船上，常常只有我和一筐青菜。","start":40.6,"end":44},{"id":"c13","style":"chapter","speaker":"旁白","role":"栏目旁白","text":"第三章 · 回航","start":44,"end":47.2},{"id":"c14","style":"dialogue","speaker":"陈伯","role":"码头调度员","text":"调度室的钟慢了两分钟，我们等钟也等人。","start":47.2,"end":50.8},{"id":"c15","style":"nameplate","speaker":"陈伯","role":"码头调度员","text":"陈伯｜老码头调度员","start":50.8,"end":53.6},{"id":"c16","style":"quote","speaker":"陈伯","role":"码头调度员","text":"灯亮起的时候，对岸的人就知道船快到了。","start":53.6,"end":58.2},{"id":"c17","style":"dialogue","speaker":"老秦","role":"摆渡人","text":"等雾散了，我再把这条航线走一遍。","start":58.2,"end":62.2},{"id":"c18","style":"chapter","speaker":"旁白","role":"栏目旁白","text":"第四章 · 雾港夜话","start":62.2,"end":65},{"id":"c19","style":"quote","speaker":"旁白","role":"栏目旁白","text":"雾港夜话，今晚就聊到这里。","start":65.8,"end":70}];
const DURATION = 70.0;

function round4(n) {
  return Math.round((n + Number.EPSILON) * 10000) / 10000;
}
function clamp(v, lo, hi) {
  if (v < lo) return lo;
  if (v > hi) return hi;
  return v;
}

const EASE = {
  linear: function (p) { return p; },
  easeOutCubic: function (p) { return 1 - Math.pow(1 - p, 3); },
  easeInCubic: function (p) { return p * p * p; },
  easeInOutQuad: function (p) { return p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2; },
  easeOutQuad: function (p) { return 1 - (1 - p) * (1 - p); },
  easeInQuad: function (p) { return p * p; }
};

function easeValue(name, p) {
  const fn = EASE[name] || EASE.linear;
  return round4(fn(clamp(p, 0, 1)));
}

function captionsAt(t) {
  const time = Number(t);
  return CAPTIONS.filter(function (c) { return time >= c.start && time < c.end; });
}

function overflowInfo(text, style) {
  const st = STYLES.styles[style];
  const limit = st ? st.maxChars : 0;
  const count = Array.from(String(text === undefined || text === null ? "" : text)).length;
  return { count: count, limit: limit, overflow: count > limit, excess: Math.max(0, count - limit) };
}

function formatTime(t) {
  const v = Math.max(0, Number(t) || 0);
  const tenths = Math.round(v * 10);
  const m = Math.floor(tenths / 600);
  const s = Math.floor((tenths % 600) / 10);
  const d = tenths % 10;
  return String(m).padStart(2, "0") + ":" + String(s).padStart(2, "0") + "." + d;
}

function styleState(c, t) {
  const st = STYLES.styles[c.style];
  const enterRaw = clamp((t - c.start) / st.enter.duration, 0, 1);
  const exitStart = c.end - st.exit.duration;
  const exitRaw = clamp((t - exitStart) / st.exit.duration, 0, 1);
  const eIn = easeValue(st.enter.easing, enterRaw);
  const eOut = easeValue(st.exit.easing, exitRaw);
  const type = st.enter.type;
  let offsetX = 0, offsetY = 0, scale = 1, wipe = 1, opacity = 1;
  if (type === "slide") {
    offsetX = round4(st.enter.from * (1 - eIn) + st.exit.to * eOut);
    opacity = round4(1 - eOut);
  } else if (type === "wipe") {
    wipe = round4(Math.min(eIn, 1 - eOut));
  } else if (type === "rise") {
    offsetY = round4(st.enter.from * (1 - eIn) + st.exit.to * eOut);
    opacity = round4(eIn * (1 - eOut));
  } else if (type === "scale") {
    scale = round4((st.enter.from + (1 - st.enter.from) * eIn) * (1 - (1 - st.exit.to) * eOut));
    opacity = round4(eIn * (1 - eOut));
  }
  return {
    id: c.id, style: c.style, speaker: c.speaker, text: c.text,
    enterRaw: round4(enterRaw), enterEased: eIn,
    exitRaw: round4(exitRaw), exitEased: eOut,
    x: st.anchor.x, y: st.anchor.y, w: st.anchor.w, h: st.anchor.h,
    offsetX: offsetX, offsetY: offsetY, scale: scale, wipe: wipe, opacity: opacity
  };
}

function frameState(t) {
  const time = Number(t);
  const active = captionsAt(time).map(function (c) {
    return styleState(c, time);
  });
  return { t: round4(time), active: active };
}

const engine = {
  STYLES: STYLES,
  CAPTIONS: CAPTIONS,
  DURATION: DURATION,
  EASE: EASE,
  ease: EASE,
  easeValue: easeValue,
  captionsAt: captionsAt,
  styleState: styleState,
  frameState: frameState,
  overflowInfo: overflowInfo,
  formatTime: formatTime,
  round4: round4,
  clamp: clamp
};

if (typeof module !== "undefined" && module.exports) {
  module.exports = engine;
}

/* ---------- 界面段：仅在浏览器中运行 ---------- */
if (typeof document !== "undefined") {
  (function () {
    const FONT = '"PingFang SC","Microsoft YaHei","Noto Sans SC",system-ui,sans-serif';
    const SERIF = '"Songti SC","SimSun","Noto Serif SC",serif';
    const STYLE_COLOR = { nameplate: "#FFD27A", quote: "#3FB8B0", dialogue: "#FF6B5A", chapter: "#7FD8A0" };
    const STYLE_ORDER = ["nameplate", "quote", "dialogue", "chapter"];

    const el = function (id) { return document.getElementById(id); };
    const stage = el("stage");
    const tl = el("timeline");
    const ctx = stage.getContext ? stage.getContext("2d") : null;
    const tctx = tl.getContext ? tl.getContext("2d") : null;

    const reduceMotion = (typeof window.matchMedia === "function") && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const live = CAPTIONS.map(function (c) { return Object.assign({}, c); });
    const original = {};
    CAPTIONS.forEach(function (c) { original[c.id] = Object.assign({}, c); });

    let t = 0;
    let playing = false;
    let selectedId = null;
    let lastTs = 0;
    let rafId = 0;
    let recording = false;

    const dpr = Math.min(3, Math.max(1, window.devicePixelRatio || 1));

    function setupCanvas(canvas, w, h) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      const c2 = canvas.getContext("2d");
      if (c2) c2.setTransform(dpr, 0, 0, dpr, 0, 0);
      return c2;
    }
    const S_W = 960, S_H = 540, T_W = 960, T_H = 64;
    setupCanvas(stage, S_W, S_H);
    setupCanvas(tl, T_W, T_H);

    function activeAt(time) {
      return live.filter(function (c) { return time >= c.start && time < c.end; });
    }
    function liveState(c, time) {
      return styleState(c, time);
    }
    function wrapLines(c2, text, maxWidth) {
      const lines = [];
      let cur = "";
      const chars = Array.from(String(text));
      for (let i = 0; i < chars.length; i++) {
        const next = cur + chars[i];
        if (cur && c2.measureText(next).width > maxWidth) {
          lines.push(cur);
          cur = chars[i];
        } else {
          cur = next;
        }
      }
      if (cur) lines.push(cur);
      return lines;
    }
    function roundRect(c2, x, y, w, h, r) {
      const rr = Math.min(r, w / 2, h / 2);
      c2.beginPath();
      c2.moveTo(x + rr, y);
      c2.lineTo(x + w - rr, y);
      c2.quadraticCurveTo(x + w, y, x + w, y + rr);
      c2.lineTo(x + w, y + h - rr);
      c2.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
      c2.lineTo(x + rr, y + h);
      c2.quadraticCurveTo(x, y + h, x, y + h - rr);
      c2.lineTo(x, y + rr);
      c2.quadraticCurveTo(x, y, x + rr, y);
      c2.closePath();
    }

    /* ---------- 背景：夜港 ---------- */
    function drawBackground(c2, phase) {
      const W = S_W, H = S_H, horizon = 336;
      let g = c2.createLinearGradient(0, 0, 0, horizon);
      g.addColorStop(0, "#050A1C");
      g.addColorStop(0.55, "#0B1026");
      g.addColorStop(1, "#1B2140");
      c2.fillStyle = g;
      c2.fillRect(0, 0, W, horizon);

      for (let i = 0; i < 64; i++) {
        const sx = (i * 149.3) % W;
        const sy = (i * 71.7) % (horizon - 140);
        const sr = 0.6 + (i % 3) * 0.4;
        const tw = 0.22 + 0.3 * Math.abs(Math.sin(phase * 0.7 + i * 1.7));
        c2.globalAlpha = tw;
        c2.fillStyle = "#FFF7E6";
        c2.beginPath();
        c2.arc(sx, sy, sr, 0, Math.PI * 2);
        c2.fill();
      }
      c2.globalAlpha = 1;

      const mx = 792, my = 104, halo = 1 + 0.06 * Math.sin(phase * 1.3);
      g = c2.createRadialGradient(mx, my, 4, mx, my, 120 * halo);
      g.addColorStop(0, "rgba(255,210,122,0.55)");
      g.addColorStop(0.45, "rgba(255,210,122,0.16)");
      g.addColorStop(1, "rgba(255,210,122,0)");
      c2.fillStyle = g;
      c2.beginPath();
      c2.arc(mx, my, 120 * halo, 0, Math.PI * 2);
      c2.fill();
      c2.fillStyle = "#FFE4A8";
      c2.beginPath();
      c2.arc(mx, my, 26, 0, Math.PI * 2);
      c2.fill();

      // 远岸剪影
      c2.fillStyle = "#101736";
      c2.beginPath();
      c2.moveTo(0, horizon);
      c2.lineTo(0, 292);
      c2.lineTo(96, 268);
      c2.lineTo(182, 292);
      c2.lineTo(252, 276);
      c2.lineTo(338, 302);
      c2.lineTo(430, 284);
      c2.lineTo(522, 304);
      c2.lineTo(640, 288);
      c2.lineTo(746, 300);
      c2.lineTo(852, 278);
      c2.lineTo(960, 296);
      c2.lineTo(960, horizon);
      c2.closePath();
      c2.fill();

      // 岸上灯火
      for (let i = 0; i < 14; i++) {
        const lx = 34 + ((i * 71) % 900);
        const ly = 288 + ((i * 13) % 34);
        const la = 0.5 + 0.4 * Math.abs(Math.sin(phase * 1.1 + i));
        c2.globalAlpha = la;
        c2.fillStyle = i % 3 === 0 ? "#FFD27A" : "#9AA6BF";
        c2.fillRect(lx, ly, 3, 3);
      }
      c2.globalAlpha = 1;

      // 水面
      g = c2.createLinearGradient(0, horizon, 0, H);
      g.addColorStop(0, "#12305A");
      g.addColorStop(0.5, "#0C1B3E");
      g.addColorStop(1, "#070C1F");
      c2.fillStyle = g;
      c2.fillRect(0, horizon, W, H - horizon);

      // 月光倒影
      for (let k = 0; k < 12; k++) {
        const ry = horizon + 8 + k * 16;
        const rw = 46 + k * 3 + 6 * Math.sin(phase * 1.4 + k);
        c2.globalAlpha = 0.12 - k * 0.006;
        c2.fillStyle = "#FFD27A";
        roundRect(c2, mx - rw / 2, ry, rw, 5, 2.5);
        c2.fill();
      }
      c2.globalAlpha = 1;

      // 波纹
      for (let row = 0; row < 8; row++) {
        const wy = horizon + 14 + row * 24;
        c2.strokeStyle = row % 2 === 0 ? "rgba(63,184,176,0.22)" : "rgba(154,166,191,0.14)";
        c2.lineWidth = 1.4;
        c2.beginPath();
        for (let x = 0; x <= W; x += 12) {
          const amp = 2 + row * 0.5;
          const y = wy + Math.sin(x * 0.018 + phase * 0.9 + row * 0.8) * amp;
          if (x === 0) c2.moveTo(x, y); else c2.lineTo(x, y);
        }
        c2.stroke();
      }

      // 雾带
      g = c2.createLinearGradient(0, 236, 0, 372);
      g.addColorStop(0, "rgba(154,166,191,0)");
      g.addColorStop(0.5, "rgba(154,166,191,0.13)");
      g.addColorStop(1, "rgba(154,166,191,0)");
      c2.fillStyle = g;
      c2.fillRect(0, 236, W, 136);

      // 渡轮剪影
      const bob = Math.sin(phase * 0.8) * 2.2;
      const bx = 604, by = 314 + bob;
      c2.fillStyle = "#0B1026";
      c2.beginPath();
      c2.moveTo(bx, by);
      c2.lineTo(bx + 214, by);
      c2.lineTo(bx + 192, by + 26);
      c2.lineTo(bx + 18, by + 26);
      c2.closePath();
      c2.fill();
      c2.fillStyle = "#141B3C";
      roundRect(c2, bx + 34, by - 30, 138, 30, 6);
      c2.fill();
      c2.fillStyle = "#FFD27A";
      for (let i = 0; i < 5; i++) {
        c2.globalAlpha = 0.55 + 0.35 * Math.abs(Math.sin(phase * 1.6 + i * 1.1));
        c2.fillRect(bx + 46 + i * 26, by - 22, 14, 12);
      }
      c2.globalAlpha = 1;
      c2.strokeStyle = "#9AA6BF";
      c2.lineWidth = 2;
      c2.beginPath();
      c2.moveTo(bx + 102, by - 30);
      c2.lineTo(bx + 102, by - 62);
      c2.stroke();
      // 船头提灯
      const glow = 1 + 0.12 * Math.sin(phase * 2.1);
      g = c2.createRadialGradient(bx + 188, by - 6, 2, bx + 188, by - 6, 54 * glow);
      g.addColorStop(0, "rgba(255,210,122,0.75)");
      g.addColorStop(0.5, "rgba(255,210,122,0.2)");
      g.addColorStop(1, "rgba(255,210,122,0)");
      c2.fillStyle = g;
      c2.beginPath();
      c2.arc(bx + 188, by - 6, 54 * glow, 0, Math.PI * 2);
      c2.fill();
      c2.fillStyle = "#FFD27A";
      c2.beginPath();
      c2.arc(bx + 188, by - 6, 5, 0, Math.PI * 2);
      c2.fill();

      // 码头木桩
      c2.fillStyle = "#0A0F24";
      for (let i = 0; i < 4; i++) {
        const px = 60 + i * 46;
        c2.fillRect(px, 348 + i * 6, 10, 70 - i * 8);
      }
      c2.fillRect(50, 352, 204, 8);

      // 底部压暗，保证字幕条对比度
      g = c2.createLinearGradient(0, H - 170, 0, H);
      g.addColorStop(0, "rgba(5,10,28,0)");
      g.addColorStop(1, "rgba(5,10,28,0.62)");
      c2.fillStyle = g;
      c2.fillRect(0, H - 170, W, 170);
    }

    /* ---------- 字幕条 ---------- */
    function drawNameplate(c2, st, s) {
      const x = s.x + s.offsetX, y = s.y, w = s.w, h = s.h;
      c2.globalAlpha = s.opacity;
      c2.fillStyle = hexToRgba(st.colors.bg, st.bgOpacity);
      roundRect(c2, x, y, w, h, st.radius);
      c2.fill();
      c2.fillStyle = st.colors.accent;
      roundRect(c2, x, y, 8, h, st.radius);
      c2.fill();
      const parts = String(s.text).split("｜");
      const main = parts[0] || "";
      const sub = parts[1] || "";
      c2.textAlign = "left";
      c2.textBaseline = "middle";
      c2.fillStyle = st.colors.fg;
      c2.font = "700 " + st.fontSize + "px " + FONT;
      c2.fillText(main, x + 30, sub ? y + h / 2 - 15 : y + h / 2);
      if (sub) {
        c2.fillStyle = st.colors.sub;
        c2.font = "400 " + st.subSize + "px " + FONT;
        c2.fillText(sub, x + 30, y + h / 2 + 18);
      }
      c2.globalAlpha = 1;
    }

    function drawQuote(c2, st, s) {
      const x = s.x, y = s.y, w = s.w, h = s.h;
      if (s.wipe <= 0) return;
      c2.save();
      c2.beginPath();
      c2.rect(x, y, w * s.wipe, h);
      c2.clip();
      c2.globalAlpha = s.opacity;
      c2.fillStyle = hexToRgba(st.colors.bg, st.bgOpacity);
      roundRect(c2, x, y, w, h, st.radius);
      c2.fill();
      c2.fillStyle = st.colors.accent;
      roundRect(c2, x, y, 10, h, st.radius);
      c2.fill();
      c2.textAlign = "left";
      c2.textBaseline = "alphabetic";
      c2.fillStyle = st.colors.mark;
      c2.font = "700 84px " + SERIF;
      c2.fillText("\u201C", x + 34, y + 84);
      c2.fillStyle = st.colors.fg;
      c2.font = "600 " + st.fontSize + "px " + FONT;
      const padX = 46, maxW = w - padX * 2 - 70;
      const lines = wrapLines(c2, s.text, maxW);
      const lineH = Math.round(st.fontSize * 1.45);
      const totalH = lines.length * lineH;
      let ty = y + h / 2 - totalH / 2 + lineH * 0.78;
      for (let i = 0; i < lines.length; i++) {
        c2.fillText(lines[i], x + padX + 70, ty);
        ty += lineH;
      }
      c2.globalAlpha = 1;
      c2.restore();
    }

    function drawDialogue(c2, st, s) {
      const x = s.x, y = s.y + s.offsetY, w = s.w, h = s.h;
      c2.globalAlpha = s.opacity;
      c2.fillStyle = hexToRgba(st.colors.bg, st.bgOpacity);
      roundRect(c2, x, y, w, h, st.radius);
      c2.fill();
      c2.fillStyle = hexToRgba(st.colors.accent, 0.35);
      roundRect(c2, x, y, w, h, st.radius);
      c2.lineWidth = 2;
      c2.strokeStyle = hexToRgba(st.colors.accent, 0.35);
      c2.stroke();
      c2.textBaseline = "middle";
      c2.textAlign = "left";
      c2.font = "700 20px " + FONT;
      const speakerW = c2.measureText(s.speaker).width;
      c2.fillStyle = st.colors.accent;
      c2.fillText(s.speaker, x + 34, y + h / 2);
      c2.fillStyle = st.colors.fg;
      c2.font = "600 24px " + FONT;
      const textX = x + 34 + speakerW + 14;
      const maxW = x + w - 30 - textX;
      const lines = wrapLines(c2, s.text, maxW);
      const lineH = 28;
      const shown = lines.slice(0, 2);
      let ty = y + h / 2 - ((shown.length - 1) * lineH) / 2;
      for (let i = 0; i < shown.length; i++) {
        c2.fillText(shown[i], textX, ty);
        ty += lineH;
      }
      c2.globalAlpha = 1;
    }

    function drawChapter(c2, st, s) {
      const cx = s.x + s.w / 2, cy = s.y + s.h / 2;
      c2.save();
      c2.translate(cx, cy);
      c2.scale(s.scale, s.scale);
      c2.globalAlpha = s.opacity;
      c2.fillStyle = hexToRgba(st.colors.bg, st.bgOpacity);
      roundRect(c2, -s.w / 2, -s.h / 2, s.w, s.h, st.radius);
      c2.fill();
      c2.fillStyle = st.colors.fg;
      c2.font = "700 " + st.fontSize + "px " + FONT;
      c2.textAlign = "center";
      c2.textBaseline = "middle";
      c2.fillText(s.text, 0, 1);
      c2.globalAlpha = 1;
      c2.restore();
    }

    function hexToRgba(hex, alpha) {
      const h = String(hex).replace("#", "");
      const n = parseInt(h.length === 3 ? h.split("").map(function (c) { return c + c; }).join("") : h, 16);
      return "rgba(" + ((n >> 16) & 255) + "," + ((n >> 8) & 255) + "," + (n & 255) + "," + alpha + ")";
    }

    function drawCaption(c2, c, time) {
      const st = STYLES.styles[c.style];
      const s = liveState(c, time);
      if (s.opacity <= 0 && s.wipe <= 0) return;
      if (c.style === "nameplate") drawNameplate(c2, st, s);
      else if (c.style === "quote") drawQuote(c2, st, s);
      else if (c.style === "dialogue") drawDialogue(c2, st, s);
      else if (c.style === "chapter") drawChapter(c2, st, s);
    }

    function drawStage(time) {
      if (!ctx) return;
      const phase = reduceMotion ? 0 : time;
      ctx.clearRect(0, 0, S_W, S_H);
      drawBackground(ctx, phase);
      const on = activeAt(time);
      for (let i = 0; i < on.length; i++) drawCaption(ctx, on[i], time);
    }

    function drawTimeline(time) {
      if (!tctx) return;
      tctx.clearRect(0, 0, T_W, T_H);
      tctx.fillStyle = "#070B1C";
      roundRect(tctx, 0, 0, T_W, T_H, 10);
      tctx.fill();
      const W = T_W, top = 16, bh = 32, dur = DURATION;
      const on = activeAt(time);
      for (let i = 0; i < live.length; i++) {
        const c = live[i];
        const x = (c.start / dur) * W;
        const w = Math.max(4, ((c.end - c.start) / dur) * W - 2);
        const isActive = time >= c.start && time < c.end;
        tctx.globalAlpha = isActive ? 1 : 0.78;
        tctx.fillStyle = STYLE_COLOR[c.style] || "#9AA6BF";
        roundRect(tctx, x + 1, top, w, bh, 6);
        tctx.fill();
        if (isActive) {
          tctx.globalAlpha = 1;
          tctx.strokeStyle = "#FFF7E6";
          tctx.lineWidth = 2;
          roundRect(tctx, x + 1, top, w, bh, 6);
          tctx.stroke();
        }
      }
      tctx.globalAlpha = 1;
      // 秒刻度
      tctx.fillStyle = "rgba(154,166,191,0.6)";
      for (let sec = 0; sec <= dur; sec += 5) {
        const tx = (sec / dur) * W;
        tctx.fillRect(Math.min(W - 1.5, tx), 54, 1.5, 6);
      }
      // 播放头
      const px = Math.min(W - 2, Math.max(1, (time / dur) * W));
      tctx.fillStyle = "#FFF7E6";
      tctx.fillRect(px - 1.5, 4, 3, T_H - 12);
      tctx.beginPath();
      tctx.moveTo(px - 7, 4);
      tctx.lineTo(px + 7, 4);
      tctx.lineTo(px, 14);
      tctx.closePath();
      tctx.fill();
    }

    /* ---------- DOM 引用 ---------- */
    const ui = {
      timeCurrent: el("time-current"),
      timeTotal: el("time-total"),
      btnHome: el("btn-home"), btnBack1: el("btn-back1"), btnBack01: el("btn-back01"),
      btnPause: el("btn-pause"), btnFwd01: el("btn-fwd01"), btnFwd1: el("btn-fwd1"),
      btnEnd: el("btn-end"), btnReplay: el("btn-replay"),
      jumpInput: el("jump-input"), btnJump: el("btn-jump"),
      btnPng: el("btn-png"), btnWebm: el("btn-webm"), exportNote: el("export-note"),
      statusNow: el("status-now"), statusIds: el("status-ids"),
      enterProgress: el("enter-progress"), enterValue: el("enter-value"),
      exitProgress: el("exit-progress"), exitValue: el("exit-value"),
      listCount: el("list-count"), filterStyle: el("filter-style"), filterSpeaker: el("filter-speaker"),
      list: el("caption-list"),
      editorEmpty: el("editor-empty"), editorBody: el("editor-body"),
      editorText: el("editor-text"), editorMeta: el("editor-meta"),
      editorWarn: el("editor-warn"), btnRevert: el("btn-revert")
    };

    let lastStatus = "";
    const rows = {};
    let shownIds = [];

    function buildList() {
      if (!ui.list) return;
      const fs = ui.filterStyle ? ui.filterStyle.value : "all";
      const sp = ui.filterSpeaker ? ui.filterSpeaker.value : "all";
      ui.list.innerHTML = "";
      shownIds = [];
      for (let i = 0; i < live.length; i++) {
        const c = live[i];
        if (fs !== "all" && c.style !== fs) continue;
        if (sp !== "all" && c.speaker !== sp) continue;
        shownIds.push(c.id);
        const li = document.createElement("li");
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "caption-row";
        btn.setAttribute("data-id", c.id);
        const meta = document.createElement("span");
        meta.className = "row-meta";
        const timeSpan = document.createElement("span");
        timeSpan.textContent = formatTime(c.start) + " – " + formatTime(c.end);
        const tag = document.createElement("span");
        tag.className = "tag-style tag-" + c.style;
        tag.textContent = STYLES.styles[c.style].label;
        const spk = document.createElement("span");
        spk.textContent = c.speaker;
        meta.appendChild(timeSpan);
        meta.appendChild(tag);
        meta.appendChild(spk);
        const textSpan = document.createElement("span");
        textSpan.className = "row-text";
        textSpan.textContent = c.text;
        const warn = document.createElement("span");
        warn.className = "row-warn";
        warn.hidden = true;
        btn.appendChild(meta);
        btn.appendChild(textSpan);
        btn.appendChild(warn);
        li.appendChild(btn);
        ui.list.appendChild(li);
        rows[c.id] = { btn: btn, text: textSpan, warn: warn };
        btn.addEventListener("click", (function (cap) {
          return function () {
            pause();
            selectedId = cap.id;
            syncEditor();
            setTime(cap.start, true);
          };
        })(c));
      }
      if (ui.listCount) ui.listCount.textContent = shownIds.length + " / " + live.length + " 条";
      for (let i = 0; i < live.length; i++) refreshRowWarn(live[i]);
      syncEditor();
      updateHighlights(activeAt(t).map(function (c) { return c.id; }));
    }

    function refreshRowWarn(c) {
      const r = rows[c.id];
      if (!r) return;
      const info = overflowInfo(c.text, c.style);
      r.text.textContent = c.text;
      r.warn.hidden = !info.overflow;
      r.warn.textContent = info.overflow ? "超长 +" + info.excess + " 字（上限 " + info.limit + "）" : "";
      r.btn.classList.toggle("is-over", info.overflow);
    }

    function syncEditor() {
      if (!ui.editorBody) return;
      if (!selectedId) {
        ui.editorEmpty.hidden = false;
        ui.editorBody.hidden = true;
        return;
      }
      const c = live.filter(function (x) { return x.id === selectedId; })[0];
      if (!c) { selectedId = null; syncEditor(); return; }
      ui.editorEmpty.hidden = true;
      ui.editorBody.hidden = false;
      if (ui.editorText.value !== c.text) ui.editorText.value = c.text;
      const info = overflowInfo(c.text, c.style);
      ui.editorMeta.textContent = STYLES.styles[c.style].label + " · " + c.id + " · 字数 " + info.count + " / 上限 " + info.limit;
      ui.editorWarn.hidden = !info.overflow;
      ui.editorWarn.textContent = info.overflow ? "超长警告：当前 " + info.count + " 字，超过" + STYLES.styles[c.style].label + "上限 " + info.limit + " 字（超出 " + info.excess + " 字），建议删减。" : "";
    }

    function updateHighlights(activeIds) {
      for (const id in rows) {
        const r = rows[id];
        r.btn.classList.toggle("is-active", activeIds.indexOf(id) !== -1);
        r.btn.classList.toggle("is-selected", id === selectedId);
      }
    }

    function updateUI() {
      if (ui.timeCurrent) ui.timeCurrent.textContent = formatTime(t);
      if (ui.timeTotal) ui.timeTotal.textContent = formatTime(DURATION);
      if (ui.jumpInput && document.activeElement !== ui.jumpInput) ui.jumpInput.value = (Math.round(t * 10) / 10).toFixed(1);
      const on = activeAt(t);
      const ids = on.map(function (c) { return c.id; });
      const status = on.length === 0
        ? "当前：空档（无字幕）"
        : "当前：" + on.map(function (c) { return c.id + " " + STYLES.styles[c.style].label + " · " + c.speaker + "「" + c.text + "」"; }).join("；");
      if (ui.statusNow && status !== lastStatus) { ui.statusNow.textContent = status; lastStatus = status; }
      if (ui.statusIds) ui.statusIds.textContent = "激活字幕：" + (ids.length ? ids.join("、") : "无");
      const primary = on.length ? liveState(on[on.length - 1], t) : null;
      const ep = primary ? Math.round(primary.enterEased * 100) : 0;
      const xp = primary ? Math.round(primary.exitEased * 100) : 0;
      if (ui.enterProgress) ui.enterProgress.value = ep;
      if (ui.enterValue) ui.enterValue.textContent = ep + "%";
      if (ui.exitProgress) ui.exitProgress.value = xp;
      if (ui.exitValue) ui.exitValue.textContent = xp + "%";
      if (tl) {
        tl.setAttribute("aria-valuenow", String(Math.round(t * 10) / 10));
        tl.setAttribute("aria-valuetext", formatTime(t) + (ids.length ? " · " + ids.join("、") : " · 空档"));
      }
      if (stage) {
        stage.setAttribute("aria-label", "夜港背景与字幕条预览：" + (on.length ? on.map(function (c) { return STYLES.styles[c.style].label + " " + c.text; }).join("；") : "空档，无字幕") + "，时间 " + formatTime(t));
      }
      updateHighlights(ids);
    }

    function render() {
      drawStage(t);
      drawTimeline(t);
      updateUI();
    }

    function setTime(v, keepPlaying) {
      t = clamp(Number(v) || 0, 0, DURATION);
      if (!keepPlaying) { /* 保留播放状态由调用方决定 */ }
      render();
    }

    function pause() {
      playing = false;
      if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
      if (ui.btnPause) {
        ui.btnPause.textContent = "▶ 播放";
        ui.btnPause.setAttribute("aria-pressed", "false");
      }
    }

    function play() {
      if (playing) return;
      if (t >= DURATION) t = 0;
      playing = true;
      lastTs = 0;
      if (ui.btnPause) {
        ui.btnPause.textContent = "❚❚ 暂停";
        ui.btnPause.setAttribute("aria-pressed", "true");
      }
      rafId = requestAnimationFrame(tick);
    }

    function togglePlay() { if (playing) pause(); else play(); }

    function tick(ts) {
      if (!playing) return;
      if (!lastTs) lastTs = ts;
      let dt = (ts - lastTs) / 1000;
      lastTs = ts;
      if (!(dt > 0)) dt = 0;
      if (dt > 0.25) dt = 0.25;
      t = clamp(t + dt, 0, DURATION);
      render();
      if (t >= DURATION) {
        pause();
        if (recording) stopRecording();
        return;
      }
      rafId = requestAnimationFrame(tick);
    }

    /* ---------- 时间轴交互 ---------- */
    function timeFromPointer(e) {
      const rect = tl.getBoundingClientRect();
      const ratio = clamp((e.clientX - rect.left) / rect.width, 0, 1);
      return ratio * DURATION;
    }
    let dragging = false;
    if (tl) {
      tl.addEventListener("pointerdown", function (e) {
        dragging = true;
        if (tl.setPointerCapture) { try { tl.setPointerCapture(e.pointerId); } catch (err) { /* 忽略捕获失败 */ } }
        pause();
        setTime(timeFromPointer(e));
      });
      tl.addEventListener("pointermove", function (e) {
        if (!dragging) return;
        setTime(timeFromPointer(e));
      });
      const endDrag = function (e) {
        if (!dragging) return;
        dragging = false;
        if (tl.releasePointerCapture) { try { tl.releasePointerCapture(e.pointerId); } catch (err) { /* 忽略释放失败 */ } }
      };
      tl.addEventListener("pointerup", endDrag);
      tl.addEventListener("pointercancel", endDrag);
    }

    /* ---------- 按钮 ---------- */
    function bind(id, fn) { const b = el(id); if (b) b.addEventListener("click", fn); }
    bind("btn-home", function () { pause(); setTime(0); });
    bind("btn-back1", function () { pause(); setTime(t - 1); });
    bind("btn-back01", function () { pause(); setTime(t - 0.1); });
    bind("btn-pause", togglePlay);
    bind("btn-fwd01", function () { pause(); setTime(t + 0.1); });
    bind("btn-fwd1", function () { pause(); setTime(t + 1); });
    bind("btn-end", function () { pause(); setTime(DURATION); });
    bind("btn-replay", function () { pause(); setTime(0); play(); });
    bind("btn-jump", function () {
      if (!ui.jumpInput) return;
      const v = parseFloat(ui.jumpInput.value);
      if (!isNaN(v)) { pause(); setTime(v); }
    });
    if (ui.jumpInput) {
      ui.jumpInput.addEventListener("keydown", function (e) {
        if (e.key === "Enter") { e.preventDefault(); const v = parseFloat(ui.jumpInput.value); if (!isNaN(v)) { pause(); setTime(v); ui.jumpInput.blur(); } }
      });
    }

    /* ---------- 筛选 / 编辑 ---------- */
    if (ui.filterStyle) ui.filterStyle.addEventListener("change", buildList);
    if (ui.filterSpeaker) ui.filterSpeaker.addEventListener("change", buildList);
    if (ui.editorText) {
      ui.editorText.addEventListener("input", function () {
        if (!selectedId) return;
        const c = live.filter(function (x) { return x.id === selectedId; })[0];
        if (!c) return;
        c.text = ui.editorText.value;
        refreshRowWarn(c);
        syncEditor();
        render();
      });
    }
    if (ui.btnRevert) {
      ui.btnRevert.addEventListener("click", function () {
        if (!selectedId) return;
        const c = live.filter(function (x) { return x.id === selectedId; })[0];
        if (!c) return;
        c.text = original[selectedId].text;
        refreshRowWarn(c);
        syncEditor();
        render();
      });
    }

    /* ---------- 键盘 ---------- */
    document.addEventListener("keydown", function (e) {
      const tgt = e.target;
      const tag = tgt && tgt.tagName ? tgt.tagName.toUpperCase() : "";
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || (tgt && tgt.isContentEditable)) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === " " || e.code === "Space") { e.preventDefault(); togglePlay(); }
      else if (e.key === "ArrowLeft") { e.preventDefault(); pause(); setTime(t - (e.shiftKey ? 1 : 0.1)); }
      else if (e.key === "ArrowRight") { e.preventDefault(); pause(); setTime(t + (e.shiftKey ? 1 : 0.1)); }
      else if (e.key === "Home") { e.preventDefault(); pause(); setTime(0); }
      else if (e.key === "End") { e.preventDefault(); pause(); setTime(DURATION); }
      else if (e.key === "r" || e.key === "R") { e.preventDefault(); pause(); setTime(0); play(); }
    });

    /* ---------- 导出 ---------- */
    function download(name, url) {
      const a = document.createElement("a");
      a.href = url;
      a.download = name;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    }
    if (ui.btnPng) {
      ui.btnPng.addEventListener("click", function () {
        try {
          const url = stage.toDataURL("image/png");
          download("wugang-ep7-" + formatTime(t).replace(/[:.]/g, "-") + ".png", url);
          if (ui.exportNote) ui.exportNote.textContent = "已导出当前帧 PNG：" + formatTime(t) + "（文件名含时间码）。";
        } catch (err) {
          if (ui.exportNote) ui.exportNote.textContent = "PNG 导出失败：" + (err && err.message ? err.message : "浏览器不支持 Canvas 导出") + "。";
        }
      });
    }

    let recorder = null;
    function stopRecording() {
      recording = false;
      if (recorder && recorder.state !== "inactive") {
        try { recorder.stop(); } catch (err) { /* 忽略停止异常 */ }
      }
    }
    function webmSupported() {
      return typeof MediaRecorder !== "undefined" && typeof stage.captureStream === "function" &&
        (MediaRecorder.isTypeSupported ? MediaRecorder.isTypeSupported("video/webm") : true);
    }
    if (ui.btnWebm) {
      if (!webmSupported()) {
        ui.btnWebm.disabled = true;
        if (ui.exportNote) ui.exportNote.textContent = "当前浏览器不支持 canvas.captureStream 或 MediaRecorder，WebM 录制已停用；PNG 导出仍可用。";
      } else {
        ui.btnWebm.addEventListener("click", function () {
          if (recording) { stopRecording(); return; }
          try {
            const stream = stage.captureStream(30);
            const chunks = [];
            recorder = new MediaRecorder(stream, { mimeType: "video/webm" });
            recorder.ondataavailable = function (ev) { if (ev.data && ev.data.size > 0) chunks.push(ev.data); };
            recorder.onstop = function () {
              const blob = new Blob(chunks, { type: "video/webm" });
              const url = URL.createObjectURL(blob);
              download("wugang-ep7-captions.webm", url);
              setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
              if (ui.exportNote) ui.exportNote.textContent = "WebM 录制完成，已开始下载 wugang-ep7-captions.webm。";
              ui.btnWebm.textContent = "录制 WebM";
            };
            recorder.start();
            recording = true;
            ui.btnWebm.textContent = "停止录制";
            pause();
            setTime(0);
            play();
            if (ui.exportNote) ui.exportNote.textContent = "正在从头录制 70 秒 WebM（实时速度），录完自动停止并下载。";
          } catch (err) {
            recording = false;
            if (ui.exportNote) ui.exportNote.textContent = "WebM 录制失败：" + (err && err.message ? err.message : "浏览器拒绝") + "。";
          }
        });
      }
    }

    /* ---------- 启动 ---------- */
    const params = new URLSearchParams(window.location.search);
    const tParam = parseFloat(params.get("t"));
    if (!isNaN(tParam)) t = clamp(tParam, 0, DURATION);
    buildList();
    render();

    if (typeof window.__captionbar === "undefined") {
      window.__captionbar = {
        getTime: function () { return t; },
        setTime: function (v) { pause(); setTime(v); },
        live: live,
        render: render
      };
    }
  })();
}
