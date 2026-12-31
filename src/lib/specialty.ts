/**
 * Hero Specialty: stones on a 7×5 board. A row or column holding a combination turns on its bonus.
 * Combinations: Hero Specialty page of the Puzzles & Chaos Wiki (https://puzzlesandchaos.wiki.gg/wiki/Hero_Specialty).
 * That page's ready-made boards list DEF +20% per troop type, but its own combination list says +10%, as does the
 * player chart the other boards come from (made for Puzzles & Survival, which has the same board), so +10% is used.
 * The chart and two player-made planners count every combination once, and a Puzzles & Survival screenshot of the
 * `inf-cav` board lists its 18 bonuses once each; a second copy adding nothing is not confirmed in-game.
 */
export type Stone = 'F' | 'I' | 'N' | 'L' | 'D';
export type TroopType = 'Infantry' | 'Cavalry' | 'Archer';
export type StatName = 'ATK' | 'DEF' | 'HP';
export const STONES: readonly Stone[] = ['N', 'I', 'F', 'L', 'D'];
export const STONE_NAME: Record<Stone, string> = { F: 'Fire', I: 'Ice', N: 'Nature', L: 'Light', D: 'Dark' };
export const TYPES: readonly TroopType[] = ['Infantry', 'Cavalry', 'Archer'];
export const COLS = 7, ROWS = 5, CELLS = COLS * ROWS;
/** One entry per square, row by row; null is an empty square. */
export type Board = (Stone | null)[];

export interface Combo { id: string; who: TroopType | 'Troop'; stat: StatName; pct: number; stones: string; down: boolean }
const both = (who: Combo['who'], stat: StatName, pct: number, stones: string): Combo[] => [false, true].map((down) => ({ id: `${who}-${stat}-${pct}-${down ? 'down' : 'across'}`, who, stat, pct, stones, down }));
const typed = (who: TroopType, s: Stone): Combo[] => [
  ...both(who, 'ATK', 20, s.repeat(4)),
  { id: `${who}-HP`, who, stat: 'HP', pct: 10, stones: `${s}LD`, down: false },
  { id: `${who}-DEF`, who, stat: 'DEF', pct: 10, stones: `${s}LD`, down: true },
];
export const COMBOS: readonly Combo[] = [
  ...typed('Infantry', 'N'), ...typed('Cavalry', 'I'), ...typed('Archer', 'F'),
  ...both('Troop', 'DEF', 20, 'DDDD'), ...both('Troop', 'HP', 20, 'LLLL'), ...both('Troop', 'DEF', 5, 'FNI'), ...both('Troop', 'HP', 5, 'INF'),
];

/** Every place each combination fits on the board, as square numbers. */
const SPOTS: readonly number[][][] = COMBOS.map((c) => {
  const n = c.stones.length, out: number[][] = [];
  for (let r = 0; r <= (c.down ? ROWS - n : ROWS - 1); r++) for (let col = 0; col <= (c.down ? COLS - 1 : COLS - n); col++) out.push(Array.from({ length: n }, (_, i) => (c.down ? (r + i) * COLS + col : r * COLS + col + i)));
  return out;
});

export const emptyBoard = (): Board => Array(CELLS).fill(null);
/** "FFFF.LD FNNNNLD …" (a dot is an empty square). */
export const readBoard = (text: string): Board => [...text.replace(/\s/g, '')].map((ch) => (ch === '.' ? null : (ch as Stone)));
export const countStones = (b: Board): Record<Stone, number> => { const n = { F: 0, I: 0, N: 0, L: 0, D: 0 }; for (const s of b) if (s) n[s]++; return n; };

/** Where each combination sits on the board, or null while it is off. */
export const comboSpots = (b: Board): (number[] | null)[] => COMBOS.map((c, i) => SPOTS[i]!.find((cells) => cells.every((cell, k) => b[cell] === c.stones[k])) ?? null);

export type Totals = Record<TroopType | 'Troop', Record<StatName, number>>;
export function totals(b: Board): Totals {
  const zero = () => ({ ATK: 0, DEF: 0, HP: 0 });
  const t: Totals = { Infantry: zero(), Cavalry: zero(), Archer: zero(), Troop: zero() };
  comboSpots(b).forEach((at, i) => { if (at) t[COMBOS[i]!.who][COMBOS[i]!.stat] += COMBOS[i]!.pct; });
  return t;
}
/** What one troop type gets: its own bonuses plus the ones for all troops. */
export const forType = (t: Totals, who: TroopType): Record<StatName, number> => ({ ATK: t[who].ATK + t.Troop.ATK, DEF: t[who].DEF + t.Troop.DEF, HP: t[who].HP + t.Troop.HP });
const sum = (s: Record<StatName, number>) => s.ATK + s.DEF + s.HP;

export interface Layout { id: string; name: string; types: TroopType[]; board: Board }
const layout = (id: string, types: TroopType[], text: string): Layout => ({ id, name: types.length === 3 ? 'All three types' : types.join(' and '), types, board: readBoard(text) });
/** Ready-made boards. The first of each single type is on the wiki; the rest are from the player chart. */
export const LAYOUTS: readonly Layout[] = [
  layout('inf-1', ['Infantry'], '..F.ILD .NNNNLD FNINFLD .NLLLLD .NDDDD.'),
  layout('inf-2', ['Infantry'], 'NIIIILD NFFFFLD NNNNNLD NILLLLD INFDDDD'),
  layout('cav-1', ['Cavalry'], 'IIIIFLD I.N.NLD INFNILD I.LLLLD ..DDDD.'),
  layout('cav-2', ['Cavalry'], '.FFFFL. INNNNLD IIIIILD INLLLLD IFLDDDD'),
  layout('arc-1', ['Archer'], 'FFFFILD F.N.NLD FNINFLD F.LLLLD ..DDDD.'),
  layout('arc-2', ['Archer'], '.IIIIL. FNNNNLD FFFFFLD FNLLLLD FILDDDD'),
  layout('inf-arc', ['Infantry', 'Archer'], 'FFFFILD FNNNNLD FNINFLD FNLLLLD .NDDDD.'),
  layout('inf-cav', ['Infantry', 'Cavalry'], 'IIIIFLD INNNNLD INFNILD INLLLLD .NDDDD.'),
  layout('cav-arc-1', ['Cavalry', 'Archer'], 'FFFFFLD FIIIILD FIFNILD FILLLLD .IDDDD.'),
  layout('cav-arc-2', ['Cavalry', 'Archer'], 'IIII.LD IFFFFLD IFFNILD IFLLLLD .FDDDD.'),
  layout('all-1', ['Infantry', 'Cavalry', 'Archer'], '.IIIILD FNNNNLD FNINFLD FNLLLLD FNDDDD.'),
  layout('all-2', ['Infantry', 'Cavalry', 'Archer'], 'IIIILDF INFNNNN INFFFFI INFLLLL .NFDDDD'),
];

export type Stock = Record<Stone, number>;
/** Stones a layout needs that you don't have. */
export const missing = (b: Board, have: Stock): [Stone, number][] => { const n = countStones(b); return STONES.flatMap((s) => (n[s] > have[s] ? [[s, n[s] - have[s]] as [Stone, number]] : [])); };

export interface NextStep { combo: Combo; add: { cell: number; stone: Stone }[]; stones: [Stone, number][] }
/**
 * Combinations that can still be switched on by filling empty squares, without moving any stone. Those that help the main
 * type come first, then the ones that need the fewest stones, then the biggest bonus. One place per combination.
 */
export function nextSteps(b: Board, main: TroopType): NextStep[] {
  const on = comboSpots(b);
  const steps = COMBOS.flatMap((combo, i): NextStep[] => {
    if (on[i]) return [];
    let add: NextStep['add'] | null = null;
    for (const cells of SPOTS[i]!) {
      if (cells.some((cell, k) => b[cell] && b[cell] !== combo.stones[k])) continue;
      const todo = cells.flatMap((cell, k) => (b[cell] ? [] : [{ cell, stone: combo.stones[k] as Stone }]));
      if (!add || todo.length < add.length) add = todo;
    }
    if (!add) return [];
    const n = countStones(add.map((a) => a.stone));
    return [{ combo, add, stones: STONES.flatMap((s) => (n[s] ? [[s, n[s]] as [Stone, number]] : [])) }];
  });
  const helps = (x: NextStep) => (x.combo.who === main || x.combo.who === 'Troop' ? 0 : 1);
  return steps.sort((x, y) => helps(x) - helps(y) || x.add.length - y.add.length || y.combo.pct - x.combo.pct);
}

/** What the search aims for: the main type's ATK, DEF and HP added up, then the other types', then fewer stones. */
export function score(b: Board, main: TroopType): number {
  const t = totals(b);
  let stones = 0; for (const s of b) if (s) stones++;
  return sum(forType(t, main)) + TYPES.reduce((n, w) => n + (w === main ? 0 : sum(t[w])), 0) / 1000 - stones / 1_000_000;
}

/**
 * Looks for the best board that can be built from `have` stones. Call `step()` for a slice of work until enough time has
 * passed; `best` is always a board that can be built. It is quick but can miss a small bonus, so `prove` follows it.
 */
export function search(have: Record<Stone, number>, main: TroopType, random: () => number = Math.random) {
  const fits = (b: Board) => { const n = countStones(b); return STONES.every((s) => n[s] <= have[s]); };
  let best = emptyBoard(), bestScore = 0;
  const consider = (b: Board) => { const v = score(b, main); if (v > bestScore) { bestScore = v; best = b.slice(); } return v; };
  for (const l of LAYOUTS) if (fits(l.board)) consider(l.board);
  const pick = (n: number) => Math.floor(random() * n);
  // A state is a place (or none) for each combination; places may share squares that hold the same stone.
  let at: (number[] | null)[] = COMBOS.map(() => null), now = 0, turn = 0;
  const build = (places: (number[] | null)[]): Board => { const b = emptyBoard(); places.forEach((p, i) => p?.forEach((cell, k) => { b[cell] = COMBOS[i]!.stones[k] as Stone; })); return b; };
  const ROUND = 6000;
  const step = (tries: number) => {
    for (let n = 0; n < tries; n++, turn++) {
      if (turn % ROUND === 0) { at = turn % (2 * ROUND) === 0 ? COMBOS.map(() => null) : comboSpots(best).slice(); now = score(build(at), main); }
      const heat = 12 * (1 - (turn % ROUND) / ROUND) ** 2 + 0.01;
      const i = pick(COMBOS.length), next = at.slice();
      if (next[i] && random() < 0.25) next[i] = null;
      else {
        const place = SPOTS[i]![pick(SPOTS[i]!.length)]!;
        next[i] = place;
        // Whatever needs another stone on those squares has to go.
        next.forEach((p, j) => { if (p && j !== i && p.some((cell, k) => { const m = place.indexOf(cell); return m >= 0 && COMBOS[j]!.stones[k] !== COMBOS[i]!.stones[m]; })) next[j] = null; });
        // Too many of a stone: give up other combinations until it can be built.
        for (let guard = 0; guard < COMBOS.length && !fits(build(next)); guard++) {
          const others = next.flatMap((p, j) => (p && j !== i ? [j] : []));
          next[others.length ? others[pick(others.length)]! : i] = null;
        }
      }
      const b = build(next), v = consider(b);
      if (v >= now || random() < Math.exp((v - now) / heat)) { at = next; now = v; }
    }
  };
  return { step, get best() { return best; }, get score() { return bestScore; } };
}

/** The main type's ATK, DEF and HP added up, including the bonuses for all troops. */
export const mainPoints = (b: Board, main: TroopType) => sum(forType(totals(b), main));

/**
 * Goes through every way to place the combinations that help the main type, skipping the ways that can't beat `start`.
 * When it ends (`done`), no board from these stones gives the main type more than `best`.
 */
export function prove(have: Stock, main: TroopType, start: Board) {
  const ids = COMBOS.flatMap((c, i) => (c.who === main || c.who === 'Troop' ? [i] : [])).sort((a, b) => COMBOS[b]!.pct - COMBOS[a]!.pct);
  const b = emptyBoard(), stock = { ...have }, seen = new Set<string>();
  let best = start, top = mainPoints(start, main), done = false;
  function* go(k: number, got: number): Generator<void> {
    yield;
    if (got > top) { top = got; best = b.slice(); }
    // The most this branch can still reach: every later combination that still fits on the board and in the stock.
    let most = got;
    const open = ids.slice(k).map((id) => {
      const fits = SPOTS[id]!.filter((cells) => {
        const need: Partial<Stock> = {};
        return cells.every((cell, i) => { const s = COMBOS[id]!.stones[i] as Stone; if (b[cell]) return b[cell] === s; need[s] = (need[s] ?? 0) + 1; return need[s]! <= stock[s]; });
      });
      if (fits.length) most += COMBOS[id]!.pct;
      return fits;
    });
    if (k === ids.length || most <= top) return;
    if (seen.size < 200_000) { const key = k + b.map((s) => s ?? '.').join(''); if (seen.has(key)) return; seen.add(key); }
    const c = COMBOS[ids[k]!]!;
    for (const cells of open[0]!) {
      const put = cells.filter((cell) => !b[cell]);
      cells.forEach((cell, i) => { if (!b[cell]) { b[cell] = c.stones[i] as Stone; stock[b[cell]!]--; } });
      yield* go(k + 1, got + c.pct);
      put.forEach((cell) => { stock[b[cell]!]++; b[cell] = null; });
    }
    yield* go(k + 1, got);
  }
  const run = go(0, 0);
  return { step(tries: number) { for (let n = 0; n < tries && !done; n++) done = !!run.next().done; return done; }, get best() { return best; }, get done() { return done; } };
}
