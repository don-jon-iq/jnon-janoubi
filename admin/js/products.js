/* Products — the main admin page: every product grouped by collection, with search and filters */
'use strict';

var Products = (function () {

  var BASE = '/api/admin/items';
  var collections = [], items = [];
  var filter = 'all', query = '';
  var listEl;

  /** What a customer would miss on this product. */
  function missing(item) {
    return [
      item.images.length === 0 && 'صورة',
      !item.price && 'سعر',
      !item.description && 'وصف'
    ].filter(Boolean);
  }

  var FILTERS = [
    ['all', 'الكل', function () { return true; }],
    ['available', 'متوفرة', function (i) { return i.status === 'available'; }],
    ['soldout', 'نفدت', function (i) { return i.status === 'soldout'; }],
    ['hidden', 'مخفية', function (i) { return i.status === 'hidden'; }],
    ['missing', 'ناقصة معلومات', function (i) { return missing(i).length > 0; }]
  ];

  /** Run a change, then show the server's truth again. */
  async function change(action) {
    try { await action(); } catch (e) { AdminUI.toast(e.message, 'error'); }
    await load();
  }

  async function load() {
    try {
      var data = await Promise.all([Collections.list(), AdminApi.get(BASE)]);
      collections = data[0];
      items = data[1];
      render();
    } catch (e) {
      listEl.replaceChildren(el('div', { class: 'empty' }, [
        el('p', { text: 'ما گدرنا نحمّل المواد. ' + e.message }),
        el('button', { type: 'button', class: 'btn btn-line', text: 'حاول مرة ثانية', on: load })
      ]));
    }
  }

  function inCollection(id) {
    return items.filter(function (i) { return i.collection_id === id; });
  }

  /** ids with the entry at index moved one place up (-1) or down (+1). */
  function moved(list, index, step) {
    var ids = list.map(function (x) { return x.id; });
    ids.splice(index + step, 0, ids.splice(index, 1)[0]);
    return ids;
  }

  function menu(label, entries) {
    return el('details', { class: 'menu' }, [
      el('summary', { text: 'المزيد', 'aria-label': 'المزيد: ' + label }),
      el('div', { class: 'menu-list' }, entries.filter(Boolean).map(function (entry) {
        return el('button', {
          type: 'button', text: entry[0], class: entry[2] || null,
          on: function (e) { e.target.closest('details').open = false; entry[1](); }
        });
      }))
    ]);
  }

  async function removeItem(item) {
    var ok = await AdminUI.confirm('تحذف «' + item.name + '»؟',
      'ما تكدر ترجعها بعد الحذف. إذا تريد توقف بيعها بس، غيّر حالتها إلى مخفية.', 'احذف المادة');
    if (!ok) { return; }
    change(async function () {
      await AdminApi.del(BASE + '/' + item.id);
      AdminUI.toast('انحذفت المادة');
    });
  }

  function row(item, siblings, sortable) {
    var index = siblings.indexOf(item);
    var gaps = missing(item);
    var extras = [
      item.images.length > 1 && AdminUI.count(item.images.length, '', 'صورتين', 'صور', 'صورة'),
      item.details.length > 0 && AdminUI.count(item.details.length, 'تفصيل واحد', 'تفصيلين', 'تفاصيل', 'تفصيل'),
      'آخر تعديل ' + new Date(item.updated_at).toLocaleDateString('ar-IQ-u-nu-latn', { day: 'numeric', month: 'long', year: 'numeric' })
    ].filter(Boolean).join(' · ');

    var status = el('select', { class: 'status status-' + item.status, 'aria-label': 'حالة ' + item.name },
      FILTERS.slice(1, 4).map(function (f) {
        return el('option', { value: f[0], text: f[1], selected: f[0] === item.status });
      }));
    status.addEventListener('change', function () {
      change(async function () {
        await AdminApi.patch(BASE + '/' + item.id, { status: status.value });
        AdminUI.toast('تغيّرت حالة «' + item.name + '»');
      });
    });

    function reorder(step) {
      change(function () {
        return AdminApi.put(BASE + '/reorder', { collection_id: item.collection_id, order: moved(siblings, index, step) });
      });
    }

    return el('li', { class: 'row' }, [
      el('div', { class: 'thumb' }, [item.images[0] && el('img', { src: '/' + item.images[0], alt: '', loading: 'lazy' })]),
      el('div', { class: 'row-info' }, [
        el('h3', { text: item.name }),
        el('p', { class: 'row-price' }, [
          el('strong', { text: AdminUI.price(item.price) }),
          item.old_price && el('s', { text: AdminUI.price(item.old_price) })
        ]),
        gaps.length > 0 && el('p', { class: 'gap', text: 'ناقصها: ' + gaps.join('، ') }),
        el('p', { class: 'hint', text: extras })
      ]),
      el('div', { class: 'row-actions' }, [
        status,
        el('button', {
          type: 'button', class: 'btn btn-line btn-sm', text: 'تعديل', 'aria-label': 'تعديل ' + item.name,
          on: function () { openEditor({ item: item }); }
        }),
        menu(item.name, [
          sortable && index > 0 && ['حرّكها لفوگ', function () { reorder(-1); }],
          sortable && index < siblings.length - 1 && ['حرّكها لجوه', function () { reorder(1); }],
          ['انسخها كمادة جديدة', function () { openEditor({ item: item, copy: true }); }],
          ['احذفها', function () { removeItem(item); }, 'danger']
        ])
      ])
    ]);
  }

  function group(collection, index, shown, filtering) {
    var all = inCollection(collection.id);
    function reorder(step) { change(function () { return Collections.reorder(moved(collections, index, step)); }); }

    return el('section', { class: 'group' }, [
      el('header', { class: 'group-head' }, [
        el('div', {}, [
          el('h2', { text: collection.name }),
          el('p', { class: 'hint', text: (all.length ? AdminUI.count(all.length, 'مادة واحدة', 'مادتين', 'مواد', 'مادة') : 'فارغة') +
            (collection.available ? '' : ' · مخفية، تطلع للزبون «قريباً»') })
        ]),
        el('div', { class: 'row-actions' }, [
          el('button', {
            type: 'button', class: 'btn btn-line btn-sm', text: '+ مادة', 'aria-label': 'أضف مادة إلى ' + collection.name,
            on: function () { openEditor({ collectionId: collection.id }); }
          }),
          menu(collection.name, [
            ['عدّل المجموعة', function () { Collections.openForm(collection, load); }],
            index > 0 && ['حرّكها لفوگ', function () { reorder(-1); }],
            index < collections.length - 1 && ['حرّكها لجوه', function () { reorder(1); }],
            ['احذف المجموعة', function () {
              change(function () { return Collections.remove(collection, all.length); });
            }, 'danger']
          ])
        ])
      ]),
      el('ul', { class: 'rows' }, shown.map(function (item) { return row(item, all, !filtering); }))
    ]);
  }

  function renderFilters() {
    var root = document.getElementById('filters');
    root.replaceChildren.apply(root, FILTERS.map(function (f) {
      var n = items.filter(f[2]).length;
      return el('button', {
        type: 'button', class: 'filter', 'aria-pressed': String(filter === f[0]),
        on: function () { filter = f[0]; render(); }
      }, [el('span', { text: f[1] }), el('strong', { text: AdminUI.num(n) })]);
    }));
  }

  /** So "ميداليه" finds "ميدالية" and "احمر" finds "أحمر". */
  function fold(text) {
    return text.toLowerCase().replace(/[ً-ْـ]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي');
  }

  function render() {
    document.getElementById('listTools').hidden = items.length === 0;
    document.getElementById('addCollection').hidden = collections.length === 0;
    renderFilters();

    if (collections.length === 0) {
      listEl.replaceChildren(el('div', { class: 'empty' }, [
        el('h2', { text: 'المتجر فارغ' }),
        el('p', { text: 'أضف أول مادة: صورة واسم وسعر، وتطلع بالمتجر مباشرة.' }),
        el('button', { type: 'button', class: 'btn btn-main', text: 'أضف أول مادة', on: function () { openEditor({}); } })
      ]));
      return;
    }

    var test = FILTERS.find(function (f) { return f[0] === filter; })[2];
    var words = fold(query.trim());
    var filtering = filter !== 'all' || words !== '';
    var groups = collections.map(function (collection, index) {
      var shown = inCollection(collection.id).filter(function (i) { return test(i) && fold(i.name).includes(words); });
      return (shown.length > 0 || !filtering) && group(collection, index, shown, filtering);
    }).filter(Boolean);
    if (groups.length === 0) { groups.push(el('p', { class: 'empty', text: 'ماكو مواد بهذا البحث.' })); }
    listEl.replaceChildren.apply(listEl, groups);
  }

  function openEditor(options) {
    Editor.open({
      item: options.item, copy: options.copy,
      collections: collections, collectionId: options.collectionId,
      onClose: function () { App.go('products'); },
      onSaved: async function (saved, again) {
        await load();
        if (again) {
          openEditor({ collectionId: saved.collection_id });
        } else {
          Editor.close();
          App.go('products');
        }
      }
    });
    App.go('editor');
  }

  function init() {
    listEl = document.getElementById('productList');
    document.getElementById('addProduct').addEventListener('click', function () { openEditor({}); });
    document.getElementById('addCollection').addEventListener('click', function () { Collections.openForm(null, load); });
    document.getElementById('search').addEventListener('input', function (e) { query = e.target.value; render(); });
    // Only one menu open at a time, and a tap elsewhere closes it.
    document.addEventListener('click', function (e) {
      document.querySelectorAll('.menu[open]').forEach(function (m) { if (!m.contains(e.target)) { m.open = false; } });
    });
  }

  return { init: init, load: load };

})();
