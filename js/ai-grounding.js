/*
 * EmploStart Phase 4 (Experimental Grounding Helper): $0 Free-Tier AI Adapter & Strict Zero-Hallucination Validator
 * Note: Primary Alpha conversational routing is handled by js/ai-router.js; this module remains isolated for grounded bullet checks.
 * Supports: Groq Free Tier, Google Gemini AI Studio Free Tier, Local Ollama ($0 offline)
 * Every AI suggestion must cite a verbatim source_quote and introduce zero fabricated numbers/metrics.
 * Falls back automatically to deterministic EmploStartPilot outputs.
 */
(function (root) {
  'use strict';

  var PROVIDERS = {
    groq_free: {
      id: 'groq_free',
      label: 'Groq Free Tier ($0)',
      endpoint: 'https://api.groq.com/openai/v1/chat/completions',
      model: 'llama-3.1-8b-instant',
      requiresKey: true
    },
    gemini_free: {
      id: 'gemini_free',
      label: 'Google Gemini Free Tier ($0)',
      endpoint: 'https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent',
      model: 'gemini-3.5-flash-lite',
      requiresKey: true
    },
    ollama_local: {
      id: 'ollama_local',
      label: 'Local Ollama ($0 Offline)',
      endpoint: 'http://127.0.0.1:11434/api/chat',
      model: 'llama3.2:3b',
      requiresKey: false
    }
  };

  function norm(str) {
    return String(str || '').toLowerCase().replace(/\s+/g, ' ').trim();
  }

  function extractNumbers(str) {
    var matches = String(str || '').match(/\d+(?:[.,]\d+)?/g);
    return matches ? matches : [];
  }

  function buildCorpusText(profile) {
    var p = profile || {};
    var parts = [p.rawText || '', p.summary || ''];
    var id = p.identity || {};
    parts.push(id.name || '', id.headline || '', id.location || '');
    if (Array.isArray(p.skills)) parts.push(p.skills.join(' '));
    if (Array.isArray(p.education)) parts.push(p.education.join(' '));
    if (Array.isArray(p.experience)) {
      p.experience.forEach(function (e) {
        parts.push(typeof e === 'string' ? e : ((e && e.text) || ''));
      });
    }
    if (Array.isArray(p.projects)) {
      p.projects.forEach(function (pr) {
        parts.push((pr && pr.title) || '', (pr && pr.org) || '', (pr && pr.impact) || '');
      });
    }
    return norm(parts.join(' '));
  }

  function validateGroundedOutput(aiOutput, candidateProfile) {
    var out = aiOutput || {};
    var bullets = Array.isArray(out.bullets) ? out.bullets : [];
    var corpus = buildCorpusText(candidateProfile);
    var corpusNums = extractNumbers(corpus);

    var verified = [];
    var rejected = [];

    bullets.forEach(function (item) {
      var text = String((item && item.text) || '').trim();
      var quote = String((item && item.source_quote) || '').trim();
      var quoteNorm = norm(quote);

      if (!text || quoteNorm.length < 6 || corpus.indexOf(quoteNorm) === -1) {
        rejected.push({ text: text, source_quote: quote, reason: 'missing-or-unverified-source-quote' });
        return;
      }

      var textNums = extractNumbers(text);
      var inventedNum = textNums.find(function (n) { return corpusNums.indexOf(n) === -1; });
      if (inventedNum) {
        rejected.push({ text: text, source_quote: quote, reason: 'ungrounded-number:' + inventedNum });
        return;
      }

      verified.push({ text: text, source_quote: quote, verified: true });
    });

    return {
      status: rejected.length === 0 ? 'verified' : (verified.length > 0 ? 'partial-sanitized' : 'fallback-deterministic'),
      verifiedBullets: verified,
      rejectedItems: rejected,
      hallucinationBlockedCount: rejected.length
    };
  }

  function buildGroundedPrompt(candidateProfile, taskKey, targetRole) {
    return {
      task: String(taskKey || 'master_cv'),
      targetRole: String(targetRole || ''),
      systemInstruction: 'Return strict JSON {"bullets":[{"text":"...","source_quote":"..."}]}. Use ONLY facts in source_facts. Every bullet must include an exact verbatim source_quote from source_facts. Never invent companies, titles, dates, skills, or numbers.',
      source_facts: {
        identity: (candidateProfile && candidateProfile.identity) || {},
        skills: (candidateProfile && candidateProfile.skills) || [],
        experience: (candidateProfile && candidateProfile.experience) || [],
        summary: (candidateProfile && candidateProfile.summary) || ''
      }
    };
  }

  async function runGroundedPilotAi(opts) {
    var o = opts || {};
    var profile = o.profile || {};
    var providerId = o.providerId || 'ollama_local';
    var provider = PROVIDERS[providerId];
    var apiKey = String(o.apiKey || '').trim();

    if (!o.consentGranted || !provider || (provider.requiresKey && !apiKey)) {
      var fallback = root.EmploStartPilot ? root.EmploStartPilot.buildMasterCv(profile, o.targetRole) : { verifiedBullets: [] };
      return { ok: true, mode: 'deterministic-fallback', validation: { status: 'fallback-deterministic', hallucinationBlockedCount: 0 }, data: fallback };
    }

    var promptPayload = buildGroundedPrompt(profile, o.taskKey, o.targetRole);
    try {
      var endpoint = provider.endpoint;
      var headers = { 'Content-Type': 'application/json' };
      var bodyObj;

      if (providerId === 'gemini_free') {
        endpoint = provider.endpoint + '?key=' + encodeURIComponent(apiKey);
        bodyObj = {
          contents: [{ parts: [{ text: promptPayload.systemInstruction + '\n' + JSON.stringify(promptPayload.source_facts) }] }],
          generationConfig: { responseMimeType: 'application/json', temperature: 0.1 }
        };
      } else if (providerId === 'groq_free') {
        headers.Authorization = 'Bearer ' + apiKey;
        bodyObj = {
          model: provider.model,
          temperature: 0.1,
          response_format: { type: 'json_object' },
          messages: [
            { role: 'system', content: promptPayload.systemInstruction },
            { role: 'user', content: JSON.stringify(promptPayload.source_facts) }
          ]
        };
      } else {
        bodyObj = {
          model: provider.model,
          stream: false,
          format: 'json',
          messages: [
            { role: 'system', content: promptPayload.systemInstruction },
            { role: 'user', content: JSON.stringify(promptPayload.source_facts) }
          ]
        };
      }

      var res = await fetch(endpoint, { method: 'POST', headers: headers, body: JSON.stringify(bodyObj) });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      var rawJson = await res.json();
      var textOut = '';
      if (providerId === 'gemini_free') {
        textOut = rawJson.candidates && rawJson.candidates[0] && rawJson.candidates[0].content && rawJson.candidates[0].content.parts[0].text;
      } else if (providerId === 'groq_free') {
        textOut = rawJson.choices && rawJson.choices[0] && rawJson.choices[0].message && rawJson.choices[0].message.content;
      } else {
        textOut = rawJson.message && rawJson.message.content;
      }

      var parsed = JSON.parse(textOut || '{}');
      var validation = validateGroundedOutput(parsed, profile);
      return { ok: true, mode: providerId, validation: validation, data: validation.verifiedBullets };
    } catch (err) {
      var fb = root.EmploStartPilot ? root.EmploStartPilot.buildMasterCv(profile, o.targetRole) : { verifiedBullets: [] };
      return { ok: true, mode: 'deterministic-fallback', error: String(err && err.message || err), validation: { status: 'fallback-deterministic', hallucinationBlockedCount: 0 }, data: fb };
    }
  }

  var api = {
    PROVIDERS: PROVIDERS,
    buildCorpusText: buildCorpusText,
    buildGroundedPrompt: buildGroundedPrompt,
    validateGroundedOutput: validateGroundedOutput,
    runGroundedPilotAi: runGroundedPilotAi
  };

  root.EmploStartGrounding = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
