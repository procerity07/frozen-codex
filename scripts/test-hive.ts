/** Hive auto layout: 20 areas round the map (forest sides, corners, open ground) and the rules every layout must keep. */
import assert from 'node:assert/strict';
import { autoLayout, newHive, tileOf, inForest, outpostAreas, MAX_OUTPOSTS, type Hive } from '../src/lib/hive';

let n = 0; const t = (name: string, f: () => void) => { f(); n++; console.log(`ok ${name}`); };
const w0 = newHive('f'); const hall = tileOf(w0, 267, 533); const hc = Math.round(hall.col), hr = Math.round(hall.row);
const S = 45;
const key = (c: number, r: number) => c * 1000 + r;
const box = (dc: number, dr: number) => ({ col0: hc + dc, row0: hr + dr, col1: hc + dc + S, row1: hr + dr + S });
const withMembers = (k: number): Hive => ({ ...w0, members: Array.from({ length: k }, (_, i) => `P${i + 1}`) });

function rules(h: Hive, want: number) {
  const P = h.pieces; const g = new Set<number>();
  for (const a of outpostAreas(h)) for (let c = a.col0; c <= a.col1; c++) for (let r = a.row0; r <= a.row1; r++) g.add(key(c, r));
  const inG = (p: { col: number; row: number; size: number }) => { for (let c = 0; c < p.size; c++) for (let r = 0; r < p.size; r++) if (!g.has(key(p.col + c, p.row + r))) return false; return true; };
  const ops = P.filter((p) => p.kind === 'outpost'); const gate = P.find((p) => p.kind === 'gate'); const fort = P.find((p) => p.kind === 'fort');
  const touch = (a: typeof P[number], b: typeof P[number]) => a.col <= b.col + b.size && b.col <= a.col + a.size && a.row <= b.row + b.size && b.row <= a.row + a.size;
  return {
    castles: P.filter((p) => p.kind === 'member').length === want,
    gateAndFort: !!gate && !!fort,
    fortNotTouchingGate: !!gate && !!fort && !touch(gate, fort),
    noOutpostBesideGate: !!gate && ops.every((o) => !touch(o, gate)),
    allInGreen: P.filter((p) => !['gate', 'fort', 'outpost', 'blocked'].includes(p.kind)).every(inG),
    nothingInForest: P.every((p) => !inForest(h, p.col, p.row, p.size)),
    outpostsApart: ops.every((p, a) => ops.every((q, b) => b <= a || Math.max(Math.abs(p.col - q.col), Math.abs(p.row - q.row)) > 2)),
    outpostLimit: ops.length <= MAX_OUTPOSTS,
  };
}

const cases: [string, number, number, number][] = [
  ['forest north', -20, -15 - S, 100], ['forest south', -20, 15, 85], ['forest west', -15 - S, -20, 75], ['forest east', 15, -20, 60],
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
console.log(`Hive: ${n} tests passed (slowest layout ${slowest} ms)`);
