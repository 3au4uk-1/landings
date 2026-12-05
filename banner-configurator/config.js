/* Настройки конфигуратора баннеров «Аренда Плюс».
   Все ставки себестоимости взяты из onyx (src/calc/products.ts bannerGrommets,
   src/calc/roll.ts planOnRoll) и помечены там как «уточнить»: меняйте здесь,
   формулу в pricing.js трогать не нужно. */
(function (root) {
  'use strict';
  var BANNER_CONFIG = {
    // Цена клиенту = себестоимость × MARKUP
    MARKUP: 3,

    // Клиентская цена «от N ₽» округляется вверх до этого шага, ₽
    PRICE_ROUND_STEP: 100,

    // Лимиты конфигуратора, м. Больше: «Нестандартный размер, рассчитаем индивидуально»
    MAX_WIDTH: 20,
    MAX_HEIGHT: 3,
    MIN_WIDTH: 0.3,
    MIN_HEIGHT: 0.3,
    SIZE_STEP: 0.1,
    MAX_QTY: 100,

    // ── Ставки себестоимости (onyx, «уточнить») ──
    COST: {
      HEM: 0.05,                 // подворот с каждой стороны, м
      ROLL_WIDTHS: [1.6, 2.2, 3.2], // ширины рулонов, м
      PRINT_RATE: 480,           // полотно с печатью, ₽/м²
      WELD_RATE: 80,             // сварка полотен, ₽/пог. м
      GROMMET_PRICE: 25,         // люверс, ₽/шт
      GROMMET_STEP: 0.25,        // шаг люверсов, м
      GROMMETS_MIN_PER_SIDE: 2,
      // В onyx каждая строка сметы округляется вверх до 100 ₽.
      // false = считать точную сумму без округления строк.
      ROUND_LINES: true,
      LINE_ROUND_STEP: 100
    },

    // Значения по умолчанию в конфигураторе
    DEFAULTS: { width: 3, height: 1, qty: 1, bg: '#FE5D26' },

    // TODO: куда отправлять заявку. Пока пусто: форма показывает «заявка принята»,
    // а данные пишутся в консоль (см. app.js, sendLead). На сайте можно поставить '/_order.php'.
    LEAD_ENDPOINT: ''
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = BANNER_CONFIG;
  else root.BANNER_CONFIG = BANNER_CONFIG;
})(typeof self !== 'undefined' ? self : this);
