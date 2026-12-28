/*
 * EmploStart Phase 2: Canonical CandidateProfile Normalizer + Official LinkedIn Profile PDF Parser
 * Supports: .docx, .pdf (Resume/CV/Portfolio + Official LinkedIn Save-to-PDF), .csv, .txt, .md
 * Zero scraping. Zero fabricated claims. Preserves exact sourceCitations for anti-hallucination checks.
 */
(function (root) {
  'use strict';

  var SECTION_HEADERS = {
    contact: /^contact$/i,
    top_skills: /^top skills$/i,
    skills: /^(?:skills|core skills|technical skills|competencies)$/i,
    summary: /^(?:summary|about|profile|professional summary)$/i,
    experience: /^(?:experience|work experience|employment|career history)$/i,
    education: /^education$/i,
    certifications: /^(?:certifications|licenses\s*&\s*certifications|licenses)$/i,
    projects: /^(?:projects|portfolio|key projects)$/i
  };

  function detectSection(line) {
    var clean = String(line || '').replace(/[:\s]+$/, '').trim();
    var keys = Object.keys(SECTION_HEADERS);
    for (var i = 0; i < keys.length; i++) {
      if (SECTION_HEADERS[keys[i]].test(clean)) return keys[i];
    }
    return null;
  }

  function splitSections(rawText) {
    var lines = String(rawText || '').replace(/\r\n/g, '\n').replace(/\r/g, '\n').split('\n');
    var sections = { header: [] };
    var current = 'header';
    lines.forEach(function (line, idx) {
      var trimmed = line.trim();
      if (!trimmed || /^Page \d+ of \d+$/i.test(trimmed)) return;
      var sec = detectSection(trimmed);
      if (sec) {
        current = sec;
        if (!sections[current]) sections[current] = [];
      } else {
        if (!sections[current]) sections[current] = [];
        sections[current].push({ text: trimmed, lineNumber: idx + 1 });
      }
    });
    return sections;
  }

  function parseLinkedInPdfText(rawText, fileName) {
    var sections = splitSections(rawText);
    var headerLines = (sections.header || []).map(function (x) { return x.text; });
    var urlMatch = String(rawText || '').match(/https?:\/\/(?:[a-z]{2,3}\.)?linkedin\.com\/in\/[\w\-%.]+\/?/i);

    var topSkills = (sections.top_skills || [])
      .map(function (x) { return x.text.replace(/^[•●▪◦*-]\s*/, '').trim(); })
      .filter(Boolean);

    var summaryText = (sections.summary || []).map(function (x) { return x.text; }).join(' ').trim();
    var experienceEntries = (sections.experience || []).map(function (x) {
      return { text: x.text, sourceFile: fileName || 'linkedin-profile.pdf', lineRef: 'line:' + x.lineNumber };
    });
    var educationEntries = (sections.education || []).map(function (x) { return x.text; });
    var certEntries = (sections.certifications || []).map(function (x) { return x.text; });

    return {
      sourceType: 'linkedin_pdf',
      fileName: fileName || 'linkedin-profile.pdf',
      name: headerLines[0] || '',
      headline: headerLines[1] || '',
      location: headerLines[2] || '',
      linkedinUrl: urlMatch ? urlMatch[0] : '',
      summary: summaryText,
      skills: topSkills,
      experience: experienceEntries,
      education: educationEntries,
      certifications: certEntries,
      sourceCitations: experienceEntries.concat(
        topSkills.map(function (s, idx) {
          return { text: s, sourceFile: fileName || 'linkedin-profile.pdf', lineRef: 'skill:' + (idx + 1) };
        })
      )
    };
  }

  function normalizeToCandidateProfile(opts) {
    var o = opts || {};
    var fileName = String(o.fileName || 'uploaded-document');
    var ext = fileName.indexOf('.') !== -1 ? fileName.split('.').pop().toLowerCase() : (o.ext || 'txt');
    var rawText = String(o.text || '');

    if (ext === 'csv' && root.EmploStartCsv) {
      var csvRes = root.EmploStartCsv.csvToPortfolioEvidence(rawText, fileName);
      return {
        schemaVersion: '2026-12-14',
        sourceType: 'portfolio_csv',
        fileName: fileName,
        identity: { name: '', headline: '', location: '', linkedinUrl: '' },
        summary: '',
        skills: csvRes.skills,
        projects: csvRes.projects,
        experience: csvRes.bullets,
        education: [],
        certifications: [],
        sourceCitations: csvRes.bullets.slice(),
        rawText: rawText
      };
    }

    var isLi = (ext === 'pdf' && root.EmploStartPdf && root.EmploStartPdf.isLinkedInPdfText(rawText)) || o.forceLinkedInPdf;
    if (isLi) {
      var li = parseLinkedInPdfText(rawText, fileName);
      return {
        schemaVersion: '2026-12-14',
        sourceType: 'linkedin_pdf',
        fileName: fileName,
        identity: {
          name: li.name,
          headline: li.headline,
          location: li.location,
          linkedinUrl: li.linkedinUrl
        },
        summary: li.summary,
        skills: li.skills,
        projects: [],
        experience: li.experience,
        education: li.education,
        certifications: li.certifications,
        sourceCitations: li.sourceCitations,
        rawText: rawText
      };
    }

    var sections = splitSections(rawText);
    var skillLines = (sections.skills || sections.top_skills || [])
      .map(function (x) { return x.text.split(/[,;|•]+/); })
      .reduce(function (acc, arr) { return acc.concat(arr); }, [])
      .map(function (s) { return s.trim(); })
      .filter(Boolean);

    var expCitations = (sections.experience || sections.header || []).map(function (x) {
      return { text: x.text, sourceFile: fileName, lineRef: 'line:' + x.lineNumber };
    });

    return {
      schemaVersion: '2026-12-14',
      sourceType: ext === 'docx' ? 'resume_docx' : (ext === 'pdf' ? 'resume_pdf' : 'resume_text'),
      fileName: fileName,
      identity: {
        name: (sections.header && sections.header[0] && sections.header[0].text) || '',
        headline: (sections.header && sections.header[1] && sections.header[1].text) || '',
        location: '',
        linkedinUrl: (rawText.match(/https?:\/\/(?:[a-z]{2,3}\.)?linkedin\.com\/in\/[\w\-%.]+\/?/i) || [''])[0]
      },
      summary: (sections.summary || []).map(function (x) { return x.text; }).join(' ').trim(),
      skills: skillLines,
      projects: [],
      experience: expCitations,
      education: (sections.education || []).map(function (x) { return x.text; }),
      certifications: (sections.certifications || []).map(function (x) { return x.text; }),
      sourceCitations: expCitations,
      rawText: rawText
    };
  }

  var MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB safety cap

  function arrayBufferToBase64(buf) {
    var bytes = new Uint8Array(buf);
    var bin = '';
    for (var i = 0; i < bytes.length; i += 0x8000) {
      bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
    }
    return btoa(bin);
  }

  async function ingestFile(file, opts) {
    if (!file || !file.name) throw new Error('No file selected');
    if (typeof file.size === 'number' && file.size > MAX_UPLOAD_BYTES) {
      throw new Error('File exceeds the 5 MB local safety limit');
    }
    var options = opts || {};
    var name = file.name;
    var ext = name.indexOf('.') !== -1 ? name.split('.').pop().toLowerCase() : 'txt';
    var buf = typeof file.arrayBuffer === 'function' ? await file.arrayBuffer() : null;

    // Browser-side parsing is the strict default. Server parsing requires explicit opt-in consent.
    if (options.allowServerParse === true && options.serverParseConsent === true &&
        buf && typeof fetch === 'function' && root.location && /^https?:$/.test(root.location.protocol) && typeof btoa === 'function') {
      try {
        var apiRes = await fetch('/api/parse', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            fileName: name,
            mimeType: file.type || '',
            contentBase64: arrayBufferToBase64(buf)
          })
        });
        if (apiRes.ok) {
          var payload = await apiRes.json();
          if (payload && payload.ok && payload.profile && payload.profile.rawText) {
            return payload.profile;
          }
        }
      } catch (_offlineFallback) {}
    }

    var text = '';
    if (ext === 'docx') {
      if (!root.EmploStartDocx) throw new Error('DOCX extractor not loaded');
      text = await root.EmploStartDocx.extractText(buf || await file.arrayBuffer());
    } else if (ext === 'pdf') {
      if (!root.EmploStartPdf) throw new Error('PDF extractor not loaded');
      text = await root.EmploStartPdf.extractText(buf || await file.arrayBuffer());
    } else {
      text = await file.text();
    }

    return normalizeToCandidateProfile({ fileName: name, ext: ext, text: text });
  }

  var api = {
    splitSections: splitSections,
    parseLinkedInPdfText: parseLinkedInPdfText,
    normalizeToCandidateProfile: normalizeToCandidateProfile,
    ingestFile: ingestFile
  };

  root.EmploStartIngestor = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
