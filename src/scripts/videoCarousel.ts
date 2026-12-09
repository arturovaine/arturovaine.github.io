// Award highlights carousel. BUG-03: only the active slide's video is loaded and
// played, and only once the carousel is on screen.
export function initVideoCarousel(root: Document = document): void {
  const container = root.getElementById('award-highlights-carousel');
  const track = root.getElementById('video-carousel');
  if (!container || !track) return;

  const slides = [...track.children] as HTMLElement[];
  const dots = [...container.querySelectorAll<HTMLButtonElement>('.btn-dot[data-index]')];
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let index = 0;
  let inView = false;
  let timer = 0;

  const playback = () => {
    slides.forEach((slide, i) => {
      const video = slide.querySelector('video');
      if (!video) return;
      if (i !== index || !inView) {
        video.pause();
        return;
      }
      const source = video.querySelector<HTMLSourceElement>('source[data-src]');
      if (source) {
        source.src = source.dataset.src!;
        source.removeAttribute('data-src');
        video.load();
      }
      if (reduce) return; // keep it paused; controls are not needed for decorative clips
      video.muted = true;
      video.play().catch(() => {});
    });
  };

  const go = (i: number) => {
    const total = slides.length;
    if (!total) return;
    index = ((i % total) + total) % total;
    track.style.transform = `translateX(${-index * 100}%)`;
    slides.forEach((s, n) => (n === index ? s.removeAttribute('aria-hidden') : s.setAttribute('aria-hidden', 'true')));
    dots.forEach((d, n) => {
      d.classList.toggle('active', n === index);
      if (n === index) d.setAttribute('aria-current', 'true');
      else d.removeAttribute('aria-current');
    });
    playback();
  };

  const restartTimer = () => {
    window.clearInterval(timer);
    if (!reduce && inView) timer = window.setInterval(() => go(index + 1), 10000);
  };

  root.getElementById('carousel-prev')?.addEventListener('click', () => { go(index - 1); restartTimer(); });
  root.getElementById('carousel-next')?.addEventListener('click', () => { go(index + 1); restartTimer(); });
  dots.forEach((d) => d.addEventListener('click', () => { go(Number(d.dataset.index)); restartTimer(); }));
  container.addEventListener('focusin', () => window.clearInterval(timer));
  container.addEventListener('focusout', restartTimer);

  new IntersectionObserver(
    ([entry]) => {
      inView = entry.isIntersecting;
      if (inView) {
        container.querySelectorAll<HTMLIFrameElement>('iframe[data-src]').forEach((f) => {
          f.src = f.dataset.src!;
          f.removeAttribute('data-src');
        });
      }
      playback();
      restartTimer();
    },
    { threshold: 0.25 },
  ).observe(container);
}
