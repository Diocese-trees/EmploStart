import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import aiHandler from './api/ai.js';
import analyzeHandler from './api/analyze.js';
import convertHandler from './api/convert.js';
import parseHandler from './api/parse.js';

const ROOT_DIR = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 3000);
const HOST = '0.0.0.0';

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.pdf': 'application/pdf',
  '.csv': 'text/csv; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.yaml': 'text/yaml; charset=utf-8',
  '.yml': 'text/yaml; charset=utf-8'
};

const SECURITY_HEADERS = {
  'Content-Security-Policy':
    "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; font-src 'self'; connect-src 'self' https://generativelanguage.googleapis.com https://api.groq.com https://openrouter.ai https://*.supabase.co http://127.0.0.1:11434; object-src 'none'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'",
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'geolocation=(), microphone=(), camera=(), payment=(), usb=()',
  'Strict-Transport-Security': 'max-age=63072000; includeSubDomains; preload'
};

const BLOCKED_PREFIXES = ['/api/', '/node_modules/', '/tests/', '/tools/', '/server.mjs', '/package.json', '/package-lock.json'];

const API_ROUTES = {
  '/api/ai': aiHandler,
  '/api/analyze': analyzeHandler,
  '/api/convert': convertHandler,
  '/api/parse': parseHandler
};

function applySecurityHeaders(res) {
  for (const [key, value] of Object.entries(SECURITY_HEADERS)) {
    res.setHeader(key, value);
  }
}

function sendJson(res, status, payload) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store, private');
  res.setHeader('Pragma', 'no-cache');
  res.end(JSON.stringify(payload));
}

function resolveStaticPath(urlPath) {
  let decoded;
  try {
    decoded = decodeURIComponent(urlPath);
  } catch {
    return null;
  }
  if (decoded.includes('\0') || decoded.split('/').some((seg) => seg.startsWith('.') && seg !== '')) {
    return null;
  }
  if (BLOCKED_PREFIXES.some((prefix) => decoded === prefix.replace(/\/$/, '') || decoded.startsWith(prefix))) {
    return null;
  }

  const candidateRel = decoded === '/' ? 'index.html' : decoded.replace(/^\/+/, '');
  let target = path.resolve(ROOT_DIR, candidateRel);
  if (!target.startsWith(ROOT_DIR + path.sep)) return null;

  if (fs.existsSync(target) && fs.statSync(target).isFile()) {
    return target;
  }
  // Clean URL support (matches vercel.json cleanUrls: true)
  if (!path.extname(target)) {
    const htmlCandidate = target + '.html';
    if (htmlCandidate.startsWith(ROOT_DIR + path.sep) && fs.existsSync(htmlCandidate) && fs.statSync(htmlCandidate).isFile()) {
      return htmlCandidate;
    }
    const indexCandidate = path.join(target, 'index.html');
    if (indexCandidate.startsWith(ROOT_DIR + path.sep) && fs.existsSync(indexCandidate) && fs.statSync(indexCandidate).isFile()) {
      return indexCandidate;
    }
  }
  return null;
}

const server = http.createServer(async (req, res) => {
  applySecurityHeaders(res);

  const reqUrl = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
  const pathname = reqUrl.pathname;

  if (pathname === '/api/health') {
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      return sendJson(res, 405, { ok: false, error: 'Method Not Allowed' });
    }
    const geminiAvailable =
      process.env.EMPLOSTART_ALLOW_SERVER_AI === 'true' && Boolean(process.env.GEMINI_API_KEY);
    return sendJson(res, 200, {
      ok: true,
      geminiAvailable,
      model: geminiAvailable ? (process.env.EMPLOSTART_GEMINI_MODEL || 'gemini-3.5-flash-lite') : null
    });
  }

  const apiHandler = API_ROUTES[pathname];
  if (apiHandler) {
    try {
      await apiHandler(req, res);
    } catch (err) {
      if (!res.headersSent) {
        sendJson(res, 500, { ok: false, error: err?.message || 'Internal server error' });
      } else {
        res.end();
      }
    }
    return;
  }

  if (req.method !== 'GET' && req.method !== 'HEAD') {
    return sendJson(res, 405, { ok: false, error: 'Method Not Allowed' });
  }

  const filePath = resolveStaticPath(pathname);
  if (!filePath) {
    res.statusCode = 404;
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.end('Not found');
    return;
  }

  const ext = path.extname(filePath).toLowerCase();
  res.statusCode = 200;
  res.setHeader('Content-Type', MIME_TYPES[ext] || 'application/octet-stream');
  if (/\.(css|js|svg|png|jpg|jpeg|webp|woff2)$/.test(ext)) {
    res.setHeader('Cache-Control', 'public, max-age=86400, stale-while-revalidate=604800');
  } else if (pathname === '/sw.js' || ext === '.html') {
    res.setHeader('Cache-Control', 'no-cache');
  }

  if (req.method === 'HEAD') {
    res.end();
    return;
  }
  fs.createReadStream(filePath).pipe(res);
});

server.listen(PORT, HOST, () => {
  console.log(`EmploStart listening on http://${HOST}:${PORT}`);
});
