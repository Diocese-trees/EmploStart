/*
 * EmploStart App Shell:
 * - Skippable Guided Tour with visual cursor + Next / Skip buttons
 * - Mandatory Survey Gate (cannot skip survey before unlocking Main UI)
 * - Dedicated Settings Tab (AI toggle, Theme/AMOLED dropdown, Custom Version Tuning, LLM API Guide, Storage Permission)
 * - PWA Install handler (beforeinstallprompt)
 * - Emplobot Alpha ("Your Helping Hand") covering job history, outreach, platforms, job boards & follow-up questions
 * - Greyed-out Topic Main Bars + Episode Thumbnails for Videos
 * - Native in-browser Resources reader (Guides, FAQ, Playbooks, Outreach Do's & Don'ts) with Download option
 * - Simplified one-word EMPLOWISE + START acronym pills
 */
(function (root) {
  'use strict';

  var TOUR_DONE_KEY = 'emplostart:tour_done:v1';
  var SURVEY_DONE_KEY = 'emplostart:survey_done:v1';
  var STORAGE_PERM_KEY = 'emplostart:storage_perm:v1';
  var TUNE_KEY = 'emplostart:custom_tune:v1';

  var TOUR_STEPS = [
    {
      title: '1. Quick Mandatory Survey',
      body: 'Start by picking your lane and dropping a CV, CSV, or LinkedIn PDF (or answering the quick check) so EmploStart tailors your workspace.',
      target: '#view-survey'
    },
    {
      title: '2. Your Profile & Model Context',
      body: 'View verified career evidence, run ATS or Master CV checks, and delete stored context anytime on command.',
      target: '#mode-badge'
    },
    {
      title: '3. Helping Hand (Emplobot Alpha)',
      body: 'Chat with Emplobot about job history, outreach tactics, job boards, and career pivots, with optional Gemini/Groq/Ollama.',
      target: '.bottom-nav [data-step="chat"]'
    },
    {
      title: '4. Settings, AMOLED & Install',
      body: 'Switch Light / Obsidian / True AMOLED via dropdown, connect your own free LLM API key, and install EmploStart on your device.',
      target: '.bottom-nav [data-step="settings"]'
    }
  ];

  var VIDEO_TOPICS = [
    {
      topic: '01 · Mindset, Resilience & Planning',
      episodes: [
        { title: 'Resetting After Rejections', duration: '03:10', tag: 'LOCKED IP' },
        { title: 'Weekly Career Planning Loop', duration: '02:45', tag: 'LOCKED IP' }
      ]
    },
    {
      topic: '02 · Job Boards, Outreach & AI Agents',
      episodes: [
        { title: 'Using AI Agents Without Robotic Copy', duration: '03:40', tag: 'LOCKED IP' },
        { title: 'Cold Outreach Across LinkedIn & Email', duration: '03:15', tag: 'LOCKED IP' }
      ]
    },
    {
      topic: '03 · Resumes, Cover Letters & LinkedIn',
      episodes: [
        { title: 'Single-Column ATS Proof Formatting', duration: '02:55', tag: 'LOCKED IP' },
        { title: 'Turning LinkedIn PDF Into Recruiter Signal', duration: '03:20', tag: 'LOCKED IP' }
      ]
    },
    {
      topic: '04 · Profile Upskill & Career Pivot',
      episodes: [
        { title: 'Framing Transferable Experience', duration: '03:05', tag: 'LOCKED IP' },
        { title: '90-Day Upskill Sprint', duration: '02:50', tag: 'LOCKED IP' }
      ]
    }
  ];

  var NATIVE_RESOURCES = [
    {
      id: 'res-guide',
      category: 'Guide',
      title: 'EmploStart Pilot v1 Complete Guide',
      credit: 'Source Credit: EmploStart User Manual (PDF)',
      downloadUrl: 'docs/EmploStart-User-Manual.pdf',
      body: '1. Upload a DOCX/PDF CV, CSV portfolio, or official LinkedIn "Save to PDF" file locally.\n2. Review extracted evidence inside Your Profile.\n3. Run ATS Analyzer, Master CV, LinkedIn SMO, and Content Pillars without fabricating metrics.\n4. Enable AI in Settings only if you want optional Gemini, Groq, OpenRouter, or local Ollama phrasing.'
    },
    {
      id: 'res-dos-donts',
      category: "Do's & Don'ts",
      title: 'Outreach & LinkedIn Do\'s and Don\'ts',
      credit: 'Source Credit: EmploStart Playbook & Outreach Guide',
      downloadUrl: 'docs/EmploStart-User-Manual.pdf',
      body: 'DO: Cite one specific problem from the hiring team, link 1-2 verifiable portfolio proofs, and keep outreach under 90 words.\nDO: Export your official LinkedIn PDF to audit Headline, About, and Top Skills.\nDON\'T: Send automated copy-paste pitches, invent percentages, or use multi-column graphic CVs that break ATS parsers.'
    },
    {
      id: 'res-outreach',
      category: 'Playbook',
      title: 'Platforms, Job Boards & Outreach Tactics',
      credit: 'Source Credit: Emplowise Strategy Notes',
      downloadUrl: 'docs/EmploStart-User-Manual.pdf',
      body: 'Job Boards: Target role-specific boards (LinkedIn Jobs, Wellfound, RemoteOK, local Rozee/Mustakbil) using exact JD skill phrases.\nOutreach Loop: Follow up once after 5 business days with a concise proof snippet or 30-60-90 day note rather than "just checking in".'
    },
    {
      id: 'res-faq',
      category: 'FAQ',
      title: 'Privacy, Memory Warning & LLM Keys FAQ',
      credit: 'Source Credit: EmploStart Privacy Policy',
      downloadUrl: 'docs/EmploStart-User-Manual.pdf',
      body: 'Q: Where are my files stored? A: Uploaded files stay in browser memory and encrypted local storage only if you grant permission.\nQ: How do I add Gemini or another LLM? A: Open Settings, toggle AI On, pick your provider, and paste your free key into sessionStorage.'
    }
  ];

  var ACRONYM_SIMPLE = {
    emplowise: [
      { letter: 'E', word: 'Evidence', desc: 'Career inventory from verified work' },
      { letter: 'M', word: 'Market', desc: 'Fair-wage value assessment' },
      { letter: 'P', word: 'Positioning', desc: 'Target role and JD decoder' },
      { letter: 'L', word: 'LinkedIn', desc: 'Profile SMO from your PDF' },
      { letter: 'O', word: 'Optimization', desc: 'Human and ATS resume strategy' },
      { letter: 'W', word: 'Workproof', desc: 'Portfolio case studies' },
      { letter: 'I', word: 'Instant', desc: 'Parser-safe ATS export' },
      { letter: 'S', word: 'Strategic', desc: 'Outreach, referrals and letters' },
      { letter: 'E', word: 'Errors', desc: 'Rejection and gap diagnostics' }
    ],
    start: [
      { letter: 'S', word: 'Structured', desc: 'Interview claim defensibility' },
      { letter: 'T', word: 'Take-home', desc: 'Case and 30-60-90 day pitch' },
      { letter: 'A', word: 'Ask', desc: 'Fair-wage offer negotiation' },
      { letter: 'R', word: 'Reskilling', desc: 'Credentials and scholarship ROI' },
      { letter: 'T', word: 'Trajectory', desc: 'Career pivot and next lane' }
    ]
  };

  function safeRun(label, fn) {
    try {
      return fn();
    } catch (err) {
      if (typeof console !== 'undefined' && console.warn) {
        console.warn('[EmploStart isolated error in ' + label + ']', err);
      }
      return undefined;
    }
  }

  function hasSurveyCompleted() {
    try {
      return localStorage.getItem(SURVEY_DONE_KEY) === '1';
    } catch (_e) {
      return false;
    }
  }

  function completeSurvey() {
    try { localStorage.setItem(SURVEY_DONE_KEY, '1'); } catch (_e) {}
    updateSurveyGateUI();
    switchToView('profile');
  }

  function switchToView(viewName) {
    if (typeof document === 'undefined') return;
    var views = document.querySelectorAll('main > .view');
    views.forEach(function (v) {
      var target = v.getAttribute('data-view');
      var show = target === viewName;
      v.style.display = '';
      v.hidden = !show;
    });
    var tabs = document.querySelectorAll('.bottom-nav .bottom-tab');
    tabs.forEach(function (t) {
      var step = t.getAttribute('data-step');
      var on = step === viewName || (viewName === 'tools' && step === 'profile');
      t.classList.toggle('is-active', on);
      if (on) t.setAttribute('aria-current', 'step');
      else t.removeAttribute('aria-current');
    });
    if (typeof window !== 'undefined' && typeof window.scrollTo === 'function') {
      window.scrollTo({ top: 0, behavior: 'instant' });
    }
    if ((viewName === 'profile' || viewName === 'tools' || viewName === 'survey') &&
        root.EmploStartApp && typeof root.EmploStartApp.refreshDash === 'function') {
      root.EmploStartApp.refreshDash();
    }
  }

  function updateSurveyGateUI() {
    if (typeof document === 'undefined') return;
    var tabs = document.querySelectorAll('.bottom-nav .bottom-tab');
    tabs.forEach(function (t) {
      t.setAttribute('aria-disabled', 'false');
      t.classList.remove('is-locked');
    });
  }

  function applyThemeSelection(choice) {
    if (typeof document === 'undefined') return;
    var rootEl = document.documentElement;
    if (choice === 'amoled') {
      rootEl.setAttribute('data-theme', 'dark');
      rootEl.setAttribute('data-amoled', '1');
      try { localStorage.setItem('emplowise:theme', 'dark'); localStorage.setItem('emplowise:amoled', '1'); } catch (_e) {}
    } else if (choice === 'dark') {
      rootEl.setAttribute('data-theme', 'dark');
      rootEl.removeAttribute('data-amoled');
      try { localStorage.setItem('emplowise:theme', 'dark'); localStorage.removeItem('emplowise:amoled'); } catch (_e2) {}
    } else {
      rootEl.setAttribute('data-theme', 'light');
      rootEl.removeAttribute('data-amoled');
      try { localStorage.setItem('emplowise:theme', 'light'); localStorage.removeItem('emplowise:amoled'); } catch (_e3) {}
    }
  }

  function answerEmplobotAlpha(query, maxLines) {
    var q = String(query || '').toLowerCase();
    var reply;
    if (root.EmploStartCoach && typeof root.EmploStartCoach.answer === 'function') {
      var coachRes = root.EmploStartCoach.answer(String(query || ''), { persona: '' });
      if (coachRes && coachRes.reply) {
        reply = String(coachRes.reply);
      }
    }
    if (!reply && /job history|resume|cv|experience/.test(q)) {
      reply = 'Emplobot Alpha: Upload your DOCX or PDF CV in Your Profile so we can map your job history into verifiable bullets. Which past role felt most under-valued?';
    } else if (/outreach|cold|email|referral|dm/.test(q)) {
      reply = 'Emplobot Alpha: Keep outreach under 90 words targeting one problem plus one proof link, then follow up on Day 5. Which platform are you prioritizing for outreach?';
    } else if (/platform|job board|linkedin|indeed|wellfound/.test(q)) {
      reply = 'Emplobot Alpha: Focus on two active boards (LinkedIn Jobs + one niche board for your domain) and match exact JD keywords. Which target role are you applying for?';
    } else if (/plan|pivot|career|roadmap/.test(q)) {
      reply = 'Emplobot Alpha: Start with Evidence (audit your wins), Positioning (match target JD), and Strategic outreach. What timeline are you planning your move within?';
    } else {
      reply = 'Emplobot Alpha: That goes beyond my offline notes, so let us narrow it together. Are you looking to fix your job history framing, outreach tactics, or job board targeting?';
    }
    var limit = Math.max(2, Math.min(4, Number(maxLines) || 3));
    if (limit === 2) {
      var parts = reply.split(/(?<=\.)\s+/);
      if (parts.length > 2) return parts.slice(0, 2).join(' ');
    }
    return reply;
  }

  function initTour() {
    if (typeof document === 'undefined') return;
    var overlay = document.getElementById('tour-overlay');
    var titleEl = document.getElementById('tour-title');
    var bodyEl = document.getElementById('tour-body');
    var nextBtn = document.getElementById('tour-next');
    var skipBtn = document.getElementById('tour-skip');
    var cursorEl = document.getElementById('tour-cursor');
    if (!overlay || !titleEl || !bodyEl || !nextBtn || !skipBtn) return;

    var idx = 0;

    function closeTour() {
      overlay.hidden = true;
      if (cursorEl) cursorEl.hidden = true;
      try { localStorage.setItem(TOUR_DONE_KEY, '1'); } catch (_e) {}
    }

    function openTour() {
      idx = 0;
      if (cursorEl) cursorEl.hidden = false;
      overlay.hidden = false;
      renderStep();
    }

    function renderStep() {
      var step = TOUR_STEPS[idx];
      if (!step) {
        closeTour();
        return;
      }
      titleEl.textContent = step.title;
      bodyEl.textContent = step.body;
      nextBtn.textContent = idx === TOUR_STEPS.length - 1 ? 'Start Survey' : 'Next';
      var targetEl = document.querySelector(step.target);
      if (cursorEl && targetEl) {
        var rect = targetEl.getBoundingClientRect();
        cursorEl.style.left = Math.max(12, Math.min(window.innerWidth - 40, rect.left + rect.width / 2)) + 'px';
        cursorEl.style.top = Math.max(12, Math.min(window.innerHeight - 40, rect.top + rect.height / 2)) + 'px';
      }
    }

    nextBtn.addEventListener('click', function () {
      idx++;
      renderStep();
    });
    skipBtn.addEventListener('click', closeTour);

    var replayBtn = document.getElementById('settings-replay-tour');
    if (replayBtn) {
      replayBtn.addEventListener('click', openTour);
    }

    var surveyTourBtn = document.getElementById('survey-start-tour');
    if (surveyTourBtn) {
      surveyTourBtn.addEventListener('click', openTour);
    }

    // Keep first arrival 100% unblocked; users launch the tour via Guided Tour or Settings -> Replay Tour.
    maybeStartTourFn = function () {};
  }

  function renderAcronymSimple() {
    if (typeof document === 'undefined') return;
    var host = document.getElementById('simple-acronym-grid');
    if (!host) return;
    while (host.firstChild) host.removeChild(host.firstChild);

    ['emplowise', 'start'].forEach(function (group) {
      var col = document.createElement('div');
      col.className = 'card-soft acronym-col';
      var h3 = document.createElement('h3');
      h3.textContent = group.toUpperCase();
      col.appendChild(h3);

      ACRONYM_SIMPLE[group].forEach(function (item) {
        var row = document.createElement('div');
        row.className = 'acronym-row';
        var b = document.createElement('strong');
        b.textContent = item.letter + ' · ' + item.word;
        var span = document.createElement('span');
        span.textContent = ' — '.replace('—', ': ') + item.desc;
        row.appendChild(b);
        row.appendChild(span);
        col.appendChild(row);
      });
      host.appendChild(col);
    });
  }

  function renderGreyedVideos() {
    if (typeof document === 'undefined') return;
    var grid = document.getElementById('videos-grid');
    if (!grid) return;
    while (grid.firstChild) grid.removeChild(grid.firstChild);

    VIDEO_TOPICS.forEach(function (sec) {
      var bar = document.createElement('section');
      bar.className = 'video-topic-bar is-greyed';

      var head = document.createElement('div');
      head.className = 'video-topic-head';
      var h3 = document.createElement('h3');
      h3.textContent = sec.topic;
      var badge = document.createElement('span');
      badge.className = 'tbd-badge';
      badge.textContent = 'LOCKED IP · SOON';
      head.appendChild(h3);
      head.appendChild(badge);
      bar.appendChild(head);

      var epRow = document.createElement('div');
      epRow.className = 'video-episodes-row';
      sec.episodes.forEach(function (ep) {
        var card = document.createElement('article');
        card.className = 'video-ep-card';
        var thumb = document.createElement('div');
        thumb.className = 'video-thumb';
        thumb.textContent = ep.tag + ' · ' + ep.duration;
        var title = document.createElement('p');
        title.textContent = ep.title;
        card.appendChild(thumb);
        card.appendChild(title);
        epRow.appendChild(card);
      });
      bar.appendChild(epRow);
      grid.appendChild(bar);
    });
  }

  function renderNativeResources() {
    if (typeof document === 'undefined') return;
    var listHost = document.getElementById('res-native-list');
    var viewer = document.getElementById('res-native-viewer');
    if (!listHost || !viewer) return;

    function openDoc(item) {
      while (viewer.firstChild) viewer.removeChild(viewer.firstChild);
      var h3 = document.createElement('h3');
      h3.textContent = item.title;
      var credit = document.createElement('p');
      credit.className = 'panel-note';
      credit.textContent = item.credit;
      var body = document.createElement('pre');
      body.className = 'workbench-output';
      body.textContent = item.body;
      var dl = document.createElement('a');
      dl.className = 'btn btn--teal btn--sm';
      dl.href = item.downloadUrl;
      dl.setAttribute('download', '');
      dl.textContent = 'Download PDF';
      viewer.appendChild(h3);
      viewer.appendChild(credit);
      viewer.appendChild(body);
      viewer.appendChild(dl);
    }

    while (listHost.firstChild) listHost.removeChild(listHost.firstChild);
    NATIVE_RESOURCES.forEach(function (item, idx) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = idx === 0 ? 'chip is-active' : 'chip';
      btn.textContent = item.category + ': ' + item.title;
      btn.addEventListener('click', function () {
        listHost.querySelectorAll('.chip').forEach(function (c) { c.classList.remove('is-active'); });
        btn.classList.add('is-active');
        openDoc(item);
      });
      listHost.appendChild(btn);
    });
    openDoc(NATIVE_RESOURCES[0]);
  }

  function bindShell() {
    if (typeof document === 'undefined') return;

    safeRun('updateSurveyGateUI', updateSurveyGateUI);
    safeRun('initTour', initTour);
    safeRun('renderAcronymSimple', renderAcronymSimple);
    safeRun('renderGreyedVideos', renderGreyedVideos);
    safeRun('renderNativeResources', renderNativeResources);

    var surveySubmitBtn = document.getElementById('survey-complete-btn');
    if (surveySubmitBtn) {
      surveySubmitBtn.addEventListener('click', function () {
        completeSurvey();
      });
    }

    var DIRECT_VIEWS = ['survey', 'profile', 'tools', 'resources', 'videos', 'chat', 'settings', 'contact', 'help', 'beta'];

    document.addEventListener('click', function (ev) {
      var el = ev.target && ev.target.closest ? ev.target.closest('.bottom-nav .bottom-tab, [data-nav]') : null;
      if (!el) return;
      var raw = el.getAttribute('data-step') || el.getAttribute('data-nav');
      if (!raw || raw === 'status') return;
      var step = raw.indexOf('page:') === 0 ? raw.slice(5) : raw;
      if (DIRECT_VIEWS.indexOf(step) !== -1) {
        ev.preventDefault();
        switchToView(step);
      }
    }, true);

    // Settings Tab Controls
    var themeSel = document.getElementById('settings-theme-select');
    if (themeSel) {
      themeSel.addEventListener('change', function () {
        applyThemeSelection(themeSel.value);
      });
    }

    var permChk = document.getElementById('settings-storage-perm');
    if (permChk) {
      try { permChk.checked = localStorage.getItem(STORAGE_PERM_KEY) === '1'; } catch (_e) {}
      permChk.addEventListener('change', function () {
        try { localStorage.setItem(STORAGE_PERM_KEY, permChk.checked ? '1' : '0'); } catch (_e2) {}
      });
    }

    var aiPowerBtn = document.getElementById('settings-ai-power-btn');
    function paintAiPowerBtn(on) {
      if (!aiPowerBtn) return;
      aiPowerBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
      aiPowerBtn.classList.toggle('btn--teal', on);
      aiPowerBtn.classList.toggle('btn--ghost', !on);
      aiPowerBtn.textContent = on ? 'AI Mode: On (Server Gemini)' : 'AI Mode: Off (Local Only)';
    }
    if (aiPowerBtn) {
      var initialAiOn = false;
      try { initialAiOn = localStorage.getItem('emplostart:ai_opt_in:v1') === '1'; } catch (_eAi) {}
      paintAiPowerBtn(initialAiOn);
      aiPowerBtn.addEventListener('click', function () {
        var nextOn = aiPowerBtn.getAttribute('aria-pressed') !== 'true';
        try {
          localStorage.setItem('emplostart:allow_server_key:v1', nextOn ? '1' : '0');
          localStorage.setItem('emplostart:ai_opt_in:v1', nextOn ? '1' : '0');
        } catch (_e4) {}
        paintAiPowerBtn(nextOn);
        var st = document.getElementById('settings-tune-status');
        if (st) st.textContent = nextOn ? 'AI Mode turned On (using site server key).' : 'AI Mode turned Off (100% local deterministic mode).';
      });
    }

    var tuneSave = document.getElementById('settings-save-tune');
    if (tuneSave) {
      tuneSave.addEventListener('click', function () {
        var lines = document.getElementById('settings-reply-lines');
        var tone = document.getElementById('settings-tone');
        var status = document.getElementById('settings-tune-status');
        try {
          localStorage.setItem(TUNE_KEY, JSON.stringify({
            lines: lines ? lines.value : '3',
            tone: tone ? tone.value : 'direct'
          }));
        } catch (_e3) {}
        if (status) status.textContent = 'Custom version tuning saved locally.';
      });
    }

    // PWA Install prompt
    var deferredPrompt = null;
    var installBtn = document.getElementById('install-app-btn');
    var installSettingsBtn = document.getElementById('settings-install-btn');
    root.addEventListener('beforeinstallprompt', function (e) {
      e.preventDefault();
      deferredPrompt = e;
      if (installBtn) installBtn.hidden = false;
    });
    function triggerInstall() {
      if (deferredPrompt && typeof deferredPrompt.prompt === 'function') {
        deferredPrompt.prompt();
        deferredPrompt = null;
      } else {
        var st = document.getElementById('settings-tune-status');
        if (st) st.textContent = 'Use your browser menu ("Install App" or "Add to Home Screen") to install offline.';
        switchToView('settings');
      }
    }
    if (installBtn) installBtn.addEventListener('click', triggerInstall);
    if (installSettingsBtn) installSettingsBtn.addEventListener('click', triggerInstall);

    // Emplobot Alpha Chat inside Helping Hand tab
    var chatForm = document.getElementById('chat-tbd-form');
    var chatInput = document.getElementById('chat-tbd-input');
    var chatFeed = document.getElementById('chat-tbd-feed');
    if (chatForm && chatInput && chatFeed) {
      chatForm.addEventListener('submit', async function (ev) {
        ev.preventDefault();
        var msg = chatInput.value.trim();
        if (!msg) return;
        chatInput.value = '';

        var uDiv = document.createElement('div');
        uDiv.className = 'chat-msg';
        var uP = document.createElement('p');
        uP.textContent = 'You: ' + msg;
        uDiv.appendChild(uP);
        chatFeed.appendChild(uDiv);

        var aiOn = false;
        try { aiOn = localStorage.getItem('emplostart:ai_opt_in:v1') === '1'; } catch (_eAiRead) {}
        var linesEl = document.getElementById('settings-reply-lines');
        var replyText = answerEmplobotAlpha(msg, linesEl ? linesEl.value : 3);
        if (aiOn && root.EmploStartAiRouter && typeof root.EmploStartAiRouter.converse === 'function') {
          var aiRes = await root.EmploStartAiRouter.converse({
            message: msg,
            aiEnabled: true,
            redactPii: true
          });
          if (aiRes && aiRes.reply) replyText = aiRes.reply;
        }

        var bDiv = document.createElement('div');
        bDiv.className = 'chat-msg chat-msg--bot';
        var tag = document.createElement('span');
        tag.className = 'tbd-mini';
        tag.textContent = 'EMPLOBOT · ALPHA';
        var bP = document.createElement('p');
        bP.textContent = replyText;
        bDiv.appendChild(tag);
        bDiv.appendChild(bP);
        chatFeed.appendChild(bDiv);
        chatFeed.scrollTop = chatFeed.scrollHeight;
      });
    }
  }

  var maybeStartTourFn = function () {};

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bindShell);
    else bindShell();
  }

  var api = {
    TOUR_STEPS: TOUR_STEPS,
    VIDEO_TOPICS: VIDEO_TOPICS,
    NATIVE_RESOURCES: NATIVE_RESOURCES,
    ACRONYM_SIMPLE: ACRONYM_SIMPLE,
    hasSurveyCompleted: hasSurveyCompleted,
    completeSurvey: completeSurvey,
    switchToView: switchToView,
    maybeStartTour: function () { maybeStartTourFn(); },
    answerEmplobotAlpha: answerEmplobotAlpha,
    applyThemeSelection: applyThemeSelection
  };

  root.EmploStartShell = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
