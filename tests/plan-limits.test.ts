import { describe, expect, it } from 'vitest';
import { canAddBuilding, canAddUnit } from '@/lib/plan-limits';

describe('plan limits', () => {
  const standard = { maxBuildings: 3, maxUnits: 50 };
  const pro = { maxBuildings: null, maxUnits: null };

  it('allows creation below the limit and blocks at the limit', () => {
    expect(canAddBuilding(standard, 2)).toBe(true);
    expect(canAddBuilding(standard, 3)).toBe(false);
    expect(canAddUnit(standard, 49)).toBe(true);
    expect(canAddUnit(standard, 50)).toBe(false);
  });

  it('treats null as unlimited (Pro plan)', () => {
    expect(canAddBuilding(pro, 10_000)).toBe(true);
    expect(canAddUnit(pro, 10_000)).toBe(true);
  });
});
