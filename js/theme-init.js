/* EmploStart CSP-safe Theme & AMOLED Pre-Paint Initializer */
(function () {
  var r = document.documentElement;
  var k = 'emplowise:theme';
  var a = 'emplowise:amoled';
  var s = null;
  var am = null;
  var t;
  try {
    s = window.localStorage.getItem(k);
    am = window.localStorage.getItem(a);
  } catch (e) {}
  t = (s === 'dark' || s === 'light')
    ? s
    : ((window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) ? 'dark' : 'light');
  if (t === 'dark') {
    r.setAttribute('data-theme', 'dark');
    if (am === '1') r.setAttribute('data-amoled', '1');
  }
  var m = document.querySelector('meta[name="theme-color"]');
  if (m) m.setAttribute('content', t === 'dark' ? (am === '1' ? '#000000' : '#090E0C') : '#FAFAF8');
})();
