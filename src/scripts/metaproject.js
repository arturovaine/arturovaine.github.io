// Metaproject page: active section in the anchor nav + the performance grid.
// Ported from js/metaprojectLoader.js; the HTML templates are pre-rendered in the page.

function setupActiveNav() {
  const ids = ['architecture', 'diagrams', 'tech-stack', 'performance'];
  const links = document.querySelectorAll('#metaproject-nav a[href^="#"]');
  const on = ['text-white', 'bg-white/40', 'font-semibold', 'ring-2', 'ring-white/50'];
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      links.forEach((link) => {
        const active = link.getAttribute('href') === `#${entry.target.id}`;
        link.classList.toggle('text-neutral-400', !active);
        on.forEach((c) => link.classList.toggle(c, active));
        if (active) link.setAttribute('aria-current', 'location');
        else link.removeAttribute('aria-current');
      });
    });
  }, { rootMargin: '-20% 0px -60% 0px' });
  ids.forEach((id) => {
    const el = document.getElementById(id);
    if (el) observer.observe(el);
  });
}

function setupPerfGrid() {
    const items = document.querySelectorAll('.perf-item');
    const detail = document.getElementById('perf-detail');
    const detailCategory = document.getElementById('perf-detail-category');
    const detailTitle = document.getElementById('perf-detail-title');
    const detailDesc = document.getElementById('perf-detail-desc');
    const detailExtra = document.getElementById('perf-detail-extra');
    const detailClose = document.getElementById('perf-detail-close');

    if (!detail) return;

    // Set initial state for animation
    detail.style.maxHeight = '0';
    detail.style.opacity = '0';
    detail.style.overflow = 'hidden';
    detail.style.transition = 'max-height 0.3s ease, opacity 0.3s ease';

    let activeItem = null;

    const showDetail = (item) => {
      detailCategory.textContent = item.dataset.category;
      detailTitle.textContent = item.dataset.title;
      detailDesc.textContent = item.dataset.desc;

      // Load template content from JS
      const tplKey = item.dataset.tpl;
      const tpl = tplKey && document.querySelector(`template[data-perf-tpl="${tplKey}"]`);
      if (detailExtra) detailExtra.replaceChildren(tpl ? tpl.content.cloneNode(true) : '');

      detail.classList.remove('hidden');
      // Temporarily remove maxHeight to measure true content height
      detail.style.maxHeight = 'none';
      const contentHeight = detail.scrollHeight;
      detail.style.maxHeight = '0';
      // Trigger reflow then animate to measured height
      detail.offsetHeight;
      detail.style.maxHeight = contentHeight + 'px';
      detail.style.opacity = '1';

      // Highlight active item
      items.forEach(i => i.classList.remove('ring-2', 'ring-white/30'));
      item.classList.add('ring-2', 'ring-white/30');
      activeItem = item;
    };

    const hideDetail = () => {
      detail.style.maxHeight = '0';
      detail.style.opacity = '0';
      setTimeout(() => detail.classList.add('hidden'), 300);
      items.forEach(i => i.classList.remove('ring-2', 'ring-white/30'));
      activeItem = null;
    };

    items.forEach(item => {
      item.addEventListener('click', () => {
        if (activeItem === item) {
          hideDetail();
        } else {
          showDetail(item);
        }
      });
    });

    detailClose?.addEventListener('click', hideDetail);

    // Filter functionality
    const filters = document.querySelectorAll('.perf-filter');

    // Add smooth transition styles to all items
    items.forEach(item => {
      item.style.transition = 'opacity 0.5s cubic-bezier(0.4, 0, 0.2, 1), transform 0.5s cubic-bezier(0.4, 0, 0.2, 1)';
    });

    filters.forEach(filter => {
      filter.addEventListener('click', () => {
        const category = filter.dataset.filter;

        // Update active state
        filters.forEach(f => {
          f.classList.remove('active', 'bg-white/20', 'text-white', 'border-white/30');
          if (f.dataset.filter !== 'all') {
            const colorMap = { Loading: 'blue', Assets: 'purple', Rendering: 'cyan', CSS: 'orange' };
            const color = colorMap[f.dataset.filter];
            f.classList.add(`border-${color}-500/30`, `text-${color}-400`);
          }
        });
        filter.classList.add('active', 'bg-white/20', 'text-white', 'border-white/30');

        // Filter items with staggered animation
        items.forEach((item, index) => {
          const shouldShow = category === 'all' || item.dataset.category === category;
          const delay = shouldShow ? index * 40 : 0;

          setTimeout(() => {
            if (shouldShow) {
              item.style.display = '';
              requestAnimationFrame(() => {
                requestAnimationFrame(() => {
                  item.style.opacity = '1';
                  item.style.transform = 'scale(1)';
                });
              });
            } else {
              item.style.opacity = '0';
              item.style.transform = 'scale(0.97)';
              setTimeout(() => {
                item.style.display = 'none';
              }, 500);
            }
          }, delay);
        });

        // Hide detail if open
        hideDetail();
      });
    });
  }

// The grid items are <div>s: make them reachable and operable from the keyboard.
function makeItemsOperable() {
  document.querySelectorAll('.perf-item').forEach((item) => {
    if (item.matches('button, a')) return;
    item.setAttribute('role', 'button');
    item.setAttribute('tabindex', '0');
    item.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        item.click();
      }
    });
  });
}

export function initMetaproject() {
  setupActiveNav();
  setupPerfGrid();
  makeItemsOperable();
}
