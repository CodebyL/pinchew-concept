/* PINCHEW sample owner dashboard. Everything runs on this page only: no network calls, nothing saved. */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var tt;
  function toast(m) { var el = $('#toast'); if (!el) return; el.textContent = m; el.classList.add('on'); clearTimeout(tt); tt = setTimeout(function () { el.classList.remove('on'); }, 2400); }
  function openDlg(d, opener) { if (!d) return; d._opener = opener; if (d.showModal) d.showModal(); else d.setAttribute('open', ''); }
  function closeDlg(d) { if (!d) return; if (d.close) d.close(); else d.removeAttribute('open'); if (d._opener) d._opener.focus(); }

  var current = null;
  function toPack() { var n = $$('.dorder').filter(function (li) { return li.dataset.status !== 'Shipped'; }).length; var el = $('#to-pack'); if (el) el.textContent = n; }

  document.addEventListener('click', function (e) {
    var t = e.target.closest('button,a'); if (!t) return;
    if (t.hasAttribute('data-open-order')) {
      current = t.getAttribute('data-open-order');
      $$('.slip').forEach(function (s) { s.hidden = s.getAttribute('data-slip') !== current; });
      $('#od-title').textContent = 'Order #' + current;
      var li = $('.dorder[data-order="' + current + '"]');
      var shipped = li && li.dataset.status === 'Shipped';
      var mb = $('#mark-shipped'); mb.disabled = shipped; mb.textContent = shipped ? 'Already shipped' : 'Mark as shipped';
      $('#print-note').hidden = true;
      openDlg($('#order-dialog'), t);
    } else if (t.id === 'mark-shipped' && current) {
      var row = $('.dorder[data-order="' + current + '"]');
      if (row) {
        row.dataset.status = 'Shipped';
        var st = $('.ost', row); st.textContent = 'Shipped'; st.className = 'ost status status--shipped';
      }
      toPack();
      t.disabled = true; t.textContent = 'Already shipped';
      toast('Order #' + current + ' marked as shipped (sample)');
    } else if (t.hasAttribute('data-open-dialog')) {
      var d = $(t.getAttribute('data-open-dialog'));
      var nm = t.getAttribute('data-reorder'); if (nm) { var slot = $('[data-reorder-name]', d); if (slot) slot.textContent = nm; var m = $('#ro-msg'); if (m) m.hidden = true; }
      openDlg(d, t);
    } else if (t.hasAttribute('data-close-dialog')) {
      closeDlg(t.closest('dialog'));
    } else if (t.hasAttribute('data-sample-action')) {
      var n = $(t.getAttribute('data-sample-action')); if (n) { n.hidden = false; n.focus(); }
    } else if (t.getAttribute('role') === 'switch') {
      var on = t.getAttribute('aria-checked') !== 'true';
      t.setAttribute('aria-checked', String(on));
      flows();
      toast(t.getAttribute('aria-label').replace(' automation', '') + (on ? ' turned on (sample)' : ' turned off (sample)'));
    }
  });
  $$('dialog').forEach(function (d) { d.addEventListener('cancel', function () { if (d._opener) setTimeout(function () { d._opener.focus(); }, 0); }); });

  function flows() { var s = $$('.switch'), on = s.filter(function (x) { return x.getAttribute('aria-checked') === 'true'; }).length; var el = $('#flow-count'); if (el) el.textContent = on + ' of ' + s.length + ' are on.'; }
  flows();

  $$('form[data-sample]').forEach(function (f) {
    f.addEventListener('submit', function (e) { e.preventDefault(); var n = $('.notice', f); if (n) { n.hidden = false; n.focus(); } });
  });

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
})();
