/** Shared pieces for the event pages: page context, section headings, line renderers and small actions. */
import { createContext, useContext, type ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';
import type { LucideIcon } from 'lucide-react-native';
import type { TodayRow } from '@/lib/todayEvents';
import type { EventCaps, EventStage, EventTab } from '@/lib/eventCapabilities';
import { InfoLines, PointRows, toPointRows } from '@/components/domain/GameUI';
import { palette, radius, space, type } from '@/theme';

export interface EventCtx {
  caps: EventCaps;
  now: Date;
  run: TodayRow | null;
  live: boolean;
  /** The stage that is actually on now (null when not live or the event has no stages). */
  current: EventStage | null;
  /** The stage being looked at (defaults to current, else the first). */
  selected: EventStage | null;
  setSelected: (key: string | null) => void;
  goTab: (tab: EventTab) => void;
  /** The schedule depends on the realm week and the player hasn't confirmed it. */
  expected: boolean;
  /** Score typed in for the selected stage (not saved unless the player saves it). */
  scores: Record<string, number>;
  setScore: (scoreKey: string, n: number) => void;
}

const Ctx = createContext<EventCtx | null>(null);
export const EventCtxProvider = Ctx.Provider;
export function useEventCtx(): EventCtx {
  const c = useContext(Ctx);
  if (!c) throw new Error('useEventCtx outside an event page');
  return c;
}

/** Section heading: gold small caps with a short rule, no box. */
export function Heading({ title, sub, icon: Icon, right }: { title: string; sub?: string; icon?: LucideIcon; right?: ReactNode }) {
  return (
    <View style={{ marginTop: space.lg, marginBottom: space.sm }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        {Icon ? <Icon size={16} color={palette.gold} /> : <View style={{ width: 14, height: 2, backgroundColor: palette.gold, borderRadius: 1 }} />}
        <Text accessibilityRole="header" style={{ flex: 1, color: palette.gold, fontFamily: 'Cinzel_700Bold', fontSize: 15, letterSpacing: 0.6 }}>{title}</Text>
        {right}
      </View>
      {sub ? <Text style={[type.caption, { marginTop: 2 }]}>{sub}</Text> : null}
    </View>
  );
}

/** A quiet panel used for the one or two things on a tab that deserve a frame. */
export function Panel({ children, accent, style }: { children: ReactNode; accent?: string; style?: object }) {
  return (
    <View style={[{ backgroundColor: palette.surface, borderRadius: radius.lg, borderWidth: 1, borderColor: palette.border, padding: space.md }, accent ? { borderLeftWidth: 3, borderLeftColor: accent } : null, style]}>
      {children}
    </View>
  );
}

export function TextAction({ label, onPress, icon: Icon, primary }: { label: string; onPress: () => void; icon?: LucideIcon; primary?: boolean }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" hitSlop={4}
      style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 36, paddingHorizontal: 12, borderRadius: radius.md, borderWidth: 1,
        borderColor: primary ? palette.gold : palette.cyanLine, backgroundColor: primary ? palette.goldDim : 'transparent', opacity: pressed ? 0.75 : 1 })}>
      {Icon ? <Icon size={15} color={primary ? palette.gold : palette.cyan} /> : null}
      <Text style={[type.caption, { color: primary ? palette.gold : palette.cyan, fontWeight: '700' }]}>{label}</Text>
    </Pressable>
  );
}

export function Bullets({ items, color = palette.gold }: { items: string[]; color?: string }) {
  return (
    <View style={{ gap: 6 }}>
      {items.map((t, i) => (
        <View key={i} style={{ flexDirection: 'row', alignItems: 'flex-start' }}>
          <Text style={[type.body, { color, width: 16 }]}>•</Text>
          <Text style={[type.body, { flex: 1 }]}>{t}</Text>
        </View>
      ))}
    </View>
  );
}

export function Numbered({ items }: { items: string[] }) {
  return (
    <View style={{ gap: 8 }}>
      {items.map((t, i) => (
        <View key={i} style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 10 }}>
          <View style={{ width: 22, height: 22, borderRadius: 11, borderWidth: 1, borderColor: palette.goldLine, alignItems: 'center', justifyContent: 'center' }}>
            <Text style={[type.caption, { color: palette.gold, fontWeight: '700' }]}>{i + 1}</Text>
          </View>
          <Text style={[type.body, { flex: 1 }]}>{t}</Text>
        </View>
      ))}
    </View>
  );
}

/** Scoring lines: "A 20,000 · B 10,000" becomes aligned rows; anything else keeps its original wording. */
export function ScoreLines({ lines, query = '' }: { lines: string[]; query?: string }) {
  const q = query.trim().toLowerCase();
  const loose: string[] = [];
  const blocks: ReactNode[] = [];
  lines.forEach((sc, i) => {
    const clean = sc.replace(/\s*\(in-game\)/g, '');
    const head = clean.includes(':') ? clean.split(':')[0]! : '';
    const useHead = head && head.length < 50;
    let rows = toPointRows(useHead ? clean.slice(head.length + 1) : clean);
    if (rows && q && !(useHead && head.toLowerCase().includes(q))) rows = rows.filter((r) => r.label.toLowerCase().includes(q));
    if (rows) {
      if (rows.length) blocks.push(<View key={i}>{useHead ? <Text style={[type.caption, { color: palette.gold, fontWeight: '700', marginBottom: 4 }]}>{head}</Text> : null}<PointRows rows={rows} /></View>);
    } else if (!q || clean.toLowerCase().includes(q)) loose.push(sc);
  });
  return (
    <View style={{ gap: space.sm }}>
      {blocks}
      {loose.length ? <InfoLines lines={loose} panel={false} /> : null}
    </View>
  );
}

/** "Viewing Day 5 · today is Day 3" so a browsed stage is never mistaken for today's. */
export function StageContext() {
  const { selected, current, live, expected } = useEventCtx();
  if (!selected) return null;
  const isCurrent = current?.key === selected.key;
  const msg = isCurrent
    ? `${expected ? 'Expected today' : 'Today'}: ${selected.label}${selected.weekday ? ` (${selected.weekday})` : ''}`
    : current
      ? `Viewing ${selected.label}${selected.weekday ? ` (${selected.weekday})` : ''} · today is ${current.label}. For planning, not for today.`
      : `Viewing ${selected.label}${selected.weekday ? ` (${selected.weekday})` : ''}. ${live ? '' : 'The event is not running now; this is for reference.'}`;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: space.sm, marginBottom: space.sm }}>
      <Text style={[type.caption, { color: isCurrent ? palette.success : palette.textSecondary, flexShrink: 1 }]}>{msg}</Text>
    </View>
  );
}
