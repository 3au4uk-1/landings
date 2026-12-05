// Запуск: node banner-configurator/test/pricing.test.js
const assert = require('node:assert/strict');
const test = require('node:test');
const cfg = require('../config.js');
const { bannerCost, clientPrice } = require('../pricing.js');

const cases = [
  { w: 3, h: 1, area: 3.52, fabric: 1689.6, grommets: 32, gSum: 800, total: 2489.6, strips: 1 },
  { w: 3, h: 2, area: 6.72, fabric: 3225.6, grommets: 40, gSum: 1000, total: 4225.6, strips: 1 },
  { w: 4, h: 4, area: 18.04, fabric: 8987.2, grommets: 64, gSum: 1600, total: 10587.2, strips: 2, roll: 2.2, weld: 4.1 },
];

for (const c of cases) {
  test(`точная себестоимость ${c.w}×${c.h} с люверсами`, () => {
    const r = bannerCost(c.w, c.h, { exact: true });
    assert.equal(r.plan.area, c.area);
    assert.equal(r.plan.strips, c.strips);
    if (c.roll) assert.equal(r.plan.roll, c.roll);
    if (c.weld) assert.equal(r.plan.weldLength, c.weld);
    assert.equal(r.lines[0].sum, c.fabric);
    assert.equal(r.grommets, c.grommets);
    assert.equal(r.lines[1].sum, c.gSum);
    assert.equal(r.total, c.total);
    assert.equal(r.exactTotal, c.total);
    const rounded = bannerCost(c.w, c.h);
    console.log(`${c.w}×${c.h} с люверсами: точно ${r.total} ₽, со строками до 100 ₽ ${rounded.total} ₽, ` +
      `клиенту от ${clientPrice(rounded.total, cfg)} ₽ (по точной: ${clientPrice(r.total, cfg)} ₽)`);
  });
}

test('без люверсов: только полотно, строки люверсов нет', () => {
  const r = bannerCost(3, 1, { grommets: false, exact: true });
  assert.equal(r.grommets, 0);
  assert.equal(r.lines.length, 1);
  assert.equal(r.lines[0].key, 'fabric');
  assert.equal(r.total, 1689.6);
  const r2 = bannerCost(3, 2, { grommets: false, exact: true });
  assert.equal(r2.total, 3225.6);
  const a = bannerCost(3, 1, { grommets: false });
  const b = bannerCost(3, 2, { grommets: false });
  console.log(`3×1 без люверсов: точно 1689.6 ₽, со строками до 100 ₽ ${a.total} ₽, клиенту от ${clientPrice(a.total, cfg)} ₽`);
  console.log(`3×2 без люверсов: точно 3225.6 ₽, со строками до 100 ₽ ${b.total} ₽, клиенту от ${clientPrice(b.total, cfg)} ₽`);
});

test('округление строк вверх до 100 по флагу', () => {
  const r = bannerCost(3, 1);
  assert.deepEqual(r.lines.map(l => l.sum), [1700, 800]);
  assert.equal(r.total, 2500);
  const no = bannerCost(3, 1, { grommets: false });
  assert.deepEqual(no.lines.map(l => l.sum), [1700]);
  assert.equal(no.total, 1700);
});

test('по умолчанию люверсы включены', () => {
  assert.equal(bannerCost(3, 1, { exact: true }).grommets, 32);
});
