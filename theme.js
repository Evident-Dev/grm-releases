// Runs before the page is drawn, so it never shows in the wrong colors first
(function () {
  let saved = null;
  try { saved = localStorage.getItem('theme'); } catch { /* storage can be turned off */ }
  const isDark = saved ? saved === 'dark' : window.matchMedia('(prefers-color-scheme: dark)').matches;
  document.documentElement.dataset.theme = isDark ? 'dark' : 'light';
})();
