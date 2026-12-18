/* BLACK STORE — звуки сайту. Усе синтезовано в браузері (Web Audio), без файлів.
   Звук вмикається лише після першого дотику людини; перемикач — у шапці. */
(function () {
  var ctx = null, master = null, noiseBuf = null;
  var on = true;
  try { on = localStorage.getItem('bs-sound') !== 'off'; } catch (e) { }

  function ac() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return ctx; }
    var A = window.AudioContext || window.webkitAudioContext; if (!A) return null;
    ctx = new A();
    master = ctx.createGain(); master.gain.value = 0.55;
    var comp = ctx.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 3;
    master.connect(comp); comp.connect(ctx.destination);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    var d = noiseBuf.getChannelData(0); for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return ctx;
  }
  function ok() { return on && ac(); }
  function env(g, t, a, peak, dec) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + dec); }
  function noise(t, dur) { var s = ctx.createBufferSource(); s.buffer = noiseBuf; s.start(t, Math.random()); s.stop(t + dur); return s; }

  /* муркотіння: низький шум, пульсація ~24 Гц */
  function purr(dur) {
    if (!ok()) return; dur = dur || 1.6;
    var t = ctx.currentTime + .01, n = noise(t, dur + .1), lp = ctx.createBiquadFilter(), am = ctx.createGain(), g = ctx.createGain();
    lp.type = 'lowpass'; lp.frequency.value = 260;
    var lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = 24; lg.gain.value = .5; am.gain.value = .5;
    lfo.connect(lg); lg.connect(am.gain); lfo.start(t); lfo.stop(t + dur + .1);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(.5, t + .25); g.gain.setValueAtTime(.5, t + dur - .4); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    n.connect(lp); lp.connect(am); am.connect(g); g.connect(master);
  }
  /* ледь чутне клацання кнопок */
  function tick() {
    if (!ok()) return; var t = ctx.currentTime + .002, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'square'; o.frequency.value = 2200; env(g, t, .001, .035, .03); o.connect(g); g.connect(master); o.start(t); o.stop(t + .04);
  }


  window.BSSound = {
    purr: purr, tick: tick,
    unlock: function () { if (on) ac(); },
    isOn: function () { return on; },
    set: function (v) { on = !!v; try { localStorage.setItem('bs-sound', on ? 'on' : 'off'); } catch (e) { } if (on) ac(); else if (ctx) ctx.suspend(); }
  };
})();
