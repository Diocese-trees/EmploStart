import { z } from 'zod';
import { readJsonBody, redactSensitiveData, sendJson } from './_shared.js';

const GEMINI_MODEL = process.env.EMPLOSTART_GEMINI_MODEL || 'gemini-3.5-flash-lite';
const GEMINI_ENDPOINT = 'https://generativelanguage.googleapis.com/v1beta/models/' + GEMINI_MODEL + ':generateContent';

const rateBuckets = new Map();
const RATE_WINDOW_MS = 10 * 60 * 1000;
const RATE_MAX_REQUESTS = 20;

function checkRateLimit(clientIp) {
  const now = Date.now();
  const key = String(clientIp || 'unknown');
  const entry = rateBuckets.get(key);
  if (!entry || now - entry.start > RATE_WINDOW_MS) {
    rateBuckets.set(key, { start: now, count: 1 });
    return true;
  }
  if (entry.count >= RATE_MAX_REQUESTS) return false;
  entry.count += 1;
  return true;
}

const AiRequestSchema = z.object({
  message: z.string().min(1).max(8000),
  contextText: z.string().max(12000).optional().default(''),
  provider: z.enum(['auto', 'gemini_free', 'groq_free', 'openrouter_free', 'hf_free']).optional().default('auto'),
  redactPii: z.boolean().optional().default(true),
  allowServerKey: z.boolean().optional().default(false)
});

function pickServerProvider(preferred) {
  const providers = [
    {
      id: 'gemini_free',
      key: process.env.GEMINI_API_KEY || '',
      endpoint: GEMINI_ENDPOINT,
      model: GEMINI_MODEL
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

  if (process.env.EMPLOSTART_ALLOW_SERVER_AI !== 'true' || !reqData.allowServerKey) {
    return {
      ok: true,
      mode: 'deterministic',
      redacted: reqData.redactPii,
      reply: 'Server API key is disabled by deployment policy or local toggle. Running deterministically in local mode.'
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
      url = provider.endpoint;
      headers['x-goog-api-key'] = provider.key;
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
  const requiredToken = process.env.EMPLOSTART_SERVER_AI_TOKEN || '';
  if (requiredToken) {
    const authHeader = String(req.headers?.authorization || '');
    const bearer = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    const tokenHeader = String(req.headers?.['x-emplostart-ai-token'] || '').trim();
    if (bearer !== requiredToken && tokenHeader !== requiredToken) {
      return sendJson(res, 401, { ok: false, error: 'Unauthorized server AI request' });
    }
  }
  const clientIp = req.headers?.['x-forwarded-for'] || req.socket?.remoteAddress || 'unknown';
  if (!checkRateLimit(clientIp)) {
    return sendJson(res, 429, { ok: false, error: 'Server AI rate limit exceeded' });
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
