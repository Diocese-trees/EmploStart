/*
 * EmploStart Phase 2: Zero-dependency RFC-4180 CSV parser for portfolio, project, and skill matrices.
 */
(function (root) {
  'use strict';

  function parseCsvText(text) {
    var src = String(text || '').replace(/^\uFEFF/, '').replace(/\r\n/g, '\n').replace(/\r/g, '\n').trim();
    if (!src) return { headers: [], rows: [] };

    var matrix = [];
    var row = [];
    var field = '';
    var inQuotes = false;

    for (var i = 0; i < src.length; i++) {
      var ch = src[i];
      if (inQuotes) {
        if (ch === '"' && src[i + 1] === '"') {
          field += '"';
          i++;
        } else if (ch === '"') {
          inQuotes = false;
        } else {
          field += ch;
        }
      } else {
        if (ch === '"') {
          inQuotes = true;
        } else if (ch === ',') {
          row.push(field.trim());
          field = '';
        } else if (ch === '\n') {
          row.push(field.trim());
          if (row.some(function (c) { return c !== ''; })) matrix.push(row);
          row = [];
          field = '';
        } else {
          field += ch;
        }
      }
    }
    row.push(field.trim());
    if (row.some(function (c) { return c !== ''; })) matrix.push(row);

    if (matrix.length === 0) return { headers: [], rows: [] };
    function neutralizeFormula(val) {
      var s = String(val || '');
      return /^[\t\r ]*[=+\-@]/.test(s) ? ("'" + s) : s;
    }
    var headers = matrix[0].map(function (h) { return h.toLowerCase().replace(/\s+/g, '_'); });
    var rows = matrix.slice(1).map(function (cells) {
      var obj = {};
      headers.forEach(function (h, idx) {
        obj[h || ('col_' + idx)] = cells[idx] !== undefined ? neutralizeFormula(cells[idx]) : '';
      });
      return obj;
    });
    return { headers: headers, rows: rows };
  }

  function pick(obj, keys) {
    for (var i = 0; i < keys.length; i++) {
      if (obj[keys[i]] && String(obj[keys[i]]).trim()) return String(obj[keys[i]]).trim();
    }
    return '';
  }

  function csvToPortfolioEvidence(csvText, fileName) {
    var parsed = parseCsvText(csvText);
    var projects = [];
    var skillsMap = {};
    var bullets = [];

    parsed.rows.forEach(function (r, idx) {
      var title = pick(r, ['title', 'project', 'project_name', 'role', 'name', 'deliverable']);
      var org = pick(r, ['company', 'organization', 'org', 'client']);
      var impact = pick(r, ['impact', 'outcome', 'result', 'metric', 'metrics', 'description', 'summary']);
      var skillsRaw = pick(r, ['skills', 'skill', 'tools', 'stack', 'tags']);
      var period = pick(r, ['date', 'period', 'year', 'timeline']);
      var url = pick(r, ['url', 'link', 'proof']);

      if (skillsRaw) {
        skillsRaw.split(/[;|,/]+/).forEach(function (s) {
          var clean = s.trim();
          if (clean) skillsMap[clean] = true;
        });
      }

      var lineParts = [];
      if (title) lineParts.push(title);
      if (org) lineParts.push('at ' + org);
      if (period) lineParts.push('(' + period + ')');
      if (impact) lineParts.push(': ' + impact);
      var textLine = lineParts.join(' ').trim();
      if (textLine) {
        bullets.push({ text: textLine, sourceFile: fileName || 'portfolio.csv', lineRef: 'row:' + (idx + 2) });
      }
      projects.push({ title: title, org: org, period: period, impact: impact, url: url });
    });

    return {
      headers: parsed.headers,
      projects: projects,
      skills: Object.keys(skillsMap),
      bullets: bullets
    };
  }

  var api = {
    parseCsvText: parseCsvText,
    csvToPortfolioEvidence: csvToPortfolioEvidence
  };

  root.EmploStartCsv = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
