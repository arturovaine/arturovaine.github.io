try {
  var theme = localStorage.getItem('portfolio-theme');
  if (!theme) theme = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  if (theme === 'dark') document.body.classList.remove('light-theme');
} catch (e) {}
