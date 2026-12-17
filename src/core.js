/* BLACK STORE v2: спільний рендер. Працює і в Node (збирає статичні сторінки), і в браузері. */
var BS = (function () {
  'use strict';
  var LOCALES = { uk: 'uk-UA', ru: 'ru-UA', en: 'en-GB' };
  var TG = 'black_store_mykolayv';
  var TINT = {
    'cosmic orange': '#C8622C', 'orange': '#C8622C', 'deep blue': '#2F3D5C', 'blue': '#33456A', 'mist blue': '#8FA6BF',
    'gold': '#C7B08E', 'black': '#2B2B2E', 'black titanium': '#2B2B2E', 'silver': '#CFCFCB', 'white': '#E6E4DF',
    'white titanium': '#DAD6CF', 'natural': '#B9B1A4', 'natural titanium': '#B9B1A4', 'desert': '#BFA286',
    'green': '#5E7A63', 'pink': '#D9A7B0', 'purple': '#7D6A8E', 'red': '#8E2B2B', 'yellow': '#E3CF7A',
    'lavender': '#B7A9CF', 'sage': '#9DAA8E', 'blue titanium': '#3E4A5E'
  };

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  function make(cfg) {
    /* cfg: {lang, rate, today, fresh_days, i18n, units, sold, repair, mode:'site'|'demo', base, rateLabels, owner} */
    var C = cfg;
    function t(key, vars) {
      var s = (C.i18n[C.lang] && C.i18n[C.lang][key]);
      if (s == null) s = C.i18n.uk[key];
      if (s == null) return '';
      if (vars) s = s.replace(/\{(\w+)\}/g, function (m, k) { return vars[k] != null ? vars[k] : m; });
      return s;
    }
    function nb(s) {
      var r = /(^|[\s(«])(у|і|в|з|й|о|а|и|с|к|та|до|на|за|не|без|a|an|in|to|of|at)\s/gi;
      return String(s).replace(r, '$1$2\u00a0').replace(r, '$1$2\u00a0').replace(/(\d) (кВт|Вт|GB|грн|kWh|kW)/g, '$1\u00a0$2');
    }
    function T(key, vars) { return esc(nb(t(key, vars))); }

    function uah(usd, rate) { return Math.round(usd * (rate || C.rate) / 10) * 10; }
    function money(n) {
      if (C.lang === 'en') return 'UAH\u00a0' + String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
      return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0') + '\u00a0грн';
    }
    function dayNum(ymd) { var a = ymd.split('-'); return Date.UTC(+a[0], +a[1] - 1, +a[2]) / 864e5; }
    function fresh(u) { return dayNum(C.today) - dayNum(u.date) <= C.fresh_days; }
    var MONTHS = {
      uk: ['січня', 'лютого', 'березня', 'квітня', 'травня', 'червня', 'липня', 'серпня', 'вересня', 'жовтня', 'листопада', 'грудня'],
      ru: ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'],
      en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
    };
    function fmtDate(ymd) { var a = ymd.split('-'); return (+a[2]) + '\u00a0' + MONTHS[C.lang][+a[1] - 1]; }
    function rateLabel() {
      if (Math.abs(C.rate - C.rateDefault) < 1e-9) return C.rateLabels[C.lang];
      var r = String(C.rate).replace('.', C.lang === 'en' ? '.' : ',');
      return C.lang === 'en' ? 'store rate of ' + r : (C.lang === 'ru' ? 'курс магазина ' + r : 'курс магазину ' + r);
    }

    function slug(u) {
      if (u.slug) return u.slug;
      var m = u.model.replace(/^iPhone\s+/i, '').toLowerCase().replace(/\s+/g, '-');
      var parts = [m];
      if (u.memory) parts.push(u.memory);
      if (u.color) parts.push(u.color.toLowerCase().replace(/\s+/g, '-'));
      parts.push(u.post ? u.post : (u.uid || 'new'));
      return parts.join('-');
    }
    function href(u) {
      if (!u) return C.mode === 'demo' ? '#/' : C.base;
      return C.mode === 'demo' || u.local ? '#/iphone/' + slug(u) : C.base + 'iphone/' + slug(u) + '/';
    }
    function homeHref(anchor) { return (C.mode === 'demo' ? '#/' : C.base) + (anchor ? (C.mode === 'demo' ? '' : '#') + anchor : ''); }
    function img(u) { return u.img || (u.post && !u.noimg ? C.base + 'img/u-' + u.post + '.webp' : ''); }
    function tint(u) { return (u.color && TINT[u.color.toLowerCase()]) || '#5A5A5E'; }
    function tgLink(text) { return 'https://t.me/' + TG + (text ? '?text=' + encodeURIComponent(text) : ''); }
    function short(u) { return u.model.replace(/^iPhone\s+/, ''); }
    function title(u) { return u.model + (u.memory ? ' ' + u.memory + '\u00a0GB' : ''); }
    function isSold(u) { return C.sold.indexOf(u) !== -1 || u.sold; }

    function wantText(u) {
      var tpl = (C.i18n[C.lang] || C.i18n.uk).msg_want;
      if (!u.memory) tpl = tpl.replace(' {memory} GB', '');
      if (u.battery == null) tpl = tpl.replace(/,[^,{]*\{battery\}%/, '');
      return tpl.replace(/\{(\w+)\}/g, function (m, k) { return { model: u.model, memory: u.memory, color: u.color ? ', ' + u.color : '', battery: u.battery }[k]; });
    }
    function seo(u) {
      var v = { model: u.model, memory: u.memory || '', color: u.color ? ' ' + u.color : '', battery: u.battery, price: money(uah(u.price_usd)) };
      var tt = t('seo_title', v), dd = t('seo_desc', v);
      if (!u.memory) { tt = tt.replace('  GB', '').replace(' GB', ''); dd = dd.replace('  GB', '').replace(' GB', ''); }
      if (u.battery == null) { tt = tt.replace(/, [^,]*\{?undefined%?/, ''); }
      return { title: tt.replace(/\s+/g, ' '), desc: dd.replace(/\s+/g, ' ') };
    }

    /* ---------- Цінник ---------- */
    var BAT = '<svg viewBox="0 0 20 10" aria-hidden="true"><rect x=".6" y=".6" width="16.8" height="8.8" rx="2" fill="none" stroke="currentColor" stroke-width="1.2"/><rect x="18" y="3.2" width="1.6" height="3.6" rx=".6" fill="currentColor"/><rect class="fill" x="2.2" y="2.2" height="5.6" rx=".8" width="WIDTH" fill="currentColor"/></svg>';
    function tag(u, big) {
      var old = u.old_usd ? '<s class="num" data-usd="' + u.old_usd + '">' + money(uah(u.old_usd)) + '</s>' : '';
      var bw = u.battery != null ? (13.6 * u.battery / 100).toFixed(2) : 0;
      return '<div class="tag' + (big ? ' big' : '') + '">' +
        '<div class="tag-top"><span>iPhone</span><i class="flag" aria-hidden="true"></i></div>' +
        '<div class="tag-model">' + esc(short(u)) + '</div>' +
        '<div class="tag-row">' + (u.battery != null ? '<span class="bat" data-b="' + u.battery + '">' + BAT.replace('WIDTH', bw) + '<b class="num">' + u.battery + '%</b></span>' : '') +
        (u.memory ? '<span class="num">' + u.memory + ' GB</span>' : '') + '</div>' +
        '<div class="tag-price">' + old + '<strong class="num" data-usd="' + u.price_usd + '">' + money(uah(u.price_usd)) + '</strong></div></div>';
    }

    function photo(u, eager) {
      var src = img(u);
      if (!src) return '<div class="ph-art" aria-hidden="true"><i></i></div>';
      return '<img src="' + esc(src) + '" alt="' + esc(u.model + (u.color ? ', ' + u.color : '')) + '" width="720" height="900"' + (eager ? ' fetchpriority="high"' : ' loading="lazy"') + ' decoding="async">';
    }

    /* Експонат: рамка (як у логотипі), фото і цінник на різній глибині */
    function exhibit(u, opts) {
      opts = opts || {};
      var vt = opts.vt ? ' style="view-transition-name:ph-' + esc(slug(u)) + '"' : '';
      return '<div class="ex' + (opts.cls ? ' ' + opts.cls : '') + '" data-tilt="' + (opts.tilt || 6) + '">' +
        '<div class="ex-stage">' +
        '<svg class="ex-frame" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><rect x="0" y="0" width="100" height="100" pathLength="1" vector-effect="non-scaling-stroke"/></svg>' +
        '<div class="ex-photo"' + vt + '>' + photo(u, opts.eager) + '<span class="glare" aria-hidden="true"></span></div>' +
        '<div class="ex-tag">' + tag(u, opts.big) + '</div>' +
        '</div></div>';
    }

    function meta(u) { var p = []; if (u.color) p.push(u.color); if (u.sim) p.push(t('sim_' + u.sim)); return p.join(', '); }

    function card(u) {
      var sold = isSold(u);
      var badge = sold ? '<span class="badge">' + T('status_sold') + '</span>' : (!fresh(u) ? '<span class="badge">' + T('status_ask') + '</span>' : (u.gift === 'glass' ? '<span class="badge light">' + T('gift_glass') + '</span>' : ''));
      return '<article class="card' + (sold ? ' is-sold' : '') + '" id="c-' + esc(slug(u)) + '" style="--tint:' + tint(u) + '">' +
        '<a class="card-link" href="' + esc(href(u)) + '" aria-label="' + esc(title(u) + (u.color ? ', ' + u.color : '') + ', ' + money(uah(u.price_usd))) + '">' +
        exhibit(u, { tilt: 5, vt: false }) + '</a>' + (badge ? '<div class="badges">' + badge + '</div>' : '') +
        '<p class="card-meta">' + esc(meta(u)) + '&nbsp;</p>' +
        '</article>';
    }

    /* ---------- Шапка й підвал ---------- */
    function header() {
      return '<header class="top"><div class="wrap">' +
        '<a class="logo" id="logo" href="' + esc(homeHref()) + '" aria-label="BLACK STORE">' +
        '<span class="logo-box"><svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none"><rect x="0" y="0" width="100" height="100" pathLength="1" vector-effect="non-scaling-stroke"/></svg><span>BLACK STORE</span></span><span class="logo-sub">SERVICE</span></a>' +
        '<nav class="nav" aria-label="BLACK STORE"><a href="' + esc(homeHref('phones')) + '">' + T('nav_phones') + '</a><a href="' + esc(homeHref('repair')) + '">' + T('nav_repair') + '</a><a href="' + esc(homeHref('contacts')) + '">' + T('nav_contacts') + '</a></nav>' +
        '<div class="tools"><div class="langs" role="group" aria-label="' + T('lang_label') + '">' +
        ['uk', 'ru', 'en'].map(function (l) { return '<button type="button" data-lang="' + l + '" aria-pressed="' + (l === C.lang) + '">' + (l === 'uk' ? 'UA' : l.toUpperCase()) + '</button>'; }).join('') + '</div>' +
        '<button type="button" class="icon-btn" id="themeBtn" aria-label="' + T('theme_to_light') + '"><svg class="i-sun" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6"/></svg><svg class="i-moon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/></svg></button>' +
        '<a class="icon-btn tg" href="https://t.me/' + TG + '" target="_blank" rel="noopener" aria-label="Telegram"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M21.6 4.2 2.9 11.4c-1.3.5-1.3 1.2-.2 1.5l4.8 1.5 1.8 5.6c.2.6.4.8.8.8s.6-.2.9-.5l2.3-2.2 4.8 3.5c.9.5 1.5.2 1.7-.8l3.1-14.7c.3-1.3-.5-1.9-1.3-1.5zM9.2 14.1l9-5.7c.4-.3.8-.1.5.2l-7.4 6.7-.3 3.2-1.8-4.4z"/></svg></a>' +
        '</div></div></header>';
    }
    function footer() {
      return '<footer class="foot"><div class="wrap ft"><div><p class="tagline">' + T('footer_tagline') + '</p><p>' + esc(t('address')) + '. ' + esc(t('hours')) + '.</p><p>' + esc(t('footer_rate', { rate: rateLabel() })) + '</p>' + (C.syncedAt ? '<p class="sync">' + esc(t('sync_note', { when: fmtWhen(C.syncedAt) })) + '</p>' : '') + '</div>' +
        '<div class="ft-links"><a href="https://t.me/black_store_mk" target="_blank" rel="noopener">Telegram</a><a href="https://www.instagram.com/black_store_mk/" target="_blank" rel="noopener">Instagram</a></div></div></footer>';
    }
    function fmtWhen(iso) {
      var d = new Date(iso), p = {};
      try { new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Kyiv', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false }).formatToParts(d).forEach(function (x) { p[x.type] = x.value; }); }
      catch (e) { return iso.slice(0, 10); }
      return fmtDate(p.year + '-' + p.month + '-' + p.day) + (C.lang === 'en' ? ', ' : C.lang === 'ru' ? ' в ' : ' о ') + p.hour + ':' + p.minute;
    }
    function perch(name, cls) { return '<div class="perch' + (cls ? ' ' + cls : '') + '" data-perch="' + name + '" aria-hidden="true"><i class="ledge"></i></div>'; }
    function warrantyText() { return C.warrantyDays ? t('trust_warranty_days', { days: C.warrantyDays }) : t('trust_warranty'); }

    /* ---------- Головна ---------- */
    function sorted(list, sort) {
      return list.slice().sort(function (a, b) {
        if (sort === 'cheap') return a.price_usd - b.price_usd;
        if ((a._new || 0) !== (b._new || 0)) return (b._new || 0) - (a._new || 0);
        return a.date < b.date ? 1 : a.date > b.date ? -1 : b.price_usd - a.price_usd;
      });
    }
    function inStock() { return C.units.filter(function (u) { return !isSold(u); }); }

    function hero() {
      var list = sorted(inStock().filter(fresh), 'new');
      if (!list.length) list = sorted(inStock(), 'new');
      var u = list[0];
      if (!u) return '';
      var rail = list.slice(1, 9);
      return '<section class="hero" style="--tint:' + tint(u) + '" aria-labelledby="hero-h"><div class="wrap hero-in">' +
        '<div class="stage"><a class="hero-ex" href="' + esc(href(u)) + '" tabindex="-1" aria-hidden="true">' + exhibit(u, { tilt: 8, big: true, eager: true, cls: 'ex-hero' }) + '</a>' + perch('hero', 'perch-stage') + '<i class="ledge long" aria-hidden="true"></i></div>' +
        '<div class="hero-text"><p class="kicker"><i class="dot" aria-hidden="true"></i>' + T('hero_kicker') + ', ' + esc(fmtDate(u.date)) + '</p>' +
        '<h1 id="hero-h"><a href="' + esc(href(u)) + '">' + esc(u.model) + '</a></h1>' +
        '<p class="hero-sub">' + esc([u.memory ? u.memory + '\u00a0GB' : '', u.color, u.battery != null ? t('card_battery').toLowerCase() + ' ' + u.battery + '%' : ''].filter(Boolean).join(', ')) + '</p>' +
        '<div class="hero-cta"><button type="button" class="btn" data-want="' + esc(slug(u)) + '">' + T('cta_want') + '</button><a class="btn ghost" href="' + esc(href(u)) + '">' + T('cta_details') + '</a></div></div></div>' +
        (rail.length ? '<div class="rail-wrap"><div class="wrap"><h2 class="rail-h">' + T('rail_title') + '</h2></div><div class="rail" id="rail">' +
          rail.map(function (r) {
            return '<a class="rail-item" href="' + esc(href(r)) + '" style="--tint:' + tint(r) + '"><span class="rail-ph">' + photo(r) + '</span><span class="rail-t"><b>' + esc(short(r)) + '</b><span class="num">' + esc((r.memory ? r.memory + ' GB, ' : '') + money(uah(r.price_usd))) + '</span></span></a>';
          }).join('') + '</div></div>' : '') +
        '</section>';
    }

    function phones(state) {
      state = state || { filter: 'all', q: '', sort: 'new' };
      var all = inStock();
      var count = function (f) { return all.filter(function (u) { return f === 'all' ? true : f === '14' ? u.family <= 14 : String(u.family) === f; }).length; };
      var chips = [['all', t('chip_all')], ['17', '17'], ['16', '16'], ['15', '15'], ['14', t('chip_14_older')]].map(function (c) {
        var n = count(c[0]);
        return '<button type="button" class="chip" data-f="' + c[0] + '" aria-pressed="' + (state.filter === c[0]) + '"' + (n ? '' : ' disabled') + '>' + esc(c[1]) + ' <span class="n">' + n + '</span></button>';
      }).join('');
      return '<section class="sec" id="phones" aria-labelledby="ph-h"><div class="wrap">' +
        '<div class="sec-head"><div><h2 id="ph-h">' + T('list_title') + '</h2></div>' + perch('phones') + '</div>' +
        '<div class="controls"><div class="search" id="searchBox"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>' +
        '<label class="sr" for="q">' + T('search_label') + '</label><input id="q" type="search" autocomplete="off" enterkeyhint="search" placeholder="' + T('search_placeholder') + '" value="' + esc(state.q) + '"></div>' +
        '<div class="chips" role="group" id="chips">' + chips +
        '<button type="button" class="chip sort" id="sortBtn" aria-label="' + esc(t('sort_label') + ': ' + t(state.sort === 'new' ? 'sort_new' : 'sort_cheap')) + '"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 4v16M3.5 16.5 7 20l3.5-3.5M17 20V4M13.5 7.5 17 4l3.5 3.5"/></svg><span>' + T(state.sort === 'new' ? 'sort_new' : 'sort_cheap') + '</span></button></div></div>' +
        '<div class="grid" id="grid">' + gridHTML(state) + '</div>' +
        '<div class="empty" id="empty" hidden><h3>' + T('empty_title') + '</h3><p>' + T('empty_text') + '</p><a class="btn" id="emptyCta" target="_blank" rel="noopener" href="' + tgLink() + '">' + T('empty_cta') + '</a></div>' +
        '<div class="sold-wrap" id="soldWrap"' + (C.sold.length ? '' : ' hidden') + '><h3>' + T('sold_title') + '</h3><div class="grid">' + C.sold.map(card).join('') + '</div></div>' +
        '</div></section>';
    }
    function filtered(state) {
      return sorted(inStock().filter(function (u) {
        if (state.filter !== 'all') { if (state.filter === '14' ? u.family > 14 : String(u.family) !== state.filter) return false; }
        return typeof BSParse === 'undefined' || BSParse.matches(u, state.q);
      }), state.sort);
    }
    function gridHTML(state) { return filtered(state || { filter: 'all', q: '', sort: 'new' }).map(card).join(''); }

    /* ---------- Ремонт ---------- */
    var SVC = ['display', 'battery', 'back', 'housing'];
    var VAR_ORDER = ['notice', 'paired', 'no_notice', 'single'];
    function gens() {
      var g = [];
      C.repair.models.forEach(function (m) { var k = genOf(m); if (g.indexOf(k) === -1) g.push(k); });
      return g;
    }
    function genOf(m) { return /^SE/.test(m) ? 'SE' : /^X/.test(m) ? 'X' : /^Air/.test(m) || /17 Air/.test(m) ? '17' : m.split(' ')[0]; }
    function lens(m) {
      /* маленька схема камери: яка в тебе модель, видно з першого погляду */
      var c = 'fill="none" stroke="currentColor" stroke-width="1.3"';
      var o = '<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="1.5" y="1.5" width="13" height="13" rx="3.2" ' + c + '/>';
      if (/17 Pro/.test(m)) return o + '<rect x="1.5" y="1.5" width="13" height="5.6" rx="2" fill="currentColor" opacity=".18"/><circle cx="4.6" cy="4.3" r="1.5" ' + c + '/><circle cx="8" cy="4.3" r="1.5" ' + c + '/><circle cx="11.4" cy="4.3" r="1.5" ' + c + '/></svg>';
      if (/Air/.test(m)) return o + '<rect x="1.5" y="1.5" width="13" height="5" rx="2" fill="currentColor" opacity=".18"/><circle cx="5" cy="4" r="1.5" ' + c + '/></svg>';
      if (/Pro/.test(m)) return o + '<circle cx="5" cy="5" r="1.7" ' + c + '/><circle cx="5" cy="10.6" r="1.7" ' + c + '/><circle cx="10" cy="7.8" r="1.7" ' + c + '/></svg>';
      if (/^(1[1-7]|X(S| |$))/.test(m) || /^XS/.test(m) || m === 'X') return o + '<circle cx="5" cy="5" r="1.7" ' + c + '/><circle cx="' + (/^1[345]/.test(m) ? '10' : '5') + '" cy="' + (/^1[345]/.test(m) ? '10' : '10.4') + '" r="1.7" ' + c + '/></svg>';
      return o + '<circle cx="5" cy="5" r="1.8" ' + c + '/></svg>';
    }
    function ph3d(issue, tintHex) {
      return '<div class="p3-scene" aria-hidden="true"><div class="p3" data-issue="' + (issue || '') + '" style="--body:' + (tintHex || '#3A3A3E') + '">' +
        '<div class="p3-l l-back"><i class="cam"></i></div><div class="p3-l l-frame"></div><div class="p3-l l-batt"><i></i></div><div class="p3-l l-board"></div><div class="p3-l l-screen"><i class="island"></i></div>' +
        '</div><div class="p3-shadow"></div></div>';
    }
    function repairPrices(model) { var o = {}; SVC.forEach(function (s) { o[s] = C.repair.services[s][model] || null; }); return o; }
    function repair(st) {
      st = st || {};
      var gen = st.gen || (st.model ? genOf(st.model) : null);
      var models = gen ? C.repair.models.filter(function (m) { return genOf(m) === gen; }) : [];
      var res = '';
      if (!st.model) res = '<p class="r-hint">' + T('pick_model_first') + '</p>';
      else if (!st.issue) res = '<p class="r-hint">' + T('pick_issue') + '</p>';
      else {
        var v = C.repair.services[st.issue][st.model];
        if (!v) {
          res = '<div class="r-price"><b>' + T('repair_ask') + '</b></div>' +
            '<a class="btn" target="_blank" rel="noopener" href="' + esc(tgLink(t('msg_repair_ask', { model: st.model, issue: t('issue_' + st.issue).toLowerCase() }))) + '">' + T('repair_ask_cta') + '</a>';
        } else {
          var keys = VAR_ORDER.filter(function (k) { return v[k] != null; });
          var sel = keys.indexOf(st.variant) !== -1 ? st.variant : keys[0];
          var other = keys.length > 1 ? '<div class="r-other"><span>' + T('repair_other') + '</span>' + keys.map(function (k) {
            return '<button type="button" class="var" data-var="' + k + '" aria-pressed="' + (k === sel) + '"><span>' + T('var_' + k) + '</span> <b class="num">' + money(v[k]) + '</b></button>';
          }).join('') + '</div>' : '';
          var why = st.issue === 'battery' ? '<details class="why"><summary>' + T('repair_why') + '</summary><p>' + T('repair_battery_note') + '</p><p>' + T('repair_battery_advice') + '</p></details>'
            : (st.issue === 'display' && keys.length > 1 ? '<details class="why"><summary>' + T('repair_why') + '</summary><p>' + T('repair_display_note') + '</p></details>' : '');
          var msg = t('msg_repair', { service_acc: t('repair_' + st.issue + '_acc'), model: st.model, variant: sel === 'single' ? '' : ' (' + t('var_' + sel) + ')', price: String(v[sel]).replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0') });
          res = '<div class="r-price">' + (sel !== 'single' && keys.length > 1 ? '<span class="r-label">' + T('var_' + sel) + '</span>' : '') + '<b class="num" data-p="' + v[sel] + '">' + money(v[sel]) + '</b><p>' + T('simple_' + st.issue) + '</p></div>' + other + why +
            '<a class="btn" id="repairCta" target="_blank" rel="noopener" href="' + esc(tgLink(msg)) + '">' + T('repair_cta') + '</a>';
        }
      }
      return '<section class="sec" id="repair" aria-labelledby="rp-h"><div class="wrap">' +
        '<div class="sec-head"><div><h2 id="rp-h">' + T('repair_title2') + '</h2><p class="lead">' + T('repair_lead2') + '</p></div>' + perch('repair') + '</div>' +
        '<div class="r-box"><div class="r-visual">' + ph3d(st.issue, null) + '</div>' +
        '<div class="r-step r-s1"><h3><span class="r-n">1</span>' + T('step_model') + '</h3><div class="gens" role="group" aria-label="' + T('gen_label') + '">' +
        gens().map(function (g) { return '<button type="button" class="gen" data-gen="' + g + '" aria-pressed="' + (g === gen) + '">' + g + '</button>'; }).join('') + '</div>' +
        (models.length ? '<div class="models">' + models.map(function (m) { return '<button type="button" class="mdl" data-model="' + esc(m) + '" aria-pressed="' + (m === st.model) + '">' + lens(m) + '<span>' + esc(m) + '</span></button>'; }).join('') + '</div>' : '') + '</div>' +
        '<div class="r-step r-s2' + (st.model ? '' : ' off') + '"><h3><span class="r-n">2</span>' + T('step_issue') + '</h3><div class="issues">' +
        SVC.map(function (s) { return '<button type="button" class="issue" data-issue="' + s + '" aria-pressed="' + (s === st.issue) + '"' + (st.model ? '' : ' disabled') + '>' + ISSUE_ICON[s] + '<span>' + T('issue_' + s) + '</span></button>'; }).join('') + '</div></div>' +
        '<div class="r-step r-res" aria-live="polite"><h3><span class="r-n">3</span>' + T('step_price') + (st.model ? ': iPhone ' + esc(st.model) : '') + (st.model && st.issue ? ', ' + esc(t('repair_' + st.issue).toLowerCase()) : '') + '</h3>' + res + '<small class="src">' + T('repair_source') + '</small></div>' +
        '</div></div></section>';
    }
    var ISSUE_ICON = {
      display: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" aria-hidden="true"><rect x="6" y="2.5" width="12" height="19" rx="2.6"/><path d="M9 7l3 3.5-2 2.5 4 4M12 10.5l3.5-1.5"/></svg>',
      battery: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="7" width="16" height="10" rx="2.4"/><path d="M21 10.5v3"/><rect x="5.5" y="9.5" width="3" height="5" rx=".6" fill="currentColor"/></svg>',
      back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" aria-hidden="true"><rect x="6" y="2.5" width="12" height="19" rx="2.6"/><rect x="8" y="4.5" width="4.5" height="4.5" rx="1.2"/><path d="M11 13l2.5 2-1.5 2.5 2.5 2"/></svg>',
      housing: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" aria-hidden="true"><rect x="6" y="2.5" width="12" height="19" rx="2.6"/><path d="M4 8v3M4 13v2M18 6.5l2 1.5"/></svg>'
    };

    function more() {
      var tg = 'https://t.me/' + TG;
      return '<section class="sec" id="more" aria-labelledby="mo-h"><div class="wrap"><div class="sec-head"><div><h2 id="mo-h">' + T('more_title') + '</h2></div>' + perch('more') + '</div><div class="tiles">' +
        '<article class="tile wide"><h3>' + T('more_new_title') + '</h3><p>' + T('more_new_text') + '</p><a href="' + esc(tgLink(t('msg_new'))) + '" target="_blank" rel="noopener">' + T('more_new_cta') + '</a></article>' +
        '<article class="tile"><h3>' + T('more_stations_title') + '</h3><dl class="prices"><div><dt>' + T('more_sako') + '</dt><dd class="num">' + money(33000) + '</dd></div><div><dt>' + T('more_marstek') + '</dt><dd class="num">' + money(64000) + '</dd></div></dl><a href="' + tg + '" target="_blank" rel="noopener">' + T('more_cta') + '</a></article>' +
        '<article class="tile"><h3>' + T('more_dyson_title') + '</h3><p>' + T('more_dyson_text') + '</p><a href="' + tg + '" target="_blank" rel="noopener">' + T('more_cta') + '</a></article>' +
        '<article class="tile"><h3>' + T('more_order_title') + '</h3><p>' + T('more_order_text') + '</p><a href="' + tg + '" target="_blank" rel="noopener">' + T('more_cta') + '</a></article>' +
        '<article class="tile"><h3>' + T('more_acc_title') + '</h3><p>' + T('more_acc_text') + '</p><a href="' + tg + '" target="_blank" rel="noopener">' + T('more_cta') + '</a></article>' +
        '</div>' +
        '<div class="trust"><div>' + T('trust_range') + '</div><div>' + esc(nb(warrantyText())) + '</div><div>' + T('trust_delivery2') + '</div><div>' + T('trust_store') + '</div></div>' +
        '<figure class="review"><blockquote lang="uk">' + esc(C.i18n.uk.review_text) + '</blockquote><figcaption>' + T('review_caption') + '</figcaption></figure>' +
        '</div></section>';
    }
    function esim() {
      return '<section class="sec" id="esim" aria-labelledby="es-h"><div class="wrap"><div class="sec-head"><div><h2 id="es-h">' + T('esim_title') + '</h2><p class="lead">' + T('esim_lead') + '</p></div></div><div class="myths">' +
        [1, 2, 3, 4, 5, 6].map(function (i) { return '<details class="myth"><summary>' + T('esim_m' + i + '_q') + '</summary><p><b>' + T('esim_truth') + ':</b> ' + esc(t('esim_m' + i + '_a')) + '</p></details>'; }).join('') +
        '</div></div></section>';
    }
    function contacts() {
      return '<section class="sec" id="contacts" aria-labelledby="ct-h"><div class="wrap"><div class="sec-head"><div><h2 id="ct-h">' + T('contacts_title') + '</h2></div>' + perch('contacts') + '</div><div class="contact">' +
        '<p class="status" id="status"><i aria-hidden="true"></i><span>' + T('hours') + '</span></p><address>' + T('address') + '</address>' +
        '<div class="links"><a class="btn" href="https://t.me/' + TG + '" target="_blank" rel="noopener">' + T('btn_tg_write') + '</a>' +
        '<a class="btn ghost" href="https://www.google.com/maps/search/?api=1&amp;query=%D0%9C%D0%B0%D1%80%D1%96%D1%83%D0%BF%D0%BE%D0%BB%D1%8C%D1%81%D1%8C%D0%BA%D0%B0+47+%D0%9C%D0%B8%D0%BA%D0%BE%D0%BB%D0%B0%D1%97%D0%B2" target="_blank" rel="noopener">' + T('btn_route') + '</a>' +
        '<a class="btn ghost" href="https://t.me/black_store_mk" target="_blank" rel="noopener">' + T('btn_tg_channel') + '</a>' +
        '<a class="btn ghost" href="https://www.instagram.com/black_store_mk/" target="_blank" rel="noopener">' + T('btn_instagram') + '</a></div></div></div></section>';
    }

    function home(state) {
      return header() + '<main id="main">' + hero() + phones(state && state.list) + repair(state && state.repair) + more() + esim() + contacts() + '</main>' + footer();
    }

    /* ---------- Сторінка телефону ---------- */
    function product(u) {
      var sold = isSold(u);
      var rows = [];
      if (u.memory) rows.push([t('detail_memory'), u.memory + ' GB']);
      if (u.color) rows.push([t('detail_color'), u.color]);
      if (u.battery != null) rows.push([t('detail_battery'), u.battery + '%']);
      if (u.cycles != null) rows.push([t('detail_cycles'), String(u.cycles)]);
      if (u.sim) rows.push([t('detail_sim'), t('sim_' + u.sim)]);
      if (u.condition) rows.push([t('detail_condition'), t('cond_' + u.condition)]);
      var status = sold ? t('status_sold') : fresh(u) ? t('status_in') : t('status_ask');
      var sim = inStock().filter(function (x) { return x !== u; }).sort(function (a, b) {
        var da = Math.abs(a.family - u.family) * 400 + Math.abs(a.price_usd - u.price_usd); var db = Math.abs(b.family - u.family) * 400 + Math.abs(b.price_usd - u.price_usd); return da - db;
      }).slice(0, 4);
      var s = seo(u);
      var shareUrl = C.siteUrl + 'iphone/' + slug(u) + '/';
      return header() + '<main id="main" class="pg" style="--tint:' + tint(u) + '">' +
        '<div class="wrap"><a class="crumb" href="' + esc(homeHref('phones')) + '"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>' + T('back_all') + '</a></div>' +
        '<article class="wrap product' + (sold ? ' is-sold' : '') + '">' +
        '<div class="stage p-stage"><div class="p-ex">' + exhibit(u, { tilt: 8, big: true, eager: true, vt: true, cls: 'ex-page' }) + '</div>' + perch(sold ? 'sold' : 'product', 'perch-stage') + '<i class="ledge long" aria-hidden="true"></i></div>' +
        '<div class="p-info"><p class="status' + (fresh(u) && !sold ? ' open' : '') + '"><i aria-hidden="true"></i><span>' + esc(status) + (u.date ? '. ' + esc(t('card_added', { date: fmtDate(u.date) })) : '') + '</span></p>' +
        '<h1>' + esc(title(u)) + (u.color ? '<span class="h-sub">' + esc(u.color) + '</span>' : '') + '</h1>' +
        '<p class="p-price num">' + (u.old_usd ? '<s data-usd="' + u.old_usd + '">' + money(uah(u.old_usd)) + '</s> ' : '') + '<b data-usd="' + u.price_usd + '">' + money(uah(u.price_usd)) + '</b></p>' +
        (sold ? '<p class="note">' + T('sold_note') + '</p>' :
          '<div class="p-cta"><button type="button" class="btn" data-want="' + esc(slug(u)) + '">' + T('cta_want') + '</button><button type="button" class="btn ghost" data-share="' + esc(slug(u)) + '" data-url="' + esc(shareUrl) + '">' + T('share') + '</button></div>') +
        '<dl class="specs">' + rows.map(function (r) { return '<div><dt>' + esc(r[0]) + '</dt><dd>' + esc(r[1]) + '</dd></div>'; }).join('') + '</dl>' +
        '<p class="note">' + esc(u.warranty ? t('warranty_' + u.warranty) : warrantyText()) + '. ' + esc(t('detail_price_note', { rate: rateLabel() })) + '</p>' +
        (u.post ? '<button type="button" class="tg-post" data-video="' + u.post + '"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5.5v13l10.5-6.5z"/></svg>' + T('tg_video') + '</button>' : '') +
        '</div></article>' +
        (sim.length ? '<section class="sec similar" aria-labelledby="sm-h"><div class="wrap"><div class="sec-head"><h2 id="sm-h">' + T('similar_title') + '</h2></div><div class="grid">' + sim.map(card).join('') + '</div></div></section>' : '') +
        '</main>' + footer();
    }
    function serp(title, url, desc) {
      return '<div class="serp"><div class="u"><i>BS</i><span>BLACK STORE<br><em>' + esc(url.replace(/^https?:\/\//, '').replace(/\/$/, '').split('/').join(' › ')) + '</em></span></div><div class="t">' + esc(title) + '</div><div class="s">' + esc(desc) + '</div></div>';
    }

    function bySlug(s) { return C.units.concat(C.sold).filter(function (u) { return slug(u) === s; })[0]; }

    return {
      t: t, T: T, nb: nb, esc: esc, money: money, uah: uah, fresh: fresh, fmtDate: fmtDate, rateLabel: rateLabel, slug: slug, href: href, tint: tint,
      tag: tag, card: card, home: home, product: product, repair: repair, gridHTML: gridHTML, filtered: filtered, seo: seo, serp: serp, wantText: wantText,
      tgLink: tgLink, bySlug: bySlug, perch: perch, inStock: inStock, footer: footer, header: header, img: img, genOf: genOf, cfg: C
    };
  }
  return { make: make, esc: esc, TINT: TINT };
})();
if (typeof module !== 'undefined') module.exports = BS;
