/* 齿轮小邮差 — WebAudio 程序合成音效（原创，零外部音频素材） */
(function () {
  let ctx = null;
  let master = null;
  let muted = false;
  try { muted = localStorage.getItem("gear-postman-muted") === "1"; } catch (e) {}

  function ensure() {
    if (ctx) return ctx;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try {
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.22;
      master.connect(ctx.destination);
    } catch (e) { ctx = null; }
    return ctx;
  }

  function unlock() {
    const c = ensure();
    if (c && c.state === "suspended") c.resume().catch(function () {});
  }

  function tone(freq, dur, type, vol, slideTo, delay) {
    const c = ensure();
    if (!c || muted) return;
    const t0 = c.currentTime + (delay || 0);
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = type || "square";
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol || 0.3, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g); g.connect(master);
    osc.start(t0); osc.stop(t0 + dur + 0.03);
  }

  function noise(dur, vol, delay) {
    const c = ensure();
    if (!c || muted) return;
    const len = Math.max(1, Math.floor(c.sampleRate * dur));
    const buf = c.createBuffer(1, len, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = c.createBufferSource(); src.buffer = buf;
    const g = c.createGain(); g.gain.value = vol || 0.2;
    src.connect(g); g.connect(master);
    src.start(c.currentTime + (delay || 0));
  }

  const SFX = {
    ui: function () { tone(660, 0.06, "square", 0.18); },
    jump: function () { tone(330, 0.14, "square", 0.24, 660); },
    doubleJump: function () { tone(520, 0.16, "triangle", 0.28, 980); },
    dash: function () { noise(0.12, 0.22); tone(240, 0.14, "sawtooth", 0.18, 90); },
    gear: function () { tone(880, 0.07, "square", 0.22); tone(1320, 0.09, "square", 0.2, null, 0.06); },
    stomp: function () { tone(180, 0.12, "square", 0.28, 70); noise(0.08, 0.18); },
    kill: function () { tone(260, 0.2, "sawtooth", 0.22, 60); },
    hurt: function () { tone(420, 0.28, "sawtooth", 0.3, 70); noise(0.18, 0.2); },
    checkpoint: function () { [523, 659, 784].forEach(function (f, i) { tone(f, 0.16, "triangle", 0.28, null, i * 0.09); }); },
    bossHit: function () { tone(140, 0.22, "square", 0.32, 50); noise(0.12, 0.25); tone(900, 0.08, "square", 0.18, 300, 0.02); },
    bossShot: function () { tone(300, 0.12, "sawtooth", 0.16, 140); },
    bossDown: function () { [392, 330, 262, 196].forEach(function (f, i) { tone(f, 0.25, "sawtooth", 0.26, f * 0.6, i * 0.14); }); noise(0.5, 0.18, 0.3); },
    win: function () { [523, 659, 784, 1047].forEach(function (f, i) { tone(f, 0.22, "triangle", 0.3, null, i * 0.12); }); },
    unlock: function () { tone(784, 0.12, "triangle", 0.25); tone(1175, 0.2, "triangle", 0.25, null, 0.1); }
  };

  window.GPAudio = {
    unlock: unlock,
    play: function (name) { const fn = SFX[name]; if (fn) { try { fn(); } catch (e) {} } },
    toggleMute: function () {
      muted = !muted;
      try { localStorage.setItem("gear-postman-muted", muted ? "1" : "0"); } catch (e) {}
      return muted;
    },
    isMuted: function () { return muted; }
  };
})();
