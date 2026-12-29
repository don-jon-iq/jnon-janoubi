/* =====================================================
   جنون جنوبي — cart.js
   Cart state. Items from any collection, kept on the device
   so a refresh or a trip to WhatsApp never loses the order.
   ===================================================== */

'use strict';

/** localStorage that never throws (private mode, blocked storage). */
var Store = {
  read: function (key) {
    try { return JSON.parse(window.localStorage.getItem(key)); } catch (e) { return null; }
  },
  write: function (key, value) {
    try { window.localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* keep going in memory */ }
  }
};

var Cart = (function () {

  var KEY = 'jnon.cart';
  var MAX = 20;
  var catalog = new Map(); // id -> { item, collection }
  var qty = new Map();     // id -> number, in the order pieces were added
  var listeners = [];

  function init(config) {
    catalog.clear();
    config.COLLECTIONS.forEach(function (collection) {
      if (!collection.available) { return; }
      collection.items.forEach(function (item) {
        if (!item.soldOut) { catalog.set(item.id, { item: item, collection: collection }); }
      });
    });

    // Restore, dropping pieces that were removed, hidden or sold out since the last visit.
    qty.clear();
    var saved = Store.read(KEY);
    if (Array.isArray(saved)) {
      saved.forEach(function (row) {
        if (!Array.isArray(row)) { return; }
        var n = Math.min(MAX, Math.floor(Number(row[1])));
        if (catalog.has(row[0]) && n > 0) { qty.set(row[0], n); }
      });
    }
    emit();
  }

  function emit() {
    Store.write(KEY, Array.from(qty));
    listeners.forEach(function (fn) { fn(); });
  }

  function set(id, value) {
    var n = Math.min(MAX, Math.max(0, value));
    if (n === 0) { qty.delete(id); } else { qty.set(id, n); }
    emit();
  }

  function get(id) { return qty.get(id) || 0; }

  function lines() {
    return Array.from(qty, function (row) {
      var found = catalog.get(row[0]);
      return { item: found.item, collection: found.collection, qty: row[1], sum: found.item.price * row[1] };
    });
  }

  function count() {
    return Array.from(qty.values()).reduce(function (a, b) { return a + b; }, 0);
  }

  function total() {
    return lines().reduce(function (a, line) { return a + line.sum; }, 0);
  }

  return {
    MAX: MAX,
    init: init,
    get: get,
    set: set,
    lines: lines,
    count: count,
    total: total,
    clear: function () { qty.clear(); emit(); },
    onChange: function (fn) { listeners.push(fn); }
  };

})();

/* ---- Formatting shared by every view ---- */
var Fmt = {
  num: function (n) { return n.toLocaleString('ar-IQ'); },
  price: function (n) { return n.toLocaleString('ar-IQ') + ' ' + window.STORE_CONFIG.CURRENCY; },
  pieces: function (n) {
    if (n === 1) { return 'قطعة واحدة'; }
    if (n === 2) { return 'قطعتان'; }
    return Fmt.num(n) + (n <= 10 ? ' قطع' : ' قطعة');
  }
};
