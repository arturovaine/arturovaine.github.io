// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { COLLAPSED_LIMIT, initProjectFilter, matchCount, visibility } from '../../src/scripts/projectFilter';

const b = (...x: string[]) => x;

describe('visibility()', () => {
  it('shows only the first matches until expanded', () => {
    const cards = Array.from({ length: 9 }, () => b('development'));
    expect(visibility(cards, 'all', false).filter(Boolean)).toHaveLength(COLLAPSED_LIMIT);
    expect(visibility(cards, 'all', true).every(Boolean)).toBe(true);
  });

  it('filters by branch and keeps non-matching cards hidden', () => {
    const cards = [b('data'), b('development'), b('data', 'development')];
    expect(visibility(cards, 'data', false)).toEqual([true, false, true]);
    expect(matchCount(cards, 'data')).toBe(2);
    expect(matchCount(cards, 'all')).toBe(3);
  });
});

describe('initProjectFilter()', () => {
  it('uses the hidden attribute and toggles "view more"', () => {
    document.body.innerHTML = `
      <button class="btn-chip" data-filter="all"></button>
      <button class="btn-chip" data-filter="data"></button>
      <div id="projects">${Array.from({ length: 8 }, (_, i) => `<button class="project" data-branch="${i % 2 ? 'data' : 'development'}"></button>`).join('')}</div>
      <div id="projects-more-wrap"><button id="projects-more-btn" data-more="More" data-less="Less"></button></div>`;
    initProjectFilter();
    const cards = [...document.querySelectorAll<HTMLElement>('.project')];
    expect(cards.filter((c) => !c.hidden)).toHaveLength(6);
    expect(document.getElementById('projects-more-wrap')!.hidden).toBe(false);

    (document.querySelector('[data-filter="data"]') as HTMLElement).click();
    expect(cards.filter((c) => !c.hidden)).toHaveLength(4);
    expect(document.getElementById('projects-more-wrap')!.hidden).toBe(true);
    expect(document.querySelector('[data-filter="data"]')!.getAttribute('aria-pressed')).toBe('true');

    (document.querySelector('[data-filter="all"]') as HTMLElement).click();
    (document.getElementById('projects-more-btn') as HTMLElement).click();
    expect(cards.every((c) => !c.hidden)).toBe(true);
    expect(document.getElementById('projects-more-btn')!.textContent).toBe('Less');
  });
});
