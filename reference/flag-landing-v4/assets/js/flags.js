/* Флаги: калькулятор первого экрана и отправка заявок.
   Цены — только здесь, в FLAG_PRICE. null = «Стоимость по запросу».
   Приём заявок: LEAD_ENDPOINT. Пока пусто — форма честно говорит, что заявка
   не ушла, и предлагает позвонить. На сайте «Аренда Плюс» можно поставить
   '/_order.php' — поля те же, что у форм сайта (tip, name, name2, subject, phone, text, fav). */
(function () {
  'use strict';
  var LEAD_ENDPOINT = '';
  var FLAG_PRICE = {
    // за 1 шт, ₽. Пример: teardrop: { kit: 12000, fabric: 4000, rentKit: 3000 }
    teardrop: { kit: null, fabric: null, rentKit: null },
    feather: { kit: null, fabric: null, rentKit: null },
    sail: { kit: null, fabric: null, rentKit: null },
    rectangle: { kit: null, fabric: null, rentKit: null },
    classic: { kit: null, fabric: null, rentKit: null },
    individual: { kit: null, fabric: null, rentKit: null },
    delivery: null
  };
  var NAMES = { teardrop: 'Капля', feather: 'Перо', sail: 'Парус', rectangle: 'Прямоугольный', classic: 'На флагштоке', individual: 'Свой каркас' };
  var INTENT = { buy: 'Купить', rent: 'Аренда на даты', fabric: 'Только полотно' };

  var root = document.querySelector('.obg-root');
  if (!root) return;
  var box = root.querySelector('[data-calc="box"]');
  var out = box.querySelector('[data-calc="out"]');
  var manual = box.querySelector('[data-calc="qty-manual"]');
  var textFields = root.querySelectorAll('[data-calc-text]');

  function money(n) { return n == null ? null : String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + ' ₽'; }
  function picked(g) { var on = box.querySelector('[data-calc="' + g + '"] .obg-on'); return on ? on.getAttribute('data-val') : ''; }
  function qty() { var v = parseInt(manual && manual.value, 10); if (v > 0) return Math.min(v, 999); return parseInt(picked('qty'), 10) || 1; }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  function compute() {
    var shape = picked('shape') || 'teardrop', intent = picked('intent') || 'buy', q = qty();
    var p = FLAG_PRICE[shape] || {};
    var lines = [];
    if (intent === 'fabric') lines.push({ name: 'Полотно с печатью «' + NAMES[shape] + '»', qty: q, unit: p.fabric });
    else if (intent === 'rent') lines.push({ name: 'Флаг «' + NAMES[shape] + '» в аренду', qty: q, unit: p.rentKit });
    else lines.push({ name: 'Флаг «' + NAMES[shape] + '»: полотно, мачта, основание', qty: q, unit: p.kit });
    if (intent !== 'fabric') lines.push({ name: 'Доставка и монтаж', qty: 1, unit: FLAG_PRICE.delivery });
    var total = 0, known = true;
    lines.forEach(function (l) { l.sum = l.unit == null ? null : l.unit * l.qty; if (l.sum == null) known = false; else total += l.sum; });
    return { shape: shape, intent: intent, qty: q, lines: lines, total: known ? total : null };
  }

  function render() {
    var r = compute();
    var html = '<ul class="obg-qc__list">';
    r.lines.forEach(function (l) {
      html += '<li><span>' + esc(l.name) + (l.qty > 1 || l.name.indexOf('Доставка') < 0 ? ' × ' + l.qty : '') + '</span><span>' + (money(l.sum) || 'по запросу') + '</span></li>';
    });
    html += '</ul><div class="obg-qc__total"><span class="obg-qc__sum' + (r.total == null ? ' flg-sum--ask' : '') + '">' + (money(r.total) || 'Стоимость по запросу') + '</span><span class="obg-qc__per">' + (r.total == null ? 'точную цену пришлём в смете' : '') + '</span></div>';
    out.innerHTML = html;
    var t = ['Расчёт со страницы флагов: ' + INTENT[r.intent] + ', ' + NAMES[r.shape] + ', ' + r.qty + ' шт.'];
    r.lines.forEach(function (l) { t.push(l.name + ' - ' + l.qty + ' шт.'); });
    t.push('Итого: ' + (r.total == null ? 'по запросу' : Math.round(r.total) + ' руб.'));
    for (var k = 0; k < textFields.length; k++) textFields[k].value = t.join('\n');
  }
  function select(group, val) {
    var chip = box.querySelector('[data-calc="' + group + '"] .obg-chip[data-val="' + val + '"]');
    if (!chip) return;
    chip.parentNode.querySelectorAll('.obg-chip').forEach(function (c) { c.classList.remove('obg-on'); });
    chip.classList.add('obg-on');
  }
  box.addEventListener('click', function (e) {
    var chip = e.target.closest('.obg-chip[data-val]');
    if (!chip || !box.contains(chip)) return;
    chip.parentNode.querySelectorAll('.obg-chip').forEach(function (c) { c.classList.remove('obg-on'); });
    chip.classList.add('obg-on');
    if (chip.closest('[data-calc="qty"]') && manual) manual.value = '';
    render();
  });
  if (manual) manual.addEventListener('input', function () {
    box.querySelectorAll('[data-calc="qty"] .obg-chip[data-val]').forEach(function (c) { c.classList.remove('obg-on'); });
    render();
  });
  /* карточки и плитки предвыбирают форму в калькуляторе; теги — заполняют «Что нужно» */
  root.addEventListener('click', function (e) {
    var a = e.target.closest('[data-shape]');
    if (a) { select('shape', a.getAttribute('data-shape')); if (a.hasAttribute('data-intent')) select('intent', a.getAttribute('data-intent')); render(); }
    var n = e.target.closest('[data-need]');
    if (n) { var c = document.getElementById('obg-f-comment'); if (c) c.value = n.getAttribute('data-need'); }
  });
  render();

  /* ── формы: маска телефона как на сайте, честная отправка ── */
  function digits(v) { return (v || '').replace(/\D/g, ''); }
  function formatPhone(raw) {
    var d = digits(raw); if (!d) return '';
    if (d[0] === '8') d = '7' + d.slice(1);
    if (d[0] !== '7') d = '7' + d;
    d = d.slice(0, 11);
    var s = '+7';
    if (d.length > 1) s += ' (' + d.slice(1, 4);
    if (d.length >= 4) s += ')';
    if (d.length > 4) s += ' ' + d.slice(4, 7);
    if (d.length > 7) s += '-' + d.slice(7, 9);
    if (d.length > 9) s += '-' + d.slice(9, 11);
    return s;
  }
  function bindPhone(input) {
    var erasing = false;
    input.addEventListener('keydown', function (e) { erasing = (e.key === 'Backspace' || e.key === 'Delete'); });
    input.addEventListener('input', function () {
      var d = digits(input.value);
      if (erasing && /[\s()\-]$/.test(formatPhone(d))) d = d.slice(0, -1);
      input.value = formatPhone(d); erasing = false;
    });
    input.addEventListener('focus', function () { if (!input.value) input.value = '+7 ('; });
    input.addEventListener('blur', function () { if (digits(input.value).length <= 1) input.value = ''; });
  }
  function telLink() {
    var tel = root.querySelector('a[href^="tel:"]');
    return '<a href="' + (tel ? tel.getAttribute('href') : '#') + '" rel="nofollow">8 (495) 256-40-47</a>';
  }
  function submit(form) {
    var phone = form.querySelector('[data-f="phone"]');
    var name = form.querySelector('[data-f="name"]');
    var text = form.querySelector('[data-f="text"]');
    var err = form.querySelector('[data-f="error"]');
    var done = form.parentNode && form.parentNode.querySelector('[data-f="done"]');
    var btn = form.querySelector('button[type="submit"]');
    if (digits(phone.value).length !== 11) {
      phone.classList.add('obg-bad');
      if (err) { err.textContent = 'Проверьте номер — нужно 11 цифр'; err.hidden = false; }
      phone.focus(); return;
    }
    phone.classList.remove('obg-bad'); if (err) err.hidden = true;
    var body = new URLSearchParams();
    body.set('tip', 'phone'); body.set('name', (name && name.value.trim()) || ''); body.set('name2', '');
    body.set('subject', form.getAttribute('data-subject') || 'Флаги: заявка'); body.set('phone', phone.value);
    var lines = [];
    form.querySelectorAll('[data-extra]').forEach(function (el) { if (el.value) lines.push(el.getAttribute('data-extra') + ': ' + el.value); });
    if (text && text.value) lines.unshift(text.value);
    body.set('text', lines.join('\n')); body.set('fav', '0');
    if (!LEAD_ENDPOINT) {
      if (err) { err.innerHTML = 'Онлайн-приём заявок на этой странице ещё не подключён — заявка не отправлена. Позвоните: ' + telLink(); err.hidden = false; }
      return;
    }
    if (btn) { btn.disabled = true; btn.setAttribute('data-label', btn.textContent); btn.textContent = 'Отправляем…'; }
    fetch(LEAD_ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8' }, body: body.toString() })
      .then(function (res) {
        if (!res.ok) throw new Error('http');
        form.hidden = true; if (done) done.hidden = false;
      })
      .catch(function () {
        if (btn) { btn.disabled = false; btn.textContent = btn.getAttribute('data-label') || 'Отправить'; }
        if (err) { err.innerHTML = 'Не отправилось. Позвоните — ' + telLink(); err.hidden = false; }
      });
  }
  root.querySelectorAll('form[data-subject]').forEach(function (form) {
    var phone = form.querySelector('[data-f="phone"]');
    if (phone) bindPhone(phone);
    form.addEventListener('submit', function (e) { e.preventDefault(); submit(form); });
  });
  window.FLAGS = { compute: compute, price: FLAG_PRICE };
})();
