import { describe, expect, it } from 'vitest';
import { hasTagStyle, tagStyle } from '../../src/lib/tags';
import { iconSvg } from '../../src/lib/icons';
import { LANGS, loadData } from '../../src/lib/i18n';

describe('project tag pills', () => {
  it.each(LANGS)('every project tag has an icon and colour (%s)', (lang) => {
    const tags = loadData<{ tags: string[] }[]>('projects', lang).flatMap((p) => p.tags);
    // A new tag needs an entry in src/lib/tags.ts (it would otherwise render as a grey pill).
    expect(tags.filter((t) => !hasTagStyle(t))).toEqual([]);
    for (const t of tags) expect(() => iconSvg(tagStyle(t).icon, '')).not.toThrow();
  });

  it('is case-insensitive and falls back to a neutral pill', () => {
    expect(tagStyle('THREE.JS')).toEqual(tagStyle('Three.js'));
    expect(tagStyle('Impacto Social')).toEqual(tagStyle('Social Impact'));
    expect(tagStyle('Unknown thing')).toEqual({ icon: 'tag', tone: 'neutral' });
  });
});
