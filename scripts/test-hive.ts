/** Hive auto layout: 20 areas round the map (forest sides, corners, open ground) and the rules every layout must keep. */
import assert from 'node:assert/strict';
import { autoLayout, newHive, tileOf, inForest, inLandform, outpostAreas, gateRing, MAX_OUTPOSTS, type Hive, canPlace, addTerrain, toggleTerrainTile, terrainAt, exportCode, importCode, migrateHive, undoHive, parseMembers, namesOverLimit, MAX_LIST_NAMES } from '../src/lib/hive';

let n = 0; const t = (name: string, f: () => void) => { f(); n++; console.log(`ok ${name}`); };
const w0 = newHive('f'); const hall = tileOf(w0, 267, 533); const hc = Math.round(hall.col), hr = Math.round(hall.row);
const S = 45;
const key = (c: number, r: number) => c * 1000 + r;
const box = (dc: number, dr: number) => ({ col0: hc + dc, row0: hr + dr, col1: hc + dc + S, row1: hr + dr + S });
const withMembers = (k: number): Hive => ({ ...w0, members: Array.from({ length: k }, (_, i) => `P${i + 1}`) });

t('a plan code still imports with text around it, and oversized codes are refused', () => {
  const h = { ...newHive('a'), name: 'Hi {there} "x"', members: ['A}b'] };
  const back = importCode(`Here you go: ${exportCode(h)}\nSent from my phone {ok}`, 'b');
  assert.equal(back.name, h.name); assert.deepEqual(back.members, h.members);
  assert.throws(() => importCode('FCHIVE2:{"n":"x"', 'b'), /incomplete/);
  assert.throws(() => importCode('FCHIVE2:' + 'x'.repeat(300_000), 'b'), /too big/);
  assert.throws(() => importCode(`FCHIVE2:{"p":[${Array(3000).fill('["m",1,1]').join(',')}]}`, 'b'), /too many/);
});

function rules(h: Hive, want: number) {
  const P = h.pieces; const g = new Set<number>();
  for (const a of outpostAreas(h)) for (let c = a.col0; c <= a.col1; c++) for (let r = a.row0; r <= a.row1; r++) g.add(key(c, r));
  const inG = (p: { col: number; row: number; size: number }) => { for (let c = 0; c < p.size; c++) for (let r = 0; r < p.size; r++) if (!g.has(key(p.col + c, p.row + r))) return false; return true; };
  const half = (p: { col: number; row: number; size: number }) => { let n = 0; for (let c = 0; c < p.size; c++) for (let r = 0; r < p.size; r++) if (g.has(key(p.col + c, p.row + r))) n++; return n * 2 >= p.size * p.size; };
  const ops = P.filter((p) => p.kind === 'outpost'); const gate = P.find((p) => p.kind === 'gate'); const fort = P.find((p) => p.kind === 'fort');
  const touch = (a: typeof P[number], b: typeof P[number]) => a.col <= b.col + b.size && b.col <= a.col + a.size && a.row <= b.row + b.size && b.row <= a.row + a.size;
  return {
    castles: P.filter((p) => p.kind === 'member').length === want,
    gateAndFort: !!gate && !!fort,
    fortNotTouchingGate: !!gate && !!fort && !touch(gate, fort),
    noOutpostBesideGate: !!gate && ops.every((o) => !touch(o, gate)),
    // Buildings wholly inside green; a castle at least half inside (allowed when space is tight).
    allInGreen: P.filter((p) => !['gate', 'fort', 'outpost', 'blocked'].includes(p.kind)).every((p) => (p.kind === 'member' ? half(p) : inG(p))),
    nothingInForest: P.every((p) => !inForest(h, p.col, p.row, p.size)),
    outpostsApart: ops.every((p, a) => ops.every((q, b) => b <= a || Math.max(Math.abs(p.col - q.col), Math.abs(p.row - q.row)) > 2)),
    outpostLimit: ops.length <= MAX_OUTPOSTS,
    // In the game an outpost can only be built inside green: the Fort's first, then green from outposts already built.
    outpostsBuiltInsideGreen: (() => {
      const gr = new Set<number>(); const addA = (pcs: typeof P) => { for (const a of outpostAreas({ ...h, pieces: pcs })) for (let c = a.col0; c <= a.col1; c++) for (let r = a.row0; r <= a.row1; r++) gr.add(key(c, r)); };
      addA(P.filter((p) => p.kind === 'fort')); const left = [...ops];
      const inGr = (p: typeof P[number]) => [0, 1].every((i) => [0, 1].every((j) => gr.has(key(p.col + i, p.row + j))));
      for (let grew = true; grew; ) { grew = false; for (let i = 0; i < left.length; i++) if (inGr(left[i]!)) { addA([left[i]!]); left.splice(i--, 1); grew = true; } }
      return left.length === 0;
    })(),
  };
}

const cases: [string, number, number, number][] = [
  ['forest north', -20, -15 - S, 90], ['forest south', -20, 15, 90], ['forest west', -15 - S, -20, 75], ['forest east', 15, -20, 60],
  ['forest north-west', -25 - S, -25 - S, 50], ['forest north-east', 25, -25 - S, 40], ['forest south-west', -25 - S, 25, 30], ['forest south-east', 25, 25, 20],
  ['open far north', -20, -150, 100], ['open far south', -20, 105, 90], ['open far west', -150, -20, 80], ['open far east', 105, -20, 70],
  ['open north-west', -140, -140, 65], ['open north-east', 95, -140, 55], ['open south-west', -140, 95, 45], ['open south-east', 95, 95, 35],
  ['mid north', 30, -100, 25], ['mid west', -100, 40, 15], ['mid east', 60, 40, 95], ['mid south', -60, 60, 10],
];
let slowest = 0;
for (const [name, dc, dr, k] of cases) t(`${name}, ${k} members`, () => {
  const t0 = Date.now(); const lay = autoLayout(withMembers(k), box(dc, dr), 'all'); slowest = Math.max(slowest, Date.now() - t0);
  assert.ok(lay.ok);
  const bad = Object.entries(rules(lay.hive, k)).filter(([, v]) => !v).map(([r]) => r);
  assert.deepEqual(bad, [], `${name}: ${bad.join(', ')}`);
});

// Squeezed against the Hall of Might the planner falls back to a simpler layout. It may leave castles outside green
// there (and says so), but every outpost it draws must be one the game lets you build: inside green, kept apart, at most 5.
// Two castles deep all round the gate: nothing but castles within 4 tiles of it (up to 90 members).
for (const [name, dc, dr, k] of [['forest north', -20, -15 - S, 90], ['forest east', 15, -20, 60], ['open far west', -150, -20, 30], ['mid south', -60, 60, 10]] as const) t(`${name}, ${k} members: two castles deep round the gate`, () => {
  const lay = autoLayout(withMembers(k), box(dc, dr), 'all'); const P = lay.hive.pieces; const g = P.find((p) => p.kind === 'gate')!;
  const inRing = P.filter((p) => p !== g && p.col + p.size > g.col - 4 && p.col < g.col + 7 && p.row + p.size > g.row - 4 && p.row < g.row + 7);
  assert.deepEqual(inRing.filter((p) => p.kind !== 'member').map((p) => p.kind), []);
});

for (const k of [10, 35, 50, 100]) t(`beside the Hall of Might, ${k} members: outposts only inside green`, () => {
  const lay = autoLayout(withMembers(k), box(-20, -20), 'all');
  const r = rules(lay.hive, k);
  assert.ok(r.outpostsBuiltInsideGreen && r.outpostsApart && r.outpostLimit, JSON.stringify(r));
});

// Strongest first: nobody further down the list sits in a ring closer to the gate, wherever the hive goes.
const ringsInOrder = (h: Hive, k: number) => {
  const g = h.pieces.find((p) => p.kind === 'gate')!; const ring = new Map(h.pieces.filter((p) => p.kind === 'member').map((p) => [p.name, gateRing(p, g)]));
  const list = Array.from({ length: k }, (_, i) => ring.get(`P${i + 1}`)!);
  assert.ok(list.every((r) => r !== undefined), 'every member is placed'); assert.deepEqual(list, [...list].sort((a, b) => a - b));
};
t('names go ring by ring outwards from the gate in every layout', () => {
  for (const [, dc, dr, k] of [...cases, ['beside the Hall', -20, -20, 50] as const]) ringsInOrder(autoLayout(withMembers(k), box(dc, dr), 'all').hive, k);
});
t('castles only: names go round the gate already there, and castles outside the area stay put', () => {
  const b = box(-20, -15 - S); const base = autoLayout(withMembers(60), b, 'buildings').hive;
  ringsInOrder(autoLayout(base, b, 'castles').hive, 60);
  const far = { id: 'far', kind: 'member' as const, col: b.col0 - 6, row: b.row0 - 6, size: 2, name: 'P1' };
  const lay = autoLayout({ ...base, pieces: [...base.pieces, far] }, b, 'castles').hive;
  assert.deepEqual(lay.pieces.find((p) => p.name === 'P1'), far);
  assert.equal(new Set(lay.pieces.map((p) => `${p.col},${p.row}`)).size, lay.pieces.length, 'no two pieces share a spot');
});

t('members setting overrides the list length', () => {
  const lay = autoLayout(withMembers(10), box(-20, -15 - S), 'all', 40);
  assert.equal(lay.hive.pieces.filter((p) => p.kind === 'member').length, 40);
});
t('no member list: a full set of numbered spots', () => {
  const lay = autoLayout(w0, box(-20, -15 - S), 'all');
  assert.equal(lay.hive.pieces.filter((p) => p.kind === 'member').length, 100);
});
t('tiles marked blocked are kept and never built on', () => {
  const b = box(-20, -15 - S); const bc = b.col0 + 20, br = b.row1 - 6;
  const h: Hive = { ...withMembers(60), pieces: [{ kind: 'blocked', col: bc, row: br, size: 1 }] };
  const lay = autoLayout(h, b, 'all');
  const P = lay.hive.pieces;
  assert.ok(P.some((p) => p.kind === 'blocked' && p.col === bc && p.row === br));
  const over = P.filter((p) => p.kind !== 'blocked' && bc >= p.col && bc < p.col + p.size && br >= p.row && br < p.row + p.size);
  assert.deepEqual(over.map((p) => p.kind), []);
});
// ---- Terrain: ground nobody can move to ----
const tbox = { col0: hc - 20, row0: hr - 15 - S, col1: hc - 20 + 6, row1: hr - 15 - S + 4 };
t('terrain blocks placing a piece on any of its tiles', () => {
  const h = addTerrain(w0, tbox, 'Mountain')!;
  assert.equal(canPlace(h, tbox.col0, tbox.row0, 1), false);
  assert.equal(canPlace(h, tbox.col0 - 1, tbox.row0 - 1, 2), false, 'a 2×2 overlapping one corner tile');
  assert.equal(canPlace(h, tbox.col0 - 2, tbox.row0 - 2, 2), true, 'open ground next to it');
});
t('tapping squares marks them and tapping again clears them, keeping the rest of a box', () => {
  let h = toggleTerrainTile(w0, tbox.col0, tbox.row0, 'Unavailable')!;
  assert.equal(terrainAt(h, tbox.col0, tbox.row0)?.name, 'Unavailable');
  h = toggleTerrainTile(h, tbox.col0, tbox.row0, 'Unavailable')!;
  assert.equal(terrainAt(h, tbox.col0, tbox.row0), null);
  assert.equal(h.terrain, undefined, 'no empty list left behind');
  // Clear the middle of a 6×4 box: every other square stays terrain, under the same name.
  h = addTerrain(w0, tbox, 'Water')!;
  const mc = tbox.col0 + 2, mr = tbox.row0 + 1;
  h = toggleTerrainTile(h, mc, mr, 'Unavailable')!;
  for (let c = tbox.col0; c < tbox.col1; c++) for (let r = tbox.row0; r < tbox.row1; r++) {
    const at = terrainAt(h, c, r);
    if (c === mc && r === mr) assert.equal(at, null); else assert.equal(at?.name, 'Water', `${c},${r}`);
  }
});
t('auto layout keeps clear of terrain', () => {
  const b = box(-20, -15 - S);
  const tb = { col0: b.col0 + 8, row0: b.row0 + 8, col1: b.col0 + 20, row1: b.row0 + 14 };
  const lay = autoLayout(addTerrain(withMembers(30), tb, 'Mountain')!, b, 'all');
  assert.ok(lay.ok);
  const over = lay.hive.pieces.filter((p) => p.col < tb.col1 && p.col + p.size > tb.col0 && p.row < tb.row1 && p.row + p.size > tb.row0);
  assert.deepEqual(over.map((p) => p.kind), []);
  assert.equal(lay.hive.terrain?.length, 1, 'terrain itself is kept');
});
t('narrow areas never put two pieces on one spot', () => {
  for (const [dc, dr, cw, ch] of [[21, -30, 20, 47], [-42, -47, 20, 47], [-42, -47, 47, 20], [-51, -26, 47, 47]] as const) {
    const h = autoLayout(withMembers(100), { col0: hc + dc, row0: hr + dr, col1: hc + dc + cw, row1: hr + dr + ch }, 'all').hive;
    assert.ok(h.pieces.every((p) => canPlace(h, p.col, p.row, p.size, p.id)), `${dc},${dr} ${cw}x${ch}`);
  }
});
t('100 members on the crowded ground north of the forest: at most 3 outside the green, and it says so', () => {
  const lay = autoLayout(withMembers(100), box(-20, -15 - S), 'all');
  const bad = Object.entries(rules(lay.hive, 100)).filter(([k, v]) => !v && k !== 'allInGreen').map(([k]) => k);
  assert.deepEqual(bad, []); assert.ok(lay.uncovered <= 3, String(lay.uncovered));
});
t('100 members on the crowded ground south of the forest: at most 3 castles outside the green, and it says so', () => {
  const lay = autoLayout(withMembers(100), box(-20, 15), 'all');
  const bad = Object.entries(rules(lay.hive, 100)).filter(([k, v]) => !v && k !== 'allInGreen').map(([k]) => k);
  assert.deepEqual(bad, []); assert.ok(lay.uncovered <= 3, String(lay.uncovered));
  assert.equal(!rules(lay.hive, 100).allInGreen, !!(lay.buildingsOut || lay.uncovered), 'says when buildings are outside');
});
t('a layout between the two lakes keeps every castle in the green', () => {
  const w = { ...newHive('w'), members: Array.from({ length: 100 }, (_, i) => `P${i}`) };
  const m = tileOf(w, 256, 489), c = Math.round(m.col), r = Math.round(m.row);
  const res = autoLayout(w, { col0: c - 25, row0: r - 25, col1: c + 20, row1: r + 20 }, 'all');
  assert.equal(res.hive.pieces.filter((p) => p.kind === 'member').length, 100);
  assert.equal(res.uncovered, 0);
  assert.ok(res.hive.pieces.every((p) => canPlace(res.hive, p.col, p.row, p.size, p.id)), 'no overlaps');
});

t('lakes and mountains: open where the game lets you teleport, blocked between, and layouts keep off them', () => {
  const at = (x: number, y: number) => { const p = tileOf(w0, x, y); return inLandform(w0, p.col, p.row, 1); };
  for (const [x, y] of [[240, 498], [239, 499], [238, 500], [237, 501], [245, 499], [246, 504], [245, 505], [244, 506], [243, 507],
    [268, 480], [269, 481], [270, 480], [271, 479], [272, 478], [273, 477], [274, 476], [275, 475], [274, 474], [272, 472], [271, 471], [269, 471], [268, 472], [267, 473], [266, 474], [265, 475], [265, 477],
    [279, 485], [278, 484], [277, 483], [278, 482], [280, 480], [282, 480], [283, 481], [284, 482], [285, 483], [284, 484], [282, 486], [280, 486], [281, 487],
    [306, 504], [307, 505], [311, 501], [306, 498], [307, 497], [309, 499], [305, 499], [304, 500], [303, 501], [304, 502],
    [307, 489], [309, 487], [311, 489], [312, 490], [313, 493], [312, 494], [311, 495], [306, 496], [305, 495], [304, 494],
    [308, 528], [309, 527], [310, 526], [312, 524], [310, 530], [313, 531], [314, 532], [315, 529], [317, 531], [318, 530], [319, 529], [316, 526], [313, 523], [315, 523], [320, 526],
    [310, 568], [309, 565], [308, 566], [310, 562], [312, 560], [315, 561], [316, 564], [317, 565], [318, 566], [315, 569], [314, 570], [311, 569], [317, 567],
    [283, 573], [284, 572], [285, 571], [287, 569], [286, 568], [285, 565], [282, 564], [281, 567], [280, 568], [279, 569], [279, 571], [280, 572], [281, 573],
    [292, 584], [293, 583], [294, 582], [295, 583], [296, 584], [297, 585], [298, 586], [297, 587], [295, 589], [294, 590], [292, 588], [291, 587], [290, 586], [291, 585],
    [290, 592], [291, 591], [294, 590], [296, 592], [297, 593], [296, 596], [295, 597], [294, 598], [293, 599], [292, 600], [291, 599], [290, 598], [289, 597], [288, 596],
    [232, 572], [233, 573], [233, 575], [232, 576], [231, 577], [228, 578], [226, 576], [225, 575], [225, 573], [226, 572], [227, 571], [228, 570], [230, 568], [231, 571],
    [248, 574], [249, 571], [251, 573], [252, 574], [253, 577], [252, 578], [251, 579], [248, 580], [246, 578], [245, 577],
    [211, 563], [212, 564], [213, 565], [216, 564], [217, 563], [220, 558], [218, 556], [216, 556], [215, 553], [212, 554], [210, 556], [208, 558], [209, 561], [210, 562],
    [196, 534], [197, 533], [198, 532], [199, 531], [199, 529], [197, 527], [194, 528], [192, 530], [191, 531], [192, 532], [193, 533], [193, 527], [193, 525], [194, 524], [195, 523], [196, 524]]) assert.equal(at(x!, y!), false, `${x}:${y} is open`);
  let wet = 0; for (let c = hc - 60; c < hc + 60; c++) for (let r = hr - 60; r < hr + 60; r++) if (inLandform(w0, c, r, 1)) wet++;
  assert.equal(wet, 222); for (const [x, y] of [[242, 502], [242, 498], [242, 506], [238, 502], [246, 502], [270, 472], [271, 473], [269, 479], [266, 476], [273, 475], [281, 481], [279, 483], [283, 483], [281, 485], [307, 499], [305, 501], [309, 501], [307, 503], [309, 489], [312, 492], [305, 493], [308, 496], [313, 525], [310, 528], [315, 527], [312, 530], [317, 527], [316, 528], [318, 528], [317, 529], [313, 563], [310, 566], [316, 566], [313, 569], [283, 567], [280, 570], [285, 569], [282, 572], [294, 584], [292, 586], [296, 586], [294, 588], [293, 591], [289, 595], [296, 594], [292, 598], [229, 571], [226, 574], [232, 574], [229, 577], [250, 574], [247, 577], [252, 576], [249, 579], [214, 556], [210, 560], [218, 560], [214, 564], [195, 529], [193, 531], [197, 531], [195, 533], [195, 525], [194, 526], [196, 526], [195, 527]]) assert.equal(at(x!, y!), true, `${x}:${y} is blocked`);
  const mid = tileOf(w0, 242, 502);
  assert.equal(canPlace(w0, mid.col, mid.row, 2), false);
  for (const [dc, dr, k] of [[-20 - S, -25, 100], [-50, -25, 60], [-20 - S, -5, 40], [-20 - S, -45, 100], [-50, -52, 100], [-45, -45, 60], [-41, -57, 80], [-18, -58, 60]] as const) {
    const h = autoLayout(withMembers(k), box(dc, dr), 'all').hive; const P = h.pieces;
    assert.ok(P.every((p) => !inLandform(h, p.col, p.row, p.size)), 'nothing on a lake or mountain');
    assert.equal(P.filter((p) => p.kind === 'member').length, k, 'everyone is placed'); ringsInOrder(h, k);
  }
  // A castle saved on the lake before the planner knew about it moves to the shore, and nothing is lost.
  const old = migrateHive(JSON.parse(JSON.stringify({ ...w0, pieces: [{ id: 'a', kind: 'member', col: mid.col, row: mid.row, size: 2, name: 'Wet' }] })));
  const p = old.pieces.find((x) => x.name === 'Wet')!; assert.ok(p && !inLandform(old, p.col, p.row, 2)); assert.equal(old.moved?.length, 1);
});
t('terrain travels in share codes and backups', () => {
  let h = addTerrain(w0, tbox, 'Mountain')!;
  h = toggleTerrainTile(h, tbox.col1 + 3, tbox.row0, 'Rocks')!;
  const back = importCode(exportCode(h), 'x');
  assert.equal(terrainAt(back, tbox.col0 + 1, tbox.row0 + 1)?.name, 'Mountain');
  assert.equal(terrainAt(back, tbox.col1 + 3, tbox.row0)?.name, 'Rocks');
  const restored = migrateHive(JSON.parse(JSON.stringify(h)));
  assert.equal(restored.terrain?.length, 2);
  assert.equal(terrainAt(restored, tbox.col0, tbox.row0)?.name, 'Mountain');
});
t('undo takes back one change and keeps what another tab or device changed since', () => {
  const p = (id: string, col: number, name = id) => ({ id, kind: 'member' as const, col, row: 0, size: 2, name });
  const h0 = { ...w0, pieces: [p('old', 0)] }, h1 = { ...h0, pieces: [...h0.pieces, p('ann', 4)] };
  assert.deepEqual(undoHive(h1, h0, h1).pieces, h0.pieces);
  const other = { ...h1, pieces: [...h1.pieces, p('bob', 8), p('eve', 12)] };
  assert.deepEqual(undoHive(other, h0, h1).pieces.map((x) => x.id), ['old', 'bob', 'eve']);
  const moved = { ...h0, pieces: [p('old', 20)] };
  assert.deepEqual(undoHive({ ...moved, pieces: [...moved.pieces, p('bob', 8)] }, h0, moved).pieces.map((x) => [x.id, x.col]), [['old', 0], ['bob', 8]]);
  const removed = { ...h0, pieces: [] };
  assert.deepEqual(undoHive({ ...removed, pieces: [p('bob', 8)] }, h0, removed).pieces.map((x) => x.id), ['bob', 'old']);
  assert.deepEqual(undoHive({ ...h1, pieces: [p('old', 0), p('ann', 30)] }, h0, h1).pieces.map((x) => [x.id, x.col]), [['old', 0], ['ann', 30]]);
});
t('a member list is cut at the limit and says how many names were left out', () => {
  const names = (k: number) => Array.from({ length: k }, (_, i) => `P${i + 1}`).join('\n');
  assert.equal(parseMembers(names(MAX_LIST_NAMES)).length, MAX_LIST_NAMES);
  assert.equal(namesOverLimit(names(MAX_LIST_NAMES)), 0);
  assert.equal(parseMembers(names(MAX_LIST_NAMES + 7)).length, MAX_LIST_NAMES);
  assert.equal(namesOverLimit(names(MAX_LIST_NAMES + 7)), 7);
  assert.equal(namesOverLimit(`${names(MAX_LIST_NAMES)}\np1\n P2 `), 0); // repeats are not extra names
});
console.log(`Hive: ${n} tests passed (slowest layout ${slowest} ms)`);
