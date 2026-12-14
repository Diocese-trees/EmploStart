import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import '../js/pdf-extract.js';
import '../js/csv-extract.js';
import '../js/profile-ingestor.js';

const pdfMod = globalThis.EmploStartPdf;
const csvMod = globalThis.EmploStartCsv;
const ingestMod = globalThis.EmploStartIngestor;

function buildSamplePdf(streamContent, compress = false) {
  const body = compress ? zlib.deflateSync(Buffer.from(streamContent, 'latin1')) : Buffer.from(streamContent, 'latin1');
  const dict = compress
    ? `<< /Length ${body.length} /Filter /FlateDecode >>`
    : `<< /Length ${body.length} >>`;
  return Buffer.concat([
    Buffer.from(`%PDF-1.4\n1 0 obj\n${dict}\nstream\n`, 'latin1'),
    body,
    Buffer.from('\nendstream\nendobj\n%%EOF', 'latin1')
  ]);
}

test('Phase 2 PDF extractor reads uncompressed and FlateDecode PDF streams', async () => {
  const sampleStream = 'BT\n(Abdul Hadi) Tj\n(HR Operations Lead) Tj\nET';
  const rawPdf = buildSamplePdf(sampleStream, false);
  const compPdf = buildSamplePdf(sampleStream, true);

  const rawText = await pdfMod.extractText(rawPdf);
  const compText = await pdfMod.extractText(compPdf);

  assert.match(rawText, /Abdul Hadi/);
  assert.match(compText, /HR Operations Lead/);
});

test('Phase 2 LinkedIn PDF parser extracts canonical CandidateProfile without scraping', () => {
  const liText = [
    'Abdul Hadi',
    'Strategic HR & Operations Lead',
    'Karachi, Pakistan',
    'Contact',
    'https://www.linkedin.com/in/abdul-hadi-demo',
    'Top Skills',
    'Payroll Compliance',
    'ATS Optimization',
    'Summary',
    'Helping SMEs structure HR operations cleanly.',
    'Experience',
    'Emplowise — Founder & Lead (2024 - Present)',
    'Education',
    'BBA Human Resources',
    'Page 1 of 2'
  ].join('\n');

  assert.equal(pdfMod.isLinkedInPdfText(liText), true);
  const profile = ingestMod.normalizeToCandidateProfile({
    fileName: 'Profile.pdf',
    ext: 'pdf',
    text: liText
  });

  assert.equal(profile.sourceType, 'linkedin_pdf');
  assert.equal(profile.identity.name, 'Abdul Hadi');
  assert.equal(profile.identity.linkedinUrl, 'https://www.linkedin.com/in/abdul-hadi-demo');
  assert.ok(profile.skills.includes('Payroll Compliance'));
  assert.ok(profile.sourceCitations.length >= 2);
});

test('Phase 2 CSV parser handles quoted commas and maps portfolio evidence cleanly', () => {
  const csv = [
    'Title,Organization,Period,Impact,Skills',
    '"Payroll Audit, 40 Staff",SME Client A,2026,"Cut payroll cycle by 30%","Payroll; Compliance, Excel"'
  ].join('\n');

  const profile = ingestMod.normalizeToCandidateProfile({
    fileName: 'portfolio.csv',
    ext: 'csv',
    text: csv
  });

  assert.equal(profile.sourceType, 'portfolio_csv');
  assert.equal(profile.projects.length, 1);
  assert.equal(profile.projects[0].title, 'Payroll Audit, 40 Staff');
  assert.ok(profile.skills.includes('Payroll'));
  assert.ok(profile.skills.includes('Compliance'));
  assert.equal(profile.sourceCitations[0].lineRef, 'row:2');
});

test('Phase 2 ingestion modules avoid innerHTML and inline handlers', () => {
  for (const file of ['pdf-extract.js', 'csv-extract.js', 'profile-ingestor.js']) {
    const src = fs.readFileSync(path.resolve('js', file), 'utf8');
    assert.equal(/\binnerHTML\b/.test(src), false, `${file} must not use innerHTML`);
    assert.equal(/\bon(click|change|submit)\s*=/.test(src), false, `${file} must not emit inline handlers`);
  }
});
