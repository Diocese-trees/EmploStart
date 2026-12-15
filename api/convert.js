import { z } from 'zod';
import { marked } from 'marked';
import PDFDocument from 'pdfkit';
import { parseDocumentPayload } from './parse.js';
import { readJsonBody, sendJson } from './_shared.js';

const ConvertSchema = z.discriminatedUnion('mode', [
  z.object({
    mode: z.literal('md_to_pdf'),
    title: z.string().max(180).optional().default('EmploStart Export'),
    markdown: z.string().min(1).max(120000)
  }),
  z.object({
    mode: z.literal('to_markdown'),
    fileName: z.string().min(1).max(200),
    mimeType: z.string().max(120).optional().default(''),
    contentBase64: z.string().min(1)
  })
]);

function renderMarkdownToPdfBuffer(title, markdown) {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({
      size: 'A4',
      margin: 48,
      info: { Title: String(title || 'EmploStart Export'), Producer: 'EmploStart MD-to-PDF' }
    });
    const chunks = [];
    doc.on('data', (c) => chunks.push(c));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    // Brand Kit header strip (#065F46 Forest Emerald + #0F1916 title)
    doc.rect(48, 36, doc.page.width - 96, 3).fill('#065F46');
    doc.moveDown(0.5);

    const tokens = marked.lexer(String(markdown || ''));
    for (const tok of tokens) {
      if (tok.type === 'heading') {
        const sizes = { 1: 18, 2: 14, 3: 12 };
        doc.moveDown(0.45);
        doc.font('Helvetica-Bold').fontSize(sizes[tok.depth] || 11).fillColor('#0F1916').text(tok.text || '');
        doc.moveDown(0.2);
      } else if (tok.type === 'paragraph' || tok.type === 'text') {
        doc.font('Helvetica').fontSize(10.5).fillColor('#1B2220').text(tok.text || '', { lineGap: 3 });
        doc.moveDown(0.35);
      } else if (tok.type === 'list') {
        for (const item of tok.items || []) {
          doc.font('Helvetica').fontSize(10.5).fillColor('#1B2220').text('- ' + (item.text || '').replace(/\n+/g, ' '), {
            indent: 14,
            lineGap: 2
          });
        }
        doc.moveDown(0.35);
      } else if (tok.type === 'code') {
        doc.font('Courier').fontSize(9.5).fillColor('#065F46').text(tok.text || '', { indent: 12 });
        doc.moveDown(0.35);
      } else if (tok.type === 'hr') {
        doc.moveDown(0.3);
        doc.moveTo(48, doc.y).lineTo(doc.page.width - 48, doc.y).strokeColor('#DFE4E1').stroke();
        doc.moveDown(0.4);
      }
    }

    doc.end();
  });
}

export async function convertDocument(input) {
  const reqData = ConvertSchema.parse(input);
  if (reqData.mode === 'md_to_pdf') {
    const pdfBuf = await renderMarkdownToPdfBuffer(reqData.title, reqData.markdown);
    return {
      ok: true,
      mode: 'md_to_pdf',
      engine: 'marked-pdfkit',
      mimeType: 'application/pdf',
      pdfBase64: pdfBuf.toString('base64')
    };
  }

  // MarkItDown-compatible document -> Markdown conversion using open-source parsers
  const profile = await parseDocumentPayload({
    fileName: reqData.fileName,
    mimeType: reqData.mimeType,
    contentBase64: reqData.contentBase64
  });

  const mdLines = ['# ' + profile.fileName, ''];
  if (profile.identity && profile.identity.name) {
    mdLines.push('**Name**: ' + profile.identity.name);
  }
  if (profile.skills && profile.skills.length) {
    mdLines.push('', '## Skills', ...profile.skills.map((s) => '- ' + s));
  }
  if (profile.projects && profile.projects.length) {
    mdLines.push('', '## Projects');
    profile.projects.forEach((p) => {
      mdLines.push('- **' + (p.title || 'Item') + '**' + (p.org ? ' (' + p.org + ')' : '') + ': ' + (p.impact || ''));
    });
  } else if (profile.rawText) {
    mdLines.push('', '## Extracted Content', '', profile.rawText);
  }

  return {
    ok: true,
    mode: 'to_markdown',
    engine: 'markitdown-js-' + profile.engine,
    markdown: mdLines.join('\n')
  };
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return sendJson(res, 405, { ok: false, error: 'Method Not Allowed' });
  }
  try {
    const body = await readJsonBody(req);
    const out = await convertDocument(body);
    return sendJson(res, 200, out);
  } catch (err) {
    const code = err?.statusCode || (err?.name === 'ZodError' ? 400 : 500);
    return sendJson(res, code, { ok: false, error: err?.message || 'Conversion error' });
  }
}
