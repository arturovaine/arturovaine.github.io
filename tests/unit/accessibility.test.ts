// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { hideAfterTransition } from '../../src/scripts/accessibility';

describe('hideAfterTransition() — A11Y-01', () => {
  afterEach(() => vi.useRealTimers());

  it('hides immediately when there is no transition (prefers-reduced-motion)', () => {
    const panel = document.createElement('div');
    panel.style.transition = 'none';
    document.body.append(panel);
    hideAfterTransition(panel, () => false);
    expect(panel.hidden).toBe(true);
  });

  it('hides after the transition even if transitionend never fires', () => {
    vi.useFakeTimers();
    const panel = document.createElement('div');
    panel.style.transitionDuration = '0.2s';
    document.body.append(panel);
    hideAfterTransition(panel, () => false);
    expect(panel.hidden).toBe(false);
    vi.advanceTimersByTime(260);
    expect(panel.hidden).toBe(true);
  });

  it('does not hide a panel that was reopened in the meantime', () => {
    vi.useFakeTimers();
    const panel = document.createElement('div');
    panel.style.transitionDuration = '0.2s';
    document.body.append(panel);
    let open = false;
    hideAfterTransition(panel, () => open);
    open = true;
    vi.advanceTimersByTime(500);
    expect(panel.hidden).toBe(false);
  });
});
