import test from 'node:test';
import assert from 'node:assert/strict';
import '../js/csv-extract.js';
import '../js/pdf-extract.js';
import '../js/profile-ingestor.js';

test('Cycle 2: CSV parser strips UTF-8 BOM, handles multi-line quotes, and blocks whitespace-prefixed formulas', () => {
  const csv = '\uFEFFProject,Company,Impact,Skills\r\n"Payroll\nAudit","SME Corp","Saved 4 hours\nmonthly","Excel, =1+1"\r\n"=CMD()","BadOrg","  +SUM(A1)","SQL"\r\n';
  const res = globalThis.EmploStartCsv.csvToPortfolioEvidence(csv, 'bom-export.csv');
  assert.equal(res.projects.length, 2);
  assert.equal(res.projects[0].title, 'Payroll\nAudit');
  assert.equal(res.projects[1].title, "'=CMD()");
  assert.equal(res.projects[1].impact, "'+SUM(A1)");
});

test('Cycle 2: Profile ingestor extracts LinkedIn PDF sections and line citations', () => {
  const liText = [
    'Page 1 of 2',
    'Contact',
    'www.linkedin.com/in/candidate-demo (LinkedIn)',
    'Summary',
    'Operations specialist building payroll calendars.',
    'Top Skills',
    'Payroll',
    'Compliance',
    'Experience',
    'HR Coordinator',
    'Acme Studio',
    'January 2024 - Present'
  ].join('\n');
  const out = globalThis.EmploStartIngestor.normalizeToCandidateProfile({
    fileName: 'linkedin.pdf',
    ext: 'pdf',
    text: liText
  });
  assert.equal(out.sourceType, 'linkedin_pdf');
  assert.ok(out.skills.includes('Payroll'));
  assert.ok(out.sourceCitations.length >= 2);
});
