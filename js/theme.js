/* 3-way Theme controller (Light -> Obsidian Dark -> True AMOLED) + sidebar collapse.
   Applies immediately before first paint alongside index.html bootstrap so no flash occurs. */
(function () {
    'use strict';

    var THEME_KEY = 'emplowise:theme';
    var AMOLED_KEY = 'emplowise:amoled';
    var RAIL_KEY = 'emplostart:rail_collapsed';
    var root = document.documentElement;
    var media = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;

    function getMode() {
        if (root.getAttribute('data-theme') !== 'dark') { return 'light'; }
        return root.getAttribute('data-amoled') === '1' ? 'amoled' : 'dark';
    }

    function storedMode() {
        try {
            var t = window.localStorage.getItem(THEME_KEY);
            var a = window.localStorage.getItem(AMOLED_KEY);
            if (t === 'dark') { return a === '1' ? 'amoled' : 'dark'; }
            if (t === 'light') { return 'light'; }
            return null;
        } catch (error) {
            return null;
        }
    }

    function paintMeta(mode) {
        var meta = document.querySelector('meta[name="theme-color"]');
        if (!meta) { return; }
        if (mode === 'amoled') { meta.setAttribute('content', '#000000'); }
        else if (mode === 'dark') { meta.setAttribute('content', '#090E0C'); }
        else { meta.setAttribute('content', '#FAFAF8'); }
    }

    function sync(mode) {
        var labels = { light: 'Light', dark: 'Obsidian', amoled: 'AMOLED' };
        var nextLabels = {
            light: 'Switch to Obsidian dark mode',
            dark: 'Switch to AMOLED black mode',
            amoled: 'Switch to light mode'
        };
        document.querySelectorAll('[data-theme-toggle]').forEach(function (button) {
            button.setAttribute('aria-pressed', mode !== 'light' ? 'true' : 'false');
            button.setAttribute('aria-label', nextLabels[mode] || 'Toggle theme');
            var label = button.querySelector('[data-theme-text]');
            if (label) { label.textContent = labels[mode] || 'Light'; }
        });
    }

    var switchRaf = 0;

    function apply(mode, persist) {
        if (persist) {
            root.classList.add('is-theme-switching');
        }
        var norm = (mode === 'dark' || mode === 'amoled') ? mode : 'light';
        if (norm === 'light') {
            root.removeAttribute('data-theme');
            root.removeAttribute('data-amoled');
        } else if (norm === 'dark') {
            root.setAttribute('data-theme', 'dark');
            root.removeAttribute('data-amoled');
        } else {
            root.setAttribute('data-theme', 'dark');
            root.setAttribute('data-amoled', '1');
        }

        paintMeta(norm);
        sync(norm);

        if (persist) {
            void root.offsetWidth;
            if (switchRaf && window.cancelAnimationFrame) {
                window.cancelAnimationFrame(switchRaf);
            }
            if (window.requestAnimationFrame) {
                switchRaf = window.requestAnimationFrame(function () {
                    switchRaf = window.requestAnimationFrame(function () {
                        root.classList.remove('is-theme-switching');
                        switchRaf = 0;
                    });
                });
            } else {
                root.classList.remove('is-theme-switching');
            }
            try {
                window.localStorage.setItem(THEME_KEY, norm === 'light' ? 'light' : 'dark');
                if (norm === 'amoled') { window.localStorage.setItem(AMOLED_KEY, '1'); }
                else { window.localStorage.removeItem(AMOLED_KEY); }
            } catch (error) { /* private mode */ }
        }
    }

    apply(getMode(), false);

    // Sidebar collapse toggle (persisted)
    function applyRail(collapsed, persist) {
        root.classList.toggle('is-rail-collapsed', !!collapsed);
        var btn = document.getElementById('rail-collapse');
        if (btn) {
            btn.setAttribute('aria-expanded', collapsed ? 'false' : 'true');
            btn.setAttribute('title', collapsed ? 'Expand navigation rail' : 'Collapse navigation rail');
        }
        if (persist) {
            try { window.localStorage.setItem(RAIL_KEY, collapsed ? '1' : '0'); } catch (error) { /* ignore */ }
        }
    }

    try {
        if (window.localStorage.getItem(RAIL_KEY) === '1') { applyRail(true, false); }
    } catch (error) { /* ignore */ }

    document.addEventListener('click', function (event) {
        var themeBtn = event.target.closest && event.target.closest('[data-theme-toggle]');
        if (themeBtn) {
            event.preventDefault();
            var cur = getMode();
            var next = cur === 'light' ? 'dark' : (cur === 'dark' ? 'amoled' : 'light');
            apply(next, true);
            return;
        }
        var railBtn = event.target.closest && event.target.closest('#rail-collapse');
        if (railBtn) {
            event.preventDefault();
            applyRail(!root.classList.contains('is-rail-collapsed'), true);
        }
    });

    if (media) {
        var onChange = function () {
            if (!storedMode()) { apply(media.matches ? 'dark' : 'light', false); }
        };
        if (media.addEventListener) { media.addEventListener('change', onChange); }
        else if (media.addListener) { media.addListener(onChange); }
    }

    window.Emplowise = window.Emplowise || {};
    window.Emplowise.theme = {
        get: getMode,
        set: function (mode) { apply(mode, true); }
    };
})();
