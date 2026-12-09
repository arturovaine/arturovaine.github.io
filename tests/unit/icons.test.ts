import { describe, expect, it } from 'vitest';
import { iconSvg, iconize } from '../../src/lib/icons';

describe('build-time icons', () => {
  it('renders decorative icons hidden from assistive tech', () => {
    const svg = iconSvg('check', 'w-4 h-4');
    expect(svg).toContain('aria-hidden="true"');
    expect(svg).toContain('class="lucide lucide-check w-4 h-4"');
  });

  it('supports the removed brand icons and labels', () => {
    expect(iconSvg('github', 'x', 'GitHub')).toContain('aria-label="GitHub"');
    expect(iconSvg('linkedin')).toContain('<rect');
  });

  it('replaces <i data-lucide> placeholders in raw HTML', () => {
    const out = iconize('<p><i data-lucide="zap" class="w-5 h-5"></i> Fast</p>');
    expect(out).toContain('lucide-zap w-5 h-5');
    expect(out).not.toContain('data-lucide');
  });

  it('fails loudly on unknown icons', () => {
    expect(() => iconSvg('definitely-not-an-icon')).toThrow(/Unknown Lucide icon/);
  });
});
