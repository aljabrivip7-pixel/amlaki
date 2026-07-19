// Plan limit checks. null max = unlimited (Pro plan). Pure — unit tested.

export interface PlanLimits {
  maxBuildings: number | null;
  maxUnits: number | null;
}

export function canAddBuilding(plan: PlanLimits, currentBuildingCount: number): boolean {
  return plan.maxBuildings === null || currentBuildingCount < plan.maxBuildings;
}

export function canAddUnit(plan: PlanLimits, currentUnitCount: number): boolean {
  return plan.maxUnits === null || currentUnitCount < plan.maxUnits;
}
