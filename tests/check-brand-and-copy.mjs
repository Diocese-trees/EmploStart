/*
 * Brand Kit 2026, 5-Tab Platform Architecture & Playbook Anti-Slop QA Gate.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { root } from './harness.mjs';

const readText = (rel) => readFileSync(join(root, rel), 'utf8');

test('Brand Kit 2026 typography uses Outfit + Plus Jakarta Sans without Montserrat', () => {
  const fontsCss = readText('css/fonts.css');
  assert.match(fontsCss, /font-family:\s*['"]Outfit['"]/);
  assert.match(fontsCss, /font-family:\s*['"]Plus Jakarta Sans['"]/);
  assert.ok(!/Montserrat/i.test(fontsCss), 'Montserrat must be retired from css/fonts.css');
  assert.ok(existsSync(join(root, 'assets/fonts/outfit-latin.woff2')));
});

test('Brand Kit 2026 tokens & themes implement Light, Obsidian Dark & AMOLED without legacy navy/gradients', () => {
  const tokens = readText('css/tokens.css');
  const theme = readText('css/theme.css');
  assert.match(tokens, /#065f46/i);
  assert.match(tokens, /#047857/i);
  assert.match(theme, /#090e0c/i);
  assert.match(theme, /#000000/i);
  assert.match(theme, /data-amoled="1"/);
  assert.ok(!/#081b3e|#050f26|--grad-|--glow-aqua/i.test(tokens + theme), 'Legacy navy/gradient/glow tokens must be absent');
});

test('SVG logo marks and favicons contain zero taglines', () => {
  for (const rel of [
    'assets/img/logo-emplostart-primary.svg',
    'assets/img/logo-emplostart-reverse.svg',
    'assets/img/logo-emplostart-mark.svg',
    'assets/img/logo-emplostart-mark-reverse.svg',
    'assets/img/favicon.svg'
  ]) {
    const svg = readText(rel);
    assert.ok(!/tagline|outsourcing partner/i.test(svg), rel + ' must not carry a tagline');
  }
});

test('Splash, Survey-first view, Bottom Tab Navigation, TBD banners, file upload inputs and bottom-taper pages exist without sidebar', () => {
  const html = readText('index.html');
  assert.ok(!/class="app-rail"/.test(html), 'Sidebar app-rail must be removed in favour of bottom tab navigation');
  assert.match(html, /id="splash-screen"/);
  assert.match(html, /id="view-survey"/);
  assert.match(html, /class="bottom-nav"/);
  ['profile', 'chat', 'videos', 'resources', 'settings'].forEach((tab) => {
    assert.match(html, new RegExp(`data-step="${tab}"`), 'Missing bottom tab: ' + tab);
    assert.match(html, new RegExp(`id="view-${tab}"`), 'Missing view section: ' + tab);
  });
  ['contact', 'help', 'beta'].forEach((page) => {
    assert.match(html, new RegExp(`id="view-${page}"`), 'Missing bottom-taper page: ' + page);
  });
  assert.match(html, /id="ats-cv-file"/);
  assert.match(html, /id="profile-cv-file"/);
  assert.match(html, /id="tbd-toast"/);
  assert.match(html, /Emplowise does not collect your data\./);
  assert.match(html, /EMPLOWISE × START/);
});

test('Playbook editorial guardrails: zero banned buzzwords, em dashes, or exclamation marks in public copy', () => {
  const htmlRaw = readText('index.html')
    .replace(/<!DOCTYPE[^>]*>/gi, '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<[^>]+>/g, ' ');

  const targets = [
    { name: 'index.html', text: htmlRaw },
    { name: 'js/personas.js', text: readText('js/personas.js').replace(/\/\*[\s\S]*?\*\//g, '') },
    { name: 'data/coach-knowledge.json', text: readText('data/coach-knowledge.json') },
    { name: 'data/resources.json', text: readText('data/resources.json') },
    { name: 'data/challenge-30.json', text: readText('data/challenge-30.json') },
    { name: 'data/toolkit.json', text: readText('data/toolkit.json') }
  ];

  const banned = [
    'leverage', 'ecosystem', 'landscape', 'holistic', 'seamless',
    'synergy', 'delve', 'game-changer', 'dynamic', 'passionate',
    'results-driven', 'proven track record'
  ];

  targets.forEach(({ name, text }) => {
    assert.ok(!text.includes('\u2014'), name + ' contains an em dash');
    if (!name.endsWith('.js')) {
      assert.ok(!text.includes('!'), name + ' contains an exclamation mark');
    }
    banned.forEach((word) => {
      const rx = new RegExp('\\b' + word.replace('-', '[-\\s]') + '\\b', 'i');
      assert.ok(!rx.test(text), `${name} uses banned buzzword: "${word}"`);
    });
  });
});
