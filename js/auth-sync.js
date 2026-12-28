/* EmploStart Phase 1: Dual-Mode Auth & $0 Sync Controller (Local Offline Default + Optional Supabase / Localhost Sync) */
(function (root) {
  'use strict';

  var SESSION_KEY = 'emplostart:auth_session:v1';

  function readMeta(name) {
    if (typeof document === 'undefined') return '';
    var el = document.querySelector('meta[name="' + name + '"]');
    return el ? String(el.getAttribute('content') || '').trim() : '';
  }

  function getConfig() {
    var cfg = (root.EMPLOSTART_CONFIG && typeof root.EMPLOSTART_CONFIG === 'object') ? root.EMPLOSTART_CONFIG : {};
    return {
      supabaseUrl: String(cfg.supabaseUrl || readMeta('emplostart-supabase-url') || '').replace(/\/+$/, ''),
      supabaseAnonKey: String(cfg.supabaseAnonKey || readMeta('emplostart-supabase-anon-key') || ''),
      localApiBase: String(cfg.localApiBase || readMeta('emplostart-local-api') || '').replace(/\/+$/, '')
    };
  }

  function loadSession() {
    try {
      if (typeof localStorage === 'undefined') return null;
      var raw = localStorage.getItem(SESSION_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (_e) {
      return null;
    }
  }

  function saveSession(session) {
    try {
      if (typeof localStorage === 'undefined') return;
      if (!session) localStorage.removeItem(SESSION_KEY);
      else localStorage.setItem(SESSION_KEY, JSON.stringify(session));
    } catch (_e) {
      /* ignore storage errors in restricted contexts */
    }
  }

  function getModeStatus() {
    var cfg = getConfig();
    var session = loadSession();
    var online = typeof navigator !== 'undefined' ? navigator.onLine !== false : true;
    if (session && session.accessToken && cfg.supabaseUrl && cfg.supabaseAnonKey) {
      return {
        mode: 'cloud-sync',
        online: online,
        email: session.email || '',
        label: online ? ('Synced · ' + (session.email || 'Account')) : 'Offline Queue · Sync Paused'
      };
    }
    if (cfg.localApiBase) {
      return { mode: 'localhost-api', online: online, email: '', label: 'Localhost · SQLite' };
    }
    return {
      mode: 'local',
      online: online,
      email: '',
      label: online ? 'Local · Offline Ready' : 'Offline · Browser Only'
    };
  }

  async function requestMagicLinkOrPasswordSignIn(email, password) {
    var cfg = getConfig();
    if (!cfg.supabaseUrl || !cfg.supabaseAnonKey) {
      throw new Error('Cloud sync is not configured. Running 100% locally at $0.');
    }
    var endpoint = password
      ? cfg.supabaseUrl + '/auth/v1/token?grant_type=password'
      : cfg.supabaseUrl + '/auth/v1/otp';
    var body = password ? { email: email, password: password } : { email: email };
    var res = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        apikey: cfg.supabaseAnonKey
      },
      body: JSON.stringify(body)
    });
    var json = await res.json().catch(function () { return {}; });
    if (!res.ok) {
      throw new Error(json.error_description || json.msg || 'Authentication failed');
    }
    if (json.access_token) {
      var expiresInSec = Number(json.expires_in || 3600);
      var session = {
        accessToken: json.access_token,
        refreshToken: json.refresh_token || '',
        expiresAt: Date.now() + (expiresInSec * 1000),
        userId: (json.user && json.user.id) || '',
        email: (json.user && json.user.email) || email,
        updatedAt: new Date().toISOString()
      };
      saveSession(session);
      return { signedIn: true, session: session };
    }
    return { signedIn: false, otpSent: true };
  }

  function isSessionExpiring(session) {
    if (!session || !session.accessToken) return true;
    if (!session.expiresAt) return true;
    return Date.now() >= (Number(session.expiresAt) - 60000);
  }

  async function refreshAccessToken(cfg, session) {
    var config = cfg || getConfig();
    var current = session || loadSession();
    if (!config.supabaseUrl || !config.supabaseAnonKey || !current || !current.refreshToken || typeof fetch !== 'function') {
      saveSession(null);
      updateBadgeUI();
      throw new Error('Supabase session expired and cannot be refreshed; reverted to local offline mode.');
    }
    var res = await fetch(config.supabaseUrl + '/auth/v1/token?grant_type=refresh_token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        apikey: config.supabaseAnonKey
      },
      body: JSON.stringify({ refresh_token: current.refreshToken })
    });
    var json = await res.json().catch(function () { return {}; });
    if (!res.ok || !json.access_token) {
      saveSession(null);
      updateBadgeUI();
      throw new Error(json.error_description || json.msg || 'Supabase token refresh failed; reverted to local offline mode.');
    }
    var expiresInSec = Number(json.expires_in || 3600);
    var rotated = {
      accessToken: json.access_token,
      refreshToken: json.refresh_token || current.refreshToken,
      expiresAt: Date.now() + (expiresInSec * 1000),
      userId: (json.user && json.user.id) || current.userId || '',
      email: (json.user && json.user.email) || current.email || '',
      updatedAt: new Date().toISOString()
    };
    saveSession(rotated);
    updateBadgeUI();
    return rotated;
  }

  function getOrCreateDeviceKey() {
    var DEVICE_KEY_NAME = 'emplostart:device_vault_key:v1';
    try {
      if (typeof localStorage !== 'undefined') {
        var existing = localStorage.getItem(DEVICE_KEY_NAME);
        if (existing && existing.trim()) return existing.trim();
      }
      if (typeof root.crypto !== 'undefined' && root.crypto && typeof root.crypto.getRandomValues === 'function') {
        var bytes = root.crypto.getRandomValues(new Uint8Array(32));
        var bin = '';
        for (var i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
        var generated = typeof btoa === 'function' ? btoa(bin) : Buffer.from(bytes).toString('base64');
        if (typeof localStorage !== 'undefined') localStorage.setItem(DEVICE_KEY_NAME, generated);
        return generated;
      }
    } catch (_eKey) {}
    return '';
  }

  function signOut() {
    saveSession(null);
    updateBadgeUI();
    return getModeStatus();
  }

  async function syncVaultPayload(vaultData, opts) {
    var cfg = getConfig();
    var session = loadSession();
    var options = opts || {};
    if (root.EmploStartVaultCrypto && typeof root.EmploStartVaultCrypto.saveOfflineVault === 'function') {
      var pass = (options.passphrase && String(options.passphrase).trim()) || getOrCreateDeviceKey();
      if (pass) {
        var env = await root.EmploStartVaultCrypto.encryptVaultPayload(vaultData, pass);
        await root.EmploStartVaultCrypto.saveOfflineVault('primary', env);
      }
    }
    if (cfg.localApiBase && typeof fetch === 'function') {
      var clientId = (vaultData && vaultData.clientId) || 'local-default';
      await fetch(cfg.localApiBase + '/vault/' + encodeURIComponent(clientId), {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ payload: vaultData, updated_at: new Date().toISOString() })
      });
      return { synced: true, target: 'localhost-api' };
    }
    if (session && session.accessToken && cfg.supabaseUrl && cfg.supabaseAnonKey && typeof fetch === 'function') {
      if (isSessionExpiring(session)) {
        session = await refreshAccessToken(cfg, session);
      }
      var res = await fetch(cfg.supabaseUrl + '/rest/v1/candidate_vaults', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          apikey: cfg.supabaseAnonKey,
          Authorization: 'Bearer ' + session.accessToken,
          Prefer: 'resolution=merge-duplicates'
        },
        body: JSON.stringify({
          user_id: session.userId,
          vault_json: vaultData,
          updated_at: new Date().toISOString()
        })
      });
      if (!res.ok) throw new Error('Cloud sync failed with status ' + res.status);
      return { synced: true, target: 'supabase' };
    }
    return { synced: true, target: 'local-indexeddb' };
  }

  function updateBadgeUI() {
    if (typeof document === 'undefined') return;
    var badge = document.getElementById('mode-badge');
    if (!badge) return;
    var status = getModeStatus();
    badge.setAttribute('data-mode', status.mode);
    badge.textContent = status.label;
  }

  function bindUI() {
    if (typeof document === 'undefined') return;
    updateBadgeUI();
    root.addEventListener('online', updateBadgeUI);
    root.addEventListener('offline', updateBadgeUI);

    var badge = document.getElementById('mode-badge');
    var dialog = document.getElementById('auth-sync-dialog');
    var closeBtn = document.getElementById('auth-sync-close');
    var exportBtn = document.getElementById('auth-export-vault');
    var signOutBtn = document.getElementById('auth-signout-btn');
    var statusText = document.getElementById('auth-sync-status-text');
    var form = document.getElementById('auth-sync-form');

    function refreshDialog() {
      var st = getModeStatus();
      var cfg = getConfig();
      if (statusText) {
        if (st.mode === 'cloud-sync') {
          statusText.textContent = 'Signed in as ' + st.email + '. Local offline backup is active.';
        } else if (cfg.supabaseUrl && cfg.supabaseAnonKey) {
          statusText.textContent = 'Currently running 100% locally. Sign in below for optional $0 Supabase sync.';
        } else {
          statusText.textContent = 'Running 100% offline & local-only ($0 mode). Add Supabase free-tier env vars in self-hosting to enable cloud sync.';
        }
      }
      if (signOutBtn) signOutBtn.hidden = st.mode !== 'cloud-sync';
      if (form) form.hidden = !(cfg.supabaseUrl && cfg.supabaseAnonKey) || st.mode === 'cloud-sync';
    }

    if (badge && dialog && typeof dialog.showModal === 'function') {
      badge.addEventListener('click', function () {
        refreshDialog();
        dialog.showModal();
      });
    }
    if (closeBtn && dialog) {
      closeBtn.addEventListener('click', function () { dialog.close(); });
    }
    if (signOutBtn) {
      signOutBtn.addEventListener('click', function () {
        signOut();
        refreshDialog();
      });
    }
    if (exportBtn) {
      exportBtn.addEventListener('click', function () {
        var vault = root.EmploStartVault && typeof root.EmploStartVault.read === 'function'
          ? root.EmploStartVault.read()
          : {};
        var blob = new Blob([JSON.stringify(vault, null, 2)], { type: 'application/json' });
        var url = URL.createObjectURL(blob);
        var a = document.createElement('a');
        a.href = url;
        a.download = 'emplostart-local-vault.json';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
      });
    }
    if (form) {
      form.addEventListener('submit', async function (ev) {
        ev.preventDefault();
        var emailInput = document.getElementById('auth-sync-email');
        var passInput = document.getElementById('auth-sync-password');
        if (!emailInput || !emailInput.value.trim()) return;
        try {
          var res = await requestMagicLinkOrPasswordSignIn(
            emailInput.value.trim(),
            passInput ? passInput.value : ''
          );
          if (statusText) {
            statusText.textContent = res.signedIn ? 'Signed in and ready to sync.' : 'Check your email for the one-time login link.';
          }
          updateBadgeUI();
          refreshDialog();
        } catch (err) {
          if (statusText) statusText.textContent = err.message;
        }
      });
    }
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bindUI);
    else bindUI();
    if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator && /^https?:$/.test(root.location && root.location.protocol)) {
      root.addEventListener('load', function () {
        if (root.location && root.location.search && root.location.search.indexOf('reset-sw=1') !== -1) {
          navigator.serviceWorker.getRegistrations().then(function (regs) {
            return Promise.all(regs.map(function (r) { return r.unregister(); }));
          }).then(function () {
            if (typeof caches !== 'undefined' && caches.keys) {
              return caches.keys().then(function (keys) {
                return Promise.all(keys.map(function (k) { return caches.delete(k); }));
              });
            }
          }).then(function () {
            if (root.history && root.history.replaceState) {
              root.history.replaceState(null, '', root.location.pathname + root.location.hash);
            }
          }).catch(function () {});
          return;
        }
        navigator.serviceWorker.register('./sw.js').catch(function () {});
      });
    }
  }

  var api = {
    getConfig: getConfig,
    getModeStatus: getModeStatus,
    isSessionExpiring: isSessionExpiring,
    refreshAccessToken: refreshAccessToken,
    requestMagicLinkOrPasswordSignIn: requestMagicLinkOrPasswordSignIn,
    signOut: signOut,
    syncVaultPayload: syncVaultPayload,
    updateBadgeUI: updateBadgeUI
  };

  root.EmploStartAuth = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
