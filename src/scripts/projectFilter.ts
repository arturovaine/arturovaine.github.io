// Filter chips + "view more" for the project grid. Cards are pre-rendered; this only
// toggles visibility. Pure decision logic is exported for unit tests.
export const COLLAPSED_LIMIT = 6;

export function branchesOf(el: Element): string[] {
  return (el.getAttribute('data-branch') || '').toLowerCase().split(/\s+/).filter(Boolean);
}

/** Returns, for each card, whether it should be visible. */
export function visibility(cardBranches: string[][], filter: string, expanded: boolean, limit = COLLAPSED_LIMIT): boolean[] {
  let matched = 0;
  return cardBranches.map((b) => {
    const matches = filter === 'all' || b.includes(filter);
    const show = matches && (expanded || matched < limit);
    if (matches) matched++;
    return show;
  });
}

export function matchCount(cardBranches: string[][], filter: string): number {
  return cardBranches.filter((b) => filter === 'all' || b.includes(filter)).length;
}

export function initProjectFilter(root: Document = document): void {
  const cards = [...root.querySelectorAll<HTMLElement>('#projects .project')];
  const chips = [...root.querySelectorAll<HTMLButtonElement>('.btn-chip[data-filter]')];
  const moreWrap = root.getElementById('projects-more-wrap');
  const moreBtn = root.getElementById('projects-more-btn') as HTMLButtonElement | null;
  if (!cards.length) return;

  const all = cards.map(branchesOf);
  let filter = 'all';
  // A link to one project (#id, e.g. from the site search) expands the grid so the card is visible.
  const hash = decodeURIComponent((root.location?.hash ?? '').slice(1));
  let expanded = !!hash && cards.some((c) => c.id === hash);

  const apply = () => {
    // The `hidden` attribute (not the .hidden class): .card's display would beat the utility.
    visibility(all, filter, expanded).forEach((show, i) => (cards[i].hidden = !show));
    const overflow = matchCount(all, filter) > COLLAPSED_LIMIT;
    if (moreWrap && moreBtn) {
      moreWrap.hidden = !overflow;
      moreBtn.textContent = (expanded ? moreBtn.dataset.less : moreBtn.dataset.more) ?? '';
      moreBtn.setAttribute('aria-expanded', String(expanded));
    }
  };

  chips.forEach((chip) =>
    chip.addEventListener('click', () => {
      filter = chip.dataset.filter || 'all';
      expanded = false;
      chips.forEach((c) => {
        const on = c === chip;
        c.classList.toggle('active', on);
        c.setAttribute('aria-pressed', String(on));
      });
      apply();
    }),
  );
  moreBtn?.addEventListener('click', () => {
    expanded = !expanded;
    apply();
  });
  apply();
}
