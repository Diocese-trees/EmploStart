/*
 * EmploStart: $0 Multi-Provider AI Router & Gemini Conversational Layer
 * Priority & Free Options: deterministic (offline) -> ollama_local -> groq_free -> openrouter_free -> gemini_free
 * Security: PII redaction before cloud calls, sessionStorage-only API keys, zero disk key persistence.
 * Pure DOM creation only.
 */
(function (root) {
  'use strict';

  var KEY_STORE_PREFIX = 'emplostart:session_key:';
  var ROUTE_PROVIDERS = {
    ollama_local: {
      id: 'ollama_local',
      label: 'Local Ollama ($0 Offline)',
      endpoint: 'http://127.0.0.1:11434/api/chat',
      model: 'llama3.2:3b',
      requiresKey: false,
      isCloud: false
    },
    groq_free: {
      id: 'groq_free',
      label: 'Groq Free Tier ($0)',
      endpoint: 'https://api.groq.com/openai/v1/chat/completions',
      model: 'llama-3.1-8b-instant',
      requiresKey: true,
      isCloud: true
    },
    openrouter_free: {
      id: 'openrouter_free',
      label: 'OpenRouter Free ($0)',
      endpoint: 'https://openrouter.ai/api/v1/chat/completions',
      model: 'meta-llama/llama-3.2-3b-instruct:free',
      requiresKey: true,
      isCloud: true
    },
    gemini_free: {
      id: 'gemini_free',
      label: 'Google Gemini Free API ($0)',
      endpoint: 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent',
      model: 'gemini-2.5-flash',
      requiresKey: true,
      isCloud: true
    }
  };

  var ROUTE_ORDER = ['ollama_local', 'groq_free', 'openrouter_free', 'gemini_free'];
  var cachedContextSig = '';
  var cachedContextText = '';
  var conversationHistory = [];

  function redactSensitiveData(text) {
    return String(text || '')
      .replace(/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi, '[REDACTED_EMAIL]')
      .replace(/\b\d{5}-\d{7}-\d\b/g, '[REDACTED_ID]')
      .replace(/\b\d{3}-\d{2}-\d{4}\b/g, '[REDACTED_ID]')
      .replace(/(?:\+?\d[\d\s().-]{7,}\d)/g, '[REDACTED_PHONE]');
  }

  function setSessionKey(providerId, key) {
    try {
      if (typeof sessionStorage === 'undefined') return;
      var k = KEY_STORE_PREFIX + String(providerId || '');
      var clean = String(key || '').trim();
      if (!clean) sessionStorage.removeItem(k);
      else sessionStorage.setItem(k, clean);
    } catch (_e) {
      /* ignore sessionStorage errors */
    }
  }

  function getSessionKey(providerId) {
    try {
      if (typeof sessionStorage === 'undefined') return '';
      return String(sessionStorage.getItem(KEY_STORE_PREFIX + String(providerId || '')) || '').trim();
    } catch (_e) {
      return '';
    }
  }

  function wipeSessionKeys() {
    ROUTE_ORDER.forEach(function (id) { setSessionKey(id, ''); });
    conversationHistory = [];
  }

  function getFastContext(redactPii) {
    var raw = (root.EmploStartContext && typeof root.EmploStartContext.getCombinedContextText === 'function')
      ? root.EmploStartContext.getCombinedContextText()
      : '';
    var sig = (redactPii ? '1:' : '0:') + raw.length + ':' + raw.slice(0, 64);
    if (sig === cachedContextSig) return cachedContextText;
    cachedContextSig = sig;
    cachedContextText = redactPii ? redactSensitiveData(raw) : raw;
    return cachedContextText;
  }

  function buildGeminiPayload(message, history, contextText) {
    var systemText = 'You are EmploStart Career Advisor. Answer concisely in plain language using ONLY verified context provided below. Never invent metrics, companies, or salaries.\n\nActive Context:\n' + (contextText || 'None provided yet.');
    var contents = (Array.isArray(history) ? history.slice(-8) : []).map(function (turn) {
      return {
        role: turn.role === 'assistant' || turn.role === 'model' ? 'model' : 'user',
        parts: [{ text: String(turn.text || '') }]
      };
    });
    contents.push({ role: 'user', parts: [{ text: String(message || '') }] });
    return {
      systemInstruction: { parts: [{ text: systemText }] },
      contents: contents,
      generationConfig: { temperature: 0.2, maxOutputTokens: 450 }
    };
  }

  function selectProvider(preferredId, explicitKey) {
    if (preferredId && preferredId !== 'auto' && ROUTE_PROVIDERS[preferredId]) {
      var chosen = ROUTE_PROVIDERS[preferredId];
      var key = explicitKey || getSessionKey(preferredId);
      if (!chosen.requiresKey || key) return { provider: chosen, apiKey: key };
    }
    for (var i = 0; i < ROUTE_ORDER.length; i++) {
      var id = ROUTE_ORDER[i];
      var p = ROUTE_PROVIDERS[id];
      var k = explicitKey || getSessionKey(id);
      if (p.requiresKey && k) return { provider: p, apiKey: k };
    }
    return { provider: null, apiKey: '' };
  }

  async function converse(opts) {
    var o = opts || {};
    var userMsg = String(o.message || '').trim();
    if (!userMsg) return { ok: false, reason: 'empty-message' };

    var redact = o.redactPii !== false;
    var contextText = getFastContext(redact);
    var safeMsg = redact ? redactSensitiveData(userMsg) : userMsg;

    if (!o.aiEnabled) {
      var localReply = (root.EmploStartCoach && typeof root.EmploStartCoach.answer === 'function')
        ? root.EmploStartCoach.answer(userMsg, { persona: '' })
        : { reply: 'AI mode is off. Enable AI and select a $0 free provider (Gemini, Groq, OpenRouter, or local Ollama) to start an AI conversation.' };
      return { ok: true, mode: 'deterministic', redacted: redact, reply: localReply.reply || String(localReply) };
    }

    var route = selectProvider(o.providerId || 'auto', o.apiKey || '');
    var allowServerKey = true;
    try {
      if (typeof document !== 'undefined') {
        var srvChk = document.getElementById('settings-server-key-toggle');
        if (srvChk && !srvChk.checked) allowServerKey = false;
      }
      if (typeof localStorage !== 'undefined' && localStorage.getItem('emplostart:allow_server_key:v1') === '0') {
        allowServerKey = false;
      }
    } catch (_eSrv) {}

    // When running online without a user-pasted session key, try Vercel's server-side env proxy (/api/ai)
    if (allowServerKey && !route.apiKey && (!route.provider || route.provider.id === 'ollama_local') &&
        typeof fetch === 'function' && root.location && /^https?:$/.test(root.location.protocol)) {
      try {
        var srvRes = await fetch('/api/ai', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            message: safeMsg,
            contextText: contextText,
            provider: o.providerId === 'gemini_free' || o.providerId === 'groq_free' || o.providerId === 'openrouter_free' ? o.providerId : 'auto',
            redactPii: redact,
            allowServerKey: true
          })
        });
        if (srvRes.ok) {
          var srvData = await srvRes.json();
          if (srvData && srvData.mode && srvData.mode !== 'deterministic' && srvData.reply) {
            conversationHistory.push({ role: 'user', text: safeMsg });
            conversationHistory.push({ role: 'model', text: srvData.reply });
            return srvData;
          }
        }
      } catch (_proxyFallback) {}
    }

    if (!route.provider) {
      return {
        ok: true,
        mode: 'deterministic',
        redacted: redact,
        reply: 'No $0 API key is set in this session. Enter a free Gemini, Groq, or OpenRouter key, or use Local Ollama.'
      };
    }

    var p = route.provider;
    try {
      var endpoint = p.endpoint;
      var headers = { 'Content-Type': 'application/json' };
      var bodyObj;

      if (p.id === 'gemini_free') {
        endpoint = p.endpoint + '?key=' + encodeURIComponent(route.apiKey);
        bodyObj = buildGeminiPayload(safeMsg, conversationHistory, contextText);
      } else {
        if (route.apiKey) headers.Authorization = 'Bearer ' + route.apiKey;
        var msgs = [{ role: 'system', content: 'You are EmploStart Career Advisor. Answer concisely using ONLY verified context:\n' + (contextText || 'None.') }];
        conversationHistory.slice(-8).forEach(function (t) {
          msgs.push({ role: t.role === 'model' ? 'assistant' : 'user', content: t.text });
        });
        msgs.push({ role: 'user', content: safeMsg });
        bodyObj = { model: p.model, temperature: 0.2, messages: msgs };
        if (p.id === 'ollama_local') bodyObj.stream = false;
      }

      var controller = (typeof AbortController !== 'undefined') ? new AbortController() : null;
      var timeoutId = controller ? setTimeout(function () { controller.abort(); }, 15000) : null;
      var res;
      try {
        var fetchOpts = { method: 'POST', headers: headers, body: JSON.stringify(bodyObj) };
        if (controller) fetchOpts.signal = controller.signal;
        res = await fetch(endpoint, fetchOpts);
      } finally {
        if (timeoutId) clearTimeout(timeoutId);
      }
      if (!res.ok) throw new Error('HTTP ' + res.status);
      var data = await res.json();

      var replyText = '';
      if (p.id === 'gemini_free') {
        replyText = (data.candidates && data.candidates[0] && data.candidates[0].content && data.candidates[0].content.parts[0].text) || '';
      } else if (p.id === 'ollama_local') {
        replyText = (data.message && data.message.content) || '';
      } else {
        replyText = (data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content) || '';
      }

      conversationHistory.push({ role: 'user', text: safeMsg });
      conversationHistory.push({ role: 'model', text: replyText.trim() });

      return { ok: true, mode: p.id, redacted: redact, reply: replyText.trim() };
    } catch (err) {
      return {
        ok: true,
        mode: 'deterministic-fallback',
        redacted: redact,
        error: String((err && err.message) || err),
        reply: 'Provider unavailable (' + String((err && err.message) || 'network') + '). Your context remains safe locally.'
      };
    }
  }

  function bindRouterUI() {
    if (typeof document === 'undefined') return;
    var providerSel = document.getElementById('ai-provider-select');
    var keyInput = document.getElementById('ai-session-key');
    var wipeBtn = document.getElementById('ai-wipe-keys');
    var statusEl = document.getElementById('settings-tune-status');

    if (keyInput) {
      keyInput.addEventListener('change', function () {
        var pid = (providerSel && providerSel.value !== 'auto') ? providerSel.value : 'gemini_free';
        setSessionKey(pid, keyInput.value.trim());
        if (statusEl) statusEl.textContent = 'Session API key saved in browser memory only.';
      });
    }

    var directKeyInput = document.getElementById('gemini-direct-key');
    var connectTestBtn = document.getElementById('gemini-connect-test');
    var connectStatus = document.getElementById('gemini-connect-status');
    if (connectTestBtn && directKeyInput) {
      connectTestBtn.addEventListener('click', async function () {
        var key = directKeyInput.value.trim();
        if (!key) {
          if (connectStatus) connectStatus.textContent = 'Paste a Google AI Studio key (starting with AIza...) first.';
          return;
        }
        if (connectStatus) connectStatus.textContent = 'Testing connection to Gemini 2.5 Flash...';
        setSessionKey('gemini_free', key);
        if (keyInput) keyInput.value = key;
        if (providerSel) providerSel.value = 'gemini_free';
        var aiToggle = document.getElementById('settings-ai-toggle');
        if (aiToggle) aiToggle.checked = true;
        try { localStorage.setItem('emplostart:ai_opt_in:v1', '1'); } catch (_eOpt) {}

        var testRes = await converse({
          message: 'Reply with the single word: Ready.',
          aiEnabled: true,
          providerId: 'gemini_free',
          apiKey: key,
          redactPii: true
        });
        if (testRes && testRes.mode === 'gemini_free') {
          if (connectStatus) connectStatus.textContent = 'Connected to Gemini 2.5 Flash ($0). Helping Hand and Run with AI are live.';
        } else {
          if (connectStatus) connectStatus.textContent = 'Could not verify key (' + ((testRes && testRes.error) || 'check AIza... key permissions') + ').';
        }
      });
    }

    if (wipeBtn) {
      wipeBtn.addEventListener('click', function () {
        wipeSessionKeys();
        if (keyInput) keyInput.value = '';
        if (directKeyInput) directKeyInput.value = '';
        if (connectStatus) connectStatus.textContent = 'Status: Session key wiped.';
        if (statusEl) statusEl.textContent = 'Session API keys and conversation history wiped from memory.';
      });
    }
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bindRouterUI);
    else bindRouterUI();
  }

  var api = {
    ROUTE_PROVIDERS: ROUTE_PROVIDERS,
    ROUTE_ORDER: ROUTE_ORDER,
    redactSensitiveData: redactSensitiveData,
    setSessionKey: setSessionKey,
    getSessionKey: getSessionKey,
    wipeSessionKeys: wipeSessionKeys,
    buildGeminiPayload: buildGeminiPayload,
    selectProvider: selectProvider,
    converse: converse
  };

  root.EmploStartAiRouter = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
