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

test('Phase 2 (BB-02 / IA-03): vault rejects empty passphrase and migrates legacy plain-fallback envelope', async () => {
  await assert.rejects(
    () => cryptoMod.encryptVaultPayload({ ok: true }, ''),
    /passphrase/i
  );
  const legacy = { alg: 'plain-fallback', payload: JSON.stringify({ persona: 'student' }) };
  await assert.rejects(
    () => cryptoMod.decryptVaultPayload(legacy, 'any'),
    /plain-fallback/i
  );
  const migrated = await cryptoMod.migrateLegacyEnvelope(legacy, 'strong-user-passphrase-2026');
  assert.equal(migrated.alg, 'AES-GCM-256');
  const restored = await cryptoMod.decryptVaultPayload(migrated, 'strong-user-passphrase-2026');
  assert.deepEqual(restored, { persona: 'student' });
});

test('Phase 2 (IA-04): syncVaultPayload refreshes expiring Supabase tokens and reverts to local on failure', async () => {
  const mem = new Map();
  const prevLS = globalThis.localStorage;
  const prevCfg = globalThis.EMPLOSTART_CONFIG;
  const prevFetch = globalThis.fetch;
  globalThis.localStorage = {
    getItem: (k) => (mem.has(k) ? mem.get(k) : null),
    setItem: (k, v) => mem.set(k, String(v)),
    removeItem: (k) => mem.delete(k)
  };
  globalThis.EMPLOSTART_CONFIG = {
    supabaseUrl: 'https://demo.supabase.co',
    supabaseAnonKey: 'anon-demo-key'
  };
  try {
    mem.set('emplostart:auth_session:v1', JSON.stringify({
      accessToken: 'expired-access',
      refreshToken: 'refresh-1',
      expiresAt: Date.now() - 5000,
      userId: 'user-1',
      email: 'user@example.test'
    }));

    const calls = [];
    globalThis.fetch = async (url) => {
      calls.push(String(url));
      if (String(url).includes('grant_type=refresh_token')) {
        return {
          ok: true,
          json: async () => ({
            access_token: 'rotated-access-2',
            refresh_token: 'rotated-refresh-2',
            expires_in: 3600
          })
        };
      }
      return { ok: true, json: async () => ({}) };
    };

    const synced = await authMod.syncVaultPayload({ hello: 'world' });
    assert.equal(synced.target, 'supabase');
    assert.equal(calls.length, 2);
    assert.match(calls[0], /grant_type=refresh_token/);
    const updatedSession = JSON.parse(mem.get('emplostart:auth_session:v1'));
    assert.equal(updatedSession.accessToken, 'rotated-access-2');
    assert.equal(updatedSession.refreshToken, 'rotated-refresh-2');

    // Now simulate refresh failure: must clear session and halt cloud write
    updatedSession.expiresAt = Date.now() - 5000;
    mem.set('emplostart:auth_session:v1', JSON.stringify(updatedSession));
    const failCalls = [];
    globalThis.fetch = async (url) => {
      failCalls.push(String(url));
      return { ok: false, status: 401, json: async () => ({ error_description: 'Invalid refresh token' }) };
    };
    await assert.rejects(
      () => authMod.syncVaultPayload({ hello: 'world' }),
      /Invalid refresh token|reverted to local/i
    );
    assert.equal(failCalls.length, 1);
    assert.equal(authMod.getModeStatus().mode, 'local');
  } finally {
    globalThis.localStorage = prevLS;
    globalThis.EMPLOSTART_CONFIG = prevCfg;
    globalThis.fetch = prevFetch;
  }
});
