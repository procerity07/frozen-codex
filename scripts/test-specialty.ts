import assert from 'node:assert/strict';
import { CELLS, COMBOS, comboSpots, countStones, emptyBoard, forType, LAYOUTS, mainPoints, missing, nextSteps, prove, readBoard, score, search, STONES, totals, TYPES, type Stone } from '../src/lib/specialty';

let n = 0;
const t = (name: string, f: () => void) => { f(); n++; console.log(`ok - ${name}`); };
let seed = 7; const random = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
const run = (have: Record<Stone, number>, main: (typeof TYPES)[number], tries = 24_000) => { const s = search(have, main, random); s.step(tries); return s; };
const at = (id: string) => totals(LAYOUTS.find((l) => l.id === id)!.board);

t('20 combinations, adding up to what the source lists', () => {
  assert.equal(COMBOS.length, 20); assert.equal(new Set(COMBOS.map((c) => c.id)).size, 20);
  for (const w of TYPES) assert.deepEqual(COMBOS.filter((c) => c.who === w).map((c) => `${c.stat}${c.pct}`).sort(), ['ATK20', 'ATK20', 'DEF10', 'HP10']);
  assert.deepEqual(COMBOS.filter((c) => c.who === 'Troop').map((c) => `${c.stat}${c.pct}`).sort(), ['DEF20', 'DEF20', 'DEF5', 'DEF5', 'HP20', 'HP20', 'HP5', 'HP5']);
});
t('ready-made boards give what the chart shows', () => {
  for (const l of LAYOUTS) { assert.equal(l.board.length, CELLS, l.id); assert.ok(l.board.every((s) => s === null || STONES.includes(s)), l.id); }
  const row = (id: string) => { const x = at(id); return [...TYPES.map((w) => `${x[w].ATK}/${x[w].DEF}/${x[w].HP}`), `${x.Troop.DEF}/${x.Troop.HP}`].join(' '); };
  assert.equal(row('inf-1'), '40/10/10 0/10/10 0/10/10 50/50');
  assert.equal(row('inf-2'), '40/10/10 20/0/10 20/0/10 45/45');
  assert.equal(row('cav-1'), '0/10/10 40/10/10 0/10/10 50/50');
  assert.equal(row('cav-2'), '20/0/10 40/10/10 20/0/10 45/45');
  assert.equal(row('arc-1'), '0/10/10 0/10/10 40/10/10 50/50');
  assert.equal(row('arc-2'), '20/0/10 20/0/10 40/10/10 45/45');
  assert.equal(row('inf-arc'), '40/10/10 0/10/10 40/10/10 50/50');
  assert.equal(row('inf-cav'), '40/10/10 40/10/10 0/10/10 50/50');
  assert.equal(row('cav-arc-1'), '0/10/0 40/10/10 40/10/10 45/40');
  assert.equal(row('cav-arc-2'), '0/10/0 40/10/10 40/10/10 45/40');
  assert.equal(row('all-1'), '40/10/10 20/10/10 20/10/10 45/50');
  assert.equal(row('all-2'), '40/0/0 40/10/10 40/10/0 25/30');
});
t('order and direction matter', () => {
  const x = (text: string) => comboSpots(readBoard(text.padEnd(CELLS, '.'))).flatMap((p, i) => (p ? [COMBOS[i]!.id] : []));
  assert.deepEqual(x('FNI'), ['Troop-DEF-5-across']); assert.deepEqual(x('INF'), ['Troop-HP-5-across']);
  assert.deepEqual(x('NLD'), ['Infantry-HP']); assert.deepEqual(x('DLN'), []);
  assert.deepEqual(x('N......L......D'), ['Infantry-DEF']);
  assert.deepEqual(x('.....NNNN'), []); // does not wrap round to the next row
});
t('search never uses more stones than you have, and nothing gives an empty board', () => {
  assert.deepEqual(run({ F: 0, I: 0, N: 0, L: 0, D: 0 }, 'Infantry', 2000).best, emptyBoard());
  for (let k = 0; k < 25; k++) {
    const have = Object.fromEntries(STONES.map((s) => [s, Math.floor(random() * 9)])) as Record<Stone, number>;
    const s = run(have, TYPES[k % 3]!, 4000), used = countStones(s.best);
    for (const c of STONES) assert.ok(used[c] <= have[c]); assert.equal(s.score, score(s.best, TYPES[k % 3]!));
  }
});
t('search finds the obvious best with few stones', () => {
  assert.deepEqual(forType(totals(run({ F: 0, I: 0, N: 7, L: 0, D: 0 }, 'Infantry').best), 'Infantry'), { ATK: 40, DEF: 0, HP: 0 });
  assert.deepEqual(forType(totals(run({ F: 0, I: 0, N: 4, L: 1, D: 1 }, 'Infantry').best), 'Infantry'), { ATK: 20, DEF: 10, HP: 0 });
  assert.deepEqual(forType(totals(run({ F: 1, I: 1, N: 1, L: 0, D: 0 }, 'Archer').best), 'Archer').ATK, 0);
});
t('search reaches the top for every type with plenty of stones, without the ready-made boards to copy', () => {
  for (const w of TYPES) assert.deepEqual(forType(totals(run({ F: 35, I: 35, N: 35, L: 35, D: 35 }, w).best), w), { ATK: 40, DEF: 60, HP: 60 });
  // One light stone short of every ready-made board.
  const light = Math.min(...LAYOUTS.map((l) => countStones(l.board).L)) - 1;
  const s = run({ F: 9, I: 9, N: 9, L: light, D: 9 }, 'Infantry');
  assert.ok(s.score > 120, `score ${s.score} with ${light} light`);
});
t('what to place next only fills empty squares and switches that combination on', () => {
  for (let k = 0; k < 60; k++) {
    const b = LAYOUTS[k % LAYOUTS.length]!.board.map((s) => (random() < 0.5 ? s : null)), main = TYPES[k % 3]!, before = comboSpots(b);
    for (const x of nextSteps(b, main)) {
      const after = b.slice(); x.add.forEach((a) => { assert.equal(b[a.cell], null); after[a.cell] = a.stone; });
      const now = comboSpots(after); assert.ok(now[COMBOS.indexOf(x.combo)]); before.forEach((p, i) => { if (p) assert.ok(now[i]); });
      assert.equal(x.stones.reduce((m, [, c]) => m + c, 0), x.add.length);
    }
  }
  const one = nextSteps(readBoard('NNN'.padEnd(CELLS, '.')), 'Infantry')[0]!;
  assert.equal(one.combo.id, 'Infantry-ATK-20-across'); assert.deepEqual(one.stones, [['N', 1]]);
});
t('checking every option finds what the quick search missed', () => {
  // The highest totals here were worked out separately by trying every placement.
  const cases: [Record<Stone, number>, (typeof TYPES)[number], number][] = [[{ N: 5, I: 6, F: 2, L: 6, D: 4 }, 'Cavalry', 100], [{ N: 2, I: 6, F: 2, L: 4, D: 4 }, 'Archer', 70], [{ N: 5, I: 1, F: 6, L: 1, D: 6 }, 'Infantry', 70]];
  for (const [have, main, most] of cases) {
    const p = prove(have, main, run(have, main, 3000).best);
    while (!p.step(500)); const used = countStones(p.best);
    assert.equal(mainPoints(p.best, main), most); for (const s of STONES) assert.ok(used[s] <= have[s]);
  }
});
t('missing stones for a layout', () => {
  assert.deepEqual(missing(LAYOUTS[0]!.board, { N: 9, I: 0, F: 3, L: 5, D: 8 }), [['I', 2], ['L', 2]]);
});
console.log(`${n} hero specialty tests passed`);
