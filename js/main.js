/* =====================================================
   جنون جنوبي — main.js
   Boot: load the catalog from the API, then wire the store.
   ===================================================== */

'use strict';

(function () {

  async function boot() {
    var config;
    try {
      config = await window.loadStoreConfig();
    } catch (e) {
      Catalog.renderError(boot);
      return;
    }
    Catalog.render(config);
    Cart.init(config);

    if (/^\d{10,15}$/.test(config.WHATSAPP_NUMBER)) {
      var link = document.getElementById('footWhatsapp');
      link.href = 'https://wa.me/' + config.WHATSAPP_NUMBER;
      link.hidden = false;
    }
  }

  // The brand film downloads and plays only when it is on screen,
  // and never by itself for people who asked for less motion.
  function initFilm() {
    var film = document.getElementById('film');
    var toggle = document.getElementById('filmToggle');
    var userPaused = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    function play() { film.play().catch(function () { /* autoplay refused: the button stays */ }); }
    film.addEventListener('play', function () { toggle.textContent = 'إيقاف'; });
    film.addEventListener('pause', function () { toggle.textContent = 'تشغيل'; });
    toggle.addEventListener('click', function () {
      userPaused = !film.paused;
      if (film.paused) { play(); } else { film.pause(); }
    });
    new IntersectionObserver(function (entries) {
      if (!entries[0].isIntersecting) { film.pause(); } else if (!userPaused) { play(); }
    }, { threshold: 0.4 }).observe(film);
  }

  Motion.init();
  Dialogs.init();
  Checkout.init();
  initFilm();
  boot();

})();
