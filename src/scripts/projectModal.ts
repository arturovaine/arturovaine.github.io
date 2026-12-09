// Project details in a native <dialog> (A11Y-06). Data comes from #projects-data.
import { Analytics } from './analytics';

type ModalProject = {
  id: string; title: string; description: string; image: string; alt: string; url: string | null;
  subtitle: string; fullDescription: string; status: string; statusKey: string; features: string[]; techStack: string[];
};

const KNOWN_STATUS = ['in-development', 'open-source', 'production', 'live', 'experiment'];

/** BUG-04: the status style comes from a language-neutral key, not from the label text. */
export function statusClass(statusKey: string): string {
  return KNOWN_STATUS.includes(statusKey) ? statusKey : 'unknown';
}

export function initProjectModal(root: Document = document): void {
  const dialog = root.getElementById('project-modal') as HTMLDialogElement | null;
  const dataEl = root.getElementById('projects-data');
  if (!dialog || !dataEl) return;
  const projects: ModalProject[] = JSON.parse(dataEl.textContent || '[]');
  const labels: Record<string, string> = JSON.parse(root.getElementById('status-labels')?.textContent || '{}');
  let opener: HTMLElement | null = null;

  const $ = <T extends Element>(sel: string) => dialog.querySelector<T>(sel)!;

  const fill = (p: ModalProject) => {
    const img = $<HTMLImageElement>('.modal-image');
    img.src = p.image;
    img.alt = p.alt;
    $('.modal-title').textContent = p.title;
    $('.modal-subtitle').textContent = p.subtitle || p.description;

    const status = $<HTMLElement>('.modal-status');
    const cls = statusClass(p.statusKey);
    status.className = `modal-status ${cls}`;
    status.textContent = labels[cls] || p.status || labels.unknown || '';

    $('.modal-description').textContent = p.fullDescription || p.description;

    const featuresSection = $<HTMLElement>('.modal-features-section');
    const list = $<HTMLUListElement>('.modal-features');
    list.replaceChildren(...p.features.map((f) => Object.assign(document.createElement('li'), { textContent: f })));
    featuresSection.hidden = p.features.length === 0;

    const techSection = $<HTMLElement>('.modal-tech-section');
    const stack = $<HTMLElement>('.modal-tech-stack');
    stack.replaceChildren(
      ...p.techStack.map((s) => Object.assign(document.createElement('span'), { className: 'modal-tech-tag', textContent: s })),
    );
    techSection.hidden = p.techStack.length === 0;

    const link = $<HTMLAnchorElement>('.modal-link');
    link.hidden = !p.url;
    if (p.url) link.href = p.url;
  };

  const open = (index: number, from: HTMLElement) => {
    const p = projects[index];
    if (!p) return;
    opener = from;
    fill(p);
    dialog.showModal();
    document.body.classList.add('modal-open');
    requestAnimationFrame(() => dialog.classList.add('active'));
    Analytics.trackProjectView(p.id, p.title);
  };

  dialog.addEventListener('close', () => {
    dialog.classList.remove('active');
    document.body.classList.remove('modal-open');
    opener?.focus();
  });
  // Click on the backdrop (the dialog element itself, outside its content) closes it.
  dialog.addEventListener('click', (e) => {
    if (e.target === dialog || (e.target as Element).closest('[data-close]')) dialog.close();
  });

  root.querySelectorAll<HTMLElement>('#projects .project[data-index]').forEach((card) =>
    card.addEventListener('click', () => open(Number(card.dataset.index), card)),
  );
}
