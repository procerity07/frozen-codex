/** Today's Focus: the top three things to do, from the deterministic engine in lib/homeFocus. */
import { useMemo, useState } from 'react';
import { Pressable, Text, View, useWindowDimensions } from 'react-native';
import { router, type Href } from 'expo-router';
import { Check, Compass, Info, MoreHorizontal, X } from 'lucide-react-native';
import { useShallow } from 'zustand/react/shallow';
import { eventCurrencies } from '@/data/seed';
import { useEvents, useGiftCodes } from '@/store/useLiveData';
import { useAppStore } from '@/store/useAppStore';
import { useNow } from '@/store/useNow';
import { royalArmsRaceNow, scheduleCertainty, todayThemes } from '@/lib/schedule';
import { todayEventRows } from '@/lib/todayEvents';
import { applyFocusState, buildFocus, nextUtcReset, PRIORITY_LABEL, type FocusItem } from '@/lib/homeFocus';
import { useNextSteps } from '@/components/domain/NextSteps';
import { LiveDuration, haptic } from '@/components/ui';
import { palette, radius, space, tint, type } from '@/theme';
import { Empty, Section, TextAction } from './Section';
import { useGoalRows } from '@/components/domain/GoalsCard';
import { normaliseLayout, orderGoals } from '@/lib/homeLayout';

const STEP_HREF = (key: string): string =>
  key === 'troop' ? '/profile' : key.startsWith('b.') ? '/tools/buildings' : key === 'citadel' ? '/tools/citadel' : key.startsWith('e.') ? `/progression?view=Equipment&armoury=${key.slice(2)}` : '/progression';
const P_COLOR = { 1: palette.danger, 2: palette.gold, 3: palette.success, 4: palette.cyan, 5: palette.textSecondary } as const;
const CONF: Record<FocusItem['confidence'], string> = { verified: 'Verified', community: 'Community data', estimate: 'Estimate', player: 'From your entries' };

/** Builds the focus list once per half minute (deadlines are fixed timestamps, so countdown ticks never reorder it). */
export function useFocusItems(): FocusItem[] {
  const now = useNow(30_000);
  const s = useAppStore(useShallow((x) => ({ al: x.aceLordAnchorWeek, rot: x.rotationAnchorWeek, alliance: x.allianceTimes, claimed: x.claimedCodes, confirmed: x.cycleConfirmed })));
  const events = useEvents();
  const codes = useGiftCodes();
  const allSteps = useNextSteps();
  const goals = useGoalRows();
  const layout = normaliseLayout(useAppStore((x) => x.homeLayout));
  // My Kingdom already shows its primary goal; don't repeat the same task here.
  const primary = layout.hidden.includes('kingdom') ? undefined : orderGoals(goals, layout)[0]?.key;
  const steps = useMemo(() => allSteps.filter((x) => !primary || (x.key !== primary && x.key !== `e.${primary}`)), [allSteps, primary]);
  return useMemo(() => {
    const anchors = { aceLordAnchorWeek: s.al, rotationAnchorWeek: s.rot };
    const conf = new Map(events.map((e) => [e.id, e.confidence]));
    return buildFocus({
      now, rows: todayEventRows(events, now, anchors, s.alliance), currencies: eventCurrencies, themes: todayThemes(now, anchors, events).slice(0, 1),
      royal: royalArmsRaceNow(now, events), eventConfidence: (id) => conf.get(id), cycleConfirmed: s.confirmed,
      predicted: (id) => { const e = events.find((x) => x.id === id); return !!e && scheduleCertainty(e, s.confirmed) !== 'confirmed'; },
      // The troop pick is a setup step: while the setup card is showing, it lives there instead.
      steps: steps.map((x) => ({ key: x.key, title: x.title, detail: x.detail, href: STEP_HREF(x.key) })),
      openCodes: codes.filter((c) => c.status === 'active' && !s.claimed.includes(c.code)).length,
    });
  }, [now, events, codes, steps, s.al, s.rot, s.alliance, s.claimed, s.confirmed]);
}

export function TodaysFocus({ limit = 3 }: { limit?: number }) {
  const items = useFocusItems();
  const state = useAppStore((x) => x.homeFocus ?? {});
  const setFocus = useAppStore((x) => x.setFocusState);
  const restore = useAppStore((x) => x.restoreFocus);
  const [all, setAll] = useState(false);
  const [showDone, setShowDone] = useState(false);
  const { open, done, dismissed } = applyFocusState(items, state, Date.now());
  const shown = all ? open : open.slice(0, limit);
  const summary = open.length ? `${open.length} thing${open.length === 1 ? '' : 's'} to do` : 'All caught up';
  return (
    <Section id="focus" title="Today's Focus" icon={Compass} summary={summary}>
      {open.length === 0 ? <Empty text={items.length ? "You're all caught up for now. New priorities appear at the reset or when an event starts." : 'Nothing needs your attention right now.'} /> : null}
      {shown.map((it, i) => <FocusRow key={it.id} it={it} first={i === 0} onDone={() => setFocus(it.id, 'done', it.boundary)} onDismiss={() => setFocus(it.id, 'dismissed', it.boundary)} />)}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: space.md }}>
        {open.length > limit ? <TextAction label={all ? 'Show fewer' : `View all ${open.length}`} onPress={() => setAll(!all)} /> : null}
        {done.length ? <TextAction label={showDone ? 'Hide completed' : `${done.length} completed`} color={palette.textSecondary} onPress={() => setShowDone(!showDone)} /> : null}
        {dismissed.length ? <TextAction label={`Restore ${dismissed.length} dismissed`} color={palette.textSecondary} onPress={restore} /> : null}
      </View>
      {showDone ? done.map((it) => (
        <View key={it.id} style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingVertical: 4 }}>
          <Check size={14} color={palette.success} />
          <Text style={[type.caption, { flex: 1, textDecorationLine: 'line-through' }]} numberOfLines={1}>{it.title}</Text>
          <TextAction label="Undo" onPress={() => setFocus(it.id, null, 0)} a11y={`Undo completed: ${it.title}`} />
        </View>
      )) : null}
    </Section>
  );
}

function FocusRow({ it, first, onDone, onDismiss }: { it: FocusItem; first: boolean; onDone: () => void; onDismiss: () => void }) {
  const [why, setWhy] = useState(false);
  const [more, setMore] = useState(false);
  // A deadline at the daily reset is labelled as such instead of repeating the reset countdown shown above.
  const atReset = !!it.deadline && it.priority !== 4 && Math.abs(it.deadline - nextUtcReset(new Date())) < 60_000;
  const c = P_COLOR[it.priority];
  return (
    <View style={{ paddingVertical: space.sm, borderTopWidth: first ? 0 : 1, borderTopColor: palette.border }}>
      <View style={{ flexDirection: 'row', gap: space.sm, alignItems: 'flex-start' }}>
        <View style={{ width: 3, alignSelf: 'stretch', borderRadius: 2, backgroundColor: c }} />
        <Pressable style={{ flex: 1, minWidth: 0 }} onPress={() => { haptic(); router.push(it.action.href as Href); }} accessibilityRole="link" accessibilityLabel={`${PRIORITY_LABEL[it.priority]}: ${it.title}. ${it.why}`}>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 6 }}>
            <View style={{ paddingHorizontal: 6, paddingVertical: 1, borderRadius: radius.sm, backgroundColor: tint(c, 0.14) }}><Text style={[type.caption, { color: c, fontWeight: '700', fontSize: 11 }]}>{PRIORITY_LABEL[it.priority].toUpperCase()}</Text></View>
            {atReset ? <Text style={[type.caption, { color: palette.textSecondary }]}>until daily reset</Text> : it.deadline ? <LiveDuration style={[type.caption, { color: palette.textSecondary, fontVariant: ['tabular-nums'] }]} prefix={it.priority === 4 ? 'starts in ' : 'ends in '} until={it.deadline} /> : null}
          </View>
          <Text style={[type.body, { fontWeight: '700', marginTop: 2 }]}>{it.title}</Text>
          <Text style={type.caption}>{it.why}</Text>
        </Pressable>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: space.xs, marginTop: 6, marginLeft: 11 }}>
        <Pressable onPress={() => { haptic(); router.push(it.action.href as Href); }} accessibilityRole="button" style={({ pressed }) => ({ paddingHorizontal: space.md, paddingVertical: 6, borderRadius: radius.md, backgroundColor: first ? palette.gold : palette.modal, opacity: pressed ? 0.8 : 1, minHeight: 32, justifyContent: 'center' })}>
          <Text style={[type.caption, { color: first ? palette.bg : palette.text, fontWeight: '700' }]}>{it.action.label}</Text>
        </Pressable>
        <Mini icon={Check} label="Done" a11y={`Mark done: ${it.title}`} onPress={onDone} />
        <Mini icon={MoreHorizontal} label="More" a11y={`More options: ${it.title}`} onPress={() => setMore(!more)} expanded={more} />
      </View>
      {more ? (
        <View accessibilityRole="menu" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.xs, marginTop: 6, marginLeft: 11 }}>
          <Mini icon={Info} label={why ? 'Hide reason' : 'Why this?'} a11y={`Why this: ${it.title}`} onPress={() => setWhy(!why)} expanded={why} wide role="menuitem" />
          <Mini icon={X} label="Dismiss for today" a11y={`Dismiss for now: ${it.title}`} onPress={() => { setMore(false); onDismiss(); }} wide role="menuitem" />
        </View>
      ) : null}
      {why ? (
        <View style={{ marginTop: 6, marginLeft: 11, padding: space.sm, borderRadius: radius.md, backgroundColor: palette.bg }}>
          <Text style={type.caption}>{it.source}</Text>
          <Text style={[type.caption, { marginTop: 2 }]}>{`Data: ${CONF[it.confidence]}. ${it.priority === 3 ? 'Progress is not read from the game, so mark it done yourself.' : ''}`}</Text>
          <Text style={[type.caption, { marginTop: 2 }]}>Done or dismissed items come back after {it.boundary - Date.now() < 86_400_000 && it.priority !== 4 && it.priority !== 1 ? 'the daily reset' : 'this event window'}.</Text>
        </View>
      ) : null}
    </View>
  );
}

function Mini({ icon: Icon, label, a11y, onPress, expanded, wide, role = 'button' }: { icon: typeof Check; label: string; a11y: string; onPress: () => void; expanded?: boolean; wide?: boolean; role?: 'button' | 'menuitem' }) {
  // Narrow phones: icon-only buttons (the accessible name still says what they do).
  const narrow = useWindowDimensions().width < 430 && !wide;
  return (
    <Pressable onPress={() => { haptic(); onPress(); }} accessibilityRole={role} accessibilityLabel={a11y} accessibilityState={expanded === undefined ? undefined : { expanded }} hitSlop={4}
      style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, minHeight: 36, minWidth: 40, justifyContent: 'center', borderRadius: radius.md, borderWidth: 1, borderColor: palette.border, opacity: pressed ? 0.7 : 1 })}>
      <Icon size={narrow ? 15 : 13} color={palette.textSecondary} />
      {narrow ? null : <Text style={[type.caption, { color: palette.textSecondary }]}>{label}</Text>}
    </Pressable>
  );
}
