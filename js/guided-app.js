/*
 * EmploStart: Splash -> Survey -> 5-Tab Bottom Navigation App Controller.
 *
 * Manages splash dismissal, post-splash Survey-first flow, separated
 * bottom tabs (Profile, Tools, Resources, Videos TBD, Chat TBD),
 * separated sub-tabs inside Profile & Tools & Resources, bottom-taper pages,
 * and bold TBD alert notifications.
 *
 * Public surface: window.EmploStartApp
 */
(function () {
    'use strict';

    var vaultLib = function () { return window.EmploStartVault; };
    var els = {};
    var quiz = { index: 0, answers: {}, done: false };
    var toastTimer = null;

    var VIEWS = ['survey', 'profile', 'tools', 'resources', 'videos', 'chat', 'contact', 'help', 'beta'];

    var EXAMPLES = {
        stuck_employee: {
            who: 'I am an operations coordinator with six years in logistics. I keep the weekly schedule accurate and train new coordinators.',
            where: 'I am underpaid for the scope I handle and unsure how to prove my track record outside my current firm.',
            what: 'I want an operations or project lead role with transparent pay, tested calmly before I resign.'
        },
        student: {
            who: 'I am a final-year business student running social accounts for a local shop and maintaining their stock spreadsheet.',
            where: 'I have no formal job title yet and entry-level job posts keep demanding years of prior work.',
            what: 'I want a paid internship or junior analyst role where my real builds count.'
        },
        founder: {
            who: 'I run a two-person software studio handling sales, delivery and client support.',
            where: 'We have paying clients but scattered positioning, so every conversation starts from scratch.',
            what: 'I want one clear problem statement, clean proof links and a repeatable offer.'
        },
        women_career: {
            who: 'I am a former HR generalist returning after three years of family care. Previously I managed hiring for 120 staff.',
            where: 'I am ready to re-enter work with honest flexible hours without letting the timeline gap dominate first impressions.',
            what: 'I want a remote or hybrid people operations role backed by clear portfolio evidence.'
        },
        beginner_ai_brand: {
            who: 'I work in customer support and have never built a LinkedIn portfolio or used guided prompts.',
            where: 'Everything around personal branding sounds artificial and I want plain everyday words instead.',
            what: 'I want one grounded headline, a clean CV and step-by-step practice without overwhelm.'
        }
    };

    var BAND_TOOLS = {
        evidence: { label: 'Add Real Proof', target: 'story' },
        positioning: { label: 'Open Profile Builder', target: 'tool:profile' },
        market_clarity: { label: 'Open Market Assessment', target: 'tool:market' },
        ats_readiness: { label: 'Run ATS Analyser', target: 'tool:ats' },
        interview_readiness: { label: 'Practise Interview Prep', target: 'tool:interview' },
        negotiation: { label: 'Open Offer Prompt P12', target: 'prompt:P12' },
        pivot_readiness: { label: 'Run Pivot Planner', target: 'tool:pivot' }
    };

    function el(tag, className, text) {
        var node = document.createElement(tag);
        if (className) { node.className = className; }
        if (text != null) { node.textContent = text; }
        return node;
    }

    function reducedMotion() {
        return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    }

    function read() {
        return vaultLib() ? vaultLib().read() : null;
    }

    function write(db) {
        if (!vaultLib()) { return; }
        vaultLib().write(db);
        document.dispatchEvent(new CustomEvent('emplostart:vault-changed'));
    }

    // ---------------------------------------------------------------- splash screen

    function dismissSplash() {
        var splash = document.getElementById('splash-screen');
        if (!splash || splash.hidden) { return; }
        splash.classList.add('is-leaving');
        window.setTimeout(function () {
            splash.hidden = true;
        }, reducedMotion() ? 10 : 280);
    }

    // ---------------------------------------------------------------- TBD bold notification

    function notifyTBD(badgeText, detailText, fallbackTarget) {
        var toast = document.getElementById('tbd-toast');
        var badge = document.getElementById('tbd-toast-badge');
        var text = document.getElementById('tbd-toast-text');
        var fallback = document.getElementById('tbd-toast-fallback');
        if (!toast || !text) { return; }

        if (badge) { badge.textContent = badgeText || 'UNDER CONSTRUCTION · TBD'; }
        text.textContent = detailText || 'This section is under active build (TBD).';
        if (fallback) {
            if (fallbackTarget) {
                fallback.hidden = false;
                fallback.setAttribute('data-nav', fallbackTarget);
            } else {
                fallback.hidden = true;
            }
        }
        toast.hidden = false;
        if (toastTimer) { window.clearTimeout(toastTimer); }
        toastTimer = window.setTimeout(function () {
            if (toast) { toast.hidden = true; }
        }, 7000);
    }

    // ---------------------------------------------------------------- separated sub-tabs

    function setSurveyPane(paneId) {
        Array.prototype.forEach.call(document.querySelectorAll('[data-survey-pane]'), function (btn) {
            var active = btn.getAttribute('data-survey-pane') === paneId;
            btn.classList.toggle('is-active', active);
        });
        ['pane-files', 'pane-story', 'pane-quiz'].forEach(function (id) {
            var pane = document.getElementById(id);
            if (pane) { pane.hidden = id !== paneId; }
        });
    }

    function setProfileSub(subId) {
        Array.prototype.forEach.call(document.querySelectorAll('[data-profile-sub]'), function (btn) {
            var active = btn.getAttribute('data-profile-sub') === subId;
            btn.classList.toggle('is-active', active);
        });
        ['sub-dashboard', 'sub-links', 'sub-vault'].forEach(function (id) {
            var sub = document.getElementById(id);
            if (sub) { sub.hidden = id !== subId; }
        });
    }

    function setToolsSub(subId) {
        Array.prototype.forEach.call(document.querySelectorAll('[data-tools-sub]'), function (btn) {
            var active = btn.getAttribute('data-tools-sub') === subId;
            btn.classList.toggle('is-active', active);
        });
        ['tools-engines-pane', 'library'].forEach(function (id) {
            var pane = document.getElementById(id);
            if (pane) { pane.hidden = id !== subId; }
        });
    }

    function setResourceFilter(filter) {
        var activeFilter = filter || 'playbooks';
        Array.prototype.forEach.call(document.querySelectorAll('[data-res-filter]'), function (btn) {
            btn.classList.toggle('is-active', btn.getAttribute('data-res-filter') === activeFilter);
        });
        var map = {
            playbooks: document.getElementById('res-sec-playbooks'),
            blogs: document.getElementById('res-sec-blogs'),
            books: document.getElementById('res-sec-books'),
            challenge: document.getElementById('view-challenge')
        };
        Object.keys(map).forEach(function (k) {
            if (map[k]) { map[k].hidden = k !== activeFilter; }
        });
    }

    // ---------------------------------------------------------------- main view navigation

    function focusViewHeading(host) {
        if (!host) { return; }
        var heading = host.querySelector('h1, h2');
        if (!heading) { return; }
        if (!heading.hasAttribute('tabindex')) { heading.setAttribute('tabindex', '-1'); }
        heading.focus({ preventScroll: true });
    }

    function showView(name, moveFocus) {
        var target = VIEWS.indexOf(name) !== -1 ? name : 'survey';
        if (name === 'start') { target = 'survey'; }
        VIEWS.forEach(function (key) {
            var host = document.getElementById('view-' + key);
            if (host) { host.hidden = key !== target; }
        });
        Array.prototype.forEach.call(document.querySelectorAll('.bottom-tab'), function (button) {
            var step = button.getAttribute('data-step');
            var on = step === target || (target === 'survey' && step === 'profile');
            if (on) { button.setAttribute('aria-current', 'step'); }
            else { button.removeAttribute('aria-current'); }
        });
        window.scrollTo({ top: 0, behavior: reducedMotion() ? 'auto' : 'smooth' });
        if (moveFocus !== false) { focusViewHeading(document.getElementById('view-' + target)); }

        if (target === 'profile' || target === 'tools' || target === 'survey') { refreshDash(); }
        if (target === 'videos') {
            notifyTBD(
                'UNDER CONSTRUCTION · VIDEOS TBD',
                'Expert bite-size videos are currently in production (TBD). Preview any brief or jump to a live tool.',
                'tools'
            );
        } else if (target === 'chat') {
            notifyTBD(
                'LIVE CHAT TBD · UNDER CONSTRUCTION',
                'Live mentor and AI advisor chat is being built (TBD). Test a question below to preview the offline guide.',
                ''
            );
        }
    }

    function openPath(id) {
        showView('survey');
        if (id === 'path-story') { setSurveyPane('pane-story'); if (els.storyWho) { els.storyWho.focus(); } return; }
        if (id === 'path-quiz') { setSurveyPane('pane-quiz'); return; }
        setSurveyPane('pane-files');
    }

    function navigate(target) {
        if (!target) { return; }
        if (target === 'survey' || target === 'start') {
            showView('survey');
            return;
        }
        if (target.indexOf('page:') === 0) {
            showView(target.slice(5));
            return;
        }
        if (['profile', 'tools', 'resources', 'videos', 'chat'].indexOf(target) !== -1) {
            showView(target);
            return;
        }
        if (target === 'resources:challenge' || target === 'challenge') {
            showView('resources');
            setResourceFilter('challenge');
            return;
        }
        if (target === 'story') { openPath('path-story'); return; }
        if (target === 'quiz') { openPath('path-quiz'); return; }
        if (target === 'vault') {
            showView('profile');
            setProfileSub('sub-vault');
            return;
        }
        if (target === 'library') {
            showView('tools');
            setToolsSub('library');
            return;
        }
        if (target === 'pledge') {
            var footer = document.querySelector('.site-footer');
            if (footer) { footer.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth', block: 'start' }); }
            return;
        }
        if (target === 'status') { openStatus(); return; }
        if (target.indexOf('tool:') === 0) {
            var tool = target.slice(5);
            showView('tools');
            setToolsSub('tools-engines-pane');
            var tab = document.getElementById('tab-' + tool);
            if (tab) { tab.click(); tab.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth', block: 'start' }); }
            return;
        }
        if (target.indexOf('prompt:') === 0) {
            openPrompt(target.slice(7));
            return;
        }
        if (target.indexOf('challenge:') === 0) {
            var day = Number(target.slice(10)) || 1;
            showView('resources');
            setResourceFilter('challenge');
            document.dispatchEvent(new CustomEvent('emplostart:challenge', { detail: { day: day } }));
            if (window.EmploStartChallenge) { window.EmploStartChallenge.openDay(day); }
            return;
        }
        if (target.indexOf('guide:') === 0) {
            showView('tools');
            setToolsSub('library');
            var guide = document.getElementById('guide-ai');
            if (guide) { guide.open = true; }
            return;
        }
    }

    function openPrompt(id) {
        showView('tools');
        setToolsSub('library');
        var card = document.querySelector('[data-prompt="' + id + '"]');
        if (card) { card.click(); return; }
        window.setTimeout(function () {
            var late = document.querySelector('[data-prompt="' + id + '"]');
            if (late) { late.click(); }
        }, 400);
    }

    function openStatus() {
        var dialog = document.getElementById('status-dialog');
        if (dialog && dialog.showModal) { dialog.showModal(); }
    }

    // ---------------------------------------------------------------- personas

    function personaSelected() {
        var db = read();
        return db ? db.persona : '';
    }

    var PERSONA_ICONS = {
        stuck_employee: 'M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5',
        student: 'M22 10v6M2 10l10-5 10 5-10 5z M6 12v5c3 3 9 3 12 0v-5',
        founder: 'M13 2L3 14h9l-1 8 10-12h-9l1-8z',
        women_career: 'M12 2a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM6 21v-2a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v2',
        beginner_ai_brand: 'M12 3l1.9 4.6L18.5 9.5l-4.6 1.9L12 16l-1.9-4.6L5.5 9.5l4.6-1.9L12 3z'
    };

    function createPersonaSvg(key) {
        var ns = 'http://www.w3.org/2000/svg';
        var svg = document.createElementNS(ns, 'svg');
        svg.setAttribute('width', '16');
        svg.setAttribute('height', '16');
        svg.setAttribute('viewBox', '0 0 24 24');
        svg.setAttribute('fill', 'none');
        svg.setAttribute('stroke', 'currentColor');
        svg.setAttribute('stroke-width', '2');
        svg.setAttribute('aria-hidden', 'true');
        var path = document.createElementNS(ns, 'path');
        path.setAttribute('d', PERSONA_ICONS[key] || PERSONA_ICONS.beginner_ai_brand);
        svg.appendChild(path);
        return svg;
    }

    function renderPersonas() {
        var host = els.personaGrid;
        if (!host || !window.EmploStartPersonas) { return; }
        host.textContent = '';
        window.EmploStartPersonas.list.forEach(function (persona) {
            var card = el('button', 'persona-card');
            card.type = 'button';
            card.setAttribute('data-persona', persona.key);
            card.setAttribute('aria-pressed', 'false');
            var top = el('span', 'persona-head-row');
            var badge = el('span', 'persona-icon');
            badge.appendChild(createPersonaSvg(persona.key));
            top.appendChild(el('span', 'persona-short', persona.short));
            top.appendChild(badge);
            card.appendChild(top);
            card.appendChild(el('span', 'persona-title', persona.label));
            card.addEventListener('click', function () { selectPersona(persona.key); });
            host.appendChild(card);
        });
        var active = personaSelected();
        if (active) { selectPersona(active); }
    }

    function selectPersona(key) {
        var db = read();
        if (!db || !window.EmploStartPersonas) { return; }
        db = vaultLib().setPersona(db, key);
        write(db);
        Array.prototype.forEach.call(document.querySelectorAll('.persona-card'), function (card) {
            var on = card.getAttribute('data-persona') === key;
            card.classList.toggle('is-selected', on);
            card.setAttribute('aria-pressed', on ? 'true' : 'false');
        });
        var persona = window.EmploStartPersonas.get(key);
        if (els.personaContinue) {
            els.personaContinue.textContent = 'Open Dashboard as ' + persona.short;
        }
        if (els.personaNote) {
            els.personaNote.textContent = persona.tip || '';
        }
        refreshDash();
    }

    // ---------------------------------------------------------------- quiz

    function renderQuiz() {
        var host = els.questions;
        var diagnostic = window.EmploStartIntake ? window.EmploStartIntake.DIAGNOSTIC : null;
        if (!host || !diagnostic || !diagnostic.length) { return; }
        var total = diagnostic.length;
        if (quiz.index >= total) { quiz.index = total - 1; }
        var q = diagnostic[quiz.index];
        host.textContent = '';

        var wrap = el('div', 'mcq-card');
        wrap.setAttribute('role', 'group');
        wrap.setAttribute('aria-labelledby', 'mcq-prompt');

        var meta = el('div', 'mcq-meta');
        meta.appendChild(el('span', 'mcq-count', 'Question ' + (quiz.index + 1) + ' of ' + total));
        var track = el('div', 'mcq-progress');
        var fill = el('span');
        fill.style.width = Math.round(((quiz.index + 1) / total) * 100) + '%';
        track.appendChild(fill);
        meta.appendChild(track);
        wrap.appendChild(meta);

        var prompt = el('h3', 'mcq-prompt', q.prompt);
        prompt.id = 'mcq-prompt';
        wrap.appendChild(prompt);

        var options = el('div', 'mcq-options');
        q.options.forEach(function (option, index) {
            var button = el('button', 'mcq-option', option[0]);
            button.type = 'button';
            if (String(quiz.answers[q.id]) === String(index)) { button.classList.add('is-selected'); }
            button.addEventListener('click', function () { answerQuestion(q, index); });
            options.appendChild(button);
        });
        wrap.appendChild(options);

        var feedback = el('p', 'mcq-feedback');
        feedback.setAttribute('aria-live', 'polite');
        if (quiz.answers[q.id] != null) {
            var chosen = q.options[Number(quiz.answers[q.id])];
            feedback.textContent = feedbackFor(chosen ? chosen[1] : 0);
        }
        wrap.appendChild(feedback);

        var actions = el('div', 'mcq-actions');
        var back = el('button', 'btn btn--ghost btn--sm', 'Back');
        back.type = 'button';
        back.disabled = quiz.index === 0;
        back.addEventListener('click', function () {
            if (quiz.index > 0) { quiz.index -= 1; renderQuiz(); }
        });
        var next = el('button', 'btn btn--teal btn--sm', quiz.index === total - 1 ? 'Score & Open Profile' : 'Next');
        next.type = 'button';
        next.disabled = quiz.answers[q.id] == null;
        next.addEventListener('click', function () {
            if (quiz.answers[q.id] == null) { return; }
            if (quiz.index < total - 1) { quiz.index += 1; renderQuiz(); }
            else { finishQuiz(); }
        });
        actions.appendChild(back);
        actions.appendChild(next);
        wrap.appendChild(actions);

        host.appendChild(wrap);
    }

    function feedbackFor(score) {
        var value = Number(score) || 0;
        if (value >= 30) { return 'Solid evidence. Ready for your Profile Dashboard.'; }
        if (value >= 15) { return 'Good baseline. Tools will sharpen the metrics.'; }
        return 'Noted. We will build this step cleanly.';
    }

    function answerQuestion(q, index) {
        quiz.answers[q.id] = String(index);
        renderQuiz();
    }

    function finishQuiz() {
        var form = document.getElementById('lane-test-form');
        if (!form || !window.EmploStartIntake) { return; }
        var hidden = document.getElementById('mcq-answers');
        if (!hidden) {
            hidden = el('div');
            hidden.id = 'mcq-answers';
            hidden.hidden = true;
            form.appendChild(hidden);
        }
        hidden.textContent = '';
        window.EmploStartIntake.DIAGNOSTIC.forEach(function (q) {
            var label = el('label');
            var input = document.createElement('input');
            input.type = 'radio';
            input.name = 'diag-' + q.id;
            input.value = String(quiz.answers[q.id] == null ? 0 : quiz.answers[q.id]);
            input.checked = true;
            label.appendChild(input);
            hidden.appendChild(label);
        });
        quiz.done = true;
        form.dispatchEvent(new Event('submit', { cancelable: true, bubbles: true }));
        refreshDash();
        showView('profile');
        setProfileSub('sub-dashboard');
    }

    // ---------------------------------------------------------------- story

    function storyText() {
        return {
            who_am_i: els.storyWho ? els.storyWho.value : '',
            where_am_i: els.storyWhere ? els.storyWhere.value : '',
            what_i_want: els.storyWhat ? els.storyWhat.value : ''
        };
    }

    function paintMeter() {
        if (!els.storyMeter || !window.EmploStartStory) { return; }
        var parts = storyText();
        var joined = [parts.who_am_i, parts.where_am_i, parts.what_i_want].join(' ');
        var words = window.EmploStartStory.countWords(joined);
        var status = window.EmploStartStory.wordStatus(words);
        els.storyMeter.textContent = words + ' / 300 words' + (
            status === 'good' ? ' · ready' :
            status === 'over' ? ' · long' :
            status === 'start' ? ' · keep going' : ''
        );
    }

    function loadExample() {
        var persona = personaSelected() || 'beginner_ai_brand';
        var example = EXAMPLES[persona] || EXAMPLES.beginner_ai_brand;
        if (els.storyWho) { els.storyWho.value = example.who; }
        if (els.storyWhere) { els.storyWhere.value = example.where; }
        if (els.storyWhat) { els.storyWhat.value = example.what; }
        paintMeter();
    }

    function saveStory() {
        var db = read();
        if (!db || !window.EmploStartStory) { return null; }
        var persona = db.persona || 'beginner_ai_brand';
        var result = window.EmploStartStory.parseStory300(storyText(), persona);
        db = vaultLib().setStory(db, {
            raw_text: result.raw_text,
            who_am_i: result.who_am_i,
            where_am_i: result.where_am_i,
            what_i_want: result.what_i_want,
            word_count: result.word_count,
            extracted_signals: result.extracted_signals
        });
        db = vaultLib().merge(db, result.fields, 'story_parse');
        vaultLib().computeBands(db);
        write(db);
        return result;
    }

    // ---------------------------------------------------------------- Profile Dashboard

    function bandRows(host, bands) {
        if (!host || !vaultLib()) { return; }
        host.textContent = '';
        vaultLib().BAND_KEYS.forEach(function (key) {
            var band = bands[key];
            if (!band) { return; }
            var row = el('div', 'vault-band');
            row.appendChild(el('span', null, key.replace(/_/g, ' ')));
            row.appendChild(el('strong', 'band-' + band.label.toLowerCase().replace(/\s+/g, '-'), band.label));
            host.appendChild(row);
        });
    }

    function lowestBandKey(bands) {
        var lowest = null;
        Object.keys(bands || {}).forEach(function (key) {
            if (!lowest || bands[key].score < bands[lowest].score) { lowest = key; }
        });
        return lowest;
    }

    function safeExternalUrl(raw) {
        var str = String(raw || '').trim();
        if (!str) { return ''; }
        if (/^https?:\/\//i.test(str)) { return str; }
        if (/^[a-z0-9.-]+\.[a-z]{2,}/i.test(str)) { return 'https://' + str; }
        return '';
    }

    function renderProfileDashboard(db) {
        if (!db) { return; }
        var persona = db.persona && window.EmploStartPersonas ? window.EmploStartPersonas.get(db.persona) : null;
        var cp = db.core_profile || {};
        var story = db.story_300 || {};
        var ctx = null;
        (db.target_contexts || []).forEach(function (c) {
            if (c.id === db.active_context_id) { ctx = c; }
        });
        if (!ctx && db.target_contexts && db.target_contexts.length) { ctx = db.target_contexts[0]; }

        var whoTitle = document.getElementById('pd-who-title');
        var whoBody = document.getElementById('pd-who-body');
        var whoMeta = document.getElementById('pd-who-meta');
        if (whoTitle) { whoTitle.textContent = cp.full_name || (persona ? persona.label : 'Candidate Profile'); }
        if (whoBody) { whoBody.textContent = story.who_am_i || (persona ? persona.tone : 'Run Survey to calibrate your identity.'); }
        if (whoMeta) {
            whoMeta.textContent = '';
            if (persona) { whoMeta.appendChild(el('span', 'tag', persona.short)); }
            if (cp.location) { whoMeta.appendChild(el('span', 'tag', cp.location)); }
            if (cp.career_stage) { whoMeta.appendChild(el('span', 'tag', cp.career_stage)); }
        }

        var doBody = document.getElementById('pd-do-body');
        var doTags = document.getElementById('pd-do-tags');
        var skills = cp.skills || [];
        var tools = cp.tools || [];
        var roles = cp.roles_parsed || [];
        if (doBody) {
            if (roles.length || cp.experience_raw) {
                doBody.textContent = (roles.length ? 'Recent: ' + roles.slice(0, 3).join(', ') + '. ' : '') +
                    (story.where_am_i || (cp.experience_raw ? cp.experience_raw.slice(0, 140) + '...' : ''));
            } else {
                doBody.textContent = 'No parsed CV or portfolio text yet. Add data in Survey.';
            }
        }
        if (doTags) {
            doTags.textContent = '';
            skills.concat(tools).slice(0, 8).forEach(function (item) {
                doTags.appendChild(el('span', 'tag', item));
            });
        }

        var wantBody = document.getElementById('pd-want-body');
        var goalInput = document.getElementById('pd-goal-role');
        var targetRole = (ctx && ctx.target_role) || '';
        if (wantBody) {
            wantBody.textContent = story.what_i_want || (targetRole ? 'Target lane: ' + targetRole : 'Set your target role under Links & Goal.');
        }
        if (goalInput && !goalInput.matches(':focus') && targetRole && !goalInput.value) {
            goalInput.value = targetRole;
        }

        var liInput = document.getElementById('pd-linkedin-url');
        var pfInput = document.getElementById('pd-portfolio-url');
        var ghInput = document.getElementById('pd-github-url');
        var linksPills = document.getElementById('pd-links-pills');
        var links = cp.portfolio_links || [];
        if (liInput && !liInput.matches(':focus')) { liInput.value = cp.linkedin_url || ''; }
        if (pfInput && !pfInput.matches(':focus')) { pfInput.value = links[0] || ''; }
        if (ghInput && !ghInput.matches(':focus')) { ghInput.value = links[1] || ''; }
        if (linksPills) {
            linksPills.textContent = '';
            [
                { label: 'LinkedIn', url: cp.linkedin_url },
                { label: 'Portfolio', url: links[0] },
                { label: 'GitHub', url: links[1] }
            ].forEach(function (entry) {
                var safe = safeExternalUrl(entry.url);
                if (!safe) { return; }
                var a = el('a', 'chip', entry.label);
                a.href = safe;
                a.target = '_blank';
                a.rel = 'noopener noreferrer';
                linksPills.appendChild(a);
            });
        }
    }

    function refreshDash() {
        var db = read();
        if (!db || !vaultLib()) { return; }
        var bands = vaultLib().computeBands(db);
        bandRows(els.dashBands, bands);
        renderProfileDashboard(db);

        var lowest = lowestBandKey(bands);
        var step = BAND_TOOLS[lowest] || { label: 'Open Career Tools', target: 'tools' };
        if (els.dashNextText) {
            els.dashNextText.textContent = 'Priority focus: ' + String(lowest || 'evidence').replace(/_/g, ' ') + '. Suggested next: ' + step.label + '.';
        }
        if (els.dashNextButton) {
            els.dashNextButton.textContent = step.label;
            els.dashNextButton.setAttribute('data-nav', step.target);
        }
    }

    function saveOfficialLinks() {
        var db = read();
        if (!db || !vaultLib()) { return; }
        var goalVal = ((document.getElementById('pd-goal-role') || {}).value || '').trim();
        var li = (document.getElementById('pd-linkedin-url') || {}).value || '';
        var pf = (document.getElementById('pd-portfolio-url') || {}).value || '';
        var gh = (document.getElementById('pd-github-url') || {}).value || '';
        var portfolioList = [safeExternalUrl(pf), safeExternalUrl(gh)].filter(Boolean);

        if (goalVal) {
            if (!db.target_contexts || !db.target_contexts.length) {
                db.target_contexts = [{ id: 'ctx-main', label: goalVal, target_role: goalVal, target_jd: '', target_industry: '', notes: '' }];
            } else {
                db.target_contexts[0].target_role = goalVal;
                db.target_contexts[0].label = goalVal;
            }
            db.active_context_id = db.target_contexts[0].id;
        }
        db = vaultLib().setField(db, 'linkedin_url', safeExternalUrl(li) || li.trim(), 'manual');
        db = vaultLib().setField(db, 'portfolio_links', portfolioList, 'manual');
        write(db);
        refreshDash();
        setProfileSub('sub-dashboard');
        notifyTBD('SAVED LOCALLY', 'Your official profile links and target role are stored in this browser.', '');
    }

    // ---------------------------------------------------------------- resources & videos

    function openResourceModal(item, kind) {
        var dlg = document.getElementById('resource-dialog');
        if (!dlg) { return; }
        document.getElementById('resource-dialog-kicker').textContent = (item.tag || kind || 'Resource') + (item.pillar ? ' · ' + item.pillar : '');
        document.getElementById('resource-dialog-title').textContent = item.title || '';
        document.getElementById('resource-dialog-body').textContent = item.body || item.summary || item.takeaway || '';
        var list = document.getElementById('resource-dialog-points');
        list.textContent = '';
        (item.points || []).forEach(function (pt) {
            list.appendChild(el('li', null, pt));
        });
        var actBtn = document.getElementById('resource-dialog-action');
        if (item.target && item.actionLabel) {
            actBtn.hidden = false;
            actBtn.textContent = item.actionLabel;
            actBtn.onclick = function () { dlg.close(); navigate(item.target); };
        } else {
            actBtn.hidden = true;
        }
        if (dlg.showModal) { dlg.showModal(); }
    }

    function renderResourcesAndVideos(data) {
        var pbHost = document.getElementById('res-playbooks-grid');
        var blHost = document.getElementById('res-blogs-grid');
        var bkHost = document.getElementById('res-books-grid');
        var vidHost = document.getElementById('videos-grid');

        if (pbHost) {
            pbHost.textContent = '';
            (data.playbooks || []).forEach(function (pb) {
                var card = el('article', 'res-card');
                card.appendChild(el('p', 'kicker', pb.pillar));
                card.appendChild(el('h3', null, pb.title));
                card.appendChild(el('p', null, pb.summary));
                var foot = el('div', 'res-card-foot');
                var readBtn = el('button', 'btn btn--teal btn--sm', 'Read');
                readBtn.type = 'button';
                readBtn.addEventListener('click', function () { openResourceModal(pb, 'Playbook'); });
                foot.appendChild(readBtn);
                card.appendChild(foot);
                pbHost.appendChild(card);
            });
        }

        if (blHost) {
            blHost.textContent = '';
            (data.blogs || []).forEach(function (blog) {
                var card = el('article', 'res-card');
                card.appendChild(el('p', 'kicker', blog.pillar + ' · ' + blog.readTime));
                card.appendChild(el('h3', null, blog.title));
                card.appendChild(el('p', null, blog.excerpt));
                var foot = el('div', 'res-card-foot');
                var btn = el('button', 'btn btn--ghost btn--sm', 'Read');
                btn.type = 'button';
                btn.addEventListener('click', function () { openResourceModal(blog, 'Blog'); });
                foot.appendChild(btn);
                card.appendChild(foot);
                blHost.appendChild(card);
            });
        }

        if (bkHost) {
            bkHost.textContent = '';
            (data.books || []).forEach(function (book) {
                var card = el('article', 'res-card');
                card.appendChild(el('p', 'kicker', book.pillar));
                card.appendChild(el('h3', null, book.title));
                card.appendChild(el('p', null, book.author + ' · ' + book.takeaway));
                var foot = el('div', 'res-card-foot');
                var btn = el('button', 'btn btn--ghost btn--sm', 'Bookmark');
                btn.type = 'button';
                btn.addEventListener('click', function () {
                    var on = btn.getAttribute('data-saved') === '1';
                    btn.setAttribute('data-saved', on ? '0' : '1');
                    btn.textContent = on ? 'Bookmark' : 'Saved';
                    btn.classList.toggle('btn--teal', !on);
                    btn.classList.toggle('btn--ghost', on);
                });
                foot.appendChild(btn);
                card.appendChild(foot);
                bkHost.appendChild(card);
            });
        }

        if (vidHost) {
            vidHost.textContent = '';
            (data.videos_tbd || []).forEach(function (vid, index) {
                var card = el('article', 'video-card');
                var top = el('div', 'section-head-inline');
                top.appendChild(el('span', 'tbd-badge', 'TBD · ' + vid.duration));
                top.appendChild(el('span', 'tag', vid.pillar));
                card.appendChild(top);
                card.appendChild(el('h3', null, String(index + 1).padStart(2, '0') + ' · ' + vid.title));
                card.appendChild(el('p', null, vid.summary));
                var foot = el('div', 'video-card-foot');
                var previewBtn = el('button', 'btn btn--ghost btn--sm', 'Preview');
                previewBtn.type = 'button';
                previewBtn.addEventListener('click', function () {
                    notifyTBD(
                        'VIDEO IN PRODUCTION · TBD',
                        vid.title + ' (' + vid.duration + ') is under construction (TBD). Use the live matching tool now.',
                        vid.fallbackTarget || 'tools'
                    );
                });
                var liveBtn = el('button', 'btn btn--teal btn--sm', 'Open Tool');
                liveBtn.type = 'button';
                liveBtn.setAttribute('data-nav', vid.fallbackTarget || 'tools');
                foot.appendChild(previewBtn);
                foot.appendChild(liveBtn);
                card.appendChild(foot);
                vidHost.appendChild(card);
            });
        }
    }

    function loadResources() {
        fetch('data/resources.json', { cache: 'no-cache' })
            .then(function (r) { if (!r.ok) { throw new Error('HTTP ' + r.status); } return r.json(); })
            .then(renderResourcesAndVideos)
            .catch(function () { /* local fallback clean */ });
    }

    // ---------------------------------------------------------------- chat tab TBD

    function handleChatTBD(text) {
        var feed = document.getElementById('chat-tbd-feed');
        var q = String(text || '').trim();
        if (!q || !feed) { return; }

        var userMsg = el('div', 'chat-msg chat-msg--user');
        userMsg.appendChild(el('p', null, q));
        feed.appendChild(userMsg);

        notifyTBD(
            'LIVE CHAT TBD · UNDER CONSTRUCTION',
            'Live mentor & AI chat is under construction (TBD). Showing verified offline guidance below.',
            ''
        );

        var db = read();
        var replyObj = (window.EmploStartCoach && window.EmploStartCoach.answer)
            ? window.EmploStartCoach.answer(q, { persona: db && db.persona })
            : { reply: 'Live chat is TBD. Switch to Career Tools for instant offline evaluation.', actions: [] };

        var botMsg = el('div', 'chat-msg chat-msg--bot');
        botMsg.appendChild(el('span', 'tbd-mini', 'TBD PREVIEW · OFFLINE GUIDE'));
        botMsg.appendChild(el('p', null, replyObj.reply));
        if (replyObj.actions && replyObj.actions.length) {
            var row = el('div', 'actions');
            replyObj.actions.slice(0, 2).forEach(function (act) {
                var btn = el('button', 'btn btn--ghost btn--sm', act.label);
                btn.type = 'button';
                btn.setAttribute('data-nav', act.target);
                row.appendChild(btn);
            });
            botMsg.appendChild(row);
        }
        feed.appendChild(botMsg);
        feed.scrollTop = feed.scrollHeight;
    }

    // ---------------------------------------------------------------- privacy & wiring

    function paintPrivacy() {
        if (!vaultLib()) { return; }
        var session = vaultLib().mode() === 'session';
        if (els.privacy) { els.privacy.setAttribute('aria-pressed', session ? 'true' : 'false'); }
        if (els.vaultMode) { els.vaultMode.value = session ? 'session' : 'persistent'; }
    }

    function togglePrivacy() {
        if (!vaultLib()) { return; }
        var next = vaultLib().mode() === 'session' ? 'persistent' : 'session';
        vaultLib().setMode(next);
        paintPrivacy();
        if (els.vaultNote) {
            els.vaultNote.textContent = next === 'session'
                ? 'Shared PC mode active: wipes when this tab closes.'
                : 'Your career draft belongs to you, not an ad network. Everything stays inside this browser.';
        }
    }

    function wire() {
        var splashBtn = document.getElementById('splash-enter');
        if (splashBtn) { splashBtn.addEventListener('click', dismissSplash); }

        Array.prototype.forEach.call(document.querySelectorAll('.bottom-tab'), function (button) {
            button.addEventListener('click', function () { showView(button.getAttribute('data-step')); });
        });

        document.addEventListener('click', function (event) {
            var sp = event.target.closest && event.target.closest('[data-survey-pane]');
            if (sp) { setSurveyPane(sp.getAttribute('data-survey-pane')); return; }

            var ps = event.target.closest && event.target.closest('[data-profile-sub]');
            if (ps) { setProfileSub(ps.getAttribute('data-profile-sub')); return; }

            var ts = event.target.closest && event.target.closest('[data-tools-sub]');
            if (ts) { setToolsSub(ts.getAttribute('data-tools-sub')); return; }

            var rf = event.target.closest && event.target.closest('[data-res-filter]');
            if (rf) { setResourceFilter(rf.getAttribute('data-res-filter')); return; }

            var cp = event.target.closest && event.target.closest('[data-chat-probe]');
            if (cp) { handleChatTBD(cp.getAttribute('data-chat-probe')); return; }

            var nav = event.target.closest && event.target.closest('[data-nav]');
            if (nav) { event.preventDefault(); navigate(nav.getAttribute('data-nav')); }
        });

        document.addEventListener('emplostart:navigate', function (event) {
            navigate(event.detail && event.detail.target);
        });
        document.addEventListener('emplostart:vault-changed', refreshDash);

        ['status', 'resource'].forEach(function (prefix) {
            var dlg = document.getElementById(prefix + '-dialog');
            var close = document.getElementById(prefix + '-dialog-close') || document.getElementById(prefix + '-close');
            if (dlg && close) { close.addEventListener('click', function () { dlg.close(); }); }
            if (dlg) {
                dlg.addEventListener('click', function (event) {
                    if (event.target === dlg) { dlg.close(); }
                });
            }
        });

        var tbdClose = document.getElementById('tbd-toast-close');
        if (tbdClose) {
            tbdClose.addEventListener('click', function () {
                var toast = document.getElementById('tbd-toast');
                if (toast) { toast.hidden = true; }
            });
        }

        if (els.personaContinue) {
            els.personaContinue.addEventListener('click', function () {
                showView('profile');
                setProfileSub('sub-dashboard');
            });
        }
        if (els.personaSkip) {
            els.personaSkip.addEventListener('click', function () {
                showView('profile');
                setProfileSub('sub-dashboard');
            });
        }

        var linksSave = document.getElementById('pd-links-save');
        if (linksSave) { linksSave.addEventListener('click', saveOfficialLinks); }

        var aiAdviceBtn = document.getElementById('pd-ai-advice-btn');
        if (aiAdviceBtn) {
            aiAdviceBtn.addEventListener('click', function () {
                notifyTBD(
                    'AI ADVISOR · TBD / UNDER CONSTRUCTION',
                    'Context-aware AI profile critique is under construction (TBD). Use Direct Diagnosis for instant evaluation.',
                    'tool:ats'
                );
            });
        }

        if (els.privacy) { els.privacy.addEventListener('click', togglePrivacy); }
        if (els.vaultMode) {
            els.vaultMode.addEventListener('change', function () {
                if (vaultLib()) { vaultLib().setMode(els.vaultMode.value); }
                paintPrivacy();
            });
        }

        var quizCoach = document.getElementById('quiz-coach');
        if (quizCoach) {
            quizCoach.addEventListener('click', function () {
                if (window.EmploStartCoach) {
                    window.EmploStartCoach.open();
                    window.EmploStartCoach.ask('How does ATS work and where do I start?');
                }
            });
        }

        var chatForm = document.getElementById('chat-tbd-form');
        var chatInput = document.getElementById('chat-tbd-input');
        if (chatForm && chatInput) {
            chatForm.addEventListener('submit', function (event) {
                event.preventDefault();
                var txt = chatInput.value.trim();
                if (!txt) { return; }
                chatInput.value = '';
                handleChatTBD(txt);
            });
        }
        var chatOfflineBtn = document.getElementById('chat-open-offline');
        if (chatOfflineBtn) {
            chatOfflineBtn.addEventListener('click', function () {
                if (window.EmploStartCoach) { window.EmploStartCoach.open(); }
            });
        }

        var betaBtn = document.getElementById('beta-copy-note');
        if (betaBtn) {
            betaBtn.addEventListener('click', function () {
                var status = document.getElementById('beta-copy-status');
                var noteText = 'EmploStart Web-Native Beta | Viewport: ' + window.innerWidth + 'x' + window.innerHeight +
                    ' | Theme: ' + (document.documentElement.getAttribute('data-theme') || 'light');
                if (navigator.clipboard && navigator.clipboard.writeText) {
                    navigator.clipboard.writeText(noteText).then(function () {
                        if (status) { status.textContent = 'Copied local build info.'; }
                    }, function () {
                        if (status) { status.textContent = noteText; }
                    });
                } else if (status) {
                    status.textContent = noteText;
                }
            });
        }

        if (els.storyWho) { els.storyWho.addEventListener('input', paintMeter); }
        if (els.storyWhere) { els.storyWhere.addEventListener('input', paintMeter); }
        if (els.storyWhat) { els.storyWhat.addEventListener('input', paintMeter); }
        if (els.storyExample) { els.storyExample.addEventListener('click', loadExample); }
        if (els.storyExtract) {
            els.storyExtract.addEventListener('click', function () {
                var result = saveStory();
                if (result) {
                    refreshDash();
                    showView('profile');
                    setProfileSub('sub-dashboard');
                }
            });
        }
    }

    function restoreStory() {
        var db = read();
        if (!db || !db.story_300) { return; }
        if (els.storyWho) { els.storyWho.value = db.story_300.who_am_i || ''; }
        if (els.storyWhere) { els.storyWhere.value = db.story_300.where_am_i || ''; }
        if (els.storyWhat) { els.storyWhat.value = db.story_300.what_i_want || ''; }
        paintMeter();
    }

    function init() {
        els.personaGrid = document.getElementById('persona-grid');
        els.personaContinue = document.getElementById('persona-continue');
        els.personaSkip = document.getElementById('persona-skip');
        els.personaNote = document.getElementById('persona-note');
        els.questions = document.getElementById('lane-test-questions');
        els.storyWho = document.getElementById('story-who');
        els.storyWhere = document.getElementById('story-where');
        els.storyWhat = document.getElementById('story-what');
        els.storyMeter = document.getElementById('story-meter');
        els.storyExample = document.getElementById('story-example');
        els.storyExtract = document.getElementById('story-extract');
        els.storySummary = document.getElementById('story-summary');
        els.dashBands = document.getElementById('dash-bands');
        els.dashNextText = document.getElementById('dash-next-text');
        els.dashNextButton = document.getElementById('dash-next-button');
        els.privacy = document.getElementById('privacy-toggle');
        els.vaultMode = document.getElementById('vault-mode');
        els.vaultNote = document.getElementById('vault-note');

        wire();
        renderPersonas();
        paintPrivacy();
        restoreStory();
        if (els.questions && window.EmploStartIntake) { renderQuiz(); }
        refreshDash();
        loadResources();
        showView('survey', false);

        window.setTimeout(dismissSplash, 1000);
    }

    window.EmploStartApp = {
        init: init,
        showView: showView,
        navigate: navigate,
        openPath: openPath,
        refreshDash: refreshDash,
        selectPersona: selectPersona,
        saveStory: saveStory,
        renderQuiz: renderQuiz,
        notifyTBD: notifyTBD,
        dismissSplash: dismissSplash,
        quizState: function () { return quiz; }
    };

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
