/* Collections — add, edit, delete, and reorder the groups that products sit in */
'use strict';

var Collections = (function () {

  var BASE = '/api/admin/collections';

  /** Add (no collection given) or edit. onSaved() runs after a successful save. */
  function openForm(collection, onSaved) {
    var name = el('input', { type: 'text', id: 'colName', maxlength: 120 });
    var desc = el('textarea', { id: 'colDesc', rows: 2, maxlength: 500 });
    var visible = el('input', { type: 'checkbox', id: 'colVisible' });
    var error = el('p', { class: 'err', role: 'alert' });
    var save = el('button', { type: 'submit', class: 'btn btn-main', text: 'احفظ' });

    name.value = collection ? collection.name : '';
    desc.value = (collection && collection.description) || '';
    visible.checked = collection ? collection.available : true;

    var form = el('form', { novalidate: true }, [
      el('div', { class: 'field' }, [el('label', { for: 'colName', text: 'اسم المجموعة' }), name]),
      el('div', { class: 'field' }, [el('label', { for: 'colDesc', text: 'وصف قصير (اختياري)' }), desc]),
      el('label', { class: 'check' }, [visible, el('span', { text: 'معروضة بالمتجر' })]),
      el('p', { class: 'hint', text: 'إذا طفّيتها، يشوف الزبون اسمها بس وعليها «قريباً»، بدون موادها.' }),
      error,
      el('div', { class: 'actions' }, [save])
    ]);
    var node = AdminUI.dialog(collection ? 'تعديل المجموعة' : 'مجموعة جديدة', form);

    form.addEventListener('submit', async function (e) {
      e.preventDefault();
      error.textContent = '';
      if (!name.value.trim()) { error.textContent = 'اكتب اسم المجموعة'; name.focus(); return; }
      save.disabled = true;
      var body = {
        name: name.value.trim(),
        description: desc.value.trim(),
        available: visible.checked,
        // Not editable here, but the API replaces the whole record.
        tag: collection ? collection.tag : null,
        image: collection ? collection.image : null
      };
      try {
        if (collection) { await AdminApi.put(BASE + '/' + collection.id, body); }
        else { await AdminApi.post(BASE, body); }
        node.close();
        AdminUI.toast('انحفظت المجموعة');
        onSaved();
      } catch (err) {
        error.textContent = err.message;
        save.disabled = false;
      }
    });
  }

  async function remove(collection, itemCount) {
    var message = itemCount === 0
      ? 'المجموعة فارغة، وحذفها ما يأثر على باقي المواد.'
      : 'راح تنحذف وياها ' + AdminUI.count(itemCount, 'مادة واحدة', 'مادتين', 'مواد', 'مادة') + '، وما تكدر ترجعها.';
    if (!await AdminUI.confirm('تحذف مجموعة «' + collection.name + '»؟', message, 'احذف المجموعة')) { return false; }
    await AdminApi.del(BASE + '/' + collection.id);
    AdminUI.toast('انحذفت المجموعة');
    return true;
  }

  return {
    list: function () { return AdminApi.get(BASE); },
    create: function (name) { return AdminApi.post(BASE, { name: name, available: true }); },
    reorder: function (ids) { return AdminApi.put(BASE + '/reorder', { order: ids }); },
    openForm: openForm,
    remove: remove
  };

})();
