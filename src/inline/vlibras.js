// VLibras (Governo Federal): translates the page's Portuguese text into Libras.
// The loader only draws the button; the 3D avatar app loads when it is clicked.
(function () {
  var s = document.createElement('script');
  s.src = 'https://vlibras.gov.br/app/vlibras-plugin.js';
  s.async = true;
  s.onload = function () { if (window.VLibras) new window.VLibras.Widget('https://vlibras.gov.br/app'); };
  document.body.appendChild(s);
})();
