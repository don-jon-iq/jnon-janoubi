/* AdminUI — DOM builder, dialogs, toast, and number helpers shared by every admin module */
'use strict';

/** Small DOM builder. Text always goes in as text, never as HTML. */
function el(tag, props, children) {
  var node = document.createElement(tag);
  Object.keys(props || {}).forEach(function (key) {
    var value = props[key];
    if (value === null || value === undefined || value === false) { return; }
    if (key === 'text') { node.textContent = value; }
    else if (key === 'on') { node.addEventListener('click', value); }
    else { node.setAttribute(key, value === true ? '' : value); }
  });
  (children || []).forEach(function (child) { if (child) { node.appendChild(child); } });
  return node;
}

var AdminUI = (function () {

  var toastTimer = null;

  /** Open a dialog on top of whatever is there. It removes itself when closed. */
  function dialog(title, content) {
    var node = el('dialog', { class: 'dialog', 'aria-label': title }, [
      el('div', { class: 'dialog-head' }, [
        el('h2', { text: title }),
        el('button', { type: 'button', class: 'x', text: '×', 'aria-label': 'إغلاق', on: function () { node.close(); } })
      ]),
      content
    ]);
    node.addEventListener('close', function () { node.remove(); });
    document.body.appendChild(node);
    node.showModal();
    return node;
  }

  function closeAll() {
    document.querySelectorAll('dialog[open]').forEach(function (node) { node.close(); });
  }

  /** Resolves true only when the person presses the confirm button. */
  function confirm(title, message, yes) {
    return new Promise(function (resolve) {
      var answer = false;
      var node = dialog(title, el('div', {}, [
        el('p', { text: message }),
        el('div', { class: 'actions' }, [
          el('button', { type: 'button', class: 'btn btn-danger', text: yes, on: function () { answer = true; node.close(); } }),
          el('button', { type: 'button', class: 'btn btn-line', text: 'رجوع', autofocus: true, on: function () { node.close(); } })
        ])
      ]));
      node.addEventListener('close', function () { resolve(answer); });
    });
  }

  function toast(message, type) {
    var node = document.getElementById('toast');
    node.textContent = message;
    node.className = 'toast' + (type === 'error' ? ' toast-error' : '');
    node.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { node.hidden = true; }, type === 'error' ? 6000 : 3000);
  }

  /** Arabic and Persian digits -> 0-9. */
  function latinDigits(value) {
    return String(value)
      .replace(/[٠-٩]/g, function (d) { return String(d.charCodeAt(0) - 0x0660); })
      .replace(/[۰-۹]/g, function (d) { return String(d.charCodeAt(0) - 0x06F0); });
  }

  /** "٢٥,٠٠٠" -> 25000. '' -> null. Anything that isn't a whole number -> NaN. */
  function parsePrice(value) {
    var digits = latinDigits(value).replace(/[\s,٬،]/g, '').replace(/[.٫](?=\d{3}(\D|$))/g, '');
    if (!digits) { return null; }
    return /^\d+$/.test(digits) ? Number(digits) : NaN;
  }

  // 0-9 digits: what the owner types, and both dashboard fonts draw them alike.
  function num(n) { return Number(n).toLocaleString('en-US'); }

  function price(n) { return num(n) + ' ' + Settings.currency(); }

  /** Arabic counted noun: count(3, 'مادة واحدة', 'مادتين', 'مواد', 'مادة'). */
  function count(n, one, two, few, many) {
    if (n === 1) { return one; }
    if (n === 2) { return two; }
    return num(n) + ' ' + (n >= 3 && n <= 10 ? few : many);
  }

  return {
    dialog: dialog, closeAll: closeAll, confirm: confirm, toast: toast,
    latinDigits: latinDigits, parsePrice: parsePrice, num: num, price: price, count: count
  };

})();
