import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import '../js/ai-router.js';

const router = globalThis.EmploStartAiRouter;

test('AI Router masks emails, phones, and national IDs before cloud transmission', () => {
  const raw = 'Contact abdulhadi.45879@gmail.com or +92 300 1234567, ID 42101-1234567-1';
  const redacted = router.redactSensitiveData(raw);
  assert.equal(redacted.includes('abdulhadi.45879@gmail.com'), false);
  assert.equal(redacted.includes('1234567'), false);
  assert.match(redacted, /\[REDACTED_EMAIL\]/);
  assert.match(redacted, /\[REDACTED_PHONE\]/);
  assert.match(redacted, /\[REDACTED_ID\]/);
});

test('AI Router includes Ollama, Groq, OpenRouter, and Gemini free providers in priority order', () => {
  assert.deepEqual(router.ROUTE_ORDER, ['ollama_local', 'groq_free', 'openrouter_free', 'gemini_free']);
  assert.ok(router.ROUTE_PROVIDERS.gemini_free);
  assert.ok(router.ROUTE_PROVIDERS.openrouter_free);
  assert.ok(router.ROUTE_PROVIDERS.groq_free);
  assert.ok(router.ROUTE_PROVIDERS.ollama_local);
});

test('AI Router formats multi-turn Gemini payload cleanly and falls back deterministically when AI is off', async () => {
  const payload = router.buildGeminiPayload(
    'Rewrite my headline',
    [{ role: 'user', text: 'Target is HR Ops' }, { role: 'model', text: 'Share your CV context.' }],
    'Skills: Payroll, ATS'
  );
  assert.equal(payload.contents.length, 3);
  assert.equal(payload.contents[1].role, 'model');
  assert.match(payload.systemInstruction.parts[0].text, /Skills: Payroll, ATS/);

  const res = await router.converse({
    message: 'Check my abdulhadi@example.com readiness',
    aiEnabled: false,
    redactPii: true
  });
  assert.equal(res.ok, true);
  assert.equal(res.mode, 'deterministic');
  assert.equal(res.redacted, true);
});

test('AI Router avoids prohibited DOM patterns', () => {
  const src = fs.readFileSync(path.resolve('js', 'ai-router.js'), 'utf8');
  assert.equal(/\binnerHTML\b/.test(src), false);
  assert.equal(/\bon(click|change|submit)\s*=/.test(src), false);
});
