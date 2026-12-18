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
      mode: D.mode, base: D.base, siteUrl: D.siteUrl, warrantyDays: D.warranty_days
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
    };
    if (opts.vt && document.startViewTransition && !reduce) document.startViewTransition(go); else go();
    document.documentElement.lang = S.lang;
    var md = $('meta[name="description"]'); if (md && r.type === 'home') md.setAttribute('content', R.t('meta_description'));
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

  /* ============ Кіт: живе на полицях і веде по сайту ============ */
  var Cat = (function () {
    var layer, cv, hit, bubble, api = null, fallback = null, cur = null, curName = null, pos = null, anim = null, ready = false;
    var SZ = 200, G = { x: 0.5, y: 0.93 }, lookTimer = 0, pointerAt = 0, sleepTimer = 0, bubbleTimer = 0, pending = null, pendT = 0;
    var SCALE = { finder: 1 };
    var said = {};
    function el(tag, cls) { var e = document.createElement(tag); if (cls) e.className = cls; return e; }
    function build() {
      layer = el('div', 'cat-layer'); layer.setAttribute('aria-hidden', 'true');
      cv = el('canvas', 'cat-cv'); hit = el('div', 'cat-hit'); bubble = el('div', 'cat-say');
      layer.appendChild(cv); layer.appendChild(bubble); layer.appendChild(hit);
      document.body.appendChild(layer);
      SZ = innerWidth < 700 ? 176 : 220;
      cv.style.width = cv.style.height = SZ + 'px'; cv.width = cv.height = SZ;
      layer.style.width = layer.style.height = SZ + 'px';
      hit.addEventListener('click', function () { tap(); });
    }
    function webgl2() { try { var c = document.createElement('canvas'); return !!(window.WebGL2RenderingContext && c.getContext('webgl2')); } catch (e) { return false; } }
    function load() {
      build();
      if (!webgl2()) return useFallback();
      var done = function (buf) {
        try {
          api = BSCat.createCat(cv, buf, D.catMeta, { theme: document.documentElement.dataset.theme, manual: reduce });
          var g = api.groundPoint(); G = { x: g.x, y: g.y }; window.__bsCat = api;
          if (reduce) api.renderOnce(1);
          ready = true; enter();
        } catch (e) { useFallback(); }
      };
      var getBin = function () {
        if (D.catBin) { var b = atob(D.catBin), u = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); done(u.buffer); }
        else fetch(D.base + 'assets/cat.bin').then(function (r) { return r.arrayBuffer(); }).then(done, useFallback);
      };
      if (window.BSCat) getBin();
      else { var s = document.createElement('script'); s.src = D.base + 'assets/cat3d.js'; s.onload = getBin; s.onerror = useFallback; document.head.appendChild(s); }
    }
    function useFallback() {
      if (fallback || !D.catPng) return;
      cv.style.display = 'none'; fallback = el('img', 'cat-img'); fallback.alt = ''; fallback.src = D.catPng; fallback.width = SZ; fallback.height = SZ;
      layer.insertBefore(fallback, cv); G = { x: 0.5, y: 0.93 }; ready = true; enter();
    }
    function perchRect(p) {
      var r = p.getBoundingClientRect();
      return { x: r.left + scrollX + r.width / 2, y: r.bottom + scrollY, w: r.width, h: r.height };
    }
    function target(name) { return { k: SCALE[name] || .74 }; }
    function setPos(x, y, k, alpha) {
      pos = { x: x, y: y, k: k };
      var left = x - G.x * SZ, top = y - G.y * SZ;
      layer.style.transform = 'translate3d(' + left.toFixed(1) + 'px,' + top.toFixed(1) + 'px,0)';
      var node = fallback || cv;
      node.style.transformOrigin = (G.x * 100) + '% ' + (G.y * 100) + '%';
      node.style.transform = 'scale(' + k.toFixed(3) + ')';
      hit.style.cssText = 'left:' + (G.x * SZ - SZ * .22 * k) + 'px;top:' + (G.y * SZ - SZ * .8 * k) + 'px;width:' + (SZ * .44 * k) + 'px;height:' + (SZ * .8 * k) + 'px';
      if (alpha != null) layer.style.opacity = alpha;
      placeBubble(); checkVis();
    }
    var visNow = null;
    function checkVis() {
      if (!api || !pos) return;
      var gy = pos.y - scrollY, v = gy > -30 && gy - SZ * pos.k < innerHeight + 30;
      if (v !== visNow) { visNow = v; api.setActive(v && !reduce); if (v && reduce) api.renderOnce(); }
    }
    function headScreen() { // координати голови кота у вікні
      if (!pos) return { x: 0, y: 0 };
      return { x: pos.x - scrollX, y: pos.y - scrollY - SZ * .74 * pos.k };
    }
    function perches() { return $$('#app [data-perch]'); }
    function pickPerch() {
      var ps = perches(); if (!ps.length) return null;
      var line = innerHeight * .42, best = null, bd = 1e9;
      ps.forEach(function (p) {
        var sec = p.closest('section, article, .hero') || p, r = sec.getBoundingClientRect();
        var d = (r.top <= line && r.bottom >= line) ? 0 : Math.min(Math.abs(r.top - line), Math.abs(r.bottom - line));
        if (d < bd) { bd = d; best = p; }
      });
      return best;
    }
    function enter() {
      var p = pickPerch(); if (!p) return;
      cur = p; curName = p.dataset.perch;
      var r = perchRect(p), k = target(curName).k;
      if (reduce) { setPos(r.x, r.y, k, 1); arrive(); return; }
      /* кіт застрибує на полицю зверху */
      setPos(r.x + 30, r.y - 140, k * .9, 0);
      requestAnimationFrame(function () { fly(r.x, r.y, k, 620, true); });
    }
    function fly(x, y, k, dur, intro) {
      var from = pos || { x: x, y: y - 100, k: k }, t0 = performance.now();
      var dist = Math.hypot(x - from.x, y - from.y), h = Math.min(200, 50 + dist * .16);
      if (api) { api.setSleep(false); api.jump(dur, y > from.y ? 1 : -1); }
      hit.style.pointerEvents = 'none';
      hideBubble();
      cancelAnimationFrame(anim);
      (function step(now) {
        var t = Math.max(0, Math.min(1, (now - t0) / dur)), e = t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
        var xx = from.x + (x - from.x) * e, yy = from.y + (y - from.y) * e - h * 4 * t * (1 - t);
        setPos(xx, yy, from.k + (k - from.k) * e, intro ? Math.min(1, t * 3) : 1);
        if (t < 1) anim = requestAnimationFrame(step); else { anim = null; arrive(); setTimeout(onScroll, 60); }
      })(t0);
    }
    function moveTo(p, how) {
      if (!p) return;
      var r = perchRect(p), k = target(p.dataset.perch).k, changed = p.dataset.perch !== curName;
      cur = p; curName = p.dataset.perch;
      if (!pos || how === 'snap' || !changed && how !== 'hop') { setPos(r.x, r.y, k, 1); if (changed) arrive(); return; }
      if (reduce) { setPos(r.x, r.y, k, 1); arrive(); return; }
      var dist = Math.hypot(r.x - pos.x, r.y - pos.y);
      fly(r.x, r.y, k, Math.max(520, Math.min(950, 380 + dist * .35)));
    }
    /* що кіт каже і куди дивиться на кожній полиці */
    function line() {
      switch (curName) {
        case 'hero': return 'cat_hero';
        case 'phones': return ($('#grid') && !$('#grid').children.length) ? 'cat_empty' : 'cat_phones';
        case 'repair': var st = S.repair; if (!st.model) return 'cat_r1'; if (!st.issue) return 'cat_r2'; return D.repair.services[st.issue][st.model] ? 'cat_r3' : 'cat_rask';
        case 'more': return 'cat_more';
        case 'contacts': return isOpen() ? 'cat_open' : 'cat_closed';
        case 'product': return 'cat_product';
        case 'sold': return 'cat_sold';
      }
      return null;
    }
    function lookSel() {
      switch (curName) {
        case 'finder': return $('#fResults .f-card') ? '#fResults .f-card' : '#fBudget';
        case 'hero': return '.hero-ex';
        case 'phones': return ($('#grid') && !$('#grid').children.length) ? '#emptyCta' : '#q';
        case 'repair': var st = S.repair; return !st.model ? '.gens' : !st.issue ? '.issues' : ($('#repairCta') ? '.r-price' : '.r-res');
        case 'more': return '.tiles';
        case 'contacts': return '.contact address';
        case 'product': return '.p-cta [data-want]';
        case 'sold': return '.similar';
      }
      return null;
    }
    function lookAtSel() {
      if (!api) return; var sel = lookSel(), t = sel && $(sel);
      if (!t) { api.lookAt(null); return; }
      var r = t.getBoundingClientRect(), h = headScreen();
      api.lookAt(r.left + r.width / 2 - h.x, r.top + Math.min(r.height / 2, 60) - h.y);
    }
    function arrive() {
      hit.style.pointerEvents = '';
      if (api) api.setProp(curName === 'repair' ? 'screwdriver' : null);
      lookAtSel();
      var key = line(), once = { hero: 1, phones: 1, more: 1, product: 1 };
      var sk = 'bs-said-' + curName;
      if (key && !(once[curName] && (said[sk] || sstore(sk)))) {
        clearTimeout(bubbleTimer);
        bubbleTimer = setTimeout(function () { say(key); said[sk] = 1; sstore(sk, '1'); }, curName === 'hero' ? 1400 : 350);
      }
      clearTimeout(sleepTimer);
      if (api && !isOpen()) sleepTimer = setTimeout(function () { api.setSleep(true); }, 9000);
    }
    function say() { /* кіт більше не говорить бульбашками: він показує поглядом і рухом */ }
    function hideBubble() { if (bubble) bubble.classList.remove('on'); }
    function placeBubble() {
      if (!pos || !bubble) return;
      var k = pos.k, headTop = G.y * SZ - SZ * .74 * k, stagey = /^(hero|product|sold)$/.test(curName);
      var anchor = G.x * SZ + SZ * (stagey ? .2 : .12) * k;          // правий край бульбашки — біля кота
      var avail = pos.x - G.x * SZ + anchor - 14;                     // місце ліворуч до краю екрана
      var maxW = stagey && cur ? Math.min(230, cur.getBoundingClientRect().width + 36) : 250;
      bubble.style.left = 'auto';
      bubble.style.right = (SZ - anchor) + 'px';
      bubble.style.maxWidth = Math.max(140, Math.min(maxW, avail)) + 'px';
      bubble.style.bottom = (SZ - headTop + 4) + 'px';
    }
    function tap() {
      if (!pos) return;
      if (api) api.tap();
      say(line(), true);
      clearTimeout(sleepTimer);
      if (api && !isOpen()) sleepTimer = setTimeout(function () { api.setSleep(true); }, 12000);
    }
    /* стежимо за прокруткою: кіт перестрибує за людиною */
    var tick = false;
    function onScroll() {
      if (!ready || tick) return; tick = true;
      requestAnimationFrame(function () {
        tick = false;
        checkVis();
        var p = pickPerch(), now = performance.now();
        if (p && p !== cur) {
          if (!anim && pending === p && now - pendT > 160) { pending = null; moveTo(p); }
          else {
            if (pending !== p) { pending = p; pendT = now; }
            clearTimeout(onScroll._t); onScroll._t = setTimeout(onScroll, anim ? 240 : 200);
          }
        } else pending = null;
        if (!anim && api && performance.now() - pointerAt > 2500) lookAtSel();
      });
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', function () { if (ready && cur && document.contains(cur)) moveTo(cur, 'snap'); });
    window.addEventListener('pointermove', function (e) {
      if (!api || !pos || e.pointerType === 'touch') return;
      pointerAt = performance.now(); var h = headScreen(); api.lookAt(e.clientX - h.x, e.clientY - h.y);
    }, { passive: true });
    window.addEventListener('pointerdown', function (e) {
      if (!api || !pos) return; pointerAt = performance.now(); var h = headScreen(); api.lookAt(e.clientX - h.x, e.clientY - h.y);
    }, { passive: true });

    return {
      start: function () { if (D.noCat) return; var go = function () { load(); }; if ('requestIdleCallback' in window) requestIdleCallback(go, { timeout: 1500 }); else setTimeout(go, 600); },
      relayout: function (how) {
        if (!ready) return;
        var p = (curName && $('#app [data-perch="' + curName + '"]')) || pickPerch();
        if (how === 'hop' || !p) { p = pickPerch(); if (p) { pos = null; cur = null; curName = null; enter(); } return; }
        moveTo(p, 'snap');
      },
      theme: function (th) { if (api) api.setTheme(th); },
      react: function () { if (api) { api.setSleep(false); api.blink(true); } },
      onFind: function (n, hop) { if (!api || curName !== 'finder') return; api.setSleep(false); if (hop && !reduce) api.jump(420, -1); if (!n) api.blink(true); lookAtSel(); },
      lookAt: function (el) { if (!api || !pos || !el) return; var r = el.getBoundingClientRect(), h = headScreen(); api.lookAt(r.left + r.width / 2 - h.x, r.top + r.height / 2 - h.y); pointerAt = performance.now(); },
      onRepair: function () { if (curName === 'repair') { lookAtSel(); say(line(), true); if (api) api.setSleep(false); } },
      onGrid: function (n) { if (curName === 'phones' && !n) { lookAtSel(); say('cat_empty', true); } else if (curName === 'phones') lookAtSel(); }
    };
  })();

  /* ---------- Події ---------- */
  document.addEventListener('click', function (e) {
    var el = e.target.closest('a,button,summary'); if (!el) return;
    var d = el.dataset;
    if (d.want) { e.preventDefault(); return openWant(d.want, !!el.closest('#finder')); }
    if (d.wish) { S.finder.wants[d.wish] = !S.finder.wants[d.wish]; el.setAttribute('aria-pressed', !!S.finder.wants[d.wish]); return renderFinder(true); }
    if (d.color) { S.list.color = S.list.color === d.color ? null : d.color; $$('.sw').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.color === S.list.color); }); return rerenderGrid(); }
    if (d.video) { e.preventDefault(); return openVideo(d.video); }
    if (el.hasAttribute('data-close')) return closeSheet();
    if (d.lang) { S.lang = d.lang; store('bs-lang', S.lang); var url = new URL(location.href); url.searchParams.set('lang', S.lang); history.replaceState(null, '', url); return render({ y: window.scrollY }); }
    if (d.share) {
      var link = d.url || location.href;
      if (navigator.share) { navigator.share({ title: document.title, url: link }).catch(function () { }); return; }
      if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(link).then(function () { toast(R.t('toast_copied')); }); else prompt('URL', link);
      return;
    }
    if (el.id === 'themeBtn') { var th = document.documentElement.dataset.theme === 'light' ? 'dark' : 'light'; store('bs-theme', th); return applyTheme(th); }
    if (el.id === 'sortBtn') { S.list.sort = S.list.sort === 'new' ? 'cheap' : 'new'; $('span', el).textContent = R.t(S.list.sort === 'new' ? 'sort_new' : 'sort_cheap'); return rerenderGrid(); }
    if (d.f) { S.list.filter = d.f; $$('#chips .chip[data-f]').forEach(function (c) { c.setAttribute('aria-pressed', c === el); }); return rerenderGrid(); }
    if (d.gen) { S.repair = { gen: d.gen, issue: S.repair.issue }; var ms = D.repair.models.filter(function (m) { return R.genOf(m) === d.gen; }); if (ms.length === 1) S.repair.model = ms[0]; return renderRepair(!!S.repair.model); }
    if (d.model) { S.repair.model = d.model; S.repair.variant = null; return renderRepair(true); }
    if (d.issue && el.classList.contains('issue')) { S.repair.issue = d.issue; S.repair.variant = null; return renderRepair(true); }
    if (d['var']) { S.repair.variant = d['var']; return renderRepair(false); }
    var h = el.getAttribute && el.getAttribute('href');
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
    if (e.target.id === 'fTrade') { var sel = $('#fTradeModel'); sel.hidden = !e.target.checked; S.finder.trade = e.target.checked ? sel.value : ''; }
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
  window.addEventListener('popstate', function () { var r = hashRoute(); S.route = r || D.page; render({ vt: true, scroll: 'top', anchor: r && r.anchor }); });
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
  if (needRender) render({ anchor: hr && hr.anchor }); else enhance();
  setInterval(status, 60000);
  if (document.readyState === 'complete') Cat.start(); else window.addEventListener('load', Cat.start);
})();
