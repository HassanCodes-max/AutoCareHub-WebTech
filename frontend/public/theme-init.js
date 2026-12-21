// Applies the saved (or system) colour theme before React loads, so the page never flashes the
// wrong theme. Kept as a tiny external file because the Content Security Policy blocks inline scripts.
(function () {
  try {
    var saved = localStorage.getItem('autocare_theme');
    var dark = saved ? saved === 'dark' : window.matchMedia('(prefers-color-scheme: dark)').matches;
    if (dark) document.documentElement.classList.add('dark');
  } catch (e) {
    /* Storage may be blocked (private mode); the light theme is used. */
  }
})();
