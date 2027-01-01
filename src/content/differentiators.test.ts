import { describe, expect, it } from 'vitest';
import { differentiators } from './differentiators';
import { freeTools } from './free-tools';
import { moduleStatus } from './module-status';

// The homepage must never say more than the product does (Decision Log C198-B).
describe('the three jobs on the home page stay honest', () => {
  it('are three', () => expect(differentiators).toHaveLength(3));
  for (const d of differentiators) {
    it(d.id, () => {
      const m = moduleStatus[d.moduleId].status;
      if (d.status === 'app') expect(['live', 'partial'], `${d.id} claims the app`).toContain(m);
      if (d.status === 'switching-on') expect(m, `${d.id} claims built`).toBe('foundation');
      if (m === 'planned' || m === 'needs-spec') expect(d.status, `${d.id} has no built module`).toBe('planned');
      expect(freeTools.some((t) => t.slug === d.freeTool), `${d.id} links ${d.freeTool}`).toBe(true);
    });
  }
});
