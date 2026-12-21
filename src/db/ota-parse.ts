import type {
  CivilSkill, DataManifest, GameEvent, GiftCode, Hero, HeroSkill, Match3Skill, Shop, ShopItem, SophiaQuestion,
} from '@/types/game';
import { normalizeHero } from '@/lib/heroData';
import { CODEX_CATEGORIES, CODEX_STATUSES, type CodexRequest } from '@/lib/codex';

/*
 * Runtime validation for the online data pack. The pack is untrusted input: every record is checked
 * field by field against the app's types. A bad record is dropped (and reported), never applied, so
 * the stored copy of that record stays as it was. Unknown extra fields are stripped.
 */

class Bad extends Error {}
const fail = (path: string, why: string): never => { throw new Bad(`${path}: ${why}`); };

const MAX_TEXT = 20_000;
const MAX_LIST = 500;
const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

const obj = (v: unknown, p: string) => (isObj(v) ? v : fail(p, 'expected an object'));
const str = (v: unknown, p: string, opts: { min?: number; max?: number } = {}) => {
  if (typeof v !== 'string') return fail(p, 'expected text');
  if (v.length < (opts.min ?? 0)) return fail(p, 'is empty');
  if (v.length > (opts.max ?? MAX_TEXT)) return fail(p, 'is too long');
  return v;
};
const id = (v: unknown, p: string) => {
  const s = str(v, p, { min: 1, max: 120 });
  return /^[a-z0-9][a-z0-9-]*$/i.test(s) ? s : fail(p, 'not a valid id');
};
const num = (v: unknown, p: string, min: number, max: number, int = false) => {
  if (typeof v !== 'number' || !Number.isFinite(v)) return fail(p, 'expected a number');
  if (v < min || v > max) return fail(p, `out of range ${min}–${max}`);
  if (int && !Number.isInteger(v)) return fail(p, 'expected a whole number');
  return v;
};
const oneOf = <T extends string | number>(v: unknown, p: string, allowed: readonly T[]) =>
  (allowed as readonly unknown[]).includes(v) ? (v as T) : fail(p, `must be one of ${allowed.join(', ')}`);
const arr = <T,>(v: unknown, p: string, each: (x: unknown, p: string) => T, max = MAX_LIST): T[] => {
  if (!Array.isArray(v)) return fail(p, 'expected a list');
  if (v.length > max) return fail(p, 'list is too long');
  return v.map((x, i) => each(x, `${p}[${i}]`));
};
const strs = (v: unknown, p: string) => arr(v, p, (x, q) => str(x, q));
const opt = <T,>(v: unknown, f: (x: unknown) => T): T | undefined => (v === undefined || v === null ? undefined : f(v));
const date = (v: unknown, p: string) => {
  const s = str(v, p);
  return /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s)) ? s : fail(p, 'expected a YYYY-MM-DD date');
};

const ELEMENTS = ['Fire', 'Ice', 'Nature', 'Light', 'Dark'] as const;
const RARITIES = [2, 3, 4, 5, 6] as const;
const UNITS = ['Infantry', 'Cavalry', 'Archer', 'All-round', 'Civil'] as const;
const CONFIDENCE = ['verified', 'community', 'estimate'] as const;
const CHARGE = ['Very Fast', 'Fast', 'Medium', 'Slow'] as const;
const CIVIL_STATS = ['buildSpeed', 'buildCost', 'researchSpeed', 'troopCap', 'trainSpeed', 'gatherSpeed', 'healSpeed', 'resourceOutput'] as const;
const CIVIL_UNITS = ['%', 'flat', 'min'] as const;
const CATEGORIES = ['Core Cycle', 'Weekly', 'Alliance', 'Cross-Realm War', 'Mini-Game', 'Recruitment & Seasonal'] as const;
const CYCLE_WEEKS = ['Ace Lord', 'Arms Race', 'Both', 'Random'] as const;
const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const;
const SOPHIA_CATS = ['Heroes', 'Combat', 'Buildings', 'Events', 'Economy', 'Alliance', 'General'] as const;
const CODE_STATUS = ['active', 'expired', 'unknown'] as const;
const VERDICTS = ['Must Buy', 'Situational', 'Trap / Skip'] as const;

const skill = (v: unknown, p: string): HeroSkill => { const o = obj(v, p); return { name: str(o.name, `${p}.name`, { min: 1 }), description: str(o.description, `${p}.description`) }; };

const civil = (v: unknown, p: string): CivilSkill => {
  const o = obj(v, p);
  const out: CivilSkill = { ...skill(o, p), requirement: str(o.requirement ?? '', `${p}.requirement`) };
  const stat = opt(o.stat, (x) => oneOf(x, `${p}.stat`, CIVIL_STATS)); if (stat) out.stat = stat;
  const value = opt(o.value, (x) => num(x, `${p}.value`, -1e9, 1e9)); if (value !== undefined) out.value = value;
  const unit = opt(o.unit, (x) => oneOf(x, `${p}.unit`, CIVIL_UNITS)); if (unit) out.unit = unit;
  if (o.tiers !== undefined) {
    const t = obj(o.tiers, `${p}.tiers`);
    out.tiers = Object.fromEntries(Object.entries(t).map(([k, row]) => [k, arr(row, `${p}.tiers.${k}`, (x, q) => (x === null ? null : num(x, q, -1e9, 1e9)), 20)]));
  }
  return out;
};

const match3 = (v: unknown, p: string): Match3Skill => {
  const o = obj(v, p);
  const out: Match3Skill = { ...skill(o, p), pattern: str(o.pattern ?? '', `${p}.pattern`), effects: strs(o.effects ?? [], `${p}.effects`) };
  const charge = opt(o.charge, (x) => oneOf(x, `${p}.charge`, CHARGE)); if (charge) out.charge = charge;
  return out;
};

export function validateHero(v: unknown): Hero {
  const o = obj(v, 'hero');
  const out: Hero = {
    id: id(o.id, 'id'),
    name: str(o.name, 'name', { min: 1, max: 80 }),
    title: str(o.title ?? '', 'title', { max: 200 }),
    element: oneOf(o.element, 'element', ELEMENTS),
    rarity: oneOf(o.rarity, 'rarity', RARITIES),
    unitType: oneOf(o.unitType, 'unitType', UNITS),
    role: str(o.role ?? '', 'role', { max: 200 }),
    marchSkills: arr(o.marchSkills ?? [], 'marchSkills', skill, 20),
    civilSkills: arr(o.civilSkills ?? [], 'civilSkills', civil, 20),
    sources: strs(o.sources ?? [], 'sources') as Hero['sources'],
    bondGroups: strs(o.bondGroups ?? [], 'bondGroups'),
    notes: str(o.notes ?? '', 'notes'),
    confidence: oneOf(o.confidence, 'confidence', CONFIDENCE),
  };
  const m3 = opt(o.match3Skill, (x) => match3(x, 'match3Skill')); if (m3) out.match3Skill = m3;
  const curio = opt(o.exclusiveCurio, (x) => str(x, 'exclusiveCurio', { max: 200 })); if (curio) out.exclusiveCurio = curio;
  if (o.baseStats !== undefined) { const b = obj(o.baseStats, 'baseStats'); out.baseStats = { atk: num(b.atk, 'baseStats.atk', 0, 1e9), def: num(b.def, 'baseStats.def', 0, 1e9), hp: num(b.hp, 'baseStats.hp', 0, 1e9) }; }
  if (o.baseStatsSource !== undefined) out.baseStatsSource = oneOf(o.baseStatsSource, 'baseStatsSource', ['sheet', 'wiki'] as const);
  if (o.teamPicks !== undefined) { const t = obj(o.teamPicks, 'teamPicks'); out.teamPicks = { common: strs(t.common ?? [], 'teamPicks.common'), advanced: strs(t.advanced ?? [], 'teamPicks.advanced') }; }
  const rev = opt(o.revision, (x) => num(x, 'revision', 0, 1e9, true)); if (rev !== undefined) out.revision = rev;
  // combatRole and audit go through the existing normaliser, which drops anything it does not recognise.
  return normalizeHero({ ...out, combatRole: o.combatRole, audit: o.audit } as Hero);
}

export function validateEvent(v: unknown): GameEvent {
  const o = obj(v, 'event');
  const startUtc = str(o.startUtc ?? '00:00', 'startUtc');
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(startUtc)) fail('startUtc', 'expected HH:MM');
  const out: GameEvent = {
    id: id(o.id, 'id'),
    name: str(o.name, 'name', { min: 1, max: 120 }),
    category: oneOf(o.category, 'category', CATEGORIES),
    cadence: str(o.cadence ?? '', 'cadence', { max: 500 }),
    cycleWeek: oneOf(o.cycleWeek, 'cycleWeek', CYCLE_WEEKS),
    days: arr(o.days, 'days', (x, q) => oneOf(x, q, WEEKDAYS), 7),
    startUtc,
    durationHours: num(o.durationHours, 'durationHours', 0, 24 * 62),
    summary: str(o.summary ?? '', 'summary'),
    rules: strs(o.rules, 'rules'),
    rewards: strs(o.rewards ?? [], 'rewards'),
    tips: strs(o.tips ?? [], 'tips'),
    featuredHeroes: strs(o.featuredHeroes ?? [], 'featuredHeroes'),
    currencies: strs(o.currencies ?? [], 'currencies'),
    confidence: oneOf(o.confidence, 'confidence', CONFIDENCE),
  };
  if (new Set(out.days).size !== out.days.length) fail('days', 'has repeats');
  const rot = opt(o.rotationWeek, (x) => oneOf(x, 'rotationWeek', [1, 2, 3, 4] as const)); if (rot) out.rotationWeek = rot;
  if (o.fortnight !== undefined) {
    const f = obj(o.fortnight, 'fortnight');
    out.fortnight = f.anchorWeek === undefined ? {} : { anchorWeek: num(f.anchorWeek, 'fortnight.anchorWeek', 0, 100000, true) };
  }
  if (o.window !== undefined) {
    const w = obj(o.window, 'window');
    const from = date(w.from, 'window.from'); const until = date(w.until, 'window.until');
    if (until <= from) fail('window', 'ends before it starts');
    out.window = { from, until };
  }
  if (o.rewardGroups !== undefined) {
    out.rewardGroups = arr(o.rewardGroups, 'rewardGroups', (x, q) => {
      const g = obj(x, q);
      const r: { title: string; summary?: string; lines: string[] } = { title: str(g.title, `${q}.title`, { min: 1 }), lines: strs(g.lines, `${q}.lines`) };
      const s = opt(g.summary, (y) => str(y, `${q}.summary`)); if (s) r.summary = s;
      return r;
    }, 50);
  }
  const rev = opt(o.revision, (x) => num(x, 'revision', 0, 1e9, true)); if (rev !== undefined) out.revision = rev;
  return out;
}

export function validateGiftCode(v: unknown): GiftCode {
  const o = obj(v, 'giftCode');
  const code = str(o.code, 'code', { min: 1, max: 40 }).trim();
  if (!/^[A-Za-z0-9_-]{3,40}$/.test(code)) fail('code', 'not a valid gift code');
  // userAdded is never taken from the pack: only the player can mark a code as their own.
  return { code, rewards: str(o.rewards ?? '', 'rewards', { max: 500 }), addedOn: date(o.addedOn, 'addedOn'), status: oneOf(o.status ?? 'unknown', 'status', CODE_STATUS) };
}

export function validateSophia(v: unknown): SophiaQuestion {
  const o = obj(v, 'sophia');
  return {
    id: id(o.id, 'id'),
    question: str(o.question, 'question', { min: 1, max: 1000 }),
    answer: str(o.answer, 'answer', { min: 1 }),
    category: oneOf(o.category ?? 'General', 'category', SOPHIA_CATS),
    keywords: strs(o.keywords ?? [], 'keywords'),
  };
}

const shopItem = (v: unknown, p: string): ShopItem => {
  const o = obj(v, p);
  const out: ShopItem = {
    name: str(o.name, `${p}.name`, { min: 1, max: 200 }),
    price: str(o.price, `${p}.price`, { max: 200 }),
    f2p: oneOf(o.f2p, `${p}.f2p`, VERDICTS),
    spender: oneOf(o.spender, `${p}.spender`, VERDICTS),
    reason: str(o.reason ?? '', `${p}.reason`),
  };
  const limit = opt(o.limit, (x) => str(x, `${p}.limit`, { max: 100 })); if (limit) out.limit = limit;
  const req = opt(o.requires, (x) => str(x, `${p}.requires`, { max: 200 })); if (req) out.requires = req;
  return out;
};

export function validateShop(v: unknown): Shop {
  const o = obj(v, 'shop');
  const out: Shop = {
    id: id(o.id, 'id'),
    name: str(o.name, 'name', { min: 1, max: 120 }),
    currency: str(o.currency ?? '', 'currency', { max: 200 }),
    refresh: str(o.refresh ?? '', 'refresh', { max: 200 }),
    items: arr(o.items, 'items', shopItem),
  };
  const checked = opt(o.checkedOn, (x) => date(x, 'checkedOn')); if (checked) out.checkedOn = checked;
  return out;
}

/** A Build the Codex request from the data pack. */
const DATA_KEY = /^[A-Za-z0-9][A-Za-z0-9._-]{0,79}$/;
/** A permanent data key such as "gear.enhance.16.essence". */
export const dataKey = (v: unknown, p: string): string => (typeof v === 'string' && DATA_KEY.test(v) ? v : fail(p, 'is not a data key'));

export function validateCodexRequest(v: unknown): CodexRequest {
  const o = obj(v, 'request');
  const out: CodexRequest = {
    id: id(o.id, 'id'),
    category: oneOf(o.category, 'category', CODEX_CATEGORIES),
    title: str(o.title, 'title', { min: 1, max: 160 }),
    detail: str(o.detail, 'detail', { min: 1, max: 600 }),
    status: oneOf(o.status, 'status', CODEX_STATUSES),
    priority: oneOf(o.priority, 'priority', [1, 2, 3] as const),
    where: str(o.where, 'where', { min: 1, max: 300 }),
    capture: arr(o.capture, 'capture', (x, q) => str(x, q, { min: 1, max: 160 }), 12),
    records: arr(o.records, 'records', (x, q) => str(x, q, { min: 1, max: 80 }), 40),
    added: date(o.added, 'added'),
  };
  if (isObj(o.match)) {
    const m = o.match; const n = (k: string) => opt(m[k], (x) => num(x, `match.${k}`, 0, 1000, true));
    out.match = { citadelMin: n('citadelMin'), citadelMax: n('citadelMax'), heroStarsMin: n('heroStarsMin'), equipLevelMin: n('equipLevelMin'), equipLevelMax: n('equipLevelMax'), equipKind: opt(m.equipKind, (x) => id(x, 'match.equipKind')), heroOwned: opt(m.heroOwned, (x) => id(x, 'match.heroOwned')) };
    for (const k of Object.keys(out.match) as (keyof NonNullable<CodexRequest['match']>)[]) if (out.match[k] === undefined) delete out.match[k];
  }
  const vd = opt(o.verifiedOn, (x) => date(x, 'verifiedOn')); if (vd) out.verifiedOn = vd;
  const cd = opt(o.completedOn, (x) => date(x, 'completedOn')); if (cd) out.completedOn = cd;
  const va = opt(o.variant, (x) => str(x, 'variant', { max: 160 })); if (va) out.variant = va;
  const ev = opt(o.evidence, (x) => str(x, 'evidence', { max: 1000 })); if (ev) out.evidence = ev;
  const why = opt(o.why, (x) => str(x, 'why', { max: 400 })); if (why) out.why = why;
  const sh = opt(o.shots, (x) => str(x, 'shots', { max: 200 })); if (sh) out.shots = sh;
  if (o.noSpend === true) out.noSpend = true;
  const dk = opt(o.dataKeys, (x) => arr(x, 'dataKeys', (y, q) => dataKey(y, q), 60)); if (dk?.length) out.dataKeys = dk;
  const lg = opt(o.legacyIds, (x) => arr(x, 'legacyIds', (y, q) => id(y, q), 10)); if (lg?.length) out.legacyIds = lg;
  const ac = opt(o.activity, (x) => oneOf(x, 'activity', ['building', 'research', 'training', 'healing', 'equipment', 'hero', 'event', 'other'] as const)); if (ac) out.activity = ac;
  return out;
}

export type PackKind = 'heroes' | 'events' | 'giftCodes' | 'sophia' | 'shops' | 'codexRequests';
export interface Rejected { pack: PackKind; index: number; key: string; reason: string }
export interface ParsedManifest extends DataManifest {
  /** Records that failed validation and were left out. */
  rejected: Rejected[];
  /** Packs that were present but contained at least one invalid record. */
  incomplete: PackKind[];
}

function parsePack<T>(raw: unknown, pack: PackKind, check: (v: unknown) => T, keyOf: (t: T) => string, rejected: Rejected[]): T[] | undefined {
  if (raw === undefined) return undefined;
  if (!Array.isArray(raw)) { rejected.push({ pack, index: -1, key: '', reason: 'pack is not a list' }); return []; }
  const seen = new Set<string>();
  const out: T[] = [];
  raw.forEach((v, index) => {
    const guess = isObj(v) ? String(v.id ?? v.code ?? '') : '';
    try {
      const t = check(v);
      const k = keyOf(t).toUpperCase();
      if (seen.has(k)) throw new Bad('duplicate of an earlier record');
      seen.add(k);
      out.push(t);
    } catch (e) {
      if (!(e instanceof Bad)) throw e;
      rejected.push({ pack, index, key: guess, reason: e.message });
    }
  });
  return out;
}

/** Validates an untrusted manifest. Invalid records are dropped and listed in `rejected`; the rest are returned. */
export function parseManifest(raw: unknown): ParsedManifest {
  if (!isObj(raw)) throw new Error('Manifest is not an object');
  if (typeof raw.version !== 'number' || !Number.isInteger(raw.version) || raw.version < 1) throw new Error('Manifest is missing a valid version');
  if (!isObj(raw.packs)) throw new Error('Manifest is missing packs');
  const p = raw.packs;
  const rejected: Rejected[] = [];
  const packs: DataManifest['packs'] = {};
  const heroes = parsePack(p.heroes, 'heroes', validateHero, (h) => h.id, rejected); if (heroes) packs.heroes = heroes;
  const events = parsePack(p.events, 'events', validateEvent, (e) => e.id, rejected); if (events) packs.events = events;
  const giftCodes = parsePack(p.giftCodes, 'giftCodes', validateGiftCode, (c) => c.code, rejected); if (giftCodes) packs.giftCodes = giftCodes;
  const sophia = parsePack(p.sophia, 'sophia', validateSophia, (q) => q.id, rejected); if (sophia) packs.sophia = sophia;
  const shops = parsePack(p.shops, 'shops', validateShop, (s) => s.id, rejected); if (shops) packs.shops = shops;
  const codex = parsePack(p.codexRequests, 'codexRequests', validateCodexRequest, (r) => r.id, rejected); if (codex) packs.codexRequests = codex;
  // Verification registry: a list of data keys. Bad keys are skipped; the rest still count.
  if (Array.isArray(p.codexVerified)) packs.codexVerified = p.codexVerified.filter((k): k is string => typeof k === 'string' && DATA_KEY.test(k)).slice(0, 20000);
  return {
    version: raw.version,
    publishedAt: typeof raw.publishedAt === 'string' ? raw.publishedAt : '',
    packs,
    rejected,
    incomplete: [...new Set(rejected.map((r) => r.pack))],
  };
}

/** The shop list replaces the stored one as a whole, so it is only taken when every shop in the pack is valid. */
export function shopsToStore(m: Pick<ParsedManifest, 'packs'> & { incomplete?: PackKind[] }): DataManifest['packs']['shops'] | null {
  if (!m.packs.shops?.length) return null;
  if (m.incomplete?.includes('shops')) return null;
  return m.packs.shops;
}
