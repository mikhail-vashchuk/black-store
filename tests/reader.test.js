const test = require('node:test');
const assert = require('node:assert/strict');
const { read } = require('../src/reader.js');
const BSParse = require('../src/parser.js');
const first = (t) => read(t).units[0];
const pick = (u) => u && [u.model, u.memory, u.color, u.battery, u.price_usd, u.price_uah];

test('dollar price with hryvnias in brackets', () => {
  assert.deepEqual(pick(first('#x_iPhone14Pro\niPhone 14 Pro 256GB Black 🖤\nЦіна - 625$ (28 130грн)\n👉🏻Акумулятор 93%🔋\n👉🏻Гарантія до 2-х років')),
    ['iPhone 14 Pro', 256, 'Black', 93, 625, 28130]);
});
test('dollar price, colour in the title', () => {
  assert.deepEqual(pick(first('📱IPhone 12 256gb Green🤍\n• Used📱\n• 100%🔋\n• Ціна 290$🔥')), ['iPhone 12', 256, 'Green', 100, 290, null]);
});
test('hryvnias only', () => {
  assert.deepEqual(pick(first('iPhone 14 Pro 256 Gb Deep Purple\n📱Стан 9/10\n🔋Батарея: 92%\n💵 28 000 грн')), ['iPhone 14 Pro', 256, 'Deep Purple', 92, null, 28000]);
  assert.deepEqual(pick(first('iPhone 13 128gb green -14999 грн ідеальний')), ['iPhone 13', 128, 'Green', null, null, 14999]);
  assert.deepEqual(pick(first('iPhone 15 pro max 256gb white titanium повний комплект - 38999 грн')), ['iPhone 15 Pro Max', 256, 'White Titanium', null, null, 38999]);
});
test('old and new price in hryvnias', () => {
  const u = first('iPhone 15 128gb black\nАкумулятор 88%\n22999 грн\n20500 грн');
  assert.equal(u.price_uah, 20500); assert.equal(u.old_uah, 22999);
});
test('delivery and deposit are not the price', () => {
  assert.equal(first('iPhone 13 128gb pink\nЗавдаток 1000 грн\nЦіна 14 000 грн').price_uah, 14000);
  assert.equal(first('iPhone 13 128gb pink\nДоставка 1200 грн'), undefined);
});
test('several phones in one post', () => {
  const r = read('Актуальні моделі\nOpen Box IPhone 17 Pro Max 512gb Silver 100% - 1520$\nIPhone 15 128gb Black 100% - 570$\nIPhone 16 1tb Teal - 41 000 грн');
  assert.deepEqual(r.units.map((u) => [u.model, u.memory, u.color, u.price_usd, u.price_uah]),
    [['iPhone 17 Pro Max', 512, 'Silver', 1520, null], ['iPhone 15', 128, 'Black', 570, null], ['iPhone 16', 1024, 'Teal', null, 41000]]);
});
test('sold mark and posts that are not phones', () => {
  assert.equal(read('iPhone 12 Pro 128gb - 11900 грн\nПродано').sold, true);
  assert.equal(read('Працюємо щодня з 10:00 до 20:00').units.length, 0);
});
test('Armen\'s own reader is unchanged', () => {
  assert.equal(BSParse.parse('iPhone 13 128gb green -14999 грн').units.length, 0);
});
