/* PINCHEW sample store behavior. Browser-only cart, no network calls, nothing collected. */
(function () {
  'use strict';
  var C = window.PC || { pins: {}, bundles: {} };
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var money = function (n) { return '$' + n.toFixed(2); };
  var KEY = C.key || 'pinchew-sample-cart';
  var memCart = [];

  function load() { try { var v = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(v) ? v : []; } catch (e) { return memCart; } }
  function save(c) { memCart = c; try { localStorage.setItem(KEY, JSON.stringify(c)); } catch (e) { } render(); document.dispatchEvent(new CustomEvent('cart:change')); }
  var cart = load().filter(function (l) { return l && (l.type === 'bundle' ? C.bundles[l.id] : C.pins[l.id]); });
  var cents = function (n) { return Math.round(n * 100); };

  function lineInfo(l) {
    if (l.type === 'bundle') {
      var b = C.bundles[l.id]; if (!b) return null;
      var pins = l.picks && l.picks.length ? l.picks : b.pins;
      return { name: b.name, price: b.price, save: b.save, sub: 'Your picks: ' + pins.map(function (p) { return C.pins[p] ? C.pins[p].name : p; }).join(', '), pins: pins, accent: b.accent, url: C.root + 'bundles.html?b=' + b.id + '#builder' };
    }
    var p = C.pins[l.id]; if (!p) return null;
    return { name: p.name, price: p.price, sub: (l.variant ? 'Color: ' + l.variant + ' (sample)' : p.collName), pins: [l.id], accent: p.accent, url: C.root + p.url };
  }
  function nudge() {
    if (!C.bundles['creative-trio']) return '';
    var singles = { standard: 0, imoji: 0 };
    cart.forEach(function (l) { if (l.type === 'pin' && C.pins[l.id] && singles[C.pins[l.id].ptype] !== undefined) singles[C.pins[l.id].ptype] += l.qty; });
    var id = singles.standard >= 2 ? 'creative-trio' : (singles.imoji >= 2 ? 'imoji-trio' : null);
    if (!id) return '';
    var b = C.bundles[id];
    return '<div class="cart-nudge"><p><strong>Bundle and save ' + money(b.save) + '.</strong> Pick any ' + b.count + ' ' + (b.ptype === 'imoji' ? 'iMoji' : 'standard') + ' pins as a ' + b.name + ' for ' + money(b.price) + '.</p>' +
      '<a class="btn btn--sm" href="' + C.root + 'bundles.html?b=' + id + '#builder">Build a ' + b.name + '</a></div>';
  }
  function count() { return cart.reduce(function (a, l) { return a + l.qty; }, 0); }
  function pinsInCart() {
    var s = {};
    cart.forEach(function (l) { var i = lineInfo(l); if (i) i.pins.forEach(function (p) { s[p] = true; }); });
    return s;
  }

  function add(line, label) {
    var k = line.type + ':' + line.id + ':' + (line.variant || '') + ':' + (line.picks ? line.picks.join(',') : '');
    var ex = cart.filter(function (l) { return l.key === k; })[0];
    if (ex) ex.qty = Math.min(99, ex.qty + line.qty); else { line.key = k; cart.push(line); }
    save(cart);
    toast((label || 'Item') + ' added to your cart');
  }

  function render() {
    $$('[data-cart-count]').forEach(function (el) { var n = count(); el.textContent = n; el.hidden = n === 0; });
    $$('[data-cart-label]').forEach(function (el) { el.setAttribute('aria-label', 'Cart, ' + count() + ' items'); });
    var body = $('#cart-lines'); if (!body) return;
    if (!cart.length) {
      body.innerHTML = '<div class="cart-empty"><p><strong>Your cart is empty.</strong></p><p>Find a pin that tells your story.</p><a class="btn" href="' + C.root + 'index.html#collections">Shop collections</a></div>';
    } else {
      body.innerHTML = cart.map(function (l, i) {
        var info = lineInfo(l); if (!info) return '';
        var thumbs = info.pins.slice(0, 3).map(function (p) { return C.pins[p] ? C.pins[p].svg : ''; }).join('');
        return '<div class="cart-line">' +
          '<div class="cart-thumb" style="--c:' + info.accent + '"><div class="stack">' + thumbs + '</div></div>' +
          '<div><h3><a href="' + info.url + '">' + info.name + '</a></h3><small>' + info.sub + '</small>' +
          '<small><span class="tag">Proposed price</span> ' + money(info.price) + ' each' + (info.save ? ', saves ' + money(info.save) : '') + '</small>' +
          '<div class="qty" role="group" aria-label="Quantity for ' + info.name + '">' +
          '<button type="button" data-dec="' + i + '" aria-label="Decrease quantity">&minus;</button>' +
          '<output aria-live="polite">' + l.qty + '</output>' +
          '<button type="button" data-inc="' + i + '" aria-label="Increase quantity">+</button></div></div>' +
          '<div style="text-align:right"><strong>' + money(info.price * l.qty) + '</strong><br><button type="button" class="link-btn" data-rm="' + i + '">Remove<span class="sr"> ' + info.name + '</span></button></div>' +
          '</div>';
      }).join('') + nudge();
    }
    var stc = cart.reduce(function (a, l) { var i = lineInfo(l); return a + (i ? cents(i.price) * l.qty : 0); }, 0), st = stc / 100;
    $('#cart-subtotal').textContent = money(st);
    if (C.ship && $('#cart-ship')) {
      var freeC = cents(C.ship.free), isFree = stc >= freeC, shipC = !cart.length ? 0 : (isFree ? 0 : cents(C.ship.rate));
      $('#cart-ship').textContent = !cart.length ? '$0.00' : (isFree ? 'Free' : money(shipC / 100));
      $('#cart-total').textContent = money((stc + shipC) / 100);
      var m = $('#ship-meter'); m.hidden = !cart.length;
      $('#ship-msg').textContent = isFree ? 'You get free standard shipping.' : 'You\'re ' + money((freeC - stc) / 100) + ' away from free shipping.';
      $('#ship-bar').style.width = Math.min(100, stc / freeC * 100) + '%';
    }
    $('#cart-checkout').disabled = !cart.length;
  }

  document.addEventListener('click', function (e) {
    var t = e.target.closest('button,a'); if (!t) return;
    if (t.hasAttribute('data-inc')) { var a = cart[+t.dataset.inc]; a.qty = Math.min(99, a.qty + 1); save(cart); focusAfter('[data-inc="' + t.dataset.inc + '"]'); }
    else if (t.hasAttribute('data-dec')) { var b = cart[+t.dataset.dec]; b.qty -= 1; if (b.qty < 1) cart.splice(+t.dataset.dec, 1); save(cart); focusAfter('[data-dec="' + t.dataset.dec + '"]'); }
    else if (t.hasAttribute('data-rm')) { cart.splice(+t.dataset.rm, 1); save(cart); focusAfter('#cart-close'); }
    else if (t.hasAttribute('data-add-pin')) {
      var id = t.dataset.addPin, q = 1, v = null;
      if (t.dataset.qtyFrom) { var inp = $(t.dataset.qtyFrom); q = Math.max(1, Math.min(99, parseInt(inp.value, 10) || 1)); }
      if (t.dataset.variantFrom) { var chk = $(t.dataset.variantFrom + ':checked'); v = chk ? chk.value : null; }
      add({ type: 'pin', id: id, variant: v, qty: q }, C.pins[id].name);
      t.classList.add('is-added'); clearTimeout(t._ad); t._ad = setTimeout(function () { t.classList.remove('is-added'); }, 1500);
    }
    else if (t.hasAttribute('data-add-bundle')) {
      var bid = t.dataset.addBundle, picks = null;
      if (t.dataset.picksFrom) picks = $$(t.dataset.picksFrom + ' input:checked').map(function (x) { return x.value; });
      add({ type: 'bundle', id: bid, picks: picks, qty: 1 }, C.bundles[bid].name);
      if (picks) { $$(t.dataset.picksFrom + ' input').forEach(function (x) { x.checked = false; }); updatePick(); }
    }
    else if (t.hasAttribute('data-open-cart')) { e.preventDefault(); openDrawer('#cart', t); }
    else if (t.hasAttribute('data-open-menu')) { openDrawer('#menu', t); }
    else if (t.hasAttribute('data-close')) { closeDrawers(); }
    else if (t.id === 'cart-checkout') { var d = $('#checkout-dialog'); if (d && d.showModal) d.showModal(); }
    else if (t.hasAttribute('data-close-dialog')) { t.closest('dialog').close(); }
  });
  function focusAfter(sel) { var el = $(sel) || $('#cart-close'); if (el) el.focus(); }

  /* drawers */
  var lastFocus = null;
  function openDrawer(sel, opener) {
    closeDrawers(true);
    var d = $(sel); if (!d) return;
    lastFocus = opener || document.activeElement;
    d.hidden = false; requestAnimationFrame(function () { d.classList.add('open'); });
    d.setAttribute('aria-hidden', 'false');
    $('.scrim').classList.add('on');
    var f = d.querySelector('.drawer-head .icon-btn'); if (f) f.focus();
  }
  function closeDrawers(silent) {
    $$('.drawer.open').forEach(function (d) { d.classList.remove('open'); d.setAttribute('aria-hidden', 'true'); setTimeout(function () { if (!d.classList.contains('open')) d.hidden = true; }, 360); });
    var s = $('.scrim'); if (s) s.classList.remove('on');
    if (!silent && lastFocus) { lastFocus.focus(); lastFocus = null; }
  }
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      if ($('.drawer.open')) closeDrawers();
      var p = $('.shop-panel:not([hidden])'); if (p) { p.hidden = true; var b = $('[aria-controls="shop-panel"]'); b.setAttribute('aria-expanded', 'false'); b.focus(); }
    }
    if (e.key === 'Tab') {
      var d = $('.drawer.open'); if (!d) return;
      var f = $$('a[href],button:not([disabled]),input,select,textarea', d).filter(function (x) { return x.offsetParent !== null; });
      if (!f.length) return;
      if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
    }
  });
  var scrim = $('.scrim'); if (scrim) scrim.addEventListener('click', function () { closeDrawers(); });
  $$('#menu a').forEach(function (a) { a.addEventListener('click', function () { closeDrawers(true); }); });

  /* shop disclosure */
  var sb = $('[aria-controls="shop-panel"]');
  if (sb) {
    sb.addEventListener('click', function () { var o = sb.getAttribute('aria-expanded') === 'true'; sb.setAttribute('aria-expanded', String(!o)); $('#shop-panel').hidden = o; });
    document.addEventListener('click', function (e) { if (!e.target.closest('.shop-menu')) { sb.setAttribute('aria-expanded', 'false'); $('#shop-panel').hidden = true; } });
  }

  /* toast */
  var tt;
  function toast(msg) {
    var el = $('#toast'); if (!el) return;
    el.textContent = msg; el.classList.add('on');
    clearTimeout(tt); tt = setTimeout(function () { el.classList.remove('on'); }, 2400);
  }

  /* sample-only forms: never sent, never stored */
  $$('form[data-sample]').forEach(function (f) {
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!f.checkValidity()) { f.reportValidity(); return; }
      f.reset();
      var n = f.querySelector('.notice') || (f.parentElement && f.parentElement.querySelector('.notice'));
      if (n) { n.hidden = false; n.focus(); }
    });
  });

  /* qty steppers on product page */
  $$('[data-step]').forEach(function (b) {
    b.addEventListener('click', function () {
      var i = $(b.dataset.target); var v = (parseInt(i.value, 10) || 1) + (+b.dataset.step);
      i.value = Math.max(1, Math.min(99, v)); i.dispatchEvent(new Event('change'));
    });
  });

  /* gallery */
  $$('[data-gallery]').forEach(function (g) {
    var thumbs = $$('.thumbs button', g), slides = $$('.slide', g);
    function show(i) {
      slides.forEach(function (s, k) { s.hidden = k !== i; });
      thumbs.forEach(function (t, k) { t.setAttribute('aria-current', k === i ? 'true' : 'false'); });
    }
    thumbs.forEach(function (t, i) {
      t.addEventListener('click', function () { show(i); });
      t.addEventListener('keydown', function (e) {
        var n = e.key === 'ArrowRight' ? i + 1 : e.key === 'ArrowLeft' ? i - 1 : null;
        if (n === null) return; e.preventDefault(); n = (n + thumbs.length) % thumbs.length; thumbs[n].focus(); show(n);
      });
    });
  });

  /* color variants */
  $$('input[name="variant"]').forEach(function (r) {
    r.addEventListener('change', function () {
      $$('[data-variant]').forEach(function (el) { el.toggleAttribute('hidden', el.getAttribute('data-variant') !== r.value); });
      var o = $('#variant-now'); if (o) o.textContent = r.value;
    });
  });

  /* sticky add to cart */
  var mainBuy = $('#main-buy'), sticky = $('.sticky-buy');
  if (mainBuy && sticky && 'IntersectionObserver' in window) {
    new IntersectionObserver(function (es) { es.forEach(function (en) { sticky.classList.toggle('show', !en.isIntersecting && en.boundingClientRect.top < 0); }); }).observe(mainBuy);
  }

  /* collection filter + sort */
  var grid = $('[data-grid]');
  if (grid) {
    var items = $$('[data-item]', grid), state = { f: 'all', s: 'featured' };
    function apply() {
      items.sort(function (a, b) {
        var A = a.dataset, B = b.dataset;
        if (state.s === 'price-asc') return A.price - B.price || A.order - B.order;
        if (state.s === 'price-desc') return B.price - A.price || A.order - B.order;
        if (state.s === 'new') return (B.new - A.new) || A.order - B.order;
        if (state.s === 'best') return (B.best - A.best) || A.order - B.order;
        return A.order - B.order;
      });
      var shown = 0;
      items.forEach(function (el) {
        grid.appendChild(el);
        var ok = state.f === 'all' || el.dataset[state.f] === '1';
        el.hidden = !ok; if (ok) shown++;
      });
      var st = $('#grid-status'); if (st) st.textContent = shown + (shown === 1 ? ' pin' : ' pins') + ' shown';
    }
    $$('[data-filter]').forEach(function (b) {
      b.addEventListener('click', function () {
        $$('[data-filter]').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
        state.f = b.dataset.filter; apply();
      });
    });
    var sel = $('#sort'); if (sel) sel.addEventListener('change', function () { state.s = sel.value; apply(); });
    apply();
  }

  /* build your own bundle (sample feature, browser only) */
  var bld = $('#builder');
  function updBuilder() {
    if (!bld) return;
    var r = $('input[name="bb"]:checked', bld); if (!r) return;
    var b = C.bundles[r.value];
    var pool = $('[data-pool="' + b.ptype + '"]', bld);
    $$('[data-pool]', bld).forEach(function (pl) { pl.hidden = pl !== pool; if (pl !== pool) $$('input', pl).forEach(function (x) { x.checked = false; }); });
    $$('[data-pool-note]', bld).forEach(function (n) { n.hidden = n.getAttribute('data-pool-note') !== b.ptype; });
    var picked = $$('input', pool).filter(function (x) { return x.checked; });
    picked.slice(b.count).forEach(function (x) { x.checked = false; });
    var n = Math.min(picked.length, b.count);
    $$('input', pool).forEach(function (x) { x.disabled = !x.checked && n >= b.count; x.closest('label').classList.toggle('off', x.disabled); });
    $('#bb-need').textContent = b.count;
    $('#bb-status').textContent = n + ' of ' + b.count + ' picked' + (n === b.count ? '. Ready to add.' : '');
    $('#bb-math').textContent = b.name + ': ' + money(b.price) + '. One by one: ' + money(b.regular) + '. You save ' + money(b.save) + '.';
    var btn = $('#bb-add'); btn.dataset.addBundle = r.value; btn.disabled = n !== b.count;
    btn.textContent = 'Add ' + b.name + ' to cart';
  }
  if (bld) {
    var want = null; try { want = new URLSearchParams(location.search).get('b'); } catch (e) { }
    if (want && C.bundles[want]) { var wr = $('#bb-' + want); if (wr) wr.checked = true; }
    bld.addEventListener('change', updBuilder); updBuilder();
  }

  /* pick 3 */
  function updatePick() {
    if (bld) { updBuilder(); return; }
    var box = $('#pick3'); if (!box) return;
    var ch = $$('input', box).filter(function (x) { return x.checked; }).length;
    $$('input', box).forEach(function (x) { x.disabled = !x.checked && ch >= 3; });
    var btn = $('#pick3-add'); btn.disabled = ch !== 3;
    $('#pick3-status').textContent = ch + ' of 3 picked';
  }
  var pb = $('#pick3'); if (pb) { pb.addEventListener('change', updatePick); updatePick(); }

  /* countdown */
  var cd = $('[data-countdown]');
  if (cd) {
    var target = new Date(cd.dataset.countdown).getTime();
    var tick = function () {
      var d = Math.max(0, target - Date.now()), s = Math.floor(d / 1000);
      $('[data-d]', cd).textContent = Math.floor(s / 86400);
      $('[data-h]', cd).textContent = String(Math.floor(s / 3600) % 24).padStart(2, '0');
      $('[data-m]', cd).textContent = String(Math.floor(s / 60) % 60).padStart(2, '0');
      $('[data-s]', cd).textContent = String(s % 60).padStart(2, '0');
    };
    tick(); setInterval(tick, 1000);
  }

  /* collect them all */
  var cl = $('[data-checklist]');
  function renderChecklist() {
    if (!cl) return;
    var have = pinsInCart(), coll = ($('input[name="cl-coll"]:checked') || {}).value || 'the-block';
    var lis = $$('li[data-pin]', cl), got = 0, tot = 0;
    lis.forEach(function (li) {
      var on = li.dataset.coll === coll; li.hidden = !on; if (!on) return;
      tot++; var h = !!have[li.dataset.pin]; if (h) got++;
      li.classList.toggle('have', h);
      $('.st', li).textContent = h ? 'In your cart' : 'Not yet';
    });
    $('#cl-progress').style.width = (tot ? got / tot * 100 : 0) + '%';
    $('#cl-status').textContent = 'You have ' + got + ' of ' + tot + ' in your cart';
  }
  if (cl) { $$('input[name="cl-coll"]').forEach(function (r) { r.addEventListener('change', renderChecklist); }); document.addEventListener('cart:change', renderChecklist); renderChecklist(); }


  /* reveal on scroll (skipped for reduced motion; content is visible without JS) */
  if ('IntersectionObserver' in window && !(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches)) {
    var rvSel = '.sec-head,.coll-card,.sheet,.card,.bundle,.wear-strip figure,.chips li,.newrows li,.panel,.ops,.msg,.flow li,.soon,.complete,.banner-b,.faq details';
    var rvEls = $$(rvSel).filter(function (el) { return el.getBoundingClientRect().top > innerHeight * 0.9 && !el.closest('.wear-strip,.rail'); });
    if (rvEls.length) {
      document.documentElement.classList.add('js-rv');
      rvEls.forEach(function (el) {
        el.classList.add('rv');
        var sib = el.parentElement ? Array.prototype.indexOf.call(el.parentElement.children, el) : 0;
        el.style.setProperty('--d', Math.min(sib, 5) * 0.07 + 's');
      });
      var io = new IntersectionObserver(function (es) { es.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } }); }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
      rvEls.forEach(function (el) { io.observe(el); });
      window.addEventListener('beforeprint', function () { rvEls.forEach(function (el) { el.classList.add('in'); }); });
    }
  }
  window.addEventListener('storage', function (e) { if (e.key === KEY) { cart = load(); render(); document.dispatchEvent(new CustomEvent('cart:change')); } });
  render();
})();
