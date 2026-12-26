/**
 * The Royal Armoury: equipment structure, calculations (checked against the original planner's formula),
 * unknown vs zero handling, inventory and affordability, plans, profiles, backups, sync and scanner links.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ascendCosts, gearSlots, upgradeTable } from '../src/data/seed/progression';
import { PIECES, RUNE_NAMES, SLOTS, TOTEM_TROOP, forTroop, pickFocus, pieceKey } from '../src/lib/equipFocus';
import { SCAN_STEPS, risky } from '../src/lib/equipScan';
import {
  ALL_PIECES, KINDS, MATERIALS, PIECE_BY_KEY, EMPTY_PLANS, affordability, bulkLevels, categoryGoal, categorySummary, cleanTargets, compareInventory, createPlan, dataTop,
  deletePlan, duplicatePlan, funding, legacyGapCost, levelStep, materialId, overview, pathCost, pieceState, piecesOf, planProgress, recommendations, scopeNeed, setActivePlan,
  setInv, starStep, targetFor, updatePlan, activePlan, type ArmouryInventory, type ArmouryPlans, type PlayerEquip,
} from '../src/lib/armoury';
import { DEVICE_KEYS, PROFILE_KEYS, defaultState, useAppStore } from '../src/store/useAppStore';
import { validateBackup } from '../src/lib/backupSchema';
import { joinUnits, splitUnits } from '../src/lib/syncCore';

const mem = new Map<string, string>();
(globalThis as { window?: unknown }).window ??= { localStorage: { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v), removeItem: (k: string) => void mem.delete(k), clear: () => mem.clear(), key: (i: number) => [...mem.keys()][i] ?? null, get length() { return mem.size; } } };

let n = 0;
const t = (name: string, f: () => void) => { f(); n++; console.log(`ok ${name}`); };
const K = (kind: string, group: string, item: string) => pieceKey(kind, group, item);

// ---------------------------------------------------------------- structure
t('57 pieces: 6 gear, 24 runes, 15 totems, 12 holystones, built from PIECES', () => {
  assert.equal(piecesOf('gear').length, 6); assert.equal(piecesOf('rune').length, 24); assert.equal(piecesOf('totem').length, 15); assert.equal(piecesOf('holystone').length, 12);
  assert.equal(ALL_PIECES.length, KINDS.reduce((s, k) => s + PIECES[k]!.reduce((a, g) => a + g.items.length, 0), 0));
  assert.equal(new Set(ALL_PIECES.map((p) => p.key)).size, 57, 'keys unique');
});
t('piece keys are exactly the existing storage keys', () => {
  const existing = KINDS.flatMap((k) => PIECES[k]!.flatMap((g) => g.items.map((i) => pieceKey(k, g.group, i))));
  assert.deepEqual(ALL_PIECES.map((p) => p.key), existing);
  assert.ok(PIECE_BY_KEY['gear.Gear.Weapon'] && PIECE_BY_KEY['rune.Set 6.4'] && PIECE_BY_KEY['totem.Set V.Wolf'] && PIECE_BY_KEY['holystone.Set IV.Life']);
});
t('troop associations follow the existing data', () => {
  for (const [i, s] of SLOTS.entries()) { const p = PIECE_BY_KEY[`gear.Gear.${s}`]!; assert.equal(p.attack, gearSlots[i]!.attack); assert.equal(p.defense, gearSlots[i]!.defense); }
  for (const [a, tr] of Object.entries(TOTEM_TROOP)) assert.deepEqual(PIECE_BY_KEY[`totem.Set I.${a}`]!.troops, [tr]);
  assert.deepEqual(PIECE_BY_KEY['rune.Set 1.4']!.troops, [], 'Troop rune helps every type');
  assert.equal(RUNE_NAMES[3], 'Troop');
  for (const p of piecesOf('holystone')) assert.deepEqual(p.troops, [], 'holystones are never restricted to a troop');
  for (const p of ALL_PIECES) for (const f of ['All', 'Infantry', 'Archer', 'Cavalry'] as const) assert.equal(forTroop(p.kind, p.item, f), f === 'All' || !p.troops.length || p.troops.includes(f));
});

// ---------------------------------------------------------------- calculations
t('category totals equal the original planner formula for supported inputs (rows with a cost)', () => {
  for (const kind of KINDS) {
    const rows = upgradeTable(kind);
    for (const [from, goal] of [[1, 10], [5, 20], [12, 30], [20, 40], [1, 40]] as const) {
      const p = piecesOf(kind)[0]!;
      const legacy = legacyGapCost(rows, [from], goal);
      const mine = pathCost(p, from, goal).bill;
      const ess = Object.entries(mine).filter(([k]) => k.endsWith(':essence')).reduce((s, [, v]) => s + v, 0);
      assert.equal(ess, legacy.essence, `${kind} ${from}->${goal} essence`);
      assert.equal(mine[`${kind}:spinel`] ?? 0, legacy.spinel); assert.equal(mine[`${kind}:crystal`] ?? 0, legacy.crystal); assert.equal(mine[`${kind}:arcaneCore`] ?? 0, legacy.arcaneCore);
    }
  }
});
t('multi-piece scope equals the sum of pieces and never double counts', () => {
  const e: PlayerEquip = { levels: { 'gear.Gear.Weapon': 10, 'gear.Gear.Shield': 15, 'gear.Gear.Ring': 30 }, goals: { gear: 25 } };
  const keys = ['gear.Gear.Weapon', 'gear.Gear.Shield', 'gear.Gear.Ring', 'gear.Gear.Weapon'];
  const s = scopeNeed(keys, e);
  const legacy = legacyGapCost(upgradeTable('gear'), [10, 15, 30], 30 >= 25 ? categoryGoal('gear', e) : 25);
  assert.equal(categoryGoal('gear', e), 25);
  assert.equal(s.bill['gear:essence'], legacy.essence);
  assert.equal(s.pieces.length, 2, 'piece at/above target adds nothing; duplicate key counted once');
});
t('single level, cumulative and per-step costs agree', () => {
  const p = PIECE_BY_KEY['rune.Set 1.1']!;
  const path = pathCost(p, 14, 18);
  assert.deepEqual(path.levels.map((l) => l.level), [15, 16, 17, 18]);
  assert.equal(path.bill['rune:essence'], [15, 16, 17, 18].reduce((s, l) => s + upgradeTable('rune').find((r) => r.level === l)!.essence, 0));
  assert.equal(levelStep(p, 15).bill['rune:essence'], upgradeTable('rune').find((r) => r.level === 15)!.essence);
});
t('a 0-Essence placeholder row is unknown, not free; missing rows are unknown', () => {
  const p = PIECE_BY_KEY['gear.Gear.Weapon']!;
  const r1 = upgradeTable('gear').find((r) => r.level === 1)!;
  assert.equal(r1.essence, 0);
  assert.equal(levelStep(p, 1).known, false);
  assert.deepEqual(pathCost(p, 0, 2).unknownLevels, [1]);
  assert.equal(levelStep(p, dataTop('gear') + 1).known, false);
});
t('Troop runes use their own Essence; materials of different systems are never pooled', () => {
  assert.equal(materialId('rune', 'essence', '4'), 'troopRune:essence');
  assert.equal(materialId('rune', 'essence', '1'), 'rune:essence');
  const s = scopeNeed(['rune.Set 1.1', 'rune.Set 1.4', 'totem.Set I.Bear'], { levels: { 'rune.Set 1.1': 5, 'rune.Set 1.4': 5, 'totem.Set I.Bear': 5 }, goals: { rune: 10, totem: 10 } });
  assert.ok(s.bill['rune:essence']! > 0 && s.bill['troopRune:essence']! > 0 && s.bill['totem:essence']! > 0);
  assert.equal(new Set(MATERIALS.map((m) => m.id)).size, MATERIALS.length);
});
t('star promotion uses only recorded Ascend steps', () => {
  const g = PIECE_BY_KEY['gear.Gear.Helm']!;
  assert.deepEqual(starStep(g, 6).bill, { 'gear:spinel': 3000, 'gear:crystal': 250 });
  assert.equal(starStep(g, 5).known, ascendCosts.gear!.steps[5] !== undefined);
  const path = pathCost(g, 10, 10, 4, 7);
  assert.deepEqual(path.unknownStars, [4, 5, 6].filter((s) => !ascendCosts.gear!.steps[s]));
});
t('unknown pieces are never level 0; targets, exceeding and states', () => {
  const e: PlayerEquip = { levels: { 'totem.Set I.Bear': 20, 'totem.Set I.Eagle': 25 }, goals: { totem: 22 } };
  assert.equal(pieceState(PIECE_BY_KEY['totem.Set I.Wolf']!, e), 'unknown');
  assert.equal(pieceState(PIECE_BY_KEY['totem.Set I.Bear']!, e), 'below');
  assert.equal(pieceState(PIECE_BY_KEY['totem.Set I.Eagle']!, e), 'reached', 'exceeding counts as reached');
  const s = categorySummary('totem', e, 'All');
  assert.equal(s.entered, 2); assert.equal(s.meeting, 1); assert.equal(s.below, 1); assert.equal(s.levelsLeft, 2);
  const need = scopeNeed(piecesOf('totem').map((p) => p.key), e);
  assert.equal(need.untracked.length, 13);
  for (const v of Object.values(need.bill)) assert.ok(v >= 0, 'no negative costs');
  assert.deepEqual(scopeNeed([], e).bill, {}, 'empty list');
  const z: PlayerEquip = { levels: { 'totem.Set I.Bear': 0 } };
  assert.equal(pieceState(PIECE_BY_KEY['totem.Set I.Bear']!, z), 'below', 'a typed 0 is a real level');
});
t('levels are clamped to the recorded data, never beyond', () => {
  const r = bulkLevels({}, ['gear.Gear.Weapon'], () => 999);
  assert.equal(r.levels['gear.Gear.Weapon'], dataTop('gear'));
  assert.equal(cleanTargets({ 'gear.Gear.Weapon': { lv: 500, st: 99 }, 'nope.x.y': { lv: 1 } })['gear.Gear.Weapon']!.lv, dataTop('gear'));
  assert.equal(Object.keys(cleanTargets({ 'nope.x.y': { lv: 1 } })).length, 0, 'unknown pieces dropped');
});
t('recommendations reuse pickFocus and skip pieces without levels', () => {
  const e: PlayerEquip = { levels: { 'rune.Set 1.1': 9, 'rune.Set 2.1': 7, 'rune.Set 1.2': 1 }, stars: {} };
  const recs = recommendations(e, 'Infantry');
  const rune = recs.find((r) => r.kind === 'rune')!;
  assert.equal(rune.key, pickFocus('rune', e.levels, e.stars, 'Infantry').pick!.key);
  assert.equal(rune.key, 'rune.Set 2.1');
  assert.equal(recommendations(e, 'All').length, 0, 'no focus, no recommendation');
  assert.equal(recommendations({}, 'Cavalry').length, 0, 'nothing entered, nothing recommended');
});

// ---------------------------------------------------------------- inventory and affordability
t('missing and surplus; unknown inventory stays unknown; confirmed zero is zero', () => {
  const bill = { 'gear:essence': 1000, 'gear:spinel': 50 };
  const inv: ArmouryInventory = { 'gear:essence': { n: 400, t: 1 }, 'gear:spinel': { n: 0, t: 1 } };
  const rows = compareInventory(bill, inv);
  assert.equal(rows.find((r) => r.id === 'gear:essence')!.missing, 600);
  assert.equal(rows.find((r) => r.id === 'gear:spinel')!.missing, 50, 'zero is confirmed zero');
  assert.equal(compareInventory(bill, {}).every((r) => r.owned === undefined && r.missing === undefined), true);
  assert.equal(compareInventory({ 'gear:essence': 100 }, { 'gear:essence': { n: 250, t: 1 } })[0]!.surplus, 150);
  assert.equal(funding(compareInventory(bill, inv), 0), 'short');
  assert.equal(funding(compareInventory({ 'gear:essence': 10 }, { 'gear:essence': { n: 10, t: 1 } }), 0), 'funded');
  assert.equal(funding(compareInventory({ 'gear:essence': 10 }, { 'gear:essence': { n: 10, t: 1 } }), 1), 'incomplete', 'unknown cost blocks funded');
  assert.equal(funding(compareInventory({ 'gear:essence': 10, 'gear:spinel': 1 }, { 'gear:essence': { n: 10, t: 1 } }), 0), 'incomplete', 'unknown material blocks funded');
});
t('affordability walks real per-level costs and only spends inside the simulation', () => {
  const p = PIECE_BY_KEY['rune.Set 1.1']!;
  const c = (l: number) => upgradeTable('rune').find((r) => r.level === l)!.essence;
  const inv: ArmouryInventory = { 'rune:essence': { n: c(11) + c(12) + 1, t: 1 } };
  const before = JSON.stringify(inv);
  const a = affordability(p, { levels: { [p.key]: 10 }, goals: { rune: 20 } }, inv);
  assert.equal(a.status, 'ready'); assert.equal(a.reach, 12);
  assert.equal(JSON.stringify(inv), before, 'inventory untouched');
  assert.equal(affordability(p, { levels: { [p.key]: 10 }, goals: { rune: 20 } }, {}).status, 'inventory-incomplete');
  assert.equal(affordability(p, { levels: {}, goals: {} }, inv).status, 'unknown-level');
  const poor = affordability(p, { levels: { [p.key]: 10 }, goals: { rune: 20 } }, { 'rune:essence': { n: 0, t: 1 } });
  assert.equal(poor.status, 'missing'); assert.equal(poor.short['rune:essence'], c(11));
  const troop = PIECE_BY_KEY['rune.Set 1.4']!;
  assert.equal(affordability(troop, { levels: { [troop.key]: 10 }, goals: { rune: 20 } }, inv).status, 'inventory-incomplete', 'Rune Essence does not pay for Troop runes');
  assert.equal(affordability(PIECE_BY_KEY['gear.Gear.Weapon']!, { levels: { 'gear.Gear.Weapon': 0 } }, { 'gear:essence': { n: 1e9, t: 1 } }).status, 'cost-unknown');
});
t('inventory ops: set, confirmed zero, remove, clamp', () => {
  let s: ArmouryInventory = {};
  s = setInv('gear:essence', 0, 5)(s); assert.deepEqual(s['gear:essence'], { n: 0, t: 5 });
  s = setInv('gear:essence', -4, 6)(s); assert.equal(s['gear:essence']!.n, 0);
  s = setInv('gear:essence', undefined)(s); assert.equal(s['gear:essence'], undefined);
  s = setInv('bogus', 4)(s); assert.equal(Object.keys(s).length, 0);
});

// ---------------------------------------------------------------- plans
t('plans: create, rename, duplicate, archive, activate, delete; precedence over category goals', () => {
  let s: ArmouryPlans = EMPTY_PLANS;
  s = createPlan('  Cavalry   Development ', { 'gear.Gear.Weapon': { lv: 30 } }, 'a', 1)(s);
  assert.equal(s.plans[0]!.name, 'Cavalry Development');
  s = setActivePlan('a')(s); assert.equal(activePlan(s)!.id, 'a');
  const e: PlayerEquip = { levels: { 'gear.Gear.Weapon': 20, 'gear.Gear.Shield': 20 }, goals: { gear: 25 } };
  assert.equal(targetFor(PIECE_BY_KEY['gear.Gear.Weapon']!, e, activePlan(s)).lv, 30, 'plan wins for its pieces');
  assert.equal(targetFor(PIECE_BY_KEY['gear.Gear.Shield']!, e, activePlan(s)).lv, 25, 'others keep the category goal');
  assert.deepEqual(e.goals, { gear: 25 }, 'category goals unchanged');
  s = updatePlan('a', { name: 'Cav' }, 2)(s); assert.equal(s.plans[0]!.name, 'Cav');
  s = duplicatePlan('a', 'b', 3)(s); assert.equal(s.plans.length, 2); assert.equal(s.plans[1]!.name, 'Cav (copy)');
  s = updatePlan('a', { archived: true })(s); assert.equal(s.active, undefined, 'archiving the active plan deactivates it');
  s = deletePlan('b')(s); assert.equal(s.plans.length, 1);
  const pr = planProgress(createPlan('x', { 'gear.Gear.Weapon': { lv: 20 }, 'gear.Gear.Ring': { lv: 5 } }, 'x')(EMPTY_PLANS).plans[0]!, e);
  assert.deepEqual(pr, { total: 2, met: 1, unknown: 1, done: false });
});
t('plan requirements follow current levels: recording an upgrade shrinks the plan', () => {
  const plan = createPlan('p', { 'rune.Set 1.1': { lv: 20 } }, 'p')(EMPTY_PLANS).plans[0]!;
  const a = scopeNeed(Object.keys(plan.targets), { levels: { 'rune.Set 1.1': 10 } }, plan).bill['rune:essence']!;
  const b = scopeNeed(Object.keys(plan.targets), { levels: { 'rune.Set 1.1': 15 } }, plan).bill['rune:essence']!;
  assert.ok(b < a && b > 0);
});
t('bulk edit reports exactly what changes; fill-blanks leaves entered pieces', () => {
  const r = bulkLevels({ 'gear.Gear.Weapon': 5 }, piecesOf('gear').map((p) => p.key), (cur) => (cur === undefined ? 3 : cur));
  assert.equal(r.changed.length, 5); assert.equal(r.levels['gear.Gear.Weapon'], 5);
  const clear = bulkLevels(r.levels, ['gear.Gear.Ring'], () => undefined);
  assert.deepEqual(clear.changed, ['gear.Gear.Ring']); assert.equal(clear.levels['gear.Gear.Ring'], undefined);
});
t('overview counts entered pieces only', () => {
  assert.deepEqual(overview({ levels: { 'gear.Gear.Weapon': 0, 'x.y.z': 9 } }), { total: 57, entered: 1, completeness: 1 / 57 });
});

// ---------------------------------------------------------------- player data
t('plans and inventory belong to each profile; prefs to the device', () => {
  for (const k of ['armouryPlans', 'armouryInventory']) assert.ok((PROFILE_KEYS as readonly string[]).includes(k), k);
  assert.ok((DEVICE_KEYS as readonly string[]).includes('armouryPrefs'));
  assert.ok((PROFILE_KEYS as readonly string[]).includes('citadel') && (PROFILE_KEYS as readonly string[]).includes('troopFocus'), 'existing equipment keys still per profile');
});
t('profiles stay isolated (levels, plans, inventory)', () => {
  const st = useAppStore.getState();
  st.setCitadel({ pieceLevels: { 'gear.Gear.Weapon': 17 }, pieceStars: { 'gear.Gear.Weapon': 5 }, equipGoals: { gear: 22 } });
  st.updateArmouryPlans(createPlan('Main plan', { 'gear.Gear.Weapon': { lv: 25 } }, 'm'));
  st.updateArmouryInventory(setInv('gear:essence', 1234));
  const first = st.activeProfile;
  const second = useAppStore.getState().addProfile('Farm');
  useAppStore.getState().switchProfile(second);
  const s2 = useAppStore.getState();
  assert.equal(s2.citadel.pieceLevels?.['gear.Gear.Weapon'], undefined);
  assert.equal(s2.armouryPlans.plans.length, 0); assert.deepEqual(s2.armouryInventory, {});
  s2.updateArmouryInventory(setInv('gear:essence', 1));
  useAppStore.getState().switchProfile(first);
  const s1 = useAppStore.getState();
  assert.equal(s1.citadel.pieceLevels?.['gear.Gear.Weapon'], 17); assert.equal(s1.citadel.pieceStars?.['gear.Gear.Weapon'], 5); assert.equal(s1.citadel.equipGoals?.gear, 22);
  assert.equal(s1.armouryPlans.plans[0]!.name, 'Main plan'); assert.equal(s1.armouryInventory['gear:essence']!.n, 1234);
});
t('older backups restore unchanged; new armoury data round-trips and is cleaned', () => {
  const heroes = [{ id: 'khaos', rarity: 5 as const }];
  const citadel = { from: 20, to: 21, owned: {}, bonuses: { civilSpeedPct: 0, builderGearPct: 0, vipPct: 0, institutePct: 0, costReductionPct: 0 }, pieceLevels: { 'gear.Gear.Weapon': 18, 'rune.Set 1.4': 7 }, pieceStars: { 'gear.Gear.Weapon': 6 }, equipGoals: { gear: 25 } };
  const old = { app: 'frozen-codex', schema: 1, profile: { troopFocus: 'Cavalry', realm: { number: '1', ageWeeks: 3, server: '', lordName: '' }, castles: [{ id: 'main', name: 'Main', kind: 'main' }], claimedCodes: [], roster: {}, citadel } };
  const r = validateBackup<typeof defaultState>(old, heroes).data;
  assert.deepEqual(r.citadel!.pieceLevels, citadel.pieceLevels); assert.deepEqual(r.citadel!.pieceStars, citadel.pieceStars); assert.deepEqual(r.citadel!.equipGoals, citadel.equipGoals);
  assert.equal(r.troopFocus, 'Cavalry');
  assert.equal((r as Record<string, unknown>).armouryPlans, undefined, 'missing plans keep the default');
  const plans = createPlan('Rune Development', { 'rune.Set 1.1': { lv: 20, st: 6 } }, 'r')(EMPTY_PLANS);
  const withA = { ...old, profile: { ...old.profile, armouryPlans: { ...plans, active: 'r' }, armouryInventory: { 'rune:essence': { n: 50, t: 1 }, 'rune:spinel': { n: -5, t: 1 } }, armouryPrefs: { section: 'nope', view: 'quick', compact: false, relevantOnly: true, hideInventory: false } } };
  const r2 = validateBackup<typeof defaultState>(withA, heroes).data;
  assert.equal(r2.armouryPlans!.plans[0]!.targets['rune.Set 1.1']!.st, 6);
  assert.equal(r2.armouryPlans!.active, 'r');
  assert.equal(r2.armouryInventory!['rune:essence']!.n, 50);
  assert.equal(r2.armouryInventory!['rune:spinel']!.n, 0, 'negative clamped');
});
t('device linking carries plans and inventory with the profile, not the prefs', () => {
  const plans = createPlan('p', { 'gear.Gear.Ring': { lv: 10 } }, 'p')(EMPTY_PLANS);
  const units = splitUnits({ armouryPlans: plans, armouryInventory: { 'gear:essence': { n: 3, t: 1 } }, armouryPrefs: { section: 'gear' } }, PROFILE_KEYS);
  assert.ok('armouryPlans' in units && 'armouryInventory/gear:essence' in units && !('armouryPrefs' in units));
  assert.deepEqual((joinUnits(units, PROFILE_KEYS) as { armouryPlans: ArmouryPlans }).armouryPlans, plans);
});

// ---------------------------------------------------------------- scanner still wired up
t('scanner steps still map onto the same piece keys and keep confirmed values', () => {
  for (const s of SCAN_STEPS) assert.ok(PIECES[s.kind]!.some((g) => g.group === s.group), s.id);
  assert.equal(new Set(SCAN_STEPS.map((s) => s.kind)).size, 4);
  const skip = risky([18, null, 3], [true, false, false], [18, 20, 25]);
  assert.ok(Array.isArray(skip));
  const src = readFileSync(join(__dirname, '..', 'app/tools/scan-equipment.tsx'), 'utf8');
  assert.match(src, /useLocalSearchParams<\{ kind\?: string \}>/, 'scanner opens on the requested category');
  assert.match(src, /armoury=\$\{startKind \?\? 'overview'\}/, 'scanner returns to the Armoury');
});

console.log(`\n${n} armoury tests passed`);
