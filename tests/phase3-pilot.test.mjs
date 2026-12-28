import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import '../js/pilot-v1.js';

const pilot = globalThis.EmploStartPilot;

test('Phase 3 gates Pilot v1 modules strictly and keeps non-pilot features TBD', () => {
  for (const liveKey of ['ats', 'master_cv', 'linkedin_smo', 'linkedin_pillars', 'linkedin_types']) {
    assert.equal(pilot.isPilotLive(liveKey), true, `${liveKey} must be live in Pilot v1`);
  }
  for (const tbdKey of ['videos', 'chat', 'interview_sim', 'desktop_app', 'android_app']) {
    assert.equal(pilot.isPilotLive(tbdKey), false, `${tbdKey} must remain gated TBD`);
  }
});

test('Phase 3 Master CV and LinkedIn SMO run deterministically without inventing metrics', () => {
  const sampleProfile = {
    sourceType: 'linkedin_pdf',
    identity: {
      name: 'Umama Jamal',
      headline: 'People & HR Research Lead at Emplowise',
      linkedinUrl: 'https://www.linkedin.com/in/umama-jamal'
    },
    summary: 'Conducting structured SME workforce diagnostics, HR policy design, and compliance research.',
    skills: ['HR Research', 'Policy Drafting', 'ATS Auditing', 'Payroll Design', 'Onboarding'],
    experience: [
      { text: 'Led workforce compliance reviews for SME clients', lineRef: 'line:10' },
      { text: 'Reduced onboarding cycle by 25% across 12 teams', lineRef: 'line:11' }
    ],
    sourceCitations: [{ text: 'line', lineRef: 'line:10' }]
  };

  const master = pilot.buildMasterCv(sampleProfile, 'HR Research Lead');
  assert.equal(master.verifiedBullets.length, 2);
  assert.equal(master.verifiedBullets[0].verifiedMetric, false);
  assert.ok(master.verifiedBullets[0].promptIfMissing.length > 0);
  assert.equal(master.verifiedBullets[1].verifiedMetric, true);

  const smo = pilot.auditLinkedInSmo(sampleProfile, 'HR Research Lead');
  assert.equal(smo.readinessBand, 'Competitive');
  assert.equal(smo.passedCount, 6);
  assert.equal(smo.totalCount, 6);
  assert.equal(smo.score, undefined);

  const content = pilot.buildLinkedInContentPlan(sampleProfile, 'HR Research Lead');
  assert.equal(content.pillars.length, 4);
  assert.equal(content.contentTypes.length, 4);
});

test('Phase 3 deliverables include separate explainer page, compiled PDF manual, and zero innerHTML', () => {
  assert.equal(fs.existsSync(path.resolve('what-is-emplostart.html')), true);
  assert.equal(fs.existsSync(path.resolve('docs', 'EmploStart-User-Manual.pdf')), true);
  assert.ok(fs.statSync(path.resolve('docs', 'EmploStart-User-Manual.pdf')).size > 10000);

  const src = fs.readFileSync(path.resolve('js', 'pilot-v1.js'), 'utf8');
  assert.equal(/\binnerHTML\b/.test(src), false);
  assert.equal(/\bon(click|change|submit)\s*=/.test(src), false);
});

test('Phase 3 (BB-07): css/app.css enforces flat no-blur styling and includes prefers-reduced-motion', () => {
  const css = fs.readFileSync(path.resolve('css', 'app.css'), 'utf8');
  assert.equal(/backdrop-filter\s*:/i.test(css), false, 'css/app.css must not use backdrop-filter');
  assert.match(css, /@media\s*\(prefers-reduced-motion:\s*reduce\)/i);
});
