import { describe, expect, it } from 'vitest';
import { statusClass } from '../../src/scripts/projectModal';
import en from '../../public/data/projects.json';
import pt from '../../public/data/projects-pt.json';

describe('statusClass() — BUG-04', () => {
  it('maps every known key to its class and anything else to "unknown"', () => {
    for (const k of ['in-development', 'open-source', 'production', 'live', 'experiment']) expect(statusClass(k)).toBe(k);
    expect(statusClass('Em Desenvolvimento')).toBe('unknown');
    expect(statusClass('')).toBe('unknown');
  });

  it('every project has a statusKey, identical in both languages', () => {
    const byId = new Map(pt.map((p) => [p.id, p.modal.statusKey]));
    for (const p of en) {
      expect(statusClass(p.modal.statusKey)).not.toBe('unknown');
      expect(byId.get(p.id)).toBe(p.modal.statusKey);
    }
  });
});
