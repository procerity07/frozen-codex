/**
 * Personal Strategy checks (src/lib/strategy): realistic player scenarios across a fortnight, plus the briefing,
 * timed sessions, notifications, readiness, automation rules and backup. Run: npx tsx scripts/test-strategy.ts
 */
import assert from 'node:assert/strict';
import { events } from '../src/data/seed/events';
import { eventCurrencies, checklistTemplate } from '../src/data/seed';
import { evaluateStrategy, overrideEnd, type StrategyInput } from '../src/lib/strategy/engine';
import { phasesFor, readiness } from '../src/lib/strategy/readiness';
import { applyStrategyToCouncil } from '../src/lib/strategy/adapters';
import { reserveInUnits } from '../src/lib/strategy/catalog';
import { DEFAULT_STRATEGY, type StrategySettings } from '../src/lib/strategy/types';
import { buildCouncil } from '../src/lib/warCouncil';
import { eventPrep } from '../src/lib/eventPrep';
import { weekIndex } from '../src/lib/time';

const AL = weekIndex(new Date(Date.UTC(2027, 0, 4))); // week of Mon 4 Jan 2027 = Ace Lord
const anchors = { aceLordAnchorWeek: AL, rotationAnchorWeek: 0 };
// Dates: off week (Arms Race 28 Dec–3 Jan), Ace Lord 4–10 Jan.
const D = (s: string) => new Date(s);
const S = (p: Partial<StrategySettings>): StrategySettings => ({ ...DEFAULT_STRATEGY, configured: true, ...p });
const whale = { speedUniversal: 50000, speedTrain: 20000, speedBuild: 9000, speedResearch: 9000, omni5: 40, omni4: 80, bond5: 30, bond4: 60, stamina: 900, gearEssence: 20000, runeEssence: 8000, dragonPts: 400, diamonds: 30000, refineCrest: 50, timeless: 12, deluxe: 30 };
const small = { speedUniversal: 600, speedTrain: 240, omni5: 1, bond3: 20, stamina: 120 };
const partial = { speedUniversal: 12000, omni5: 6 }; // the rest unknown

type Sc = { name: string; when: string; s: StrategySettings | null; inv: Record<string, number>; confirmed?: boolean; troop?: any; expect?: (v: ReturnType<typeof evaluateStrategy>, inp: StrategyInput) => string | null };
const id = (v: any, i: string) => v.items.find((x: any) => x.item.id === i)!;
const sc: Sc[] = [];
const add = (x: Sc) => sc.push(x);
const accept = S({ preset: 'ace-lord', reserves: { speedUniversal: { qty: 7, unit: 'days' } }, freeRewards: true });

// 1–8 Acceptance scenario across the fortnight.
for (const [w, m] of [['2026-12-28T09:00Z', 'saving'], ['2026-12-31T21:00Z', 'saving'], ['2027-01-03T12:00Z', 'preparing'], ['2027-01-04T00:05Z', 'spending'], ['2027-01-07T08:00Z', 'spending'], ['2027-01-10T23:50Z', 'spending'], ['2027-01-11T00:05Z', 'saving'], ['2027-01-13T15:00Z', 'saving']] as const)
  add({ name: `Acceptance (Cavalry, Ace Lord only, 7-day reserve) ${w.slice(0, 10)}`, when: w, s: accept, inv: whale, troop: 'Cavalry', expect: (v) => {
    if (v.mode !== m) return `mode ${v.mode}, expected ${m}`;
    const u = id(v, 'speedUniversal');
    if (v.week.cycle === 'arms-race' && v.items.some((x) => x.verdict === 'use' && !x.item.expiresWith)) return 'spending advice in the off week';
    if (v.week.key === 'AL4' && (u.verdict !== 'use' || u.recommend !== 50000 - 10080)) return `AL4 universal ${u.verdict} ${u.recommend}`;
    return null; } });
// 9–12 Arms Race only
for (const [w, m] of [['2027-01-05T10:00Z', 'saving'], ['2027-01-10T10:00Z', 'preparing'], ['2027-01-12T10:00Z', 'spending'], ['2027-01-15T10:00Z', 'spending']] as const)
  add({ name: `Arms Race only ${w.slice(0, 10)}`, when: w, s: S({ preset: 'arms-race' }), inv: whale, expect: (v) => v.mode !== m ? `mode ${v.mode}, expected ${m}` : (v.week.cycle === 'ace-lord' && v.items.some((x) => x.verdict === 'use' && !x.item.expiresWith) ? 'spending in Ace Lord week' : null) });
// 13–16 Both cycles: bond gifts use on AL1, research speedups on AR2, gear essence AR3, dragon AR4
add({ name: 'Both cycles: Ace Lord Day 1, shards and bond gifts', when: '2027-01-04T10:00Z', s: S({ preset: 'both' }), inv: whale, expect: (v) => id(v, 'omni5').verdict === 'use' && id(v, 'bond5').verdict === 'use' ? null : `omni5 ${id(v, 'omni5').verdict}` });
add({ name: 'Both cycles: Arms Race Day 2, build/research speedups', when: '2027-01-12T10:00Z', s: S({ preset: 'both' }), inv: whale, expect: (v) => id(v, 'speedBuild').verdict === 'use' ? null : `speedBuild ${id(v, 'speedBuild').verdict}: ${id(v, 'speedBuild').reason}` });
add({ name: 'Both cycles: Arms Race Day 2 holds training speedups for Ace Lord Day 4 only under max-score', when: '2027-01-12T10:00Z', s: S({ preset: 'both' }), inv: whale, expect: (v) => ['use', 'check'].includes(id(v, 'speedTrain').verdict) ? null : `speedTrain ${id(v, 'speedTrain').verdict}` });
add({ name: 'Both cycles: Arms Race Day 4 dragon points', when: '2027-01-14T10:00Z', s: S({ preset: 'both' }), inv: whale, expect: (v) => ['use', 'check'].includes(id(v, 'dragonPts').verdict) ? null : `dragonPts ${id(v, 'dragonPts').verdict}` });
// 17–19 Save everything
for (const w of ['2027-01-04T10:00Z', '2027-01-07T10:00Z', '2027-01-12T10:00Z']) add({ name: `Save everything ${w.slice(0, 10)}`, when: w, s: S({ preset: 'save-all' }), inv: whale, expect: (v) => v.mode !== 'protected' ? `mode ${v.mode}` : v.items.some((x) => x.verdict === 'use' && !x.item.expiresWith) ? 'spending advice under save-all' : null });
// 20–22 Never-spend & manual protection
add({ name: 'Never spend universal speedups on AL4', when: '2027-01-07T10:00Z', s: S({ preset: 'both', itemRules: { speedUniversal: { kind: 'never' } } }), inv: whale, expect: (v) => id(v, 'speedUniversal').verdict === 'protected' && id(v, 'speedTrain').verdict === 'use' ? null : `${id(v, 'speedUniversal').verdict}/${id(v, 'speedTrain').verdict}` });
add({ name: 'All shards protected by category, AL1', when: '2027-01-04T10:00Z', s: S({ preset: 'both', categoryRules: { shards: { kind: 'protected' } } }), inv: whale, expect: (v) => ['omni5', 'omni4'].every((i) => id(v, i).verdict === 'protected') && id(v, 'bond5').verdict === 'use' ? null : 'category not applied' });
add({ name: 'Item rule beats category rule (omni5 always, shards protected)', when: '2027-01-04T10:00Z', s: S({ preset: 'both', categoryRules: { shards: { kind: 'protected' } }, itemRules: { omni5: { kind: 'always' } } }), inv: whale, expect: (v) => id(v, 'omni5').verdict === 'use' && id(v, 'omni4').verdict === 'protected' ? null : `${id(v, 'omni5').verdict}/${id(v, 'omni4').verdict}` });
// 23–25 Overrides
add({ name: 'Temporary protected-mode override during Ace Lord', when: '2027-01-07T10:00Z', s: S({ preset: 'ace-lord', overrides: [{ id: 'o1', mode: 'protected', until: Date.parse('2027-01-08T00:00Z'), end: 'reset', set: Date.parse('2027-01-07T09:00Z') }] }), inv: whale, expect: (v) => v.mode === 'protected' && !v.items.some((x) => x.verdict === 'use' && !x.item.expiresWith) ? null : `mode ${v.mode}` });
add({ name: 'Expired override no longer applies', when: '2027-01-08T10:00Z', s: S({ preset: 'ace-lord', overrides: [{ id: 'o1', mode: 'protected', until: Date.parse('2027-01-08T00:00Z'), end: 'reset', set: Date.parse('2027-01-07T09:00Z') }] }), inv: whale, expect: (v) => v.mode === 'spending' ? null : `mode ${v.mode}` });
add({ name: 'Override to allow a never-spend item is refused and flagged', when: '2027-01-07T10:00Z', s: S({ preset: 'both', itemRules: { speedUniversal: { kind: 'never' } }, overrides: [{ id: 'o2', item: 'speedUniversal', allow: true, until: Date.parse('2027-01-08T00:00Z'), end: 'reset', set: 0 }] }), inv: whale, expect: (v) => id(v, 'speedUniversal').verdict === 'protected' && v.conflicts.some((c) => c.id === 'ovr:o2') ? null : 'override beat never-spend' });
// 26–28 Reserves and units
add({ name: 'Reserve larger than stock (small account, 7-day reserve)', when: '2027-01-07T10:00Z', s: accept, inv: small, expect: (v) => id(v, 'speedUniversal').verdict === 'reserve' && id(v, 'speedUniversal').available === 0 ? null : `${id(v, 'speedUniversal').verdict} ${id(v, 'speedUniversal').available}` });
add({ name: 'Reserve in hours on training speedups', when: '2027-01-07T10:00Z', s: S({ preset: 'ace-lord', reserves: { speedTrain: { qty: 100, unit: 'hours' } } }), inv: whale, expect: (v) => id(v, 'speedTrain').recommend === 20000 - 6000 ? null : `recommend ${id(v, 'speedTrain').recommend}` });
add({ name: 'Count reserve on shards', when: '2027-01-04T10:00Z', s: S({ preset: 'both', reserves: { omni5: { qty: 10, unit: 'count' } } }), inv: whale, expect: (v) => id(v, 'omni5').recommend === 30 && id(v, 'omni5').remaining === 10 ? null : `${id(v, 'omni5').recommend}` });
// 29–31 Unknown inventory
add({ name: 'Nothing entered: no quantities invented', when: '2027-01-04T10:00Z', s: S({ preset: 'both' }), inv: {}, expect: (v) => v.items.every((x) => x.owned === null && x.recommend === null) ? null : 'quantity invented' });
add({ name: 'Partial inventory on AL1 (shards known, bonds unknown)', when: '2027-01-04T10:00Z', s: S({ preset: 'both' }), inv: partial, expect: (v) => id(v, 'omni5').recommend === 6 && id(v, 'bond5').recommend === null && id(v, 'bond5').verdict === 'use' ? null : 'partial wrong' });
add({ name: 'Owned exactly zero is "none", not unknown', when: '2027-01-04T10:00Z', s: S({ preset: 'both' }), inv: { omni5: 0 }, expect: (v) => id(v, 'omni5').verdict === 'idle' && id(v, 'omni5').owned === 0 ? null : id(v, 'omni5').verdict });
// 32–33 Unconfirmed week
add({ name: 'Week not confirmed: check first, no firm spend', when: '2027-01-04T10:00Z', s: S({ preset: 'both' }), inv: whale, confirmed: false, expect: (v) => v.items.some((x) => x.verdict === 'use' && !x.item.expiresWith) ? 'firm spend while unconfirmed' : null });
add({ name: 'Week not confirmed: mode says it is a prediction', when: '2026-12-29T10:00Z', s: accept, inv: whale, confirmed: false, expect: (v) => /prediction/.test(v.modeReason) ? null : v.modeReason });
// 34–36 Per-event participation
add({ name: 'Ace Lord set to free rewards only under both', when: '2027-01-04T10:00Z', s: S({ preset: 'both', events: { 'ace-lord': 'free-only' } }), inv: whale, expect: (v) => v.items.some((x) => x.verdict === 'use' && !x.item.expiresWith) ? 'spent in free-only event' : null });
add({ name: 'Arms Race hidden; Ace Lord still spends', when: '2027-01-04T10:00Z', s: S({ preset: 'both', events: { 'arms-race': 'hidden' } }), inv: whale, expect: (v) => id(v, 'omni5').verdict === 'use' ? null : id(v, 'omni5').verdict });
add({ name: 'Custom preset, rune materials Arms Race only on AL week', when: '2027-01-04T10:00Z', s: S({ preset: 'custom', categoryRules: { rune: { kind: 'arms-race' } } }), inv: whale, expect: (v) => ['save', 'protected'].includes(id(v, 'runeEssence').verdict) ? null : id(v, 'runeEssence').verdict });
// 37–38 Day rule & overlap
add({ name: 'Shards reserved for Arms Race Day 1 only (AL1 today)', when: '2027-01-04T10:00Z', s: S({ preset: 'both', itemRules: { omni5: { kind: 'day', day: 'AR1' } } }), inv: whale, expect: (v) => id(v, 'omni5').verdict === 'save' && id(v, 'omni5').next?.key === 'AR1' ? null : `${id(v, 'omni5').verdict} ${id(v, 'omni5').next?.key}` });
add({ name: 'Gear essence only on confirmed overlap', when: '2027-01-13T10:00Z', s: S({ preset: 'both', categoryRules: { gear: { kind: 'overlap' } } }), inv: whale, expect: (v) => { const g = id(v, 'gearEssence'); const conf = v.overlaps.today.some((o) => o.confirmed && o.categories.includes('gear')); return (g.verdict === 'use' || g.verdict === 'check') === conf || (!conf && g.verdict !== 'use') ? null : `${g.verdict} overlap=${conf}`; } });
// 39 Max-score
add({ name: 'Max scoring: training speedups on AR2 only saved if AL4 scores more', when: '2027-01-12T10:00Z', s: S({ preset: 'max-score' }), inv: whale, expect: (v) => { const t = id(v, 'speedTrain'); const al4 = t.item.points.AL4 ?? 0, ar2 = t.item.points.AR2 ?? 0; const want = al4 > ar2 ? 'save' : 'use'; return t.verdict === want ? null : `${t.verdict}, expected ${want} (AL4 ${al4} vs AR2 ${ar2})`; } });
// 40 Not configured
add({ name: 'Not set up: app keeps usual advice, council unchanged', when: '2027-01-04T10:00Z', s: null, inv: whale, expect: (v, inp) => { const c = buildCouncil({ prep: eventPrep(inp.now, AL), tomorrowStarts: [] }); return !v.configured && JSON.stringify(applyStrategyToCouncil(c, v)) === JSON.stringify(c) ? null : 'unconfigured changed council'; } });
// 41–43 War Council never contradicts the engine
for (const [w, s] of [['2026-12-30T10:00Z', accept], ['2027-01-07T10:00Z', accept], ['2027-01-12T10:00Z', S({ preset: 'ace-lord' })]] as const)
  add({ name: `War Council follows strategy ${w.slice(0, 10)}`, when: w, s, inv: whale, expect: (v, inp) => { const c = applyStrategyToCouncil(buildCouncil({ prep: eventPrep(inp.now, AL), tomorrowStarts: [] }), v); const bad = c.filter((x) => x.kind === 'use' && id(v, x.id.split(':')[1]!)?.verdict !== 'use'); return bad.length ? `council says use: ${bad.map((b) => b.id).join(',')}` : null; } });
// 44–45 Override end times
add({ name: 'Override "until event starts" ends at next Ace Lord Monday', when: '2026-12-30T10:00Z', s: accept, inv: whale, expect: (v, inp) => overrideEnd('event-start', inp.now, anchors, accept) === Date.parse('2027-01-04T00:00Z') ? null : new Date(overrideEnd('event-start', inp.now, anchors, accept)).toISOString() });
add({ name: 'Override "until event ends" during Ace Lord ends next Monday', when: '2027-01-06T10:00Z', s: accept, inv: whale, expect: (v, inp) => overrideEnd('event-end', inp.now, anchors, accept) === Date.parse('2027-01-11T00:00Z') ? null : new Date(overrideEnd('event-end', inp.now, anchors, accept)).toISOString() });
// 46–49 Readiness
add({ name: 'Readiness: each item counted on one day only', when: '2026-12-30T10:00Z', s: accept, inv: whale, expect: () => { const r = readiness(accept, whale, 'AL'); const seen = new Set<string>(); for (const d of r.days) for (const l of d.lines) { if (seen.has(l.item.id)) return `double count ${l.item.id}`; seen.add(l.item.id); } return null; } });
add({ name: 'Readiness: unknown items give no total', when: '2026-12-30T10:00Z', s: accept, inv: partial, expect: () => { const r = readiness(accept, partial, 'AL'); const d1 = r.days.find((d) => d.key === 'AL1')!; return d1.points === null && d1.unknownItems.length > 0 ? null : `AL1 points ${d1.points}`; } });
add({ name: 'Readiness: AL4 with target 600k keeps the 7-day reserve out', when: '2026-12-30T10:00Z', s: S({ ...accept, targets: { AL4: 600000 } }), inv: { speedUniversal: 20160, speedTrain: 30000 }, expect: () => { const r = readiness(S({ ...accept, targets: { AL4: 600000 } }), { speedUniversal: 20160, speedTrain: 30000 }, 'AL'); const d = r.days.find((x) => x.key === 'AL4')!; const want = (20160 - 10080 + 30000) * 15; return d.points === want && d.missing === Math.max(0, 600000 - want) ? null : `points ${d.points} want ${want}`; } });
add({ name: 'Readiness: no target means no percentage', when: '2026-12-30T10:00Z', s: accept, inv: whale, expect: () => readiness(accept, whale, 'AL').days.every((d) => d.ratio === null) ? null : 'invented target' });
// 50 Expiring event item protected → conflict
add({ name: 'Protected expiring event item raises a conflict, not silent spend', when: '2027-01-07T10:00Z', s: null, inv: {}, expect: () => {
  const cur = eventCurrencies.find((c) => c.expires);
  if (!cur) return 'no expiring currency in data';
  const s = S({ preset: 'save-all', itemRules: { [`cur:${cur.id}`]: { kind: 'protected' } } });
  const v = evaluateStrategy({ now: D('2027-01-07T10:00Z'), anchors, cycleConfirmed: true, events, settings: s, troopFocus: 'Cavalry', inventory: { [`cur:${cur.id}`]: 50 }, liveEnds: [{ eventId: cur.eventId, end: Date.parse('2027-01-08T00:00Z') }] });
  return v.conflicts.some((c) => c.id === `expire:cur:${cur.id}`) && id(v, `cur:${cur.id}`).verdict === 'protected' ? null : 'no conflict'; } });

let pass = 0; const fails: string[] = []; let invariants = 0;
sc.forEach((x, i) => {
  const inp: StrategyInput = { now: D(x.when), anchors, cycleConfirmed: x.confirmed ?? true, events, settings: x.s, troopFocus: x.troop ?? 'All', inventory: x.inv };
  const v = evaluateStrategy(inp);
  const errs: string[] = [];
  // Global invariants on every scenario.
  for (const it of v.items) {
    invariants++;
    const r = reserveInUnits(it.item, v.settings.reserves[it.item.id]);
    if (it.recommend !== null && it.owned !== null && it.owned - it.recommend < Math.min(r, it.owned)) errs.push(`${it.item.id} dips into reserve`);
    if (it.owned === null && it.recommend !== null) errs.push(`${it.item.id} quantity invented`);
    if (it.verdict === 'use' && !it.item.expiresWith && !(it.pointsToday! > 0)) errs.push(`${it.item.id} use on a day it doesn't score`);
    const rule = v.settings.itemRules[it.item.id]?.kind ?? v.settings.categoryRules[it.item.category]?.kind;
    if ((rule === 'never' || rule === 'protected') && it.verdict === 'use') errs.push(`${it.item.id} protected but use`);
    if (!it.reason) errs.push(`${it.item.id} no reason`);
  }
  const e = x.expect?.(v, inp); if (e) errs.push(e);
  if (errs.length) fails.push(`#${i + 1} ${x.name}: ${errs.slice(0, 3).join('; ')}`); else pass++;
});
if (fails.length) { fails.forEach((f) => console.log(f)); throw new Error(`${fails.length} strategy scenarios failed`); }


/* ------------------------------------------------------------------ briefing, sessions, notifications, backup */
import { buildBriefing, dayPart, inQuiet, planSession } from '../src/lib/strategy/briefing';
import { planStrategy } from '../src/lib/strategy/notify';
import { rulesFor, toggleRule, TEMPLATES } from '../src/lib/strategy/automation';
import { applyStrategyToFocus } from '../src/lib/strategy/adapters';
import { normaliseStrategy, DEFAULT_BRIEFING } from '../src/lib/strategy/types';
import { validateBackup } from '../src/lib/backupSchema';
import { planAll } from '../src/lib/notificationPlan';

let n = 0;
const test = (name: string, fn: () => void) => { try { fn(); n++; } catch (e) { console.log(`FAIL ${name}`); throw e; } };
const view = (when: string, s: StrategySettings | null, inv: Record<string, number> = whale, confirmed = true) => evaluateStrategy({ now: D(when), anchors, cycleConfirmed: confirmed, events, settings: s, troopFocus: 'Cavalry', inventory: inv });
const brief = (when: string, s: StrategySettings, opts: Partial<Parameters<typeof buildBriefing>[0]> = {}) => buildBriefing({
  view: view(when, s), now: D(when), localMinutes: 9 * 60, prefs: normaliseStrategy(s).briefing, state: {}, checklist: { template: checklistTemplate, done: {}, castleId: 'main' }, focus: [], troopFocus: 'Cavalry', durations: {}, ...opts,
});

test('briefing: saving mode never shows spending advice', () => {
  for (const w of ['2026-12-28T09:00Z', '2026-12-30T09:00Z', '2027-01-02T09:00Z']) {
    const b = brief(w, accept);
    assert.equal(b.mode, 'saving');
    for (const list of Object.values(b.sections)) assert.ok(!list.some((x) => x.spends), w);
    assert.ok(b.sections.save.length > 0, 'save-for-later list');
  }
});
test('briefing: Ace Lord Day 4 recommends the speedups above the reserve', () => {
  const b = brief('2027-01-07T09:00Z', accept);
  const u = b.sections.today.find((x) => x.id.startsWith('use:speedUniversal'));
  assert.ok(u, 'universal speedup advice'); assert.match(u!.title, /Use 27.7 days of Universal Speedup|Use .* of Universal Speedup/);
});
test('briefing: no duplicate ids and done items move to Completed', () => {
  const b0 = brief('2027-01-04T09:00Z', accept);
  const ids = Object.values(b0.sections).flat().map((x) => x.id);
  assert.equal(new Set(ids).size, ids.length);
  const first = b0.sections.today[0]!;
  const b1 = brief('2027-01-04T09:00Z', accept, { state: { [first.id]: { s: 'done', exp: first.boundary, sig: first.sig } } });
  assert.ok(b1.sections.done.some((x) => x.id === first.id)); assert.ok(!b1.sections.today.some((x) => x.id === first.id));
});
test('briefing: a dismissed item comes back when its facts change', () => {
  const b0 = brief('2027-01-04T09:00Z', accept);
  const it = b0.sections.today[0]!;
  const state = { [it.id]: { s: 'dismissed' as const, exp: it.boundary, sig: 'old' } };
  assert.ok(brief('2027-01-04T09:00Z', accept, { state }).sections.today.some((x) => x.id === it.id));
  const st2 = { [it.id]: { s: 'dismissed' as const, exp: it.boundary, sig: it.sig } };
  assert.ok(!brief('2027-01-04T09:00Z', accept, { state: st2 }).sections.today.some((x) => x.id === it.id));
});
test('briefing: marks expire at reset (it regenerates the next day)', () => {
  const b0 = brief('2027-01-04T09:00Z', accept);
  const it = b0.sections.today[0]!;
  const state = { [it.id]: { s: 'done' as const, exp: it.boundary, sig: it.sig } };
  const b1 = brief('2027-01-05T09:00Z', accept, { state });
  assert.ok(!b1.sections.done.some((x) => x.id === it.id));
});
test('briefing: checklist tasks split into Alliance and Progression; ticked ones are completed', () => {
  const b = brief('2027-01-04T09:00Z', accept, { checklist: { template: checklistTemplate, done: { 'main:greenhouse': true }, castleId: 'main' } });
  assert.ok(b.sections.alliance.some((x) => x.id === 'task:alliance-help'));
  assert.ok(b.sections.progress.some((x) => x.id === 'task:dragon'));
  assert.ok(b.sections.done.some((x) => x.id === 'task:greenhouse'));
});
test('time of day follows login times and bedtime', () => {
  const p = { ...DEFAULT_BRIEFING, logins: ['07:30', '18:00'], bedtime: '23:00' };
  assert.equal(dayPart(8 * 60, p), 'first'); assert.equal(dayPart(18 * 60 + 30, p), 'later');
  assert.equal(dayPart(21 * 60, p), 'evening'); assert.equal(dayPart(22 * 60 + 30, p), 'night'); assert.equal(dayPart(5 * 60, p), 'first');
  // Night-owl bedtime after midnight.
  const owl = { ...p, bedtime: '01:30' };
  assert.equal(dayPart(1 * 60, owl), 'night'); assert.equal(dayPart(23 * 60, owl), 'evening');
});
test('quiet hours past midnight', () => {
  const p = { ...DEFAULT_BRIEFING, quiet: { on: true, from: '22:00', to: '07:00' } };
  assert.ok(inQuiet(23 * 60, p)); assert.ok(inQuiet(3 * 60, p)); assert.ok(!inQuiet(7 * 60, p)); assert.ok(!inQuiet(12 * 60, p));
  assert.ok(!inQuiet(23 * 60, { ...p, quiet: { ...p.quiet, on: false } }));
});
test('sessions: fit the time, urgent first, no spending in saving mode', () => {
  const save = planSession(brief('2026-12-30T09:00Z', accept), 10);
  assert.ok(save.used <= 10); assert.ok(!save.picked.some((x) => x.spends));
  const spend = planSession(brief('2027-01-07T09:00Z', accept), 5);
  assert.ok(spend.used <= 5); assert.ok(spend.picked[0]?.section === 'today' || spend.picked[0]?.section === 'urgent');
  const lots = planSession(brief('2027-01-07T09:00Z', accept), 600);
  assert.equal(lots.left.length, 0);
  const tight = planSession(brief('2027-01-07T09:00Z', accept, { durations: { 'essence-trick': 30 } }), 1);
  assert.ok(tight.used <= 1);
});
test('Today\'s Focus: theme of a free-only event becomes a free-rewards note; expiry stays', () => {
  const v = view('2026-12-30T09:00Z', accept);
  const focus = [
    { id: 'theme:arms-race:3', title: 'Arms Race D3 · Gear', why: 'x', priority: 2 as const, boundary: 0, ref: { kind: 'event' as const, id: 'arms-race', name: 'Arms Race' }, action: { label: 'Open', href: '/event/arms-race' }, source: 'x', confidence: 'community' as const },
    { id: 'cur:x', title: 'Spend before it expires', why: 'x', priority: 1 as const, boundary: 0, ref: { kind: 'event' as const, id: 'arms-race', name: 'Arms Race' }, action: { label: 'Open', href: '/' }, source: 'x', confidence: 'community' as const },
  ];
  const out = applyStrategyToFocus(focus as never, v);
  assert.match(out.find((x) => x.id === 'theme:arms-race:3')!.title, /free rewards only/);
  assert.equal(out.find((x) => x.id === 'cur:x')!.priority, 1);
});
test('automation: one entry per template, unknown templates ignored, switching off spend-on-start', () => {
  let list = toggleRule([], 'spend-on-start', false);
  list = toggleRule(list, 'spend-on-start', false); list = toggleRule(list, 'nope', true);
  assert.equal(list.length, 1); assert.equal(rulesFor({ automations: list }).length, TEMPLATES.length);
  const v = view('2027-01-05T09:00Z', S({ ...accept, automations: list }));
  assert.equal(v.mode, 'custom');
  const noPrep = view('2027-01-03T12:00Z', S({ ...accept, automations: toggleRule([], 'prep-day-before', false) }));
  assert.equal(noPrep.mode, 'saving');
});
test('notifications: off by default, respect quiet hours and the daily limit', () => {
  assert.equal(planStrategy(accept, anchors, events, D('2026-12-28T09:00Z')).length, 0);
  const on = S({ ...accept, briefing: { ...DEFAULT_BRIEFING, notify: { ...DEFAULT_BRIEFING.notify, briefing: true, mode: true, upcoming: true, scoring: true, tomorrow: true, evening: true }, maxPerDay: 2, quiet: { on: true, from: '23:00', to: '07:00' } } });
  const plan = planStrategy(on, anchors, events, D('2026-12-28T09:00Z'));
  assert.ok(plan.length > 0); assert.ok(plan.every((x) => x.id.startsWith('strat:')));
  const perDay = new Map<string, number>();
  for (const p of plan) { const t = (p.trigger as { at: number }).at; const d = new Date(t); const k = d.toDateString(); perDay.set(k, (perDay.get(k) ?? 0) + 1); assert.ok(!inQuiet(d.getHours() * 60 + d.getMinutes(), on.briefing), `${p.id} in quiet hours`); }
  assert.ok([...perDay.values()].every((c) => c <= 2));
  assert.ok(plan.some((p) => p.title === 'Spending mode'), 'mode change when Ace Lord starts');
  assert.equal(new Set(plan.map((p) => p.id)).size, plan.length);
  const st = { ...anchors, alarms: {}, alarmLeadMinutes: 10, allianceTimes: {}, reminders: [], strategy: on };
  assert.ok(planAll(events, st, D('2026-12-28T09:00Z')).some((p) => p.id.startsWith('strat:')));
  assert.ok(!planAll(events, { ...st, strategy: null }, D('2026-12-28T09:00Z')).some((p) => p.id.startsWith('strat:')));
});
test('backup: strategy survives a round trip; bad values are cleaned', () => {
  const s = S({ ...accept, itemRules: { omni5: { kind: 'day', day: 'AL1' } }, targets: { AL4: 600000 }, overrides: [{ id: 'o', mode: 'protected', until: 2e12, end: 'reset', set: 1 }] });
  const raw = { app: 'frozen-codex', schema: 1, profile: { strategy: s, briefingState: { a: { s: 'done', exp: 2e12 } }, troopFocus: 'Cavalry', bagInventory: { omni5: 3 }, checklist: { dateKey: '', done: {} }, castles: [{ id: 'main', name: 'Main', kind: 'main' }], favouriteEvents: [] } };
  const r = validateBackup<Record<string, unknown>>(JSON.parse(JSON.stringify(raw)), []);
  assert.deepEqual(r.data.strategy, normaliseStrategy(s));
  const bad = JSON.parse(JSON.stringify(raw));
  bad.profile.strategy.preset = 'win-everything'; bad.profile.strategy.targets = { XX9: 5, AL2: 10 }; bad.profile.strategy.briefing.bedtime = '25:99'; bad.profile.strategy.itemRules.x = { kind: 'spend-it-all' };
  const r2 = validateBackup<Record<string, unknown>>(bad, []);
  const st = r2.data.strategy as StrategySettings;
  assert.equal(st.preset, 'both'); assert.deepEqual(st.targets, { AL2: 10 }); assert.equal(st.briefing.bedtime, DEFAULT_BRIEFING.bedtime); assert.ok(!st.itemRules.x);
  assert.ok(r2.warnings.length >= 3);
});
test('older saves without strategy fields get safe defaults', () => {
  const s = normaliseStrategy({ configured: true, preset: 'ace-lord' } as never);
  assert.equal(s.briefing.maxPerDay, DEFAULT_BRIEFING.maxPerDay); assert.deepEqual(s.reserves, {}); assert.equal(normaliseStrategy(undefined).configured, false);
});
test('profiles: two profiles with different strategies get different advice from the same data', () => {
  const a = view('2027-01-07T09:00Z', accept), b = view('2027-01-07T09:00Z', S({ preset: 'save-all' }));
  assert.equal(a.mode, 'spending'); assert.equal(b.mode, 'protected');
});
test('derived data is never stored: evaluateStrategy is pure and repeatable', () => {
  const x = JSON.stringify(view('2027-01-07T09:00Z', accept).items.map((i) => [i.item.id, i.verdict, i.recommend]));
  const y = JSON.stringify(view('2027-01-07T09:00Z', accept).items.map((i) => [i.item.id, i.verdict, i.recommend]));
  assert.equal(x, y);
});

/* ------------------------------------------------------------------ simpler Personal Strategy */
import { applyMilestones } from '../src/lib/strategy/engine';
import { groupNames } from '../src/lib/strategy/briefing';
import { categorySummary, dayState, headline, itemRulesIn, overallState, planSummary, protectedItems, protectRule, recommended, setCategoryProtection, tabFor } from '../src/lib/strategy/summary';
import { readiness as ready2 } from '../src/lib/strategy/readiness';

test('milestones: no target gives no amount; a target gives just enough, best points first', () => {
  const none = view('2027-01-04T09:00Z', S({ preset: 'milestones' }));
  assert.ok(!none.items.some((x) => x.verdict === 'use' && !x.expiresAt), 'no firm amounts without a target');
  assert.ok(none.items.some((x) => x.verdict === 'check' && /set a points target/.test(x.reason)));
  // AL1: omni5 30,000 each (40 owned), bond5 18,750 each. Target 100,000 → 4 omni5, nothing else.
  const t = view('2027-01-04T09:00Z', S({ preset: 'milestones', targets: { AL1: 100000 } }));
  const o = t.items.find((x) => x.item.id === 'omni5')!;
  assert.equal(o.verdict, 'use'); assert.equal(o.recommend, 4);
  assert.equal(t.items.find((x) => x.item.id === 'bond5')!.verdict, 'save');
  // Unknown quantity: no made-up number.
  const u = view('2027-01-04T09:00Z', S({ preset: 'milestones', targets: { AL1: 100000 } }), { bond5: 2 });
  assert.ok(u.items.filter((x) => x.verdict === 'use').every((x) => x.recommend !== null));
  assert.ok(u.items.some((x) => x.verdict === 'check' && /Enter how many/.test(x.reason)));
  assert.equal(applyMilestones([], S({ preset: 'both' }), 'AL1').length, 0);
});
test('headline and next priority read like the plan', () => {
  assert.equal(headline(view('2026-12-30T09:00Z', accept)), 'Saving for Ace Lord');
  assert.equal(headline(view('2027-01-03T12:00Z', accept)), 'Preparing for Ace Lord');
  assert.equal(headline(view('2027-01-05T09:00Z', accept)), 'Spending in Ace Lord');
  assert.equal(headline(view('2027-01-05T09:00Z', S({ preset: 'save-all' }))), 'Saving everything');
});
test('protected count and category summaries', () => {
  const s = S({ preset: 'ace-lord', categoryRules: { shards: { kind: 'ace-lord' } }, itemRules: { bond5: { kind: 'never' } }, reserves: { omni5: { qty: 2, unit: 'count' } } });
  assert.equal(protectedItems(s).length, 5); // 4 shards + T5 bond gift
  assert.equal(categorySummary(s, 'shards'), '4 protected · 1 with an amount to keep');
  assert.equal(categorySummary(s, 'bond'), '1 never spent');
  assert.equal(categorySummary(s, 'speedups'), 'Following my strategy');
});
test('setup protection follows the play style and never overwrites silently', () => {
  assert.deepEqual(protectRule('ace-lord'), { kind: 'ace-lord' }); assert.deepEqual(protectRule('both'), { kind: 'protected' });
  const base = S({ preset: 'ace-lord' });
  const on = setCategoryProtection(base, 'speedups', true, 'ace-lord');
  assert.deepEqual(on.next!.categoryRules.speedups, { kind: 'ace-lord' });
  const custom = S({ categoryRules: { speedups: { kind: 'arms-race' } } });
  const ask = setCategoryProtection(custom, 'speedups', true, 'ace-lord');
  assert.equal(ask.next, null); assert.ok(ask.replaces);
  assert.deepEqual(setCategoryProtection(custom, 'speedups', true, 'ace-lord', true).next!.categoryRules.speedups, { kind: 'ace-lord' });
  // Turning off removes only a holding rule.
  assert.ok(!setCategoryProtection(on.next!, 'speedups', false, 'ace-lord').next!.categoryRules.speedups);
  const always = S({ categoryRules: { speedups: { kind: 'always' } } });
  assert.deepEqual(setCategoryProtection(always, 'speedups', false, 'ace-lord').next!.categoryRules.speedups, { kind: 'always' });
  assert.deepEqual(itemRulesIn(S({ itemRules: { omni5: { kind: 'never' } } }), 'shards').map((i) => i.id), ['omni5']);
});
test('recommended settings: keeps the chosen strategy, never replaces rules, invents nothing', () => {
  const fresh = S({ preset: 'ace-lord' });
  const r = recommended(fresh, { troop: 'Cavalry', cycleConfirmed: false, trackedItems: ['speedUniversal', 'omni5'], goals: 0 });
  assert.equal(r.patch.preset, undefined); assert.equal(r.patch.troop, undefined);
  assert.deepEqual(Object.keys(r.patch.categoryRules!).sort(), ['shards', 'speedups']);
  assert.ok(r.lines.some((l) => /Cavalry/.test(l))); assert.ok(r.lines.some((l) => /isn't confirmed/.test(l)));
  const withRules = S({ preset: 'ace-lord', itemRules: { omni5: { kind: 'never' } }, reserves: { speedUniversal: { qty: 7, unit: 'days' } } });
  const r2 = recommended(withRules, { troop: 'All', cycleConfirmed: true, trackedItems: ['omni5'], goals: 0 });
  assert.equal(r2.patch.categoryRules, undefined); assert.equal(r2.patch.reserves, undefined);
  assert.ok(r2.lines.some((l) => /stay as they are/.test(l))); assert.ok(r2.lines.some((l) => /no preference/.test(l)));
  assert.equal(recommended(S({ preset: 'custom' }), { troop: 'All', cycleConfirmed: true, trackedItems: ['omni5'], goals: 0 }).patch.categoryRules, undefined);
  assert.equal(r.patch.briefing!.notify.briefing, false, 'notifications stay off');
});
test('old tab links open the matching new section', () => {
  assert.deepEqual(tabFor('items'), { tab: 'plan', open: 'resources' }); assert.deepEqual(tabFor('readiness'), { tab: 'overview', open: 'readiness' });
  assert.deepEqual(tabFor('rules'), { tab: 'settings', open: 'automatic' }); assert.deepEqual(tabFor('briefing'), { tab: 'settings', open: 'briefing' });
  assert.equal(tabFor('strategy').tab, 'plan'); assert.equal(tabFor(undefined).tab, 'overview'); assert.equal(tabFor('nonsense').tab, 'overview');
});
test('readiness labels only when the data supports them', () => {
  const s = S({ ...accept, targets: { AL4: 600000, AL1: 100000 } });
  const r = ready2(s, { speedUniversal: 20160, speedTrain: 30000, omni5: 1 }, 'AL');
  const d4 = r.days.find((d) => d.key === 'AL4')!, d1 = r.days.find((d) => d.key === 'AL1')!;
  assert.equal(dayState(d4), 'ready');
  assert.equal(dayState(d1), 'unknown', 'other AL1 items not entered');
  assert.equal(overallState(r).state, 'unknown');
  assert.equal(overallState(ready2(S(accept), whale, 'AL')).days, 0, 'no targets, no label');
  const half = ready2(S({ targets: { AL4: 600000 } }), { speedUniversal: 20000, speedTrain: 0 }, 'AL');
  assert.equal(dayState(half.days.find((d) => d.key === 'AL4')!), 'partial');
});
test('summary: saving mode has nothing to use; save list names categories', () => {
  const v = view('2026-12-30T09:00Z', accept);
  const sm = planSummary(v);
  assert.equal(sm.use, null); assert.match(sm.save ?? '', /Speedups|Hero shards/);
  const sp = planSummary(view('2027-01-07T09:00Z', accept));
  assert.match(sp.use ?? '', /Speedups/);
});
test('briefing detail level: old saves default to standard and survive backup', () => {
  const old = JSON.parse(JSON.stringify(accept)); delete old.briefing.detail;
  assert.equal(normaliseStrategy(old).briefing.detail, 'standard');
  const r = validateBackup<Record<string, unknown>>({ app: 'frozen-codex', schema: 1, profile: { strategy: old, troopFocus: 'Cavalry', bagInventory: {}, castles: [], checklist: { dateKey: '', done: {} }, favouriteEvents: [] } }, []);
  assert.equal((r.data.strategy as StrategySettings).briefing.detail, 'standard');
  assert.deepEqual((r.data.strategy as StrategySettings).reserves, accept.reserves, 'reserves untouched');
  const d = S({ ...accept, briefing: { ...DEFAULT_BRIEFING, detail: 'compact' } });
  const r2 = validateBackup<Record<string, unknown>>({ app: 'frozen-codex', schema: 1, profile: { strategy: d, troopFocus: 'Cavalry', bagInventory: {}, castles: [], checklist: { dateKey: '', done: {} }, favouriteEvents: [] } }, []);
  assert.equal((r2.data.strategy as StrategySettings).briefing.detail, 'compact');
});
test('hero shards read simply and are grouped in save lines', () => {
  const v = view('2026-12-30T09:00Z', accept);
  const shards = v.items.filter((x) => x.item.category === 'shards');
  assert.deepEqual(shards.map((x) => x.item.name), ['5★ Hero Shards', '4★ Hero Shards', '3★ Hero Shards', '2★ Hero Shards']);
  assert.match(shards[0]!.item.note ?? '', /regular 5★ hero cards.*Mythic and Ace hero cards give no points/);
  assert.equal(groupNames(shards), 'Hero shards (5★, 4★, 3★, 2★)');
  const save = v.items.filter((x) => x.verdict === 'save');
  assert.ok(!/Omni/.test(groupNames(save)));
});

// ---- Audit regressions ----
test('phases: Arms Race days without a recorded list show none (never the generic placeholder); Ace Lord Day 2 keeps only what was confirmed', () => {
  for (const d of ['AR2', 'AR3', 'AR4', 'AR5', 'AR6'] as const) assert.equal(phasesFor(d).length, 0, `${d} has no recorded phase list`);
  assert.equal(phasesFor('AR1').length, 10);
  const al1 = phasesFor('AL1'); const al2 = phasesFor('AL2');
  assert.deepEqual(al2.map((p) => p.points), al1.map((p) => p.points), 'Day 2 uses the same thresholds as Day 1');
  assert.ok(al2.every((p) => !/Food|Wood|Diamond|Stone|Iron|Healing/.test(p.reward)), 'no Day 1 rewards are shown for Day 2');
  assert.ok(al2.slice(0, 4).every((p) => /^6x 60m Speedup/.test(p.reward)), 'phases 1-4 are the confirmed 6 speedups');
});
test('notifications: an unconfirmed event week sends no week-based strategy notifications', () => {
  const on = S({ ...accept, briefing: { ...DEFAULT_BRIEFING, notify: { ...DEFAULT_BRIEFING.notify, briefing: true, mode: true, upcoming: true, scoring: true, tomorrow: true, evening: false }, maxPerDay: 3, quiet: { on: false, from: '23:00', to: '07:00' } } });
  const sure = planStrategy(on, { ...anchors, cycleConfirmed: true }, events, D('2026-12-28T09:00Z'));
  assert.ok(sure.some((p) => p.title === 'Spending mode'), 'confirmed: the mode change is announced');
  const unsure = planStrategy(on, { ...anchors, cycleConfirmed: false }, events, D('2026-12-28T09:00Z'));
  assert.ok(unsure.length > 0 && unsure.some((p) => p.id.startsWith('strat:brief:')), 'the daily briefing reminder is still sent');
  assert.ok(!unsure.some((p) => /Spending mode|Saving mode|starts in 24 hours|^Now:|^Tomorrow:/.test(p.title)), 'no mode, start, scoring-day or tomorrow notice for a predicted week');
  assert.ok(unsure.filter((p) => p.id.startsWith('strat:brief:')).every((p) => p.title === 'Your briefing' && !/Keep your items/.test(p.body)));
});
test('briefing: an expiring event item is not repeated as Today\'s Focus', () => {
  const inv = { 'cur:divination-crystals': 500 };
  const focus = [{ id: 'expire:divination-crystals:1', priority: 1, title: 'Spend your Divination Crystals', why: 'Any left when Feast of Destiny ends is lost.', deadline: 0, boundary: 0, source: 'x', confidence: 'community', action: { label: 'Open event', href: '/event/feast-of-destiny' } }];
  const when = '2026-12-30T09:00Z';
  const v = evaluateStrategy({ now: D(when), anchors, cycleConfirmed: true, events, settings: accept, troopFocus: 'Cavalry', inventory: inv, liveEnds: [{ eventId: 'feast-of-destiny', end: D(when).getTime() + 86_400_000 }] });
  const mk = (f: unknown) => buildBriefing({ view: v, now: D(when), localMinutes: 9 * 60, prefs: normaliseStrategy(accept).briefing, state: {}, checklist: { template: checklistTemplate, done: {}, castleId: 'main' }, focus: f as never, troopFocus: 'Cavalry', durations: {} });
  assert.equal(mk([]).sections.urgent.filter((i) => /Divination Crystals/.test(i.title)).length, 1, 'the strategy line is there without a focus item');
  const urgent = mk(focus).sections.urgent;
  assert.equal(urgent.filter((i) => /Divination Crystals/.test(i.title)).length, 1, 'with the matching Today\'s Focus item there is still only one line');
  assert.ok(urgent.some((i) => i.id === 'exp:cur:divination-crystals'), 'and it is the strategy line');
});

console.log(`strategy: ${sc.length} scenarios (${invariants} item checks) and ${n} tests passed`);

