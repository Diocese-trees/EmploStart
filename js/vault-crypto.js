/* EmploStart Phase 1: Zero-dependency Offline IndexedDB + WebCrypto AES-GCM Vault */
(function (root) {
  'use strict';

  var DB_NAME = 'EmploStartOfflineDB';
  var DB_VERSION = 1;
  var STORE_NAME = 'vaults';

  function hasWebCrypto() {
    return typeof root.crypto !== 'undefined' && root.crypto && !!root.crypto.subtle;
  }

  function hasIndexedDB() {
    return typeof root.indexedDB !== 'undefined' && !!root.indexedDB;
  }

  function toBase64(bytes) {
    var bin = '';
    for (var i = 0; i < bytes.length; i++) {
      bin += String.fromCharCode(bytes[i]);
    }
    return typeof btoa === 'function' ? btoa(bin) : Buffer.from(bytes).toString('base64');
  }

  function fromBase64(str) {
    if (typeof atob === 'function') {
      var bin = atob(str);
      var out = new Uint8Array(bin.length);
      for (var i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
      return out;
    }
    return new Uint8Array(Buffer.from(str, 'base64'));
  }

  async function deriveKey(passphrase, saltBytes) {
    var cleanPass = typeof passphrase === 'string' ? passphrase.trim() : '';
    if (!cleanPass) {
      throw new Error('A non-empty passphrase is required for AES-GCM-256 vault encryption');
    }
    var enc = new TextEncoder();
    var baseKey = await root.crypto.subtle.importKey(
      'raw',
      enc.encode(cleanPass),
      'PBKDF2',
      false,
      ['deriveKey']
    );
    return root.crypto.subtle.deriveKey(
      { name: 'PBKDF2', salt: saltBytes, iterations: 100000, hash: 'SHA-256' },
      baseKey,
      { name: 'AES-GCM', length: 256 },
      false,
      ['encrypt', 'decrypt']
    );
  }

  async function encryptVaultPayload(data, passphrase) {
    var json = JSON.stringify(data || {});
    if (!hasWebCrypto()) {
      throw new Error('WebCrypto AES-GCM-256 is unavailable in this browser context; cannot encrypt vault');
    }
    var salt = root.crypto.getRandomValues(new Uint8Array(16));
    var iv = root.crypto.getRandomValues(new Uint8Array(12));
    var key = await deriveKey(passphrase, salt);
    var cipherBuf = await root.crypto.subtle.encrypt(
      { name: 'AES-GCM', iv: iv },
      key,
      new TextEncoder().encode(json)
    );
    return {
      alg: 'AES-GCM-256',
      salt: toBase64(salt),
      iv: toBase64(iv),
      payload: toBase64(new Uint8Array(cipherBuf)),
      updatedAt: new Date().toISOString()
    };
  }

  async function decryptVaultPayload(envelope, passphrase) {
    if (!envelope || typeof envelope !== 'object') return null;
    if (envelope.alg === 'plain-fallback') {
      throw new Error('Legacy plain-fallback envelope detected; use migrateLegacyEnvelope() to inspect or re-encrypt');
    }
    if (envelope.alg !== 'AES-GCM-256' || !hasWebCrypto()) {
      throw new Error('Unsupported or unavailable vault decryption mode');
    }
    var salt = fromBase64(envelope.salt);
    var iv = fromBase64(envelope.iv);
    var cipher = fromBase64(envelope.payload);
    var key = await deriveKey(passphrase, salt);
    var plainBuf = await root.crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: iv },
      key,
      cipher
    );
    return JSON.parse(new TextDecoder().decode(plainBuf));
  }

  function openOfflineDb() {
    return new Promise(function (resolve, reject) {
      if (!hasIndexedDB()) return resolve(null);
      var req = root.indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = function () {
        var db = req.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME, { keyPath: 'id' });
        }
      };
      req.onsuccess = function () { resolve(req.result); };
      req.onerror = function () { reject(req.error); };
    });
  }

  async function saveOfflineVault(id, envelope) {
    var db = await openOfflineDb();
    if (!db) return false;
    return new Promise(function (resolve, reject) {
      var tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put({ id: String(id || 'default'), envelope: envelope });
      tx.oncomplete = function () { resolve(true); };
      tx.onerror = function () { reject(tx.error); };
    });
  }

  async function loadOfflineVault(id) {
    var db = await openOfflineDb();
    if (!db) return null;
    return new Promise(function (resolve, reject) {
      var tx = db.transaction(STORE_NAME, 'readonly');
      var req = tx.objectStore(STORE_NAME).get(String(id || 'default'));
      req.onsuccess = function () { resolve(req.result ? req.result.envelope : null); };
      req.onerror = function () { reject(req.error); };
    });
  }

  async function migrateLegacyEnvelope(envelope, newPassphrase) {
    if (!envelope || typeof envelope !== 'object') throw new Error('Invalid legacy envelope');
    var data = null;
    if (envelope.alg === 'plain-fallback') {
      data = JSON.parse(envelope.payload);
    } else if (envelope.alg === 'AES-GCM-256') {
      var salt = fromBase64(envelope.salt);
      var iv = fromBase64(envelope.iv);
      var cipher = fromBase64(envelope.payload);
      var enc = new TextEncoder();
      var legacyKey = await root.crypto.subtle.importKey('raw', enc.encode('emplostart-local-device'), 'PBKDF2', false, ['deriveKey']);
      var derived = await root.crypto.subtle.deriveKey({ name: 'PBKDF2', salt: salt, iterations: 100000, hash: 'SHA-256' }, legacyKey, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
      var plainBuf = await root.crypto.subtle.decrypt({ name: 'AES-GCM', iv: iv }, derived, cipher);
      data = JSON.parse(new TextDecoder().decode(plainBuf));
    } else {
      throw new Error('Unsupported legacy envelope format');
    }
    return encryptVaultPayload(data, newPassphrase);
  }

  var api = {
    encryptVaultPayload: encryptVaultPayload,
    decryptVaultPayload: decryptVaultPayload,
    migrateLegacyEnvelope: migrateLegacyEnvelope,
    saveOfflineVault: saveOfflineVault,
    loadOfflineVault: loadOfflineVault
  };

  root.EmploStartVaultCrypto = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
