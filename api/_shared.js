export const MAX_BYTES = 5 * 1024 * 1024;

export function redactSensitiveData(text) {
  let out = String(text || '');
  out = out.replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, '[REDACTED_EMAIL]');
  out = out.replace(/(?:\+?\d{1,3}[\s.-]?)?(?:\(?\d{3,4}\)?[\s.-]?)?\d{3,4}[\s.-]?\d{4}/g, '[REDACTED_PHONE]');
  out = out.replace(/\b\d{5}-\d{7}-\d\b/g, '[REDACTED_ID]');
  return out;
}

export function neutralizeFormula(val) {
  const s = String(val || '');
  return /^[\t\r ]*[=+\-@]/.test(s) ? ("'" + s) : s;
}

export async function readJsonBody(req) {
  if (req && req.body && typeof req.body === 'object') return req.body;
  if (typeof req?.body === 'string') return JSON.parse(req.body || '{}');
  if (!req || typeof req[Symbol.asyncIterator] !== 'function') return {};
  const chunks = [];
  let total = 0;
  for await (const chunk of req) {
    total += chunk.length;
    if (total > MAX_BYTES * 1.45) {
      throw Object.assign(new Error('Request exceeds 5 MB safety limit'), { statusCode: 413 });
    }
    chunks.push(chunk);
  }
  const raw = Buffer.concat(chunks).toString('utf8');
  return raw ? JSON.parse(raw) : {};
}

export function sendJson(res, status, payload) {
  res.setHeader('Cache-Control', 'no-store, private');
  res.setHeader('Pragma', 'no-cache');
  if (typeof res.status === 'function' && typeof res.json === 'function') {
    return res.status(status).json(payload);
  }
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(payload));
}
