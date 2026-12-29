/* =====================================================
   جنون جنوبي — motion.js
   The moving parts of the façade: windows that open as they are
   reached, a piece that flies to the cart, numbers that roll.
   Everything is skipped for people who asked for less motion, and
   nothing on the page needs an animation to be usable.
   ===================================================== */

'use strict';

var Motion = (function () {

  var on = !window.matchMedia('(prefers-reduced-motion: reduce)').matches &&
    'IntersectionObserver' in window && 'animate' in Element.prototype;
  var observer = null;

  function init() {
    if (!on) { return; }
    document.documentElement.classList.add('anim');
    observer = new IntersectionObserver(function (entries) {
      entries.filter(function (e) { return e.isIntersecting; }).forEach(function (entry, i) {
        // Things that arrive together open one after another.
        entry.target.style.setProperty('--wait', i * 140 + 'ms');
        entry.target.classList.add('seen');
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.2 });
    watch(document);

    if (window.matchMedia('(hover: hover)').matches) {
      document.addEventListener('pointermove', lean, { passive: true });
    }
  }

  /** Marks everything with data-enter inside root to play once, when first seen. */
  function watch(root) {
    if (!on) { return; }
    root.querySelectorAll('[data-enter]').forEach(function (node) { observer.observe(node); });
  }

  // ---- The piece leans toward the pointer inside its window ----
  var leaning = null;
  function lean(event) {
    var photo = event.target.closest ? event.target.closest('.card-photo') : null;
    if (leaning && leaning !== photo) {
      leaning.style.removeProperty('--x');
      leaning.style.removeProperty('--y');
    }
    leaning = photo;
    if (!photo) { return; }
    var box = photo.getBoundingClientRect();
    photo.style.setProperty('--x', ((event.clientX - box.left) / box.width - 0.5).toFixed(3));
    photo.style.setProperty('--y', ((event.clientY - box.top) / box.height - 0.5).toFixed(3));
  }

  /** Sends a copy of the piece's picture along an arc to the cart button. */
  function flyToCart(from) {
    var scope = from.closest('.card, .closeup');
    var img = scope && scope.querySelector('.glass img, #closeupImg');
    var bag = document.querySelector('.bag');
    // Inside a dialog the page behind is covered, so there is nowhere to fly to.
    if (!on || !img || !img.src || scope.matches('.closeup')) { return; }

    var a = img.getBoundingClientRect();
    var b = bag.getBoundingClientRect();
    var copy = img.cloneNode();
    copy.className = 'flying' + (img.closest('.is-cutout') ? '' : ' is-photo');
    copy.alt = '';
    copy.style.cssText = 'left:' + a.left + 'px;top:' + a.top + 'px;width:' + a.width + 'px;height:' + a.height + 'px';
    document.body.appendChild(copy);

    var dx = b.left + b.width / 2 - (a.left + a.width / 2);
    var dy = b.top + b.height / 2 - (a.top + a.height / 2);
    copy.animate([
      { transform: 'none', opacity: 1 },
      { transform: 'translate(' + dx * 0.35 + 'px,' + (dy * 0.55 - 60) + 'px) scale(.55) rotate(-10deg)', opacity: 1, offset: 0.5 },
      { transform: 'translate(' + dx + 'px,' + dy + 'px) scale(.06) rotate(14deg)', opacity: 0.6 }
    ], { duration: 750, easing: 'cubic-bezier(.45, .05, .35, 1)' }).finished.then(function () {
      copy.remove();
      play(bag, [{ transform: 'none' }, { transform: 'scale(1.14) rotate(-3deg)' }, { transform: 'scale(.97)' }, { transform: 'none' }], 420);
    }, function () { copy.remove(); });
  }

  function play(node, frames, duration) {
    if (on) { node.animate(frames, { duration: duration, easing: 'ease-out' }); }
  }

  /** A changed digit pops into place. */
  function pop(node) {
    play(node, [{ transform: 'translateY(45%)', opacity: 0 }, { transform: 'translateY(-12%)', opacity: 1 }, { transform: 'none' }], 260);
  }

  function shake(node) {
    play(node, [0, -7, 6, -4, 2, 0].map(function (x) { return { transform: 'translateX(' + x + 'px)' }; }), 380);
  }

  /** Rolls a price from what it last showed to its new value. */
  function rollPrice(node, to) {
    var from = node.rolled === undefined ? to : node.rolled;
    node.rolled = to;
    window.cancelAnimationFrame(node.rolling);
    if (!on || from === to || !node.offsetParent) { node.textContent = Fmt.price(to); return; }
    var start = null;
    node.rolling = window.requestAnimationFrame(function step(now) {
      start = start || now;
      var t = Math.min(1, (now - start) / 450);
      var eased = 1 - Math.pow(1 - t, 3);
      node.textContent = Fmt.price(t === 1 ? to : Math.round((from + (to - from) * eased) / 250) * 250);
      if (t < 1) { node.rolling = window.requestAnimationFrame(step); }
    });
  }

  return { init: init, watch: watch, flyToCart: flyToCart, pop: pop, shake: shake, rollPrice: rollPrice };

})();
