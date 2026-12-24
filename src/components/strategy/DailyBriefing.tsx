/**
 * Home: the Daily Briefing. Shown in Today's Focus's place once Personal Strategy is set up. A short summary and
 * the top three actions first, then sections that open on tap. Every recommendation says why, and can be marked
 * done, snoozed or dismissed, or opened in the right tool.
 */
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { router, type Href } from 'expo-router';
import { AlarmClock, Check, ChevronDown, ChevronRight, Compass, Info, Timer, TriangleAlert, X } from 'lucide-react-native';
import { useAppStore } from '@/store/useAppStore';
import { haptic } from '@/components/ui';
import { palette, radius, space, tint, type } from '@/theme';
import { Empty, Section, TextAction } from '@/components/home/Section';
import { planSession, SECTION_LABEL, SECTIONS, type BriefItem, type BriefSection } from '@/lib/strategy/briefing';
import { CYCLE_NAME, participation } from '@/lib/strategy/engine';
import { PRESET_LABEL, type Mode } from '@/lib/strategy/types';
import { useBriefing } from './useStrategy';

export const MODE_COLOR: Record<Mode, string> = { saving: palette.gold, preparing: '#A78BFA', spending: palette.success, protected: palette.cyan, custom: palette.textSecondary };
const CONF_LABEL: Record<BriefItem['confidence'], string> = { verified: 'Verified', community: 'Community data', estimate: 'Estimate', player: 'From your entries', unknown: 'Unconfirmed' };
const SNOOZE_MS = 3 * 3_600_000;
const SESSION_MINUTES = [5, 10, 15, 30];

export function ModeBadge({ mode, label }: { mode: Mode; label: string }) {
  return (
    <View style={{ alignSelf: 'flex-start', paddingHorizontal: 8, paddingVertical: 2, borderRadius: radius.sm, backgroundColor: tint(MODE_COLOR[mode], 0.16) }}>
      <Text style={[type.caption, { color: MODE_COLOR[mode], fontWeight: '700' }]}>{label.toUpperCase()}</Text>
    </View>
  );
}

function BriefRow({ it, first, compact }: { it: BriefItem; first?: boolean; compact?: boolean }) {
  const set = useAppStore((x) => x.setBriefingItem);
  const [open, setOpen] = useState(false);
  const done = it.section === 'done';
  return (
    <View style={{ paddingVertical: space.sm, borderTopWidth: first ? 0 : 1, borderTopColor: palette.border }}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: space.sm }}>
        <Pressable onPress={() => { haptic(); set(it.id, done ? null : 'done', it.boundary, it.sig); }} accessibilityRole="checkbox" accessibilityState={{ checked: done }} accessibilityLabel={`${done ? 'Undo' : 'Mark done'}: ${it.title}`} hitSlop={8}
          style={{ width: 22, height: 22, marginTop: 1, borderRadius: 6, borderWidth: 1.5, borderColor: done ? palette.success : palette.borderStrong, backgroundColor: done ? tint(palette.success, 0.2) : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
          {done ? <Check size={14} color={palette.success} /> : null}
        </Pressable>
        <Pressable style={{ flex: 1, minWidth: 0 }} onPress={() => setOpen(!open)} accessibilityRole="button" accessibilityState={{ expanded: open }} accessibilityLabel={`${it.title}. ${it.why}`}>
          <Text style={[type.body, { fontWeight: '700', textDecorationLine: done ? 'line-through' : 'none' }]}>{it.title}</Text>
          {!compact || open ? <Text style={type.caption} numberOfLines={open ? undefined : 2}>{it.why}</Text> : null}
          {open ? <Text style={[type.caption, { color: palette.textMuted, marginTop: 2 }]}>{CONF_LABEL[it.confidence]}{it.minutes ? ` · about ${it.minutes} min` : ''}</Text> : null}
        </Pressable>
        {!done ? (
          <View style={{ flexDirection: 'row', gap: 2 }}>
            <Pressable onPress={() => { haptic(); set(it.id, 'snoozed', Date.now() + SNOOZE_MS, it.sig); }} hitSlop={6} accessibilityRole="button" accessibilityLabel={`Snooze for 3 hours: ${it.title}`} style={{ padding: 4 }}><AlarmClock size={16} color={palette.textMuted} /></Pressable>
            <Pressable onPress={() => { haptic(); set(it.id, 'dismissed', it.boundary, it.sig); }} hitSlop={6} accessibilityRole="button" accessibilityLabel={`Dismiss: ${it.title}`} style={{ padding: 4 }}><X size={16} color={palette.textMuted} /></Pressable>
          </View>
        ) : null}
      </View>
      {open && it.action && !done ? <View style={{ paddingLeft: 30 }}><TextAction label={`${it.action.label} →`} onPress={() => router.push(it.action!.href as Href)} /></View> : null}
    </View>
  );
}

function Fold({ title, count, children, initiallyOpen = false }: { title: string; count?: number; children: React.ReactNode; initiallyOpen?: boolean }) {
  const [open, setOpen] = useState(initiallyOpen);
  const C = open ? ChevronDown : ChevronRight;
  return (
    <View style={{ borderTopWidth: 1, borderTopColor: palette.border }}>
      <Pressable onPress={() => setOpen(!open)} accessibilityRole="button" accessibilityState={{ expanded: open }} accessibilityLabel={`${title}${count !== undefined ? `, ${count}` : ''}`} style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, minHeight: 40 }}>
        <Text style={[type.body, { flex: 1, fontWeight: '600' }]}>{title}</Text>
        {count !== undefined ? <Text style={type.caption}>{count}</Text> : null}
        <C size={16} color={palette.textMuted} />
      </Pressable>
      {open ? <View style={{ paddingBottom: space.sm }}>{children}</View> : null}
    </View>
  );
}

export function DailyBriefing() {
  const { view, briefing: b } = useBriefing();
  const [mins, setMins] = useState<number | null>(null);
  const session = mins ? planSession(b, mins) : null;
  const s = view.settings;
  const spendIn = view.selected.map((c) => CYCLE_NAME[c]).join(' and ') || 'no weekly cycle';
  const summary = [b.modeLabel, b.next].filter(Boolean).join(' · ');
  return (
    <Section id="focus" title="Daily Briefing" icon={Compass} accent={MODE_COLOR[b.mode]} summary={summary}>
      <View style={{ gap: 4, marginBottom: space.sm }}>
        <ModeBadge mode={b.mode} label={b.modeLabel} />
        <Text style={type.caption}>{b.modeReason}</Text>
        {view.override ? <Text style={[type.caption, { color: palette.gold }]}>Temporary override on. <Text style={{ color: palette.cyan }} onPress={() => router.push('/tools/strategy' as Href)}>Change</Text></Text> : null}
      </View>

      {b.conflicts.map((c) => (
        <Pressable key={c.id} onPress={() => router.push(c.fix.href as Href)} accessibilityRole="link" accessibilityLabel={`${c.title}. ${c.detail}`}
          style={{ flexDirection: 'row', gap: space.sm, padding: space.sm, marginBottom: space.sm, borderRadius: radius.md, backgroundColor: tint(palette.danger, 0.12) }}>
          <TriangleAlert size={16} color={palette.danger} />
          <View style={{ flex: 1 }}>
            <Text style={[type.body, { fontWeight: '700' }]}>{c.title}</Text>
            <Text style={type.caption}>{c.detail}</Text>
            <Text style={[type.caption, { color: palette.cyan }]}>{c.fix.label} →</Text>
          </View>
        </Pressable>
      ))}

      <Text style={[type.caption, { fontWeight: '700', color: palette.textSecondary }]}>{b.headline.toUpperCase()}</Text>
      {b.top.length ? b.top.map((it, i) => <BriefRow key={it.id} it={it} first={i === 0} />) : <Empty text="Nothing needs your attention right now. New advice appears at the reset or when an event starts." />}

      <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 6, marginTop: space.sm, marginBottom: space.sm }}>
        <Timer size={14} color={palette.textSecondary} />
        <Text style={type.caption}>I only have</Text>
        {SESSION_MINUTES.map((m) => (
          <Pressable key={m} onPress={() => { haptic(); setMins(mins === m ? null : m); }} accessibilityRole="button" accessibilityState={{ selected: mins === m }} accessibilityLabel={`I only have ${m} minutes`}
            style={{ paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, borderWidth: 1, borderColor: mins === m ? palette.cyan : palette.border, backgroundColor: mins === m ? tint(palette.cyan, 0.14) : 'transparent' }}>
            <Text style={[type.caption, { color: mins === m ? palette.cyan : palette.textSecondary, fontWeight: '600' }]}>{m} min</Text>
          </Pressable>
        ))}
      </View>
      {session ? (
        <View style={{ padding: space.sm, borderRadius: radius.md, borderWidth: 1, borderColor: palette.border, marginBottom: space.sm }}>
          <Text style={[type.body, { fontWeight: '700' }]}>Your {session.minutes}-minute plan</Text>
          <Text style={type.caption}>{session.picked.length ? `About ${session.used} min. ${session.note}` : session.note}{b.mode === 'saving' || b.mode === 'protected' ? ' No spending: you are in ' + b.modeLabel.toLowerCase() + '.' : ''}</Text>
          {session.picked.map((it, i) => <BriefRow key={it.id} it={it} first={i === 0} compact />)}
        </View>
      ) : null}

      <Fold title="Current strategy">
        <Text style={type.body}>{PRESET_LABEL[s.preset]}</Text>
        <Text style={type.caption}>You spend in {spendIn}.{s.freeRewards ? ' Free rewards are still recommended in other events.' : ''}</Text>
        {(['ace-lord', 'arms-race'] as const).map((c) => <Text key={c} style={type.caption}>{CYCLE_NAME[c]}: {participationText(participation(s, c))}</Text>)}
        <TextAction label="Edit my strategy →" onPress={() => router.push('/tools/strategy' as Href)} />
      </Fold>
      {SECTIONS.map((k) => <SectionFold key={k} k={k} items={b.sections[k]} />)}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: space.md, borderTopWidth: 1, borderTopColor: palette.border }}>
        <TextAction label="Personal Strategy" onPress={() => router.push('/tools/strategy' as Href)} />
        {b.hidden ? <TextAction label={`Restore ${b.hidden} hidden`} color={palette.textSecondary} onPress={() => restoreHidden()} /> : null}
      </View>
      <View style={{ flexDirection: 'row', gap: 6, marginTop: 4 }}>
        <Info size={12} color={palette.textMuted} style={{ marginTop: 2 }} />
        <Text style={[type.caption, { color: palette.textMuted, flex: 1 }]}>Advice is worked out on this device from your settings and the event data. Frozen Codex can't see your game account.</Text>
      </View>
    </Section>
  );
}

function restoreHidden() {
  const st = useAppStore.getState();
  const keep = Object.fromEntries(Object.entries(st.briefingState ?? {}).filter(([, v]) => v.s === 'done'));
  useAppStore.setState({ briefingState: keep });
}

function SectionFold({ k, items }: { k: BriefSection; items: BriefItem[] }) {
  if (!items.length && k !== 'urgent') return null;
  return (
    <Fold title={SECTION_LABEL[k]} count={items.length} initiallyOpen={k === 'urgent' && items.length > 0}>
      {items.length ? items.map((it, i) => <BriefRow key={it.id} it={it} first={i === 0} compact />) : <Text style={type.caption}>Nothing urgent.</Text>}
    </Fold>
  );
}

function participationText(p: string) {
  return p === 'save-for' ? 'saving for it and spending in it' : p === 'normal' ? 'taking part normally' : p === 'free-only' ? 'free rewards only' : p === 'no-spend' ? 'no spending advice' : p === 'hidden' ? 'hidden from recommendations' : 'following your strategy';
}
