/** Royal Council goal progress from the player's recorded data (null = not entered, never treated as 0). */
import type { KeepGoal } from './types';

export interface GoalFacts { buildings: Record<string, number> | undefined; roster: Record<string, { stars: number }>; owned: number; power: number | null }
export interface GoalProgress { current: number | null; ratio: number | null; done: boolean; unit: string }

export function goalProgress(g: KeepGoal, f: GoalFacts): GoalProgress {
  let current: number | null = null; let unit = '';
  switch (g.kind) {
    case 'building': current = g.ref && f.buildings && f.buildings[g.ref] !== undefined ? f.buildings[g.ref]! : null; unit = 'Lv.'; break;
    case 'hero-stars': current = g.ref && f.roster[g.ref] ? f.roster[g.ref]!.stars : g.ref ? 0 : null; unit = '★'; break;
    case 'collection': current = f.owned; unit = 'heroes'; break;
    case 'power': current = f.power; unit = 'power'; break;
    case 'custom': current = g.current ?? null; break;
  }
  const done = !!g.completed || (current !== null && g.target > 0 && current >= g.target);
  const ratio = current === null || g.target <= 0 ? null : Math.max(0, Math.min(1, current / g.target));
  return { current, ratio, done, unit };
}

/** Active goals by priority (1 = high), then the player's own order; archived goals are left out. */
export function sortGoals(goals: KeepGoal[]): KeepGoal[] {
  return goals.map((g, i) => ({ g, i })).filter((x) => !x.g.archived).sort((a, b) => a.g.priority - b.g.priority || a.i - b.i).map((x) => x.g);
}

/** Moves a goal one place among the goals of the same priority (the list keeps everything else where it was). */
export function moveGoal(goals: KeepGoal[], id: string, by: -1 | 1): KeepGoal[] {
  const order = sortGoals(goals);
  const i = order.findIndex((g) => g.id === id); const j = i + by;
  if (i < 0 || j < 0 || j >= order.length || order[j]!.priority !== order[i]!.priority) return goals;
  const a = goals.findIndex((g) => g.id === order[i]!.id); const b = goals.findIndex((g) => g.id === order[j]!.id);
  const out = [...goals]; [out[a], out[b]] = [out[b]!, out[a]!]; return out;
}

export const newGoalId = (now: number, rand = Math.random()) => `g${now.toString(36)}${Math.floor(rand * 1e6).toString(36)}`;
