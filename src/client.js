(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var D = JSON.parse($('#d').textContent);
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = window.matchMedia && matchMedia('(hover: hover) and (pointer: fine)').matches;
  function store(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } }
  function sstore(k, v) { try { if (v === undefined) return sessionStorage.getItem(k); sessionStorage.setItem(k, v); } catch (e) { return null; } }

  function kyiv() {
    var o = {};
    try { new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Kyiv', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hour12: false }).formatToParts(new Date()).forEach(function (p) { o[p.type] = p.value; }); }
    catch (e) { var d = new Date(); o = { year: d.getFullYear(), month: ('0' + (d.getMonth() + 1)).slice(-2), day: ('0' + d.getDate()).slice(-2), hour: d.getHours() }; }
    return { ymd: o.year + '-' + o.month + '-' + o.day, hour: parseInt(o.hour, 10) % 24 };
  }
  function isOpen() { var h = kyiv().hour; return h >= 10 && h < 19; }

  var qs = new URLSearchParams(location.search).get('lang');
  var S = {
    lang: (qs && D.i18n[qs]) ? qs : (D.i18n[store('bs-lang')] ? store('bs-lang') : 'uk'),
    list: { filter: 'all', q: '', sort: 'new', color: null }, repair: {}, finder: { wants: {} }, route: D.page
  };
  var R;
  function dn(s) { var a = s.split('-'); return Date.UTC(+a[0], +a[1] - 1, +a[2]) / 864e5; }
  function recentSold() { var t = kyiv().ymd; return D.units.filter(function (u) { return u.sold && u.sold_date && dn(t) - dn(u.sold_date) <= 14; }); }
  function mk() {
    R = BS.make({
      lang: S.lang, rate: D.rate.usd_uah, rateDefault: D.rate.usd_uah, rateLabels: { uk: D.rate.label_uk, ru: D.rate.label_ru, en: D.rate.label_en },
      today: kyiv().ymd, fresh_days: D.fresh_days, i18n: D.i18n, units: D.units, sold: recentSold(), repair: D.repair, syncedAt: D.synced_at,
      mode: D.mode, base: D.base, siteUrl: D.siteUrl, warrantyDays: D.warranty_days, catPng: D.catPng, shots: D.shots
    });
    return R;
  }
  mk();

  /* ---------- Маршрут ---------- */
  function hashRoute() {
    var h = location.hash, m = /^#\/iphone\/([\w-]+)/.exec(h);
    if (m) return { type: 'product', slug: m[1] };
    if (D.mode === 'demo') return { type: 'home', anchor: (/^#\/?([a-z]+)$/.exec(h) || [])[1] };
    return null;
  }
  function render(opts) {
    opts = opts || {};
    mk();
    var r = S.route, html;
    if (r.type === 'product') {
      var u = R.bySlug(r.slug);
      if (!u) { S.route = { type: 'home' }; return render(opts); }
      html = R.product(u); document.title = R.seo(u).title;
    } else { html = R.home({ list: S.list, repair: S.repair, finder: S.finder }); document.title = R.t('meta_title'); }
    var go = function () {
      $('#app').innerHTML = html;
      enhance();
      if (opts.scroll === 'top') window.scrollTo(0, 0);
      else if (opts.anchor) { var a = document.getElementById(opts.anchor); if (a) a.scrollIntoView(); }
      else if (opts.y != null) window.scrollTo(0, opts.y);
      Cat.relayout(opts.vt ? 'hop' : 'snap');
      spy(); syncSound(); heroSnow();
    };
    if (opts.vt && document.startViewTransition && !reduce) document.startViewTransition(go); else go();
    document.documentElement.lang = S.lang;
    var md = $('meta[name="description"]'); if (md && r.type === 'home') md.setAttribute('content', R.t('meta_description'));
  }

  function syncSound() { if (!window.BSSound) return; $$('#sndBtn, [data-snd]').forEach(function (b) { b.setAttribute('aria-pressed', BSSound.isOn()); }); }

  /* ---------- Сніг у першому екрані (взимку), лише поки його видно ---------- */
  var heroSnow = (function () {
    var cv = null, x = null, fl = [], raf = 0, on = false, W = 0, H = 0, last = 0, io3 = null;
    function size() { if (!cv) return; var r = cv.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1); W = r.width; H = r.height; cv.width = W * dpr; cv.height = H * dpr; x.setTransform(dpr, 0, 0, dpr, 0, 0); }
    function fr(now) {
      if (!on) return; raf = requestAnimationFrame(fr); var dt = last ? Math.min(.05, (now - last) / 1000) : .016; last = now;
      x.clearRect(0, 0, W, H); x.fillStyle = document.documentElement.dataset.theme === 'light' ? '#c9c4bb' : '#fff';
      for (var i = 0; i < fl.length; i++) { var f = fl[i]; f.y += f.v * dt; f.s += dt * .7; f.x += Math.sin(f.s) * dt * 7; if (f.y > H + 4) { f.y = -4; f.x = Math.random() * W; } x.globalAlpha = f.a; x.beginPath(); x.arc(f.x, f.y, f.r, 0, 6.283); x.fill(); }
    }
    return function () {
      if (!document.documentElement.classList.contains('winter') || reduce) return;
      var c = $('#app .hero-snow'); if (!c || c === cv) return;
      cv = c; x = cv.getContext('2d'); size(); fl = [];
      for (var i = 0; i < Math.round(Math.min(70, W * H / 9000)); i++) fl.push({ x: Math.random() * W, y: Math.random() * H, r: .5 + Math.pow(Math.random(), 2) * 1.8, v: 8 + Math.random() * 16, s: Math.random() * 6, a: .18 + Math.random() * .4 });
      if (io3) io3.disconnect();
      io3 = new IntersectionObserver(function (es) { var v = es[0].isIntersecting; if (v && !on) { on = true; last = 0; raf = requestAnimationFrame(fr); } else if (!v) { on = false; cancelAnimationFrame(raf); } });
      io3.observe(cv); addEventListener('resize', size);
    };
  })();

  /* ---------- Розділи: де я зараз ---------- */
  var spyIO = null, spyCur = '';
  function spy() {
    if (spyIO) spyIO.disconnect();
    var secs = $$('#main > section[id]'); if (!secs.length || !('IntersectionObserver' in window)) return;
    var vis = {};
    spyIO = new IntersectionObserver(function (es) {
      es.forEach(function (e) { vis[e.target.id] = e.isIntersecting; });
      var cur = ''; secs.forEach(function (sct) { if (vis[sct.id] && !cur) cur = sct.id; });
      if (!cur || cur === spyCur) return; spyCur = cur;
      $$('[data-chap]').forEach(function (a) { if (a.dataset.chap === cur) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
      var bar = $('.chaps-in'), act = bar && bar.querySelector('[aria-current]');
      if (bar && act && bar.scrollWidth > bar.clientWidth) bar.scrollTo({ left: act.offsetLeft - (bar.clientWidth - act.offsetWidth) / 2, behavior: reduce ? 'auto' : 'smooth' });
    }, { rootMargin: '-42% 0px -52% 0px' });
    spyCur = ''; secs.forEach(function (sct) { spyIO.observe(sct); });
  }

  /* ---------- Оживлення після рендера ---------- */
  var io = ('IntersectionObserver' in window) ? new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (!e.isIntersecting) return; io.unobserve(e.target); land(e.target); });
  }, { threshold: .2, rootMargin: '0px 0px -8% 0px' }) : null;
  function setBat(el, pct) { var f = el.querySelector('.fill'); if (f) f.setAttribute('width', Math.max(0, 13.6 * pct / 100).toFixed(2)); var b = el.querySelector('b'); if (b) b.textContent = Math.round(pct) + '%'; }
  function animBat(el, delay) {
    var to = +el.dataset.b; setBat(el, 0);
    setTimeout(function () {
      var t0 = performance.now();
      (function step(now) { var k = Math.max(0, Math.min(1, (now - t0) / 700)); setBat(el, to * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(step); })(t0);
    }, delay);
  }
  function land(ex) { ex.classList.add('landed'); $$('.bat', ex).forEach(function (b) { animBat(b, 380); }); }
  var seen = {};
  function enhance() {
    var root = $('#app');
    $$('.ex', root).forEach(function (ex, i) {
      var key = (ex.closest('[id]') || {}).id + ':' + i;
      if (reduce || !io || seen[key]) { ex.classList.add('landed', 'instant'); return; }
      seen[key] = 1; ex.classList.add('pre'); io.observe(ex);
    });
    $$('.ex', root).forEach(tilt);
    logo(); status(); rail(); scrollTilt();
    applyTheme(document.documentElement.dataset.theme);
  }
  function tilt(ex) {
    var max = +ex.dataset.tilt || 6, stage = $('.ex-stage', ex);
    if (!stage || reduce) return;
    if (fine) {
      ex.addEventListener('pointermove', function (e) {
        var r = ex.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
        stage.style.setProperty('--ry', (x * max * 2).toFixed(2) + 'deg'); stage.style.setProperty('--rx', (-y * max * 1.6).toFixed(2) + 'deg');
        stage.style.setProperty('--gx', ((x + .5) * 100).toFixed(1) + '%'); stage.style.setProperty('--gy', ((y + .5) * 100).toFixed(1) + '%');
        ex.classList.add('hot');
      });
      ex.addEventListener('pointerleave', function () { stage.style.removeProperty('--ry'); stage.style.removeProperty('--rx'); ex.classList.remove('hot'); });
    } else {
      ex.addEventListener('touchstart', function () { ex.classList.add('press'); }, { passive: true });
      ex.addEventListener('touchend', function () { ex.classList.remove('press'); }, { passive: true });
      ex.addEventListener('touchcancel', function () { ex.classList.remove('press'); }, { passive: true });
    }
  }
  var stBound = false;
  function scrollTilt() {
    if (reduce || fine || stBound) return; stBound = true; var tk = false;
    window.addEventListener('scroll', function () {
      if (tk) return; tk = true;
      requestAnimationFrame(function () {
        tk = false;
        $$('.ex-hero .ex-stage, .ex-page .ex-stage').forEach(function (st) {
          var r = st.getBoundingClientRect(); if (r.bottom < -50 || r.top > innerHeight + 50) return;
          st.style.setProperty('--rx', (Math.max(-.6, Math.min(.6, (r.top + r.height / 2) / innerHeight - .5)) * -9).toFixed(2) + 'deg');
        });
      });
    }, { passive: true });
  }
  function logo() {
    var l = $('#logo'); if (!l || reduce) return;
    if (sstore('bs-logo')) return; sstore('bs-logo', '1'); l.classList.add('draw');
  }
  function status() {
    var el = $('#status'); if (!el) return; var h = kyiv().hour, open = h >= 10 && h < 19;
    el.classList.toggle('open', open);
    var st = $('.store'); if (st) st.classList.toggle('open', open);
    $('span', el).textContent = R.t(open ? 'status_open' : (h < 10 ? 'status_before' : 'status_after'));
  }
  var railRaf = null;
  function rail() {
    var r = $('#rail'); if (!r || reduce) return;
    cancelAnimationFrame(railRaf);
    var paused = false, last = 0, pos = r.scrollLeft, dir = 1, idle = 0;
    var stop = function () { paused = true; clearTimeout(idle); idle = setTimeout(function () { paused = false; pos = r.scrollLeft; }, 4000); };
    ['pointerdown', 'wheel', 'touchstart', 'focusin'].forEach(function (ev) { r.addEventListener(ev, stop, { passive: true }); });
    r.addEventListener('mouseenter', function () { paused = true; });
    r.addEventListener('mouseleave', function () { paused = false; pos = r.scrollLeft; });
    (function step(now) {
      var dt = last ? Math.min(50, now - last) : 16; last = now;
      if (!paused && document.visibilityState === 'visible') {
        var max = r.scrollWidth - r.clientWidth;
        if (max > 4) { pos += dir * dt * .018; if (pos >= max) { pos = max; dir = -1; } else if (pos <= 0) { pos = 0; dir = 1; } r.scrollLeft = pos; }
      }
      railRaf = requestAnimationFrame(step);
    })(0);
  }
  function applyTheme(th) {
    th = th === 'light' ? 'light' : 'dark';
    document.documentElement.dataset.theme = th;
    var b = $('#themeBtn'); if (b) b.setAttribute('aria-label', R.t(th === 'light' ? 'theme_to_dark' : 'theme_to_light'));
    var mc = $('meta[name="theme-color"]'); if (mc) mc.setAttribute('content', th === 'light' ? '#F2F2F0' : '#000000');
    Cat.theme(th);
  }

  /* ---------- Листи: повідомлення, відео ---------- */
  var lastFocus = null;
  function openSheet(html, label) {
    lastFocus = document.activeElement;
    $('#sheetBody').innerHTML = html;
    var w = $('#sheetWrap'); w.classList.add('open'); w.setAttribute('aria-hidden', 'false');
    $('#sheet').setAttribute('aria-label', label || ''); $('.x', w).setAttribute('aria-label', R.t('close'));
    document.body.style.overflow = 'hidden';
    setTimeout(function () { $('#sheet').focus({ preventScroll: true }); }, 30);
  }
  function closeSheet() {
    var w = $('#sheetWrap'); if (!w.classList.contains('open')) return;
    w.classList.remove('open'); w.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = ''; $('#sheet').style.transform = '';
    setTimeout(function () { if (!w.classList.contains('open')) $('#sheetBody').innerHTML = ''; }, 400);
    if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
  }
  function openWant(slug, fromFinder) {
    var u = R.bySlug(slug); if (!u) return;
    Cat.react();
    var text = R.wantText(u) + (fromFinder && S.finder.trade ? ' ' + R.t('msg_trade', { model: S.finder.trade }) : '');
    var tm = new Intl.DateTimeFormat('uk-UA', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Kyiv' }).format(new Date());
    var words = text.replace(/(\d) (GB|грн)/g, '$1\u00a0$2').split(' ').map(function (w) { return '<span class="w">' + R.esc(w) + '</span>'; }).join(' ');
    openSheet('<div class="msg"><h2>' + R.T('msg_ready') + '</h2><div class="chat"><div class="bubble">' + words + '<time>' + tm + '</time></div></div>' +
      '<a class="btn" id="msgGo" href="' + R.esc(R.tgLink(text)) + '" target="_blank" rel="noopener">' + R.T('msg_open_tg') + '</a>' +
      '<a class="alt" href="https://ig.me/m/black_store_mk" target="_blank" rel="noopener">' + R.T('msg_or_ig') + '</a></div>', R.t('msg_ready'));
    var ws = $$('#sheetBody .w'), go = $('#msgGo');
    if (reduce) { ws.forEach(function (w) { w.classList.add('on'); }); go.classList.add('on'); return; }
    ws.forEach(function (w, i) { setTimeout(function () { w.classList.add('on'); }, 280 + i * 420 / ws.length); });
    setTimeout(function () { go.classList.add('on'); }, 820);
  }
  function openVideo(post) {
    var src = 'https://t.me/black_store_mk/' + post + '?embed=1&mode=tme' + (document.documentElement.dataset.theme === 'dark' ? '&dark=1' : '');
    openSheet('<div class="video"><h2>' + R.T('video_title') + '</h2><div class="video-frame"><iframe src="' + src + '" title="' + R.T('video_title') + '" loading="lazy" allow="autoplay; encrypted-media"></iframe></div>' +
      '<a class="alt" href="https://t.me/black_store_mk/' + post + '" target="_blank" rel="noopener">' + R.T('video_open_tg') + '</a></div>', R.t('video_title'));
  }

  var fTimer = 0;
  function renderFinder(hop) {
    mk();
    if (!S.finder.budget) { var fb = $('#fBudget'); if (fb) S.finder.budget = +fb.value; }
    var box = $('#fResults'); if (!box) return;
    box.innerHTML = R.finderResults(S.finder);
    var n = $$('.f-card', box).length;
    if (!reduce) $$('.f-card', box).forEach(function (c) { c.classList.add('in'); });
    Cat.onFind(n, hop);
  }
  function rerenderGrid() {
    mk();
    var g = $('#grid'); if (!g) return;
    g.innerHTML = R.gridHTML(S.list);
    var n = g.children.length;
    $('#empty').hidden = n > 0;
    if (!n) $('#emptyCta').href = R.tgLink(R.t('empty_msg', { q: S.list.q.trim() || 'iPhone ' + (S.list.filter !== 'all' ? S.list.filter : '') }));
    $$('.ex', g).forEach(function (ex) { ex.classList.add('landed', 'instant'); tilt(ex); });
    var clip = R.clipOn(S.list), mb = $('#moreBtn');
    g.classList.toggle('clip', clip);
    if (mb) { mb.hidden = !clip; mb.textContent = R.t('show_all', { n: n }); }
    Cat.onGrid(n);
  }
  function roll(el, from, to) {
    if (reduce || from === to) { el.textContent = R.money(to); return; }
    var t0 = performance.now();
    (function step(now) { var k = Math.max(0, Math.min(1, (now - t0) / 500)), e = 1 - Math.pow(1 - k, 3); el.textContent = R.money(k < 1 ? Math.round((from + (to - from) * e) / 10) * 10 : to); if (k < 1) requestAnimationFrame(step); })(t0);
  }
  function renderRepair(animate) {
    mk();
    var old = $('#repair'); if (!old) return;
    var tmp = document.createElement('div'); tmp.innerHTML = R.repair(S.repair);
    var fresh = tmp.firstChild;
    var p3 = $('.p3', old), np3 = $('.p3', fresh);
    if (p3 && np3) { p3.dataset.issue = np3.dataset.issue; np3.parentNode.replaceChild(p3, np3); }
    /* та сама полиця для кота: кіт залишається на місці */
    var op = $('[data-perch]', old), npch = $('[data-perch]', fresh);
    if (op && npch) npch.parentNode.replaceChild(op, npch);
    old.parentNode.replaceChild(fresh, old);
    if (animate && !reduce) $$('#repair [data-p]').forEach(function (b) { roll(b, Math.round(+b.dataset.p * .6 / 10) * 10, +b.dataset.p); });
    Cat.onRepair(S.repair);
  }
  var tt;
  function toast(s) { var el = $('#toast'); el.textContent = s; el.classList.add('on'); clearTimeout(tt); tt = setTimeout(function () { el.classList.remove('on'); }, 2200); }

  /* ============ Кіт-підбирач: сидить на полиці біля підбору ============ */
  var Cat = (function () {
    var box = null, cv = null, api = null, pointerAt = 0, sleepT = 0, io2 = null, loading = false, borrowed = null, readyQ = [];
    var G = { x: 0.5, y: 0.8895 };
    function webgl2() { try { return !!(window.WebGL2RenderingContext && document.createElement('canvas').getContext('webgl2')); } catch (e) { return false; } }
    function head() { var r = box.getBoundingClientRect(); return { x: r.left + r.width * G.x, y: r.top + r.height * (G.y - 0.66) }; }
    function look(el) { if (!api || !box || !el) return; var r = el.getBoundingClientRect(), h = head(); api.lookAt(r.left + r.width / 2 - h.x, r.top + Math.min(r.height / 2, 70) - h.y); }
    function lookDefault() { look($('#fResults .f-card') || $('#fBudget')); }
    function nap() { clearTimeout(sleepT); if (api && !isOpen()) sleepT = setTimeout(function () { api.setSleep(true); }, 12000); }
    function mount() {
      box = $('#app .cat-box'); if (!box) return false;
      if (cv && !borrowed) { box.appendChild(cv); box.classList.add('live', 'nohop'); }
      if (io2) io2.disconnect();
      if ('IntersectionObserver' in window) { io2 = new IntersectionObserver(function (es) { if (api) api.setActive(es[0].isIntersecting && !reduce); }); io2.observe(box); }
      box.onclick = function () { if (api) { api.tap(); window.BSSound && BSSound.purr(1.4); nap(); } };
      return true;
    }
    function start() {
      if (loading || !mount() || !webgl2()) return; loading = true;
      cv = document.createElement('canvas'); cv.className = 'cat-cv'; box.appendChild(cv);
      var go = function (buf) {
        try {
          api = BSCat.createCat(cv, buf, D.catMeta, { theme: document.documentElement.dataset.theme, manual: reduce, hat: document.documentElement.classList.contains('winter') });
          window.__bsCat = api; if (reduce) api.renderOnce(1);
          requestAnimationFrame(function () { box.classList.add('live'); if (!borrowed) lookDefault(); setTimeout(function () { if (api) api.blink(true); }, 700); });
          nap();
          readyQ.splice(0).forEach(function (f) { try { f(); } catch (x) { } });
        } catch (e) { if (cv.parentNode) cv.parentNode.removeChild(cv); cv = null; }
      };
      var bin = function () {
        if (D.catBin) { var b = atob(D.catBin), u = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); go(u.buffer); }
        else fetch(D.base + 'assets/cat.bin?v=' + (D.vbin || '')).then(function (r) { return r.arrayBuffer(); }).then(go, function () { });
      };
      if (window.BSCat) bin(); else { var sc = document.createElement('script'); sc.src = D.base + 'assets/cat3d.js?v=' + (D.v3d || ''); sc.onload = bin; document.head.appendChild(sc); }
    }
    setInterval(function () {
      if (!api || document.hidden || performance.now() - pointerAt < 4000 || !box || !box.getBoundingClientRect().height) return;
      var r = box.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) return;
      var spots = $$('#fResults .f-card, #fBudget, .f-wants');
      if (Math.random() < 0.3 || !spots.length) { var h = head(); api.lookAt((Math.random() - 0.5) * 500, -60 - Math.random() * 120); }
      else look(spots[Math.floor(Math.random() * spots.length)]);
      if (Math.random() < 0.25) api.curious();
    }, 3600);
    window.addEventListener('pointermove', function (e) { if (!api || e.pointerType === 'touch') return; pointerAt = performance.now(); var h = head(); api.lookAt(e.clientX - h.x, e.clientY - h.y); }, { passive: true });
    window.addEventListener('scroll', function () { if (api && performance.now() - pointerAt > 2000) lookDefault(); }, { passive: true });
    return {
      start: start,
      relayout: function () { if (box && !document.contains(box)) mount(); else if (!box) mount(); },
      theme: function (th) { if (api) api.setTheme(th); },
      react: function () { if (api) { api.setSleep(false); api.blink(true); nap(); } },
      onFind: function (n, hop) { if (!api) return; api.setSleep(false); if (hop && !reduce) api.jump(420, -1); if (!n) api.blink(true); setTimeout(lookDefault, 60); nap(); },
      lookAt: function (el) { pointerAt = performance.now(); look(el); },
      curious: function () { if (api) { api.setSleep(false); api.curious(); nap(); } },
      onRepair: function () { }, onGrid: function () { },
      G: G,
      /* вхід у магазин позичає живого кота на великий екран, потім повертає на полицю */
      borrow: function (el, size) {
        if (!api || !cv) return false;
        borrowed = el; el.appendChild(cv); api.setActive(true); api.setSleep(false); api.setSize(size, size); return true;
      },
      resize: function (size) { if (api && borrowed) api.setSize(size, size); },
      onReady: function (f) { if (api) f(); else readyQ.push(f); },
      gift: function (cmd, cb) { if (!api) return false; if (cmd === 'show') api.giftShow(true); else if (cmd === 'open') api.giftOpen(cb); else if (cmd === 'end') api.giftEnd(); return true; },
      giveBack: function () {
        var el = borrowed; borrowed = null;
        if (!box || !document.contains(box)) box = $('#app .cat-box');
        if (cv && box) { box.appendChild(cv); box.classList.add('live', 'nohop'); if (api) { api.setSize(box.clientWidth, box.clientHeight); setTimeout(lookDefault, 60); nap(); } }
        if (el && el.parentNode) el.parentNode.removeChild(el);
      },
      greet: function () { if (api) api.greet(); }
    };
  })();

  /* ---------- Події ---------- */
  document.addEventListener('click', function (e) {
    var el = e.target.closest('a,button,summary'); if (!el) return;
    var d = el.dataset;
    if (d.want) { e.preventDefault(); return openWant(d.want, !!el.closest('#finder')); }
    if (d.wish) { Cat.curious(); S.finder.wants[d.wish] = !S.finder.wants[d.wish]; el.setAttribute('aria-pressed', !!S.finder.wants[d.wish]); return renderFinder(true); }
    if (d.color) { S.list.color = S.list.color === d.color ? null : d.color; $$('.sw').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.color === S.list.color); }); return rerenderGrid(); }
    if (el.id === 'moreBtn') {
      S.list.open = true; var g0 = $('#grid'), first = g0.children.length > 6 ? g0.children[6] : null;
      g0.classList.remove('clip'); el.hidden = true;
      $$('#grid > *').forEach(function (c, i) { if (i >= 6 && !reduce) { c.style.animation = 'bring .5s ' + ((i - 6) * 40) + 'ms cubic-bezier(.2,.8,.2,1) both'; } });
      if (first) first.querySelector('a') && first.querySelector('a').focus({ preventScroll: true });
      return;
    }
    if (d.video) { e.preventDefault(); return openVideo(d.video); }
    if (el.hasAttribute('data-close')) return closeSheet();
    if (d.lang) { S.lang = d.lang; store('bs-lang', S.lang); var url = new URL(location.href); url.searchParams.set('lang', S.lang); history.replaceState(null, '', url); return render({ y: window.scrollY }); }
    if (d.share) {
      var link = d.url || location.href;
      if (navigator.share) { navigator.share({ title: document.title, url: link }).catch(function () { }); return; }
      if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(link).then(function () { toast(R.t('toast_copied')); }); else prompt('URL', link);
      return;
    }
    if (d.photo) {
      var lb = document.createElement('div'); lb.className = 'lb'; lb.setAttribute('role', 'dialog'); lb.setAttribute('aria-label', d.cap || '');
      lb.innerHTML = '<figure><img alt="" src="' + d.photo + '"><figcaption></figcaption></figure>'; lb.querySelector('figcaption').textContent = d.cap || '';
      var shut = function () { lb.classList.remove('on'); setTimeout(function () { lb.remove(); }, 260); document.removeEventListener('keydown', esc1); try { el.focus({ preventScroll: true }); } catch (x) { } };
      var esc1 = function (k) { if (k.key === 'Escape') shut(); };
      lb.addEventListener('click', shut); document.addEventListener('keydown', esc1);
      document.body.appendChild(lb); requestAnimationFrame(function () { lb.classList.add('on'); }); return;
    }
    if (el.id === 'sndBtn' || d.snd) { if (window.BSSound) { BSSound.set(!BSSound.isOn()); syncSound(); if (BSSound.isOn()) BSSound.tick(); } return; }
    if (window.BSSound && (d.wish || d.f || d.color || d.gen || d.model || d.issue || d['var'] || el.id === 'moreBtn')) BSSound.tick();
    if (el.id === 'themeBtn') { var th = document.documentElement.dataset.theme === 'light' ? 'dark' : 'light'; store('bs-theme', th); return applyTheme(th); }
    if (el.id === 'sortBtn') { S.list.sort = S.list.sort === 'new' ? 'cheap' : 'new'; $('span', el).textContent = R.t(S.list.sort === 'new' ? 'sort_new' : 'sort_cheap'); return rerenderGrid(); }
    if (d.f) { S.list.filter = d.f; $$('#chips .chip[data-f]').forEach(function (c) { c.setAttribute('aria-pressed', c === el); }); return rerenderGrid(); }
    if (d.gen) { S.repair = { gen: d.gen, issue: S.repair.issue }; var ms = D.repair.models.filter(function (m) { return R.genOf(m) === d.gen; }); if (ms.length === 1) S.repair.model = ms[0]; return renderRepair(!!S.repair.model); }
    if (d.model) { S.repair.model = d.model; S.repair.variant = null; return renderRepair(true); }
    if (d.issue && el.classList.contains('issue')) { S.repair.issue = d.issue; S.repair.variant = null; return renderRepair(true); }
    if (d['var']) { S.repair.variant = d['var']; return renderRepair(false); }
    var h = el.getAttribute && el.getAttribute('href');
    if (d.chap && S.route.type === 'home' && document.getElementById(d.chap)) {
      e.preventDefault(); history.replaceState(null, '', D.mode === 'demo' ? '#/' + d.chap : '#' + d.chap);
      var sec = document.getElementById(d.chap), tg = sec.querySelector('h1, h2') || sec;
      window.scrollTo({ top: Math.max(0, tg.getBoundingClientRect().top + window.scrollY - $('.top').offsetHeight - 22), behavior: reduce ? 'auto' : 'smooth' }); return;
    }
    if (h && /^#\/iphone\//.test(h)) { e.preventDefault(); history.pushState(null, '', h); S.route = hashRoute(); return render({ vt: true, scroll: 'top' }); }
    if (h && D.mode === 'demo' && /^#\/(\w*)$/.test(h)) {
      e.preventDefault(); var an = /^#\/(\w*)$/.exec(h)[1]; history.pushState(null, '', h); var was = S.route.type; S.route = { type: 'home' };
      if (was === 'home') { var a = an && document.getElementById(an); if (a) a.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' }); else window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' }); return; }
      return render({ vt: true, anchor: an || null, scroll: an ? null : 'top' });
    }
  });
  document.addEventListener('input', function (e) {
    if (e.target.id === 'q') { S.list.q = e.target.value; rerenderGrid(); }
    if (e.target.id === 'fBudget') {
      var v = +e.target.value, mn = +e.target.min, mx = +e.target.max;
      S.finder.budget = v; e.target.style.setProperty('--p', ((v - mn) / Math.max(1, mx - mn) * 100).toFixed(1) + '%');
      $('#fOut').textContent = R.money(v);
      Cat.lookAt(e.target);
      clearTimeout(fTimer); fTimer = setTimeout(function () { renderFinder(true); }, 180);
    }
  });
  document.addEventListener('change', function (e) {
    if (e.target.id === 'fTrade') { var sel = $('#fTradeModel'); sel.closest('.f-tm').hidden = !e.target.checked; e.target.closest('.f-trade').classList.toggle('on', e.target.checked); S.finder.trade = e.target.checked ? sel.value : ''; if (e.target.checked) { Cat.lookAt(sel); Cat.curious(); } }
    if (e.target.id === 'fTradeModel') S.finder.trade = e.target.value;
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') closeSheet();
    if (e.key === 'Tab' && $('#sheetWrap').classList.contains('open')) {
      var f = $$('#sheet button, #sheet a[href], #sheet iframe').filter(function (x) { return x.offsetParent !== null; });
      if (!f.length) return;
      if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
    }
  });
  window.addEventListener('popstate', function () { var r = hashRoute(); S.route = r || D.page; render(r && r.anchor ? { anchor: r.anchor } : { vt: true, scroll: 'top' }); });
  (function () {
    var sh = $('#sheet'), y0 = null, dy = 0;
    sh.addEventListener('touchstart', function (e) { if (sh.scrollTop > 0) { y0 = null; return; } y0 = e.touches[0].clientY; dy = 0; }, { passive: true });
    sh.addEventListener('touchmove', function (e) { if (y0 == null) return; dy = e.touches[0].clientY - y0; if (dy > 0) { sh.style.transition = 'none'; sh.style.transform = 'translateY(' + dy + 'px)'; } }, { passive: true });
    sh.addEventListener('touchend', function () { if (y0 == null) return; sh.style.transition = ''; if (dy > 90) closeSheet(); else sh.style.transform = ''; y0 = null; });
  })();

  /* ---------- Старт ---------- */
  var hr = hashRoute();
  if (hr && hr.type === 'product') S.route = hr;
  var needRender = D.mode === 'demo' || S.lang !== 'uk' || (hr && hr.type === 'product') || kyiv().ymd !== D.today;
  if (needRender) render({ anchor: hr && hr.anchor }); else { enhance(); spy(); syncSound(); heroSnow(); }
  setInterval(status, 60000);
  Cat.start();
  mk();
  window.BSApp = { R: R, Cat: Cat, isOpen: isOpen, hour: function () { return kyiv().hour; }, catPng: D.catPng || (D.base + 'assets/cat.png'), giftPng: function (w) { return D.base + 'assets/' + (w ? 'gift-wrap.webp' : 'gift.webp'); }, syncSound: syncSound };
})();
