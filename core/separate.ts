import {buildPlan, type PlanGoal} from './portfolio.ts';
import type {SavedAsset, SavedCheck, SavedOffer} from './verified.ts';

export function separatePurchase(ids: string[], goals: PlanGoal[], offers: SavedOffer[], checks: SavedCheck[], assets: SavedAsset[], now = Date.now()) {
  const selected = goals.filter(goal => ids.includes(goal.id) && goal.state === 'active' && Date.parse(goal.expires_at) > now);
  if (!ids.length || ids.length > 4 || selected.length !== ids.length) return null;
  // A market alternative can exceed the budget. Compare it first, evaluate the target separately.
  const uncapped = selected.map(goal => ({...goal, target_price: null, budget: null}));
  const result = buildPlan(uncapped, offers, checks, assets, Number.MAX_SAFE_INTEGER, now);
  return result.plan.choices.length === ids.length ? result.plan : null;
}
