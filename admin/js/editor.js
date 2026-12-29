/* Editor — the full-page form for adding, editing, or copying a product */
'use strict';

var Editor = (function () {

  var SUGGESTED = ['المادة', 'القياس', 'الوزن', 'اللون', 'طريقة التثبيت', 'التغليف'];
  var STATUSES = [
    ['available', 'متوفرة', 'تطلع بالمتجر وتنطلب'],
    ['soldout', 'نفدت', 'تطلع بالمتجر وما تنطلب'],
    ['hidden', 'مخفية', 'ما يشوفها الزبون']
  ];
  var NEW = '__new__';

  var root, dirty = false, saving = false;

  function touch() { dirty = true; }

  function field(id, label, input, hint) {
    input.id = id;
    input.setAttribute('aria-describedby', id + 'Hint ' + id + 'Err');
    return el('div', { class: 'field' }, [
      el('label', { for: id, text: label }),
      input,
      hint || el('p', { class: 'hint', id: id + 'Hint' }),
      el('p', { class: 'err', id: id + 'Err' })
    ]);
  }

  function setError(id, message) {
    var input = document.getElementById(id);
    document.getElementById(id + 'Err').textContent = message;
    if (message) { input.setAttribute('aria-invalid', 'true'); } else { input.removeAttribute('aria-invalid'); }
  }

  /** Price box that accepts ٢٥٠٠٠, 25,000 or 25000 and reads it back. */
  function priceField(id, label, value) {
    var input = el('input', { type: 'text', inputmode: 'numeric', autocomplete: 'off', maxlength: 16 });
    var hint = el('p', { class: 'hint', id: id + 'Hint' });
    input.value = value ? AdminUI.num(value) : '';

    function sync() {
      var n = AdminUI.parsePrice(input.value);
      hint.replaceChildren();
      if (!n) { return; }
      if (n < 250) {
        // "25" almost always means 25 thousand.
        hint.appendChild(el('button', {
          type: 'button', class: 'btn-text', text: 'تقصد ' + AdminUI.price(n * 1000) + '؟',
          on: function () { input.value = AdminUI.num(n * 1000); touch(); sync(); setError(id, ''); input.focus(); }
        }));
      } else {
        hint.textContent = AdminUI.price(n);
      }
    }
    input.addEventListener('input', sync);
    var node = field(id, label, input, hint);
    sync();
    return { node: node, value: function () { return AdminUI.parsePrice(input.value); } };
  }

  /** Free rows of label + value, with one-tap common labels. */
  function detailsField(initial) {
    var rows = el('div', { class: 'detail-rows' });
    var chips = el('div', { class: 'chips' });

    function read() {
      return Array.from(rows.children, function (row) {
        var inputs = row.querySelectorAll('input');
        return { label: inputs[0].value.trim(), value: inputs[1].value.trim() };
      });
    }

    function syncChips() {
      var used = read().map(function (d) { return d.label; });
      var free = SUGGESTED.filter(function (label) { return !used.includes(label); });
      chips.replaceChildren.apply(chips, free.concat('').map(function (label) {
        return el('button', {
          type: 'button', class: 'chip', text: '+ ' + (label || 'تفصيل ثاني'),
          on: function () { addRow(label, '', true); touch(); }
        });
      }));
      chips.hidden = rows.children.length >= 12;
    }

    function addRow(label, value, focus) {
      var name = el('input', { type: 'text', maxlength: 40, 'aria-label': 'اسم التفصيل', placeholder: 'مثل: المادة' });
      var val = el('input', { type: 'text', maxlength: 200, 'aria-label': 'القيمة', placeholder: 'مثل: زنك مطلي' });
      name.value = label;
      val.value = value;
      name.addEventListener('change', syncChips);
      var row = el('div', { class: 'detail-row' }, [name, val, el('button', {
        type: 'button', class: 'x', text: '×', 'aria-label': 'شيل هذا التفصيل',
        on: function () { row.remove(); touch(); syncChips(); }
      })]);
      rows.appendChild(row);
      syncChips();
      if (focus) { (label ? val : name).focus(); }
    }

    initial.forEach(function (d) { addRow(d.label, d.value); });
    syncChips();
    return {
      node: el('div', {}, [rows, chips]),
      // A row whose value was never filled in is simply not saved.
      value: function () { return read().filter(function (d) { return d.value; }); }
    };
  }

  function statusField(current) {
    return el('div', { class: 'choices', role: 'radiogroup', 'aria-label': 'حالة المادة' }, STATUSES.map(function (s) {
      var radio = el('input', { type: 'radio', name: 'status', value: s[0], checked: s[0] === current });
      return el('label', { class: 'choice' }, [
        radio, el('span', {}, [el('strong', { text: s[1] }), el('small', { text: s[2] })])
      ]);
    }));
  }

  /**
   * options: { item, copy, collections, collectionId, onSaved(savedItem, again), onClose() }
   * item + copy: start a new product from the values of an existing one.
   */
  function open(options) {
    var item = options.item || { name: '', price: 0, images: [], details: [], status: 'available' };
    var editing = options.item && !options.copy;
    dirty = !!options.copy;
    saving = false;

    var photos = Photos.field(item.images, function () { touch(); syncSave(); });
    var name = el('input', { type: 'text', maxlength: 120, autocomplete: 'off' });
    name.value = item.name;
    var desc = el('textarea', { rows: 4, maxlength: 1000 });
    desc.value = item.description || '';
    var price = priceField('pPrice', 'السعر', item.price);
    var oldPrice = priceField('pOldPrice', 'السعر قبل الخصم (اختياري)', item.old_price);
    var details = detailsField(item.details);

    var select = el('select', {}, options.collections.map(function (c) {
      return el('option', { value: c.id, text: c.name + (c.available ? '' : ' (مخفية)') });
    }).concat(el('option', { value: NEW, text: '+ مجموعة جديدة' })));
    select.value = item.collection_id || options.collectionId || (options.collections[0] || {}).id || NEW;
    var newName = el('input', { type: 'text', maxlength: 120, placeholder: 'مثل: تراث البصرة' });
    var newField = field('pNewCollection', 'اسم المجموعة الجديدة', newName);
    function syncCollection() { newField.hidden = select.value !== NEW; }
    select.addEventListener('change', syncCollection);
    var selectField = field('pCollection', 'المجموعة', select);
    selectField.hidden = options.collections.length === 0;
    syncCollection();

    var formError = el('p', { class: 'err', role: 'alert' });
    var saveBtn = el('button', { type: 'submit', class: 'btn btn-main' });
    var againBtn = editing ? null : el('button', {
      type: 'button', class: 'btn btn-line', text: 'احفظ وأضف غيرها', on: function () { save(true); }
    });

    function syncSave() {
      var wait = photos.busy();
      saveBtn.disabled = wait || saving;
      if (againBtn) { againBtn.disabled = wait || saving; }
      saveBtn.textContent = wait ? 'انتظر الصور…' : (saving ? 'ينحفظ…' : (editing ? 'احفظ التعديل' : 'احفظ المادة'));
    }

    function validate() {
      var p = price.value();
      var old = oldPrice.value();
      var errors = {
        pName: name.value.trim() ? '' : 'اكتب اسم المادة',
        pPrice: p === null ? 'اكتب السعر' : (isNaN(p) ? 'السعر أرقام بس، مثل 25000' : ''),
        pOldPrice: old !== null && isNaN(old) ? 'السعر أرقام بس، مثل 30000'
          : (old && p && old <= p ? 'لازم يكون أكبر من السعر الحالي' : ''),
        pNewCollection: select.value === NEW && !newName.value.trim() ? 'اكتب اسم المجموعة' : ''
      };
      var bad = Object.keys(errors).filter(function (id) { setError(id, errors[id]); return errors[id]; });
      if (bad.length > 0) { document.getElementById(bad[0]).focus(); }
      return bad.length === 0;
    }

    async function save(again) {
      if (saving || photos.busy()) { return; }
      formError.textContent = '';
      if (!validate()) { return; }
      saving = true;
      syncSave();
      try {
        if (select.value === NEW) {
          var created = await Collections.create(newName.value.trim());
          // If saving the product fails after this, a retry must not add the collection twice.
          select.insertBefore(el('option', { value: created.id, text: created.name }), select.lastChild);
          select.value = created.id;
          selectField.hidden = false;
          syncCollection();
        }
        var body = {
          collection_id: select.value,
          name: name.value.trim(),
          description: desc.value.trim(),
          price: price.value(),
          old_price: oldPrice.value(),
          status: form.querySelector('[name="status"]:checked').value,
          images: photos.value(),
          details: details.value()
        };
        var saved = editing
          ? await AdminApi.patch('/api/admin/items/' + item.id, body)
          : await AdminApi.post('/api/admin/items', body);
        dirty = false;
        AdminUI.toast(editing ? 'انحفظ التعديل' : 'انضافت «' + saved.name + '»');
        options.onSaved(saved, again);
      } catch (err) {
        formError.textContent = err.status === 401
          ? 'انتهت الجلسة. سجّل دخول واحفظ مرة ثانية، معلومات المادة بعدها هنا.'
          : err.message;
      } finally {
        saving = false;
        syncSave();
      }
    }

    var form = el('form', { novalidate: true }, [
      el('section', { class: 'card' }, [el('h2', { text: 'الصور' }), photos.node]),
      el('section', { class: 'card' }, [
        el('h2', { text: 'المعلومات الأساسية' }),
        field('pName', 'اسم المادة', name),
        el('div', { class: 'two' }, [price.node, oldPrice.node]),
        selectField, newField,
        field('pDesc', 'الوصف (اختياري)', desc)
      ]),
      el('section', { class: 'card' }, [
        el('h2', { text: 'تفاصيل إضافية (اختياري)' }),
        el('p', { class: 'hint', text: 'تطلع للزبون من يفتح المادة. اضغط على تفصيل حتى تضيفه.' }),
        details.node
      ]),
      el('section', { class: 'card' }, [el('h2', { text: 'الحالة' }), statusField(item.status)]),
      el('div', { class: 'save-bar' }, [
        formError,
        el('div', { class: 'actions' }, [saveBtn, againBtn])
      ])
    ]);
    form.addEventListener('submit', function (e) { e.preventDefault(); save(false); });
    form.addEventListener('input', function (e) {
      touch();
      if (e.target.hasAttribute('aria-invalid')) { setError(e.target.id, ''); }
    });

    root.replaceChildren(
      el('div', { class: 'page-head' }, [
        el('h1', { text: editing ? 'تعديل المادة' : 'مادة جديدة' }),
        el('button', { type: 'button', class: 'btn-text', text: 'رجوع للمواد', on: options.onClose })
      ]),
      form
    );
    syncSave();
  }

  /** True when it's fine to leave: nothing unsaved, or the person said to drop it. */
  async function canLeave() {
    if (!dirty) { return true; }
    return AdminUI.confirm('تطلع بدون حفظ؟', 'اللي كتبته بهاي المادة راح يضيع.', 'اطلع بدون حفظ');
  }

  function init() {
    root = document.querySelector('[data-panel="editor"]');
    window.addEventListener('beforeunload', function (e) { if (dirty) { e.preventDefault(); } });
  }

  return {
    init: init, open: open, canLeave: canLeave,
    close: function () { dirty = false; root.replaceChildren(); }
  };

})();
