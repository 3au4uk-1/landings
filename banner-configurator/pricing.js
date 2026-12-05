/* Себестоимость баннера на люверсах. Порт формулы onyx:
   src/calc/products.ts (bannerGrommets) и src/calc/roll.ts (planOnRoll).
   Одна публичная функция: bannerCost(ширина_м, высота_м, опции) -> { total, ... } в рублях.
   Ставки не здесь, а в config.js (BANNER_CONFIG.COST). */
(function (root) {
  'use strict';
  var EPS = 1e-9;

  function r2(n) { return Math.round(n * 100) / 100; }
  function ceilTo(n, step) { return step > 0 ? Math.ceil(n / step - EPS) * step : n; }
  function ceilSafe(x) { return Math.ceil(x - EPS); }

  /* Раскладка полотна на рулоне: перебираем обе ориентации и все рулоны,
     берём самую дешёвую, при равной цене с меньшим числом полотен. */
  function planOnRoll(wp, hp, c) {
    var best = null;
    var orients = [{ across: wp, along: hp }, { across: hp, along: wp }];
    orients.forEach(function (o) {
      c.ROLL_WIDTHS.forEach(function (roll) {
        var strips = Math.max(1, ceilSafe(o.across / roll));
        var area = strips * roll * o.along;
        var weldLen = (strips - 1) * o.along;
        var cost = area * c.PRINT_RATE + weldLen * c.WELD_RATE;
        var cand = { roll: roll, strips: strips, across: o.across, along: o.along,
          area: r2(area), weldLength: r2(weldLen), cost: r2(cost) };
        if (!best || cand.cost < best.cost - EPS ||
            (Math.abs(cand.cost - best.cost) <= EPS && cand.strips < best.strips)) best = cand;
      });
    });
    return best;
  }

  /* Люверсы: на сторону max(2, ceil(длина/шаг)+1) по готовому размеру,
     угол двух соседних выбранных сторон считается один раз. */
  function grommetCount(w, h, sides, c) {
    var per = function (len) { return Math.max(c.GROMMETS_MIN_PER_SIDE, ceilSafe(len / c.GROMMET_STEP) + 1); };
    var s = { top: !!sides.top, right: !!sides.right, bottom: !!sides.bottom, left: !!sides.left };
    var n = (s.top ? per(w) : 0) + (s.bottom ? per(w) : 0) + (s.left ? per(h) : 0) + (s.right ? per(h) : 0);
    var corners = (s.top && s.right) + (s.right && s.bottom) + (s.bottom && s.left) + (s.left && s.top);
    return n - corners;
  }

  /**
   * @param {number} width  готовая ширина, м
   * @param {number} height готовая высота, м
   * @param {object} [opts] { qty=1, sides={top,right,bottom,left} (по умолчанию все), exact=false, config }
   *   exact: true вернёт точную сумму без округления строк, даже если ROUND_LINES включён.
   * @returns {{total:number, exactTotal:number, lines:Array, plan:object, grommets:number, qty:number}}
   */
  function bannerCost(width, height, opts) {
    opts = opts || {};
    var cfg = opts.config || (typeof module !== 'undefined' && module.exports ? require('./config.js') : root.BANNER_CONFIG);
    var c = cfg.COST;
    var qty = Math.max(1, Math.floor(opts.qty || 1));
    var sides = opts.sides || { top: true, right: true, bottom: true, left: true };
    var roundLines = c.ROUND_LINES && !opts.exact;

    var wp = width + 2 * c.HEM, hp = height + 2 * c.HEM;
    var plan = planOnRoll(wp, hp, c);
    var fabricExact = r2(plan.cost * qty);

    var grommets = grommetCount(width, height, sides, c);
    var grommetsExact = r2(grommets * c.GROMMET_PRICE * qty);

    var lines = [
      { key: 'fabric', name: 'Полотно с печатью', exact: fabricExact,
        sum: roundLines ? ceilTo(fabricExact, c.LINE_ROUND_STEP) : fabricExact },
      { key: 'grommets', name: 'Люверсы', exact: grommetsExact,
        sum: roundLines ? ceilTo(grommetsExact, c.LINE_ROUND_STEP) : grommetsExact }
    ];
    return {
      total: r2(lines.reduce(function (a, l) { return a + l.sum; }, 0)),
      exactTotal: r2(fabricExact + grommetsExact),
      lines: lines, plan: plan, grommets: grommets, qty: qty
    };
  }

  /* Цена клиенту: себестоимость × наценка, вверх до PRICE_ROUND_STEP. */
  function clientPrice(cost, cfg) {
    return ceilTo(cost * cfg.MARKUP, cfg.PRICE_ROUND_STEP);
  }

  var api = { bannerCost: bannerCost, clientPrice: clientPrice, planOnRoll: planOnRoll, grommetCount: grommetCount };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.BannerPricing = api;
})(typeof self !== 'undefined' ? self : this);
