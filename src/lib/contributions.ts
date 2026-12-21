/**
 * Contributor recognition for Build the Codex. Pure logic, no React.
 *
 * Every piece of requested game data has a permanent data key ("gear.enhance.16.essence", "heroBond.27.exp",
 * "citadel.35.requirements"). A request lists the keys it asks for; a submission remembers them. The verification
 * registry is the set of keys whose value is verified and published (generated from the app's own confirmed data and
 * shipped in the data pack). A submission is confirmed only when its keys are in the registry: positive evidence,
 * never just because a request disappeared. Request ids, titles and grouping can change without breaking this.
 */
import type { CodexCategory, CodexPrefs, CodexRequest, SentRecord } from './codex';
import { enhanceSteps, levelSpan } from './codexGaps';

const KIND: Record<string, string> = { gear: 'Gear', rune: 'Rune', totem: 'Totem', holystone: 'Holystone' };
const range = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => a + i);

/** Data keys for Enhance level steps: key = the level reached. */
export const enhanceKey = (kind: string, level: number) => `${kind}.enhance.${level}.essence`;
export const bondKey = (level: number) => `heroBond.${level}.exp`;
export const dragonKey = (level: number) => `dragon.${level}.expToLevel`;

/**
 * Broad requests that were later split into specific ones. A submission to one of these cannot be tied to a level,
 * so it is acknowledged when any value of that family is verified, without claiming its own value was.
 */
export const BROAD: Record<string, { prefix: string; title: string; category: CodexCategory; done: string }> = {
  'enhance-gear': { prefix: 'gear.enhance.', title: 'Gear Essence cost per Enhance level', category: 'Equipment', done: 'New Gear Enhancement values' },
  'enhance-rune': { prefix: 'rune.enhance.', title: 'Rune Essence cost per Enhance level', category: 'Runes', done: 'New Rune Enhancement values' },
  'enhance-totem': { prefix: 'totem.enhance.', title: 'Totem Essence cost per Enhance level', category: 'Totems', done: 'New Totem Enhancement values' },
  'enhance-holystone': { prefix: 'holystone.enhance.', title: 'Holystone Essence cost per Enhance level', category: 'Equipment', done: 'New Holystone Enhancement values' },
  'hero-bond-levels': { prefix: 'heroBond.', title: 'Hero Bond EXP per level', category: 'Heroes', done: 'New Hero Bond EXP values' },
  'dragon-exp-levels': { prefix: 'dragon.', title: 'Dragon EXP per level', category: 'Dragon', done: 'New Dragon EXP values' },
};

/**
 * The permanent data keys a request id stands for, worked out from the id alone, so submissions made before keys were
 * stored (and ids that no longer exist) can still be matched. Unknown ids fall back to an explicit completion key.
 */
export function keysForId(id: string): string[] {
  let m = id.match(/^enhance-(gear|rune|totem|holystone)-(\d+)(?:-(\d+))?$/);
  if (m) return range(Number(m[2]), Number(m[3] ?? m[2])).map((l) => enhanceKey(m![1]!, l));
  m = id.match(/^hero-bond-(\d+)(?:-(\d+))?$/);
  if (m) return range(Number(m[1]), Number(m[2] ?? m[1])).map(bondKey);
  m = id.match(/^dragon-exp-(\d+)(?:-(\d+))?$/);
  if (m) return range(Number(m[1]), Number(m[2] ?? m[1])).map(dragonKey);
  m = id.match(/^hero-skills-(.+)$/); if (m) return [`hero.${m[1]}.skills`];
  m = id.match(/^bond-group-(.+)$/); if (m) return [`bondGroup.${m[1]}`];
  m = id.match(/^glory-(.+)$/); if (m) return [`glory.${m[1]}.stat`];
  m = id.match(/^research-(.+)$/); if (m) return [`research.${m[1]}.levels`];
  m = id.match(/^scoring-(al|ar)(\d)$/); if (m) return [`${m[1] === 'al' ? 'aceLord' : 'armsRace'}.day${m[2]}.points`];
  m = id.match(/^schedule-(.+)-week$/); if (m) return [`${m[1]}.recurrence`];
  m = id.match(/^citadel-(\d+)-requirements$/); if (m) return [`citadel.${m[1]}.requirements`];
  m = id.match(/^citadel-(\d+)-(\d+)-requirements$/); if (m) return range(Number(m[1]), Number(m[2])).map((l) => `citadel.${l}.requirements`);
  return [`request.${id}`];
}

/** A request's data keys: the ones it declares, else the ones its id stands for. */
export const keysOf = (r: Pick<CodexRequest, 'id'> & { dataKeys?: string[] }) => r.dataKeys?.length ? r.dataKeys : keysForId(r.id);

/** The title a request had, from its id, for submissions made before titles were kept. */
export function titleForId(id: string): string {
  if (BROAD[id]) return BROAD[id].title;
  let m = id.match(/^enhance-(gear|rune|totem|holystone)-(\d+)(?:-(\d+))?$/);
  if (m) return `${KIND[m[1]!]} Enhance ${enhanceSteps(Number(m[2]), Number(m[3] ?? m[2]))}`;
  m = id.match(/^hero-bond-(\d+)(?:-(\d+))?$/); if (m) return `Hero Bond EXP, ${levelSpan(Number(m[1]), Number(m[2] ?? m[1]))}`;
  m = id.match(/^dragon-exp-(\d+)(?:-(\d+))?$/); if (m) return `Dragon EXP for ${levelSpan(Number(m[1]), Number(m[2] ?? m[1]))}`;
  return id.replace(/-/g, ' ').replace(/^./, (c) => c.toUpperCase());
}

/** What to remember about a successful submission: enough to match it after the request is renamed, split or gone. */
export function sentRecord(r: CodexRequest, at: number, dataVersion: number): SentRecord {
  return { title: r.title, category: r.category, keys: keysOf(r), at: new Date(at).toISOString(), dataVersion };
}

const KEY_CATEGORY: [RegExp, CodexCategory][] = [
  [/^(gear|holystone)\./, 'Equipment'], [/^rune\./, 'Runes'], [/^totem\./, 'Totems'], [/^(heroBond|hero|bondGroup)\./, 'Heroes'],
  [/^dragon\./, 'Dragon'], [/^citadel\./, 'Citadel'], [/^glory\./, 'Buildings'], [/^research\./, 'Research'], [/^(aceLord|armsRace)\./, 'Events'], [/\.recurrence$/, 'Events'],
];
/** The category a data key belongs to, for submissions recorded before the category was kept. */
export const categoryForKey = (k: string): CodexCategory | undefined => KEY_CATEGORY.find(([re]) => re.test(k))?.[1];

export type ContributionState = 'waiting' | 'partial' | 'confirmed' | 'related';
export interface Contribution {
  id: string; title: string; category: CodexCategory; sentAt: string; state: ContributionState;
  /** How many of its data keys are verified. */
  verified: number; total: number;
  /** The open request it belongs to now, if any (for "what is still needed"). */
  open?: CodexRequest;
}

/**
 * The player's contributions, newest first, one per sent request (so sending twice never counts twice).
 * `verified` is the registry; the bundled list's completed requests count as verified too (explicit completion).
 */
export function contributions(prefs: CodexPrefs, list: CodexRequest[], verified: ReadonlySet<string>): Contribution[] {
  const done = new Set(list.filter((r) => r.status === 'done').flatMap((r) => [...keysOf(r), `request.${r.id}`]));
  const isVerified = (k: string) => verified.has(k) || done.has(k);
  return Object.entries(prefs.submitted).sort((a, b) => b[1].localeCompare(a[1])).map(([id, sentAt]) => {
    const rec = prefs.sent?.[id];
    const own = list.find((r) => r.id === id);
    const broad = BROAD[id];
    const title = rec?.title ?? prefs.sentTitles?.[id] ?? own?.title ?? titleForId(id);
    const category = rec?.category ?? own?.category ?? broad?.category ?? list.find((r) => r.legacyIds?.includes(id))?.category ?? categoryForKey(keysForId(id)[0]!) ?? 'Other';
    const open = own && own.status !== 'done' ? own : list.find((r) => r.status !== 'done' && (r.legacyIds?.includes(id) || keysOf(r).some((k) => (rec?.keys ?? keysForId(id)).includes(k))));
    if (broad && !rec?.keys?.length) {
      const any = [...verified, ...done].some((k) => k.startsWith(broad.prefix));
      return { id, title, category, sentAt, state: any ? 'related' : 'waiting', verified: any ? 1 : 0, total: 1, open };
    }
    const keys = rec?.keys?.length ? rec.keys : own ? keysOf(own) : keysForId(id);
    const n = keys.filter(isVerified).length;
    const state: ContributionState = n === keys.length ? 'confirmed' : n ? 'partial' : 'waiting';
    return { id, title, category, sentAt, state, verified: n, total: keys.length, open };
  });
}

export const isThanked = (c: Contribution) => c.state === 'confirmed' || c.state === 'related';

/** Contributions confirmed since the player last saw the thank-you. */
export const newlyVerified = (cs: Contribution[], prefs: CodexPrefs) => cs.filter((c) => isThanked(c) && !prefs.thanked?.includes(c.id));

/** Mark these as acknowledged so the one-time thank-you does not show again for them. */
export const markThanked = (prefs: CodexPrefs, ids: string[]): CodexPrefs => ({ ...prefs, thanked: [...new Set([...(prefs.thanked ?? []), ...ids])] });

export function contributionSummary(cs: Contribution[]) {
  const verified = cs.filter(isThanked).length;
  return { submitted: cs.length, verified, waiting: cs.length - verified };
}

export const CONTRIBUTION_TEXT: Record<ContributionState, string> = {
  waiting: 'Thank you for contributing! This information is awaiting verification.',
  partial: 'Thank you for contributing! Some of the requested information has now been confirmed. The remaining details are still being verified.',
  confirmed: 'Thank you for contributing! This information has now been verified and added to Frozen Codex for everyone.',
  related: 'Thank you for contributing! New values for this have now been verified and added to Frozen Codex.',
};
