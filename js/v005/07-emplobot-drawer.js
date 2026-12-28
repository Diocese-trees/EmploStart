/* Emplobot v0.05 — Floating Drawer Toggle & Accessibility Controller */
(function (global) {
  'use strict';

  function initEmplobotDrawer() {
    var launcher = document.getElementById('emplobot-launcher');
    var drawer = document.getElementById('emplobot-drawer');
    var backdrop = document.getElementById('emplobot-backdrop');
    var closeBtn = document.getElementById('emplobot-close');
    var form = document.getElementById('emplobot-form');
    var input = document.getElementById('emplobot-input');
    var messages = document.getElementById('emplobot-messages');
    if (!launcher || !drawer || !closeBtn) return;

    var lastFocusedEl = null;
    function isOpen() { return !drawer.hidden; }

    function openDrawer() {
      if (isOpen()) return;
      lastFocusedEl = document.activeElement;
      drawer.hidden = false;
      if (backdrop) backdrop.hidden = false;
      launcher.setAttribute('aria-expanded', 'true');
      requestAnimationFrame(function () {
        drawer.classList.add('is-open');
        if (backdrop) backdrop.classList.add('is-open');
        if (input) input.focus();
      });
    }

    function closeDrawer() {
      if (!isOpen()) return;
      drawer.classList.remove('is-open');
      if (backdrop) backdrop.classList.remove('is-open');
      launcher.setAttribute('aria-expanded', 'false');
      var finalize = function () {
        drawer.hidden = true;
        if (backdrop) backdrop.hidden = true;
        if (lastFocusedEl && typeof lastFocusedEl.focus === 'function') lastFocusedEl.focus();
        else launcher.focus();
      };
      var reduced = global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (reduced) finalize(); else global.setTimeout(finalize, 200);
    }

    launcher.addEventListener('click', function () { if (isOpen()) closeDrawer(); else openDrawer(); });
    closeBtn.addEventListener('click', closeDrawer);
    if (backdrop) backdrop.addEventListener('click', closeDrawer);
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && isOpen()) { e.preventDefault(); closeDrawer(); } });

    if (input && form) {
      input.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); if (input.value.trim()) form.requestSubmit(); }
      });
    }

    if (form && input && messages) {
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        var text = input.value.trim();
        if (!text) return;
        var userBubble = document.createElement('div');
        userBubble.className = 'emplobot-msg emplobot-msg--user';
        userBubble.textContent = text;
        messages.appendChild(userBubble);
        messages.scrollTop = messages.scrollHeight;
        input.value = '';

        if (global.EmplobotOffline && typeof global.EmplobotOffline.ask === 'function') {
          global.EmplobotOffline.ask(text, messages, {
            onPrompt: function (nextQuery) { input.value = nextQuery; form.requestSubmit(); },
            onNavigate: function (target) {
              closeDrawer();
              if (target === '#stats-window' && typeof global.openStatsWindow === 'function') global.openStatsWindow();
              else if (target === '#settings-advanced' && typeof global.openSettingsModal === 'function') global.openSettingsModal('advanced');
              else global.location.hash = target;
            }
          });
        }
      });
    }

    global.EmplobotDrawer = { open: openDrawer, close: closeDrawer, isOpen: isOpen };
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initEmplobotDrawer);
  else initEmplobotDrawer();
})(window);
