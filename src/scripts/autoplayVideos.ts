// PERF-11: muted loop thumbnails load and play only while visible, and never with
// reduced motion (they keep showing their poster image).
export function initAutoplayVideos(root: ParentNode = document): void {
  const videos = [...root.querySelectorAll<HTMLVideoElement>('video[data-autoplay]')];
  if (!videos.length || !('IntersectionObserver' in window)) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const observer = new IntersectionObserver(
    (entries) =>
      entries.forEach(({ target, isIntersecting }) => {
        const video = target as HTMLVideoElement;
        if (isIntersecting) {
          if (video.dataset.src && !video.src) video.src = video.dataset.src;
          video.play().catch(() => {});
        } else {
          video.pause();
        }
      }),
    { rootMargin: '100px' },
  );
  videos.forEach((v) => observer.observe(v));
}
