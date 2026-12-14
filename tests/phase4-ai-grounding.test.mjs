import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import '../js/pilot-v1.js';
import '../js/ai-grounding.js';

const grounding = globalThis.EmploStartGrounding;

test('Phase 4 exposes $0 free-tier and local Ollama providers', () => {
  assert.ok(grounding.PROVIDERS.groq_free);
  assert.ok(grounding.PROVIDERS.gemini_free);
  assert.equal(grounding.PROVIDERS.ollama_local.requiresKey, false);
});

test('Phase 4 anti-hallucination validator accepts verified quotes and blocks invented numbers', () => {
  const profile = {
    identity: { name: 'Muhammad Farooq', headline: 'Managing Director' },
    skills: ['Drafting', 'HR Policy'],
    experience: [{ text: 'Reduced onboarding cycle by 25% across 12 SME teams', lineRef: 'line:4' }],
    rawText: 'Reduced onboarding cycle by 25% across 12 SME teams'
  };

  const aiOutput = {
    bullets: [
      {
        text: 'Cut onboarding cycle by 25% across 12 SME teams',
        source_quote: 'Reduced onboarding cycle by 25% across 12 SME teams'
      },
      {
        text: 'Boosted revenue by 85% and saved $200000',
        source_quote: 'Reduced onboarding cycle by 25% across 12 SME teams'
      },
      {
        text: 'Managed Fortune 500 enterprise transformation',
        source_quote: 'Managed Fortune 500 enterprise transformation'
      }
    ]
  };

  const res = grounding.validateGroundedOutput(aiOutput, profile);
  assert.equal(res.verifiedBullets.length, 1);
  assert.equal(res.hallucinationBlockedCount, 2);
  assert.equal(res.status, 'partial-sanitized');
  assert.match(res.rejectedItems[0].reason, /ungrounded-number/);
  assert.equal(res.rejectedItems[1].reason, 'missing-or-unverified-source-quote');
});

test('Phase 4 falls back deterministically when consent is false or no key is supplied', async () => {
  const profile = {
    identity: { name: 'Abdul Hadi', headline: 'Strategic Lead' },
    skills: ['Payroll', 'ATS'],
    experience: [{ text: 'Built structured HR operations for SMEs', lineRef: 'line:1' }]
  };

  const res = await grounding.runGroundedPilotAi({
    profile,
    providerId: 'groq_free',
    apiKey: '',
    consentGranted: false,
    targetRole: 'HR Lead'
  });

  assert.equal(res.ok, true);
  assert.equal(res.mode, 'deterministic-fallback');
  assert.equal(res.validation.hallucinationBlockedCount, 0);
  assert.equal(res.data.verifiedBullets.length, 1);
});

test('Phase 4 grounding module avoids prohibited DOM patterns', () => {
  const src = fs.readFileSync(path.resolve('js', 'ai-grounding.js'), 'utf8');
  assert.equal(/\binnerHTML\b/.test(src), false);
  assert.equal(/\bon(click|change|submit)\s*=/.test(src), false);
});
