/* BLACK STORE — вхід у магазин.
   Намальована вулиця ввечері: вивіска, вітрина з полицями, двері з дзвоником.
   Людина натискає «Зайти» → дзвоник, двері відчиняються (або, коли зачинено, — котячі дверцята),
   кіт вистрибує назустріч, вітається і стрибає на свою полицю біля підбору. Раз за сесію. */
(function () {
  var A = window.BSApp; if (!A) return;
  var html = document.documentElement;
  if (!html.classList.contains('intro')) return;
  var R = A.R, t = function (k, v) { return R.t(k, v); }, esc = R.esc;
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var winter = html.classList.contains('winter');
  var open = A.isOpen();
  var SND = window.BSSound;

  /* ---------- малюнок ---------- */
  var TINTS = ['#C8622C', '#33456A', '#DAD6CF', '#C7B08E', '#2B2B2E', '#5E7A63', '#CFCFCB', '#8E8A86'];
  function phone(x, y, c, i) {
    return '<g class="ph" style="--d:' + (i * 0.05).toFixed(2) + 's"><rect x="' + x + '" y="' + y + '" width="17" height="33" rx="4" fill="' + c + '"/>' +
      '<rect x="' + (x + 2.5) + '" y="' + (y + 2.5) + '" width="6.5" height="6.5" rx="2" fill="#000" opacity=".35"/>' +
      '<rect x="' + (x + 1) + '" y="' + (y + 1) + '" width="2" height="31" rx="1" fill="#fff" opacity=".18"/></g>';
  }
  function shelf(y, i) {
    return '<g class="shelf" style="--d:' + (0.9 + i * 0.22).toFixed(2) + 's"><rect x="80" y="' + y + '" width="270" height="6" rx="1.5" fill="url(#oak)"/>' +
      '<rect class="led" x="86" y="' + (y + 6) + '" width="258" height="2" rx="1" fill="#FFF4DC"/>' +
      '<rect class="ledglow" x="80" y="' + (y + 7) + '" width="270" height="34" fill="url(#ledfall)"/></g>';
  }
  function bulbs() {
    var out = '', n = 23;
    for (var i = 0; i < n; i++) {
      var k = i / (n - 1), x = 54 + k * 492, y = 64 + Math.sin(k * Math.PI * 3) * 7 + Math.sin(k * Math.PI) * 6;
      out += '<circle class="bulb b' + (i % 3) + '" cx="' + x.toFixed(1) + '" cy="' + (y + 3).toFixed(1) + '" r="3.1"/>';
    }
    var d = 'M54 67'; for (var j = 1; j <= 60; j++) { var kk = j / 60; d += ' L' + (54 + kk * 492).toFixed(1) + ' ' + (64 + Math.sin(kk * Math.PI * 3) * 7 + Math.sin(kk * Math.PI) * 6).toFixed(1); }
    return '<g class="garland"><path d="' + d + '" fill="none" stroke="#2a2a2a" stroke-width="1"/>' + out + '</g>';
  }
  function windowCat() {
    /* кіт на нижній полиці: жовті очі, нашийник, у сезон — ковпак */
    return '<g class="wcat" transform="translate(262 344)">' +
      '<path d="M2 54c-4-15 1-27 8-32l-2-13 8 7c2.6-.9 5.6-.9 8 0l8-7-2 13c7 5 12 17 8 32z" fill="#050506"/>' +
      '<path d="M38 52c9 1 13-4 11.5-11" fill="none" stroke="#050506" stroke-width="4.4" stroke-linecap="round" class="wtail"/>' +
      '<path d="M10 37c5 2.8 11 2.8 16.5 0" stroke="#FFCC00" stroke-width="2.4" fill="none" stroke-linecap="round"/><rect x="16.2" y="38.6" width="4" height="5" rx=".8" fill="#fff"/>' +
      '<g class="weyes"><ellipse cx="13.3" cy="27.5" rx="2.4" ry="2.6" fill="#FFCC00"/><ellipse cx="22.7" cy="27.5" rx="2.4" ry="2.6" fill="#FFCC00"/>' +
      '<rect x="12.8" y="25.6" width="1" height="3.8" rx=".5" fill="#050506"/><rect x="22.2" y="25.6" width="1" height="3.8" rx=".5" fill="#050506"/></g>' +
      '<g class="whatx"><path d="M7.5 15.5c3-7 11-11.5 19-8 4 1.8 7.6 6 9.4 3.6" fill="#9e1020"/><path d="M6.5 16.5c6-2.6 15-2.6 21.5.6" stroke="#F3EFE7" stroke-width="4.2" stroke-linecap="round" fill="none"/><circle cx="37" cy="10.6" r="3" fill="#F3EFE7"/></g>' +
      '</g>';
  }
  function scene() {
    var phs = '', p = 0;
    [[102, 0], [124, 1], [146, 2], [186, 3], [208, 4], [270, 0], [292, 2], [314, 1]].forEach(function (a) { phs += phone(a[0], 203, TINTS[a[1]], p++); });
    [[102, 3], [124, 4], [164, 6], [186, 5], [242, 1], [264, 0], [314, 7]].forEach(function (a) { phs += phone(a[0], 273, TINTS[a[1]], p++); });
    var snowCaps = '<g class="wint"><path d="M38 41c10-6 22-3 30-5 12-3 18 2 30 0s20-4 32-1 22 2 34-1 20 1 32 0 22-3 34 0 20 2 32-1 22 1 34 0 20-3 32 0 22 2 34-1 20 1 32 0 18-2 30 1 14 1 22 5l0 4H38z" fill="#F4F6FA"/>' +
      '<path d="M66 423c8-4 18-3 26-4 14-1 24 2 38 0s26-3 40-1 26 2 40 0 26-2 40 0 24 1 34 0 14 2 22 5v4H66z" fill="#F4F6FA"/>' +
      '<path d="M0 470c40-6 70-2 110-5 50-4 80 3 130 0s90-5 140-1 80 4 120 0 70-3 100 1v55H0z" fill="#E9EDF3" opacity=".9"/></g>';
    return '<svg class="sc-svg" viewBox="' + (innerWidth < 700 ? '50 26 494 478' : '0 16 600 504') + '" preserveAspectRatio="xMidYMax meet" aria-hidden="true">' +
      '<defs>' +
      '<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#090b12"/><stop offset="1" stop-color="#16131a"/></linearGradient>' +
      '<linearGradient id="oak" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#DDBA8E"/><stop offset="1" stop-color="#A77C50"/></linearGradient>' +
      '<linearGradient id="ledfall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFE9BE" stop-opacity=".5"/><stop offset="1" stop-color="#FFE9BE" stop-opacity="0"/></linearGradient>' +
      '<radialGradient id="warm" cx=".5" cy=".42" r=".75"><stop offset="0" stop-color="#5a4a36"/><stop offset="1" stop-color="#1c1814"/></radialGradient>' +
      '<radialGradient id="inside" cx=".5" cy=".55" r=".7"><stop offset="0" stop-color="#FFF1D2"/><stop offset=".55" stop-color="#F3C77E"/><stop offset="1" stop-color="#7a5a32"/></radialGradient>' +
      '<radialGradient id="lamp" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#FFE7B0" stop-opacity=".55"/><stop offset="1" stop-color="#FFE7B0" stop-opacity="0"/></radialGradient>' +
      '<linearGradient id="spill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFDFA6" stop-opacity=".42"/><stop offset="1" stop-color="#FFDFA6" stop-opacity="0"/></linearGradient>' +
      '<linearGradient id="glass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".0"/><stop offset=".48" stop-color="#fff" stop-opacity=".07"/><stop offset=".52" stop-color="#fff" stop-opacity=".0"/></linearGradient>' +
      '<linearGradient id="doorg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a2620"/><stop offset="1" stop-color="#14120f"/></linearGradient>' +
      '<pattern id="brick" width="40" height="18" patternUnits="userSpaceOnUse"><path d="M0 17.5h40M20 0v9M0 9h40M0 0v9" stroke="#fff" stroke-opacity=".045" fill="none"/></pattern>' +
      '</defs>' +
      '<rect width="600" height="520" fill="url(#sky)"/>' +
      /* ліхтар праворуч */
      '<g class="lampg"><circle cx="572" cy="132" r="90" fill="url(#lamp)" class="lamp-halo"/><rect x="569" y="138" width="5" height="332" fill="#0e0e10"/><path d="M558 126h28l-5 12h-18z" fill="#1c1c1f"/><rect x="562" y="137" width="20" height="4" rx="2" fill="#FFE7B0"/></g>' +
      /* фасад */
      '<rect x="30" y="40" width="520" height="400" fill="#1b1a1d"/><rect x="30" y="40" width="520" height="400" fill="url(#brick)"/><rect x="26" y="38" width="528" height="12" fill="#26242a"/>' +
      /* вивіска */
      '<g class="sign"><rect class="sign-frame" x="190" y="86" width="220" height="50" fill="none" stroke="#F4F4F1" stroke-width="2" pathLength="1"/>' +
      '<text class="sign-t" x="300" y="118.5" text-anchor="middle" fill="#F4F4F1" font-family="Montserrat Variable,Montserrat,sans-serif" font-size="17" font-weight="500" letter-spacing="6.4" textLength="188" lengthAdjust="spacing">BLACK STORE</text>' +
      '<g class="sign-sub"><path d="M318 151.5h22" stroke="#97968F" stroke-width="1"/><text x="410" y="154.5" text-anchor="end" fill="#97968F" font-family="Montserrat Variable,Montserrat,sans-serif" font-size="8" letter-spacing="3" textLength="62" lengthAdjust="spacing">SERVICE</text></g></g>' +
      bulbs() +
      /* вітрина */
      '<g class="win"><rect x="66" y="172" width="298" height="252" rx="4" fill="#100f0e" stroke="#2c2c30" stroke-width="5"/>' +
      '<g class="lit"><rect x="68.5" y="174.5" width="293" height="247" fill="url(#warm)"/>' + shelf(236, 0) + shelf(306, 1) + shelf(398, 2) + phs + windowCat() + '</g>' +
      '<rect x="68.5" y="174.5" width="293" height="247" fill="url(#glass)"/><path d="M120 176l-48 70M150 176l-78 112" stroke="#fff" stroke-opacity=".05" stroke-width="7"/></g>' +
      /* двері */
      '<g class="doorway"><rect x="398" y="198" width="124" height="226" fill="#0b0a09"/><rect class="inside" x="400" y="200" width="120" height="222" fill="url(#inside)"/>' +
      '<g class="door"><rect x="400" y="200" width="120" height="222" fill="url(#doorg)" stroke="#2c2c30" stroke-width="5"/><rect x="412" y="212" width="96" height="150" rx="2" fill="#2e2820" opacity=".9"/><rect x="412" y="212" width="96" height="150" fill="url(#glass)"/>' +
      '<rect x="412" y="290" width="4" height="34" rx="2" fill="#C69C6E"/>' +
      '<g class="plate"><path d="M440 226l20-12 20 12" fill="none" stroke="#9a968c" stroke-width="1"/><rect x="430" y="226" width="60" height="22" rx="3" class="plate-bg"/>' +
      '<text x="460" y="241" text-anchor="middle" font-family="Montserrat Variable,Montserrat,sans-serif" font-size="9.5" font-weight="700" letter-spacing="1" class="plate-t">' + (open ? 'OPEN' : 'CLOSED') + '</text></g>' +
      '<g class="flap"><rect x="438" y="378" width="44" height="34" rx="9" fill="#0e0d0b" stroke="#3a352c" stroke-width="2"/><rect class="flap-door" x="441" y="381" width="38" height="28" rx="7" fill="#26221c"/></g></g>' +
      '<g class="dbell"><path d="M460 200v8" stroke="#9a968c" stroke-width="1"/><path d="M453 220c0-7 3-12 7-12s7 5 7 12z" fill="#C9A55A"/><circle cx="460" cy="221.5" r="1.8" fill="#8a6a2a"/></g>' +
      '<rect x="436" y="176" width="48" height="16" rx="2" fill="#F4F4F1"/><text x="460" y="188" text-anchor="middle" font-family="Montserrat Variable,Montserrat,sans-serif" font-size="11" font-weight="700" fill="#111">47</text></g>' +
      /* тротуар і світло з вітрини */
      '<rect x="0" y="440" width="600" height="80" fill="#121115"/><rect x="0" y="440" width="600" height="2" fill="#1f1d22"/>' +
      '<path class="spill" d="M66 442h298l70 78H0z" fill="url(#spill)"/><path class="rays" d="M400 442h120l70 78H330z" fill="url(#spill)"/>' +
      '<rect x="392" y="424" width="136" height="16" fill="#1d1b20"/>' +
      snowCaps + '</svg>';
  }

  /* ---------- розмітка ---------- */
  var st = open ? t('status_open') : t(A.hour() < 10 ? 'status_before' : 'status_after');
  var ov = document.createElement('div');
  ov.id = 'intro'; ov.className = 'intro-ov' + (open ? ' is-open' : ' is-closed');
  ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-labelledby', 'introH');
  ov.innerHTML =
    '<div class="in-top"><button type="button" class="in-skip" data-in="skip">' + t('intro_skip') + '</button>' +
    '<button type="button" class="in-snd" data-in="snd" aria-pressed="' + SND.isOn() + '" aria-label="' + esc(t('sound_label')) + '"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path class="w1" d="M15.5 9.2a4 4 0 0 1 0 5.6"/><path class="w2" d="M18.3 6.6a7.6 7.6 0 0 1 0 10.8"/><path class="x" d="M16 9.5l5 5M21 9.5l-5 5"/></svg></button></div>' +
    '<div class="in-stage"><div class="in-scene">' + scene() + '</div><canvas class="in-snow" aria-hidden="true"></canvas></div>' +
    '<div class="in-copy"><p class="in-place">' + t('intro_place') + '</p><h1 id="introH">' + t('intro_title') + '</h1><p class="in-lead">' + t('intro_lead') + '</p>' +
    '<button type="button" class="in-go" data-in="go"><span>' + t('intro_enter') + '</span><i aria-hidden="true"></i></button>' +
    '<p class="in-st"><b class="dot"></b>' + esc(st) + '</p></div>' +
    '<div class="in-hello" aria-live="polite"><p></p><button type="button" class="in-cont" data-in="cont">' + t('intro_continue') + '</button></div>';
  document.body.appendChild(ov);
  /* сцена займає рівно вільне місце над текстом — на будь-якій висоті екрана */
  function fit() {
    var cp = ov.querySelector('.in-copy'), top = 56;
    var h = Math.max(170, Math.min(innerHeight * 0.64, 660, innerHeight - cp.offsetHeight - top - 8));
    ov.style.setProperty('--sceneH', Math.round(h) + 'px');
  }
  fit(); addEventListener('resize', fit);
  var go = ov.querySelector('.in-go');
  var kbd = false; addEventListener('keydown', function (e) { if (e.key === 'Tab' || e.key === 'Enter') kbd = true; });
  requestAnimationFrame(function () { ov.classList.add('on'); go.focus({ preventScroll: true }); });

  /* ---------- сніг ---------- */
  var snowStop = function () { };
  if (winter) (function () {
    var cv = ov.querySelector('.in-snow'), x = cv.getContext('2d'), W = 0, H = 0, dpr = Math.min(2, devicePixelRatio || 1), fl = [], raf = 0, last = 0;
    function size() { var r = cv.getBoundingClientRect(); W = r.width; H = r.height; cv.width = W * dpr; cv.height = H * dpr; x.setTransform(dpr, 0, 0, dpr, 0, 0); }
    size(); addEventListener('resize', size);
    var N = Math.round(Math.min(150, W * H / 5200));
    for (var i = 0; i < N; i++) fl.push({ x: Math.random() * W, y: Math.random() * H, r: .6 + Math.pow(Math.random(), 2) * 2.4, v: 12 + Math.random() * 26, s: Math.random() * 6.28, a: .35 + Math.random() * .55 });
    function fr(now) {
      raf = requestAnimationFrame(fr); var dt = last ? Math.min(.05, (now - last) / 1000) : .016; last = now;
      x.clearRect(0, 0, W, H);
      for (var i = 0; i < fl.length; i++) {
        var f = fl[i]; f.y += f.v * dt * (0.5 + f.r * .35); f.s += dt * .8; f.x += Math.sin(f.s) * dt * 9;
        if (f.y > H + 4) { f.y = -4; f.x = Math.random() * W; }
        x.globalAlpha = f.a; x.beginPath(); x.arc(f.x, f.y, f.r, 0, 6.283); x.fillStyle = '#fff'; x.fill();
      }
    }
    raf = requestAnimationFrame(fr);
    snowStop = function () { cancelAnimationFrame(raf); removeEventListener('resize', size); };
  })();

  /* ---------- вхід ---------- */
  var state = 'idle', timers = [], flyEl = null;
  function later(ms, fn) { timers.push(setTimeout(fn, ms)); }
  function rectOf(el) { return el.getBoundingClientRect(); }

  function enter() {
    if (state !== 'idle') return; state = 'enter';
    SND.unlock();
    ov.classList.add('go');
    SND.bell();
    var target = ov.querySelector(open ? '.doorway' : '.flap');
    var tr = rectOf(target), sr = rectOf(ov.querySelector('.in-scene'));
    /* камера наближається до дверей */
    var ox = ((tr.left + tr.width / 2 - sr.left) / sr.width * 100).toFixed(1), oy = ((tr.top + tr.height * (open ? .55 : .5) - sr.top) / sr.height * 100).toFixed(1);
    var scn = ov.querySelector('.in-scene'); scn.style.transformOrigin = ox + '% ' + oy + '%';
    later(520, function () { ov.classList.add('push'); });
    /* кіт вистрибує з дверей назустріч */
    later(1050, function () {
      var d = rectOf(target);
      leap(d.left + d.width / 2, d.top + d.height * .8);
    });
  }
  function leap(fx, fy) {
    var vw = innerWidth, vh = innerHeight;
    var size = Math.round(Math.min(vw * .86, vh * .56, 520));
    var ex = vw / 2, ey = Math.min(vh * .74, vh - 120);           // де стануть лапи
    var G = A.Cat.G;
    flyEl = document.createElement('div'); flyEl.className = 'in-cat';
    flyEl.style.width = flyEl.style.height = size + 'px';
    flyEl.style.left = (ex - size * G.x) + 'px'; flyEl.style.top = (ey - size * G.y) + 'px';
    ov.appendChild(flyEl);
    var live = A.Cat.borrow(flyEl, size);
    if (!live) { var im = new Image(); im.src = A.catPng; im.className = 'in-cat-img'; flyEl.appendChild(im); }
    var k0 = 0.16, sx = fx - ex, sy = fy - ey;
    flyEl.animate([
      { transform: 'translate(' + sx + 'px,' + sy + 'px) scale(' + k0 + ')', opacity: 0, offset: 0 },
      { opacity: 1, offset: .12 },
      { transform: 'translate(' + (sx * .45) + 'px,' + (sy * .45 - vh * .22) + 'px) scale(.62)', offset: .55 },
      { transform: 'translate(0,0) scale(1.06,.9)', offset: .88 },
      { transform: 'translate(0,0) scale(1)', opacity: 1, offset: 1 }
    ], { duration: 820, easing: 'cubic-bezier(.3,.6,.3,1)', fill: 'both' });
    flyEl.style.transformOrigin = (G.x * 100) + '% ' + (G.y * 100) + '%';
    SND.whoosh();
    later(720, function () {
      SND.pop(); ov.classList.add('landed');
      A.Cat.greet();
      later(420, function () { SND.purr(1.8); });
      later(900, hello);
    });
  }
  function hello() {
    if (state !== 'enter') return; state = 'hello';
    var b = ov.querySelector('.in-hello'), p = b.querySelector('p');
    p.innerHTML = t('cat_hello', { name: '<b>' + esc(t('cat_name')) + '</b>' });
    var r = rectOf(flyEl);
    b.style.top = Math.max(70, r.top + r.height * 0.02) + 'px';
    ov.classList.add('hello'); SND.sparkle();
    if (kbd) setTimeout(function () { try { b.querySelector('.in-cont').focus({ preventScroll: true }); } catch (e) { } }, 300);
    later(/[?&]introhold/.test(location.search) ? 1e9 : 6500, finish);
  }
  /* кіт стрибає на полицю біля підбору, вулиця розчиняється */
  function finish() {
    if (state === 'done') return; var was = state; state = 'done';
    timers.forEach(clearTimeout);
    window.scrollTo(0, 0);
    html.classList.remove('intro');
    ov.classList.add('out');
    var box = document.querySelector('#app .cat-box');
    if (flyEl && box && was !== 'idle') {
      var a = rectOf(flyEl), b = rectOf(box);
      var s = b.width / a.width;
      flyEl.getAnimations().forEach(function (an) { an.commitStyles && an.commitStyles(); an.cancel(); });
      flyEl.style.transformOrigin = '0 0';
      var anim = flyEl.animate([
        { transform: 'translate(0,0) scale(1)' },
        { transform: 'translate(' + ((b.left - a.left) * .5) + 'px,' + ((b.top - a.top) * .5 - 90) + 'px) scale(' + ((1 + s) / 2) + ')', offset: .5 },
        { transform: 'translate(' + (b.left - a.left) + 'px,' + (b.top - a.top) + 'px) scale(' + s + ')' }
      ], { duration: 760, easing: 'cubic-bezier(.45,.05,.25,1)', fill: 'forwards' });
      SND.whoosh();
      anim.onfinish = function () { A.Cat.giveBack(true); SND.pop(); close(); };
    } else { A.Cat.giveBack(false); later(10, close); setTimeout(close, 450); }
  }
  function close() {
    if (!ov.parentNode) return;
    html.classList.remove('intro');
    setTimeout(function () { snowStop(); if (ov.parentNode) ov.parentNode.removeChild(ov); }, 520);
    ov.classList.add('gone');
    try { sessionStorage.setItem('bs-intro', '1'); } catch (e) { }
    var f = document.getElementById('fBudget'); if (f) try { f.focus({ preventScroll: true }); } catch (e) { }
  }

  ov.addEventListener('click', function (e) {
    var b = e.target.closest('[data-in]');
    if (b && b.dataset.in === 'snd') { var v = !SND.isOn(); SND.set(v); b.setAttribute('aria-pressed', v); A.syncSound && A.syncSound(); return; }
    if (b && b.dataset.in === 'skip') { if (state === 'idle') { state = 'done'; A.Cat.giveBack(false); close(); } else finish(); return; }
    if (b && b.dataset.in === 'go') return enter();
    if (b && b.dataset.in === 'cont') return finish();
    if (state === 'idle' && e.target.closest('.in-stage')) return enter();
    if (state === 'hello') return finish();
  });
  document.addEventListener('keydown', function (e) {
    if (!ov.parentNode) return;
    if (e.key === 'Escape') { if (state === 'idle') { state = 'done'; A.Cat.giveBack(false); close(); } else finish(); }
  });
})();
