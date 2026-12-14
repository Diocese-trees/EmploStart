import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import '../js/app-shell.js';

const shell = globalThis.EmploStartShell;

test('App Shell defines 4-step guided tour, 4 video topic bars, and native resources', () => {
  assert.equal(shell.TOUR_STEPS.length, 4);
  assert.equal(shell.VIDEO_TOPICS.length, 4);
  assert.ok(shell.VIDEO_TOPICS.every((t) => Array.isArray(t.episodes) && t.episodes.length >= 2));
  assert.ok(shell.NATIVE_RESOURCES.some((r) => /Outreach/i.test(r.title)));
});

test('App Shell simplifies EMPLOWISE + START acronym without P01-P14 prefixes', () => {
  assert.equal(shell.ACRONYM_SIMPLE.emplowise.length, 9);
  assert.equal(shell.ACRONYM_SIMPLE.start.length, 5);
  const words = shell.ACRONYM_SIMPLE.emplowise.map((x) => x.word).concat(shell.ACRONYM_SIMPLE.start.map((x) => x.word));
  for (const w of words) {
    assert.equal(/\bP\d{2}\b/.test(w), false, `Simplified acronym word must not contain P-codes: ${w}`);
  }
});

test('Emplobot Alpha answers job history, outreach, and job boards with a follow-up question', () => {
  const r1 = shell.answerEmplobotAlpha('How should I frame my job history?');
  assert.match(r1, /\?$/);
  const r2 = shell.answerEmplobotAlpha('Which job boards and outreach tactics should I use?');
  assert.match(r2, /\?$/);
  const r3 = shell.answerEmplobotAlpha('Completely unknown obscure topic');
  assert.match(r3, /\?$/);
});

test('Privacy, Terms, More pages exist and app-shell.js avoids prohibited DOM patterns', () => {
  for (const f of ['privacy.html', 'terms.html', 'more.html', 'what-is-emplostart.html']) {
    assert.equal(fs.existsSync(path.resolve(f)), true, `Missing ${f}`);
  }
  const src = fs.readFileSync(path.resolve('js', 'app-shell.js'), 'utf8');
  assert.equal(/\binnerHTML\b/.test(src), false);
  assert.equal(/\bon(click|change|submit)\s*=/.test(src), false);
});
