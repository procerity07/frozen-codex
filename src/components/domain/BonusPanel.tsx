import { useMemo, useState } from 'react';
import { Pressable, Switch, Text, View } from 'react-native';
import { router, type Href } from 'expo-router';
import { ChevronDown, ChevronRight, Gauge } from 'lucide-react-native';
import { palette, space, type } from '@/theme';
import { Badge, Card, Row } from '@/components/ui';
import { useAppStore } from '@/store/useAppStore';
import { effectiveBuild, EMPTY_BONUS_SETTINGS, formatSeconds, ORIGIN_LABEL, resolve, type BonusCategory, type Line, type Origin, type Resolved } from '@/lib/bonuses';

export const ORIGIN_COLOR: Record<Origin, string> = { recorded: palette.cyan, planner: palette.textSecondary, custom: palette.gold, temporary: palette.warning };
const STACK_LABEL = { verified: 'Formula verified in-game', assumed: 'Formula assumed, not verified', unknown: 'Formula unknown' } as const;
const REASON = { expired: 'expired', off: 'switched off', duplicate: 'already in your Lord Details total', invalid: 'not a valid value', 'not-recorded': 'not recorded: shown as unknown, not as zero' } as const;

export const useBonusSettings = () => useAppStore((s) => s.bonusSettings) ?? EMPTY_BONUS_SETTINGS;

/** Which calculator context a bonus category belongs to (where "Use base values" is remembered). */
export type BonusContext = 'build' | 'research' | 'train' | 'heal';
export const CONTEXT_OF: Partial<Record<BonusCategory, BonusContext>> = { buildSpeed: 'build', buildCost: 'build', researchSpeed: 'research', researchCost: 'research', trainSpeed: 'train', trainCost: 'train', healSpeed: 'heal' };
/** Saved Lord Details totals count only when switched on and not set to base values for this context. */
function useContextSettings(ctx: BonusContext | undefined) {
  const settings = useBonusSettings();
  const base = useAppStore((s) => s.bonusBase);
  return useMemo(() => (ctx && base?.includes(ctx) && settings.includeRecorded ? { ...settings, includeRecorded: false } : settings), [settings, base, ctx]);
}

/** Construction bonuses for every construction calculator (Citadel, buildings, next upgrades). */
export function useEffectiveBuild() {
  const b = useAppStore((s) => s.citadel.bonuses);
  const recorded = useAppStore((s) => s.myStats);
  const settings = useContextSettings('build');
  const minute = Math.floor(Date.now() / 60_000); // temporary bonuses run out on their own
  return useMemo(() => effectiveBuild(b, recorded, settings, minute * 60_000), [b, recorded, settings, minute]);
}

/** Any one category, with the parts typed into a calculator. */
export function useResolved(category: BonusCategory, planner: Line[] = []) {
  const recorded = useAppStore((s) => s.myStats);
  const settings = useContextSettings(CONTEXT_OF[category]);
  const key = JSON.stringify(planner);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  return useMemo(() => resolve(category, { recorded, planner, settings, now: Date.now() }), [category, recorded, settings, key]);
}

const pct = (v: number) => `${Math.round(v * 10) / 10}%`;

function Lines({ r, sign }: { r: Resolved; sign: '+' | '−' }) {
  const now = Date.now();
  return (
    <View style={{ gap: 4, marginTop: space.xs }}>
      {r.applied.map((l, i) => (
        <Row key={i} gap={space.sm} style={{ alignItems: 'center' }}>
          <Text style={[type.caption, { flex: 1, color: palette.text }]}>{l.label}{l.resource ? ` · ${l.resource}` : ''}{l.expiresAt ? ` · ${formatSeconds(Math.max(0, Math.round((l.expiresAt - now) / 1000)))} left` : ''}</Text>
          <Badge label={ORIGIN_LABEL[l.origin]} color={ORIGIN_COLOR[l.origin]} />
          <Text style={[type.caption, { width: 56, textAlign: 'right', color: palette.text }]}>{sign}{pct(l.value)}</Text>
        </Row>
      ))}
      {r.skipped.map((s, i) => <Text key={`s${i}`} style={[type.caption, { color: palette.textMuted }]}>Not used: {s.label} ({REASON[s.reason]})</Text>)}
      <Text style={[type.caption, { color: r.stacking === 'verified' ? palette.success : palette.warning }]}>{STACK_LABEL[r.stacking]}. {r.note}</Text>
    </View>
  );
}

/**
 * Compact summary of the bonuses a calculator is using, with the details folded away.
 * `extra` shows a second category (e.g. cost cuts next to speed).
 */
export function BonusPanel({ r, extra }: { r: Resolved; extra?: Resolved }) {
  const [open, setOpen] = useState(false);
  const settings = useBonusSettings();
  const setSettings = useAppStore((s) => s.setBonusSettings);
  const costText = (x: Resolved) => {
    const vals = Object.values(x.byResource ?? {});
    const max = Math.max(0, ...vals); const min = Math.min(...vals);
    if (!max) return 'no cost cut';
    return max === min ? `cost −${pct(max)}` : `cost −${pct(min)} to −${pct(max)}`;
  };
  const summary = [r.total ? `+${pct(r.total)} speed` : 'no speed bonus', extra ? costText(extra) : ''].filter(Boolean).join(' · ');
  const n = r.applied.length + (extra?.applied.length ?? 0);
  return (
    <Card style={{ marginTop: space.sm, paddingVertical: space.sm }}>
      <Pressable onPress={() => setOpen(!open)} accessibilityRole="button" accessibilityState={{ expanded: open }}>
        <Row gap={space.sm} style={{ alignItems: 'center' }}>
          <Gauge size={16} color={palette.cyan} />
          <View style={{ flex: 1 }}>
            <Text style={type.body}>Bonuses: {summary}</Text>
            <Text style={type.caption}>{n} applied{r.unknown || extra?.unknown ? ' · some not recorded' : ''}{r.stacking !== 'verified' ? ' · estimate' : ''}</Text>
          </View>
          {open ? <ChevronDown size={16} color={palette.textMuted} /> : <ChevronRight size={16} color={palette.textMuted} />}
        </Row>
      </Pressable>
      {open ? (
        <View style={{ marginTop: space.sm }}>
          <Lines r={r} sign="+" />
          {extra ? <><Text style={[type.caption, { marginTop: space.sm, color: palette.text }]}>Cost cuts</Text><Lines r={extra} sign="−" /></> : null}
          <Row gap={space.sm} style={{ alignItems: 'center', marginTop: space.sm }}>
            <Text style={[type.caption, { flex: 1 }]}>Use my recorded Lord Details totals (they replace the parts above that they already include)</Text>
            <Switch accessibilityLabel="Use my recorded Lord Details totals" value={settings.includeRecorded} onValueChange={(v) => setSettings({ ...settings, includeRecorded: v })} trackColor={{ true: palette.cyan, false: palette.border }} thumbColor={palette.text} />
          </Row>
          <Pressable onPress={() => router.push(`/tools/bonuses?cat=${r.category}` as Href)} accessibilityRole="link" style={{ marginTop: space.sm }}>
            <Text style={[type.body, { color: palette.cyan }]}>Add temporary or custom bonuses ›</Text>
          </Pressable>
          <Text style={[type.caption, { marginTop: 4, color: palette.textMuted }]}>Personal values for your own calculations only. They never change the app's game data.</Text>
        </View>
      ) : null}
    </Card>
  );
}
