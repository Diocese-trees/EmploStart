import { z } from 'zod';
import mammoth from 'mammoth';
import Papa from 'papaparse';
import { MAX_BYTES, neutralizeFormula, readJsonBody, sendJson } from './_shared.js';

const ParseRequestSchema = z.object({
  fileName: z.string().min(1).max(200),
  mimeType: z.string().max(120).optional().default(''),
  contentBase64: z.string().min(1)
});

function pickField(obj, keys) {
  for (const k of keys) {
    if (obj[k] && String(obj[k]).trim()) return String(obj[k]).trim();
  }
  return '';
}

function normalizeParsedText(fileName, ext, rawText) {
  const lines = String(rawText || '')
    .replace(/^\uFEFF/, '')
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);

  const isLinkedIn = ext === 'pdf' &&
    (/linkedin\.com\/in\//i.test(rawText) || (/top skills/i.test(rawText) && /experience/i.test(rawText)));

  const citations = lines.slice(0, 60).map((text, idx) => ({
    text,
    sourceFile: fileName,
    lineRef: 'line:' + (idx + 1)
  }));

  const linkedinMatch = rawText.match(/https?:\/\/(?:[a-z]{2,3}\.)?linkedin\.com\/in\/[\w\-%.]+\/?/i);
  const skillsLine = lines.find((l) => /^skills?[:\s]/i.test(l) || /top skills/i.test(l)) || '';
  const skills = skillsLine
    .replace(/^top skills|^skills?[:\s]*/i, '')
    .split(/[,;|•]+/)
    .map((s) => s.trim())
    .filter(Boolean);

  return {
    schemaVersion: '2026-12-15',
    engine: 'vercel-open-source',
    sourceType: isLinkedIn ? 'linkedin_pdf' : (ext === 'pdf' ? 'resume_pdf' : (ext === 'docx' ? 'resume_docx' : 'resume_text')),
    fileName,
    identity: {
      name: lines[0] || '',
      headline: lines[1] || '',
      location: '',
      linkedinUrl: linkedinMatch ? linkedinMatch[0] : ''
    },
    summary: lines.slice(0, 5).join(' '),
    skills,
    projects: [],
    experience: citations,
    education: [],
    certifications: [],
    sourceCitations: citations,
    rawText: lines.join('\n')
  };
}

export async function parseDocumentPayload(input) {
  const parsedReq = ParseRequestSchema.parse(input);
  const buf = Buffer.from(parsedReq.contentBase64, 'base64');
  if (buf.byteLength > MAX_BYTES) {
    throw Object.assign(new Error('File exceeds the 5 MB local safety limit'), { statusCode: 413 });
  }

  const ext = parsedReq.fileName.includes('.')
    ? parsedReq.fileName.split('.').pop().toLowerCase()
    : 'txt';

  if (ext === 'csv') {
    const csvStr = buf.toString('utf8').replace(/^\uFEFF/, '');
    const parsed = Papa.parse(csvStr, { header: true, skipEmptyLines: true });
    const projects = [];
    const skillsMap = {};
    const bullets = [];
    (parsed.data || []).forEach((row, idx) => {
      const cleanRow = {};
      Object.keys(row || {}).forEach((k) => {
        cleanRow[String(k).trim().toLowerCase().replace(/\s+/g, '_')] = neutralizeFormula(row[k]);
      });
      const title = pickField(cleanRow, ['title', 'project', 'project_name', 'role', 'name', 'deliverable']);
      const org = pickField(cleanRow, ['company', 'organization', 'org', 'client']);
      const impact = pickField(cleanRow, ['impact', 'outcome', 'result', 'metric', 'metrics', 'description', 'summary']);
      const skillsRaw = pickField(cleanRow, ['skills', 'skill', 'tools', 'stack', 'tags']);
      if (skillsRaw) {
        skillsRaw.split(/[;|,/]+/).forEach((s) => {
          const clean = s.trim();
          if (clean) skillsMap[clean] = true;
        });
      }
      const line = [title, org, impact].filter(Boolean).join(' | ');
      if (line) {
        bullets.push({ text: line, sourceFile: parsedReq.fileName, lineRef: 'row:' + (idx + 2) });
        projects.push({ title, org, impact, lineRef: 'row:' + (idx + 2) });
      }
    });
    return {
      schemaVersion: '2026-12-15',
      engine: 'vercel-papaparse',
      sourceType: 'portfolio_csv',
      fileName: parsedReq.fileName,
      identity: { name: '', headline: '', location: '', linkedinUrl: '' },
      summary: '',
      skills: Object.keys(skillsMap),
      projects,
      experience: bullets,
      education: [],
      certifications: [],
      sourceCitations: bullets,
      rawText: bullets.map((b) => b.text).join('\n') || csvStr
    };
  }

  if (ext === 'pdf') {
    const { extractText, getDocumentProxy } = await import('unpdf');
    const pdf = await getDocumentProxy(new Uint8Array(buf));
    const out = await extractText(pdf, { mergePages: true });
    const pdfText = Array.isArray(out?.text) ? out.text.join('\n') : String(out?.text || '');
    return normalizeParsedText(parsedReq.fileName, 'pdf', pdfText);
  }

  if (ext === 'docx') {
    const out = await mammoth.extractRawText({ buffer: buf });
    return normalizeParsedText(parsedReq.fileName, 'docx', out.value || '');
  }

  return normalizeParsedText(parsedReq.fileName, ext, buf.toString('utf8'));
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return sendJson(res, 405, { ok: false, error: 'Method Not Allowed' });
  }
  try {
    const body = await readJsonBody(req);
    const profile = await parseDocumentPayload(body);
    return sendJson(res, 200, { ok: true, profile });
  } catch (err) {
    const code = err?.statusCode || (err?.name === 'ZodError' ? 400 : 500);
    return sendJson(res, code, { ok: false, error: err?.message || 'Parse error' });
  }
}
