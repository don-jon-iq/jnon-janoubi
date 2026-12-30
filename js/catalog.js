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
    if (item.soldOut) { return el('p', { class: 'sold-out', text: 'نفدت حالياً' }); }
    var add = el('button', {
      type: 'button', class: 'btn btn-main', text: 'أضف للسلة',
      'aria-label': 'أضف ' + item.name + ' للسلة',
      on: function () { Motion.flyToCart(root); Cart.set(item.id, 1); plus.focus({ preventScroll: true }); }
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
      if (value.textContent !== Fmt.num(n)) {
        value.textContent = Fmt.num(n);
        if (n > 0) { Motion.pop(value); }
      }
      plus.disabled = n >= Cart.MAX;
    };
    root.sync();
    return root;
  }

  function syncAll() {
    document.querySelectorAll('.buy-control').forEach(function (node) { node.sync(); });
  }

  /** Fills a price paragraph: the price, then the struck-through one before a discount. */
  function priceParts(item) {
    return [
      el('span', { text: Fmt.price(item.price) }),
      item.oldPrice && el('s', { 'aria-label': 'بدل ' + Fmt.price(item.oldPrice), text: Fmt.price(item.oldPrice) })
    ].filter(Boolean);
  }

  // Cut-outs of the original three photos, for the coloured glass windows.
  var CUTOUTS = {
    'assets/pin-silver.jpg': 'assets/brand/piece-silver.webp',
    'assets/keychain-enamel.jpg': 'assets/brand/piece-enamel.webp',
    'assets/magnet-gold.jpg': 'assets/brand/basra-piece.webp'
  };

  /** True when the photo has a transparent background (its corners are see-through). */
  function isCutout(img) {
    var canvas = document.createElement('canvas');
    canvas.width = canvas.height = 16;
    var ctx = canvas.getContext('2d');
    ctx.drawImage(img, 0, 0, 16, 16);
    return [[0, 0], [15, 0], [0, 15], [15, 15]].filter(function (xy) {
      return ctx.getImageData(xy[0], xy[1], 1, 1).data[3] < 40;
    }).length >= 3;
  }

  /** A photo fills its window; a cut-out piece stands on the coloured glass. */
  function windowGlass(item) {
    var img = el('img', { alt: '', loading: 'lazy' });
    var glass = el('span', { class: 'glass' }, [img]);
    img.addEventListener('load', function () { glass.classList.toggle('is-cutout', isCutout(img)); });
    img.src = CUTOUTS[item.image] || item.image;
    return glass;
  }

  function openCloseup(item) {
    var img = document.getElementById('closeupImg');
    img.hidden = !item.image;
    img.onload = function () { img.classList.toggle('is-cutout', isCutout(img)); };
    if (item.image) { img.src = item.image; }
    img.alt = item.name;

    var thumbs = document.getElementById('closeupThumbs');
    thumbs.hidden = item.images.length < 2;
    thumbs.replaceChildren.apply(thumbs, item.images.map(function (path, i) {
      return el('button', {
        type: 'button', 'aria-label': 'صورة ' + Fmt.num(i + 1), 'aria-pressed': String(i === 0),
        on: function (event) {
          img.src = path;
          Motion.pop(img);
          Array.from(thumbs.children).forEach(function (t) {
            t.setAttribute('aria-pressed', String(t === event.currentTarget));
          });
        }
      }, [el('img', { src: path, alt: '' })]);
    }));

    var details = document.getElementById('closeupDetails');
    details.hidden = item.details.length === 0;
    details.replaceChildren.apply(details, item.details.map(function (d) {
      return el('div', {}, [el('dt', { text: d.label }), el('dd', { text: d.value })]);
    }));
    document.getElementById('closeupName').textContent = item.name;
    document.getElementById('closeupDesc').textContent = item.desc;
    var price = document.getElementById('closeupPrice');
    price.replaceChildren.apply(price, priceParts(item));
    document.getElementById('closeupBuy').replaceChildren(buyControl(item));
    Dialogs.open(document.getElementById('closeup'));
  }

  function card(item) {
    return el('li', { class: 'card', 'data-enter': '' }, [
      item.image && el('button', {
        type: 'button', class: 'card-photo', 'aria-label': 'كبّر صورة ' + item.name,
        on: function () { openCloseup(item); }
      }, [windowGlass(item)]),
      el('div', { class: 'card-body' }, [
        el('h3', { text: item.name }),
        item.desc && el('p', { class: 'card-desc', text: item.desc }),
        (item.details.length > 0 || item.images.length > 1) && el('button', {
          type: 'button', class: 'btn-text card-more', text: 'صور وتفاصيل أكثر', 'aria-label': 'صور وتفاصيل أكثر عن ' + item.name,
          on: function () { openCloseup(item); }
        }),
        el('div', { class: 'buy' }, [
          el('p', { class: 'price' }, priceParts(item)),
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
          el('header', { 'data-enter': '' }, [
            el('h2', { text: collection.name }),
            collection.desc && el('p', { text: collection.desc })
          ]),
          el('ul', { class: 'cards' }, collection.items.map(card))
        ]));
      }
    });
    if (nodes.length === 0) {
      nodes.push(el('p', { class: 'notice', text: 'ماكو قطع هسه. تابعنا، الجديد بالطريق.' }));
    }
    config.COLLECTIONS.forEach(function (collection) {
      if (!collection.available) {
        nodes.push(el('p', { class: 'soon', 'data-enter': '' }, [
          el('strong', { text: 'قريباً: ' + collection.name }),
          collection.desc && el('span', { text: collection.desc })
        ]));
      }
    });
    root.replaceChildren.apply(root, nodes);
    Motion.watch(root);
  }

  function renderError(retry) {
    document.getElementById('catalog').replaceChildren(
      el('div', { class: 'notice' }, [
        el('p', { text: 'ما گدرنا نحمّل القطع. شوف النت وجرّب مرة ثانية.' }),
        el('button', { type: 'button', class: 'btn btn-main', text: 'جرّب مرة ثانية', on: retry })
      ])
    );
  }

  return { render: render, renderError: renderError, buyControl: buyControl, syncAll: syncAll };

})();
