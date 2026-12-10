// Consent gate for the standalone pages in public/ (PRIV-01..04), which do not use
// BaseLayout. Loads Microsoft Clarity only after the visitor accepts, sharing the
// main site's `cookieConsent` choice. Visitors who land here directly with no
// choice yet get a small banner. Usage:
//   <script src="/js/clarity-consent.js" data-clarity="PROJECT_ID" defer></script>
(function () {
  var script = document.currentScript;
  var id = script && script.getAttribute('data-clarity');
  if (!id) return;

  function load() {
    if (window.__clarityLoaded) return;
    // Skip off the production domain: local servers would pollute Clarity data.
    if (!/(^|\.)arturovaine\.com$/.test(location.hostname)) return;
    window.__clarityLoaded = true;
    (function (c, l, a, r, i, t, y) {
      c[a] = c[a] || function () { (c[a].q = c[a].q || []).push(arguments); };
      t = l.createElement(r); t.async = 1; t.src = 'https://www.clarity.ms/tag/' + i;
      y = l.getElementsByTagName(r)[0]; y.parentNode.insertBefore(t, y);
    })(window, document, 'clarity', 'script', id);
  }

  var choice = null;
  try { choice = localStorage.getItem('cookieConsent'); } catch (e) {}
  if (choice === 'accepted') return load();
  if (choice) return; // rejected

  function showBanner() {
    var bar = document.createElement('section');
    bar.setAttribute('aria-label', 'Cookie consent');
    bar.style.cssText = 'position:fixed;left:0;right:0;bottom:0;z-index:9999;background:#0a0a0a;color:#e5e5e5;' +
      'border-top:1px solid rgba(255,255,255,.15);font:14px/1.5 system-ui,sans-serif;padding:14px 20px;' +
      'display:flex;flex-wrap:wrap;gap:12px;align-items:center;justify-content:space-between';
    bar.innerHTML =
      '<p style="margin:0;flex:1 1 320px">With your consent, this page uses Microsoft Clarity (session recording) ' +
      'to understand how it is used. <a href="/privacy.html" style="color:inherit;text-decoration:underline">Privacy details</a></p>' +
      '<div style="display:flex;gap:8px">' +
      '<button type="button" data-v="accepted" style="padding:8px 16px;background:#fff;color:#000;border:1px solid #fff;cursor:pointer;font:inherit">Accept</button>' +
      '<button type="button" data-v="rejected" style="padding:8px 16px;background:transparent;color:inherit;border:1px solid rgba(255,255,255,.3);cursor:pointer;font:inherit">Reject</button>' +
      '</div>';
    bar.addEventListener('click', function (e) {
      var v = e.target && e.target.getAttribute && e.target.getAttribute('data-v');
      if (!v) return;
      try { localStorage.setItem('cookieConsent', v); } catch (err) {}
      bar.remove();
      if (v === 'accepted') load();
    });
    document.body.appendChild(bar);
  }
  if (document.body) showBanner();
  else document.addEventListener('DOMContentLoaded', showBanner);
})();
