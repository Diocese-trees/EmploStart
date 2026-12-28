/*
 * EmploStart Phase 3: Pilot v1 Engine + Gamified Progress + Strict TBD Gate
 * Pilot v1 Live Modules: ats, master_cv, linkedin_smo, linkedin_pillars, linkedin_types
 * All other modules remain explicitly gated as TBD.
 * Pure DOM element creation. Zero fabricated metrics or experience.
 */
(function (root) {
  'use strict';

  var PILOT_MODULES = ['ats', 'master_cv', 'linkedin_smo', 'linkedin_pillars', 'linkedin_types'];
  var TBD_MODULES = ['videos', 'chat', 'interview_sim', 'desktop_app', 'android_app'];

  function isPilotLive(key) {
    return PILOT_MODULES.indexOf(String(key || '')) !== -1;
  }

  function buildMasterCv(profile, targetRole) {
    var p = profile || {};
    var id = p.identity || {};
    var skills = Array.isArray(p.skills) ? p.skills : [];
    var exp = Array.isArray(p.experience) ? p.experience : [];
    var edu = Array.isArray(p.education) ? p.education : [];
    var citations = Array.isArray(p.sourceCitations) ? p.sourceCitations : [];

    var bullets = exp.map(function (item) {
      var text = typeof item === 'string' ? item : String((item && item.text) || '');
      var hasMetric = /\d+%|\b\d{2,}\b|\b(?:PKR|USD|\$)\s*\d+/i.test(text);
      return {
        text: text,
        verifiedMetric: hasMetric,
        promptIfMissing: hasMetric ? '' : 'Add a real verifiable number or outcome for this line',
        sourceRef: (item && item.lineRef) || 'uploaded-source'
      };
    }).filter(function (b) { return b.text.length > 0; });

    return {
      module: 'master_cv',
      targetRole: String(targetRole || id.headline || 'Target Role'),
      candidateName: id.name || 'Candidate Name [Add from profile]',
      headline: id.headline || String(targetRole || 'Add target role headline'),
      summary: p.summary || 'Write a 2-sentence factual summary based strictly on your verified work.',
      coreSkills: skills.slice(0, 16),
      verifiedBullets: bullets,
      education: edu,
      citationCount: citations.length
    };
  }

  function auditLinkedInSmo(profile, targetRole) {
    var p = profile || {};
    var id = p.identity || {};
    var roleTerms = String(targetRole || '').toLowerCase().split(/[^a-z0-9]+/).filter(function (w) { return w.length > 2; });
    var headline = String(id.headline || '');
    var summary = String(p.summary || '');
    var skills = Array.isArray(p.skills) ? p.skills : [];
    var exp = Array.isArray(p.experience) ? p.experience : [];

    var checks = [
      { key: 'linkedin_pdf', label: 'LinkedIn Profile PDF or URL present', pass: Boolean(id.linkedinUrl || p.sourceType === 'linkedin_pdf') },
      { key: 'headline_clarity', label: 'Headline names target role or core value (20+ chars)', pass: headline.length >= 20 },
      { key: 'headline_keywords', label: 'Headline includes target role keywords', pass: roleTerms.length === 0 || roleTerms.some(function (t) { return headline.toLowerCase().indexOf(t) !== -1; }) },
      { key: 'about_proof', label: 'About/Summary section includes concrete scope (80+ chars)', pass: summary.length >= 80 },
      { key: 'top_skills', label: 'At least 5 searchable skills listed', pass: skills.length >= 5 },
      { key: 'experience_lines', label: 'Experience bullets present for proof', pass: exp.length >= 1 }
    ];

    var passed = checks.filter(function (c) { return c.pass; }).length;
    var total = checks.length;
    var readinessBand = passed === total
      ? 'Competitive'
      : (passed >= 4 ? 'Evidence-Backed' : (passed >= 2 ? 'Developing' : 'Foundation'));
    return {
      module: 'linkedin_smo',
      readinessBand: readinessBand,
      passedCount: passed,
      totalCount: total,
      checks: checks,
      missingActions: checks.filter(function (c) { return !c.pass; }).map(function (c) { return c.label; })
    };
  }

  function buildLinkedInContentPlan(profile, targetRole) {
    var p = profile || {};
    var skills = Array.isArray(p.skills) ? p.skills : [];
    var role = String(targetRole || (p.identity && p.identity.headline) || 'Your Core Discipline').trim();
    var primarySkill = skills[0] || role;
    var secondarySkill = skills[1] || 'Execution Systems';

    var pillars = [
      {
        pillar: '01 · Domain Proof & Problem Solving',
        focus: 'How you apply ' + primarySkill + ' to real operational bottlenecks in ' + role
      },
      {
        pillar: '02 · Process & Playbooks',
        focus: 'Repeatable checklists and workflows built around ' + secondarySkill
      },
      {
        pillar: '03 · Lessons from Real Work',
        focus: 'Honest reflections on tradeoffs, mistakes fixed, and measurable deliverables'
      },
      {
        pillar: '04 · Market & Craft Perspective',
        focus: 'Clear observations on standards, tools, and hiring expectations in ' + role
      }
    ];

    var contentTypes = [
      { type: 'Case Breakdown', frequency: '1x / week', structure: 'Context -> Friction -> Exact Step Taken -> Verifiable Outcome' },
      { type: 'Checklist / SOP', frequency: '1x / week', structure: '5-point step-by-step audit teams can run immediately' },
      { type: 'Before / After Tear-down', frequency: '1x / 2 weeks', structure: 'Show a common broken workflow and the structured fix' },
      { type: 'Lesson Learned Post', frequency: '1x / 2 weeks', structure: 'One assumption tested, what failed, and the rule you keep now' }
    ];

    return {
      module: 'linkedin_content',
      targetRole: role,
      pillars: pillars,
      contentTypes: contentTypes
    };
  }

  function computeQuestProgress(state) {
    var s = state || {};
    var steps = [
      { id: 'lane', label: 'Pick your lane', done: Boolean(s.hasLane) },
      { id: 'ingest', label: 'Load CV, Portfolio, or LinkedIn PDF', done: Boolean(s.hasDocument) },
      { id: 'cv_ats', label: 'Run ATS or Master CV', done: Boolean(s.hasPilotRun) },
      { id: 'linkedin', label: 'Build LinkedIn SMO & Pillars', done: Boolean(s.hasLinkedInPlan) }
    ];
    var doneCount = steps.filter(function (st) { return st.done; }).length;
    var xpPercent = Math.round((doneCount / steps.length) * 100);
    var band = xpPercent >= 100 ? 'Evidence-Backed' : xpPercent >= 75 ? 'Competitive' : xpPercent >= 50 ? 'Developing' : 'Foundation';
    return {
      xpPercent: xpPercent,
      completed: doneCount,
      total: steps.length,
      band: band,
      steps: steps
    };
  }

  function mountPilotUI() {
    if (typeof document === 'undefined') return;
    var host = document.getElementById('pilot-quest-strip');
    if (host) {
      var q = computeQuestProgress({
        hasLane: Boolean(localStorage.getItem('emplostart:persona')),
        hasDocument: Boolean(localStorage.getItem('emplostart:last_profile')),
        hasPilotRun: Boolean(localStorage.getItem('emplostart:pilot_run')),
        hasLinkedInPlan: Boolean(localStorage.getItem('emplostart:linkedin_plan'))
      });
      while (host.firstChild) host.removeChild(host.firstChild);
      var barLabel = document.createElement('div');
      barLabel.className = 'quest-head';
      var titleEl = document.createElement('strong');
      titleEl.textContent = 'Pilot v1 Quest · ' + q.band + ' (' + q.completed + '/' + q.total + ')';
      var pctEl = document.createElement('span');
      pctEl.textContent = q.xpPercent + '% Ready';
      barLabel.appendChild(titleEl);
      barLabel.appendChild(pctEl);
      host.appendChild(barLabel);

      var meter = document.createElement('div');
      meter.className = 'quest-meter';
      var fill = document.createElement('span');
      fill.className = 'quest-meter-fill';
      fill.style.width = q.xpPercent + '%';
      meter.appendChild(fill);
      host.appendChild(meter);

      var list = document.createElement('div');
      list.className = 'quest-steps';
      q.steps.forEach(function (st) {
        var chip = document.createElement('span');
        chip.className = st.done ? 'quest-chip is-done' : 'quest-chip';
        chip.textContent = (st.done ? '✓ ' : '○ ') + st.label;
        list.appendChild(chip);
      });
      host.appendChild(list);
    }

    var runBtn = document.getElementById('pilot-run-bundle');
    var outBox = document.getElementById('pilot-output-box');
    if (runBtn && outBox) {
      runBtn.addEventListener('click', function () {
        var roleEl = document.getElementById('pilot-target-role');
        var roleVal = roleEl ? roleEl.value.trim() : '';
        var rawProfile = null;
        try { rawProfile = JSON.parse(localStorage.getItem('emplostart:last_profile') || 'null'); } catch (_e) {}
        var master = buildMasterCv(rawProfile || {}, roleVal);
        var smo = auditLinkedInSmo(rawProfile || {}, roleVal);
        var content = buildLinkedInContentPlan(rawProfile || {}, roleVal);
        try {
          localStorage.setItem('emplostart:pilot_run', '1');
          localStorage.setItem('emplostart:linkedin_plan', '1');
        } catch (_e2) {}

        while (outBox.firstChild) outBox.removeChild(outBox.firstChild);
        var card = document.createElement('div');
        card.className = 'card-soft pilot-summary-card';

        var h3 = document.createElement('h3');
        h3.textContent = 'Pilot v1 Snapshot · LinkedIn SMO: ' + smo.readinessBand + ' (' + smo.passedCount + '/' + smo.totalCount + ' checks)';
        card.appendChild(h3);

        var p1 = document.createElement('p');
        p1.textContent = 'Master CV verified lines: ' + master.verifiedBullets.length + ' | Core skills: ' + (master.coreSkills.join(', ') || 'Upload CV/LinkedIn PDF to populate');
        card.appendChild(p1);

        var p2 = document.createElement('p');
        p2.textContent = 'Content Pillars: ' + content.pillars.map(function (x) { return x.pillar; }).join(' | ');
        card.appendChild(p2);

        var p3 = document.createElement('p');
        p3.textContent = 'Content Types: ' + content.contentTypes.map(function (x) { return x.type + ' (' + x.frequency + ')'; }).join(' | ');
        card.appendChild(p3);

        outBox.appendChild(card);
        mountPilotUI();
      });
    }
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mountPilotUI);
    else mountPilotUI();
  }

  var api = {
    PILOT_MODULES: PILOT_MODULES,
    TBD_MODULES: TBD_MODULES,
    isPilotLive: isPilotLive,
    buildMasterCv: buildMasterCv,
    auditLinkedInSmo: auditLinkedInSmo,
    buildLinkedInContentPlan: buildLinkedInContentPlan,
    computeQuestProgress: computeQuestProgress
  };

  root.EmploStartPilot = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
