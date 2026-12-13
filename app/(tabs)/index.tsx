import { useRef, useState } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { router, type Href } from 'expo-router';
import { Check, Gift, Hourglass, LayoutGrid, Plus, Timer, Trash } from 'lucide-react-native';
import type { LucideIcon } from 'lucide-react-native';
import { checklistTemplate, royalArmsRace } from '@/data/seed';
import { useEvents } from '@/store/useLiveData';
import { palette, radius, space, tint, type } from '@/theme';
import { Badge, Card, Chip, ChipRow, CollapsibleSection, ProgressBar, Field, IconButton, LiveDuration, Row, Screen, SectionHeader, haptic, FadeView } from '@/components/ui';
import { useAppStore } from '@/store/useAppStore';
import { useNow } from '@/store/useNow';
import { royalSlot, utcWeekday } from '@/lib/time';
import { eventsOn, todayThemes } from '@/lib/schedule';
import { scheduleCooldown, ensurePermission } from '@/services/notifications';
import { UpdateBanner } from '@/components/domain/UpdateBanner';
import { AutoWhatsNew, Dashboard } from '@/components/domain/Dashboard';
import { CycleWeekPicker } from '@/components/domain/CycleWeekPicker';
import { TodayEvents } from '@/components/domain/TodayEvents';
import { TodayPlan } from '@/components/domain/TodayPlan';
import { GetStarted, useSetupDone } from '@/components/domain/GetStarted';
import { NextSteps } from '@/components/domain/NextSteps';
import { GameTabs } from '@/components/domain/GameUI';
import { EventPrepCard } from '@/components/domain/EventPrepCard';

const TOOLS: { label: string; sub: string; icon: LucideIcon; href: Href; color: string }[] = [
  { label: 'Gift Code Vault', sub: 'Copy & redeem', icon: Gift, href: '/tools/gift-codes', color: palette.gold },
  { label: 'Hive Planner', sub: 'Plan your alliance hive', icon: LayoutGrid, href: '/tools/hive', color: palette.cyan },
];

export default function HomeScreen() {
  const [tab, setTab] = useState<'today' | 'week'>('today');
  // A slow clock: lists and day changes only need updating every half minute. Countdowns tick on their own (LiveDuration).
  const now = useNow(30_000);
  const s = useAppStore(useShallow((x) => ({ aceLordAnchorWeek: x.aceLordAnchorWeek, rotationAnchorWeek: x.rotationAnchorWeek })));
  const setupDone = useSetupDone();
  const scroll = useRef<{ scrollTo: (o: { y: number; animated?: boolean }) => void } | null>(null);
  const [checklistOpen, setChecklistOpen] = useState(false);
  const checklistY = useRef(0);
  const todayY = useRef(0);
  const openChecklist = () => {
    setChecklistOpen(true);
    // Wait a frame for the opened list to lay out, then scroll its header to the top.
    setTimeout(() => scroll.current?.scrollTo({ y: Math.max(0, todayY.current + checklistY.current - 8), animated: true }), 60);
  };
  const events = useEvents();
  const anchors = { aceLordAnchorWeek: s.aceLordAnchorWeek, rotationAnchorWeek: s.rotationAnchorWeek };
  const themes = todayThemes(now, anchors);
  const weekday = utcWeekday(now);
  const todayEvents = eventsOn(events, now, anchors).filter((e) => e.category !== 'Core Cycle');
  const slot = royalSlot(now);
  const rar = ['Thu', 'Fri', 'Sat'].includes(weekday) ? royalArmsRace.find((r) => r.slot === slot) : undefined;

  const quickTools = (
    <>
      <SectionHeader title="Quick tools" />
      <View style={st.grid}>
        {TOOLS.map((t) => (
          <Pressable key={t.label} onPress={() => { haptic(); router.push(t.href); }} style={({ pressed }) => [st.tool, pressed && { opacity: 0.75 }]} accessibilityRole="button">
            <View style={[st.toolIcon, { backgroundColor: tint(t.color, 0.14) }]}><t.icon size={18} color={t.color} /></View>
            <Text style={[type.body, { fontWeight: '600' }]} numberOfLines={1}>{t.label}</Text>
            <Text style={type.caption} numberOfLines={1}>{t.sub}</Text>
          </Pressable>
        ))}
      </View>
    </>
  );

  return (
    <Screen scrollTop scrollRef={scroll}>
      <UpdateBanner />
      <AutoWhatsNew />
      <GameTabs tabs={[{ key: 'today' as const, label: 'Today' }, { key: 'week' as const, label: 'Week' }]} value={tab} onChange={setTab} />
      {tab === 'today' ? (<FadeView key="today"><View onLayout={(e) => { todayY.current = e.nativeEvent.layout.y; }}>
      <GetStarted />
      {/* Once setup is done, what needs doing today comes first; long-term upgrade tips go below it. */}
      {setupDone ? null : <NextSteps />}
      {setupDone ? null : quickTools}
      <TodayPlan now={now} onChecklist={openChecklist} />
      <TodayEvents now={now} />
      <EventPrepCard now={now} />
      <View onLayout={(e) => { checklistY.current = e.nativeEvent.layout.y; }}>
        <DailyChecklist now={now} open={checklistOpen} onOpenChange={setChecklistOpen} />
      </View>
      {setupDone ? <NextSteps /> : null}
      {setupDone ? quickTools : null}
      </View>
      </FadeView>) : (<FadeView key="week">
      <CollapsibleSection title="Realm cycle" subtitle="Week picker, day themes, Royal Arms Race" initiallyOpen={false}>
      <Card>
        <Text style={type.caption}>Current realm cycle</Text>
        <View style={{ marginTop: space.sm }}>
          <CycleWeekPicker now={now} />
        </View>
        <View style={{ marginTop: space.md, gap: space.sm }}>
          {themes.map((t) => (
            <Pressable key={t.label} onPress={() => router.push(`/event/${t.eventId}`)} style={st.theme}>
              <Text style={type.caption}>{t.label}</Text>
              <Text style={type.heading}>{t.theme}</Text>
            </Pressable>
          ))}
          {rar ? (
            <View style={[st.theme, { borderColor: palette.goldLine }]}>
              <Text style={[type.caption, { color: palette.gold }]}>Royal Arms Race · Slot {slot} · {royalArmsRace[slot - 1]!.utc} UTC</Text>
              <Text style={type.body}>One of: {rar.themes.join(' · ')}</Text>
            </View>
          ) : null}
        </View>
      </Card>
      </CollapsibleSection>

      <CollapsibleSection title="At a glance" initiallyOpen={false}>
      <Dashboard now={now} />
      </CollapsibleSection>
      </FadeView>)}
    </Screen>
  );
}

function DailyChecklist({ now, open, onOpenChange }: { now: Date; open: boolean; onOpenChange: (o: boolean) => void }) {
  const castles = useAppStore((x) => x.castles);
  const checklist = useAppStore((x) => x.checklist);
  const cooldowns = useAppStore((x) => x.cooldowns);
  const toggleCheck = useAppStore((x) => x.toggleCheck);
  const startCooldown = useAppStore((x) => x.startCooldown);
  const addCastle = useAppStore((x) => x.addCastle);
  const removeCastle = useAppStore((x) => x.removeCastle);
  const [castleId, setCastleId] = useState(castles[0]?.id ?? 'main');
  const [newName, setNewName] = useState('');
  const todayKey = now.toISOString().slice(0, 10);
  const done = checklist.dateKey === todayKey ? checklist.done : {};
  const castle = castles.find((c) => c.id === castleId) ?? castles[0]!;
  const items = checklistTemplate.filter((i) => i.castle === 'all' || castle.kind === 'main');
  const completed = items.filter((i) => done[`${castle.id}:${i.id}`]).length;

  return (
    <>
      <CollapsibleSection title="Daily checklist" subtitle={`${castle.name} · resets 00:00 UTC`} right={<Badge label={`${completed}/${items.length}`} color={completed === items.length ? palette.success : palette.gold} />} open={open} onOpenChange={onOpenChange}>
      <View style={{ marginBottom: space.sm }}><ProgressBar ratio={items.length ? completed / items.length : 0} color={completed === items.length ? palette.success : palette.gold} /></View>
      <ChipRow>
        {castles.map((c) => <Chip key={c.id} label={c.name} active={c.id === castle.id} onPress={() => setCastleId(c.id)} color={c.kind === 'main' ? palette.gold : palette.cyan} />)}
      </ChipRow>
      <Card style={{ paddingVertical: space.xs }}>
        {items.map((i, idx) => {
          const key = `${castle.id}:${i.id}`;
          const isDone = !!done[key];
          const started = cooldowns[key];
          const remaining = i.cooldownHours && started ? started + i.cooldownHours * 3600_000 - now.getTime() : 0;
          return (
            <View key={i.id} style={[st.checkRow, idx > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: palette.border }]}>
              <Pressable onPress={() => { haptic(); toggleCheck(castle.id, i.id, todayKey); }} style={st.checkHit} accessibilityRole="checkbox" accessibilityState={{ checked: isDone }}>
                <View style={[st.box, isDone && st.boxOn]}>{isDone ? <Check size={14} color={palette.bg} strokeWidth={3} /> : null}</View>
                <View style={{ flex: 1 }}>
                  <Text style={[type.body, { fontWeight: '600' }, isDone && { color: palette.textMuted, textDecorationLine: 'line-through' }]}>{i.label}</Text>
                  <Text style={type.caption}>{i.detail}</Text>
                </View>
              </Pressable>
              {i.cooldownHours ? (
                remaining > 0 ? (
                  <Row gap={4}><Hourglass size={13} color={palette.gold} /><LiveDuration style={[type.numberSmall, { color: palette.gold }]} until={started! + i.cooldownHours * 3600_000} /></Row>
                ) : (
                  <IconButton icon={Timer} label="Start cooldown" color={palette.cyan} onPress={async () => {
                    startCooldown(castle.id, i.id, Date.now());
                    if (await ensurePermission()) await scheduleCooldown(key, `${i.label} ready · ${castle.name}`, i.cooldownHours! * 3600);
                  }} />
                )
              ) : null}
            </View>
          );
        })}
      </Card>
      <Row style={{ marginTop: space.md }}>
        <Field placeholder="Farm castle name" value={newName} onChangeText={setNewName} />
        <IconButton icon={Plus} label="Add farm castle" color={palette.cyan} onPress={() => { addCastle(newName); setNewName(''); }} />
        {castle.kind === 'farm' ? <IconButton icon={Trash} label="Remove castle" color={palette.danger} onPress={() => { removeCastle(castle.id); setCastleId('main'); }} /> : null}
      </Row>
      <Row style={{ marginTop: space.sm }}><Badge label="Tip" color={palette.gold} /><Text style={[type.caption, { flex: 1 }]}>Use one essence for the daily quest and bank the rest for Ace Lord Day 6.</Text></Row>
      </CollapsibleSection>
    </>
  );
}

const st = StyleSheet.create({
  theme: { borderWidth: 1, borderColor: palette.border, borderRadius: radius.md, padding: space.md, backgroundColor: palette.bg },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  tool: { width: '31.5%', flexGrow: 1, backgroundColor: palette.surface, borderWidth: 1, borderColor: palette.border, borderRadius: radius.lg, padding: space.md, gap: 4 },
  toolIcon: { width: 34, height: 34, borderRadius: radius.sm, alignItems: 'center', justifyContent: 'center', marginBottom: 4 },
  checkRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingVertical: space.md },
  checkHit: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: space.md },
  box: { width: 22, height: 22, borderRadius: 6, borderWidth: 1.5, borderColor: palette.borderStrong, alignItems: 'center', justifyContent: 'center' },
  boxOn: { backgroundColor: palette.cyan, borderColor: palette.cyan },
});
