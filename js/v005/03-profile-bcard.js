/* EmploStart v0.05 — Profile 3D Flip Card & Edit Card Shortcut Controller */
(function (global) {
  'use strict';

  function initProfileCard() {
    var card = document.getElementById('profile-bcard');
    var flipBtn = document.getElementById('profile-flip-btn');
    var editBtn = document.getElementById('profile-edit-card-btn');
    if (!card) return;

    function toggleFlip() {
      var flipped = card.classList.toggle('is-flipped');
      card.setAttribute('aria-pressed', String(flipped));
      if (flipBtn) flipBtn.setAttribute('aria-pressed', String(flipped));
      if (navigator.vibrate) navigator.vibrate(10);
    }

    card.addEventListener('click', toggleFlip);
    card.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggleFlip(); }
    });
    if (flipBtn) flipBtn.addEventListener('click', toggleFlip);
    if (editBtn) {
      editBtn.addEventListener('click', function () {
        if (typeof global.openSettingsModal === 'function') global.openSettingsModal('basic', 'business-card');
        else global.location.hash = '#settings-basic-card';
      });
    }
    global.ProfileCard = { toggle: toggleFlip };
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initProfileCard);
  else initProfileCard();
})(window);
