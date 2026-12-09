// First visit from a Portuguese browser, or a saved PT choice: go to the PT URL.
// Explicit choices are saved by the EN/PT toggles. Crawlers keep the EN page.
try {
  var ptPath = document.documentElement.getAttribute('data-pt-path');
  var saved = localStorage.getItem('language');
  var wantsPt = saved ? saved === 'pt' : (navigator.language || '').toLowerCase().indexOf('pt') === 0;
  if (!saved) localStorage.setItem('language', wantsPt ? 'pt' : 'en');
  if (ptPath && wantsPt && !navigator.webdriver) location.replace(ptPath + location.search + location.hash);
} catch (e) {}
