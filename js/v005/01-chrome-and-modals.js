/* EmploStart v0.05 — Sidebar Toggle, Read-Only Status Pill, Stats & Settings Modals */
(function (global) {
  'use strict';

  function setStatusPill(state) {
    var pill = document.getElementById('es-status-pill');
    var label = document.getElementById('es-status-label');
    if (!pill || !label) return;
    var map = { local: 'Local', online: 'Online', syncing: 'Syncing' };
    var key = map[state] ? state : (navigator.onLine ? 'online' : 'local');
    pill.setAttribute('data-status', key);
    label.textContent = map[key];
  }

  function initChromeAndModals() {
    setStatusPill(navigator.onLine ? 'online' : 'local');
    global.addEventListener('online', function () { setStatusPill('online'); });
    global.addEventListener('offline', function () { setStatusPill('local'); });

    var sidebar = document.getElementById('es-sidebar');
    var toggle = document.getElementById('es-sidebar-toggle');
    if (sidebar && toggle) {
      toggle.addEventListener('click', function () {
        var collapsed = sidebar.classList.toggle('is-collapsed');
        toggle.setAttribute('aria-expanded', String(!collapsed));
        var label = collapsed ? 'Expand sidebar' : 'Collapse sidebar';
        toggle.setAttribute('aria-label', label);
        toggle.setAttribute('title', label);
      });
    }

    var statsModal = document.getElementById('stats-window');
    var settingsModal = document.getElementById('settings-modal');
    var openStatsBtn = document.getElementById('es-open-stats');
    var openSettingsBtn = document.getElementById('es-open-settings');

    function openDialog(dlg) {
      if (!dlg) return;
      if (typeof dlg.showModal === 'function') dlg.showModal();
      else dlg.setAttribute('open', '');
    }

    function closeDialog(dlg) {
      if (!dlg) return;
      if (typeof dlg.close === 'function' && dlg.open) dlg.close();
      else dlg.removeAttribute('open');
    }

    if (openStatsBtn) openStatsBtn.addEventListener('click', function () { openDialog(statsModal); });
    if (openSettingsBtn) openSettingsBtn.addEventListener('click', function () { openSettingsModal('basic'); });

    document.querySelectorAll('[data-close-modal]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        closeDialog(document.getElementById(btn.getAttribute('data-close-modal')));
      });
    });

    var tabBasic = document.getElementById('tab-basic');
    var tabAdv = document.getElementById('tab-advanced');
    var panelBasic = document.getElementById('panel-basic');
    var panelAdv = document.getElementById('panel-advanced');

    function selectSettingsTab(tabName) {
      var isAdv = tabName === 'advanced';
      if (tabBasic) { tabBasic.classList.toggle('is-active', !isAdv); tabBasic.setAttribute('aria-selected', String(!isAdv)); }
      if (tabAdv) { tabAdv.classList.toggle('is-active', isAdv); tabAdv.setAttribute('aria-selected', String(isAdv)); }
      if (panelBasic) panelBasic.hidden = isAdv;
      if (panelAdv) panelAdv.hidden = !isAdv;
    }

    if (tabBasic) tabBasic.addEventListener('click', function () { selectSettingsTab('basic'); });
    if (tabAdv) tabAdv.addEventListener('click', function () { selectSettingsTab('advanced'); });

    function openSettingsModal(tabName, section) {
      selectSettingsTab(tabName || 'basic');
      openDialog(settingsModal);
      if (section === 'business-card') {
        var el = document.getElementById('settings-business-card');
        if (el && typeof el.scrollIntoView === 'function') el.scrollIntoView({ behavior: 'smooth' });
      }
    }

    var themeSelect = document.getElementById('set-theme-mode');
    var glassToggle = document.getElementById('set-glass-toggle');
    if (themeSelect) {
      themeSelect.addEventListener('change', function () {
        document.documentElement.dataset.theme = themeSelect.value;
      });
    }
    if (glassToggle) {
      glassToggle.addEventListener('change', function () {
        document.documentElement.dataset.glass = glassToggle.checked ? 'on' : 'off';
      });
    }

    var saveCardBtn = document.getElementById('set-card-save');
    if (saveCardBtn) {
      saveCardBtn.addEventListener('click', function () {
        var pairs = [
          ['set-card-name', ['profile-display-name', 'bcard-name']],
          ['set-card-role', ['bcard-role']],
          ['set-card-bio', ['profile-display-bio']],
          ['set-card-email', ['bcard-email']],
          ['set-card-linkedin', ['bcard-linkedin']],
          ['set-card-portfolio', ['bcard-portfolio']]
        ];
        pairs.forEach(function (pair) {
          var inputEl = document.getElementById(pair[0]);
          if (!inputEl || !inputEl.value.trim()) return;
          var val = inputEl.value.trim();
          pair[1].forEach(function (targetId) {
            var t = document.getElementById(targetId);
            if (t) t.textContent = val;
          });
        });
        closeDialog(settingsModal);
      });
    }

    global.openSettingsModal = openSettingsModal;
    global.openStatsWindow = function () { openDialog(statsModal); };
    global.setEmploStatus = setStatusPill;
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initChromeAndModals);
  else initChromeAndModals();
})(window);
