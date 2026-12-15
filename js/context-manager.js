/*
 * EmploStart: Interactive Model Context Builder with On-Command Delete & Wipe
 * Lets users feed context via (1) custom details, (2) PDF/DOCX/CSV upload, or (3) 4-question mini-questionnaire,
 * and delete individual items or wipe all model context on command.
 * Pure DOM creation only. Zero network transmission by default.
 */
(function (root) {
  'use strict';

  var CONTEXT_KEY = 'emplostart:model_context:v1';
  var STORAGE_PERM_KEY = 'emplostart:storage_perm:v1';
  var memoryStore = [];

  function hasPersistentPermission() {
    try {
      return typeof localStorage !== 'undefined' && localStorage.getItem(STORAGE_PERM_KEY) === '1';
    } catch (_e) {
      return false;
    }
  }

  function readContextList() {
    try {
      if (hasPersistentPermission() && typeof localStorage !== 'undefined') {
        var raw = localStorage.getItem(CONTEXT_KEY);
        var parsed = raw ? JSON.parse(raw) : [];
        return Array.isArray(parsed) ? parsed : [];
      }
      if (typeof sessionStorage !== 'undefined') {
        var sRaw = sessionStorage.getItem(CONTEXT_KEY);
        if (sRaw) {
          var sParsed = JSON.parse(sRaw);
          if (Array.isArray(sParsed)) return sParsed;
        }
      }
      return memoryStore.slice();
    } catch (_e) {
      return memoryStore.slice();
    }
  }

  function writeContextList(list) {
    memoryStore = Array.isArray(list) ? list.slice() : [];
    try {
      if (hasPersistentPermission() && typeof localStorage !== 'undefined') {
        localStorage.setItem(CONTEXT_KEY, JSON.stringify(memoryStore));
      } else if (typeof sessionStorage !== 'undefined') {
        sessionStorage.setItem(CONTEXT_KEY, JSON.stringify(memoryStore));
      }
    } catch (_e) {
      /* ignore storage errors */
    }
  }

  function addContextItem(item) {
    var list = readContextList();
    var entry = {
      id: 'ctx_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7),
      kind: String((item && item.kind) || 'details'),
      label: String((item && item.label) || 'Custom Context').trim(),
      content: String((item && item.content) || '').trim(),
      sourceFile: String((item && item.sourceFile) || ''),
      createdAt: new Date().toISOString()
    };
    if (!entry.content) return list;
    list.push(entry);
    writeContextList(list);
    return list;
  }

  function deleteContextItem(id) {
    var next = readContextList().filter(function (x) { return x.id !== id; });
    writeContextList(next);
    return next;
  }

  function wipeAllContext() {
    memoryStore = [];
    try {
      if (typeof localStorage !== 'undefined') localStorage.removeItem(CONTEXT_KEY);
      if (typeof sessionStorage !== 'undefined') sessionStorage.removeItem(CONTEXT_KEY);
    } catch (_e) {
      /* ignore storage errors */
    }
    return [];
  }

  function getCombinedContextText() {
    return readContextList()
      .map(function (item) {
        return '[' + item.kind + ': ' + item.label + '] ' + item.content;
      })
      .join('\n');
  }

  function renderContextList(container, statusEl) {
    if (!container) return;
    var items = readContextList();
    while (container.firstChild) container.removeChild(container.firstChild);

    if (items.length === 0) {
      var empty = document.createElement('p');
      empty.className = 'panel-note';
      empty.textContent = 'No extra model context stored. Add details, a PDF/DOCX/CSV, or questionnaire answers below.';
      container.appendChild(empty);
      return;
    }

    items.forEach(function (item) {
      var row = document.createElement('div');
      row.className = 'ctx-item-row';

      var meta = document.createElement('div');
      meta.className = 'ctx-item-meta';

      var badge = document.createElement('strong');
      badge.textContent = item.label + ' (' + item.kind + ')';
      meta.appendChild(badge);

      var preview = document.createElement('p');
      preview.className = 'panel-note';
      preview.textContent = item.content.length > 160 ? item.content.slice(0, 160) + '...' : item.content;
      meta.appendChild(preview);

      var delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'btn btn--ghost btn--sm';
      delBtn.textContent = 'Delete';
      delBtn.addEventListener('click', function () {
        deleteContextItem(item.id);
        renderContextList(container, statusEl);
        if (statusEl) statusEl.textContent = 'Deleted context item "' + item.label + '".';
      });

      row.appendChild(meta);
      row.appendChild(delBtn);
      container.appendChild(row);
    });
  }

  function bindContextUI() {
    if (typeof document === 'undefined') return;
    var listEl = document.getElementById('ctx-active-list');
    var statusEl = document.getElementById('ctx-status-line');
    var detailsForm = document.getElementById('ctx-details-form');
    var fileInput = document.getElementById('ctx-file-input');
    var quizForm = document.getElementById('ctx-quiz-form');
    var wipeBtn = document.getElementById('ctx-wipe-all');

    if (!listEl) return;
    renderContextList(listEl, statusEl);

    if (detailsForm) {
      detailsForm.addEventListener('submit', function (ev) {
        ev.preventDefault();
        var titleEl = document.getElementById('ctx-detail-label');
        var bodyEl = document.getElementById('ctx-detail-text');
        var content = bodyEl ? bodyEl.value.trim() : '';
        if (!content) return;
        addContextItem({
          kind: 'details',
          label: (titleEl && titleEl.value.trim()) || 'Role & Goals Note',
          content: content
        });
        if (titleEl) titleEl.value = '';
        if (bodyEl) bodyEl.value = '';
        renderContextList(listEl, statusEl);
        if (statusEl) statusEl.textContent = 'Saved custom details to local model context.';
      });
    }

    if (fileInput) {
      fileInput.addEventListener('change', async function () {
        var file = fileInput.files && fileInput.files[0];
        if (!file) return;
        try {
          var text = '';
          if (root.EmploStartIngestor && typeof root.EmploStartIngestor.ingestFile === 'function') {
            var profile = await root.EmploStartIngestor.ingestFile(file);
            text = profile.rawText || JSON.stringify(profile);
          } else {
            text = await file.text();
          }
          addContextItem({
            kind: 'file',
            label: file.name,
            sourceFile: file.name,
            content: text
          });
          fileInput.value = '';
          renderContextList(listEl, statusEl);
          if (statusEl) statusEl.textContent = 'Parsed "' + file.name + '" locally and added to model context.';
        } catch (err) {
          if (statusEl) statusEl.textContent = String((err && err.message) || err);
        }
      });
    }

    if (quizForm) {
      quizForm.addEventListener('submit', function (ev) {
        ev.preventDefault();
        var q1 = document.getElementById('ctx-q-focus');
        var q2 = document.getElementById('ctx-q-blocker');
        var q3 = document.getElementById('ctx-q-proof');
        var q4 = document.getElementById('ctx-q-timeline');
        var summary = [
          'Focus: ' + ((q1 && q1.value) || ''),
          'Blocker: ' + ((q2 && q2.value) || ''),
          'Proof priority: ' + ((q3 && q3.value) || ''),
          'Timeline: ' + ((q4 && q4.value) || '')
        ].join(' | ');
        addContextItem({
          kind: 'questionnaire',
          label: '4-Step Context Check-In',
          content: summary
        });
        renderContextList(listEl, statusEl);
        if (statusEl) statusEl.textContent = 'Added questionnaire answers to model context.';
      });
    }

    if (wipeBtn) {
      wipeBtn.addEventListener('click', function () {
        wipeAllContext();
        renderContextList(listEl, statusEl);
        if (statusEl) statusEl.textContent = 'All model context deleted from this device.';
      });
    }

    var exportPdfBtn = document.getElementById('ctx-export-pdf');
    if (exportPdfBtn) {
      exportPdfBtn.addEventListener('click', async function () {
        var md = '# EmploStart Candidate Context\n\n' + (getContextPromptBlock() || 'No context saved yet.');
        if (typeof fetch === 'function' && root.location && /^https?:$/.test(root.location.protocol)) {
          try {
            if (statusEl) statusEl.textContent = 'Converting Markdown to PDF...';
            var res = await fetch('/api/convert', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ mode: 'md_to_pdf', title: 'EmploStart Context Export', markdown: md })
            });
            if (res.ok) {
              var data = await res.json();
              if (data && data.ok && data.pdfBase64) {
                var bin = atob(data.pdfBase64);
                var bytes = new Uint8Array(bin.length);
                for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
                var blob = new Blob([bytes], { type: 'application/pdf' });
                var url = URL.createObjectURL(blob);
                var a = document.createElement('a');
                a.href = url;
                a.download = 'emplostart-context.pdf';
                document.body.appendChild(a);
                a.click();
                document.body.removeChild(a);
                URL.revokeObjectURL(url);
                if (statusEl) statusEl.textContent = 'Downloaded emplostart-context.pdf cleanly.';
                return;
              }
            }
          } catch (_offlineMdFallback) {}
        }
        var mdBlob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
        var mdUrl = URL.createObjectURL(mdBlob);
        var mdLink = document.createElement('a');
        mdLink.href = mdUrl;
        mdLink.download = 'emplostart-context.md';
        document.body.appendChild(mdLink);
        mdLink.click();
        document.body.removeChild(mdLink);
        URL.revokeObjectURL(mdUrl);
        if (statusEl) statusEl.textContent = 'Offline mode: downloaded emplostart-context.md.';
      });
    }
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bindContextUI);
    else bindContextUI();
  }

  var api = {
    readContextList: readContextList,
    addContextItem: addContextItem,
    deleteContextItem: deleteContextItem,
    wipeAllContext: wipeAllContext,
    getCombinedContextText: getCombinedContextText
  };

  root.EmploStartContext = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
