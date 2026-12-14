/*
 * EmploStart Phase 2: Zero-dependency browser-native PDF text extractor.
 * Supports uncompressed PDF text streams and FlateDecode streams via native DecompressionStream('deflate').
 * Runs 100% locally in-browser with zero network calls or external libraries.
 */
(function (root) {
  'use strict';

  function decodeLatin1(bytes) {
    var out = '';
    var chunkSize = 8192;
    for (var i = 0; i < bytes.length; i += chunkSize) {
      var slice = bytes.subarray(i, Math.min(i + chunkSize, bytes.length));
      out += String.fromCharCode.apply(null, slice);
    }
    return out;
  }

  function unescapePdfString(str) {
    return str
      .replace(/\\n/g, '\n')
      .replace(/\\r/g, '\r')
      .replace(/\\t/g, '\t')
      .replace(/\\b/g, '\b')
      .replace(/\\f/g, '\f')
      .replace(/\\\(/g, '(')
      .replace(/\\\)/g, ')')
      .replace(/\\\\/g, '\\')
      .replace(/\\([0-7]{1,3})/g, function (_m, oct) {
        return String.fromCharCode(parseInt(oct, 8));
      });
  }

  function extractTextOperators(streamText) {
    var lines = [];
    var btRe = /BT([\s\S]*?)ET/g;
    var block;
    while ((block = btRe.exec(streamText)) !== null) {
      var body = block[1];
      var pieces = [];
      var opRe = /\((?:\\.|[^\\)])*\)\s*(?:Tj|'|")|\[([\s\S]*?)\]\s*TJ/g;
      var m;
      while ((m = opRe.exec(body)) !== null) {
        if (m[1] !== undefined) {
          var arrRe = /\((?:\\.|[^\\)])*\)/g;
          var inner;
          while ((inner = arrRe.exec(m[1])) !== null) {
            pieces.push(unescapePdfString(inner[0].slice(1, -1)));
          }
        } else {
          var paren = m[0].match(/\(([\s\S]*)\)/);
          if (paren) pieces.push(unescapePdfString(paren[1]));
        }
      }
      var joined = pieces.join('').replace(/\s+/g, ' ').trim();
      if (joined) lines.push(joined);
    }
    return lines.join('\n');
  }

  async function inflateDeflate(bytes) {
    if (typeof DecompressionStream !== 'undefined') {
      try {
        var stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate'));
        var buf = await new Response(stream).arrayBuffer();
        return decodeLatin1(new Uint8Array(buf));
      } catch (_e1) {
        try {
          var rawStream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
          var rawBuf = await new Response(rawStream).arrayBuffer();
          return decodeLatin1(new Uint8Array(rawBuf));
        } catch (_e2) {
          return '';
        }
      }
    }
    if (typeof process !== 'undefined' && process.versions && process.versions.node) {
      try {
        var zlib = await import('node:zlib');
        return zlib.inflateSync(Buffer.from(bytes)).toString('latin1');
      } catch (_e3) {
        return '';
      }
    }
    return '';
  }

  async function extractText(arrayBuffer) {
    var bytes = arrayBuffer instanceof Uint8Array ? arrayBuffer : new Uint8Array(arrayBuffer);
    var raw = decodeLatin1(bytes);
    if (raw.indexOf('%PDF-') === -1) {
      throw new Error('Not a valid PDF file');
    }

    var chunks = [];
    var streamRe = /(<<[\s\S]*?>>)\s*stream\r?\n([\s\S]*?)\r?\nendstream/g;
    var match;
    while ((match = streamRe.exec(raw)) !== null) {
      var dict = match[1];
      var streamBody = match[2];
      var textSource = streamBody;
      if (/\/FlateDecode\b/.test(dict)) {
        var startIdx = match.index + match[0].indexOf('stream');
        var afterKeyword = raw.slice(startIdx + 6);
        var crlfOffset = afterKeyword.startsWith('\r\n') ? 2 : (afterKeyword.startsWith('\n') ? 1 : 0);
        var dataStart = startIdx + 6 + crlfOffset;
        var dataEnd = match.index + match[0].lastIndexOf('endstream');
        if (raw[dataEnd - 1] === '\n') dataEnd--;
        if (raw[dataEnd - 1] === '\r') dataEnd--;
        if (dataEnd > dataStart) {
          textSource = await inflateDeflate(bytes.subarray(dataStart, dataEnd));
        }
      }
      if (textSource && textSource.indexOf('BT') !== -1) {
        var extracted = extractTextOperators(textSource);
        if (extracted) chunks.push(extracted);
      }
    }

    var combined = chunks.join('\n').trim();
    if (!combined) {
      throw new Error('Could not extract selectable text from this PDF. Please export a text-based PDF (such as LinkedIn Save to PDF) or paste text.');
    }
    return combined;
  }

  function isLinkedInPdfText(text) {
    var src = String(text || '');
    var hits = 0;
    if (/linkedin\.com\/in\//i.test(src)) hits++;
    if (/\bTop Skills\b/i.test(src)) hits++;
    if (/\bContact\b/i.test(src)) hits++;
    if (/\bExperience\b/i.test(src)) hits++;
    if (/\bEducation\b/i.test(src)) hits++;
    if (/Page \d+ of \d+/i.test(src)) hits++;
    return hits >= 3;
  }

  var api = {
    extractText: extractText,
    extractTextOperators: extractTextOperators,
    isLinkedInPdfText: isLinkedInPdfText
  };

  root.EmploStartPdf = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
