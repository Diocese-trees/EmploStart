/* EmploStart: centered typed curiosity question that advances on every refresh. */
(function () {
    'use strict';

    var QUESTIONS = [
        'Rejected in twelve seconds by a filter that never read your work?',
        'Thirty applications sent, and your inbox is still quiet?',
        'Years of delivery behind you, yet your headline reads like a template?',
        'Changing industries without starting over: how does past proof count?',
        'Why hand over personal data or pay fees just to check your CV?',
        'When asked to walk through your impact, which three resume lines prove it?',
        'Is your blocker a skill gap, or how your proof is packaged?',
        'Staring at a blank page at midnight: where do strong applications begin?',
        'Wouldn\'t you check your ATS match before hitting submit again?',
        'If your career vault stayed 100% inside your browser, what changes?'
    ];

    var host = document.getElementById('emplostart-typed-question');
    if (!host) { return; }

    var textEl = host.querySelector('[data-typed-text]');
    if (!textEl) { return; }

    var key = 'emplostart:app:q';
    var index = 0;
    try {
        var stored = window.localStorage.getItem(key);
        if (stored !== null && /^\d+$/.test(stored)) {
            index = (parseInt(stored, 10) + 1) % QUESTIONS.length;
        }
        window.localStorage.setItem(key, String(index));
    } catch (e) {
        index = Math.floor(Math.random() * QUESTIONS.length);
    }

    var targetText = QUESTIONS[index];
    var reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) {
        textEl.textContent = targetText;
        return;
    }

    textEl.textContent = '';
    var pos = 0;
    function tick() {
        pos += 1;
        textEl.textContent = targetText.slice(0, pos);
        if (pos < targetText.length) {
            var ch = targetText.charAt(pos - 1);
            window.setTimeout(tick, (ch === ',' || ch === ':') ? 95 : 28);
        }
    }
    window.setTimeout(tick, 320);
})();
