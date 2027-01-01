/**
 * Home layout preferences (stored per player profile). Older saves have none and get the defaults, so existing
 * players see the new Home without any setup. Unknown or removed section ids are dropped when read.
 */
export type HomeSection = 'denMarch' | 'focus' | 'events' | 'checklist' | 'council' | 'kingdom' | 'tools' | 'community' | 'realm';
export const HOME_SECTIONS: readonly HomeSection[] = ['denMarch', 'focus', 'checklist', 'events', 'council', 'kingdom', 'tools', 'community', 'realm'];
export const SECTION_LABEL: Record<HomeSection, string> = {
  denMarch: 'Best march for dens', focus: "Today's Focus", events: 'Active Events', checklist: 'Daily Checklist', council: 'The War Council', kingdom: 'My Kingdom', tools: 'My Tools', community: 'Build the Codex', realm: 'Realm information',
};
/** Today's Focus is the core of Home and cannot be hidden; every other section can. */
export const REQUIRED: readonly HomeSection[] = ['focus'];
/** Desktop: main column (8/12) and secondary column (4/12). */
export const MAIN: readonly HomeSection[] = ['denMarch', 'focus', 'events', 'council', 'community'];

export interface HomeLayout {
  order: string[]; hidden: string[]; collapsed: string[]; compactShortcuts: boolean;
  primaryGoal: string; pinnedGoals: string[]; hiddenTasks: string[];
}
/** A shorter Home by default: The War Council and Realm information can be switched back on in Customise Home. */
export const DEFAULT_LAYOUT: HomeLayout = { order: [...HOME_SECTIONS], hidden: ['council', 'realm'], collapsed: ['checklist', 'realm'], compactShortcuts: false, primaryGoal: '', pinnedGoals: [], hiddenTasks: [] };
export const MAX_PINNED_GOALS = 3;

const isSection = (s: string): s is HomeSection => (HOME_SECTIONS as readonly string[]).includes(s);

/** Fills missing fields and repairs the order (keeps the player's order, appends new sections in default position). */
export function normaliseLayout(l: Partial<HomeLayout> | undefined | null): HomeLayout {
  const base = { ...DEFAULT_LAYOUT, ...(l ?? {}) };
  const order = [...new Set((base.order ?? []).filter(isSection))];
  for (const s of HOME_SECTIONS) if (!order.includes(s)) order.splice(Math.min(HOME_SECTIONS.indexOf(s), order.length), 0, s);
  return {
    ...base, order,
    hidden: [...new Set((base.hidden ?? []).filter((s) => isSection(s) && !REQUIRED.includes(s)))],
    collapsed: [...new Set((base.collapsed ?? []).filter(isSection))],
    pinnedGoals: [...new Set(base.pinnedGoals ?? [])].slice(0, MAX_PINNED_GOALS),
    hiddenTasks: [...new Set(base.hiddenTasks ?? [])],
  };
}

/** Visible sections in order, split into desktop columns (mobile uses `all`). */
export function arrange(l: HomeLayout): { all: HomeSection[]; main: HomeSection[]; side: HomeSection[] } {
  const all = (l.order as HomeSection[]).filter((s) => !l.hidden.includes(s));
  return { all, main: all.filter((s) => MAIN.includes(s)), side: all.filter((s) => !MAIN.includes(s)) };
}

export function move<T>(list: T[], item: T, by: -1 | 1): T[] {
  const i = list.indexOf(item), j = i + by;
  if (i < 0 || j < 0 || j >= list.length) return list;
  const n = [...list]; [n[i], n[j]] = [n[j]!, n[i]!]; return n;
}

export function toggleIn(list: string[], v: string, on: boolean): string[] { return on ? [...new Set([...list, v])] : list.filter((x) => x !== v); }

/** Primary goal first, then other pinned goals, then the rest in their natural order. */
export function orderGoals<T extends { key: string }>(goals: T[], l: Pick<HomeLayout, 'primaryGoal' | 'pinnedGoals'>): T[] {
  const rank = (g: T) => (g.key === l.primaryGoal ? 0 : l.pinnedGoals.includes(g.key) ? 1 + l.pinnedGoals.indexOf(g.key) : 100);
  return goals.map((g, i) => ({ g, i })).sort((a, b) => rank(a.g) - rank(b.g) || a.i - b.i).map((x) => x.g);
}

/** One-time move of a saved layout to the shorter Home (store v4): hides The War Council and Realm information and folds the checklist. */
export function simplifyLayout(l: Partial<HomeLayout> | undefined | null): HomeLayout {
  const n = normaliseLayout(l);
  return { ...n, hidden: [...new Set([...n.hidden, 'council', 'realm'])], collapsed: [...new Set([...n.collapsed, 'checklist'])] };
}
