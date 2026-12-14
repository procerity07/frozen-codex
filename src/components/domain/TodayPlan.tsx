import { Pressable, Text, View } from 'react-native';
import { router, type Href } from 'expo-router';
import { CalendarClock, ChevronRight, ClipboardCheck, Clock, Crown, Gift, Swords, TrendingUp } from 'lucide-react-native';
import type { LucideIcon } from 'lucide-react-native';
import { checklistTemplate } from '@/data/seed';
import { useEvents, useGiftCodes } from '@/store/useLiveData';
import { ROYAL_ARMS_RACE_ID, royalArmsRaceNow, todayThemes, type Anchors } from '@/lib/schedule';
import { useShallow } from 'zustand/react/shallow';
import { todayEventRows } from '@/lib/todayEvents';
import { useAppStore } from '@/store/useAppStore';
import { palette, radius, space, tint, type } from '@/theme';
import { Card, LiveDuration, ProgressBar, SectionHeader, haptic } from '@/components/ui';

/** `href` opens a screen; `onPress` runs an action instead. `until` adds a live countdown after the title. */
interface Step { icon: LucideIcon; color: string; title: string; detail: string; href?: Href; onPress?: () => void; until?: number; done?: boolean; progress?: number }

/** "What to do today": the day's actions in one list, each a tap away. */
export function TodayPlan({ now, onChecklist, upgrade }: { now: Date; onChecklist?: () => void; upgrade?: { title: string; detail: string; onPress: () => void } }) {
  const s = useAppStore(useShallow((x) => ({ aceLordAnchorWeek: x.aceLordAnchorWeek, rotationAnchorWeek: x.rotationAnchorWeek, allianceTimes: x.allianceTimes, claimedCodes: x.claimedCodes, checklist: x.checklist })));
  const events = useEvents();
  const giftCodes = useGiftCodes();
  const anchors: Anchors = { aceLordAnchorWeek: s.aceLordAnchorWeek, rotationAnchorWeek: s.rotationAnchorWeek };
  const steps: Step[] = [];

  // 1. Today's cycle theme (Ace Lord / Arms Race day).
  const theme = todayThemes(now, anchors, events)[0];
  if (theme) steps.push({ icon: Crown, color: palette.gold, title: `${theme.label}: ${theme.theme}`, detail: 'See what scores points today', href: `/event/${theme.eventId}` });

  // 2. Royal Arms Race slot right now.
  const r = royalArmsRaceNow(now, events);
  if (r) steps.push({ icon: Swords, color: palette.gold, title: `Royal Arms Race slot ${r.slot}`, detail: `One of: ${r.themes.slice(0, 3).join(', ')}…`, href: `/event/${ROYAL_ARMS_RACE_ID}` });

  // 3. Next event to start (your alliance's time if set).
  const next = todayEventRows(events, now, anchors, s.allianceTimes).find((r) => r.status === 'upcoming');
  if (next) steps.push({ icon: CalendarClock, color: palette.cyan, title: `${next.ev.name} starts in `, until: next.start.getTime(), detail: next.allianceTime ? "Your alliance's time" : 'Open for rules and rewards', href: `/event/${next.ev.id}` });

  // Next upgrade from the player's own levels.
  if (upgrade) steps.push({ icon: TrendingUp, color: palette.success, title: upgrade.title, detail: upgrade.detail, onPress: upgrade.onPress });

  // 4. Gift codes not redeemed yet.
  const open = giftCodes.filter((c) => c.status === 'active' && !s.claimedCodes.includes(c.code)).length;
  steps.push(open
    ? { icon: Gift, color: palette.success, title: `Redeem ${open} gift code${open === 1 ? '' : 's'}`, detail: 'Tap a code to copy it', href: '/tools/gift-codes' }
    : { icon: Gift, color: palette.success, title: 'All gift codes redeemed', detail: 'Check again later', href: '/tools/gift-codes', done: true });

  // 5. Daily checklist on the main castle.
  const todayKey = now.toISOString().slice(0, 10);
  const doneMap = s.checklist.dateKey === todayKey ? s.checklist.done : {};
  const items = checklistTemplate;
  const left = items.filter((i) => !doneMap[`main:${i.id}`]).length;
  steps.push({ icon: ClipboardCheck, color: palette.cyan, title: left ? `${left} daily task${left === 1 ? '' : 's'} left` : 'Daily checklist done', detail: 'Main castle · resets 00:00 UTC · tap to open', onPress: onChecklist, done: !left, progress: items.length ? (items.length - left) / items.length : 0 });

  return (
    <>
      <SectionHeader title="Your priorities today" subtitle="What to do next, each a tap away" />
      <Card style={{ paddingVertical: space.xs }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingVertical: space.sm }}>
          <Clock size={16} color={palette.cyan} />
          <Text style={[type.body, { flex: 1 }]}>Daily reset</Text>
          <LiveDuration style={[type.heading, { color: palette.cyan }]} until={Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1)} />
        </View>
        {steps.map((st, i) => (
          <Pressable key={st.title} onPress={() => { haptic(); if (st.onPress) st.onPress(); else if (st.href) router.push(st.href); }} accessibilityRole="button"
            style={({ pressed }) => [{ flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingVertical: space.sm, borderTopWidth: 1, borderTopColor: palette.border, opacity: st.done ? 0.55 : 1 }, pressed && { opacity: 0.7 }]}>
            <View style={{ width: 30, height: 30, borderRadius: radius.sm, alignItems: 'center', justifyContent: 'center', backgroundColor: tint(st.color, 0.14) }}>
              <st.icon size={16} color={st.color} />
            </View>
            <View style={{ flex: 1 }}>
              {st.until !== undefined ? <LiveDuration style={[type.body, { fontWeight: '600' }]} numberOfLines={2} prefix={st.title} until={st.until} /> : <Text style={[type.body, { fontWeight: '600' }]} numberOfLines={2}>{st.title}</Text>}
              <Text style={type.caption} numberOfLines={1}>{st.detail}</Text>
              {st.progress !== undefined ? <View style={{ marginTop: 4 }}><ProgressBar ratio={st.progress} color={st.progress >= 1 ? palette.success : palette.gold} height={4} /></View> : null}
            </View>
            {st.href || st.onPress ? <ChevronRight size={16} color={palette.textMuted} /> : null}
          </Pressable>
        ))}
      </Card>
    </>
  );
}
