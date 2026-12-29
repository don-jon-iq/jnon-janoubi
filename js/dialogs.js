/* =====================================================
   جنون جنوبي — dialogs.js
   Native <dialog>s that also close with the phone's Back button,
   so Back never throws the customer out of the store mid-order.
   ===================================================== */

'use strict';

var Dialogs = (function () {

  function open(dialog) {
    if (dialog.open) { return; }
    dialog.showModal();
    window.history.pushState({ dialog: dialog.id }, '');
  }

  function init() {
    // A reload while a dialog was open leaves its history state behind.
    if (window.history.state && window.history.state.dialog) {
      window.history.replaceState(null, '');
    }

    document.querySelectorAll('dialog').forEach(function (dialog) {
      dialog.addEventListener('close', function () {
        if (window.history.state && window.history.state.dialog === dialog.id) { window.history.back(); }
      });
      dialog.addEventListener('click', function (event) {
        // A click on the dialog element itself is a click on the backdrop.
        if (event.target === dialog || event.target.closest('[data-close]')) { dialog.close(); }
      });
    });

    window.addEventListener('popstate', function () {
      document.querySelectorAll('dialog[open]').forEach(function (dialog) { dialog.close(); });
    });
  }

  return { init: init, open: open };

})();
