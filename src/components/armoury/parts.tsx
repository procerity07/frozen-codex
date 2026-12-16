/** Shared Royal Armoury building blocks: piece tiles, material cards, progress bars, the upgrade path and event links. */
import { memo, useMemo, useState, type ReactNode } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { AlertTriangle, CheckCircle2, ChevronRight, CircleHelp, Sparkles } from 'lucide-react-native';
import { palette, radius, space, tint, troopColors, type } from '@/theme';
import { Badge, haptic } from '@/components/ui';
import { useAppStore } from '@/store/useAppStore';
import { useEvents } from '@/store/useLiveData';
import { fmt, fmtFull } from '@/lib/calculators';
import { SCORE_ITEMS, itemScoring } from '@/lib/itemScoring';
import {
  SCORE_ITEM_FOR, STAR_START, STAR_TOP, activePlan, compareInventory, funding, materialName, targetFor, pieceState,
  type ArmouryPlan, type Bill, type EquipKind, type MaterialRow, type PathCost, type Piece, type PieceState, type PlayerEquip,
} from '@/lib/armoury';
import { PieceArt } from './art';
import type { TroopFocus } from '@/types/game';

/** The player's recorded equipment, read from the existing store keys. */
export function useEquip(): PlayerEquip {
  const levels = useAppStore((s) => s.citadel.pieceLevels);
  const stars = useAppStore((s) => s.citadel.pieceStars);
  const goals = useAppStore((s) => s.citadel.equipGoals);
  return useMemo(() => ({ levels, stars, goals }), [levels, stars, goals]);
}
export function useActivePlan(): ArmouryPlan | undefined { const p = useAppStore((s) => s.armouryPlans); return useMemo(() => activePlan(p), [p]); }
export function useNum() { const compact = useAppStore((s) => s.armouryPrefs?.compact ?? true); return compact ? fmt : fmtFull; }

export const STATE_LABEL: Record<PieceState | 'recommended', string> = { unknown: 'Not entered', below: 'Below target', reached: 'Target reached', recommended: 'Suggested next' };
const STATE_COLOR: Record<PieceState, string> = { unknown: palette.textMuted, below: palette.warning, reached: palette.success };

export function troopLine(p: Piece): string {
  if (p.kind === 'gear') return `${p.attack ?? '?'} ATK · ${p.defense ?? '?'} DEF and HP`;
  if (p.kind === 'holystone') return 'Every troop type';
  if (!p.troops.length) return 'Every troop type';
  return p.troops.join(', ');
}

/** One equipment slot: art, level, stars and a text status (never colour alone). */
export const PieceTile = memo(function PieceTile({ p, e, plan, focus, recommended, selected, onPress, compact }: {
  p: Piece; e: PlayerEquip; plan?: ArmouryPlan; focus: TroopFocus; recommended?: boolean; selected?: boolean; onPress: () => void; compact?: boolean;
}) {
  const lv = e.levels?.[p.key]; const st = e.stars?.[p.key];
  const state = pieceState(p, e, plan);
  const t = targetFor(p, e, plan);
  const relevant = focus === 'All' || !p.troops.length || p.troops.includes(focus as never);
  const accent = recommended ? palette.amethyst : STATE_COLOR[state];
  const status = recommended ? (compact ? 'Next' : 'Suggested') : state === 'unknown' ? (compact ? 'Add' : 'Add level') : state === 'reached' ? 'At target' : `${Math.max(0, t.lv - lv!)} to go`;
  return (
    <Pressable onPress={() => { haptic(); onPress(); }} accessibilityRole="button"
      accessibilityLabel={`${p.name}. ${lv === undefined ? 'Level not entered' : `Level ${lv}`}${st ? `, ${st} stars` : ''}. Target ${t.lv}. ${recommended ? 'Suggested next. ' : ''}${STATE_LABEL[state]}.`}
      style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => ({
        flex: 1, minWidth: 0, alignItems: 'center', paddingVertical: compact ? 6 : 8, paddingHorizontal: 4, borderRadius: radius.md,
        borderWidth: selected ? 2 : 1, borderColor: selected ? palette.cyan : recommended ? palette.amethystLine : state === 'reached' ? tint(palette.success, 0.45) : palette.border,
        backgroundColor: pressed ? palette.modal : hovered ? tint(palette.amethyst, 0.08) : palette.surface, opacity: relevant ? 1 : 0.5,
      })}>
      <PieceArt piece={p} size={compact ? 40 : 52} dim={lv === undefined} />
      {compact ? null : <Text style={[type.caption, { marginTop: 4, color: palette.text, fontWeight: '700', textAlign: 'center' }]} numberOfLines={1}>{p.kind === 'gear' ? p.item : p.short}</Text>}
      <Text style={[type.body, { fontWeight: '800', color: lv === undefined ? palette.textMuted : palette.text }]} noTranslate>{lv === undefined ? '–' : `+${lv}`}{st ? <Text style={{ color: palette.warning, fontSize: 12 }}>{`  ${st}★`}</Text> : null}</Text>
      <Text style={[type.caption, { fontSize: 11, color: accent, textAlign: 'center' }]} numberOfLines={1}>{status}</Text>
      {lv !== undefined && t.lv > 0 ? <MiniBar ratio={Math.min(1, lv / t.lv)} color={state === 'reached' ? palette.success : palette.amethyst} /> : null}
    </Pressable>
  );
});

export function MiniBar({ ratio, color }: { ratio: number; color: string }) {
  return <View style={{ alignSelf: 'stretch', height: 3, borderRadius: 2, backgroundColor: palette.border, marginTop: 4, marginHorizontal: 6, overflow: 'hidden' }}><View style={{ width: `${Math.round(Math.max(0, Math.min(1, ratio)) * 100)}%`, height: 3, backgroundColor: color }} /></View>;
}

/** Labelled progress bar with its definition spelled out underneath. */
export function Progress({ label, value, total, color = palette.amethyst, note }: { label: string; value: number; total: number; color?: string; note?: string }) {
  const r = total ? value / total : 0;
  return (
    <View style={{ marginTop: space.sm }} accessible accessibilityLabel={`${label}: ${value} of ${total}`}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <Text style={[type.caption, { color: palette.textSecondary }]}>{label}</Text>
        <Text style={[type.caption, { color: palette.text, fontWeight: '700' }]} noTranslate>{`${value} / ${total}`}</Text>
      </View>
      <View style={{ height: 6, borderRadius: 3, backgroundColor: palette.border, marginTop: 3, overflow: 'hidden' }}><View style={{ width: `${Math.round(Math.min(1, r) * 100)}%`, height: 6, backgroundColor: color }} /></View>
      {note ? <Text style={[type.caption, { fontSize: 11, marginTop: 2 }]}>{note}</Text> : null}
    </View>
  );
}

/** Material cards for a bill, compared with the entered inventory when the player uses it. */
export function MaterialCards({ bill, unknownCosts = 0, estimate, scope, empty }: { bill: Bill; unknownCosts?: number; estimate?: boolean; scope: string; empty?: string }) {
  const inv = useAppStore((s) => s.armouryInventory);
  const hide = useAppStore((s) => s.armouryPrefs?.hideInventory ?? false);
  const n = useNum();
  const rows = useMemo(() => compareInventory(bill, hide ? {} : inv), [bill, inv, hide]);
  const usingInv = !hide && Object.keys(inv ?? {}).length > 0;
  const f = funding(rows, unknownCosts);
  return (
    <View>
      <Text style={[type.caption, { color: palette.amethyst, fontWeight: '700', letterSpacing: 0.6 }]}>{`SCOPE · ${scope.toUpperCase()}`}</Text>
      {!rows.length ? <Text style={[type.bodySecondary, { marginTop: 4 }]}>{empty ?? 'Nothing left to pay for in this scope.'}</Text> : (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, marginTop: space.xs }}>
          {rows.map((r) => <MaterialCard key={r.id} r={r} n={n} usingInv={usingInv} />)}
        </View>
      )}
      {usingInv && rows.length ? <FundingLine f={f} /> : null}
      {unknownCosts ? <Text style={[type.caption, { color: palette.warning, marginTop: 4 }]}>{`${unknownCosts} step${unknownCosts === 1 ? ' has' : 's have'} no recorded cost, so the real total is higher than shown.`}</Text> : null}
      {estimate ? <Text style={[type.caption, { color: palette.warning, marginTop: 2 }]}>Holystone costs are a rough estimate, not read from the game.</Text> : null}
    </View>
  );
}
function MaterialCard({ r, n, usingInv }: { r: MaterialRow; n: (x: number) => string; usingInv: boolean }) {
  const short = (r.missing ?? 0) > 0;
  return (
    <View style={{ flexGrow: 1, flexBasis: 150, maxWidth: 260, padding: space.sm, borderRadius: radius.md, borderWidth: 1, borderColor: short ? tint(palette.danger, 0.45) : palette.border, backgroundColor: palette.surface }}
      accessible accessibilityLabel={`${r.name}: required ${fmtFull(r.required)}${r.owned !== undefined ? `, owned ${fmtFull(r.owned)}, ${short ? `missing ${fmtFull(r.missing!)}` : 'enough'}` : ', owned not entered'}`}>
      <Text style={[type.caption, { color: palette.gold, fontWeight: '700', letterSpacing: 0.4 }]} numberOfLines={2}>{r.name.toUpperCase()}</Text>
      <KV k="Required" v={n(r.required)} />
      {usingInv ? (r.owned === undefined ? <KV k="Owned" v="Not entered" muted /> : <>
        <KV k="Owned" v={n(r.owned)} />
        {short ? <KV k="Missing" v={n(r.missing!)} color={palette.danger} /> : <KV k="Surplus" v={n(r.surplus ?? 0)} color={palette.success} />}
        <View style={{ height: 5, borderRadius: 3, backgroundColor: palette.border, marginTop: 4, overflow: 'hidden' }}><View style={{ width: `${Math.round((r.ratio ?? 0) * 100)}%`, height: 5, backgroundColor: short ? palette.warning : palette.success }} /></View>
        <Text style={[type.caption, { fontSize: 11 }]}>{`${Math.round((r.ratio ?? 0) * 100)}% of required owned`}</Text>
      </>) : null}
    </View>
  );
}
function KV({ k, v, color = palette.text, muted }: { k: string; v: string; color?: string; muted?: boolean }) {
  return <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 2 }}><Text style={type.caption}>{k}</Text><Text style={[type.body, { fontWeight: '700', color: muted ? palette.textMuted : color }]} noTranslate>{v}</Text></View>;
}
function FundingLine({ f }: { f: ReturnType<typeof funding> }) {
  const m = { funded: ['Everything for this scope is covered by what you entered.', palette.success, CheckCircle2], short: ['Short of at least one material.', palette.danger, AlertTriangle], incomplete: ['Not every amount or cost is known, so this cannot be shown as covered.', palette.warning, CircleHelp], none: ['', palette.textMuted, CircleHelp] } as const;
  const [t, c, I] = m[f];
  if (!t) return null;
  return <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center', marginTop: space.xs }}><I size={14} color={c} /><Text style={[type.caption, { color: c, flex: 1 }]}>{t}</Text></View>;
}

/** Level-by-level path from the current level to the target: cost of each step and the running total. */
export function UpgradePath({ p, cost, from, to, horizontal }: { p: Piece; cost: PathCost; from: number; to: number; horizontal?: boolean }) {
  const n = useNum();
  if (!cost.levels.length && !cost.stars.length) return <Text style={type.bodySecondary}>Already at the target.</Text>;
  let run: Bill = {};
  const nodes: ReactNode[] = [<PathNode key="c" title="CURRENT" sub={`Level ${from}`} accent={palette.cyan} horizontal={horizontal} />];
  for (const l of cost.levels) {
    for (const [k, v] of Object.entries(l.bill)) run = { ...run, [k]: (run[k] ?? 0) + v };
    nodes.push(<PathNode key={l.level} title={l.level === to ? `TARGET · LEVEL ${l.level}` : `Level ${l.level}`} accent={l.level === to ? palette.gold : palette.border} horizontal={horizontal}
      sub={l.known ? Object.entries(l.bill).map(([k, v]) => `${n(v)} ${materialName(k)}`).join(' · ') : 'Cost not recorded yet'} warn={!l.known}
      foot={l.known ? `Total so far ${Object.entries(run).map(([k, v]) => `${n(v)} ${materialName(k).replace(/^(Gear|Rune|Troop Rune|Totem|Holystone) /, '')}`).join(' · ')}` : undefined} />);
  }
  for (const s of cost.stars) nodes.push(<PathNode key={`s${s.from}`} title={`${s.from}★ → ${s.from + 1}★`} accent={palette.warning} horizontal={horizontal} warn={!s.known}
    sub={s.known ? Object.entries(s.bill).map(([k, v]) => `${n(v)} ${materialName(k)}`).join(' + ') : 'Promotion cost not recorded yet'} />);
  void p;
  return <View style={horizontal ? { flexDirection: 'row', flexWrap: 'wrap', gap: 6 } : null}>{nodes}</View>;
}
function PathNode({ title, sub, foot, accent, warn, horizontal }: { title: string; sub: string; foot?: string; accent: string; warn?: boolean; horizontal?: boolean }) {
  return (
    <View style={horizontal ? { width: 170, padding: 8, borderRadius: radius.sm, borderWidth: 1, borderColor: warn ? tint(palette.warning, 0.5) : accent, backgroundColor: palette.surface } : { flexDirection: 'row', gap: 10 }}>
      {horizontal ? null : <View style={{ alignItems: 'center', width: 14 }}><View style={{ width: 10, height: 10, borderRadius: 5, marginTop: 5, backgroundColor: warn ? palette.warning : accent }} /><View style={{ flex: 1, width: 2, backgroundColor: palette.border }} /></View>}
      <View style={{ flex: horizontal ? undefined : 1, paddingBottom: horizontal ? 0 : 10 }}>
        <Text style={[type.caption, { color: palette.text, fontWeight: '800', letterSpacing: 0.4 }]}>{title}</Text>
        <Text style={[type.caption, { color: warn ? palette.warning : palette.textSecondary }]}>{sub}</Text>
        {foot ? <Text style={[type.caption, { fontSize: 11 }]}>{foot}</Text> : null}
      </View>
    </View>
  );
}

/** A level box for fast typing. Blank means "not entered"; 0 is a real level. Focus is kept while values update. */
export function LevelBox({ value, onChange, label, max, highlight }: { value?: number; onChange: (v: number | undefined) => void; label: string; max: number; highlight?: string }) {
  const [text, setText] = useState<string | null>(null);
  return (
    <TextInput value={text ?? (value === undefined ? '' : String(value))}
      onChangeText={(t) => { const c = t.replace(/[^0-9]/g, ''); setText(c); onChange(c === '' ? undefined : Math.min(max, parseInt(c, 10))); }}
      onBlur={() => setText(null)} keyboardType="number-pad" placeholder="–" placeholderTextColor={palette.textMuted} selectTextOnFocus accessibilityLabel={`${label} level`}
      style={{ minWidth: 0, flex: 1, borderWidth: 1, borderColor: highlight ?? palette.border, borderRadius: 8, paddingVertical: 7, color: palette.text, backgroundColor: palette.bg, textAlign: 'center', fontWeight: '700' }} />
  );
}
/** − n★ + control. Blank until set; starts at the family's first star rank. */
export function StarControl({ kind, value, onChange, label }: { kind: EquipKind; value?: number; onChange: (v: number | undefined) => void; label: string }) {
  const base = STAR_START[kind];
  const step = (d: 1 | -1) => { haptic(); const v = value === undefined ? (d > 0 ? base : undefined) : value + d; onChange(v === undefined || v < base ? undefined : Math.min(STAR_TOP, v)); };
  const btn = (d: 1 | -1) => <Pressable onPress={() => step(d)} hitSlop={4} accessibilityRole="button" accessibilityLabel={`${label}: one star ${d > 0 ? 'more' : 'less'}`} style={({ pressed }) => ({ minWidth: 34, minHeight: 36, alignItems: 'center', justifyContent: 'center', borderRadius: 8, backgroundColor: pressed ? palette.modal : 'transparent' })}><Text style={[type.heading, { color: palette.textSecondary }]}>{d > 0 ? '+' : '−'}</Text></Pressable>;
  return <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>{btn(-1)}<Text style={[type.caption, { color: value ? palette.warning : palette.textMuted, fontWeight: value ? '700' : '400' }]} accessibilityLabel={`${label} stars: ${value ?? 'not set'}`} noTranslate>{value ? `${value}★` : '★'}</Text>{btn(1)}</View>;
}

/** Days when the app's own scoring data says this category's materials earn points. Never a promise. */
export function EventOpportunities({ kind }: { kind: EquipKind }) {
  const events = useEvents();
  const aceLordAnchorWeek = useAppStore((s) => s.aceLordAnchorWeek);
  const rotationAnchorWeek = useAppStore((s) => s.rotationAnchorWeek);
  const item = SCORE_ITEMS.find((i) => i.id === SCORE_ITEM_FOR[kind]);
  const r = useMemo(() => (item ? itemScoring(item, events, new Date(), { aceLordAnchorWeek, rotationAnchorWeek }) : null), [item, events, aceLordAnchorWeek, rotationAnchorWeek]);
  if (!r || (!r.days.length && !r.royal.length)) return null;
  const d = (x?: Date) => (x ? x.toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' }) : 'not in the next 4 weeks');
  return (
    <View>
      {r.days.slice(0, 4).map((x) => (
        <Pressable key={`${x.eventId}${x.weekday}`} onPress={() => router.push(`/event/${x.eventId}` as never)} accessibilityRole="link" style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: palette.border }}>
          <View style={{ flex: 1 }}>
            <Text style={[type.body, { fontWeight: '700' }]}>{`${x.event} · ${x.weekday} · ${x.theme}`}</Text>
            <Text style={type.caption} numberOfLines={2}>{x.lines.join(' · ')}</Text>
          </View>
          <Badge label={d(x.next)} color={palette.cyan} />
          <ChevronRight size={16} color={palette.textMuted} />
        </Pressable>
      ))}
      {r.royal.length ? <Text style={[type.caption, { marginTop: 4 }]}>{`Royal Arms Race may also count, but only if a matching theme is drawn (random). Next Royal Arms Race day: ${d(r.royalNext)}.`}</Text> : null}
      <Text style={[type.caption, { marginTop: 4 }]}>From the scoring recorded in this app (UTC dates). Getting, spending and levelling are scored differently; check the event in game before you spend.</Text>
    </View>
  );
}

/** Small divider heading used across the Armoury. */
export function ArmHeading({ children, right, icon }: { children: string; right?: ReactNode; icon?: boolean }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: space.lg, marginBottom: space.xs }} accessibilityRole="header">
      {icon ? <Sparkles size={14} color={palette.amethyst} /> : null}
      <Text style={[type.heading, { color: palette.gold, fontFamily: 'Cinzel_700Bold', flex: 1 }]}>{children}</Text>
      {right}
    </View>
  );
}
export const troopTint = (f: TroopFocus) => (f === 'All' ? palette.cyan : troopColors[f]);
