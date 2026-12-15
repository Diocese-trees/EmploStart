import { z } from 'zod';
import { readJsonBody, redactSensitiveData, sendJson } from './_shared.js';

const AiRequestSchema = z.object({
  message: z.string().min(1).max(8000),
  contextText: z.string().max(12000).optional().default(''),
  provider: z.enum(['auto', 'gemini_free', 'groq_free', 'openrouter_free', 'hf_free']).optional().default('auto'),
  redactPii: z.boolean().optional().default(true),
  allowServerKey: z.boolean().optional().default(true)
});

function pickServerProvider(preferred) {
  const providers = [
    {
      id: 'gemini_free',
      key: process.env.GEMINI_API_KEY || '',
      endpoint: 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent'
    },
    {
      id: 'groq_free',
      key: process.env.GROQ_API_KEY || '',
      endpoint: 'https://api.groq.com/openai/v1/chat/completions',
      model: 'llama-3.3-70b-versatile'
    },
    {
      id: 'openrouter_free',
      key: process.env.OPENROUTER_API_KEY || '',
      endpoint: 'https://openrouter.ai/api/v1/chat/completions',
      model: 'meta-llama/llama-3.3-70b-instruct:free'
    },
    {
      id: 'hf_free',
      key: process.env.HF_TOKEN || '',
      endpoint: 'https://router.huggingface.co/v1/chat/completions',
      model: 'meta-llama/Llama-3.1-8B-Instruct'
    }
  ];

  if (preferred && preferred !== 'auto') {
    const chosen = providers.find((p) => p.id === preferred && p.key);
    if (chosen) return chosen;
  }
  return providers.find((p) => Boolean(p.key)) || null;
}

export async function runServerAi(input, fetchFn = globalThis.fetch) {
  const reqData = AiRequestSchema.parse(input);
  const safeMsg = reqData.redactPii ? redactSensitiveData(reqData.message) : reqData.message;
  const safeCtx = reqData.redactPii ? redactSensitiveData(reqData.contextText) : reqData.contextText;

  if (!reqData.allowServerKey || process.env.EMPLOSTART_ALLOW_SERVER_AI === 'false') {
    return {
      ok: true,
      mode: 'deterministic',
      redacted: reqData.redactPii,
      reply: 'Server API key is turned Off. Running deterministically in local mode.'
    };
  }

  const provider = pickServerProvider(reqData.provider);
  if (!provider) {
    return {
      ok: true,
      mode: 'deterministic',
      redacted: reqData.redactPii,
      reply: 'Server AI keys are not configured. Set GEMINI_API_KEY, GROQ_API_KEY, OPENROUTER_API_KEY, or HF_TOKEN in Vercel env, or paste a free session key in Settings.'
    };
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12000);
  try {
    let url = provider.endpoint;
    const headers = { 'Content-Type': 'application/json' };
    let bodyObj;

    if (provider.id === 'gemini_free') {
      const isExpressKey = provider.key.startsWith('AQ.');
      url = isExpressKey
        ? ('https://aiplatform.googleapis.com/v1/publishers/google/models/gemini-2.5-flash:generateContent?key=' + encodeURIComponent(provider.key))
        : (provider.endpoint + '?key=' + encodeURIComponent(provider.key));
      bodyObj = {
        systemInstruction: {
          parts: [{
            text: 'You are Emplobot for EmploStart. Reply in 2 to 4 direct sentences grounded ONLY in verified candidate context. Never invent salaries or metrics. Context:\n' + (safeCtx || 'None')
          }]
        },
        contents: [{ role: 'user', parts: [{ text: safeMsg }] }],
        generationConfig: { temperature: 0.2, maxOutputTokens: 320 }
      };
    } else {
      headers.Authorization = 'Bearer ' + provider.key;
      bodyObj = {
        model: provider.model,
        temperature: 0.2,
        max_tokens: 320,
        messages: [
          {
            role: 'system',
            content: 'You are Emplobot for EmploStart. Reply in 2 to 4 direct sentences grounded ONLY in verified candidate context. Never invent salaries or metrics. Context:\n' + (safeCtx || 'None')
          },
          { role: 'user', content: safeMsg }
        ]
      };
    }

    const res = await fetchFn(url, {
      method: 'POST',
      headers,
      body: JSON.stringify(bodyObj),
      signal: controller.signal
    });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const data = await res.json();

    const reply = provider.id === 'gemini_free'
      ? (data?.candidates?.[0]?.content?.parts?.[0]?.text || '')
      : (data?.choices?.[0]?.message?.content || '');

    return {
      ok: true,
      mode: provider.id,
      redacted: reqData.redactPii,
      reply: String(reply || 'No reply received from provider.').trim()
    };
  } catch (err) {
    return {
      ok: true,
      mode: 'deterministic-fallback',
      redacted: reqData.redactPii,
      error: String(err?.message || err),
      reply: 'Server Gemini key returned an error. Set a valid Google AI Studio AIza... key as GEMINI_API_KEY in Vercel, or switch AI Mode Off for deterministic local tools.'
    };
  } finally {
    clearTimeout(timeout);
  }
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return sendJson(res, 405, { ok: false, error: 'Method Not Allowed' });
  }
  try {
    const body = await readJsonBody(req);
    const result = await runServerAi(body);
    return sendJson(res, 200, result);
  } catch (err) {
    const code = err?.name === 'ZodError' ? 400 : 500;
    return sendJson(res, code, { ok: false, error: err?.message || 'AI proxy error' });
  }
}
