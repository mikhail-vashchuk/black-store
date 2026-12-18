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

  /* латунний дзвоник над дверима магазину: два удари язичка, негармонічні обертони */
  function strike(t, f, vol) {
    [[1, 1, 1.6], [2.32, .42, 1.1], [4.25, .2, .7], [6.63, .09, .45]].forEach(function (p) {
      var o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'sine'; o.frequency.value = f * p[0] * (1 + (Math.random() - .5) * .003);
      env(g, t, 0.004, vol * p[1], p[2]); o.connect(g); g.connect(master); o.start(t); o.stop(t + p[2] + .05);
    });
    var n = noise(t, .03), hp = ctx.createBiquadFilter(), g2 = ctx.createGain();
    hp.type = 'highpass'; hp.frequency.value = 3000; env(g2, t, .001, vol * .25, .025);
    n.connect(hp); hp.connect(g2); g2.connect(master);
  }
  function bell() { if (!ok()) return; var t = ctx.currentTime + .01; strike(t, 1480, .32); strike(t + .17, 1395, .24); strike(t + .42, 1452, .1); }

  /* кіт стрибає: короткий «вжух» */
  function whoosh() {
    if (!ok()) return; var t = ctx.currentTime + .01, n = noise(t, .6), bp = ctx.createBiquadFilter(), g = ctx.createGain();
    bp.type = 'bandpass'; bp.Q.value = 1.4; bp.frequency.setValueAtTime(380, t); bp.frequency.exponentialRampToValueAtTime(2400, t + .32); bp.frequency.exponentialRampToValueAtTime(900, t + .55);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(.16, t + .18); g.gain.exponentialRampToValueAtTime(0.0001, t + .58);
    n.connect(bp); bp.connect(g); g.connect(master);
  }
  /* м'яке приземлення лапами */
  function pop() {
    if (!ok()) return; var t = ctx.currentTime + .005, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(170, t); o.frequency.exponentialRampToValueAtTime(55, t + .14);
    env(g, t, .006, .35, .16); o.connect(g); g.connect(master); o.start(t); o.stop(t + .2);
  }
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
  /* іскорка: дві тихі ноти, коли кіт вітається */
  function sparkle() {
    if (!ok()) return; var t = ctx.currentTime + .02;
    [[1318.5, 0], [1975.5, .09], [2637, .18]].forEach(function (n) {
      var o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'triangle'; o.frequency.value = n[0];
      env(g, t + n[1], .01, .07, .5); o.connect(g); g.connect(master); o.start(t + n[1]); o.stop(t + n[1] + .6);
    });
  }
  /* ледь чутне клацання кнопок */
  function tick() {
    if (!ok()) return; var t = ctx.currentTime + .002, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'square'; o.frequency.value = 2200; env(g, t, .001, .035, .03); o.connect(g); g.connect(master); o.start(t); o.stop(t + .04);
  }

  /* шурхіт атласної стрічки */
  function swish() {
    if (!ok()) return; var t = ctx.currentTime + .005, n = noise(t, .28), bp = ctx.createBiquadFilter(), g = ctx.createGain();
    bp.type = 'bandpass'; bp.Q.value = .8; bp.frequency.setValueAtTime(4200, t); bp.frequency.exponentialRampToValueAtTime(1800, t + .24);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(.14, t + .04); g.gain.exponentialRampToValueAtTime(0.0001, t + .26);
    n.connect(bp); bp.connect(g); g.connect(master);
  }
  /* кришка коробки знімається з тихим «пуф», як у коробки з-під телефона */
  function lid() {
    if (!ok()) return; var t = ctx.currentTime + .005, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(420, t); o.frequency.exponentialRampToValueAtTime(140, t + .12);
    env(g, t, .004, .22, .14); o.connect(g); g.connect(master); o.start(t); o.stop(t + .2);
    var n = noise(t, .12), lp = ctx.createBiquadFilter(), g2 = ctx.createGain(); lp.type = 'lowpass'; lp.frequency.value = 900;
    env(g2, t, .003, .12, .1); n.connect(lp); lp.connect(g2); g2.connect(master);
  }
  /* конфеті: дрібне іскристе потріскування */
  function crackle() {
    if (!ok()) return; var t0 = ctx.currentTime + .01;
    for (var i = 0; i < 26; i++) {
      var t = t0 + Math.pow(Math.random(), 1.6) * .7, n = noise(t, .02), hp = ctx.createBiquadFilter(), g = ctx.createGain();
      hp.type = 'bandpass'; hp.frequency.value = 3000 + Math.random() * 5000; hp.Q.value = 3;
      env(g, t, .001, .05 + Math.random() * .05, .018); n.connect(hp); hp.connect(g); g.connect(master);
    }
  }
  /* вхід: тихий щиглик вивіски і м'яка низька хвиля повітря — стримано, без мультяшності */
  function enter() {
    if (!ok()) return; var t = ctx.currentTime + .01;
    var n = noise(t, .03), hp = ctx.createBiquadFilter(), g = ctx.createGain();
    hp.type = 'highpass'; hp.frequency.value = 2500; env(g, t, .001, .12, .025); n.connect(hp); hp.connect(g); g.connect(master);
    var o = ctx.createOscillator(), g2 = ctx.createGain(); o.type = 'sine';
    o.frequency.setValueAtTime(62, t + .02); o.frequency.exponentialRampToValueAtTime(44, t + .7);
    g2.gain.setValueAtTime(0.0001, t + .02); g2.gain.exponentialRampToValueAtTime(.42, t + .12); g2.gain.exponentialRampToValueAtTime(0.0001, t + .8);
    o.connect(g2); g2.connect(master); o.start(t + .02); o.stop(t + .85);
    var n2 = noise(t + .02, .7), bp = ctx.createBiquadFilter(), g3 = ctx.createGain();
    bp.type = 'bandpass'; bp.Q.value = .7; bp.frequency.setValueAtTime(500, t + .02); bp.frequency.exponentialRampToValueAtTime(3200, t + .5);
    g3.gain.setValueAtTime(0.0001, t + .02); g3.gain.exponentialRampToValueAtTime(.08, t + .3); g3.gain.exponentialRampToValueAtTime(0.0001, t + .7);
    n2.connect(bp); bp.connect(g3); g3.connect(master);
  }
  /* вмикаємо світло у вітрині: клац вимикача, дзенькіт ламп, що загоряються, і тихе гудіння */
  function lights() {
    if (!ok()) return; var t = ctx.currentTime + .01;
    [0, .035].forEach(function (d, i) {                                 // клац-клац механічного вимикача
      var n = noise(t + d, .025), bp = ctx.createBiquadFilter(), g = ctx.createGain();
      bp.type = 'bandpass'; bp.frequency.value = i ? 1800 : 3400; bp.Q.value = 1.2; env(g, t + d, .001, i ? .16 : .24, .022);
      n.connect(bp); bp.connect(g); g.connect(master);
    });
    var o0 = ctx.createOscillator(), g0 = ctx.createGain(); o0.type = 'sine'; o0.frequency.value = 95;
    env(g0, t, .002, .18, .06); o0.connect(g0); g0.connect(master); o0.start(t); o0.stop(t + .1);
    [.07, .16, .27].forEach(function (d, i) {                           // лампи загоряються з мерехтінням
      var o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sine'; o.frequency.value = 2600 + i * 420;
      env(g, t + d, .002, .035, .09); o.connect(g); g.connect(master); o.start(t + d); o.stop(t + d + .14);
    });
    var h = ctx.createOscillator(), h2 = ctx.createOscillator(), gh = ctx.createGain(), lp = ctx.createBiquadFilter();
    h.type = 'sawtooth'; h.frequency.value = 100; h2.type = 'sine'; h2.frequency.value = 50; lp.type = 'lowpass'; lp.frequency.value = 420;
    gh.gain.setValueAtTime(0.0001, t + .08); gh.gain.exponentialRampToValueAtTime(.05, t + .3); gh.gain.exponentialRampToValueAtTime(0.0001, t + 1.1);
    h.connect(lp); h2.connect(lp); lp.connect(gh); gh.connect(master); h.start(t + .08); h2.start(t + .08); h.stop(t + 1.15); h2.stop(t + 1.15);
  }
  window.BSSound = {
    bell: bell, whoosh: whoosh, pop: pop, purr: purr, sparkle: sparkle, tick: tick, swish: swish, lid: lid, crackle: crackle, enter: enter, lights: lights,
    unlock: function () { if (on) ac(); },
    isOn: function () { return on; },
    set: function (v) { on = !!v; try { localStorage.setItem('bs-sound', on ? 'on' : 'off'); } catch (e) { } if (on) ac(); else if (ctx) ctx.suspend(); }
  };
})();
