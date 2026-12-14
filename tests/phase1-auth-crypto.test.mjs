import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import '../js/vault-crypto.js';
import '../js/auth-sync.js';

const cryptoMod = globalThis.EmploStartVaultCrypto;
const authMod = globalThis.EmploStartAuth;

test('Phase 1 vault encryption round-trips candidate data cleanly', async () => {
  const sample = { persona: 'switcher', skills: ['Payroll', 'ATS'], updatedAt: '2026-12-14' };
  const envelope = await cryptoMod.encryptVaultPayload(sample, 'test-passphrase-2026');
  assert.ok(envelope && typeof envelope.payload === 'string');
  const restored = await cryptoMod.decryptVaultPayload(envelope, 'test-passphrase-2026');
  assert.deepEqual(restored, sample);
});

test('Phase 1 auth controller defaults to $0 local offline-ready mode', () => {
  const status = authMod.getModeStatus();
  assert.equal(status.mode, 'local');
  assert.match(status.label, /Local|Offline/);
});

test('Phase 1 scripts avoid innerHTML and inline event handlers', () => {
  for (const file of ['vault-crypto.js', 'auth-sync.js']) {
    const src = fs.readFileSync(path.resolve('js', file), 'utf8');
    assert.equal(/\binnerHTML\b/.test(src), false, `${file} must not use innerHTML`);
    assert.equal(/\bon(click|change|submit)\s*=/.test(src), false, `${file} must not emit inline handlers`);
  }
});
