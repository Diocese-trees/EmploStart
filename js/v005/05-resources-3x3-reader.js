/* EmploStart v0.05 — 3x3 Resources Book-Opening Dialog Controller */
(function (global) {
  'use strict';

  function initResourcesReader() {
    var dialog = document.getElementById('res-reader');
    if (!dialog) return;

    var titleEl = document.getElementById('res-reader-title');
    var downloadEl = document.getElementById('res-reader-download');
    var tldrBtn = document.getElementById('res-reader-tldr-toggle');
    var tldrEl = document.getElementById('res-reader-tldr');
    var bodyEl = document.getElementById('res-reader-body');
    var closeBtn = document.getElementById('res-reader-close');
    var books = document.querySelectorAll('.res-book');
    var activeBook = null;
    var reducedMotion = global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches;

    function openBook(book) {
      activeBook = book;
      var title = book.getAttribute('data-title') || 'Resource';
      var tldr = book.getAttribute('data-tldr') || 'No TL;DR provided.';
      var href = book.getAttribute('data-download') || '#';
      if (titleEl) titleEl.textContent = title;
      if (tldrEl) { tldrEl.textContent = tldr; tldrEl.hidden = true; }
      if (tldrBtn) tldrBtn.setAttribute('aria-expanded', 'false');
      if (downloadEl) downloadEl.setAttribute('href', href);
      if (bodyEl) bodyEl.textContent = 'Full preview loaded locally for "' + title + '".';

      book.classList.add('is-opening');
      var show = function () {
        if (typeof dialog.showModal === 'function') dialog.showModal();
        else dialog.setAttribute('open', '');
        requestAnimationFrame(function () { dialog.classList.add('is-open'); });
      };
      if (reducedMotion) show(); else global.setTimeout(show, 220);
    }

    function closeReader() {
      dialog.classList.remove('is-open');
      var finish = function () {
        if (typeof dialog.close === 'function' && dialog.open) dialog.close();
        else dialog.removeAttribute('open');
        if (activeBook) { activeBook.classList.remove('is-opening'); activeBook.focus(); activeBook = null; }
      };
      if (reducedMotion) finish(); else global.setTimeout(finish, 180);
    }

    books.forEach(function (book) { book.addEventListener('click', function () { openBook(book); }); });
    if (closeBtn) closeBtn.addEventListener('click', closeReader);
    if (tldrBtn && tldrEl) {
      tldrBtn.addEventListener('click', function () {
        var expanded = tldrBtn.getAttribute('aria-expanded') === 'true';
        tldrBtn.setAttribute('aria-expanded', String(!expanded));
        tldrEl.hidden = expanded;
      });
    }
    dialog.addEventListener('click', function (e) { if (e.target === dialog) closeReader(); });
    dialog.addEventListener('cancel', function (e) { e.preventDefault(); closeReader(); });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initResourcesReader);
  else initResourcesReader();
})(window);
