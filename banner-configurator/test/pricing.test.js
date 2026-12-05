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
  test(`точная себестоимость ${c.w}×${c.h}`, () => {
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
    console.log(`${c.w}×${c.h}: точно ${r.total} ₽, со строками до 100 ₽ ${rounded.total} ₽, ` +
      `клиенту от ${clientPrice(rounded.total, cfg)} ₽ (по точной: ${clientPrice(r.total, cfg)} ₽)`);
  });
}

test('qty умножает строки', () => {
  assert.equal(bannerCost(3, 1, { qty: 2, exact: true }).total, 4979.2);
});
test('округление строк вверх до 100 по флагу', () => {
  const r = bannerCost(3, 1);
  assert.deepEqual(r.lines.map(l => l.sum), [1700, 800]);
  assert.equal(r.total, 2500);
});
test('люверсы только сверху и снизу: без углов', () => {
  assert.equal(bannerCost(3, 1, { sides: { top: true, bottom: true }, exact: true }).grommets, 26);
});
test('люверсы сверху и справа: один общий угол', () => {
  assert.equal(bannerCost(3, 1, { sides: { top: true, right: true }, exact: true }).grommets, 17);
});
