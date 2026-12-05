/* Конструктор баннера: состояние, 3D-превью (three.js), 2D-фолбэк, айдентика, цена, заявка.
   Всё на клиенте, без внешних сервисов. Цена: pricing.js, ставки и наценка: config.js. */
(function () {
  'use strict';
  var CFG = window.BANNER_CONFIG, P = window.BannerPricing;
  var $ = function (id) { return document.getElementById(id); };
  var PERSON_H = 1.75;      // рост силуэта, м
  var LIFT = 0.25;          // баннер приподнят над землёй в превью, м

  var state = {
    w: CFG.DEFAULTS.width, h: CFG.DEFAULTS.height, qty: CFG.DEFAULTS.qty,
    sides: { top: true, right: true, bottom: true, left: true },
    bg: CFG.DEFAULTS.bg, img: null, fileName: '', fit: 'logo',
    ls: 60, lx: 50, ly: 50
  };

  /* ── утилиты ── */
  function fmtM(n) { return (Math.round(n * 10) / 10).toFixed(1).replace('.', ','); }
  function money(n) { return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0') + '\u00a0₽'; }
  function num(v) { var n = parseFloat(String(v).replace(',', '.').replace(/[^\d.]/g, '')); return isFinite(n) ? n : NaN; }
  function snap(n) { return Math.round(n / CFG.SIZE_STEP) * CFG.SIZE_STEP; }
  function isCustom() { return state.w > CFG.MAX_WIDTH + 1e-9 || state.h > CFG.MAX_HEIGHT + 1e-9; }
  function sideList() { return ['top', 'bottom', 'left', 'right'].filter(function (k) { return state.sides[k]; }); }
  var SIDE_RU = { top: 'сверху', bottom: 'снизу', left: 'слева', right: 'справа' };

  /* ── холст с макетом баннера (общий для 3D-текстуры, 2D и превью в заявке) ── */
  var art = document.createElement('canvas');
  function drawArt() {
    var maxPx = 2048, ratio = state.w / state.h;
    var W = ratio >= 1 ? maxPx : Math.max(64, Math.round(maxPx * ratio));
    var H = ratio >= 1 ? Math.max(64, Math.round(maxPx / ratio)) : maxPx;
    art.width = W; art.height = H;
    var c = art.getContext('2d');
    c.fillStyle = state.bg; c.fillRect(0, 0, W, H);
    if (state.img) {
      var iw = state.img.width, ih = state.img.height, dw, dh;
      if (state.fit === 'cover' || state.fit === 'contain') {
        var k = state.fit === 'cover' ? Math.max(W / iw, H / ih) : Math.min(W / iw, H / ih);
        dw = iw * k; dh = ih * k;
        c.drawImage(state.img, (W - dw) / 2, (H - dh) / 2, dw, dh);
      } else {
        dh = H * state.ls / 100; dw = dh * iw / ih;
        if (dw > W * 0.98) { dw = W * 0.98; dh = dw * ih / iw; }
        var x = (W - dw) * state.lx / 100, y = (H - dh) * state.ly / 100;
        c.drawImage(state.img, x, y, dw, dh);
      }
    } else {
      // заглушка, пока нет файла
      c.fillStyle = contrast(state.bg, 0.85);
      c.textAlign = 'center'; c.textBaseline = 'middle';
      var fs = Math.min(H * 0.22, W * 0.09);
      c.font = '700 ' + fs + 'px Comfortaa, Inter, sans-serif';
      c.fillText('ВАШ ЛОГОТИП', W / 2, H / 2);
    }
    drawGrommets(c, W, H);
  }
  function contrast(hex, a) {
    var v = parseInt(hex.slice(1), 16), r = v >> 16, g = (v >> 8) & 255, b = v & 255;
    return (0.299 * r + 0.587 * g + 0.114 * b) > 160 ? 'rgba(49,45,43,' + a + ')' : 'rgba(255,255,255,' + a + ')';
  }
  /* люверсы рисуем по той же логике, что и считаем в pricing.js */
  function drawGrommets(c, W, H) {
    var pxm = W / state.w, inset = 0.025 * pxm, r = Math.max(2, 0.014 * pxm);
    var step = CFG.COST.GROMMET_STEP, pts = [];
    function side(len, fn) {
      var n = Math.max(CFG.COST.GROMMETS_MIN_PER_SIDE, Math.ceil(len / step - 1e-9) + 1);
      for (var i = 0; i < n; i++) pts.push(fn(i / (n - 1)));
    }
    if (state.sides.top) side(state.w, function (t) { return [inset + t * (W - 2 * inset), inset]; });
    if (state.sides.bottom) side(state.w, function (t) { return [inset + t * (W - 2 * inset), H - inset]; });
    if (state.sides.left) side(state.h, function (t) { return [inset, inset + t * (H - 2 * inset)]; });
    if (state.sides.right) side(state.h, function (t) { return [W - inset, inset + t * (H - 2 * inset)]; });
    c.lineWidth = Math.max(1, r * 0.55);
    pts.forEach(function (p) {
      c.beginPath(); c.arc(p[0], p[1], r, 0, Math.PI * 2);
      c.fillStyle = 'rgba(30,30,30,.55)'; c.fill();
      c.strokeStyle = '#d9dcdf'; c.stroke();
    });
  }

  /* ── силуэт человека ── */
  function drawPerson(c, cx, feetY, hp, color) {
    var u = hp / 100;
    c.save(); c.fillStyle = color;
    c.beginPath(); c.arc(cx, feetY - 93 * u, 6.5 * u, 0, Math.PI * 2); c.fill();
    rr(c, cx - 11 * u, feetY - 85 * u, 22 * u, 38 * u, 7 * u);
    rr(c, cx - 15 * u, feetY - 83 * u, 6 * u, 34 * u, 3 * u);
    rr(c, cx + 9 * u, feetY - 83 * u, 6 * u, 34 * u, 3 * u);
    rr(c, cx - 10 * u, feetY - 50 * u, 9 * u, 50 * u, 3.5 * u);
    rr(c, cx + 1 * u, feetY - 50 * u, 9 * u, 50 * u, 3.5 * u);
    c.restore();
  }
  function rr(c, x, y, w, h, r) {
    c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); c.fill();
  }

  /* ── 2D-сцена (фолбэк без WebGL и картинка для заявки) ── */
  function draw2D(cv, cssW, cssH, dpr) {
    cv.width = Math.round(cssW * dpr); cv.height = Math.round(cssH * dpr);
    var c = cv.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0);
    var g = c.createLinearGradient(0, 0, 0, cssH); g.addColorStop(0, '#eef0f3'); g.addColorStop(1, '#dfe2e6');
    c.fillStyle = g; c.fillRect(0, 0, cssW, cssH);
    var gap = 0.5, sceneW = 0.5 + gap + state.w + 0.6, sceneH = Math.max(state.h + LIFT, PERSON_H) + 0.55;
    var pad = 28, s = Math.min((cssW - pad * 2) / sceneW, (cssH - pad * 2) / sceneH);
    var ground = cssH - pad - 0.1 * s, x0 = (cssW - sceneW * s) / 2;
    c.fillStyle = 'rgba(49,45,43,.12)'; c.fillRect(0, ground, cssW, cssH - ground);
    var bx = x0 + (0.5 + gap) * s, bw = state.w * s, bh = state.h * s, by = ground - (LIFT + state.h) * s;
    c.fillStyle = 'rgba(0,0,0,.12)'; c.fillRect(bx + 4, by + 6, bw, bh);
    c.drawImage(art, bx, by, bw, bh);
    c.strokeStyle = 'rgba(49,45,43,.25)'; c.lineWidth = 1; c.strokeRect(bx + .5, by + .5, bw - 1, bh - 1);
    drawPerson(c, x0 + 0.25 * s, ground, PERSON_H * s, 'rgba(49,45,43,.78)');
    // размеры
    c.strokeStyle = '#FE5D26'; c.fillStyle = '#312D2B'; c.lineWidth = 1.5;
    c.font = '600 ' + Math.max(12, Math.min(16, cssW / 40)) + 'px Inter, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'bottom';
    var ty = by - 10; dimLine(c, bx, ty, bx + bw, ty); c.fillText(fmtM(state.w) + ' м', bx + bw / 2, ty - 4);
    var rx = bx + bw + 12; dimLine(c, rx, by, rx, by + bh);
    c.save(); c.translate(rx + 6, by + bh / 2); c.rotate(-Math.PI / 2); c.textBaseline = 'top'; c.fillText(fmtM(state.h) + ' м', 0, 0); c.restore();
    c.textBaseline = 'top'; c.fillStyle = 'rgba(49,45,43,.6)'; c.font = '12px Inter, sans-serif';
    c.fillText('1,75 м', x0 + 0.25 * s, ground + 4);
  }
  function dimLine(c, x1, y1, x2, y2) {
    c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2);
    var vert = x1 === x2, t = 5;
    if (vert) { c.moveTo(x1 - t, y1); c.lineTo(x1 + t, y1); c.moveTo(x2 - t, y2); c.lineTo(x2 + t, y2); }
    else { c.moveTo(x1, y1 - t); c.lineTo(x1, y1 + t); c.moveTo(x2, y2 - t); c.lineTo(x2, y2 + t); }
    c.stroke();
  }

  /* ── 3D-сцена ── */
  var view = $('bc-view'), cv3 = $('bc-canvas3d'), cv2 = $('bc-canvas2d');
  var three = null, mode = '3d';
  var orbit = { yaw: -0.38, pitch: 0.12, zoom: 1 };

  function hasWebGL() {
    try { var t = document.createElement('canvas'); return !!(window.WebGLRenderingContext && (t.getContext('webgl2') || t.getContext('webgl'))); }
    catch (e) { return false; }
  }

  function labelSprite(T) {
    var cv = document.createElement('canvas'); cv.width = 256; cv.height = 96;
    var tex = new T.CanvasTexture(cv); tex.colorSpace = T.SRGBColorSpace;
    var sp = new T.Sprite(new T.SpriteMaterial({ map: tex, depthTest: false, transparent: true }));
    sp.renderOrder = 10;
    sp.userData.set = function (text) {
      var c = cv.getContext('2d'); c.clearRect(0, 0, 256, 96);
      c.fillStyle = 'rgba(255,255,255,.95)'; rr(c, 8, 14, 240, 68, 20);
      c.fillStyle = '#312D2B'; c.font = '700 44px Inter, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText(text, 128, 50); tex.needsUpdate = true;
    };
    return sp;
  }

  function init3D() {
    var T = window.THREE;
    if (!T || !hasWebGL()) return false;
    var renderer;
    try { renderer = new T.WebGLRenderer({ canvas: cv3, antialias: true, preserveDrawingBuffer: true, alpha: true }); }
    catch (e) { return false; }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = T.SRGBColorSpace;
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFShadowMap;
    var scene = new T.Scene();
    var camera = new T.PerspectiveCamera(35, 1, 0.1, 400);
    scene.add(new T.HemisphereLight(0xffffff, 0xb9bec6, 1.6));
    var sun = new T.DirectionalLight(0xffffff, 1.7); sun.position.set(-6, 12, 10); sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048); scene.add(sun); scene.add(sun.target);

    var ground = new T.Mesh(new T.CircleGeometry(60, 64), new T.MeshStandardMaterial({ color: 0xd3d7dc, roughness: 1 }));
    ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);

    var tex = new T.CanvasTexture(art); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
    var front = new T.MeshStandardMaterial({ map: tex, roughness: 0.75 });
    var back = new T.MeshStandardMaterial({ color: 0xe9e9e9, roughness: 0.9 });
    var edge = new T.MeshStandardMaterial({ color: 0xf2f2f2, roughness: 0.9 });
    var banner = new T.Mesh(new T.BoxGeometry(1, 1, 1), [edge, edge, edge, edge, front, back]);
    banner.castShadow = true; scene.add(banner);

    var personTex = (function () {
      var c = document.createElement('canvas'); c.width = 128; c.height = 512;
      drawPerson(c.getContext('2d'), 64, 510, 470, '#3a3532');
      var t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t;
    })();
    var person = new T.Mesh(new T.PlaneGeometry(PERSON_H * 128 / 470, PERSON_H * 512 / 470),
      new T.MeshStandardMaterial({ map: personTex, transparent: true, alphaTest: 0.5, side: T.DoubleSide, roughness: 1 }));
    person.castShadow = true; scene.add(person);

    var dimMat = new T.LineBasicMaterial({ color: 0xFE5D26, depthTest: false });
    var dims = new T.LineSegments(new T.BufferGeometry(), dimMat); dims.renderOrder = 9; scene.add(dims);
    var lw = labelSprite(T), lh = labelSprite(T), lp = labelSprite(T);
    scene.add(lw); scene.add(lh); scene.add(lp);

    three = { T: T, renderer: renderer, scene: scene, camera: camera, banner: banner, tex: tex, front: front, texW: art.width, texH: art.height, person: person,
      dims: dims, lw: lw, lh: lh, lp: lp, sun: sun, center: new T.Vector3(), radius: 5 };
    bindOrbit();
    return true;
  }

  function layout3D() {
    if (!three) return;
    var T = three.T, w = state.w, h = state.h, d = 0.012;
    var b = three.banner; b.scale.set(w, h, d); b.position.set(0, LIFT + h / 2, 0);
    if (three.texW !== art.width || three.texH !== art.height) {
      // размер холста поменялся: старую текстуру не переиспользуем, иначе WebGL ругается на размеры
      three.tex.dispose();
      var nt = new T.CanvasTexture(art); nt.colorSpace = T.SRGBColorSpace; nt.anisotropy = three.tex.anisotropy;
      three.tex = nt; three.front.map = nt; three.front.needsUpdate = true; three.texW = art.width; three.texH = art.height;
    } else three.tex.needsUpdate = true;
    var px = -w / 2 - 0.6; three.person.position.set(px, PERSON_H * 512 / 470 / 2, 0.25);
    // размерные линии
    var top = LIFT + h, yT = top + Math.max(0.12, h * 0.06), xR = w / 2 + Math.max(0.12, w * 0.02), t = Math.max(0.05, Math.max(w, h) * 0.012);
    var v = [-w / 2, yT, 0, w / 2, yT, 0, -w / 2, yT - t, 0, -w / 2, yT + t, 0, w / 2, yT - t, 0, w / 2, yT + t, 0,
      xR, LIFT, 0, xR, top, 0, xR - t, LIFT, 0, xR + t, LIFT, 0, xR - t, top, 0, xR + t, top, 0];
    three.dims.geometry.dispose();
    var g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); three.dims.geometry = g;
    var ls = Math.max(0.28, Math.min(1.4, Math.max(w, h + LIFT) * 0.085));
    three.lw.scale.set(ls * 2.67, ls, 1); three.lw.position.set(0, yT + ls * 0.55, 0); three.lw.userData.set(fmtM(w) + ' м');
    three.lh.scale.set(ls * 2.67, ls, 1); three.lh.position.set(xR + ls * 1.45, LIFT + h / 2, 0); three.lh.userData.set(fmtM(h) + ' м');
    var ps = Math.max(0.22, ls * 0.7);
    three.lp.scale.set(ps * 2.67, ps, 1); three.lp.position.set(px, PERSON_H + ps * 0.75, 0.25); three.lp.userData.set('1,75 м');
    // камера и тень под размер сцены
    var left = px - 0.4, right = xR + ls * 2.8, hi = Math.max(yT + ls, PERSON_H + ps * 1.4);
    three.center.set((left + right) / 2, hi * 0.48, 0);
    three.size = { w: right - left, h: hi + 0.2 };
    var sc = Math.max(w, 4); var cam = three.sun.shadow.camera;
    cam.left = -sc; cam.right = sc; cam.top = sc; cam.bottom = -sc; cam.far = 60 + sc * 2; cam.updateProjectionMatrix();
    three.sun.position.set(-sc * 0.6, sc + 8, sc + 8);
    resize3D();
  }

  function resize3D() {
    if (!three) return;
    var r = view.getBoundingClientRect(), W = Math.max(1, r.width), H = Math.max(1, r.height);
    three.renderer.setSize(W, H, false);
    var cam = three.camera; cam.aspect = W / H;
    var vf = cam.fov * Math.PI / 180, hf = 2 * Math.atan(Math.tan(vf / 2) * cam.aspect);
    var dist = Math.max((three.size.h / 2) / Math.tan(vf / 2), (three.size.w / 2) / Math.tan(hf / 2)) * 1.08;
    three.radius = dist; cam.updateProjectionMatrix(); render3D();
  }

  var raf = 0;
  function render3D() {
    if (!three || raf) return;
    raf = requestAnimationFrame(function () {
      raf = 0;
      var o = orbit, R = three.radius * o.zoom, c = three.center, cam = three.camera;
      cam.position.set(c.x + R * Math.sin(o.yaw) * Math.cos(o.pitch), c.y + R * Math.sin(o.pitch), c.z + R * Math.cos(o.yaw) * Math.cos(o.pitch));
      cam.lookAt(c);
      // силуэт поворачиваем к камере только вокруг вертикали
      three.person.rotation.y = o.yaw;
      three.renderer.render(three.scene, cam);
    });
  }

  function clampOrbit() {
    orbit.yaw = Math.max(-1.25, Math.min(1.25, orbit.yaw));
    orbit.pitch = Math.max(0.02, Math.min(0.75, orbit.pitch));
    orbit.zoom = Math.max(0.45, Math.min(1.8, orbit.zoom));
  }

  function bindOrbit() {
    var ptrs = {}, lastDist = 0, last = null;
    cv3.addEventListener('pointerdown', function (e) {
      ptrs[e.pointerId] = { x: e.clientX, y: e.clientY }; cv3.setPointerCapture(e.pointerId); last = { x: e.clientX, y: e.clientY };
      hideHint();
    });
    cv3.addEventListener('pointermove', function (e) {
      if (!ptrs[e.pointerId]) return;
      ptrs[e.pointerId] = { x: e.clientX, y: e.clientY };
      var ids = Object.keys(ptrs);
      if (ids.length === 2) {
        var a = ptrs[ids[0]], b = ptrs[ids[1]], dd = Math.hypot(a.x - b.x, a.y - b.y);
        if (lastDist) { orbit.zoom *= lastDist / dd; clampOrbit(); render3D(); }
        lastDist = dd; return;
      }
      var dx = e.clientX - last.x, dy = e.clientY - last.y; last = { x: e.clientX, y: e.clientY };
      orbit.yaw -= dx * 0.008; orbit.pitch += dy * 0.006; clampOrbit(); render3D();
    });
    function up(e) { delete ptrs[e.pointerId]; lastDist = 0; var ids = Object.keys(ptrs); if (ids.length) last = ptrs[ids[0]]; }
    cv3.addEventListener('pointerup', up); cv3.addEventListener('pointercancel', up);
    cv3.addEventListener('wheel', function (e) { e.preventDefault(); orbit.zoom *= e.deltaY > 0 ? 1.08 : 0.92; clampOrbit(); render3D(); }, { passive: false });
    cv3.addEventListener('keydown', function (e) {
      var k = e.key, used = true;
      if (k === 'ArrowLeft') orbit.yaw += 0.15; else if (k === 'ArrowRight') orbit.yaw -= 0.15;
      else if (k === 'ArrowUp') orbit.pitch += 0.08; else if (k === 'ArrowDown') orbit.pitch -= 0.08;
      else if (k === '+' || k === '=') orbit.zoom *= 0.9; else if (k === '-') orbit.zoom *= 1.1;
      else if (k === '0' || k === 'Home') { orbit.yaw = 0; orbit.pitch = 0.12; orbit.zoom = 1; }
      else used = false;
      if (used) { e.preventDefault(); clampOrbit(); render3D(); hideHint(); }
    });
  }
  function hideHint() { var h = $('bc-hint'); if (h) { h.hidden = true; h.dataset.used = '1'; } }

  function setMode(m) {
    mode = m;
    var is2 = m === '2d';
    cv3.hidden = is2; cv2.hidden = !is2;
    $('bc-mode').setAttribute('aria-pressed', String(is2));
    $('bc-mode').textContent = is2 ? '3D' : '2D';
    $('bc-mode').setAttribute('aria-label', is2 ? 'Показать в 3D' : 'Показать плоский вид');
    document.querySelectorAll('[data-rot]').forEach(function (b) { b.hidden = is2; });
    $('bc-hint').hidden = is2 || $('bc-hint').dataset.used === '1';
    if (is2) { cv2.tabIndex = 0; } else { cv2.removeAttribute('tabindex'); }
    renderView();
  }

  function renderView() {
    if (mode === '3d' && three) { layout3D(); }
    else { var r = view.getBoundingClientRect(); draw2D(cv2, r.width, r.height, Math.min(window.devicePixelRatio || 1, 2)); }
  }

  /* ── цена и подписи ── */
  function update() {
    drawArt();
    renderView();
    var custom = isCustom(), sides = sideList();
    var desc = 'Баннер ' + fmtM(state.w) + ' × ' + fmtM(state.h) + ' м, ' + state.qty + ' шт., люверсы ' +
      (sides.length === 4 ? 'по периметру' : sides.length ? sides.map(function (k) { return SIDE_RU[k]; }).join(', ') : 'не нужны');
    var label = desc + (state.fileName ? ', макет: ' + state.fileName : ', без макета') + ', фон ' + state.bg + '. Рядом силуэт человека 1,75 м.';
    cv3.setAttribute('aria-label', '3D-превью. ' + label); cv2.setAttribute('aria-label', 'Превью. ' + label);
    $('bc-cap').textContent = 'Масштаб: силуэт человека 1,75 м. Площадь баннера ' + fmtM2(state.w * state.h) + ' м².';
    $('bc-custom').hidden = !custom;
    var price = $('bc-price'), list = $('bc-breakdown');
    list.innerHTML = '';
    if (custom) {
      price.classList.add('is-custom');
      price.innerHTML = 'Нестандартный размер, рассчитаем индивидуально';
      $('bc-to-order').textContent = 'Заявка на расчёт';
      state.lastPrice = null;
    } else {
      var cost = P.bannerCost(state.w, state.h, { qty: state.qty, sides: state.sides });
      var client = P.clientPrice(cost.total, CFG);
      price.classList.remove('is-custom');
      price.innerHTML = '<span class="bc-sum__from">от</span> <b id="bc-price-n">' + money(client) + '</b>';
      $('bc-to-order').textContent = 'Оставить заявку';
      var pl = cost.plan;
      addLi(list, 'Полотно', fmtM2(pl.area) + ' м²' + (pl.strips > 1 ? ', ' + pl.strips + ' полотна со сваркой' : ''));
      addLi(list, 'Люверсы', cost.grommets + ' шт. на баннер');
      if (state.qty > 1) addLi(list, 'За 1 баннер', 'от ' + money(P.clientPrice(cost.total, CFG) / state.qty));
      state.lastPrice = client;
    }
    state.desc = desc;
    fillSpec();
  }
  function fmtM2(n) { return (Math.round(n * 100) / 100).toString().replace('.', ','); }
  function addLi(ul, a, b) { var li = document.createElement('li'); li.innerHTML = '<span></span><span></span>'; li.children[0].textContent = a; li.children[1].textContent = b; ul.appendChild(li); }

  /* ── поля размеров ── */
  var wIn = $('bc-w'), hIn = $('bc-h'), wR = $('bc-w-range'), hR = $('bc-h-range');
  wR.min = CFG.MIN_WIDTH; wR.max = CFG.MAX_WIDTH; wR.step = CFG.SIZE_STEP;
  hR.min = CFG.MIN_HEIGHT; hR.max = CFG.MAX_HEIGHT; hR.step = CFG.SIZE_STEP;
  function syncDims() {
    wIn.value = fmtM(state.w); hIn.value = fmtM(state.h);
    syncRangesOnly();
  }
  function syncPresets() {
    document.querySelectorAll('[data-size]').forEach(function (b) {
      var p = b.dataset.size.split('x'); var on = +p[0] === state.w && +p[1] === state.h;
      b.classList.toggle('obg-on', on); b.setAttribute('aria-pressed', String(on));
    });
  }
  function fromText(inp, key, min) {
    var n = num(inp.value);
    if (!isFinite(n) || n < min) { inp.setAttribute('aria-invalid', 'true'); return; }
    inp.removeAttribute('aria-invalid');
    state[key] = Math.min(snap(n), 200);
    syncRangesOnly(); update();
  }
  function syncRangesOnly() {
    wR.value = Math.min(state.w, CFG.MAX_WIDTH); hR.value = Math.min(state.h, CFG.MAX_HEIGHT);
    wR.setAttribute('aria-valuetext', fmtM(state.w) + ' м'); hR.setAttribute('aria-valuetext', fmtM(state.h) + ' м');
    syncPresets();
  }
  wIn.addEventListener('input', function () { fromText(wIn, 'w', CFG.MIN_WIDTH); });
  hIn.addEventListener('input', function () { fromText(hIn, 'h', CFG.MIN_HEIGHT); });
  [wIn, hIn].forEach(function (i) { i.addEventListener('change', function () { i.removeAttribute('aria-invalid'); syncDims(); }); });
  wR.addEventListener('input', function () { state.w = snap(+wR.value); syncDims(); update(); });
  hR.addEventListener('input', function () { state.h = snap(+hR.value); syncDims(); update(); });
  document.querySelectorAll('[data-size]').forEach(function (b) {
    b.addEventListener('click', function () { var p = b.dataset.size.split('x'); state.w = +p[0]; state.h = +p[1]; syncDims(); update(); });
  });

  /* ── количество и люверсы ── */
  var qIn = $('bc-qty'); qIn.max = CFG.MAX_QTY;
  function setQty(n) { state.qty = Math.max(1, Math.min(CFG.MAX_QTY, Math.floor(n) || 1)); qIn.value = state.qty; update(); }
  qIn.addEventListener('change', function () { setQty(+qIn.value); });
  qIn.addEventListener('input', function () { if (+qIn.value >= 1) { state.qty = Math.min(CFG.MAX_QTY, Math.floor(+qIn.value)); update(); } });
  document.querySelectorAll('[data-qty]').forEach(function (b) { b.addEventListener('click', function () { setQty(state.qty + +b.dataset.qty); }); });
  document.querySelectorAll('input[name="side"]').forEach(function (cb) {
    cb.addEventListener('change', function () { state.sides[cb.value] = cb.checked; update(); });
  });

  /* ── цвет фона ── */
  var bgIn = $('bc-bg');
  function setBg(hex) {
    state.bg = hex.toUpperCase(); bgIn.value = hex;
    document.querySelectorAll('.bc-sw').forEach(function (s) { s.setAttribute('aria-pressed', String(s.dataset.bg.toUpperCase() === state.bg)); });
    update();
  }
  document.querySelectorAll('.bc-sw').forEach(function (s) { s.addEventListener('click', function () { setBg(s.dataset.bg); }); });
  bgIn.addEventListener('input', function () { setBg(bgIn.value); });

  /* ── айдентика ── */
  var fileIn = $('bc-file'), drop = $('bc-drop'), err = $('bc-file-err');
  function showErr(t) { err.textContent = t; err.hidden = !t; }
  function loadFile(f) {
    if (!f) return;
    showErr('');
    var name = f.name || 'файл', type = f.type || '', lower = name.toLowerCase();
    if (f.size > 50 * 1024 * 1024) { showErr('Файл больше 50 МБ. Пришлите его менеджеру, а для превью загрузите картинку поменьше.'); return; }
    var isPdf = type === 'application/pdf' || /\.pdf$/.test(lower);
    var isImg = /^image\/(png|jpeg|svg\+xml)$/.test(type) || /\.(png|jpe?g|svg)$/.test(lower);
    if (!isPdf && !isImg) { showErr('Подходят PNG, JPG, SVG или PDF.'); return; }
    $('bc-file-name').textContent = 'Загружаем: ' + name;
    (isPdf ? pdfToImage(f) : fileToImage(f, /svg/.test(type) || /\.svg$/.test(lower))).then(function (img) {
      state.img = img; state.fileName = name;
      $('bc-file-name').textContent = 'Загружено: ' + name;
      $('bc-art').hidden = false;
      if (isPdf) setFit('contain');
      update();
    }).catch(function (e) {
      console.warn(e);
      $('bc-file-name').textContent = '';
      showErr(isPdf ? 'Не удалось прочитать PDF. Загрузите PNG, JPG или SVG, а PDF приложите к заявке у менеджера.' : 'Не удалось открыть файл. Попробуйте другой формат.');
    });
  }
  function fileToImage(f, isSvg) {
    return new Promise(function (res, rej) {
      var url = URL.createObjectURL(f), img = new Image();
      img.onload = function () {
        // SVG без размеров рисуем через холст в фиксированном разрешении
        var w = img.naturalWidth || 1024, h = img.naturalHeight || 1024;
        if (isSvg) { var k = 2048 / Math.max(w, h); w = Math.round(w * k); h = Math.round(h * k); }
        else if (Math.max(w, h) > 4096) { var k2 = 4096 / Math.max(w, h); w = Math.round(w * k2); h = Math.round(h * k2); }
        var c = document.createElement('canvas'); c.width = w; c.height = h;
        c.getContext('2d').drawImage(img, 0, 0, w, h);
        URL.revokeObjectURL(url); res(c);
      };
      img.onerror = function () { URL.revokeObjectURL(url); rej(new Error('image')); };
      img.src = url;
    });
  }
  /* PDF: подгружаем pdf.js (лежит в vendor/pdfjs) только когда выбран PDF, берём 1-ю страницу.
     Воркер подключаем обычным скриптом: так pdf.js работает и при открытии файла с диска. */
  var pdfReady = null;
  function loadScript(src) { return new Promise(function (res, rej) { var s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = rej; document.head.appendChild(s); }); }
  function pdfToImage(f) {
    pdfReady = pdfReady || loadScript('vendor/pdfjs/pdf.min.js').then(function () { return loadScript('vendor/pdfjs/pdf.worker.min.js'); }).then(function () {
      window.pdfjsLib.GlobalWorkerOptions.workerSrc = 'vendor/pdfjs/pdf.worker.min.js';
    });
    return pdfReady.then(function () { return f.arrayBuffer(); }).then(function (buf) {
      return window.pdfjsLib.getDocument({ data: new Uint8Array(buf), isEvalSupported: false, disableFontFace: true }).promise;
    }).then(function (pdf) { return pdf.getPage(1); }).then(function (page) {
      var v1 = page.getViewport({ scale: 1 }), k = 2048 / Math.max(v1.width, v1.height), vp = page.getViewport({ scale: k });
      var c = document.createElement('canvas'); c.width = Math.round(vp.width); c.height = Math.round(vp.height);
      return page.render({ canvasContext: c.getContext('2d'), viewport: vp, background: 'rgba(0,0,0,0)' }).promise.then(function () { return c; });
    });
  }
  fileIn.addEventListener('change', function () { loadFile(fileIn.files[0]); });
  ['dragenter', 'dragover'].forEach(function (t) { drop.addEventListener(t, function (e) { e.preventDefault(); drop.classList.add('is-over'); }); });
  ['dragleave', 'drop'].forEach(function (t) { drop.addEventListener(t, function () { drop.classList.remove('is-over'); }); });
  drop.addEventListener('drop', function (e) { e.preventDefault(); loadFile(e.dataTransfer.files[0]); });
  $('bc-file-clear').addEventListener('click', function () {
    state.img = null; state.fileName = ''; fileIn.value = ''; $('bc-file-name').textContent = ''; $('bc-art').hidden = true; setFit('logo'); fileIn.focus();
  });
  function setFit(f) {
    state.fit = f;
    document.querySelectorAll('[data-fit]').forEach(function (b) { var on = b.dataset.fit === f; b.classList.toggle('obg-on', on); b.setAttribute('aria-checked', String(on)); });
    $('bc-logo-ctl').querySelectorAll('input').forEach(function (i) { i.disabled = f !== 'logo'; });
    update();
  }
  document.querySelectorAll('[data-fit]').forEach(function (b) { b.addEventListener('click', function () { setFit(b.dataset.fit); }); });
  [['bc-ls', 'ls'], ['bc-lx', 'lx'], ['bc-ly', 'ly']].forEach(function (p) {
    var el = $(p[0]); el.addEventListener('input', function () { state[p[1]] = +el.value; el.setAttribute('aria-valuetext', el.value + ' %'); update(); });
  });

  /* ── поворот кнопками и режимы ── */
  document.querySelectorAll('[data-rot]').forEach(function (b) {
    b.addEventListener('click', function () {
      var d = +b.dataset.rot; if (d === 0) { orbit.yaw = 0; orbit.pitch = 0.12; orbit.zoom = 1; } else orbit.yaw -= d * 0.45;
      clampOrbit(); render3D(); hideHint();
    });
  });
  $('bc-mode').addEventListener('click', function () { if (!three) return; setMode(mode === '3d' ? '2d' : '3d'); });

  /* ── заявка ── */
  function snapshot() {
    var c = document.createElement('canvas'); draw2D(c, 640, 320, 1); return c.toDataURL('image/png');
  }
  function fillSpec() {
    var lines = [state.desc + '.'];
    lines.push(state.lastPrice ? 'Цена из конструктора: от ' + money(state.lastPrice).replace(/\u00a0/g, ' ') + ', без монтажа.' : 'Нестандартный размер, нужен индивидуальный расчёт.');
    lines.push('Макет: ' + (state.fileName || 'нет, нужна помощь дизайнера') + '. Фон ' + state.bg + '.');
    $('bc-f-spec').value = lines.join('\n');
  }
  function goOrder(prefill) {
    fillSpec();
    var img = snapshot(); $('bc-thumb-img').src = img; $('bc-thumb').hidden = false;
    $('bc-thumb-cap').textContent = state.desc;
    var cm = $('bc-f-comment');
    if (prefill && cm.value.indexOf(prefill) === -1) cm.value = prefill + (cm.value ? '\n' + cm.value : '');
    setTimeout(function () { $('bc-f-phone').focus({ preventScroll: true }); }, 450);
  }
  $('bc-to-order').addEventListener('click', function () { goOrder(isCustom() ? 'Нестандартный размер ' + fmtM(state.w) + ' × ' + fmtM(state.h) + ' м, прошу рассчитать.' : ''); });
  $('bc-custom-cta').addEventListener('click', function () { goOrder('Нестандартный размер ' + fmtM(state.w) + ' × ' + fmtM(state.h) + ' м, прошу рассчитать.'); });

  /* TODO: отправка заявки. Сейчас заглушка: данные пишутся в консоль, форма показывает «Заявка принята».
     Подключить: задать BANNER_CONFIG.LEAD_ENDPOINT (например '/_order.php' на сайте) и отправлять payload
     через fetch POST, превью передавать как файл или dataURL. Внешние сервисы не используем. */
  function sendLead(payload) {
    if (CFG.LEAD_ENDPOINT) {
      // TODO: реальная отправка на CFG.LEAD_ENDPOINT
    }
    console.info('[banner-configurator] заявка (заглушка, никуда не отправлена):', payload);
    return Promise.resolve({ ok: true, stub: true });
  }
  $('bc-lead').addEventListener('submit', function (e) {
    e.preventDefault();
    var phone = $('bc-f-phone'), errEl = $('bc-lead-err'), digits = phone.value.replace(/\D/g, '');
    if (digits.length < 10) {
      errEl.textContent = 'Укажите телефон, чтобы мы могли перезвонить.'; errEl.hidden = false;
      phone.setAttribute('aria-invalid', 'true'); phone.focus(); return;
    }
    phone.removeAttribute('aria-invalid'); errEl.hidden = true;
    fillSpec();
    var payload = {
      subject: 'Баннер: заявка из конструктора', name: $('bc-f-name').value.trim(), phone: phone.value.trim(),
      comment: $('bc-f-comment').value.trim(), spec: $('bc-f-spec').value,
      width: state.w, height: state.h, qty: state.qty, sides: sideList(), bg: state.bg, file: state.fileName,
      custom: isCustom(), price: state.lastPrice, preview: snapshot()
    };
    window.__lastLead = payload;
    sendLead(payload).then(function () {
      $('bc-lead').hidden = true; var d = $('bc-lead-done'); d.hidden = false; d.focus();
    });
  });

  /* ── старт ── */
  var ok3d = init3D();
  if (!ok3d) {
    mode = '2d'; cv3.hidden = true; cv2.hidden = false; cv2.tabIndex = 0;
    $('bc-mode').hidden = true; document.querySelectorAll('[data-rot]').forEach(function (b) { b.hidden = true; });
    $('bc-hint').hidden = true;
  }
  view.dataset.mode = ok3d ? '3d' : '2d';
  syncDims(); setBg(state.bg);
  var rt = 0;
  window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(renderView, 80); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(update);
  window.BannerApp = { state: state, update: update, isCustom: isCustom, mode: function () { return mode; } };
})();
