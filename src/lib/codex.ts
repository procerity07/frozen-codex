/**
 * Build the Codex: requests for screenshots of game information the app is missing or unsure about,
 * matched to what the player has already recorded. Pure logic, no React, so it can be tested.
 */
export type CodexStatus = 'missing' | 'verify' | 'conflict' | 'outdated' | 'review' | 'done';
export type CodexCategory = 'Heroes' | 'Citadel' | 'Buildings' | 'Equipment' | 'Runes' | 'Totems' | 'Dragon' | 'Training' | 'VIP' | 'Events' | 'Shops' | "Sophia's Test" | 'Other';
export const CODEX_CATEGORIES: CodexCategory[] = ['Heroes', 'Citadel', 'Buildings', 'Equipment', 'Runes', 'Totems', 'Dragon', 'Training', 'VIP', 'Events', 'Shops', "Sophia's Test", 'Other'];
export const CODEX_STATUSES: CodexStatus[] = ['missing', 'verify', 'conflict', 'outdated', 'review', 'done'];
export const STATUS_LABEL: Record<CodexStatus, string> = {
  missing: 'Missing', verify: 'Needs verification', conflict: 'Conflicting information', outdated: 'Potentially outdated', review: 'Under review', done: 'Verified and completed',
};

/** Who is likely to see the screen. Only a hint: recorded data never proves the player can open it. */
export interface CodexMatch { citadelMin?: number; citadelMax?: number; heroOwned?: string; heroStarsMin?: number; equipLevelMin?: number }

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
  /** Advanced mode: the values that disagree, or the current estimate. */
  evidence?: string;
}

/** What the active castle already holds. Nothing new is asked for. */
export interface ProfileHints { citadel?: number; heroStars: Record<string, number>; equipMax?: number }

/** Device-local preferences (never synced). `dismissed` maps a request id to the time it may show again (-1 = never). */
export interface CodexPrefs { off: boolean; snoozeUntil: number; dismissed: Record<string, number>; submitted: Record<string, string> }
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
  if (m.equipLevelMin !== undefined && (h.equipMax === undefined || h.equipMax < m.equipLevelMin)) return false;
  return true;
}

/** Open, not already sent from this device, and not dismissed (or the dismissal has run out). */
export function visible(r: CodexRequest, p: CodexPrefs, now: number): boolean {
  if (!isOpen(r) || r.status === 'review') return false;
  if (r.id in p.submitted) return false;
  const d = p.dismissed[r.id];
  return d === undefined || (d !== -1 && d <= now);
}

const byPriority = (a: CodexRequest, b: CodexRequest) => a.priority - b.priority || b.added.localeCompare(a.added) || a.id.localeCompare(b.id);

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
export const markSubmitted = (p: CodexPrefs, id: string, now: number): CodexPrefs => ({ ...p, submitted: { ...p.submitted, [id]: new Date(now).toISOString() } });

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
