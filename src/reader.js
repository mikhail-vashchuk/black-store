/* Reader for other shops' Telegram channels. Sits on top of parser.js and does not change it:
   Armen's site keeps reading its own posts exactly as before.
   Adds: prices in hryvnias, colour taken from the title line, 1 TB, several phones in one post. */
const BSParse = require('./parser.js');

const MODEL = /iPhone\s+(?:\d{1,2}e?|XS\s?Max|XS|XR|X|SE\s?20\d\d|Air)(?:\s+(?:Pro\s?Max|Pro|Plus|mini|Air))?/i;
const COLOURS = [
  'Cosmic Orange', 'Deep Blue', 'Deep Purple', 'Pacific Blue', 'Sierra Blue', 'Mist Blue', 'Alpine Green', 'Space Black', 'Space Gray',
  'White Titanium', 'Natural Titanium', 'Black Titanium', 'Blue Titanium', 'Desert Titanium', 'Titanium Black', 'Product Red',
  'Graphite', 'Midnight', 'Starlight', 'Ultramarine', 'Teal', 'Lavender', 'Sage', 'Natural', 'Desert',
  'Orange', 'Blue', 'Black', 'White', 'Gold', 'Silver', 'Green', 'Pink', 'Purple', 'Red', 'Yellow',
];
// money that is not the price of the phone
const NOT_PRICE = /доставк|завдат|передоплат|предоплат|знижк|скидк|бонус|ремонт|чохол|скло|розстрочк|рассрочк|платеж|на місяць|в месяц/i;
const num = (s) => parseInt(String(s).replace(/\D/g, ''), 10);

function hryvnias(text) {
  const found = [];
  for (const line of text.split('\n')) {
    if (NOT_PRICE.test(line)) continue;
    const re = /(\d{1,3}(?:[ \u00a0.]\d{3})+|\d{4,6})\s*(?:грн|гривень|₴|uah)/gi;
    for (let m; (m = re.exec(line)); ) { const v = num(m[1]); if (v >= 1000 && v <= 200000) found.push(v); }
  }
  if (!found.length) return null;
  const last = found[found.length - 1];
  return found.length > 1 && last < found[0] ? { price: last, old: found[0] } : { price: found[0], old: null };
}

const titleOf = (text) => text.split('\n').find((l) => MODEL.test(l)) || '';
function colourOf(title) {
  const low = title.toLowerCase();
  return COLOURS.find((c) => low.includes(c.toLowerCase())) || null;
}

function one(text) {
  const title = titleOf(text);
  if (!title) return null;
  const uah = hryvnias(text);
  // parser.js needs a dollar price to accept a post: lend it one when the shop writes only hryvnias
  const dollars = /\d\s*\$/.test(text);
  if (!dollars && !uah) return null;
  const unit = BSParse.parse(dollars ? text : `${text}\nЦІНА: 999$`).units[0];
  if (!unit) return null;
  if (!dollars) { unit.price_usd = null; unit.old_usd = null; }
  unit.price_uah = uah ? uah.price : null;
  unit.old_uah = dollars ? null : uah && uah.old;
  unit.color = unit.color || colourOf(title);
  if (/\b1\s?(?:tb|тб)\b/i.test(title)) unit.memory = 1024;
  return unit;
}

const SOLD = /продан|sold/i;

/** One post in, phones out. sold: the post itself says the phone is gone. */
function read(text) {
  if (!text || !text.trim()) return { units: [], sold: false };
  const rows = text.split('\n').filter((l) => MODEL.test(l) && /\d\s*(?:\$|грн|₴)/i.test(l));
  const units = rows.length > 1 ? rows.map(one).filter(Boolean) : [one(text)].filter(Boolean);
  return { units, sold: rows.length < 2 && SOLD.test(text) };
}

module.exports = { read, hryvnias, colourOf };
