/* BLACK STORE: оновлення наявності з Telegram-каналу @black_store_mk і курсу НБУ.
   Запускається в GitHub Actions кожні 30 хвилин. Нічого не вигадує:
   - новий пост з iPhone → новий телефон (кадр з відео, ціна в $, батарея, пам'ять…);
   - пост зник з каналу або в ньому написано «ПРОДАНО» → телефон «Продано»;
   - змінилась ціна в пості → змінюється на сайті;
   - курс НБУ на сьогодні → ціни в гривнях. */
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const BSParse = require(path.join(ROOT, 'src', 'parser.js'));
const FILE = path.join(ROOT, 'data', 'units.json');
const IMG = path.join(ROOT, 'img');
const CHANNEL = 'black_store_mk';
const data = JSON.parse(fs.readFileSync(FILE, 'utf8'));
const before = JSON.stringify(data);
const log = (...a) => console.log(...a);
const UA = { 'user-agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131 Safari/537.36', 'accept-language': 'uk,en;q=0.8' };
const kyivDay = d => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Kyiv', year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
const MON_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
let newUnits = 0;

/* ---------- курс НБУ ---------- */
async function rate() {
  try {
    const r = await fetch('https://bank.gov.ua/NBUStatService/v1/statdirectory/exchange?valcode=USD&date=' + kyivDay(new Date()).replace(/-/g, '') + '&json', { headers: UA }); // курс, що діє СЬОГОДНІ (без дати НБУ у вихідні віддає курс на понеділок)
    const j = await r.json();
    const v = j && j[0] && +j[0].rate, dt = j && j[0] && j[0].exchangedate; // "18.12.2026"
    if (!(v > 20 && v < 100) || !/^\d\d\.\d\d\.\d{4}$/.test(dt)) throw new Error('bad rate ' + JSON.stringify(j).slice(0, 80));
    if (data.rate.date !== dt || Math.abs(data.rate.usd_uah - v) > 1e-6) {
      const [d, m, y] = dt.split('.');
      Object.assign(data.rate, { usd_uah: Math.round(v * 10000) / 10000, date: dt, label_uk: `курс НБУ на ${dt}`, label_ru: `курс НБУ на ${dt}`, label_en: `NBU rate of ${+d} ${MON_EN[+m - 1]} ${y}` });
      log('курс НБУ:', v, dt);
    }
  } catch (e) { log('курс: пропускаю —', e.message); }
}

/* ---------- сторінка каналу ---------- */
const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'", apos: "'", nbsp: ' ' };
const decode = s => s.replace(/&(#x?[0-9a-f]+|\w+);/gi, (m, e) => {
  if (e[0] === '#') return String.fromCodePoint(e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : +e.slice(1));
  return ENT[e] != null ? ENT[e] : m;
});
function parsePage(html) {
  const out = [];
  const parts = html.split('<div class="tgme_widget_message_wrap').slice(1);
  for (const p of parts) {
    const id = +((/data-post="[\w]+\/(\d+)"/.exec(p) || [])[1] || 0);
    if (!id) continue;
    const time = (/<time[^>]*datetime="([^"]+)"/.exec(p) || [])[1] || null;
    const tm = /<div class="tgme_widget_message_text[^"]*"[^>]*>([\s\S]*?)<\/div>/.exec(p);
    const text = tm ? decode(tm[1].replace(/<br\s*\/?>/gi, '\n').replace(/<[^>]+>/g, '')).trim() : '';
    const video = (/<video[^>]*\ssrc="([^"]+)"/.exec(p) || [])[1] || null;
    const photo = (/tgme_widget_message_photo_wrap[^>]*background-image:url\('([^']+)'\)/.exec(p) || [])[1] || null;
    const thumb = (/tgme_widget_message_video_thumb"[^>]*background-image:url\('([^']+)'\)/.exec(p) || [])[1] || null;
    out.push({ id, time, text, video: video && decode(video), photo: photo && decode(photo), thumb: thumb && decode(thumb) });
  }
  return out;
}

/* ---------- кадр з відео → фото 4:5 ---------- */
async function download(url, file) {
  const r = await fetch(url, { headers: UA });
  if (!r.ok) throw new Error('HTTP ' + r.status);
  fs.writeFileSync(file, Buffer.from(await r.arrayBuffer()));
}
function probe(file) {
  const o = execFileSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height:format=duration', '-of', 'json', file]).toString();
  const j = JSON.parse(o); const s = j.streams[0];
  return { w: s.width, h: s.height, d: +j.format.duration || 0 };
}
async function makePhoto(post) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'bs-'));
  try {
    let src = null;
    if (post.video) { src = path.join(tmp, 'v.mp4'); await download(post.video, src); }
    else if (post.photo) { src = path.join(tmp, 'p.jpg'); await download(post.photo, src); }
    else return false;
    const { w, h, d } = probe(src);
    const ch = Math.min(h, Math.round(w * 1.25)), cw = Math.round(ch / 1.25);
    const x = Math.round((w - cw) / 2), y = Math.round((h - ch) * 0.45);
    const args = ['-y', '-v', 'error'];
    if (post.video) args.push('-ss', (d * 0.4).toFixed(2));
    args.push('-i', src, '-frames:v', '1', '-vf', `crop=${cw}:${ch}:${x}:${y},scale=720:900:flags=lanczos`, '-c:v', 'libwebp', '-quality', '80', path.join(IMG, `u-${post.id}.webp`));
    execFileSync('ffmpeg', args);
    return true;
  } catch (e) { log('фото для', post.id, 'не вийшло —', e.message); return false; }
  finally { fs.rmSync(tmp, { recursive: true, force: true }); }
}

/* ---------- головне ---------- */
async function main() {
  await rate();
  const r = await fetch(`https://t.me/s/${CHANNEL}`, { headers: UA });
  if (!r.ok) throw new Error('канал: HTTP ' + r.status);
  const posts = parsePage(await r.text());
  if (posts.length < 3) throw new Error('канал: замало постів (' + posts.length + '), не чіпаю дані');
  const ids = posts.map(p => p.id), lo = Math.min(...ids), hi = Math.max(...ids);
  const byPost = new Map(data.units.filter(u => u.post).map(u => [u.post, u]));
  const skipped = new Set(data.skipped || []);
  const today = kyivDay(new Date());
  log('на сторінці каналу пости', lo, '…', hi);

  for (const p of posts.sort((a, b) => a.id - b.id)) {
    const u = byPost.get(p.id);
    if (u) {
      /* відомий телефон: продано? нова ціна? */
      if (!u.sold && /ПРОДАН|SOLD/i.test(p.text)) { u.sold = true; u.sold_date = today; log('продано (позначка в пості):', p.id, u.model); continue; }
      const parsed = BSParse.parse(p.text);
      const n = parsed.kind === 'single' && parsed.units[0];
      if (n && n.price_usd) {
        /* ціну міняємо лише тоді, коли змінився сам пост, а не коли розбір відрізняється від даних */
        if (u.src_price == null) u.src_price = n.price_usd;
        else if (n.price_usd !== u.src_price && Math.abs(n.price_usd - u.price_usd) < u.price_usd * 0.5) {
          log('нова ціна в пості:', p.id, u.model, u.price_usd, '→', n.price_usd);
          u.old_usd = n.old_usd || (n.price_usd < u.price_usd ? u.price_usd : null); u.price_usd = n.price_usd; u.src_price = n.price_usd;
        }
      }
      continue;
    }
    if (skipped.has(p.id) || p.id <= (data.min_post || 0)) continue;
    const parsed = BSParse.parse(p.text);
    const n = parsed.kind === 'single' && parsed.units[0];
    if (!n || !/^iPhone /.test(n.model) || !n.price_usd || !n.memory) { skipped.add(p.id); log('пропускаю пост', p.id, '(не окремий iPhone)'); continue; }
    const unit = {
      post: p.id, date: p.time ? kyivDay(new Date(p.time)) : today,
      model: n.model, family: n.family, memory: n.memory, color: n.color, battery: n.battery, sim: n.sim,
      price_usd: n.price_usd, old_usd: n.old_usd || null, cycles: n.cycles, condition: n.condition, gift: n.gift, warranty: n.warranty, src_price: n.price_usd
    };
    if (!(await makePhoto(p))) unit.noimg = true;
    data.units.push(unit); byPost.set(p.id, unit); newUnits++;
    log('новий телефон:', p.id, unit.model, unit.memory + 'GB', unit.battery + '%', unit.price_usd + '$');
  }

  /* пост видалили з каналу (у межах сторінки, яку бачимо) → продано */
  for (const u of data.units) {
    if (u.post && !u.sold && u.post >= lo && u.post <= hi && !ids.includes(u.post)) {
      u.sold = true; u.sold_date = today; log('продано (пост видалено):', u.post, u.model);
    }
  }
  data.skipped = [...skipped].sort((a, b) => a - b).slice(-200);
  data.today = today;
  const changed = JSON.stringify(data) !== before;
  if (changed) { data.synced_at = new Date().toISOString(); fs.writeFileSync(FILE, JSON.stringify(data, null, 1) + '\n'); }
  log(changed ? 'є зміни' : 'змін немає', '; нових телефонів:', newUnits);
  if (process.env.GITHUB_OUTPUT) fs.appendFileSync(process.env.GITHUB_OUTPUT, `changed=${changed}\nnew_units=${newUnits > 0}\n`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main().catch(e => { console.error('Помилка:', e.message); process.exit(1); });

export { parsePage, decode, makePhoto };
