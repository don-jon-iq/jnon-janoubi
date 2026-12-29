/* Settings — store settings (WhatsApp number, currency) */
'use strict';

var Settings = (function () {

  var whatsapp, currency, current = { WHATSAPP_NUMBER: '', CURRENCY: 'د.ع' };

  function error(id, message) { document.getElementById(id + 'Err').textContent = message; }

  function show(data) {
    current = data;
    whatsapp.value = data.WHATSAPP_NUMBER;
    currency.value = data.CURRENCY;
    var link = document.getElementById('testWhatsapp');
    link.hidden = !data.WHATSAPP_NUMBER;
    link.href = 'https://wa.me/' + data.WHATSAPP_NUMBER;
  }

  async function load() {
    try { show(await AdminApi.get('/api/admin/settings')); } catch (e) { AdminUI.toast(e.message, 'error'); }
  }

  /** 07801234567, +964 780…, 00964… -> 9647801234567. Other countries stay as typed. */
  function international(value) {
    var digits = AdminUI.latinDigits(value).replace(/\D/g, '').replace(/^00/, '');
    return digits.replace(/^9640/, '964').replace(/^0?(7\d{9})$/, '964$1');
  }

  async function save(e) {
    e.preventDefault();
    var number = international(whatsapp.value);
    var money = currency.value.trim();
    var numberOk = /^[1-9]\d{9,14}$/.test(number);
    error('setWhatsapp', numberOk ? '' : 'الرقم مو كامل. اكتبه مثل 07801234567');
    error('setCurrency', money ? '' : 'اكتب رمز العملة');
    if (!numberOk || !money) { return; }
    try {
      show(await AdminApi.put('/api/admin/settings', { WHATSAPP_NUMBER: number, CURRENCY: money }));
      AdminUI.toast('انحفظت الإعدادات');
      Products.load(); // prices show the currency
    } catch (err) {
      AdminUI.toast(err.message, 'error');
    }
  }

  function init() {
    whatsapp = document.getElementById('setWhatsapp');
    currency = document.getElementById('setCurrency');
    document.getElementById('settingsForm').addEventListener('submit', save);
  }

  return { init: init, load: load, currency: function () { return current.CURRENCY; } };

})();
