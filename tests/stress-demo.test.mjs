import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

if (!globalThis.window) {
  globalThis.window = globalThis;
}
function makeMemStorage() {
  const map = new Map();
  return {
    getItem(k) { return map.has(k) ? map.get(k) : null; },
    setItem(k, v) { map.set(String(k), String(v)); },
    removeItem(k) { map.delete(String(k)); },
    clear() { map.clear(); }
  };
}
if (!globalThis.localStorage) globalThis.localStorage = makeMemStorage();
if (!globalThis.sessionStorage) globalThis.sessionStorage = makeMemStorage();

await import('../js/csv-extract.js');
await import('../js/story-parser.js');
await import('../js/candidate-vault.js');
await import('../js/context-manager.js');
await import('../js/pilot-v1.js');
await import('../js/engines/ats.js');
await import('../js/engines/profile.js');
await import('../js/engines/interview.js');
await import('../js/engines/pivot.js');
await import('../js/engines/reimagine.js');
await import('../js/engines/market.js');
await import('../js/ai-router.js');

const FIXTURE_DIR = path.resolve('tests', 'fixtures', 'demo');
const sampleCv = fs.readFileSync(path.join(FIXTURE_DIR, 'sample-cv.txt'), 'utf8');
const samplePortfolioCsv = fs.readFileSync(path.join(FIXTURE_DIR, 'sample-portfolio.csv'), 'utf8');
const sampleLinkedinBio = fs.readFileSync(path.join(FIXTURE_DIR, 'sample-linkedin-bio.txt'), 'utf8');
const sampleInstagramBio = fs.readFileSync(path.join(FIXTURE_DIR, 'sample-instagram-bio.txt'), 'utf8');

test('Stress Demo: fixtures exist and contain non-empty CV, portfolio, LinkedIn bio, and Instagram bio', () => {
  assert.ok(sampleCv.includes('ZAINAB TARIQ'));
  assert.ok(samplePortfolioCsv.includes('SME Onboarding Playbook'));
  assert.ok(sampleLinkedinBio.includes('People Operations and HR Systems Specialist'));
  assert.ok(sampleInstagramBio.includes('@zainab.peopleops.demo'));
});

test('Stress Demo: CSV portfolio, Story parser, Context manager, and Vault handle all 4 demo inputs', () => {
  const csvParsed = globalThis.EmploStartCsv.parseCsvText(samplePortfolioCsv);
  assert.equal(csvParsed.rows.length, 4);
  const csvEvidence = globalThis.EmploStartCsv.csvToPortfolioEvidence(samplePortfolioCsv, 'sample-portfolio.csv');
  assert.equal(csvEvidence.projects.length, 4);
  assert.ok(csvEvidence.skills.length > 0);

  const storyCv = globalThis.EmploStartStory.parseStory300(sampleCv, 'early_career');
  assert.ok(storyCv && typeof storyCv === 'object');
  const storyIg = globalThis.EmploStartStory.parseStory300(sampleInstagramBio, 'career_pivot');
  assert.ok(storyIg && typeof storyIg === 'object');

  const ctx = globalThis.EmploStartContext;
  assert.ok(ctx, 'EmploStartContext must be defined');
  if (typeof ctx.clearAll === 'function') ctx.clearAll();
  if (typeof ctx.addManualDetail === 'function') {
    ctx.addManualDetail('Demo CV', sampleCv);
    ctx.addManualDetail('Demo LinkedIn Bio', sampleLinkedinBio);
    ctx.addManualDetail('Demo Instagram Bio', sampleInstagramBio);
    ctx.addManualDetail('Demo Portfolio CSV', samplePortfolioCsv);
    const combined = ctx.getCombinedContextText();
    assert.ok(combined.includes('Clifton Logistics'));
    assert.ok(combined.includes('@zainab.peopleops.demo'));
    ctx.clearAll();
    assert.equal(ctx.getCombinedContextText().trim(), '');
  }
});

test('Stress Demo: Pilot v1, ATS, Profile, Pivot, Reimagine, Market, and AI Router PII redaction', async () => {
  const demoProfile = {
    sourceType: 'linkedin_pdf',
    identity: {
      name: 'Zainab Tariq',
      headline: 'People Operations and HR Systems Specialist',
      linkedinUrl: 'https://www.linkedin.com/in/zainab-tariq-demo'
    },
    summary: 'People operations specialist designing SME onboarding workflows, payroll compliance checklists, and structured hiring scorecards.',
    skills: ['HR Operations', 'Onboarding Workflows', 'Payroll Reconciliation', 'ATS Screening', 'Policy Drafting'],
    experience: [
      { text: 'Reduced new-hire onboarding turnaround from 14 days to 6 days across 45 staff', lineRef: 'line:12' },
      { text: 'Audited monthly payroll inputs for 120 employees, cutting reconciliation errors by 32%', lineRef: 'line:13' }
    ],
    sourceCitations: [{ text: 'Clifton Logistics Ltd', lineRef: 'line:11' }]
  };

  const master = globalThis.EmploStartPilot.buildMasterCv(demoProfile, 'People Operations Lead');
  assert.equal(master.verifiedBullets.length, 2);

  const smo = globalThis.EmploStartPilot.auditLinkedInSmo(demoProfile, 'People Operations Lead');
  assert.ok(smo && typeof smo === 'object');

  const contentPlan = globalThis.EmploStartPilot.buildLinkedInContentPlan(demoProfile, 'People Operations Lead');
  assert.equal(contentPlan.pillars.length, 4);
  assert.equal(contentPlan.contentTypes.length, 4);

  const jd = 'People Operations Lead with Onboarding Workflows, Payroll Reconciliation, ATS Screening, and Policy Drafting in Karachi.';
  const ats = globalThis.EmplowiseToolkit.ats.score(sampleCv, jd);
  assert.ok(ats.score >= 0 && ats.score <= 100);

  const profileOut = globalThis.EmplowiseToolkit.profile.optimize(
    'People Operations Specialist',
    sampleLinkedinBio,
    'Reduced onboarding turnaround from 14 days to 6 days\nCut payroll errors by 32 percent',
    'People Operations Lead'
  );
  assert.ok(profileOut && typeof profileOut === 'object');

  const pivotOut = globalThis.EmploStartEngines.pivot.plan({
    currentRole: 'HR Coordinator',
    targetRole: 'People Operations Lead',
    skills: demoProfile.skills
  });
  assert.ok(pivotOut && Array.isArray(pivotOut.phases) && pivotOut.phases.length === 3);

  const reimagineOut = globalThis.EmploStartEngines.reimagine.lab({
    currentRole: 'People Operations Lead',
    interests: ['HR Systems', 'Compliance']
  });
  assert.ok(reimagineOut && Array.isArray(reimagineOut.matches) && reimagineOut.matches.length === 3);

  const marketOut = globalThis.EmploStartEngines.market.assess({
    role: 'People Operations Lead',
    region: 'Karachi'
  });
  assert.ok(marketOut && typeof marketOut === 'object');

  const router = globalThis.EmploStartAiRouter;
  const redacted = router.redactSensitiveData(sampleCv);
  assert.equal(redacted.includes('zainab.tariq.demo@example.test'), false);
  assert.equal(redacted.includes('+92-300-0100100'), false);
});

test('Stress Demo: 50x rapid consecutive execution stays deterministic and fast', () => {
  const start = Date.now();
  const jd = 'People Operations Lead Onboarding Workflows Payroll Reconciliation ATS Screening';
  const baselineAts = globalThis.EmplowiseToolkit.ats.score(sampleCv, jd).score;

  for (let i = 0; i < 50; i += 1) {
    const csv = globalThis.EmploStartCsv.parseCsvText(samplePortfolioCsv);
    assert.equal(csv.rows.length, 4);
    const ats = globalThis.EmplowiseToolkit.ats.score(sampleCv, jd);
    assert.equal(ats.score, baselineAts);
    const redacted = globalThis.EmploStartAiRouter.redactSensitiveData(sampleCv);
    assert.equal(redacted.includes('zainab.tariq.demo@example.test'), false);
  }

  const elapsedMs = Date.now() - start;
  assert.ok(elapsedMs < 3000, `Expected 50-run stress loop under 3000ms, got ${elapsedMs}ms`);
});

test('Phase 1 (BB-01 / IA-01): ingestFile parses locally by default without calling /api/parse', async () => {
  await import('../js/profile-ingestor.js');
  const prevFetch = globalThis.fetch;
  const prevLoc = globalThis.location;
  let fetchCalled = false;
  globalThis.fetch = async () => {
    fetchCalled = true;
    throw new Error('Should not upload by default');
  };
  globalThis.location = { protocol: 'http:' };
  try {
    const fakeFile = {
      name: 'sample-cv.txt',
      size: Buffer.byteLength(sampleCv, 'utf8'),
      type: 'text/plain',
      async arrayBuffer() { return Buffer.from(sampleCv, 'utf8').buffer; },
      async text() { return sampleCv; }
    };
    const profile = await globalThis.EmploStartIngestor.ingestFile(fakeFile);
    assert.equal(fetchCalled, false, 'ingestFile must NOT call /api/parse without explicit opt-in');
    assert.ok(profile && profile.rawText.includes('ZAINAB TARIQ'));
  } finally {
    globalThis.fetch = prevFetch;
    globalThis.location = prevLoc;
  }
});
