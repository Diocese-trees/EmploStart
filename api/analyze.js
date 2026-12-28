/**
 * Experimental/optional serverless candidate fit analyzer.
 * Not wired to primary Alpha client flows (default client flows run locally in-browser).
 */
import { z } from 'zod';
import { readJsonBody, sendJson } from './_shared.js';

const AnalyzeSchema = z.object({
  resumeText: z.string().min(1).max(60000),
  jdText: z.string().max(30000).optional().default(''),
  targetRole: z.string().max(160).optional().default('')
});

const STOP = new Set([
  'the', 'and', 'for', 'with', 'that', 'this', 'from', 'your', 'will', 'have',
  'are', 'you', 'our', 'not', 'but', 'all', 'can', 'has', 'was', 'were', 'been',
  'into', 'over', 'per', 'via', 'role', 'team', 'work', 'experience', 'years'
]);

function tokenize(text) {
  return String(text || '')
    .toLowerCase()
    .split(/[^a-z0-9+#.]+/)
    .map((t) => t.replace(/^\.+|\.+$/g, ''))
    .filter((t) => t.length >= 2 && !STOP.has(t) && !/^\d+$/.test(t));
}

function extractTerms(text) {
  const freq = new Map();
  for (const t of tokenize(text)) {
    freq.set(t, (freq.get(t) || 0) + 1);
  }
  return Array.from(freq.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([term]) => term);
}

function bandForRatio(ratio) {
  if (ratio >= 0.72) return 'Evidence-Backed';
  if (ratio >= 0.5) return 'Competitive';
  if (ratio >= 0.28) return 'Developing';
  return 'Foundation';
}

export function analyzeCandidateFit(input) {
  const { resumeText, jdText, targetRole } = AnalyzeSchema.parse(input);
  const resumeTerms = new Set(extractTerms(resumeText));
  const jdTerms = extractTerms(jdText || targetRole).slice(0, 25);

  const matched = jdTerms.filter((t) => resumeTerms.has(t));
  const missing = jdTerms.filter((t) => !resumeTerms.has(t)).slice(0, 12);

  const tfidfHits = jdTerms.slice(0, 10).filter((term) => resumeTerms.has(term)).length;
  const metricLines = resumeText.split('\n').filter((l) => /\b\d+(?:[%+]|(?:x|k|m|\s*(?:hours?|days?|weeks?|months?))\b)/i.test(l));
  const coverage = jdTerms.length ? matched.length / jdTerms.length : (resumeTerms.size >= 15 ? 0.6 : 0.35);

  return {
    engine: 'js-tfidf-deterministic',
    readinessBand: bandForRatio(coverage),
    matchedKeywords: matched,
    missingKeywords: missing,
    tfidfTopOverlap: tfidfHits,
    quantifiedLinesCount: metricLines.length,
    wordCount: resumeText.trim().split(/\s+/).filter(Boolean).length,
    guidance: [
      missing.length
        ? 'Add verifiable proof for missing role terms: ' + missing.slice(0, 5).join(', ')
        : 'Strong keyword alignment with your target role description.',
      metricLines.length < 3
        ? 'Quantify at least 3 work bullets with verifiable counts, time saved, or delivery scope.'
        : 'Good use of quantified outcomes across ' + metricLines.length + ' lines.'
    ]
  };
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return sendJson(res, 405, { ok: false, error: 'Method Not Allowed' });
  }
  try {
    const body = await readJsonBody(req);
    const analysis = analyzeCandidateFit(body);
    return sendJson(res, 200, { ok: true, analysis });
  } catch (err) {
    const code = err?.name === 'ZodError' ? 400 : 500;
    return sendJson(res, code, { ok: false, error: err?.message || 'Analyze error' });
  }
}
