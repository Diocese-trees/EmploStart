/* EmploStart v0.05 — 4-Card Vertical 3D Videos Swiper Controller */
(function (global) {
  'use strict';

  function initVideoDeck(deckEl) {
    if (!deckEl) return;
    var cards = Array.prototype.slice.call(deckEl.querySelectorAll('.vdeck-card'));
    var count = cards.length;
    if (count === 0) return;

    var active = 0;
    var dragStartX = null;
    var dragDeltaX = 0;
    var wheelLock = false;
    var reducedMotion = global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches;

    function clampIndex(idx) { return idx < 0 ? 0 : (idx >= count ? count - 1 : idx); }

    function render(extraShiftPx) {
      var shiftFactor = (extraShiftPx || 0) / 180;
      for (var i = 0; i < count; i++) {
        var card = cards[i];
        var offset = i - active + shiftFactor;
        var absOffset = Math.abs(offset);
        var tx = offset * 115;
        var tz = reducedMotion ? 0 : -absOffset * 90;
        var ry = reducedMotion ? 0 : Math.max(-32, Math.min(32, -offset * 22));
        var scale = Math.max(0.82, 1 - absOffset * 0.08);
        var opacity = absOffset > 2.4 ? 0 : Math.max(0.35, 1 - absOffset * 0.28);

        card.style.transform = 'translate3d(' + tx.toFixed(1) + 'px, 0, ' + tz.toFixed(1) + 'px) rotateY(' + ry.toFixed(1) + 'deg) scale(' + scale.toFixed(3) + ')';
        card.style.opacity = opacity.toFixed(2);
        card.style.zIndex = String(10 - Math.round(absOffset * 2));
        var isActive = i === active;
        card.classList.toggle('is-active', isActive);
        card.setAttribute('aria-current', isActive ? 'true' : 'false');
      }
    }

    function goTo(index) { active = clampIndex(index); render(0); }

    deckEl.addEventListener('pointerdown', function (e) {
      dragStartX = e.clientX; dragDeltaX = 0;
      deckEl.classList.add('is-dragging');
      if (deckEl.setPointerCapture) deckEl.setPointerCapture(e.pointerId);
    });
    deckEl.addEventListener('pointermove', function (e) {
      if (dragStartX === null) return;
      dragDeltaX = e.clientX - dragStartX;
      render(dragDeltaX);
    });
    function endDrag() {
      if (dragStartX === null) return;
      deckEl.classList.remove('is-dragging');
      if (dragDeltaX < -45) goTo(active + 1);
      else if (dragDeltaX > 45) goTo(active - 1);
      else render(0);
      dragStartX = null; dragDeltaX = 0;
    }
    deckEl.addEventListener('pointerup', endDrag);
    deckEl.addEventListener('pointercancel', endDrag);

    cards.forEach(function (card, idx) {
      card.addEventListener('click', function () {
        if (Math.abs(dragDeltaX) > 8) return;
        if (idx !== active) goTo(idx);
      });
    });

    deckEl.addEventListener('wheel', function (e) {
      var delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      if (Math.abs(delta) < 12) return;
      e.preventDefault();
      if (wheelLock) return;
      wheelLock = true;
      goTo(delta > 0 ? active + 1 : active - 1);
      global.setTimeout(function () { wheelLock = false; }, 320);
    }, { passive: false });

    deckEl.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') { e.preventDefault(); goTo(active + 1); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); goTo(active - 1); }
    });

    render(0);
    return { goTo: goTo };
  }

  global.initVideoDeck = initVideoDeck;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { initVideoDeck(document.querySelector('.vdeck')); });
  else initVideoDeck(document.querySelector('.vdeck'));
})(window);
