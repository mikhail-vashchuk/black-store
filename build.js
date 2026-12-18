#!/usr/bin/env node
/* Збирає BLACK STORE v2.
   site/  — статичний сайт для GitHub Pages: головна + окрема сторінка на кожен телефон
   dist/BLACK STORE demo.html — один файл для перегляду (сторінки телефонів через #/iphone/...) */
const fs = require('fs'), path = require('path');
const ROOT = __dirname, SITE = path.join(ROOT, 'site'), DIST = path.join(ROOT, 'dist');
const BASE = '/black-store/', SITE_URL = 'https://mikhail-vashchuk.github.io/black-store/';
const FONT_DIR = path.join(ROOT, 'node_modules', '@fontsource-variable', 'montserrat', 'files');
const FONTS = [
  ['montserrat-cyrillic-wght-normal.woff2', 'U+0301,U+0400-045F,U+0490-0491,U+04B0-04B1,U+2116'],
  ['montserrat-latin-wght-normal.woff2', 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD']
];
const FAVICON = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="#000"/><g transform="translate(4.8 4) scale(2.3)"><path d="M12 20.6c-2.3 0-4.2-.9-5.4-2.4-1-1.2-1.5-2.7-1.5-4.4 0-1.4.3-2.7.9-3.8L5.4 3.3l4.4 3.7c.7-.2 1.4-.3 2.2-.3s1.5.1 2.2.3l4.4-3.7-.6 6.7c.6 1.1.9 2.4.9 3.8 0 1.7-.5 3.2-1.5 4.4-1.2 1.5-3.1 2.4-5.4 2.4z" fill="#050506" stroke="#F4F4F1" stroke-width=".8" stroke-linejoin="round"/><g class="eye"><path d="M7.5 13.1c1-1.3 2.6-1.5 3.6-.4-1 1.3-2.6 1.5-3.6.4zM16.5 13.1c-1-1.3-2.6-1.5-3.6-.4 1 1.3 2.6 1.5 3.6.4z" fill="#FFCC00"/><ellipse cx="9.35" cy="12.75" rx=".34" ry=".8" fill="#050506"/><ellipse cx="14.65" cy="12.75" rx=".34" ry=".8" fill="#050506"/></g></g></svg>';

const rd = p => fs.readFileSync(path.join(ROOT, p), 'utf8');
const b64 = p => fs.readFileSync(p).toString('base64');
const BS = require('./src/core.js');
const units = JSON.parse(rd('data/units.json'));
const repair = JSON.parse(rd('data/repair.json'));
const i18n = JSON.parse(rd('data/i18n.json')); delete i18n._rules;
const IMG_DIR = path.join(ROOT, 'img');
/* телефон без фото (напр. пост без відео) — показуємо силует у кольорі телефону */
units.units.forEach(u => { if (!u.post || !fs.existsSync(path.join(IMG_DIR, 'u-' + u.post + '.webp'))) u.noimg = true; });
const dayNum = s => { const a = s.split('-'); return Date.UTC(+a[0], +a[1] - 1, +a[2]) / 864e5; };
const recentSold = units.units.filter(u => u.sold && u.sold_date && dayNum(units.today) - dayNum(u.sold_date) <= 14);
const CAT_META = JSON.parse(rd('cat/cat.json'));
require('child_process').execSync('npx esbuild src/cat3d.js --bundle --minify --format=iife --target=es2019 --outfile=cat/cat3d.bundle.js --log-level=warning', { cwd: ROOT, stdio: 'inherit' });

function fontCss(inline) {
  return FONTS.map(([f, r]) => {
    const src = inline ? 'data:font/woff2;base64,' + b64(path.join(FONT_DIR, f)) : '../fonts/' + f;
    return `@font-face{font-family:"Montserrat Variable";font-style:normal;font-display:swap;font-weight:100 900;src:url(${src}) format("woff2");unicode-range:${r}}`;
  }).join('\n');
}
const safe = o => JSON.stringify(o).replace(/</g, '\\u003c');

const ver = f => { try { return require('crypto').createHash('sha1').update(fs.readFileSync(f)).digest('hex').slice(0, 8); } catch (e) { return '0'; } };
const SHOT_FILES = ['st-sako.webp', 'st-marstek.webp', 'dy-airwrap.webp'].filter(f => fs.existsSync(path.join(IMG_DIR, f)));
function SHOTS(mode) { const o = {}; SHOT_FILES.forEach(f => { o[f] = mode === 'site' ? BASE + 'img/' + f : 'data:image/webp;base64,' + fs.readFileSync(path.join(IMG_DIR, f)).toString('base64'); }); return o; }
const WINTER = (() => { const p = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Kyiv', month: 'numeric', day: 'numeric' }).formatToParts(new Date()); const m = +p.find(x => x.type === 'month').value, d = +p.find(x => x.type === 'day').value; return m === 12 || (m === 1 && d <= 14); })();
const CAT_PNG = 'cat.png';
function renderer(mode, extra) {
  return BS.make(Object.assign({
    lang: 'uk', rate: units.rate.usd_uah, rateDefault: units.rate.usd_uah,
    rateLabels: { uk: units.rate.label_uk, ru: units.rate.label_ru, en: units.rate.label_en },
    today: units.today, fresh_days: units.fresh_days, i18n, units: units.units, sold: recentSold, repair, syncedAt: units.synced_at,
    mode, base: mode === 'site' ? BASE : '', siteUrl: SITE_URL, warrantyDays: units.warranty_days, catPng: mode === 'site' ? BASE + 'assets/' + CAT_PNG : null, shots: SHOTS(mode)
  }, extra || {}));
}

function jsonld(R, u) {
  if (!u) return {
    '@context': 'https://schema.org', '@type': 'Store', name: 'BLACK STORE', url: SITE_URL,
    address: { '@type': 'PostalAddress', streetAddress: 'вул. Маріупольська, 47', addressLocality: 'Миколаїв', addressCountry: 'UA' },
    openingHours: 'Mo-Su 10:00-19:00', sameAs: ['https://www.instagram.com/black_store_mk/', 'https://t.me/black_store_mk']
  };
  const url = SITE_URL + 'iphone/' + R.slug(u) + '/';
  return {
    '@context': 'https://schema.org', '@type': 'Product', name: u.model + (u.memory ? ' ' + u.memory + ' GB' : '') + (u.color ? ' ' + u.color : ''),
    image: [SITE_URL + 'img/u-' + u.post + '.webp', SITE_URL + 'og/' + R.slug(u) + '.jpg'], description: R.seo(u).desc, sku: 'BS-' + u.post,
    brand: { '@type': 'Brand', name: 'Apple' }, color: u.color || undefined,
    offers: {
      '@type': 'Offer', url, priceCurrency: 'UAH', price: R.uah(u.price_usd), itemCondition: 'https://schema.org/UsedCondition',
      availability: R.fresh(u) ? 'https://schema.org/InStock' : 'https://schema.org/LimitedAvailability',
      seller: { '@type': 'Organization', name: 'BLACK STORE' }
    }
  };
}

function page({ mode, R, u, css, scripts, page, extraData }) {
  const s = u ? R.seo(u) : { title: R.t('meta_title'), desc: R.t('meta_description') };
  const url = u ? SITE_URL + 'iphone/' + R.slug(u) + '/' : SITE_URL;
  const og = u && fs.existsSync(path.join(ROOT, 'og', R.slug(u) + '.jpg')) ? SITE_URL + 'og/' + R.slug(u) + '.jpg' : SITE_URL + 'og.jpg';
  const body = mode === 'demo' ? '' : (u ? R.product(u) : R.home());
  const data = Object.assign({ mode, base: mode === 'site' ? BASE : '', siteUrl: SITE_URL, page, units: units.units, repair, i18n, rate: units.rate, today: units.today, fresh_days: units.fresh_days, warranty_days: units.warranty_days, synced_at: units.synced_at, catMeta: CAT_META, v3d: mode === 'site' ? ver(path.join(SITE, 'assets', 'cat3d.js')) : '', vbin: mode === 'site' ? ver(path.join(SITE, 'assets', 'cat.bin')) : '', catPng: mode === 'site' ? BASE + 'assets/' + CAT_PNG : null, shots: SHOTS(mode) }, extraData || {});
  const esc = BS.esc;
  const fav = mode === 'site' ? BASE + 'favicon.svg' : 'data:image/svg+xml;base64,' + Buffer.from(FAVICON).toString('base64');
  return `<!DOCTYPE html>
<html lang="uk" data-theme="dark">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="robots" content="noindex, nofollow">
<title>${esc(s.title)}</title>
<meta name="description" content="${esc(s.desc)}">
<link rel="canonical" href="${url}">
<meta name="theme-color" content="#000000">
<meta property="og:type" content="${u ? 'product' : 'website'}">
<meta property="og:locale" content="uk_UA">
<meta property="og:site_name" content="BLACK STORE">
<meta property="og:title" content="${esc(s.title)}">
<meta property="og:description" content="${esc(s.desc)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${og}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="${fav}">
<script>try{var t=localStorage.getItem('bs-theme');if(t==='light')document.documentElement.dataset.theme='light';}catch(e){}</script>
<script>(function(h){try{var p=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Kyiv',month:'numeric',day:'numeric'}).formatToParts(new Date()),m=0,d=0;p.forEach(function(x){if(x.type==='month')m=+x.value;if(x.type==='day')d=+x.value;});if(m===12||(m===1&&d<=14))h.classList.add('winter');}catch(e){}try{if(${page && page.type === 'home' && mode === 'site' ? 'true' : 'false'}&&!location.hash&&!/[?&]nointro/.test(location.search)&&!sessionStorage.getItem('bs-intro')&&!matchMedia('(prefers-reduced-motion: reduce)').matches)h.classList.add('intro');}catch(e){}})(document.documentElement)</script>
${css}
<script type="application/ld+json">${safe(jsonld(R, u))}</script>
</head>
<body>
<div id="app">${body}</div>
<div class="sheet-wrap" id="sheetWrap" aria-hidden="true"><div class="backdrop" data-close></div><div class="sheet" id="sheet" role="dialog" aria-modal="true" tabindex="-1"><div class="grab" aria-hidden="true"></div><button type="button" class="icon-btn x" data-close aria-label="Закрити"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button><div id="sheetBody"></div></div></div>
<div class="toast" id="toast" role="status" aria-live="polite"></div>
<script type="application/json" id="d">${safe(data)}</script>
${scripts}
</body>
</html>
`;
}

function main() {
  fs.rmSync(SITE, { recursive: true, force: true });
  for (const d of ['assets', 'fonts', 'img', 'og', 'iphone']) fs.mkdirSync(path.join(SITE, d), { recursive: true });
  fs.mkdirSync(DIST, { recursive: true });
  FONTS.forEach(([f]) => fs.copyFileSync(path.join(FONT_DIR, f), path.join(SITE, 'fonts', f)));
  SHOT_FILES.forEach(f => fs.copyFileSync(path.join(IMG_DIR, f), path.join(SITE, 'img', f)));
  units.units.forEach(u => { if (!u.noimg) fs.copyFileSync(path.join(IMG_DIR, 'u-' + u.post + '.webp'), path.join(SITE, 'img', 'u-' + u.post + '.webp')); });
  const ogDir = path.join(ROOT, 'og');
  if (fs.existsSync(ogDir)) fs.readdirSync(ogDir).filter(f => !f.startsWith('demo-')).forEach(f => fs.copyFileSync(path.join(ogDir, f), path.join(SITE, f === 'og.jpg' ? f : 'og/' + f)));
  fs.writeFileSync(path.join(SITE, 'favicon.svg'), FAVICON);
  fs.writeFileSync(path.join(SITE, '.nojekyll'), '');
  const css = rd('src/style.css');
  fs.writeFileSync(path.join(SITE, 'assets', 'style.css'), css.replace('/*__FONTS__*/', fontCss(false)));
  ['parser.js', 'core.js', 'sound.js', 'client.js', 'intro.js'].forEach(f => fs.copyFileSync(path.join(ROOT, 'src', f), path.join(SITE, 'assets', f)));
  fs.copyFileSync(path.join(ROOT, 'cat', 'cat3d.bundle.js'), path.join(SITE, 'assets', 'cat3d.js'));
  fs.copyFileSync(path.join(ROOT, 'cat', 'cat.bin'), path.join(SITE, 'assets', 'cat.bin'));
  ['cat.png'].forEach(f => { if (fs.existsSync(path.join(ROOT, 'cat', f))) fs.copyFileSync(path.join(ROOT, 'cat', f), path.join(SITE, 'assets', f)); });
  const siteCss = `<link rel="preload" href="${BASE}fonts/${FONTS[0][0]}" as="font" type="font/woff2" crossorigin>\n<link rel="stylesheet" href="${BASE}assets/style.css?v=${ver(path.join(SITE, 'assets', 'style.css'))}">\n<link rel="preload" href="${BASE}assets/${CAT_PNG}" as="image">\n<link rel="preload" href="${BASE}assets/cat3d.js?v=${ver(path.join(SITE, 'assets', 'cat3d.js'))}" as="script">\n<link rel="preload" href="${BASE}assets/cat.bin?v=${ver(path.join(SITE, 'assets', 'cat.bin'))}" as="fetch" crossorigin>`;
  const siteJs = ['parser.js', 'core.js', 'sound.js', 'client.js', 'intro.js'].map(f => `<script src="${BASE}assets/${f}?v=${ver(path.join(SITE, 'assets', f))}"></script>`).join('\n');
  const R = renderer('site');
  fs.writeFileSync(path.join(SITE, 'index.html'), page({ mode: 'site', R, css: siteCss, scripts: siteJs, page: { type: 'home' } }));
  const urls = [SITE_URL];
  units.units.forEach(u => {
    const dir = path.join(SITE, 'iphone', R.slug(u));
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'index.html'), page({ mode: 'site', R, u, css: siteCss, scripts: siteJs, page: { type: 'product', slug: R.slug(u) } }));
    urls.push(SITE_URL + 'iphone/' + R.slug(u) + '/');
  });
  fs.writeFileSync(path.join(SITE, 'sitemap.xml'), '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + urls.map(u => `<url><loc>${u}</loc></url>`).join('\n') + '\n</urlset>\n');
  fs.writeFileSync(path.join(SITE, 'robots.txt'), 'User-agent: *\nAllow: /\nSitemap: ' + SITE_URL + 'sitemap.xml\n');
  fs.writeFileSync(path.join(SITE, '404.html'), page({ mode: 'site', R, css: siteCss, scripts: siteJs, page: { type: 'home' } }));

  /* один файл для перегляду */
  const demoUnits = units.units.map(u => u.noimg ? Object.assign({}, u) : Object.assign({}, u, { img: 'data:image/webp;base64,' + b64(path.join(IMG_DIR, 'u-' + u.post + '.webp')) }));
  const RD = BS.make(Object.assign({}, renderer('demo').cfg, { units: demoUnits }));
  const demoCss = '<style>\n' + css.replace('/*__FONTS__*/', fontCss(true)) + '\n</style>';
  const demoJs = '<script>\n' + rd('cat/cat3d.bundle.js').replace(/<\/script/g, '<\\/script') + '\n</script>\n<script>\n' + ['parser.js', 'core.js', 'sound.js', 'client.js', 'intro.js'].map(f => rd('src/' + f)).join('\n;\n') + '\n</script>';
  const catPngPath = path.join(ROOT, 'cat', CAT_PNG);
  const dhtml = page({ mode: 'demo', R: RD, css: demoCss, scripts: demoJs, page: { type: 'home' }, extraData: { units: demoUnits, catBin: b64(path.join(ROOT, 'cat', 'cat.bin')), catPng: fs.existsSync(catPngPath) ? 'data:image/png;base64,' + b64(catPngPath) : null } });
  fs.writeFileSync(path.join(DIST, 'BLACK STORE demo.html'), dhtml);
  let tot = 0; (function walk(d) { fs.readdirSync(d, { withFileTypes: true }).forEach(e => { const p = path.join(d, e.name); e.isDirectory() ? walk(p) : tot += fs.statSync(p).size; }); })(SITE);
  console.log('pages:', urls.length, 'site KB:', Math.round(tot / 1024), 'demo KB:', Math.round(dhtml.length / 1024));
}
main();
