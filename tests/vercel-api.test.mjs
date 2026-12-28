import test from 'node:test';
import assert from 'node:assert/strict';
import { parseDocumentPayload } from '../api/parse.js';
import { analyzeCandidateFit } from '../api/analyze.js';
import { runServerAi } from '../api/ai.js';
import { convertDocument } from '../api/convert.js';

test('Vercel API: parseDocumentPayload parses CSV with PapaParse and neutralizes formulas', async () => {
  const csv = '\uFEFFProject,Company,Impact,Skills\r\n"Invoice Tool","SME","Cut cycle by 40%","SQL, Node"\r\n"=CMD()","X","+SUM(A1)","Excel"\r\n';
  const out = await parseDocumentPayload({
    fileName: 'portfolio.csv',
    mimeType: 'text/csv',
    contentBase64: Buffer.from(csv, 'utf8').toString('base64')
  });
  assert.equal(out.engine, 'vercel-papaparse');
  assert.equal(out.projects.length, 2);
  assert.equal(out.projects[1].title, "'=CMD()");
});

test('Vercel API: parseDocumentPayload rejects oversized payloads (>5MB)', async () => {
  const big = Buffer.alloc(5 * 1024 * 1024 + 32, 65).toString('base64');
  await assert.rejects(
    () => parseDocumentPayload({ fileName: 'huge.txt', contentBase64: big }),
    /5 MB/
  );
});

test('Vercel API: analyzeCandidateFit computes TF-IDF overlap and readiness band deterministically', () => {
  const res = analyzeCandidateFit({
    resumeText: 'Backend engineer building Laravel REST APIs, PostgreSQL schemas, and unit tests. Reduced latency by 35% across 4 services.',
    jdText: 'Looking for Backend engineer with Laravel, REST APIs, PostgreSQL, and automated unit tests.',
    targetRole: 'Backend Engineer'
  });
  assert.equal(res.engine, 'js-tfidf-deterministic');
  assert.ok(res.matchedKeywords.includes('laravel'));
  assert.ok(res.quantifiedLinesCount >= 1);
  assert.ok(['Competitive', 'Evidence-Backed', 'Developing', 'Foundation'].includes(res.readinessBand));
});

test('Vercel API: runServerAi redacts PII and falls back cleanly when no server env keys exist', async () => {
  const prevGemini = process.env.GEMINI_API_KEY;
  const prevGroq = process.env.GROQ_API_KEY;
  const prevOr = process.env.OPENROUTER_API_KEY;
  const prevHf = process.env.HF_TOKEN;
  delete process.env.GEMINI_API_KEY;
  delete process.env.GROQ_API_KEY;
  delete process.env.OPENROUTER_API_KEY;
  delete process.env.HF_TOKEN;
  try {
    const out = await runServerAi({
      message: 'Review CV for test@example.com or +92-300-1234567',
      redactPii: true
    });
    assert.equal(out.mode, 'deterministic');
    assert.equal(out.redacted, true);
  } finally {
    if (prevGemini !== undefined) process.env.GEMINI_API_KEY = prevGemini;
    if (prevGroq !== undefined) process.env.GROQ_API_KEY = prevGroq;
    if (prevOr !== undefined) process.env.OPENROUTER_API_KEY = prevOr;
    if (prevHf !== undefined) process.env.HF_TOKEN = prevHf;
  }
});

test('Vercel API: runServerAi respects allowServerKey=false toggle even if GEMINI_API_KEY is set', async () => {
  const prevGemini = process.env.GEMINI_API_KEY;
  const prevAllow = process.env.EMPLOSTART_ALLOW_SERVER_AI;
  process.env.GEMINI_API_KEY = 'dummy-key-for-toggle-check';
  process.env.EMPLOSTART_ALLOW_SERVER_AI = 'true';
  try {
    const out = await runServerAi({
      message: 'Should stay local',
      allowServerKey: false
    });
    assert.equal(out.mode, 'deterministic');
  } finally {
    if (prevGemini !== undefined) process.env.GEMINI_API_KEY = prevGemini;
    else delete process.env.GEMINI_API_KEY;
    if (prevAllow !== undefined) process.env.EMPLOSTART_ALLOW_SERVER_AI = prevAllow;
    else delete process.env.EMPLOSTART_ALLOW_SERVER_AI;
  }
});

test('Phase 1 (IA-02 & BB-03): runServerAi blocks anonymous server-key use by default and uses x-goog-api-key header with gemini-3.5-flash-lite when enabled', async () => {
  const prevGemini = process.env.GEMINI_API_KEY;
  const prevAllow = process.env.EMPLOSTART_ALLOW_SERVER_AI;
  process.env.GEMINI_API_KEY = 'test-gemini-key';
  delete process.env.EMPLOSTART_ALLOW_SERVER_AI;
  try {
    // Caller cannot enable server key when deployment kill switch is not 'true'
    const blocked = await runServerAi({
      message: 'Hello',
      allowServerKey: true
    });
    assert.equal(blocked.mode, 'deterministic');

    // When explicitly enabled by deployment, uses gemini-3.5-flash-lite + x-goog-api-key header (no ?key= in URL)
    process.env.EMPLOSTART_ALLOW_SERVER_AI = 'true';
    let capturedUrl = '';
    let capturedHeaders = {};
    const mockFetch = async (url, init) => {
      capturedUrl = String(url);
      capturedHeaders = init?.headers || {};
      return {
        ok: true,
        json: async () => ({ candidates: [{ content: { parts: [{ text: 'Grounded reply.' }] } }] })
      };
    };
    const allowed = await runServerAi({
      message: 'Hello',
      provider: 'gemini_free',
      allowServerKey: true
    }, mockFetch);
    assert.equal(allowed.mode, 'gemini_free');
    assert.equal(allowed.reply, 'Grounded reply.');
    assert.match(capturedUrl, /gemini-3\.5-flash-lite:generateContent$/);
    assert.equal(capturedUrl.includes('?key='), false);
    assert.equal(capturedHeaders['x-goog-api-key'], 'test-gemini-key');
  } finally {
    if (prevGemini !== undefined) process.env.GEMINI_API_KEY = prevGemini;
    else delete process.env.GEMINI_API_KEY;
    if (prevAllow !== undefined) process.env.EMPLOSTART_ALLOW_SERVER_AI = prevAllow;
    else delete process.env.EMPLOSTART_ALLOW_SERVER_AI;
  }
});

test('Vercel API: convertDocument generates valid PDF from Markdown and converts CSV to Markdown', async () => {
  const pdfOut = await convertDocument({
    mode: 'md_to_pdf',
    title: 'Demo CV',
    markdown: '# Abdul Hadi\n\n## Summary\n- Built REST APIs\n- Cut payroll errors'
  });
  assert.equal(pdfOut.ok, true);
  assert.equal(pdfOut.engine, 'marked-pdfkit');
  assert.ok(Buffer.from(pdfOut.pdfBase64, 'base64').toString('ascii', 0, 5) === '%PDF-');

  const csv = 'Project,Impact\nAPI Gateway,Cut latency 40%\n';
  const mdOut = await convertDocument({
    mode: 'to_markdown',
    fileName: 'work.csv',
    contentBase64: Buffer.from(csv, 'utf8').toString('base64')
  });
  assert.equal(mdOut.ok, true);
  assert.match(mdOut.markdown, /## Projects/);
  assert.match(mdOut.markdown, /API Gateway/);
});
