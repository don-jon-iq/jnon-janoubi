/* =====================================================
   جنون جنوبي — catalog.js
   Product grid, add/stepper controls, close-up view
   ===================================================== */

'use strict';

/** Small DOM builder. Text always goes in as text, never as HTML. */
function el(tag, props, children) {
  var node = document.createElement(tag);
  Object.keys(props || {}).forEach(function (key) {
    if (key === 'text') { node.textContent = props[key]; }
    else if (key === 'on') { node.addEventListener('click', props[key]); }
    else { node.setAttribute(key, props[key]); }
  });
  (children || []).forEach(function (child) { if (child) { node.appendChild(child); } });
  return node;
}

var Catalog = (function () {

  /**
   * "Add" button that turns into a − n + stepper. Updates in place, so
   * keyboard focus and screen readers keep their position.
   */
  function buyControl(item) {
    var add = el('button', {
      type: 'button', class: 'btn btn-sun', text: 'أضف للسلة',
      'aria-label': 'أضف ' + item.name + ' للسلة',
      on: function () { Cart.set(item.id, 1); plus.focus({ preventScroll: true }); }
    });
    var value = el('output', { class: 'step-n' });
    var plus = el('button', {
      type: 'button', text: '+', 'aria-label': 'زيادة ' + item.name,
      on: function () { Cart.set(item.id, Cart.get(item.id) + 1); }
    });
    var minus = el('button', {
      type: 'button', text: '−', 'aria-label': 'إنقاص ' + item.name,
      on: function () {
        Cart.set(item.id, Cart.get(item.id) - 1);
        if (!Cart.get(item.id) && add.isConnected) { add.focus({ preventScroll: true }); }
      }
    });
    var stepper = el('div', { class: 'stepper', role: 'group', 'aria-label': 'كمية ' + item.name }, [plus, value, minus]);
    var root = el('div', { class: 'buy-control' }, [add, stepper]);

    root.sync = function () {
      var n = Cart.get(item.id);
      add.hidden = n > 0;
      stepper.hidden = n === 0;
      value.textContent = Fmt.num(n);
      plus.disabled = n >= Cart.MAX;
    };
    root.sync();
    return root;
  }

  function syncAll() {
    document.querySelectorAll('.buy-control').forEach(function (node) { node.sync(); });
  }

  function openCloseup(item) {
    var img = document.getElementById('closeupImg');
    img.hidden = !item.image;
    if (item.image) { img.src = item.image; }
    img.alt = item.name;
    document.getElementById('closeupName').textContent = item.name;
    document.getElementById('closeupDesc').textContent = item.desc;
    document.getElementById('closeupPrice').textContent = Fmt.price(item.price);
    document.getElementById('closeupBuy').replaceChildren(buyControl(item));
    Dialogs.open(document.getElementById('closeup'));
  }

  function card(item) {
    return el('li', { class: 'card' }, [
      item.image && el('button', {
        type: 'button', class: 'card-photo', 'aria-label': 'كبّر صورة ' + item.name,
        on: function () { openCloseup(item); }
      }, [el('img', { src: item.image, alt: '', loading: 'lazy' })]),
      el('div', { class: 'card-body' }, [
        el('h3', { text: item.name }),
        item.desc && el('p', { class: 'card-desc', text: item.desc }),
        el('div', { class: 'buy' }, [
          el('p', { class: 'price', text: Fmt.price(item.price) }),
          buyControl(item)
        ])
      ])
    ]);
  }

  function render(config) {
    var root = document.getElementById('catalog');
    var nodes = [];
    config.COLLECTIONS.forEach(function (collection) {
      if (collection.available && collection.items.length > 0) {
        nodes.push(el('section', { class: 'collection' }, [
          el('header', {}, [
            el('h2', { text: collection.name }),
            collection.desc && el('p', { text: collection.desc })
          ]),
          el('ul', { class: 'cards' }, collection.items.map(card))
        ]));
      }
    });
    if (nodes.length === 0) {
      nodes.push(el('p', { class: 'notice', text: 'لا توجد قطع متاحة حالياً، تابعنا قريباً.' }));
    }
    config.COLLECTIONS.forEach(function (collection) {
      if (!collection.available) {
        nodes.push(el('p', { class: 'soon' }, [
          el('strong', { text: 'قريباً: ' + collection.name }),
          collection.desc && el('span', { text: collection.desc })
        ]));
      }
    });
    root.replaceChildren.apply(root, nodes);
  }

  function renderError(retry) {
    document.getElementById('catalog').replaceChildren(
      el('div', { class: 'notice' }, [
        el('p', { text: 'تعذّر تحميل المنتجات. تحقق من اتصالك وحاول مجدداً.' }),
        el('button', { type: 'button', class: 'btn btn-sun', text: 'إعادة المحاولة', on: retry })
      ])
    );
  }

  return { render: render, renderError: renderError, buyControl: buyControl, syncAll: syncAll };

})();
