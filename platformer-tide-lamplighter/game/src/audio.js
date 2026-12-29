/* 潮汐提灯人 — WebAudio 程序合成音效（原创，零外部音频素材）
 * 全部声音由振荡器 + 滤波噪声实时合成：没有 .mp3 / .wav / .ogg 文件，也不发起任何网络请求。
 * 对外接口：window.TLAudio = { unlock(), play(name), toggleMute(), isMuted() }。
 */
(function () {
  "use strict";
  var ctx = null, master = null, noiseBuf = null;
  var muted = false;
  try { muted = localStorage.getItem("tide-lamplighter-muted") === "1"; } catch (e) {}

  function ensure() {
    if (ctx) return ctx;
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try {
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.2;
      master.connect(ctx.destination);
    } catch (e) { ctx = null; }
    return ctx;
  }
  function unlock() {
    var c = ensure();
    if (c && c.state === "suspended") { try { c.resume().catch(function () {}); } catch (e) {} }
  }
  // 单音：正弦/三角/方波，带可选滑音与低通
  function blip(freq, dur, wave, vol, slideTo, delay, cutoff) {
    var c = ensure();
    if (!c || muted) return;
    var t0 = c.currentTime + (delay || 0);
    var osc = c.createOscillator(), g = c.createGain();
    osc.type = wave || "sine";
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(24, slideTo), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(vol || 0.25, t0 + 0.014);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    if (cutoff) {
      var f = c.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = cutoff;
      osc.connect(f); f.connect(g);
    } else osc.connect(g);
    g.connect(master);
    osc.start(t0); osc.stop(t0 + dur + 0.04);
  }
  // 海浪噪声：共享的一段白噪声缓冲 + 带通 + 慢衰减
  function surf(dur, vol, delay, freq, q) {
    var c = ensure();
    if (!c || muted) return;
    if (!noiseBuf) {
      var len = Math.floor(c.sampleRate * 1.2);
      noiseBuf = c.createBuffer(1, len, c.sampleRate);
      var d = noiseBuf.getChannelData(0);
      for (var i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    }
    var t0 = c.currentTime + (delay || 0);
    var src = c.createBufferSource(); src.buffer = noiseBuf; src.loop = true;
    var f = c.createBiquadFilter(); f.type = "bandpass"; f.frequency.value = freq || 700; f.Q.value = q || 0.8;
    var g = c.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(vol || 0.2, t0 + Math.min(0.05, dur * 0.25));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(f); f.connect(g); g.connect(master);
    src.start(t0); src.stop(t0 + dur + 0.05);
  }

  var SFX = {
    ui: function () { blip(740, 0.05, "triangle", 0.16, 980); },
    jump: function () { blip(280, 0.15, "triangle", 0.26, 620); surf(0.05, 0.06, 0, 1800, 1.2); },
    glide: function () { surf(0.42, 0.16, 0, 1200, 0.6); blip(520, 0.3, "sine", 0.1, 700, 0, 1400); },
    shell: function () { blip(988, 0.07, "sine", 0.22, 1319); blip(1319, 0.12, "sine", 0.2, 1568, 0.055); },
    jar: function () { blip(392, 0.1, "triangle", 0.26, 523); blip(523, 0.14, "triangle", 0.24, 784, 0.08); surf(0.12, 0.08, 0.02, 2400, 1.5); },
    stomp: function () { blip(150, 0.13, "square", 0.26, 62); surf(0.09, 0.16, 0, 420, 0.9); },
    hurt: function () { blip(360, 0.3, "sawtooth", 0.26, 58, 0, 900); surf(0.34, 0.24, 0, 520, 0.5); },
    checkpoint: function () { [440, 554, 659, 880].forEach(function (f, i) { blip(f, 0.17, "sine", 0.26, null, i * 0.085); }); surf(0.3, 0.08, 0.05, 900, 0.7); },
    crumble: function () { surf(0.22, 0.26, 0, 300, 0.7); blip(110, 0.16, "square", 0.2, 48); },
    surge: function () { surf(1.1, 0.34, 0, 420, 0.45); blip(98, 0.9, "sawtooth", 0.2, 196, 0, 520); blip(147, 0.9, "triangle", 0.16, 294, 0.12, 700); },
    win: function () { [523, 659, 784, 1047, 1319].forEach(function (f, i) { blip(f, 0.24, "triangle", 0.28, null, i * 0.105); }); surf(0.8, 0.1, 0.05, 1000, 0.6); },
    unlock: function () { blip(659, 0.1, "sine", 0.2); blip(988, 0.16, "sine", 0.2, null, 0.09); }
  };

  window.TLAudio = {
    unlock: unlock,
    play: function (name) { var fn = SFX[name]; if (fn) { try { fn(); } catch (e) {} } },
    toggleMute: function () {
      muted = !muted;
      try { localStorage.setItem("tide-lamplighter-muted", muted ? "1" : "0"); } catch (e) {}
      return muted;
    },
    isMuted: function () { return muted; }
  };
})();
