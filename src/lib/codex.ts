import { enhanceSteps, levelSpan } from './codexGaps';
/**
 * Build the Codex: requests for screenshots of game information the app is missing or unsure about,
 * matched to what the player has already recorded. Pure logic, no React, so it can be tested.
 */
export type CodexStatus = 'missing' | 'verify' | 'conflict' | 'outdated' | 'review' | 'done';
export type CodexCategory = 'Heroes' | 'Citadel' | 'Buildings' | 'Equipment' | 'Runes' | 'Totems' | 'Dragon' | 'Research' | 'Training' | 'VIP' | 'Events' | 'Shops' | "Sophia's Test" | 'Other';
export const CODEX_CATEGORIES: CodexCategory[] = ['Heroes', 'Citadel', 'Buildings', 'Equipment', 'Runes', 'Totems', 'Dragon', 'Research', 'Training', 'VIP', 'Events', 'Shops', "Sophia's Test", 'Other'];
export const CODEX_STATUSES: CodexStatus[] = ['missing', 'verify', 'conflict', 'outdated', 'review', 'done'];
export const STATUS_LABEL: Record<CodexStatus, string> = {
  missing: 'Missing', verify: 'Needs verification', conflict: 'Conflicting information', outdated: 'Potentially outdated', review: 'Under review', done: 'Verified and completed',
};

/** Who is likely to see the screen. Only a hint: recorded data never proves the player can open it. */
export interface CodexMatch {
  citadelMin?: number; citadelMax?: number; heroOwned?: string; heroStarsMin?: number;
  /** Highest recorded Enhance level within this range; with equipKind, only pieces of that kind count. */
  equipLevelMin?: number; equipLevelMax?: number; equipKind?: string;
}

export interface CodexRequest {
  id: string;
  category: CodexCategory;
  title: string;
  /** What is missing or uncertain, in a sentence or two. */
  detail: string;
  status: CodexStatus;
  /** 1 = most wanted, 3 = nice to have. */
  priority: 1 | 2 | 3;
  /** Which in-game screen to open. */
  where: string;
  /** What must be visible in the screenshot. */
  capture: string[];
  /** Keys of the game records this request is about, e.g. "citadel:35", "hero:khaos", "event:ace-lord". */
  records: string[];
  match?: CodexMatch;
  added: string;
  verifiedOn?: string;
  completedOn?: string;
  /** Game version, realm progression or event variant it applies to, if any. */
  variant?: string;
  /** What kind of activity the value belongs to; decides whether player bonuses could change it. */
  activity?: import('@/lib/modifiers').ActivityKind;
  /** The values that disagree, or the current estimate. */
  evidence?: string;
  /** Why the app needs it: what it will improve. */
  why?: string;
  /** How many screenshots are needed, in words, e.g. "One screenshot per level". */
  shots?: string;
  /** The screenshot is of the screen before upgrading: nothing needs to be spent. */
  noSpend?: boolean;
  /** Older ids this request replaced. A "never ask again" on an old id still applies here. */
  legacyIds?: string[];
}

/** What the active castle already holds. Nothing new is asked for. */
export interface ProfileHints { citadel?: number; heroStars: Record<string, number>; equipMax?: number; equipMaxByKind?: Record<string, number> }

/** Device-local preferences (never synced). `dismissed` maps a request id to the time it may show again (-1 = never). */
export interface CodexPrefs { off: boolean; snoozeUntil: number; dismissed: Record<string, number>; submitted: Record<string, string>; /** Title of each sent request, as it read when sent. */ sentTitles?: Record<string, string> }
export const EMPTY_PREFS: CodexPrefs = { off: false, snoozeUntil: 0, dismissed: {}, submitted: {} };
export const DISMISS_DAYS = 7;
export const SNOOZE_DAYS = 7;
const DAY = 86_400_000;

export const isOpen = (r: CodexRequest) => r.status !== 'done';

export function matches(r: CodexRequest, h: ProfileHints): boolean {
  const m = r.match;
  if (!m) return false;
  if (m.citadelMin !== undefined && (h.citadel === undefined || h.citadel < m.citadelMin)) return false;
  if (m.citadelMax !== undefined && (h.citadel === undefined || h.citadel > m.citadelMax)) return false;
  if (m.heroOwned !== undefined && !(m.heroOwned in h.heroStars)) return false;
  if (m.heroStarsMin !== undefined) {
    const stars = m.heroOwned !== undefined ? [h.heroStars[m.heroOwned] ?? 0] : Object.values(h.heroStars);
    if (!stars.some((s) => s >= m.heroStarsMin!)) return false;
  }
  if (m.equipLevelMin !== undefined || m.equipLevelMax !== undefined) {
    const lv = m.equipKind !== undefined ? h.equipMaxByKind?.[m.equipKind] : h.equipMax;
    if (lv === undefined) return false;
    if (m.equipLevelMin !== undefined && lv < m.equipLevelMin) return false;
    if (m.equipLevelMax !== undefined && lv > m.equipLevelMax) return false;
  }
  return true;
}

/** Open, not already sent from this device, and not dismissed (or the dismissal has run out). */
export function visible(r: CodexRequest, p: CodexPrefs, now: number): boolean {
  if (!isOpen(r) || r.status === 'review') return false;
  if (r.id in p.submitted) return false;
  // A dismissal of a request this one replaced still counts; a submission doesn't (it covered other levels).
  for (const id of [r.id, ...(r.legacyIds ?? [])]) {
    const d = p.dismissed[id];
    if (d !== undefined && (d === -1 || d > now)) return false;
  }
  return true;
}

/** The request with this id, or the one that replaced it (for history sent under an old id). */
/** Titles of requests that were replaced by more specific ones, for the sent history. */
const RETIRED_TITLES: Record<string, string> = {
  'enhance-gear': 'Gear Essence cost per Enhance level', 'enhance-rune': 'Rune Essence cost per Enhance level',
  'enhance-totem': 'Totem Essence cost per Enhance level', 'enhance-holystone': 'Holystone Essence cost per Enhance level',
  'hero-bond-levels': 'Hero Bond EXP per level', 'dragon-exp-levels': 'Dragon EXP per level',
};
const humanise = (id: string) => id.replace(/-/g, ' ').replace(/^./, (c) => c.toUpperCase());

/**
 * What became of something sent from this device. Still open under its own id: waiting for review. Completed, or
 * replaced by more specific requests after it was reviewed, or no longer asked for: confirmed (the data is in the app).
 */
const KIND: Record<string, string> = { gear: 'Gear', rune: 'Rune', totem: 'Totem', holystone: 'Holystone' };
/** The title a level-range request had, worked out from its id (for things sent before titles were kept). */
function rangeTitle(id: string): string | undefined {
  const m = id.match(/^(enhance-(\w+)|hero-bond|dragon-exp)-(\d+)(?:-(\d+))?$/);
  if (!m) return undefined;
  const a = Number(m[3]); const b = Number(m[4] ?? m[3]);
  if (m[2]) return KIND[m[2]] ? `${KIND[m[2]]} Enhance ${enhanceSteps(a, b)}` : undefined;
  return m[1] === 'hero-bond' ? `Hero Bond EXP, ${levelSpan(a, b)}` : `Dragon EXP for ${levelSpan(a, b)}`;
}

/**
 * What became of something sent from this device, shown under the title it had when sent. It stays "waiting for review"
 * while that value is still asked for, and is confirmed (with a thank-you) once the value is in the app, whoever's
 * screenshot confirmed it: the request is completed, replaced by more specific ones, or no longer asked for.
 */
export function sentState(list: CodexRequest[], id: string, sentTitle?: string): { request: CodexRequest; confirmed: boolean } {
  const title = sentTitle ?? RETIRED_TITLES[id] ?? rangeTitle(id);
  const own = list.find((r) => r.id === id);
  if (own) return { request: own, confirmed: own.status === 'done' };
  // A level range where some levels are still asked for (under a narrower id): not confirmed yet.
  const m = id.match(/^(.*?)-(\d+)(?:-(\d+))?$/);
  if (m) {
    const [lo, hi] = [Number(m[2]), Number(m[3] ?? m[2])];
    const rest = list.find((r) => {
      const k = r.id.match(/^(.*?)-(\d+)(?:-(\d+))?$/);
      return !!k && k[1] === m[1] && r.status !== 'done' && Number(k[2]) <= hi && Number(k[3] ?? k[2]) >= lo;
    });
    if (rest) return { request: title ? { ...rest, title } : rest, confirmed: false };
  }
  const heir = list.find((r) => r.legacyIds?.includes(id));
  return { request: { id, category: heir?.category ?? 'Events', title: title ?? humanise(id), status: 'done', priority: 3, detail: '', where: '', capture: [], records: [], added: heir?.added ?? '' }, confirmed: true };
}

export const findRequest = (list: CodexRequest[], id: string) => list.find((r) => r.id === id) ?? list.find((r) => r.legacyIds?.includes(id));

const byPriority = (a: CodexRequest, b: CodexRequest) => a.priority - b.priority || b.added.localeCompare(a.added) || a.id.localeCompare(b.id, 'en', { numeric: true });

/** The family a generated request belongs to: "enhance-gear-16-17" → "enhance-gear", "hero-skills-khaos" → "hero-skills". */
export const family = (r: CodexRequest) => r.legacyIds?.[0] ?? r.id.replace(/(-\d+)+$/, '').replace(/^(hero-skills|research|scoring|glory|bond-group)-.*$/, '$1');

/** At most `per` requests from each family, in order, so one long series doesn't fill a short list. */
export function varied(list: CodexRequest[], per = 2): CodexRequest[] {
  const seen: Record<string, number> = {};
  return list.filter((r) => { const f = family(r); seen[f] = (seen[f] ?? 0) + 1; return seen[f] <= per; });
}

export const forYou = (list: CodexRequest[], h: ProfileHints, p: CodexPrefs, now: number) => list.filter((r) => visible(r, p, now) && matches(r, h)).sort(byPriority);
export const mostWanted = (list: CodexRequest[], p: CodexPrefs, now: number) => list.filter((r) => r.priority === 1 && visible(r, p, now)).sort(byPriority);
export const openRequests = (list: CodexRequest[]) => list.filter(isOpen).sort(byPriority);
export const recentlyCompleted = (list: CodexRequest[], now: number, days = 90) =>
  list.filter((r) => r.status === 'done' && r.completedOn && now - Date.parse(r.completedOn) <= days * DAY).sort((a, b) => (b.completedOn ?? '').localeCompare(a.completedOn ?? ''));

/** Home shows at most one request, matched to the profile, unless suggestions are off or snoozed. */
export function homePick(list: CodexRequest[], h: ProfileHints, p: CodexPrefs, now: number): CodexRequest | null {
  if (p.off || p.snoozeUntil > now) return null;
  return forYou(list, h, p, now)[0] ?? null;
}

/** The one request (if any) to show on a screen about these records. */
export function contextual(list: CodexRequest[], records: string[], p: CodexPrefs, now: number): CodexRequest | null {
  if (p.off || !records.length) return null;
  return list.filter((r) => visible(r, p, now) && r.records.some((k) => records.includes(k))).sort(byPriority)[0] ?? null;
}

export function dismiss(p: CodexPrefs, id: string, now: number, forever = false): CodexPrefs {
  return { ...p, dismissed: { ...p.dismissed, [id]: forever ? -1 : now + DISMISS_DAYS * DAY } };
}
export const snooze = (p: CodexPrefs, now: number): CodexPrefs => ({ ...p, snoozeUntil: now + SNOOZE_DAYS * DAY });
export const markSubmitted = (p: CodexPrefs, id: string, now: number, title?: string): CodexPrefs => ({ ...p, submitted: { ...p.submitted, [id]: new Date(now).toISOString() }, ...(title ? { sentTitles: { ...p.sentTitles, [id]: title } } : {}) });

/** Only what is needed to check the request. No profile, roster, codes or backup data. */
export function submissionMeta(r: CodexRequest, dataVersion: number, appVersion: string, platform: string, now: number, bonus?: { context: 'none' | 'active' | 'unsure'; recorded?: string }) {
  return {
    ...(r.activity ? { activity: r.activity } : {}),
    ...(bonus ? { bonuses: bonus.context } : {}),
    // Recorded bonuses only when the player ticked the box, and only the ones that apply to this activity.
    ...(bonus?.recorded ? { recordedBonuses: bonus.recorded.slice(0, 200) } : {}),
    page: `Build the Codex · ${r.id} · ${r.title}`.slice(0, 120),
    request: r.id,
    record: r.records.join(', ').slice(0, 200),
    category: r.category,
    dataVersion: String(dataVersion),
    version: `v${appVersion} ${platform}`.slice(0, 30),
    date: new Date(now).toISOString(),
  };
}

export const MAX_SHOTS = 6;
export const MAX_BYTES = 8 * 1024 * 1024;
const TYPES = ['image/png', 'image/jpeg', 'image/webp'];
/** Null when the file can be sent, otherwise the reason it can't. */
export function checkImage(f: { name?: string; size?: number; mimeType?: string }): string | null {
  const t = (f.mimeType ?? '').toLowerCase();
  if (!TYPES.includes(t === 'image/jpg' ? 'image/jpeg' : t)) return `${f.name || 'That file'} isn't a PNG, JPEG or WebP image.`;
  if ((f.size ?? 0) > MAX_BYTES) return `${f.name || 'That image'} is over 8 MB.`;
  return null;
}

/** Labels for the app's confidence levels, shared by contextual cards. */
export const CONFIDENCE_LABEL = { verified: 'Verified', community: 'Community reported', estimate: 'Estimated', conflict: 'Conflicting', missing: 'Missing', outdated: 'Potentially outdated' } as const;
export const statusConfidence = (s: CodexStatus): keyof typeof CONFIDENCE_LABEL =>
  s === 'missing' ? 'missing' : s === 'conflict' ? 'conflict' : s === 'outdated' ? 'outdated' : s === 'done' ? 'verified' : 'estimate';
