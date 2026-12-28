/* EmploStart v0.05 — Isolated In-Memory Live Demo Loader
   NEVER writes to localStorage / emplostart_vault_* keys. */
(function (global) {
  'use strict';

  var DEMO_PROFILE = {
    initials: 'AH',
    name: 'Amina Hassan (Demo)',
    role: 'Junior Growth Marketer · Karachi',
    bio: 'Synthetic demo profile showcasing EmploStart v0.05 without touching local vault storage.',
    band: 'Competitive',
    email: 'demo@emplostart.local',
    linkedin: 'linkedin.com/in/amina-demo',
    portfolio: 'emplostart.vercel.app/demo'
  };

  function setText(id, value) {
    var el = document.getElementById(id);
    if (el) el.textContent = value;
  }

  function startLiveDemo() {
    global.__EMPLOSTART_DEMO_MODE__ = true;
    setText('profile-avatar', DEMO_PROFILE.initials);
    setText('profile-display-name', DEMO_PROFILE.name);
    setText('profile-display-bio', DEMO_PROFILE.bio);
    setText('bcard-band', DEMO_PROFILE.band);
    setText('bcard-name', DEMO_PROFILE.name);
    setText('bcard-role', DEMO_PROFILE.role);
    setText('bcard-email', DEMO_PROFILE.email);
    setText('bcard-linkedin', DEMO_PROFILE.linkedin);
    setText('bcard-portfolio', DEMO_PROFILE.portfolio);

    var splash = document.getElementById('splash-screen');
    if (splash) splash.hidden = true;
    var profile = document.getElementById('profile-view');
    if (profile) profile.hidden = false;
  }

  function initLiveDemoButton() {
    var btn = document.getElementById('splash-live-demo');
    if (btn) btn.addEventListener('click', startLiveDemo);
    global.EmploStartLiveDemo = { start: startLiveDemo };
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initLiveDemoButton);
  else initLiveDemoButton();
})(window);
