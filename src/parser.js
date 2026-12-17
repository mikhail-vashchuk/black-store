/* BLACK STORE: розбір постів з Telegram-каналу і нормалізація пошуку. Без залежностей. */
var BSParse = (function () {
  var MODEL_RE = /iPhone\s+(\d{1,2}|XS\s?Max|XS|XR|X|SE\s?20\d\d|Air)(?:\s+(Pro\s?Max|Pro|Plus|mini|Air))?/i;
  var COLORS = [
    ['cosmic orange', 'Cosmic Orange'], ['deep blue', 'Deep Blue'], ['white titanium', 'White Titanium'],
    ['natural titanium', 'Natural Titanium'], ['black titanium', 'Black Titanium'], ['blue titanium', 'Blue Titanium'],
    ['desert', 'Desert'], ['natural', 'Natural'], ['lavender', 'Lavender'], ['sage', 'Sage'], ['mist blue', 'Mist Blue'],
    ['помаранчев', 'Orange'], ['оранжев', 'Orange'], ['orange', 'Orange'],
    ['синій', 'Blue'], ['синя', 'Blue'], ['синий', 'Blue'], ['blue', 'Blue'],
    ['чорн', 'Black'], ['черн', 'Black'], ['black', 'Black'],
    ['золот', 'Gold'], ['gold', 'Gold'],
    ['срібн', 'Silver'], ['серебр', 'Silver'], ['silver', 'Silver'],
    ['біл', 'White'], ['бел', 'White'], ['white', 'White'],
    ['зелен', 'Green'], ['green', 'Green'], ['рожев', 'Pink'], ['розов', 'Pink'], ['pink', 'Pink'],
    ['фіолет', 'Purple'], ['purple', 'Purple'], ['червон', 'Red'], ['red', 'Red'], ['жовт', 'Yellow'], ['yellow', 'Yellow']
  ];

  function num(s) { return s == null ? null : parseInt(String(s).replace(/[^\d]/g, ''), 10); }

  function modelFrom(m) {
    var base = m[1].replace(/\s+/g, ' ').replace(/xs ?max/i, 'XS Max');
    if (/^se/i.test(base)) base = 'SE ' + base.replace(/\D/g, '');
    else if (/^x/i.test(base)) base = base.toUpperCase().replace('MAX', 'Max');
    var suf = m[2] ? m[2].replace(/\s+/g, ' ') : '';
    suf = suf.replace(/pro ?max/i, 'Pro Max').replace(/^pro$/i, 'Pro').replace(/^plus$/i, 'Plus').replace(/^mini$/i, 'mini').replace(/^air$/i, 'Air');
    return 'iPhone ' + base + (suf ? ' ' + suf : '');
  }

  function familyOf(model) {
    var m = /iPhone (\d{1,2})/.exec(model);
    if (m) return parseInt(m[1], 10);
    if (/Air/.test(model)) return 17;
    if (/X/.test(model)) return 10;
    return 9;
  }

  function colorFrom(text, family) {
    var low = text.toLowerCase();
    for (var i = 0; i < COLORS.length; i++) {
      if (low.indexOf(COLORS[i][0]) !== -1) {
        var c = COLORS[i][1];
        if (c === 'Orange' && family >= 17) c = 'Cosmic Orange';
        return c;
      }
    }
    return null;
  }

  function priceLine(line) {
    var a = /(\d[\d\s]{1,5})\s*\$\s*(?:→|->|—>|=>)\s*(\d[\d\s]{1,5})\s*\$/.exec(line);
    if (a) return { price: num(a[2]), old: num(a[1]) };
    var b = /(\d{3,5})\s*\$/.exec(line.replace(/(\d)\s(\d{3})/g, '$1$2'));
    if (b) return { price: num(b[1]), old: null };
    return null;
  }

  function single(text) {
    var lines = text.split(/\n/);
    var low = text.toLowerCase();
    var mm = MODEL_RE.exec(text);
    if (!mm) return null;
    var u = { model: modelFrom(mm) };
    u.family = familyOf(u.model);
    var after = text.slice(mm.index + mm[0].length, mm.index + mm[0].length + 14);
    var mem = /^\s*(\d{2,4})\s*(?:GB|ГБ|Gb|gb)/.exec(after) || /(\d{2,4})\s*(?:GB|ГБ|Gb|gb)/.exec(text);
    u.memory = mem ? num(mem[1]) : null;
    u.battery = null;
    for (var i = 0; i < lines.length; i++) {
      var L = lines[i];
      if (/🔋|ємн|батар|акум|ёмк/i.test(L)) { var b = /(\d{2,3})\s*%/.exec(L); if (b) { u.battery = num(b[1]); break; } }
    }
    var p;
    if ((p = /НОВА\s+ЦІНА:?\s*([\d\s]+)\$/i.exec(text))) u.price_usd = num(p[1]);
    else if ((p = /(\d[\d\s]{1,5})\s*\$\s*(?:→|->)\s*(\d[\d\s]{1,5})\s*\$/.exec(text))) { u.price_usd = num(p[2]); u.old_usd = num(p[1]); }
    else if ((p = /(?:^|[^А-ЯІЇЄҐа-яіїєґ])ЦІНА:?\s*([\d\s]+)\$/i.exec(text))) u.price_usd = num(p[1]);
    else {
      /* «1350$» і нижче «🔥 1300$ 🔥» — стара й нова ціна в окремих рядках */
      var all = [], re = /(\d[\d ]{2,5})\s*\$/g, mm2;
      while ((mm2 = re.exec(text))) { var v = num(mm2[1]); if (v >= 100) all.push(v); }
      if (all.length >= 2 && all[all.length - 1] < all[0]) { u.price_usd = all[all.length - 1]; u.old_usd = all[0]; }
      else if (all.length) u.price_usd = all[0];
    }
    if (!u.price_usd) return null;
    if (u.old_usd == null) {
      var o = /СТАРА\s+ЦІНА:?\s*([\d\s]+)\$/i.exec(text);
      u.old_usd = o ? num(o[1]) : null;
    }
    u.sim = /e-?sim/i.test(text) ? 'esim' : (/фізичн|физическ|physical/i.test(text) ? 'physical' : null);
    var cy = /(\d+)\s*цикл/i.exec(text); u.cycles = cy ? num(cy[1]) : null;
    u.gift = /скло.{0,20}подарун/i.test(low) ? 'glass' : null;
    u.condition = /потертост[іи] на дисплеї/i.test(low) ? 'minor_display_wear'
      : /ідеальн|идеальн/.test(low) ? 'ideal'
      : /чудовий зовнішній|отличн/.test(low) ? 'excellent'
      : /повна комплектац|полная комплектац/.test(low) ? 'full_kit' : null;
    u.warranty = /офіційна гарантія apple|официальная гарантия apple/.test(low) ? 'apple'
      : /гарантія та перевірка|гарантия и проверка/.test(low) ? 'check' : null;
    u.color = null;
    for (var j = 0; j < lines.length; j++) {
      if (/колір|колор|цвет|color/i.test(lines[j])) { u.color = colorFrom(lines[j], u.family); if (u.color) break; }
    }
    return u;
  }

  function list(text) {
    var lines = text.split(/\n/), model = null, pending = null, out = [];
    for (var i = 0; i < lines.length; i++) {
      var L = lines[i].trim();
      if (!L) continue;
      var mm = MODEL_RE.exec(L);
      var pl = priceLine(L);
      if (mm && !pl && !/\d{2,4}\s*GB/i.test(L)) { model = modelFrom(mm); pending = null; continue; }
      if (!model) continue;
      if (pl) {
        var fam = familyOf(model);
        var src = (pending || '') + ' ' + L;
        var mem = /(\d{2,4})\s*GB/i.exec(src);
        var bat = /(\d{2,3})\s*%/.exec(src);
        var first = (pending || '').split(/[|\/]/)[0];
        out.push({
          model: model, family: fam, memory: mem ? num(mem[1]) : null, battery: bat ? num(bat[1]) : null,
          color: colorFrom(first, fam), sim: /e-?sim/i.test(src) ? 'esim' : null,
          price_usd: pl.price, old_usd: pl.old, cycles: null, condition: null, gift: null, warranty: null
        });
        pending = null;
      } else {
        pending = L;
      }
    }
    return out;
  }

  function parse(text) {
    if (!text || !text.trim()) return { units: [], kind: 'none' };
    var arrows = (text.match(/\$\s*(?:→|->)\s*\d/g) || []).length;
    var headers = (text.match(/iPhone\s+[\dXSEA][^\n]*\n/gi) || []).filter(function (h) { return !/\d{2,4}\s*GB/i.test(h); }).length;
    if (arrows >= 2 && headers >= 1) {
      var l = list(text);
      if (l.length) return { units: l, kind: 'list' };
    }
    var s = single(text);
    return s ? { units: [s], kind: 'single' } : { units: [], kind: 'none' };
  }

  /* Пошук: однакові слова для «16 про макс», «16 pro max», «айфон 16». */
  var SYN = [
    [/айфон|iphone|ip\b/g, ' '], [/про/g, 'pro'], [/макс/g, 'max'], [/плюс/g, 'plus'], [/міні|мини/g, 'mini'], [/ейр|эйр/g, 'air'],
    [/гб|gb/g, ' '], [/чорн\S*|черн\S*/g, 'black'], [/золот\S*/g, 'gold'], [/син\S*/g, 'blue'], [/срібн\S*|серебр\S*/g, 'silver'],
    [/біл\S*|бел\S*/g, 'white'], [/помаранч\S*|оранж\S*/g, 'orange'], [/фізичн\S*|физич\S*/g, 'physical'], [/есім|есим/g, 'esim']
  ];
  function norm(s) {
    s = ' ' + String(s || '').toLowerCase().replace(/[’'`]/g, '') + ' ';
    s = s.replace(/(\d)(gb|гб)/g, '$1 ').replace(/(\d)(pro|про)/g, '$1 $2');
    for (var i = 0; i < SYN.length; i++) s = s.replace(SYN[i][0], SYN[i][1]);
    return s.replace(/[^a-z0-9а-яіїєґ]+/g, ' ').trim();
  }
  function matches(unit, query) {
    var q = norm(query);
    if (!q) return true;
    var hay = ' ' + norm([unit.model, unit.memory, unit.color || '', unit.sim || ''].join(' ')) + ' ';
    var words = q.split(' ');
    for (var i = 0; i < words.length; i++) {
      var w = words[i];
      if (/^\d+$/.test(w)) { if (hay.indexOf(' ' + w + ' ') === -1) return false; }
      else if (hay.indexOf(w) === -1) return false;
    }
    return true;
  }

  return { parse: parse, norm: norm, matches: matches, familyOf: familyOf };
})();
if (typeof module !== 'undefined') module.exports = BSParse;
