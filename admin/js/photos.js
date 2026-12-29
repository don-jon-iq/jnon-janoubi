/* Photos — the photo field of the product editor: upload many, reuse old ones, pick the main one */
'use strict';

var Photos = (function () {

  var MAX = 8;
  var MAX_SIDE = 1600;
  var KEEP_UNDER = 600 * 1024;

  function toBlob(canvas, type) {
    return new Promise(function (resolve) { canvas.toBlob(resolve, type, 0.86); });
  }

  /**
   * Shrink a phone photo before uploading: faster on mobile data, faster for
   * customers, and under the server's 5 MB limit. Also turns formats the
   * server refuses (like HEIC) into JPEG wherever the browser can open them.
   */
  async function prepare(file) {
    var isGif = file.type === 'image/gif';
    if (isGif || (file.size < KEEP_UNDER && /^image\/(jpeg|png|webp)$/.test(file.type))) { return file; }

    var bitmap;
    try { bitmap = await createImageBitmap(file); } catch (e) {
      return file; // can't open it here: let the server decide and explain
    }
    var scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
    var canvas = document.createElement('canvas');
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();

    // PNG and WEBP may be see-through; WEBP keeps that, JPEG would turn it black.
    var type = /png|webp/.test(file.type) ? 'image/webp' : 'image/jpeg';
    return (await toBlob(canvas, type)) || file;
  }

  async function upload(file) {
    var form = new FormData();
    form.append('file', await prepare(file), 'photo');
    return (await AdminApi.upload('/api/admin/media', form)).path;
  }

  /** Dialog with every photo already on the server. */
  async function pickExisting(onPick) {
    var grid = el('div', { class: 'photos' }, [el('p', { class: 'hint', text: 'يتم تحميل الصور…' })]);
    var node = AdminUI.dialog('صور مرفوعة سابقاً', grid);
    try {
      var data = await AdminApi.get('/api/admin/media');
      var all = data.uploads.concat(data.assets);
      grid.replaceChildren.apply(grid, all.map(function (m, i) {
        return el('button', {
          type: 'button', class: 'photo', 'aria-label': 'اختر الصورة ' + AdminUI.num(i + 1),
          on: function () { node.close(); onPick(m.path); }
        }, [el('img', { src: '/' + m.path, alt: '', loading: 'lazy' })]);
      }));
      if (all.length === 0) { grid.appendChild(el('p', { class: 'hint', text: 'ماكو صور مرفوعة بعد.' })); }
    } catch (e) {
      grid.replaceChildren(el('p', { class: 'err', text: e.message }));
    }
  }

  /** The field itself. value() is the list of paths, main photo first. */
  function field(initial, onChange) {
    var paths = initial.slice();
    var busy = 0;

    var grid = el('div', { class: 'photos' });
    var error = el('p', { class: 'err', role: 'alert' });
    var input = el('input', { type: 'file', accept: 'image/*', multiple: true, id: 'photoInput', class: 'sr-only' });
    var drop = el('label', { class: 'drop', for: 'photoInput' }, [
      el('strong', { text: 'أضف صور' }),
      el('span', { text: 'من الكاميرا أو المعرض، تكدر تختار أكثر من وحدة' })
    ]);
    var root = el('div', {}, [
      grid, input, drop,
      el('button', {
        type: 'button', class: 'btn-text', text: 'اختر من صور مرفوعة سابقاً',
        on: function () { pickExisting(function (path) { add(path); }); }
      }),
      error
    ]);

    function changed() { render(); onChange(); }

    function add(path) {
      if (paths.includes(path)) { return; }
      if (paths.length >= MAX) { error.textContent = 'الحد ' + AdminUI.num(MAX) + ' صور لكل مادة.'; return; }
      paths.push(path);
      changed();
    }

    function render() {
      var tiles = paths.map(function (path, i) {
        return el('div', { class: 'photo' }, [
          el('img', { src: '/' + path, alt: 'صورة ' + AdminUI.num(i + 1) }),
          i === 0
            ? el('span', { class: 'photo-main', text: 'الرئيسية' })
            : el('button', {
              type: 'button', class: 'photo-main', text: 'خليها الرئيسية',
              on: function () { paths.splice(i, 1); paths.unshift(path); changed(); }
            }),
          el('button', {
            type: 'button', class: 'x', text: '×', 'aria-label': 'شيل الصورة ' + AdminUI.num(i + 1),
            on: function () { paths.splice(i, 1); error.textContent = ''; changed(); }
          })
        ]);
      });
      for (var n = 0; n < busy; n++) { tiles.push(el('div', { class: 'photo photo-busy', text: 'ترفع…' })); }
      grid.replaceChildren.apply(grid, tiles);
      grid.hidden = tiles.length === 0;
    }

    async function addFiles(fileList) {
      var files = Array.from(fileList);
      if (files.length === 0) { return; }
      error.textContent = '';
      var room = Math.max(0, MAX - paths.length - busy);
      if (files.length > room) {
        error.textContent = 'الحد ' + AdminUI.num(MAX) + ' صور لكل مادة، فما انضافت كل الصور.';
        files = files.slice(0, room);
      }
      busy += files.length;
      changed();
      for (var i = 0; i < files.length; i++) {
        try {
          paths.push(await upload(files[i]));
        } catch (e) {
          error.textContent = 'ما انرفعت «' + files[i].name + '»: ' + e.message;
        }
        busy--;
        changed();
      }
    }

    input.addEventListener('change', function () { addFiles(input.files); input.value = ''; });
    drop.addEventListener('dragover', function (e) { e.preventDefault(); drop.classList.add('is-over'); });
    drop.addEventListener('dragleave', function () { drop.classList.remove('is-over'); });
    drop.addEventListener('drop', function (e) {
      e.preventDefault();
      drop.classList.remove('is-over');
      addFiles(e.dataTransfer.files);
    });

    render();
    return {
      node: root,
      value: function () { return paths.slice(); },
      busy: function () { return busy > 0; }
    };
  }

  return { field: field };

})();
