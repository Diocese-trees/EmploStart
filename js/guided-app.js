/*
 * EmploStart: 5-Tab Local Career Platform Controller.
 *
 * Manages the five core tabs (Profile Dashboard, Career Tools, Resources & Reads,
 * Bite-Size Videos TBD, Mentor & AI Chat TBD), three bottom-taper pages
 * (Contact, How to Help, Beta Testing), survey gating, official profile links,
 * resource rendering from data/resources.json, and bold TBD notifications.
 *
 * Public surface: window.EmploStartApp
 */
(function () {
    'use strict';

    var vaultLib = function () { return window.EmploStartVault; };
    var els = {};
    var quiz = { index: 0, answers: {}, done: false };
    var surveyCollapsed = false;
    var resourcesData = null;
    var resFilter = 'all';
    var toastTimer = null;

    var VIEWS = ['profile', 'tools', 'resources', 'videos', 'chat', 'contact', 'help', 'beta'];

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

    // ---------------------------------------------------------------- view navigation

    function focusViewHeading(host) {
        if (!host) { return; }
        var heading = host.querySelector('h1, h2');
        if (!heading) { return; }
        if (!heading.hasAttribute('tabindex')) { heading.setAttribute('tabindex', '-1'); }
        heading.focus({ preventScroll: true });
    }

    function showView(name, moveFocus) {
        var target = VIEWS.indexOf(name) !== -1 ? name : 'profile';
        if (name === 'start') {
            target = 'profile';
            surveyCollapsed = false;
        }
        VIEWS.forEach(function (key) {
            var host = document.getElementById('view-' + key);
            if (host) { host.hidden = key !== target; }
        });
        Array.prototype.forEach.call(document.querySelectorAll('.step-button'), function (button) {
            var step = button.getAttribute('data-step');
            var on = step === target;
            if (on) { button.setAttribute('aria-current', 'step'); }
            else { button.removeAttribute('aria-current'); }
        });
        window.scrollTo({ top: 0, behavior: reducedMotion() ? 'auto' : 'smooth' });
        if (moveFocus !== false) { focusViewHeading(document.getElementById('view-' + target)); }

        if (target === 'profile' || target === 'tools') { refreshDash(); }
        if (target === 'videos') {
            notifyTBD(
                'UNDER CONSTRUCTION · VIDEOS TBD',
                'Expert bite-size videos are currently in production (TBD). Tap any card below to view its brief or open the live tool.',
                'tools'
            );
        } else if (target === 'chat') {
            notifyTBD(
                'LIVE CHAT TBD · UNDER CONSTRUCTION',
                'Live mentor and profile-aware AI chat is being built (TBD). Ask below to preview or launch the Offline Local Guide.',
                ''
            );
        }
    }

    function openPath(id) {
        var body = document.getElementById(id);
        if (!body) { return; }
        body.hidden = false;
        var opener = document.querySelector('[data-open="' + id + '"]');
        if (opener) { opener.setAttribute('aria-expanded', 'true'); }
        if (id === 'path-story' && els.storyWho) {
            els.storyWho.focus();
        } else {
            body.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth', block: 'start' });
        }
    }

    function navigate(target) {
        if (!target) { return; }
        if (target === 'survey') {
            surveyCollapsed = false;
            showView('profile');
            var s = document.getElementById('survey-section');
            if (s) { s.hidden = false; s.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth', block: 'start' }); }
            return;
        }
        if (target.indexOf('page:') === 0) {
            showView(target.slice(5));
            return;
        }
        if (target === 'start' || target === 'profile' || target === 'tools' || target === 'resources' || target === 'videos' || target === 'chat') {
            showView(target);
            return;
        }
        if (target === 'resources:challenge' || target === 'challenge') {
            showView('resources');
            setResourceFilter('challenge');
            var c = document.getElementById('view-challenge');
            if (c) { c.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth', block: 'start' }); }
            return;
        }
        if (target === 'story') {
            showView('profile');
            openPath('path-story');
            return;
        }
        if (target === 'quiz') {
            showView('profile');
            openPath('path-quiz');
            return;
        }
        if (target === 'vault') {
            showView('profile');
            var vault = document.querySelector('.vault');
            if (vault) { vault.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth', block: 'start' }); }
            return;
        }
        if (target === 'library') {
            showView('tools');
            var library = document.getElementById('library');
            if (library) { library.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth', block: 'start' }); }
            return;
        }
        if (target === 'pledge') {
            var footer = document.querySelector('.site-footer');
            if (footer) { footer.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth', block: 'start' }); }
            return;
        }
        if (target === 'status') {
            openStatus();
            return;
        }
        if (target.indexOf('tool:') === 0) {
            var tool = target.slice(5);
            showView('tools');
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
            var sec = document.getElementById('view-challenge');
            if (sec) { sec.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth', block: 'start' }); }
            return;
        }
        if (target.indexOf('guide:') === 0) {
            showView('tools');
            var guide = document.getElementById('guide-ai');
            if (guide) {
                guide.open = true;
                guide.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth', block: 'center' });
            }
            return;
        }
    }

    function openPrompt(id) {
        showView('tools');
        var library = document.getElementById('library');
        if (library) { library.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth', block: 'start' }); }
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
            card.appendChild(el('span', 'persona-tip', persona.tip));
            card.addEventListener('click', function () { selectPersona(persona.key, false); });
            host.appendChild(card);
        });
        var active = personaSelected();
        if (active) { selectPersona(active, false); }
    }

    function selectPersona(key, scrollToDash) {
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
            els.personaContinue.disabled = false;
            els.personaContinue.textContent = 'Unlock Dashboard as ' + persona.short;
        }
        if (els.personaNote) {
            els.personaNote.textContent = persona.firstStep ? 'Suggested next: ' + persona.firstStep : '';
        }
        refreshDash();
        if (scrollToDash) {
            var dash = document.getElementById('profile-dashboard');
            if (dash) { dash.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth', block: 'start' }); }
        }
    }

    // ---------------------------------------------------------------- 12-tap survey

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
        var next = el('button', 'btn btn--teal btn--sm', quiz.index === total - 1 ? 'Score Readiness Bands' : 'Next');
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
        if (value >= 30) { return 'Solid proof. We will put this on your Profile Dashboard.'; }
        if (value >= 15) { return 'Good start. We can sharpen the evidence in two tools.'; }
        return 'Totally normal. We will tackle this step first without guesswork.';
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

        var retake = el('button', 'btn btn--ghost btn--sm', 'Retake Survey');
        retake.type = 'button';
        retake.addEventListener('click', function () {
            quiz = { index: 0, answers: {}, done: false };
            if (hidden) { hidden.textContent = ''; }
            var result = document.getElementById('lane-test-result');
            if (result) { result.textContent = ''; }
            renderQuiz();
        });
        var result = document.getElementById('lane-test-result');
        if (result) { result.appendChild(retake); }
        surveyCollapsed = true;
        refreshDash();
        document.dispatchEvent(new CustomEvent('emplostart:vault-changed'));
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
            status === 'over' ? ' · concise trim suggested' :
            status === 'start' ? ' · keep going' : ''
        );
        els.storyMeter.classList.toggle('is-good', status === 'good');
        els.storyMeter.classList.toggle('is-over', status === 'over');
    }

    function loadExample() {
        var persona = personaSelected() || 'beginner_ai_brand';
        var example = EXAMPLES[persona] || EXAMPLES.beginner_ai_brand;
        if (els.storyWho) { els.storyWho.value = example.who; }
        if (els.storyWhere) { els.storyWhere.value = example.where; }
        if (els.storyWhat) { els.storyWhat.value = example.what; }
        paintMeter();
        if (els.storyWho) { els.storyWho.focus(); }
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

    function renderStorySummary(result) {
        var host = els.storySummary;
        if (!host || !result) { return; }
        host.textContent = '';
        host.hidden = false;
        host.appendChild(el('p', 'story-summary-head', 'Profile updated from your words'));
        var chips = el('div', 'story-signals');
        (result.extracted_signals.length ? result.extracted_signals : ['Saved to dashboard.']).forEach(function (signal) {
            chips.appendChild(el('span', 'story-chip', signal));
        });
        host.appendChild(chips);
        var actions = el('div', 'actions');
        result.recommended.tools.forEach(function (tool) {
            var button = el('button', 'btn btn--ghost btn--sm', 'Open ' + tool.name);
            button.type = 'button';
            button.setAttribute('data-nav', 'tool:' + tool.id);
            actions.appendChild(button);
        });
        result.recommended.prompts.forEach(function (id) {
            var button = el('button', 'btn btn--ghost btn--sm', 'Run Prompt ' + id);
            button.type = 'button';
            button.setAttribute('data-nav', 'prompt:' + id);
            actions.appendChild(button);
        });
        host.appendChild(actions);
    }

    // ---------------------------------------------------------------- Profile Dashboard + Links

    function bandRows(host, bands) {
        if (!host || !vaultLib()) { return; }
        host.textContent = '';
        var keys = vaultLib().BAND_KEYS;
        keys.forEach(function (key) {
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

    function renderProfileDashboard(db, bands) {
        if (!db) { return; }
        var persona = db.persona && window.EmploStartPersonas ? window.EmploStartPersonas.get(db.persona) : null;
        var cp = db.core_profile || {};
        var story = db.story_300 || {};
        var ctx = null;
        (db.target_contexts || []).forEach(function (c) {
            if (c.id === db.active_context_id) { ctx = c; }
        });
        if (!ctx && db.target_contexts && db.target_contexts.length) { ctx = db.target_contexts[0]; }

        // 01 Who You Are
        var whoTitle = document.getElementById('pd-who-title');
        var whoBody = document.getElementById('pd-who-body');
        var whoMeta = document.getElementById('pd-who-meta');
        if (whoTitle) { whoTitle.textContent = cp.full_name || (persona ? persona.label : 'Candidate Profile'); }
        if (whoBody) {
            whoBody.textContent = story.who_am_i || (persona ? persona.tone : 'Pick your persona above or upload your CV to populate Who You Are.');
        }
        if (whoMeta) {
            whoMeta.textContent = '';
            if (persona) { whoMeta.appendChild(el('span', 'tag', persona.short)); }
            if (cp.location) { whoMeta.appendChild(el('span', 'tag', cp.location)); }
            if (cp.career_stage) { whoMeta.appendChild(el('span', 'tag', cp.career_stage)); }
        }

        // 02 What You Do
        var doBody = document.getElementById('pd-do-body');
        var doTags = document.getElementById('pd-do-tags');
        var skills = cp.skills || [];
        var tools = cp.tools || [];
        var roles = cp.roles_parsed || [];
        if (doBody) {
            if (roles.length || cp.experience_raw) {
                doBody.textContent = (roles.length ? 'Recent roles: ' + roles.slice(0, 3).join(', ') + '. ' : '') +
                    (story.where_am_i || (cp.experience_raw ? cp.experience_raw.slice(0, 140) + '...' : ''));
            } else {
                doBody.textContent = 'No parsed CV, portfolio or role notes yet. Upload or paste your background below.';
            }
        }
        if (doTags) {
            doTags.textContent = '';
            skills.concat(tools).slice(0, 8).forEach(function (item) {
                doTags.appendChild(el('span', 'tag', item));
            });
        }

        // 03 Who You Want To Be
        var wantBody = document.getElementById('pd-want-body');
        var goalInput = document.getElementById('pd-goal-role');
        var targetRole = (ctx && ctx.target_role) || '';
        if (wantBody) {
            wantBody.textContent = story.what_i_want || (targetRole ? 'Aiming for: ' + targetRole : 'Save a target role below or run Career Pivot Planner.');
        }
        if (goalInput && !goalInput.matches(':focus') && targetRole && !goalInput.value) {
            goalInput.value = targetRole;
        }

        // Official Profile Links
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
                { label: 'GitHub / Work', url: links[1] }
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

        // Toggle survey gate vs compact bar
        var surveySection = document.getElementById('survey-section');
        var toggleBtn = document.getElementById('toggle-survey-collapse');
        if (surveySection && toggleBtn) {
            surveySection.hidden = surveyCollapsed;
            toggleBtn.textContent = surveyCollapsed ? 'Show survey' : 'Hide survey';
        }
    }

    function refreshDash() {
        var db = read();
        if (!db || !vaultLib()) { return; }
        var bands = vaultLib().computeBands(db);
        bandRows(els.dashBands, bands);
        renderProfileDashboard(db, bands);

        var text = '';
        var label = 'Open Tool';
        var target = 'tool:ats';
        var persona = db.persona && window.EmploStartPersonas ? window.EmploStartPersonas.get(db.persona) : null;
        var hasStory = Boolean(db.story_300 && db.story_300.raw_text);
        var hasData = Boolean((db.core_profile && db.core_profile.skills && db.core_profile.skills.length) || (db.core_profile && db.core_profile.linkedin_url));
        var scored = Object.keys(db.readiness_bands || {}).length > 0;

        if (!db.persona && !hasData) {
            text = 'Pick your persona above and drop a CV or complete the 12-tap survey to calibrate advice.';
            label = 'Start Quick Survey';
            target = 'quiz';
        } else if (!hasStory && !scored && !hasData) {
            text = 'Add a CV upload, 300-word note or 12-tap survey so every tool pre-fills for you.';
            label = 'Process CV / Story';
            target = 'story';
        } else {
            var lowest = lowestBandKey(bands);
            var step = BAND_TOOLS[lowest] || { label: 'Open Tools', target: 'tools' };
            text = 'Priority gap: ' + String(lowest || 'evidence').replace(/_/g, ' ') + '. Next direct action: ' + step.label + '.';
            label = step.label;
            target = step.target;
        }
        if (persona && db.persona) {
            text = persona.short + ' · ' + text;
        }
        if (els.dashNextText) { els.dashNextText.textContent = text; }
        if (els.dashNextButton) {
            els.dashNextButton.textContent = label;
            els.dashNextButton.setAttribute('data-nav', target);
        }
    }

    function saveOfficialLinks() {
        var db = read();
        if (!db || !vaultLib()) { return; }
        var li = (document.getElementById('pd-linkedin-url') || {}).value || '';
        var pf = (document.getElementById('pd-portfolio-url') || {}).value || '';
        var gh = (document.getElementById('pd-github-url') || {}).value || '';
        var portfolioList = [safeExternalUrl(pf), safeExternalUrl(gh)].filter(Boolean);
        db = vaultLib().setField(db, 'linkedin_url', safeExternalUrl(li) || li.trim(), 'manual');
        db = vaultLib().setField(db, 'portfolio_links', portfolioList, 'manual');
        write(db);
        refreshDash();
        notifyTBD('PROFILE LINKS SAVED', 'Your official LinkedIn and Portfolio links are stored locally inside your browser vault.', '');
    }

    function saveTargetGoal() {
        var db = read();
        if (!db || !vaultLib()) { return; }
        var input = document.getElementById('pd-goal-role');
        var val = input ? input.value.trim() : '';
        if (!val) { return; }
        if (!db.target_contexts || !db.target_contexts.length) {
            db.target_contexts = [{ id: 'ctx-main', label: val, target_role: val, target_jd: '', target_industry: '', notes: '' }];
            db.active_context_id = 'ctx-main';
        } else {
            db.target_contexts[0].target_role = val;
            db.target_contexts[0].label = val;
            db.active_context_id = db.target_contexts[0].id;
        }
        write(db);
        refreshDash();
    }

    // ---------------------------------------------------------------- resources & videos

    function setResourceFilter(filter) {
        resFilter = filter || 'all';
        Array.prototype.forEach.call(document.querySelectorAll('[data-res-filter]'), function (btn) {
            var active = btn.getAttribute('data-res-filter') === resFilter;
            btn.classList.toggle('is-active', active);
        });
        var map = {
            playbooks: document.getElementById('res-sec-playbooks'),
            blogs: document.getElementById('res-sec-blogs'),
            books: document.getElementById('res-sec-books'),
            challenge: document.getElementById('view-challenge')
        };
        Object.keys(map).forEach(function (k) {
            if (!map[k]) { return; }
            map[k].hidden = !(resFilter === 'all' || resFilter === k);
        });
    }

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
            actBtn.onclick = function () {
                dlg.close();
                navigate(item.target);
            };
        } else {
            actBtn.hidden = true;
        }
        if (dlg.showModal) { dlg.showModal(); }
    }

    function renderResourcesAndVideos(data) {
        resourcesData = data;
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
                var readBtn = el('button', 'btn btn--teal btn--sm', 'Read Playbook');
                readBtn.type = 'button';
                readBtn.addEventListener('click', function () { openResourceModal(pb, 'Playbook'); });
                var goBtn = el('button', 'btn btn--ghost btn--sm', pb.actionLabel || 'Open Tool');
                goBtn.type = 'button';
                goBtn.setAttribute('data-nav', pb.target || 'tools');
                foot.appendChild(readBtn);
                foot.appendChild(goBtn);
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
                var btn = el('button', 'btn btn--ghost btn--sm', 'Read Essay');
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
                var btn = el('button', 'btn btn--ghost btn--sm', 'Bookmark Read');
                btn.type = 'button';
                btn.addEventListener('click', function () {
                    var on = btn.getAttribute('data-saved') === '1';
                    btn.setAttribute('data-saved', on ? '0' : '1');
                    btn.textContent = on ? 'Bookmark Read' : 'Saved to List';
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
                var previewBtn = el('button', 'btn btn--ghost btn--sm', 'Preview Brief');
                previewBtn.type = 'button';
                previewBtn.addEventListener('click', function () {
                    notifyTBD(
                        'VIDEO IN PRODUCTION · TBD',
                        vid.title + ' (' + vid.duration + ') is under construction (TBD). Use the live matching tool in the meantime.',
                        vid.fallbackTarget || 'tools'
                    );
                });
                var liveBtn = el('button', 'btn btn--teal btn--sm', 'Open Live Tool');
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

    // ---------------------------------------------------------------- chat tab TBD preview

    function handleChatTBD(text) {
        var feed = document.getElementById('chat-tbd-feed');
        var q = String(text || '').trim();
        if (!q || !feed) { return; }

        var userMsg = el('div', 'chat-msg chat-msg--user');
        userMsg.appendChild(el('p', null, q));
        feed.appendChild(userMsg);

        notifyTBD(
            'LIVE CHAT TBD · UNDER CONSTRUCTION',
            'Live mentor & context-aware AI chat is under construction (TBD). Showing verified offline guidance below.',
            ''
        );

        var db = read();
        var replyObj = (window.EmploStartCoach && window.EmploStartCoach.answer)
            ? window.EmploStartCoach.answer(q, { persona: db && db.persona })
            : { title: 'Offline Local Guide', reply: 'Live chat is TBD. Try the Career Tools tab for instant local diagnostics.', actions: [] };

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
                ? 'Shared PC mode active: everything wipes when this tab closes.'
                : 'Your career draft belongs to you, not an ad network. Everything stays inside this browser.';
        }
    }

    function wire() {
        Array.prototype.forEach.call(document.querySelectorAll('.step-button'), function (button) {
            button.addEventListener('click', function () { showView(button.getAttribute('data-step')); });
        });

        document.addEventListener('click', function (event) {
            var resBtn = event.target.closest && event.target.closest('[data-res-filter]');
            if (resBtn) {
                setResourceFilter(resBtn.getAttribute('data-res-filter'));
                return;
            }
            var chatProbe = event.target.closest && event.target.closest('[data-chat-probe]');
            if (chatProbe) {
                handleChatTBD(chatProbe.getAttribute('data-chat-probe'));
                return;
            }
            var opener = event.target.closest && event.target.closest('[data-open]');
            if (opener) {
                event.preventDefault();
                openPath(opener.getAttribute('data-open'));
                return;
            }
            var nav = event.target.closest && event.target.closest('[data-nav]');
            if (nav) {
                event.preventDefault();
                navigate(nav.getAttribute('data-nav'));
            }
        });

        document.addEventListener('emplostart:navigate', function (event) {
            navigate(event.detail && event.detail.target);
        });
        document.addEventListener('emplostart:vault-changed', refreshDash);

        // Dialog closures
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

        // Survey controls
        var unlockBtn = document.getElementById('survey-unlock-btn');
        if (unlockBtn) {
            unlockBtn.addEventListener('click', function () {
                var dash = document.getElementById('profile-dashboard');
                if (dash) { dash.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth', block: 'start' }); }
            });
        }
        var collapseBtn = document.getElementById('toggle-survey-collapse');
        if (collapseBtn) {
            collapseBtn.addEventListener('click', function () {
                surveyCollapsed = !surveyCollapsed;
                refreshDash();
            });
        }
        var editSurvey = document.getElementById('edit-survey-btn');
        if (editSurvey) {
            editSurvey.addEventListener('click', function () { navigate('survey'); });
        }

        if (els.personaContinue) {
            els.personaContinue.addEventListener('click', function () {
                if (personaSelected()) {
                    surveyCollapsed = true;
                    refreshDash();
                    var dash = document.getElementById('profile-dashboard');
                    if (dash) { dash.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth', block: 'start' }); }
                }
            });
        }
        if (els.personaSkip) {
            els.personaSkip.addEventListener('click', function () {
                surveyCollapsed = true;
                refreshDash();
                var dash = document.getElementById('profile-dashboard');
                if (dash) { dash.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth', block: 'start' }); }
            });
        }

        var linksSave = document.getElementById('pd-links-save');
        if (linksSave) { linksSave.addEventListener('click', saveOfficialLinks); }
        var goalSave = document.getElementById('pd-goal-save');
        if (goalSave) { goalSave.addEventListener('click', saveTargetGoal); }
        var aiAdviceBtn = document.getElementById('pd-ai-advice-btn');
        if (aiAdviceBtn) {
            aiAdviceBtn.addEventListener('click', function () {
                notifyTBD(
                    'AI ADVISOR · TBD / UNDER CONSTRUCTION',
                    'Context-aware AI profile critique is under construction (TBD). Use Direct Diagnosis for instant local evaluation.',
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
                        if (status) { status.textContent = 'Copied local diagnostic line to clipboard.'; }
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
                    surveyCollapsed = true;
                    refreshDash();
                    renderStorySummary(result);
                    var s = document.getElementById('story-summary');
                    if (s) { s.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth', block: 'nearest' }); }
                }
            });
        }
        if (els.storySave) {
            els.storySave.addEventListener('click', function () {
                var db = read();
                if (!db || !vaultLib()) { return; }
                var parts = storyText();
                db = vaultLib().setStory(db, {
                    raw_text: [parts.who_am_i, parts.where_am_i, parts.what_i_want].filter(Boolean).join('\n\n'),
                    who_am_i: parts.who_am_i,
                    where_am_i: parts.where_am_i,
                    what_i_want: parts.what_i_want,
                    word_count: window.EmploStartStory ? window.EmploStartStory.countWords(parts.who_am_i + ' ' + parts.where_am_i + ' ' + parts.what_i_want) : 0,
                    extracted_signals: db.story_300.extracted_signals
                });
                write(db);
                if (els.storyMeter) { els.storyMeter.textContent = 'Saved · ' + db.story_300.word_count + ' / 300 words'; }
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
        els.storySave = document.getElementById('story-save');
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
        showView('profile', false);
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
        quizState: function () { return quiz; }
    };

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
