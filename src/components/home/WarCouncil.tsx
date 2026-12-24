import { useFocusItems } from './TodaysFocus';
import { CycleNotice } from '@/components/domain/CycleNotice';
/** The War Council: use now / save / prepare advice from verified cycle data, plus a three-day outlook. */
import { useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { router, type Href } from 'expo-router';
import { Map as MapIcon } from 'lucide-react-native';
import { useShallow } from 'zustand/react/shallow';
import type { BagItem } from '@/types/game';
import { useEvents } from '@/store/useLiveData';
import { useAppStore } from '@/store/useAppStore';
import { useNow } from '@/store/useNow';
import { eventPrep } from '@/lib/eventPrep';
import { eventsOn } from '@/lib/schedule';
import { msUntilUtcMidnight } from '@/lib/time';
import { buildCouncil, COUNCIL_LABEL, type CouncilKind } from '@/lib/warCouncil';
import { haptic } from '@/components/ui';
import { palette, radius, space, tint, type } from '@/theme';
import { Empty, Section, TextAction } from './Section';
import { CODEX_SPOT } from '@/components/domain/codexArt';
import { applyStrategyToCouncil } from '@/lib/strategy/adapters';
import { useStrategyView } from '@/components/strategy/useStrategy';

const VIOLET = '#A78BFA';
const KIND_COLOR: Record<CouncilKind, string> = { use: palette.success, save: palette.gold, prepare: VIOLET, unknown: palette.textSecondary };
const DAY = 86_400_000;
const WD = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function WarCouncil({ limit = 3 }: { limit?: number }) {
  const now = useNow(60_000);
  const s = useAppStore(useShallow((x) => ({ al: x.aceLordAnchorWeek, rot: x.rotationAnchorWeek, wish: Object.keys(x.wishlist ?? {}).length, equip: Object.keys(x.citadel?.equipGoals ?? {}).length })));
  const events = useEvents();
  const [all, setAll] = useState(false);
  const { items: rawItems, outlook } = useMemo(() => {
    const anchors = { aceLordAnchorWeek: s.al, rotationAnchorWeek: s.rot };
    const nextDay = (n: number) => new Date(now.getTime() + msUntilUtcMidnight(now) + (n - 1) * DAY + 60_000);
    const today = eventsOn(events, now, anchors);
    const todayIds = new Set(today.map((e) => e.id));
    const tomorrow = eventsOn(events, nextDay(1), anchors).filter((e) => e.category !== 'Core Cycle' && !todayIds.has(e.id));
    const groups = new Set<BagItem['group']>([...(s.wish ? ['Shards', 'Scrolls', 'Bond'] as const : []), ...(s.equip ? ['Essences'] as const : [])]);
    const list = buildCouncil({ prep: eventPrep(now, s.al), tomorrowStarts: tomorrow, goalGroups: groups });
    const days = [0, 1, 2].map((n) => { const d = n ? nextDay(n) : now; return { label: n === 0 ? 'Today' : n === 1 ? 'Tomorrow' : WD[d.getUTCDay()]!, names: eventsOn(events, d, anchors).filter((e) => e.category !== 'Core Cycle').map((e) => e.name) }; });
    return { items: list, outlook: days };
  }, [events, now, s.al, s.rot, s.wish, s.equip]);
  // Today's Focus covers immediate actions: a "use today" tip for an event it already lists is left out here.
  // Save and prepare advice has its own later deadline, so it always stays.
  const focusEvents = new Set(useFocusItems().filter((f) => f.ref.kind === 'event').map((f) => f.ref.id));
  // With Personal Strategy set up, advice follows it (items it protects are shown as saved, with its reason).
  const view = useStrategyView();
  const items = applyStrategyToCouncil(rawItems, view).filter((x) => !(x.kind === 'use' && focusEvents.has(x.event.id)));
  const shown = all ? items : items.slice(0, limit);
  const counts = (['use', 'save', 'prepare'] as const).map((k) => [k, items.filter((x) => x.kind === k).length] as const).filter(([, n]) => n);
  return (
    <Section id="council" title="The War Council" icon={MapIcon} accent={VIOLET} art={CODEX_SPOT.warCouncil} summary={counts.length ? counts.map(([k, n]) => `${n} ${COUNCIL_LABEL[k].toLowerCase()}`).join(' · ') : 'Nothing to prepare'}>
      <CycleNotice />
      {items.length === 0 ? <Empty text="No verified advice for this cycle day. Points that come from actions, not items, aren't listed here." /> : null}
      {shown.map((it, i) => (
        <Pressable key={it.id} onPress={() => { haptic(); router.push(it.href as Href); }} accessibilityRole="link" accessibilityLabel={`${COUNCIL_LABEL[it.kind]}: ${it.subject}. ${it.action}. ${it.why} ${it.status} data.`}
          style={({ pressed }) => ({ paddingVertical: space.sm, borderTopWidth: i ? 1 : 0, borderTopColor: palette.border, opacity: pressed ? 0.75 : 1 })}>
          <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', columnGap: 6 }}>
            <View style={{ paddingHorizontal: 6, paddingVertical: 1, borderRadius: radius.sm, backgroundColor: tint(KIND_COLOR[it.kind], 0.16) }}>
              <Text style={[type.caption, { color: KIND_COLOR[it.kind], fontWeight: '700', fontSize: 11 }]}>{COUNCIL_LABEL[it.kind].toUpperCase()}</Text>
            </View>
            <Text style={[type.body, { fontWeight: '700', flexShrink: 1 }]}>{it.subject}</Text>
          </View>
          <Text style={[type.caption, { color: palette.text, marginTop: 2 }]}>{it.action}{it.when ? ` · ${it.when}` : ''}</Text>
          <Text style={type.caption}>{it.why}</Text>
          <Text style={[type.caption, { color: palette.textMuted }]}>{`${it.event.name} · ${it.status} data`}</Text>
        </Pressable>
      ))}
      {items.length > limit ? <TextAction label={all ? 'Show fewer' : `Show all ${items.length}`} onPress={() => setAll(!all)} /> : null}
      <View style={{ flexDirection: 'row', gap: space.xs, marginTop: space.sm }} accessibilityLabel="Next three days">
        {outlook.map((d) => (
          <View key={d.label} style={{ flex: 1, minWidth: 0, padding: space.sm, borderRadius: radius.md, backgroundColor: palette.bg, borderWidth: 1, borderColor: palette.border }}>
            <Text style={[type.caption, { color: VIOLET, fontWeight: '700' }]}>{d.label}</Text>
            <Text style={type.caption} numberOfLines={3}>{d.names.length ? d.names.slice(0, 3).join(', ') + (d.names.length > 3 ? ` +${d.names.length - 3}` : '') : 'No scheduled events'}</Text>
          </View>
        ))}
      </View>
    </Section>
  );
}
