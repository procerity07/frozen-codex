import { useEffect, useRef, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { router, Stack, type Href } from 'expo-router';
import { Eraser, Gem, LayoutGrid, ListPlus, Sparkles, WandSparkles } from 'lucide-react-native';
import { perProfile } from '@/components/perProfile';
import { Split } from '@/components/layout/Split';
import { Button, Card, NumberField, Row, Screen, SectionHeader, Segmented } from '@/components/ui';
import { ElementEmblem } from '@/components/ui/Emblems';
import { SPECIALTY } from '@/data/seed/heroProgression';
import { GUIDE_HREF } from '@/lib/library';
import { COLS, ROWS, COMBOS, comboSpots, countStones, emptyBoard, forType, LAYOUTS, missing, nextSteps, prove, search, STONE_NAME, STONES, totals, TYPES, type Board, type Layout, type NextStep, type Stock, type Stone, type TroopType } from '@/lib/specialty';
import { useAppStore } from '@/store/useAppStore';
import { elementColors, palette, radius, space, tint, type } from '@/theme';

/** Saved as plain numbers in savedCalcs: `specialty` holds the board (c0–c34, 1–5) and the troop type, `specialtyHave` the stones. */
const readSaved = (s: Record<string, number> | undefined): { board: Board; main: TroopType } => ({
  board: emptyBoard().map((_, i) => STONES[(s?.[`c${i}`] ?? 0) - 1] ?? null),
  main: TYPES[s?.main ?? 0] ?? 'Infantry',
});
/** A quick search first, then going through every possibility for up to this long. */
const SEARCH_MS = 700, PROVE_MS = 5000;
const listStones = (n: [Stone, number][]) => n.map(([s, c]) => `${c} ${STONE_NAME[s]}`).join(', ');
const pct = (n: number) => (n ? `+${n}%` : '–');

function Cell({ stone, size, on }: { stone: Stone | null; size: number | '100%'; on?: boolean }) {
  const c = stone ? elementColors[STONE_NAME[stone] as keyof typeof elementColors] : null;
  return (
    <View style={{ width: size, aspectRatio: 1, borderRadius: 6, borderWidth: 1, alignItems: 'center', justifyContent: 'center', borderColor: on ? palette.gold : c ? tint(c, 0.6) : palette.border, backgroundColor: c ? tint(c, on ? 0.3 : 0.14) : palette.bg }}>
      {stone ? <ElementEmblem element={STONE_NAME[stone] as keyof typeof elementColors} size={typeof size === 'number' ? size * 0.8 : 28} /> : null}
    </View>
  );
}

function MiniBoard({ layout, have, onPress }: { layout: Layout; have: Stock | null; onPress: () => void }) {
  const t = totals(layout.board), used = countStones(layout.board);
  const need = have ? missing(layout.board, have) : null;
  const who = layout.types.map((w) => `${w} ATK ${pct(t[w].ATK)}, DEF ${pct(forType(t, w).DEF)}, HP ${pct(forType(t, w).HP)}`);
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={`Use this layout: ${layout.name}. ${who.join('. ')}`}
      style={({ pressed }) => ({ flexDirection: 'row', gap: space.md, alignItems: 'center', padding: space.sm, borderRadius: radius.md, borderWidth: 1, borderColor: palette.border, backgroundColor: palette.surface, opacity: pressed ? 0.8 : 1 })}>
      <View>
        {Array.from({ length: ROWS }, (_, r) => <View key={r} style={{ flexDirection: 'row' }}>{layout.board.slice(r * COLS, (r + 1) * COLS).map((s, c) => <View key={c} style={{ padding: 1 }}><Cell stone={s} size={15} /></View>)}</View>)}
      </View>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text style={[type.body, { fontWeight: '700' }]}>{layout.name}</Text>
        {who.map((w) => <Text key={w} style={type.caption}>{w}</Text>)}
        <Text style={type.caption}>{Object.values(used).reduce((a, b) => a + b, 0)} stones: {STONES.map((s) => `${used[s]} ${STONE_NAME[s]}`).join(', ')}</Text>
        {need ? <Text style={[type.caption, { color: need.length ? palette.gold : palette.success }]}>{need.length ? `You still need ${listStones(need)}` : 'You have all the stones'}</Text> : null}
      </View>
    </Pressable>
  );
}

const GROUPS = ['Infantry', 'Cavalry', 'Archer', 'Mixed'] as const;
type Group = (typeof GROUPS)[number];

function SpecialtyScreen() {
  const saved = useAppStore((s) => s.savedCalcs.specialty);
  const haveSaved = useAppStore((s) => s.savedCalcs.specialtyHave);
  const saveCalc = useAppStore((s) => s.saveCalc);
  const { board, main } = readSaved(saved);
  const [brush, setBrush] = useState<Stone | 'erase'>('N');
  const [group, setGroup] = useState<Group>(main);
  const [working, setWorking] = useState(false);
  const [found, setFound] = useState<string | null>(null);
  const [before, setBefore] = useState<Board | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const save = (b: Board, m: TroopType) => {
    const out: Record<string, number> = { main: TYPES.indexOf(m) };
    b.forEach((s, i) => { if (s) out[`c${i}`] = STONES.indexOf(s) + 1; });
    saveCalc('specialty', out);
  };
  // Read again when saving, so two quick taps never write over each other.
  const latest = () => readSaved(useAppStore.getState().savedCalcs.specialty);
  const tap = (i: number) => {
    const now = latest(), next = now.board.slice(), want = brush === 'erase' ? null : brush;
    next[i] = next[i] === want ? null : want; // tapping the same stone again takes it off
    setFound(null); setBefore(null); save(next, now.main);
  };
  /** Replaces the whole board; the one it replaced can be brought back. */
  const replace = (b: Board) => { const now = latest(); setBefore(now.board.some(Boolean) ? now.board : null); setFound(null); save(b, now.main); };
  const have = Object.fromEntries(STONES.map((s) => [s, Math.max(0, Math.floor(haveSaved?.[s] ?? 0))])) as Stock;
  const total = STONES.reduce((n, s) => n + have[s], 0);

  const solve = () => {
    const s = search(have, main), end = Date.now() + SEARCH_MS;
    let p: ReturnType<typeof prove> | null = null;
    setWorking(true); setFound(null);
    const slice = () => {
      const stop = Date.now() + 25;
      if (Date.now() < end) { while (Date.now() < stop) s.step(20); timer.current = setTimeout(slice, 0); return; }
      p ??= prove(have, main, s.best);
      while (!p.done && Date.now() < stop) p.step(50);
      if (!p.done && Date.now() < end + PROVE_MS) { timer.current = setTimeout(slice, 0); return; }
      const best = p.best;
      setWorking(false);
      if (!best.some(Boolean)) { setFound('Those stones don’t make any combination yet, so your board was left as it was.'); return; }
      replace(best);
      const f = forType(totals(best), main), used = countStones(best);
      setFound(`${p.done ? 'Best possible' : 'Best found'} for ${main}: ATK ${pct(f.ATK)}, DEF ${pct(f.DEF)}, HP ${pct(f.HP)}, using ${STONES.reduce((n, c) => n + used[c], 0)} of your ${total} stones. It’s on the board now.`);
    };
    timer.current = setTimeout(slice, 0);
  };

  const spots = comboSpots(board), lit = new Set(spots.flatMap((p) => p ?? [])), t = totals(board), used = countStones(board);
  const groupOf = (l: Layout): Group => (l.types.length === 1 ? l.types[0]! : 'Mixed');

  const boardView = (
    <>
      <SectionHeader title="Your board" subtitle="Pick a stone, then tap the squares. Gold squares are part of a combination." icon={LayoutGrid} />
      <Card>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
          {[...STONES, 'erase' as const].map((s) => {
            const on = brush === s, name = s === 'erase' ? 'Remove' : STONE_NAME[s];
            return (
              <Pressable key={s} onPress={() => setBrush(s)} accessibilityRole="radio" accessibilityState={{ checked: on }} accessibilityLabel={s === 'erase' ? 'Remove stones' : `${name} stone`}
                style={{ flexGrow: 1, flexBasis: '30%', minHeight: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, borderRadius: radius.md, borderWidth: 1, borderColor: on ? palette.gold : palette.border, backgroundColor: on ? tint(palette.gold, 0.12) : 'transparent' }}>
                {s === 'erase' ? <Eraser size={18} color={palette.textSecondary} /> : <ElementEmblem element={STONE_NAME[s] as keyof typeof elementColors} size={20} />}
                <Text style={[type.caption, { color: palette.text }]}>{name}{s !== 'erase' && used[s] ? ` ${used[s]}` : ''}</Text>
              </Pressable>
            );
          })}
        </View>
        {/* One row at a time: with squares that wrap, some phones round them too wide and the 7th drops to the next row. */}
        <View style={{ marginTop: space.md, maxWidth: 460, width: '100%', alignSelf: 'center' }}>
          {Array.from({ length: ROWS }, (_, r) => <View key={r} style={{ flexDirection: 'row' }}>{board.slice(r * COLS, (r + 1) * COLS).map((s, c) => { const i = r * COLS + c; return (
            <Pressable key={i} onPress={() => tap(i)} accessibilityRole="button" accessibilityLabel={`Row ${Math.floor(i / COLS) + 1}, column ${(i % COLS) + 1}: ${s ? STONE_NAME[s] : 'empty'}`} style={{ flex: 1, padding: 2 }}>
              <Cell stone={s} size="100%" on={lit.has(i)} />
            </Pressable>
          ); })}</View>)}
        </View>
        <Row gap={8} style={{ marginTop: space.md, flexWrap: 'wrap' }}>
          <Button compact variant="secondary" label="Clear the board" disabled={!board.some(Boolean)} onPress={() => replace(emptyBoard())} />
          {before ? <Button compact variant="secondary" label="Put the last board back" onPress={() => { save(before, latest().main); setBefore(null); setFound(null); }} /> : null}
        </Row>
      </Card>
    </>
  );
  const bonuses = (
    <>
      <SectionHeader title="What it gives you" subtitle={`${spots.filter(Boolean).length} of ${COMBOS.length} combinations on`} icon={Sparkles} />
      <Card>
        <Row><Text style={[type.caption, { flex: 1.3 }]}> </Text>{['ATK', 'DEF', 'HP'].map((s) => <Text key={s} style={[type.caption, { flex: 1, textAlign: 'right' }]}>{s}</Text>)}</Row>
        {TYPES.map((w) => { const f = forType(t, w); return (
          <Row key={w} style={{ marginTop: 8 }}>
            <Text style={[type.body, { flex: 1.3, fontWeight: '700' }]}>{w}</Text>
            {(['ATK', 'DEF', 'HP'] as const).map((s) => <Text key={s} style={[type.number, { flex: 1, textAlign: 'right', fontSize: 16, color: f[s] ? palette.success : palette.textMuted }]}>{pct(f[s])}</Text>)}
          </Row>
        ); })}
        <Text style={[type.caption, { marginTop: space.sm }]}>Includes the bonuses for all troops: DEF {pct(t.Troop.DEF)}, HP {pct(t.Troop.HP)}.</Text>
      </Card>
    </>
  );
  const steps = nextSteps(board, main), left = Object.fromEntries(STONES.map((s) => [s, have[s] - used[s]])) as Stock;
  const place = (x: NextStep) => { const now = latest(), b = now.board.slice(); x.add.forEach((a) => { b[a.cell] ??= a.stone; }); setBefore(now.board); setFound(null); save(b, now.main); };
  const next = board.some(Boolean) && steps.length ? (
    <>
      <SectionHeader title="What to place next" subtitle={`Fills empty squares only. ${main} and all-troop bonuses first.`} icon={ListPlus} />
      <Card>
        {steps.slice(0, 5).map((x) => {
          const short = total ? x.stones.flatMap(([s, c]) => (c > left[s] ? [[s, c - Math.max(0, left[s])] as [Stone, number]] : [])) : [];
          const name = `${x.combo.who === 'Troop' ? 'All troops' : x.combo.who} ${x.combo.stat} +${x.combo.pct}% (${x.combo.down ? 'Down' : 'Across'})`;
          return (
            <Row key={x.combo.id} gap={8} style={{ paddingVertical: 6, alignItems: 'center' }}>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={type.body}>{name}</Text>
                <Text style={type.caption}>Add {listStones(x.stones)}{total ? (short.length ? ` · you’re short of ${listStones(short)}` : ' · you have these') : ''}</Text>
              </View>
              <Button compact variant="secondary" label="Place" onPress={() => place(x)} />
            </Row>
          );
        })}
      </Card>
    </>
  ) : null;
  const solver = (
    <>
      <SectionHeader title="Best layout with my stones" icon={WandSparkles} />
      <Card>
        <Text style={[type.caption, { marginBottom: 6 }]}>Troop type to put first</Text>
        <Segmented options={TYPES} value={main} onChange={(m) => { setFound(null); save(latest().board, m); }} />
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, marginTop: space.md }}>
          {STONES.map((s) => (
            <View key={s} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexGrow: 1, flexBasis: '45%' }}>
              <ElementEmblem element={STONE_NAME[s] as keyof typeof elementColors} size={22} />
              <Text style={[type.body, { flex: 1 }]}>{STONE_NAME[s]}</Text>
              <NumberField name={`${STONE_NAME[s]} stones you have`} value={have[s]} max={999} width={70} zero onChange={(v) => { setFound(null); saveCalc('specialtyHave', { ...useAppStore.getState().savedCalcs.specialtyHave, [s]: v }); }} />
            </View>
          ))}
        </View>
        <View style={{ marginTop: space.md }}><Button label={working ? 'Working it out…' : 'Work out the best layout'} disabled={working || !total} onPress={solve} /></View>
        {found ? <Text accessibilityLiveRegion="polite" style={[type.body, { marginTop: space.sm, color: palette.gold }]}>{found}</Text> : null}
        <Text style={[type.caption, { marginTop: space.sm }]}>It aims for the highest ATK, DEF and HP added together for that troop type. “Best possible” means every option was checked; other layouts may give the same.</Text>
      </Card>
    </>
  );
  const ready = (
    <>
      <SectionHeader title="Ready-made layouts" subtitle="Tap one to put it on your board" icon={Gem} />
      <Segmented options={GROUPS} value={group} onChange={setGroup} />
      <View style={{ gap: space.sm, marginTop: space.sm }}>
        {LAYOUTS.filter((l) => groupOf(l) === group).map((l) => <MiniBoard key={l.id} layout={l} have={total ? have : null} onPress={() => replace(l.board)} />)}
      </View>
    </>
  );
  const combos = (
    <>
      <SectionHeader title="All combinations" subtitle="The order matters: left to right, or top to bottom" />
      <Card>
        {COMBOS.map((c, i) => (
          <Row key={c.id} gap={6} style={{ paddingVertical: 4, alignItems: 'center' }}>
            <Row gap={2} style={{ width: 4 * 24 }}>{[...c.stones].map((s, k) => <ElementEmblem key={k} element={STONE_NAME[s as Stone] as keyof typeof elementColors} size={22} />)}</Row>
            <Text style={[type.caption, { width: 48 }]}>{c.down ? 'Down' : 'Across'}</Text>
            <Text style={[type.body, { flex: 1 }]}>{c.who === 'Troop' ? 'All troops' : c.who} {c.stat} +{c.pct}%</Text>
            <Text style={[type.caption, { color: spots[i] ? palette.success : palette.textMuted }]}>{spots[i] ? 'On' : 'Off'}</Text>
          </Row>
        ))}
      </Card>
    </>
  );
  return (
    <Screen wide scrollTop>
      <Stack.Screen options={{ title: 'Hero Specialty' }} />
      <Text style={type.bodySecondary}>Plan the 7×5 stone board of a hero. Hero Specialty opens at +{SPECIALTY.enhancement} and level {SPECIALTY.level}. Every hero has its own stones, which can’t be shared.</Text>
      <Text style={[type.bodySecondary, { marginTop: space.xs }]}>You make stones from that hero’s own shard plus other shards of the same element. In Puzzles & Survival the stone you get is random and stones can be moved or taken off for free; that is not confirmed for Puzzles & Chaos.</Text>
      <Split left={<>{boardView}{next}</>} right={<>{bonuses}{solver}</>} />
      <Split left={ready} right={combos} />
      <Text style={[type.caption, { marginTop: space.lg }]}>Combinations are from the Puzzles & Chaos Wiki. Most of the ready-made layouts are from a player chart for Puzzles & Survival, which has the same board. Two player-made planners use the same 20 combinations. Each combination is counted once, as on that chart; that a second copy adds nothing is not confirmed in-game. The wiki’s own example boards say DEF +20% where its combination list says +10%, so +10% is used here.</Text>
      <Pressable onPress={() => router.push(GUIDE_HREF('wiki-hero-level-up') as Href)} accessibilityRole="link" hitSlop={8} style={{ marginTop: space.sm }}><Text style={[type.caption, { color: palette.cyan }]}>Open the wiki’s Hero Level-Up and Specialty page</Text></Pressable>
    </Screen>
  );
}

export default perProfile(SpecialtyScreen);
