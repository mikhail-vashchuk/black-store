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

    function card(u, why) {
      var sold = isSold(u);
      var badge = sold ? '<span class="badge">' + T('status_sold') + '</span>' : !fresh(u) ? '<span class="badge">' + T('status_ask') + '</span>' :
        why ? '<span class="badge why">' + esc(why) + '</span>' : (u.gift === 'glass' ? '<span class="badge light">' + T('gift_glass') + '</span>' : '');
      return '<article class="card' + (sold ? ' is-sold' : '') + '" id="c-' + esc(slug(u)) + '" style="--tint:' + tint(u) + '">' +
        '<a class="card-link" href="' + esc(href(u)) + '" aria-label="' + esc(title(u) + (u.color ? ', ' + u.color : '') + ', ' + money(uah(u.price_usd))) + '">' +
        exhibit(u, { tilt: 5, vt: false }) + '</a>' + (badge ? '<div class="badges">' + badge + '</div>' : '') +
        '<p class="card-meta">' + esc(meta(u)) + '&nbsp;</p>' +
        '</article>';
    }

    /* ---------- Шапка й підвал ---------- */
    function header() {
      return '<header class="top"><div class="wrap">' +
        '<a class="logo" id="logo" href="' + esc(homeHref()) + '" aria-label="BLACK STORE">' + mono('t', true) + '<span class="logo-wm" aria-hidden="true"><span class="wm-b">BLACK</span><span class="wm-s">STORE</span></span></a>' +
        '<nav class="nav" aria-label="BLACK STORE">' + chapLinks() + '</nav>' +
        '<div class="tools"><div class="langs" role="group" aria-label="' + T('lang_label') + '">' + langBtns() + '</div>' +
        '<a class="icon-btn tg" href="https://t.me/' + TG + '" target="_blank" rel="noopener" aria-label="Telegram"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M21.6 4.2 2.9 11.4c-1.3.5-1.3 1.2-.2 1.5l4.8 1.5 1.8 5.6c.2.6.4.8.8.8s.6-.2.9-.5l2.3-2.2 4.8 3.5c.9.5 1.5.2 1.7-.8l3.1-14.7c.3-1.3-.5-1.9-1.3-1.5zM9.2 14.1l9-5.7c.4-.3.8-.1.5.2l-7.4 6.7-.3 3.2-1.8-4.4z"/></svg></a>' +
        '<button type="button" class="icon-btn menu-btn" id="menuBtn" aria-haspopup="dialog" aria-label="' + T('menu') + '"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true"><path d="M5 8.5h14M5 15.5h14"/></svg></button>' +
        '</div></div></header>';
    }
    function langBtns() { return ['uk', 'ru', 'en'].map(function (l) { return '<button type="button" data-lang="' + l + '" aria-pressed="' + (l === C.lang) + '">' + (l === 'uk' ? 'UA' : l.toUpperCase()) + '</button>'; }).join(''); }
    /* меню на телефоні: розділи, мова, тема, контакти — усе, що не потрібно на першому екрані */
    function menu(theme) {
      return '<nav class="menu" aria-label="' + T('menu') + '"><div class="menu-links">' + CHAPS.map(function (c) { return '<a href="' + esc(homeHref(c[0])) + '" data-chap="' + c[0] + '">' + T(c[1]) + '</a>'; }).join('') + '</div>' +
        '<div class="menu-row"><span>' + T('lang_title') + '</span><div class="langs">' + langBtns() + '</div></div>' +
        '<div class="menu-row"><span>' + T('theme_title') + '</span><div class="langs">' + ['dark', 'light'].map(function (th) { return '<button type="button" data-theme-set="' + th + '" aria-pressed="' + (th === theme) + '">' + T('theme_' + th) + '</button>'; }).join('') + '</div></div>' +
        '<div class="menu-foot"><a href="https://t.me/' + TG + '" target="_blank" rel="noopener">Telegram</a><a href="https://www.instagram.com/black_store_mk/" target="_blank" rel="noopener">Instagram</a><span>' + T('address_short') + '</span></div></nav>';
    }
    var CHAPS = [['phones', 'nav_phones'], ['repair', 'nav_repair'], ['more', 'nav_more_s'], ['contacts', 'nav_contacts']];
    function chapLinks() { return CHAPS.map(function (c) { return '<a href="' + esc(homeHref(c[0])) + '" data-chap="' + c[0] + '">' + T(c[1]) + '</a>'; }).join(''); }
    function footer() {
      return '<footer class="foot"><div class="wrap ft"><div class="ft-brand">' + mono('f', true) + '<div><p class="tagline">' + T('footer_tagline') + '</p><p>' + esc(t('footer_rate', { rate: rateLabel() })) + '</p><p class="ft-copy">© ' + String(C.today || '').slice(0, 4) + ' BLACK STORE, ' + T('city') + '</p></div></div>' +
        '<div class="ft-links"><button type="button" class="ft-theme" data-theme-toggle="1"><svg class="i-sun" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6"/></svg><svg class="i-moon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/></svg><span>' + T('theme_title') + '</span></button><a href="https://t.me/black_store_mk" target="_blank" rel="noopener">Telegram</a><a href="https://www.instagram.com/black_store_mk/" target="_blank" rel="noopener">Instagram</a></div></div></footer>';
    }
    function fmtWhen(iso) {
      var d = new Date(iso), p = {};
      try { new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Kyiv', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false }).formatToParts(d).forEach(function (x) { p[x.type] = x.value; }); }
      catch (e) { return iso.slice(0, 10); }
      return fmtDate(p.year + '-' + p.month + '-' + p.day) + (C.lang === 'en' ? ', ' : C.lang === 'ru' ? ' в ' : ' о ') + p.hour + ':' + p.minute;
    }
    /* ---------- Знак BLACK STORE: монограма BS у розімкненому кільці (за логотипом Армена з Telegram).
       Літери — контури шрифту Italiana (SIL OFL), див. brand/build_mono.py ---------- */
    var MONO = { B: 'M262 251.4Q339.9 246 399.6 246Q565.5 246 565.5 356.8Q565.5 398.4 541.3 428.3Q517.1 458.2 464.1 468.9Q515.1 475 544.7 499.8Q574.2 524.6 574.2 586.4Q574.2 716 408.4 716H262ZM317.7 709.3H408.4Q468.1 709.3 493.3 678.1Q518.5 646.8 518.5 582.4Q518.5 517.9 493 496.4Q467.5 475 417.1 473.6H317.7ZM399.6 252.7Q360.7 252.7 317.7 257.4V466.9H417.1Q511.8 462.9 511.8 358.1Q511.8 307.1 483.6 279.9Q455.4 252.7 399.6 252.7Z', S: 'M679.9 499Q620 475.9 567 475.9Q514 475.9 484.4 498.3Q454.8 520.7 454.8 560.2Q454.8 608.2 504.8 634.5Q527.2 645.7 553.9 655.3Q580.5 664.8 607.5 676.6Q634.5 688.5 656.8 703.6Q679.2 718.8 693 745.4Q706.9 772.1 706.9 813.2Q706.9 854.3 683.8 883.3Q660.8 912.3 628.2 922.5Q595.6 932.7 552.2 932.7Q471.3 932.7 414 892.5L417.3 887.2Q439 904.4 473.6 915.2Q508.1 926.1 544.3 926.1Q597.6 926.1 635.5 901.4Q673.3 876.7 673.3 828.7Q673.3 776 623.3 746.4Q600.9 733.2 574.3 722.1Q547.6 710.9 520.6 698.7Q493.6 686.5 471.3 671.4Q421.2 638.5 421.2 577.9Q421.2 529.9 453.5 499.9Q485.7 470 550.6 470Q615.4 470 682.5 492.4Z', ring: 'M293.4 888.5A440 440 0 1 1 758.6 856.0' };
    function mono(id, small) {
      var u = 'm' + id;
      return '<svg class="mono' + (small ? ' sm' : '') + '" viewBox="0 0 1000 1000" aria-hidden="true" focusable="false"><defs>' +
        '<linearGradient id="' + u + 'v" x1="0" y1="0" x2=".32" y2="1"><stop class="v1" offset="0"/><stop class="v2" offset=".42"/><stop class="v3" offset=".72"/><stop class="v4" offset="1"/></linearGradient>' +
        '<linearGradient id="' + u + 'c" x1="0" y1="0" x2=".28" y2="1"><stop class="c1" offset="0"/><stop class="c2" offset=".5"/><stop class="c3" offset="1"/></linearGradient>' +
        '<linearGradient id="' + u + 'r" x1="0" y1=".2" x2="1" y2=".6"><stop class="r1" offset="0"/><stop class="r2" offset=".5"/><stop class="r3" offset="1"/></linearGradient>' +
        '<linearGradient id="' + u + 'f" x1="0" y1="0" x2="0" y2="1"><stop offset=".6" stop-color="#fff"/><stop offset=".94" stop-color="#fff" stop-opacity="0"/></linearGradient>' +
        '<mask id="' + u + 'm" maskUnits="userSpaceOnUse" x="0" y="0" width="1000" height="1000"><rect width="1000" height="1000" fill="url(#' + u + 'f)"/></mask>' +
        '<mask id="' + u + 'k" maskUnits="userSpaceOnUse" x="0" y="0" width="1000" height="1000"><rect width="1000" height="1000" fill="#fff"/><path d="' + MONO.S + '" stroke="#000" stroke-width="26" stroke-linejoin="round"/></mask>' +
        (small ? '' : '<clipPath id="' + u + 'l"><path d="' + MONO.B + '"/><path d="' + MONO.S + '"/></clipPath><linearGradient id="' + u + 'g" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".8"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>') +
        '</defs><path class="m-ring" d="' + MONO.ring + '" pathLength="1" fill="none" stroke="url(#' + u + 'r)" stroke-width="' + (small ? 34 : 4.5) + '" stroke-linecap="round" mask="url(#' + u + 'm)"/>' +
        '<path class="m-b" d="' + MONO.B + '" fill="url(#' + u + 'v)" mask="url(#' + u + 'k)"/>' +
        (small ? '' : '<path class="m-sl" d="' + MONO.S + '" pathLength="1" fill="none" stroke="url(#' + u + 'c)" stroke-width="3"/>') +
        '<path class="m-s" d="' + MONO.S + '" fill="url(#' + u + 'c)"/>' +
        (small ? '' : '<g clip-path="url(#' + u + 'l)"><g transform="skewX(-18)"><rect class="m-band" x="-300" y="-100" width="260" height="1200" fill="url(#' + u + 'g)"/></g></g>') +
        '</svg>';
    }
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

    /* ---------- Підбір: бюджет і «що важливо» фільтрують той самий список ---------- */
    var WANTS = ['camera', 'battery', 'big', 'mem'];
    function isPro(u) { return /Pro/.test(u.model); }
    function isBig(u) { return /Max|Plus/.test(u.model); }
    function budgetRange() {
      var ps = inStock().map(function (u) { return uah(u.price_usd); }).sort(function (a, b) { return a - b; });
      if (!ps.length) return { min: 10000, max: 60000 };
      var min = Math.ceil(ps[0] / 1000) * 1000, max = Math.ceil(ps[ps.length - 1] / 1000) * 1000;
      return { min: Math.min(min, max - 1000), max: max };
    }
    /* 0 — будь-який бюджет: повзунок у крайньому правому положенні */
    function budgetOf(st) { var b = st && +st.budget; return b && b < budgetRange().max ? b : 0; }
    function budgetText(b) { return b ? t('budget_upto', { sum: money(b) }) : t('budget_any'); }
    function filterCount(st) { var w = (st && st.wants) || {}; return WANTS.filter(function (k) { return w[k]; }).length + (st && st.color ? 1 : 0); }
    function interacting(st) { var w = (st && st.wants) || {}; return !!budgetOf(st) || WANTS.some(function (k) { return w[k]; }); }
    function score(u, w, bud) {
      var sc = u.family * 10 + (isPro(u) ? 6 : 0) + (isBig(u) ? 2 : 0) + ((u.battery || 85) - 85) * (w.battery ? 1.2 : 0.35) + Math.log((u.memory || 128) / 128) / Math.LN2 * 2;
      return sc - uah(u.price_usd) / bud * 2 - (fresh(u) ? 0 : 8);
    }
    function reasons(u, all) {
      var r = [], p = uah(u.price_usd);
      var newest = Math.max.apply(null, all.map(function (x) { return x.family; }));
      var pros = all.filter(isPro).map(function (x) { return uah(x.price_usd); });
      var cheapest = Math.min.apply(null, all.map(function (x) { return uah(x.price_usd); }));
      var bestBat = Math.max.apply(null, all.map(function (x) { return x.battery || 0; }));
      if (all.length > 1 && u.family === newest) r.push(t('why_newest'));
      if (isPro(u) && pros.length > 1 && p === Math.min.apply(null, pros)) r.push(t('why_cheap_pro'));
      if (u.battery >= 95 && u.battery === bestBat) r.push(t('why_battery', { b: u.battery }));
      if (p === cheapest && all.length > 1) r.push(t('why_cheapest'));
      if (u.old_usd) r.push(t('why_discount', { d: money(uah(u.old_usd) - p) }));
      if (u.gift === 'glass') r.push(t('gift_glass'));
      return r;
    }
    /* перші три картки під фільтром пояснюють, чому саме вони */
    function whys(list, st) {
      if (!interacting(st)) return [];
      var used = {};
      return list.slice(0, 3).map(function (u) {
        var c = reasons(u, list).concat(t(isPro(u) ? 'why_pro' : 'why_value'));
        for (var i = 0; i < c.length; i++) if (!used[c[i]]) { used[c[i]] = 1; return c[i]; }
        return '';
      });
    }
    var GARLAND = '<svg class="garland" viewBox="0 0 1200 48" preserveAspectRatio="xMidYMin slice" aria-hidden="true"><path d="M-10 6 L0.2 6.2 L10.3 7.0 L20.5 8.1 L30.7 9.6 L40.8 11.5 L51.0 13.6 L61.2 15.9 L71.3 18.1 L81.5 20.4 L91.7 22.5 L101.8 24.4 L112.0 25.9 L122.2 27.0 L132.3 27.8 L142.5 28.0 L152.7 27.8 L162.8 27.0 L173.0 25.9 L183.2 24.4 L193.3 22.5 L203.5 20.4 L213.7 18.1 L223.8 15.9 L234.0 13.6 L244.2 11.5 L254.3 9.6 L264.5 8.1 L274.7 7.0 L284.8 6.2 L295.0 6.0 L305.2 6.2 L315.3 7.0 L325.5 8.1 L335.7 9.6 L345.8 11.5 L356.0 13.6 L366.2 15.9 L376.3 18.1 L386.5 20.4 L396.7 22.5 L406.8 24.4 L417.0 25.9 L427.2 27.0 L437.3 27.8 L447.5 28.0 L457.7 27.8 L467.8 27.0 L478.0 25.9 L488.2 24.4 L498.3 22.5 L508.5 20.4 L518.7 18.1 L528.8 15.9 L539.0 13.6 L549.2 11.5 L559.3 9.6 L569.5 8.1 L579.7 7.0 L589.8 6.2 L600.0 6.0 L610.2 6.2 L620.3 7.0 L630.5 8.1 L640.7 9.6 L650.8 11.5 L661.0 13.6 L671.2 15.9 L681.3 18.1 L691.5 20.4 L701.7 22.5 L711.8 24.4 L722.0 25.9 L732.2 27.0 L742.3 27.8 L752.5 28.0 L762.7 27.8 L772.8 27.0 L783.0 25.9 L793.2 24.4 L803.3 22.5 L813.5 20.4 L823.7 18.1 L833.8 15.9 L844.0 13.6 L854.2 11.5 L864.3 9.6 L874.5 8.1 L884.7 7.0 L894.8 6.2 L905.0 6.0 L915.2 6.2 L925.3 7.0 L935.5 8.1 L945.7 9.6 L955.8 11.5 L966.0 13.6 L976.2 15.9 L986.3 18.1 L996.5 20.4 L1006.7 22.5 L1016.8 24.4 L1027.0 25.9 L1037.2 27.0 L1047.3 27.8 L1057.5 28.0 L1067.7 27.8 L1077.8 27.0 L1088.0 25.9 L1098.2 24.4 L1108.3 22.5 L1118.5 20.4 L1128.7 18.1 L1138.8 15.9 L1149.0 13.6 L1159.2 11.5 L1169.3 9.6 L1179.5 8.1 L1189.7 7.0 L1199.8 6.2 L1210.0 6.0" fill="none" stroke="#3a3632" stroke-width="1.2"/><g class="b g0" style="--d:0.00s;--on:0.350s"><rect x="1.1" y="6.4" width="3.2" height="3" rx=".6" fill="#2b2b2b"/><ellipse cx="2.7" cy="13.9" rx="3.4" ry="4.8"/></g><g class="b g1" style="--d:0.37s;--on:0.366s"><rect x="26.5" y="9.2" width="3.2" height="3" rx=".6" fill="#2b2b2b"/><ellipse cx="28.1" cy="16.7" rx="3.4" ry="4.8"/></g><g class="b g2" style="--d:0.74s;--on:0.382s"><rect x="51.9" y="14.2" width="3.2" height="3" rx=".6" fill="#2b2b2b"/><ellipse cx="53.5" cy="21.7" rx="3.4" ry="4.8"/></g><g class="b g0" style="--d:1.11s;--on:0.398s"><rect x="77.4" y="19.8" width="3.2" height="3" rx=".6" fill="#2b2b2b"/><ellipse cx="79.0" cy="27.3" rx="3.4" ry="4.8"/></g><g class="b g1" style="--d:1.48s;--on:0.414s"><rect x="102.8" y="24.8" width="3.2" height="3" rx=".6" fill="#2b2b2b"/><ellipse cx="104.4" cy="32.3" rx="3.4" ry="4.8"/></g><g class="b g2" style="--d:1.85s;--on:0.430s"><rect x="128.2" y="27.6" width="3.2" height="3" rx=".6" fill="#2b2b2b"/><ellipse cx="129.8" cy="35.1" rx="3.4" ry="4.8"/></g><g class="b g0" style="--d:2.22s;--on:0.446s"><rect x="153.6" y="27.6" width="3.2" height="3" rx=".6" fill="#2b2b2b"/><ellipse cx="155.2" cy="35.1" rx="3.4" ry="4.8"/></g><g class="b g1" style="--d:2.59s;--on:0.462s"><rect x="179.0" y="24.8" width="3.2" height="3" rx=".6" fill="#2b2b2b"/><ellipse cx="180.6" cy="32.3" rx="3.4" ry="4.8"/></g><g class="b g2" style="--d:2.96s;--on:0.478s"><rect x="204.4" y="19.8" width="3.2" height="3" rx=".6" fill="#2b2b2b"/><ellipse cx="206.0" cy="27.3" rx="3.4" ry="4.8"/></g><g class="b g0" style="--d:0.33s;--on:0.494s"><rect x="229.9" y="14.2" width="3.2" height="3" rx=".6" fill="#2b2b2b"/><ellipse cx="231.5" cy="21.7" rx="3.4" ry="4.8"/></g><g class="b g1" style="--d:0.70s;--on:0.510s"><rect x="255.3" y="9.2" width="3.2" height="3" rx=".6" fill="#2b2b2b"/><ellipse cx="256.9" cy="16.7" rx="3.4" ry="4.8"/></g><g class="b g2" style="--d:1.07s;--on:0.526s"><rect x="280.7" y="6.4" width="3.2" height="3" rx=".6" fill="#2b2b2b"/><ellipse cx="282.3" cy="13.9" rx="3.4" ry="4.8"/></g><g class="b g0" style="--d:1.44s;--on:0.542s"><rect x="306.1" y="6.4" width="3.2" height="3" rx=".6" fill="#2b2b2b"/><ellipse cx="307.7" cy="13.9" rx="3.4" ry="4.8"/></g><g class="b g1" style="--d:1.81s;--on:0.558s"><rect x="331.5" y="9.2" width="3.2" height="3" rx=".6" fill="#2b2b2b"/><ellipse cx="333.1" cy="16.7" rx="3.4" ry="4.8"/></g><g class="b g2" style="--d:2.18s;--on:0.574s"><rect x="356.9" y="14.2" width="3.2" height="3" rx=".6" fill="#2b2b2b"/><ellipse cx="358.5" cy="21.7" rx="3.4" ry="4.8"/></g><g class="b g0" style="--d:2.55s;--on:0.590s"><rect x="382.4" y="19.8" width="3.2" height="3" rx=".6" fill="#2b2b2b"/><ellipse cx="384.0" cy="27.3" rx="3.4" ry="4.8"/></g><g class="b g1" style="--d:2.92s;--on:0.606s"><rect x="407.8" y="24.8" width="3.2" height="3" rx=".6" fill="#2b2b2b"/><ellipse cx="409.4" cy="32.3" rx="3.4" ry="4.8"/></g><g class="b g2" style="--d:0.29s;--on:0.622s"><rect x="433.2" y="27.6" width="3.2" height="3" rx=".6" fill="#2b2b2b"/><ellipse cx="434.8" cy="35.1" rx="3.4" ry="4.8"/></g><g class="b g0" style="--d:0.66s;--on:0.638s"><rect x="458.6" y="27.6" width="3.2" height="3" rx=".6" fill="#2b2b2b"/><ellipse cx="460.2" cy="35.1" rx="3.4" ry="4.8"/></g><g class="b g1" style="--d:1.03s;--on:0.654s"><rect x="484.0" y="24.8" width="3.2" height="3" rx=".6" fill="#2b2b2b"/><ellipse cx="485.6" cy="32.3" rx="3.4" ry="4.8"/></g><g class="b g2" style="--d:1.40s;--on:0.670s"><rect x="509.4" y="19.8" width="3.2" height="3" rx=".6" fill="#2b2b2b"/><ellipse cx="511.0" cy="27.3" rx="3.4" ry="4.8"/></g><g class="b g0" style="--d:1.77s;--on:0.686s"><rect x="534.9" y="14.2" width="3.2" height="3" rx=".6" fill="#2b2b2b"/><ellipse cx="536.5" cy="21.7" rx="3.4" ry="4.8"/></g><g class="b g1" style="--d:2.14s;--on:0.702s"><rect x="560.3" y="9.2" width="3.2" height="3" rx=".6" fill="#2b2b2b"/><ellipse cx="561.9" cy="16.7" rx="3.4" ry="4.8"/></g><g class="b g2" style="--d:2.51s;--on:0.718s"><rect x="585.7" y="6.4" width="3.2" height="3" rx=".6" fill="#2b2b2b"/><ellipse cx="587.3" cy="13.9" rx="3.4" ry="4.8"/></g><g class="b g0" style="--d:2.88s;--on:0.734s"><rect x="611.1" y="6.4" width="3.2" height="3" rx=".6" fill="#2b2b2b"/><ellipse cx="612.7" cy="13.9" rx="3.4" ry="4.8"/></g><g class="b g1" style="--d:0.25s;--on:0.750s"><rect x="636.5" y="9.2" width="3.2" height="3" rx=".6" fill="#2b2b2b"/><ellipse cx="638.1" cy="16.7" rx="3.4" ry="4.8"/></g><g class="b g2" style="--d:0.62s;--on:0.766s"><rect x="661.9" y="14.2" width="3.2" height="3" rx=".6" fill="#2b2b2b"/><ellipse cx="663.5" cy="21.7" rx="3.4" ry="4.8"/></g><g class="b g0" style="--d:0.99s;--on:0.782s"><rect x="687.4" y="19.8" width="3.2" height="3" rx=".6" fill="#2b2b2b"/><ellipse cx="689.0" cy="27.3" rx="3.4" ry="4.8"/></g><g class="b g1" style="--d:1.36s;--on:0.798s"><rect x="712.8" y="24.8" width="3.2" height="3" rx=".6" fill="#2b2b2b"/><ellipse cx="714.4" cy="32.3" rx="3.4" ry="4.8"/></g><g class="b g2" style="--d:1.73s;--on:0.814s"><rect x="738.2" y="27.6" width="3.2" height="3" rx=".6" fill="#2b2b2b"/><ellipse cx="739.8" cy="35.1" rx="3.4" ry="4.8"/></g><g class="b g0" style="--d:2.10s;--on:0.830s"><rect x="763.6" y="27.6" width="3.2" height="3" rx=".6" fill="#2b2b2b"/><ellipse cx="765.2" cy="35.1" rx="3.4" ry="4.8"/></g><g class="b g1" style="--d:2.47s;--on:0.846s"><rect x="789.0" y="24.8" width="3.2" height="3" rx=".6" fill="#2b2b2b"/><ellipse cx="790.6" cy="32.3" rx="3.4" ry="4.8"/></g><g class="b g2" style="--d:2.84s;--on:0.862s"><rect x="814.4" y="19.8" width="3.2" height="3" rx=".6" fill="#2b2b2b"/><ellipse cx="816.0" cy="27.3" rx="3.4" ry="4.8"/></g><g class="b g0" style="--d:0.21s;--on:0.878s"><rect x="839.9" y="14.2" width="3.2" height="3" rx=".6" fill="#2b2b2b"/><ellipse cx="841.5" cy="21.7" rx="3.4" ry="4.8"/></g><g class="b g1" style="--d:0.58s;--on:0.894s"><rect x="865.3" y="9.2" width="3.2" height="3" rx=".6" fill="#2b2b2b"/><ellipse cx="866.9" cy="16.7" rx="3.4" ry="4.8"/></g><g class="b g2" style="--d:0.95s;--on:0.910s"><rect x="890.7" y="6.4" width="3.2" height="3" rx=".6" fill="#2b2b2b"/><ellipse cx="892.3" cy="13.9" rx="3.4" ry="4.8"/></g><g class="b g0" style="--d:1.32s;--on:0.926s"><rect x="916.1" y="6.4" width="3.2" height="3" rx=".6" fill="#2b2b2b"/><ellipse cx="917.7" cy="13.9" rx="3.4" ry="4.8"/></g><g class="b g1" style="--d:1.69s;--on:0.942s"><rect x="941.5" y="9.2" width="3.2" height="3" rx=".6" fill="#2b2b2b"/><ellipse cx="943.1" cy="16.7" rx="3.4" ry="4.8"/></g><g class="b g2" style="--d:2.06s;--on:0.958s"><rect x="966.9" y="14.2" width="3.2" height="3" rx=".6" fill="#2b2b2b"/><ellipse cx="968.5" cy="21.7" rx="3.4" ry="4.8"/></g><g class="b g0" style="--d:2.43s;--on:0.974s"><rect x="992.4" y="19.8" width="3.2" height="3" rx=".6" fill="#2b2b2b"/><ellipse cx="994.0" cy="27.3" rx="3.4" ry="4.8"/></g><g class="b g1" style="--d:2.80s;--on:0.990s"><rect x="1017.8" y="24.8" width="3.2" height="3" rx=".6" fill="#2b2b2b"/><ellipse cx="1019.4" cy="32.3" rx="3.4" ry="4.8"/></g><g class="b g2" style="--d:0.17s;--on:1.006s"><rect x="1043.2" y="27.6" width="3.2" height="3" rx=".6" fill="#2b2b2b"/><ellipse cx="1044.8" cy="35.1" rx="3.4" ry="4.8"/></g><g class="b g0" style="--d:0.54s;--on:1.022s"><rect x="1068.6" y="27.6" width="3.2" height="3" rx=".6" fill="#2b2b2b"/><ellipse cx="1070.2" cy="35.1" rx="3.4" ry="4.8"/></g><g class="b g1" style="--d:0.91s;--on:1.038s"><rect x="1094.0" y="24.8" width="3.2" height="3" rx=".6" fill="#2b2b2b"/><ellipse cx="1095.6" cy="32.3" rx="3.4" ry="4.8"/></g><g class="b g2" style="--d:1.28s;--on:1.054s"><rect x="1119.4" y="19.8" width="3.2" height="3" rx=".6" fill="#2b2b2b"/><ellipse cx="1121.0" cy="27.3" rx="3.4" ry="4.8"/></g><g class="b g0" style="--d:1.65s;--on:1.070s"><rect x="1144.9" y="14.2" width="3.2" height="3" rx=".6" fill="#2b2b2b"/><ellipse cx="1146.5" cy="21.7" rx="3.4" ry="4.8"/></g><g class="b g1" style="--d:2.02s;--on:1.086s"><rect x="1170.3" y="9.2" width="3.2" height="3" rx=".6" fill="#2b2b2b"/><ellipse cx="1171.9" cy="16.7" rx="3.4" ry="4.8"/></g><g class="b g2" style="--d:2.39s;--on:1.102s"><rect x="1195.7" y="6.4" width="3.2" height="3" rx=".6" fill="#2b2b2b"/><ellipse cx="1197.3" cy="13.9" rx="3.4" ry="4.8"/></g></svg><script>(function(s,w){if(!s||!s.querySelectorAll)return;w=document.documentElement.clientWidth||1;[].forEach.call(s.querySelectorAll(".b"),function(b){var r=b.getBoundingClientRect(),x=(r.left+r.width/2)/w;x=x<0?0:x>1?1:x;b.style.setProperty("--on",(.3+x*.8).toFixed(3)+"s")})})(document.currentScript&&document.currentScript.previousElementSibling)<\/script>';
    /* ---------- Перший екран: знак Армена, його фраза, де ми, дві дії ---------- */
    function vitrina() {
      return '<section class="vitr" id="top" aria-labelledby="top-h">' + GARLAND + '<canvas class="hero-snow" aria-hidden="true"></canvas>' +
        '<div class="wrap vitr-in"><div class="brand" id="brand">' + mono('h') +
        '<p class="wm" aria-hidden="true"><span class="wm-b">BLACK</span><span class="wm-s">STORE</span></p><p class="wm-sub" aria-hidden="true"><i></i><span>SERVICE</span><i></i></p></div>' +
        '<h1 id="top-h"><span class="sr">BLACK STORE — </span>' + T('hero_h') + '</h1>' +
        '<p class="vitr-meta"><span class="status" data-status="s"><i aria-hidden="true"></i><span>' + T('hours') + '</span></span><span class="addr">' + T('address_short') + '</span></p>' +
        '<div class="cta"><a class="btn" href="' + esc(homeHref('phones')) + '" data-chap="phones">' + T('hero_go') + '</a><a class="btn ghost" href="' + esc(homeHref('repair')) + '" data-chap="repair">' + T('hero_go2') + '</a></div>' +
        '</div></section>';
    }
    var WISH_ICON = {
      camera: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><rect x="3.5" y="3.5" width="17" height="17" rx="5"/><circle cx="9" cy="9" r="2.6"/><circle cx="9" cy="15.5" r="2.6"/><circle cx="15.3" cy="12.2" r="2.6"/></svg>',
      battery: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><rect x="2.5" y="7" width="17" height="10" rx="2.5"/><path d="M21.5 10.5v3"/><path d="M11.5 9l-2.5 3.5h3.5L10 16" stroke-linecap="round" stroke-linejoin="round"/></svg>',
      big: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><rect x="5" y="2.5" width="14" height="19" rx="3"/><path d="M9 6.5h6M15 6.5v0M8.5 17.5l7-7M12.5 17.5h3v-3" stroke-linecap="round"/></svg>',
      mem: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><rect x="5" y="5" width="14" height="14" rx="2.5"/><path d="M9 2.5v2.5M12 2.5v2.5M15 2.5v2.5M9 19v2.5M12 19v2.5M15 19v2.5M2.5 9h2.5M2.5 15h2.5M19 9h2.5M19 15h2.5"/><rect x="9" y="9" width="6" height="6" rx="1"/></svg>'
    };

    function phones(state) {
      state = state || {};
      var all = inStock(), br = budgetRange(), b = budgetOf(state), w = state.wants || {}, n = filtered(state).length, val = b || br.max;
      return '<section class="sec" id="phones" aria-labelledby="ph-h"><div class="wrap">' +
        '<div class="sec-head"><div><h2 id="ph-h">' + T('list_title') + ' <sup class="cnt">' + all.length + '</sup></h2></div></div>' +
        '<form class="pick" onsubmit="return false"><div class="pick-b">' +
        '<label class="f-lab" for="fBudget"><span>' + T('budget') + '</span><output id="fOut" class="num">' + esc(budgetText(b)) + '</output></label>' +
        '<input type="range" id="fBudget" min="' + br.min + '" max="' + br.max + '" step="1000" value="' + val + '" style="--p:' + ((val - br.min) / Math.max(1, br.max - br.min) * 100).toFixed(1) + '%"></div>' +
        '<button type="button" class="pick-more" id="pickMore" aria-expanded="' + !!state.more + '" aria-controls="pickX">' + T('filters') + '<b class="n" id="pickC"' + (filterCount(state) ? '' : ' hidden') + '>' + filterCount(state) + '</b><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9.5l6 6 6-6"/></svg></button>' +
        '<div class="pick-x" id="pickX"' + (state.more ? '' : ' hidden') + '><div class="f-wants" role="group" aria-label="' + T('find_wants') + '">' + WANTS.map(function (k) {
          return '<button type="button" class="want-chip" data-wish="' + k + '" aria-pressed="' + !!w[k] + '">' + WISH_ICON[k] + '<span>' + T('wish_' + k) + '</span></button>';
        }).join('') + '</div>' + swatches(state) + '</div>' +
        '<p class="pick-n" id="pickN" aria-live="polite"' + (interacting(state) || state.color ? '' : ' hidden') + '>' + T('pick_n', { n: n, all: all.length }) + '</p></form>' +
        '<div class="grid' + (clipOn(state) ? ' clip' : '') + '" id="grid">' + gridHTML(state) + '</div>' +
        '<div class="more-row"><button type="button" class="btn ghost" id="moreBtn"' + (clipOn(state) ? '' : ' hidden') + '>' + esc(t('show_all', { n: n })) + '</button></div>' +
        '<div class="f-empty" id="empty"' + (n ? ' hidden' : '') + '>' + emptyHTML(state) + '</div>' +
        '<div class="sold-wrap" id="soldWrap"' + (C.sold.length ? '' : ' hidden') + '><h3>' + T('sold_title') + '</h3><div class="grid">' + C.sold.map(function (u) { return card(u); }).join('') + '</div></div>' +
        '</div></section>';
    }
    function swatches(state) {
      var cols = [];
      inStock().forEach(function (u) { if (u.color && cols.indexOf(u.color) === -1) cols.push(u.color); });
      if (cols.length < 2) return '';
      return '<div class="swatches" role="group" aria-label="' + T('color_label') + '">' + cols.map(function (c) {
        return '<button type="button" class="sw" data-color="' + esc(c) + '" aria-pressed="' + (state.color === c) + '" style="--c:' + (TINT[c.toLowerCase()] || '#777') + '"><i aria-hidden="true"></i><span>' + esc(c) + '</span></button>';
      }).join('') + '</div>';
    }
    function filtered(state) {
      state = state || {};
      var w = state.wants || {}, b = budgetOf(state);
      var c = inStock().filter(function (u) { return (!b || uah(u.price_usd) <= b) && (!state.color || u.color === state.color); });
      if (w.camera && c.some(isPro)) c = c.filter(isPro);
      if (w.big && c.some(isBig)) c = c.filter(isBig);
      if (w.mem && c.some(function (u) { return u.memory >= 256; })) c = c.filter(function (u) { return u.memory >= 256; });
      if (!interacting(state)) return sorted(c, 'new');
      var bud = b || budgetRange().max;
      return c.sort(function (x, y) { return score(y, w, bud) - score(x, w, bud); });
    }
    var CLIP_MIN = 9;
    function clipOn(state) { state = state || {}; return !state.open && !interacting(state) && !state.color && filtered(state).length >= CLIP_MIN; }
    function gridHTML(state) { var l = filtered(state), why = whys(l, state); return l.map(function (u, i) { return card(u, why[i]); }).join(''); }
    function emptyHTML(state) {
      var b = budgetOf(state), msg = b ? t('msg_find', { budget: money(b) }) : t('empty_msg', { q: 'iPhone' });
      return '<p>' + (b ? T('find_empty', { budget: money(b) }) : T('empty_text')) + '</p><a class="btn" target="_blank" rel="noopener" href="' + esc(tgLink(msg)) + '">' + T('find_order') + '</a>';
    }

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
        '<div class="sec-head"><div><h2 id="rp-h">' + T('repair_title2') + '</h2></div></div>' +
        '<div class="r-box' + (st.issue ? ' has-issue' : '') + '"><div class="r-visual">' + ph3d(st.issue, null) + '</div>' +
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

    var ILL = {
      phone: '<svg viewBox="0 0 120 120" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="38" y="12" width="46" height="94" rx="10"/><rect x="42" y="16" width="38" height="24" rx="6" opacity=".55"/><circle cx="51" cy="25" r="5"/><circle cx="64" cy="25" r="5"/><circle cx="74" cy="31" r="2.2"/><path d="M26 30c-6 8-6 20 0 28M18 24c-10 13-10 33 0 46" opacity=".5"/></svg>',
      station: '<svg viewBox="0 0 120 120" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="22" y="38" width="76" height="58" rx="8"/><path d="M44 38V28a4 4 0 0 1 4-4h24a4 4 0 0 1 4 4v10"/><rect x="32" y="50" width="26" height="16" rx="2"/><path d="M45 54l-3 5h5l-3 5"/><circle cx="74" cy="74" r="4"/><circle cx="86" cy="74" r="4"/><path d="M32 82h26M36 96v4M84 96v4"/></svg>',
      dyson: '<svg viewBox="0 0 120 120" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="52" y="44" width="16" height="62" rx="8"/><path d="M52 60h16M56 100h8"/><path d="M60 44V22"/><path d="M48 14c8-5 18-3 22 4 3 6-1 13-8 13s-9-6-6-10 9-2 9 2" /><path d="M78 30c6 4 8 11 6 17M84 22c9 6 12 17 9 27" opacity=".5"/></svg>',
      order: '<svg viewBox="0 0 120 120" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M60 20v24M51 35l9 9 9-9" stroke="#C98A62" stroke-width="2"/><path d="M24 56l36-12 36 12v36L60 106 24 92z" fill="var(--bg-tile,#141415)"/><path d="M24 56l36 14 36-14M60 70v36"/><path d="M24 56l-8 10 36 14 8-10M96 56l8 10-36 14-8-10"/><path d="M84 22c8-5 18-6 26-3" stroke-dasharray="3 5"/><path d="M104 12l7 7-9 2"/></svg>',
      acc: '<svg viewBox="0 0 120 120" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="20" y="22" width="40" height="76" rx="10"/><rect x="24" y="26" width="14" height="14" rx="4"/><rect x="66" y="30" width="34" height="62" rx="8" opacity=".55"/><path d="M72 38l22 22M72 52l14 14" opacity=".55"/><rect x="50" y="70" width="40" height="24" rx="6"/><path d="M56 82h14M90 78v8"/></svg>'
    };
    function tile(cls, glow, ill, h, body, link) {
      return '<article class="tile ' + cls + '" style="--glow:' + glow + '"><span class="ill">' + ILL[ill] + '</span><h3>' + h + '</h3>' + body + link + '</article>';
    }
    function more() {
      var tg = 'https://t.me/' + TG, a = function (href, label) { return '<a href="' + esc(href) + '" target="_blank" rel="noopener">' + label + '</a>'; };
      var thumb = function (src, alt) { var u = (C.shots || {})[src]; return u ? '<button type="button" class="thumb" data-photo="' + esc(u) + '" data-cap="' + esc(alt) + '" aria-label="' + esc(alt) + '"><img src="' + esc(u) + '" alt="" loading="lazy" width="96" height="84"></button>' : ''; };
      return '<section class="sec" id="more" aria-labelledby="mo-h"><div class="wrap"><div class="sec-head"><div><h2 id="mo-h">' + T('more_title') + '</h2></div></div><div class="tiles">' +
        tile('wide', '#C8622C', 'phone', T('more_new_title'), '<p>' + T('more_new_text') + '</p>', a(tgLink(t('msg_new')), T('more_new_cta'))) +
        tile('', '#C98A62', 'station', T('more_stations_title'), '<dl class="prices"><div><dt>SAKO Alpha-ESS, 2\u00a0кВт·год</dt><dd class="num">' + money(33000) + '</dd></div><div><dt>Marstek Venus-E, 5,12\u00a0кВт·год</dt><dd class="num">' + money(62000) + '</dd></div></dl><div class="thumbs">' + thumb('st-sako.webp', 'SAKO Alpha-ESS') + thumb('st-marstek.webp', 'Marstek Venus-E') + '</div>', a(tg, T('more_cta'))) +
        tile('', '#D9A7B0', 'dyson', T('more_dyson_title'), '<p>' + T('more_dyson_text') + '</p><div class="thumbs">' + thumb('dy-airwrap.webp', 'Dyson Airwrap i.d.: Amber Silk, Patina/Topaz') + '</div>', a(tg, T('more_cta'))) +
        tile('cat-tile', '#5B7FB5', 'order', T('more_order_title'), '<p>' + T('more_order_text') + '</p>', a(tg, T('more_cta'))) +
        tile('', '#8FA98A', 'acc', T('more_acc_title'), '<p>' + T('more_acc_text') + '</p>', a(tg, T('more_cta'))) +
        '</div></div></section>';
    }
    function storefront() {
      var ph = function (x, y, c) { return '<rect x="' + x + '" y="' + y + '" width="13" height="25" rx="3" fill="' + c + '"/><rect x="' + (x + 2) + '" y="' + (y + 2) + '" width="5" height="5" rx="1.5" fill="#000" opacity=".35"/>'; };
      var shelf = function (y) { return '<rect x="54" y="' + y + '" width="262" height="5" rx="1" fill="#C69C6E"/><rect x="60" y="' + (y + 5) + '" width="250" height="1.6" fill="#FFF6E2" class="led"/>'; };
      return '<svg class="store-ill" viewBox="0 0 520 320" role="img" aria-label="' + T('store_ill') + '">' +
        '<defs><linearGradient id="gl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a2622"/><stop offset="1" stop-color="#14110e"/></linearGradient>' +
        '<radialGradient id="warm" cx=".5" cy=".45" r=".7"><stop offset="0" stop-color="#FFE8B8" stop-opacity=".55"/><stop offset="1" stop-color="#FFE8B8" stop-opacity="0"/></radialGradient>' +
        '<pattern id="br" width="36" height="16" patternUnits="userSpaceOnUse"><path d="M0 15.5h36M18 0v8M0 8h36M0 0v8" stroke="#fff" stroke-opacity=".05" fill="none"/></pattern></defs>' +
        '<rect width="520" height="320" rx="18" fill="#17171a"/><rect width="520" height="320" rx="18" fill="url(#br)"/>' +
        '<g class="sign"><rect x="170" y="26" width="180" height="40" fill="none" stroke="#F4F4F1" stroke-width="1.6"/><text x="260" y="52" text-anchor="middle" fill="#F4F4F1" font-family="Montserrat Variable,Montserrat,sans-serif" font-size="15" letter-spacing="5">BLACK STORE</text>' +
        '<path d="M276 77.5h16" stroke="#97968F"/><text x="350" y="80" text-anchor="end" fill="#97968F" font-family="Montserrat Variable,Montserrat,sans-serif" font-size="7" letter-spacing="3" textLength="50" lengthAdjust="spacing">SERVICE</text></g>' +
        '<rect x="40" y="104" width="290" height="180" rx="4" fill="url(#gl)" stroke="#2c2c30" stroke-width="3"/>' +
        '<g class="lit"><rect x="40" y="104" width="290" height="180" rx="4" fill="url(#warm)"/>' + shelf(150) + shelf(206) + shelf(262) +
        ph(70, 124, '#C8622C') + ph(92, 124, '#33456A') + ph(114, 124, '#CFCFCB') + ph(150, 124, '#C7B08E') + ph(172, 124, '#2B2B2E') + ph(232, 124, '#C8622C') + ph(254, 124, '#DAD6CF') + ph(276, 124, '#33456A') +
        ph(70, 180, '#C7B08E') + ph(92, 180, '#2B2B2E') + ph(130, 180, '#DAD6CF') + ph(152, 180, '#5E7A63') + ph(210, 180, '#33456A') + ph(232, 180, '#C8622C') + ph(276, 180, '#CFCFCB') + '</g>' +
        '<rect class="night" x="40" y="104" width="290" height="180" rx="4" fill="#000"/>' +
        '<rect x="360" y="104" width="120" height="180" rx="4" fill="url(#gl)" stroke="#2c2c30" stroke-width="3"/><rect class="lit" x="360" y="104" width="120" height="180" rx="4" fill="url(#warm)" opacity=".6"/><path d="M372 196v22" stroke="#C69C6E" stroke-width="4" stroke-linecap="round"/>' +
        '<rect x="410" y="86" width="22" height="12" rx="2" fill="#F4F4F1"/><text x="421" y="95" text-anchor="middle" font-size="8" font-weight="700" fill="#0a0a0a" font-family="Montserrat Variable,Montserrat,sans-serif">47</text>' +
        '<rect class="plate" x="392" y="128" width="56" height="20" rx="3" fill="#C98A62"/><text class="plate-t" x="420" y="142" text-anchor="middle" font-size="9" font-weight="700" fill="#000" font-family="Montserrat Variable,Montserrat,sans-serif">OPEN</text><text class="plate-c" x="420" y="142" text-anchor="middle" font-size="8" font-weight="700" fill="#97968F" font-family="Montserrat Variable,Montserrat,sans-serif">CLOSED</text>' +
        '<rect x="0" y="292" width="520" height="28" rx="0" fill="#101012"/><path d="M0 292h520" stroke="#2c2c30"/></svg>';
    }
    function contacts() {
      return '<section class="sec" id="contacts" aria-labelledby="ct-h"><div class="wrap"><div class="store">' + storefront() +
        '<div class="contact"><h2 id="ct-h">' + T('contacts_title') + '</h2><p class="status" id="status"><i aria-hidden="true"></i><span>' + T('hours') + '</span></p><address>' + T('address') + '</address>' +
        '<ul class="perks"><li>' + esc(nb(warrantyText())) + '</li><li>' + T('trust_delivery2') + '</li><li>' + T('trust_range') + '</li></ul>' +
        '<div class="links"><a class="btn" href="https://t.me/' + TG + '" target="_blank" rel="noopener">' + T('btn_tg_write') + '</a>' +
        '<a class="btn ghost" href="https://www.google.com/maps/search/?api=1&amp;query=%D0%9C%D0%B0%D1%80%D1%96%D1%83%D0%BF%D0%BE%D0%BB%D1%8C%D1%81%D1%8C%D0%BA%D0%B0+47+%D0%9C%D0%B8%D0%BA%D0%BE%D0%BB%D0%B0%D1%97%D0%B2" target="_blank" rel="noopener">' + T('btn_route') + '</a></div></div></div></div></section>';
    }
    function home(state) {
      return header() + '<main id="main">' + vitrina() + phones(state && state.list) + repair(state && state.repair) + more() + contacts() + '</main>' + footer();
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
        '<div class="stage p-stage"><div class="p-ex">' + exhibit(u, { tilt: 8, big: true, eager: true, vt: true, cls: 'ex-page' }) + '</div><i class="ledge long" aria-hidden="true"></i></div>' +
        '<div class="p-info"><p class="status' + (fresh(u) && !sold ? ' open' : '') + '"><i aria-hidden="true"></i><span>' + esc(status) + (u.date ? '. ' + esc(t('card_added', { date: fmtDate(u.date) })) : '') + '</span></p>' +
        '<h1>' + esc(title(u)) + (u.color ? '<span class="h-sub">' + esc(u.color) + '</span>' : '') + '</h1>' +
        '<p class="p-price num">' + (u.old_usd ? '<s data-usd="' + u.old_usd + '">' + money(uah(u.old_usd)) + '</s> ' : '') + '<b data-usd="' + u.price_usd + '">' + money(uah(u.price_usd)) + '</b></p>' +
        (sold ? '<p class="note">' + T('sold_note') + '</p>' :
          '<div class="p-cta"><button type="button" class="btn" data-want="' + esc(slug(u)) + '">' + T('cta_want') + '</button><button type="button" class="btn ghost" data-share="' + esc(slug(u)) + '" data-url="' + esc(shareUrl) + '">' + T('share') + '</button></div>') +
        '<dl class="specs">' + rows.map(function (r) { return '<div><dt>' + esc(r[0]) + '</dt><dd>' + esc(r[1]) + '</dd></div>'; }).join('') + '</dl>' +
        '<p class="note">' + esc(u.warranty ? t('warranty_' + u.warranty) : warrantyText()) + '. ' + esc(t('detail_price_note', { rate: rateLabel() })) + '</p>' +
        (u.post ? '<button type="button" class="tg-post" data-video="' + u.post + '"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5.5v13l10.5-6.5z"/></svg>' + T('tg_video') + '</button>' : '') +
        '</div></article>' +
        (sim.length ? '<section class="sec similar" aria-labelledby="sm-h"><div class="wrap"><div class="sec-head"><h2 id="sm-h">' + T('similar_title') + '</h2></div><div class="grid">' + sim.map(function (x) { return card(x); }).join('') + '</div></div></section>' : '') +
        '</main>' + footer();
    }
    function serp(title, url, desc) {
      return '<div class="serp"><div class="u"><i>BS</i><span>BLACK STORE<br><em>' + esc(url.replace(/^https?:\/\//, '').replace(/\/$/, '').split('/').join(' › ')) + '</em></span></div><div class="t">' + esc(title) + '</div><div class="s">' + esc(desc) + '</div></div>';
    }

    function bySlug(s) { return C.units.concat(C.sold).filter(function (u) { return slug(u) === s; })[0]; }

    return {
      t: t, T: T, nb: nb, esc: esc, money: money, uah: uah, fresh: fresh, fmtDate: fmtDate, rateLabel: rateLabel, slug: slug, href: href, tint: tint,
      tag: tag, card: card, home: home, product: product, repair: repair, gridHTML: gridHTML, filtered: filtered, seo: seo, serp: serp, wantText: wantText,
      tgLink: tgLink, bySlug: bySlug, clipOn: clipOn, mono: mono, menu: menu, filterCount: filterCount, budgetRange: budgetRange, budgetText: budgetText, budgetOf: budgetOf, interacting: interacting, emptyHTML: emptyHTML, inStock: inStock, footer: footer, header: header, img: img, genOf: genOf, cfg: C
    };
  }
  return { make: make, esc: esc, TINT: TINT };
})();
if (typeof module !== 'undefined') module.exports = BS;
