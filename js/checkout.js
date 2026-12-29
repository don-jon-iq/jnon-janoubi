/* =====================================================
   جنون جنوبي — checkout.js
   Cart sheet, order form, WhatsApp hand-off
   ===================================================== */

'use strict';

var Checkout = (function () {

  var KEY = 'jnon.customer';
  var IDS = ['custName', 'custPhone', 'custCity', 'custAddress'];
  var sent = false;
  var message = '';

  function byId(id) { return document.getElementById(id); }

  // ---- Validation ----

  /** Any common way of writing an Iraqi mobile -> 07XXXXXXXXX, or '' if it isn't one. */
  function normalizePhone(value) {
    var digits = value
      .replace(/[٠-٩]/g, function (d) { return String(d.charCodeAt(0) - 0x0660); })
      .replace(/[۰-۹]/g, function (d) { return String(d.charCodeAt(0) - 0x06F0); })
      .replace(/\D/g, '')
      .replace(/^(00)?964/, '')
      .replace(/^0/, '');
    return /^7\d{9}$/.test(digits) ? '0' + digits : '';
  }

  var RULES = {
    custName: function (v) {
      if (!v) { return 'اكتب اسمك حتى نوصل الطلب'; }
      return v.length < 3 ? 'اكتب اسمك الكامل' : '';
    },
    custPhone: function (v) {
      if (!v) { return 'اكتب رقمك حتى نتواصل وياك'; }
      return normalizePhone(v) ? '' : 'اكتب رقم عراقي من ١١ رقم يبدأ بـ 07';
    },
    custAddress: function (v) {
      if (!v) { return 'اكتب عنوانك حتى يوصلك المندوب'; }
      return v.length < 5 ? 'اكتب المنطقة وأقرب نقطة دالة' : '';
    }
  };

  function check(id) {
    var input = byId(id);
    var error = RULES[id](input.value.trim());
    byId(id + 'Err').textContent = error;
    if (error) { input.setAttribute('aria-invalid', 'true'); } else { input.removeAttribute('aria-invalid'); }
    return !error;
  }

  // ---- WhatsApp message ----

  function buildMessage() {
    var lines = Cart.lines();
    var mixed = new Set(lines.map(function (l) { return l.collection.id; })).size > 1;
    var out = ['السلام عليكم، أريد أطلب من جنون جنوبي:', ''];
    if (!mixed) { out.push('المجموعة: ' + lines[0].collection.name); }
    out.push('القطع:');
    lines.forEach(function (l) {
      out.push('- ' + l.item.name + (mixed ? ' (' + l.collection.name + ')' : '') +
        ' × ' + Fmt.num(l.qty) + ' = ' + Fmt.price(l.sum));
    });
    out.push('', 'المجموع: ' + Fmt.price(Cart.total()), '');
    out.push('الاسم: ' + byId('custName').value.trim());
    out.push('الهاتف: ' + normalizePhone(byId('custPhone').value));
    out.push('المحافظة: ' + byId('custCity').value);
    out.push('العنوان: ' + byId('custAddress').value.trim());
    var notes = byId('custNotes').value.trim();
    if (notes) { out.push('ملاحظات: ' + notes); }
    return out.join('\n');
  }

  function submit(event) {
    event.preventDefault();
    byId('formErr').textContent = '';

    var bad = Object.keys(RULES).filter(function (id) { return !check(id); });
    if (bad.length > 0) {
      byId(bad[0]).focus();
      bad.forEach(function (id) { Motion.shake(byId(id)); });
      return;
    }

    var number = window.STORE_CONFIG.WHATSAPP_NUMBER;
    if (!/^\d{10,15}$/.test(number)) {
      byId('formErr').textContent = 'رقم واتساب المتجر غير مضبوط حالياً. حاول لاحقاً، سلتك محفوظة.';
      return;
    }

    saveCustomer();
    message = buildMessage();
    var url = 'https://wa.me/' + number + '?text=' + encodeURIComponent(message);
    byId('waAgain').href = url;
    byId('copyState').textContent = '';
    sent = true;
    render();
    byId('sheetTitle').focus();

    // Instagram and Facebook's built-in browsers block new tabs: go there directly instead.
    var tab = window.open(url, '_blank');
    if (tab) { tab.opener = null; } else { window.location.href = url; }
  }

  // ---- Customer details, remembered on this device ----

  function saveCustomer() {
    var data = {};
    IDS.forEach(function (id) { data[id] = byId(id).value.trim(); });
    Store.write(KEY, data);
  }

  function restoreCustomer() {
    var data = Store.read(KEY);
    if (!data) { return; }
    IDS.forEach(function (id) {
      if (typeof data[id] === 'string' && data[id]) { byId(id).value = data[id]; }
    });
  }

  // ---- Rendering ----

  function renderLines() {
    var list = byId('lines');
    var rows = new Map(Array.from(list.children, function (li) { return [li.dataset.id, li]; }));
    var lines = Cart.lines();

    lines.forEach(function (line) {
      var row = rows.get(line.item.id);
      if (!row) {
        row = el('li', { 'data-id': line.item.id }, [
          line.item.image ? el('img', { src: line.item.image, alt: '' }) : el('span', {}),
          el('div', {}, [el('strong', { text: line.item.name }), el('span', { class: 'line-sum' })]),
          Catalog.buyControl(line.item)
        ]);
        list.appendChild(row);
      }
      row.querySelector('.line-sum').textContent = Fmt.price(line.sum);
      rows.delete(line.item.id);
    });

    rows.forEach(function (row) {
      var hadFocus = row.contains(document.activeElement);
      row.remove();
      if (hadFocus) { byId('sheetTitle').focus(); }
    });
  }

  function render() {
    var count = Cart.count();
    if (count === 0) { sent = false; }
    var view = count === 0 ? 'empty' : (sent ? 'sent' : 'order');

    document.querySelectorAll('[data-view]').forEach(function (node) {
      node.hidden = node.dataset.view !== view;
    });
    document.querySelectorAll('[data-cart-count]').forEach(function (n) { n.textContent = Fmt.num(count); });
    document.querySelectorAll('[data-cart-pieces]').forEach(function (n) { n.textContent = Fmt.pieces(count); });
    document.querySelectorAll('[data-cart-total]').forEach(function (n) { Motion.rollPrice(n, Cart.total()); });

    byId('dock').hidden = count === 0;
    document.body.classList.toggle('has-dock', count > 0);
    renderLines();
    Catalog.syncAll();
  }

  function copyMessage() {
    var state = byId('copyState');
    var fail = function () { state.textContent = 'ما گدرنا ننسخ النص. افتح واتساب من الزر فوق.'; };
    if (!navigator.clipboard) { fail(); return; }
    navigator.clipboard.writeText(message).then(function () {
      state.textContent = 'انتسخ. الصقه في محادثتنا على واتساب.';
    }, fail);
  }

  function init() {
    restoreCustomer();
    Cart.onChange(function () { sent = false; render(); });

    document.querySelectorAll('[data-open-cart]').forEach(function (btn) {
      btn.addEventListener('click', function () { Dialogs.open(byId('sheet')); });
    });
    byId('orderForm').addEventListener('submit', submit);
    Object.keys(RULES).forEach(function (id) {
      byId(id).addEventListener('input', function () {
        if (byId(id).hasAttribute('aria-invalid')) { check(id); }
      });
    });
    byId('editOrder').addEventListener('click', function () { sent = false; render(); byId('sheetTitle').focus(); });
    byId('doneOrder').addEventListener('click', function () {
      byId('custNotes').value = '';
      byId('sheet').close();
      Cart.clear();
    });
    byId('copyOrder').addEventListener('click', copyMessage);
  }

  return { init: init };

})();
