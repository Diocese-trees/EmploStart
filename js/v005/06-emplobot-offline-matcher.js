/* Emplobot v0.05 — Offline Intent Matcher + /api/ai Fallback (DOM-safe textContent only) */
(function (global) {
  'use strict';

  var DATASET_URL = './data/emplobot-offline.json';
  var AI_ENDPOINT = '/api/ai';
  var cachedDataset = null;
  var loadPromise = null;

  function loadOfflineDataset() {
    if (cachedDataset) return Promise.resolve(cachedDataset);
    if (loadPromise) return loadPromise;
    loadPromise = fetch(DATASET_URL, { cache: 'default' })
      .then(function (res) { if (!res.ok) throw new Error('HTTP ' + res.status); return res.json(); })
      .then(function (data) { cachedDataset = data; return data; })
      .catch(function () { loadPromise = null; return null; });
    return loadPromise;
  }

  function normalize(text) {
    return String(text || '').toLowerCase().replace(/[^a-z0-9\s-]/g, ' ').replace(/\s+/g, ' ').trim();
  }

  function matchOfflineIntent(query, dataset) {
    if (!dataset || !Array.isArray(dataset.intents)) return null;
    var clean = normalize(query);
    if (!clean) return null;
    var queryTokens = clean.split(' ');
    var bestIntent = null;
    var bestScore = 0;

    for (var i = 0; i < dataset.intents.length; i++) {
      var intent = dataset.intents[i];
      var keywords = Array.isArray(intent.keywords) ? intent.keywords : [];
      var score = 0;
      for (var k = 0; k < keywords.length; k++) {
        var kw = normalize(keywords[k]);
        if (!kw) continue;
        if (clean === kw) score += 10;
        else if (clean.indexOf(kw) !== -1) score += kw.indexOf(' ') !== -1 ? 5 : 2;
        else if (kw.indexOf(' ') === -1 && queryTokens.indexOf(kw) !== -1) score += 2;
      }
      if (score > bestScore) { bestScore = score; bestIntent = intent; }
    }
    return bestScore > 0 ? bestIntent : null;
  }

  function handleNudgeAction(target, onPrompt, onNavigate) {
    if (!target) return;
    if (target.indexOf('prompt:') === 0 && typeof onPrompt === 'function') onPrompt(target.slice(7).trim());
    else if (typeof onNavigate === 'function') onNavigate(target);
    else if (target.charAt(0) === '#') global.location.hash = target;
  }

  function renderBotReply(container, payload, options) {
    var opts = options || {};
    var bubble = document.createElement('div');
    bubble.className = 'emplobot-msg emplobot-msg--bot';

    var badge = document.createElement('span');
    badge.className = 'emplobot-badge';
    badge.textContent = opts.modeBadge || 'Offline Brain';
    bubble.appendChild(badge);

    if (payload.one_liner) {
      var hook = document.createElement('p');
      hook.className = 'emplobot-one-liner';
      hook.textContent = payload.one_liner;
      bubble.appendChild(hook);
    }

    var body = document.createElement('p');
    body.className = 'emplobot-answer';
    body.textContent = payload.straight_answer || '';
    bubble.appendChild(body);

    if (payload.nudge && payload.nudge.label) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'emplobot-nudge-btn';
      btn.textContent = payload.nudge.label;
      btn.addEventListener('click', function () { handleNudgeAction(payload.nudge.target, opts.onPrompt, opts.onNavigate); });
      bubble.appendChild(btn);
    }

    container.appendChild(bubble);
    container.scrollTop = container.scrollHeight;
    return bubble;
  }

  function fetchServerAiReply(query) {
    if (!navigator.onLine) return Promise.resolve(null);
    return fetch(AI_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt: query })
    })
      .then(function (res) { return res.ok ? res.json() : null; })
      .then(function (data) {
        if (!data || (!data.reply && !data.text)) return null;
        return { one_liner: '', straight_answer: data.reply || data.text, nudge: null };
      })
      .catch(function () { return null; });
  }

  function ask(userText, container, options) {
    var opts = options || {};
    var query = String(userText || '').trim();
    if (!query || !container) return Promise.resolve(null);

    return loadOfflineDataset().then(function (dataset) {
      var persona = (dataset && dataset.persona) || {};
      var offlineBadge = persona.mode_badge_offline || 'Offline Brain';
      var onlineBadge = persona.mode_badge_online || 'AI Enhanced';
      var matched = matchOfflineIntent(query, dataset);

      if (matched && !opts.preferOnline) {
        return renderBotReply(container, matched, { modeBadge: offlineBadge, onPrompt: opts.onPrompt, onNavigate: opts.onNavigate });
      }
      return fetchServerAiReply(query).then(function (aiReply) {
        if (aiReply) {
          return renderBotReply(container, aiReply, { modeBadge: onlineBadge, onPrompt: opts.onPrompt, onNavigate: opts.onNavigate });
        }
        var finalPayload = matched || (dataset && dataset.fallback) || {
          one_liner: 'My brain just buffered on that one.',
          straight_answer: 'I am running offline right now and could not match that prompt.',
          nudge: null
        };
        return renderBotReply(container, finalPayload, { modeBadge: offlineBadge, onPrompt: opts.onPrompt, onNavigate: opts.onNavigate });
      });
    });
  }

  global.EmplobotOffline = { load: loadOfflineDataset, match: matchOfflineIntent, ask: ask };
})(window);
