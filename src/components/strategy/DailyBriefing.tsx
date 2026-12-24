/**
 * Home: the Daily Briefing. Shown in Today's Focus's place once Personal Strategy is set up. The plan as a small
 * status, then four short answers (Urgent, Use today, Save, Prepare). The full briefing (individual actions,
 * "I only have N minutes" and every section) opens on tap; how much shows by default follows the player's
 * Compact / Standard / Detailed choice.
 */
import { useState, type ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';
import { router, type Href } from 'expo-router';
import { AlarmClock, Check, ChevronDown, ChevronRight, Compass, Info, Timer, TriangleAlert, X } from 'lucide-react-native';
import { useAppStore } from '@/store/useAppStore';
import { haptic } from '@/components/ui';
import { palette, radius, space, tint, type } from '@/theme';
import { Empty, Section, TextAction } from '@/components/home/Section';
import { planSession, SECTION_LABEL, SECTIONS, type BriefItem, type BriefSection } from '@/lib/strategy/briefing';
import { headline, planSummary } from '@/lib/strategy/summary';
import type { Mode } from '@/lib/strategy/types';
import { useBriefing } from './useStrategy';

export const MODE_COLOR: Record<Mode, string> = { saving: palette.gold, preparing: '#A78BFA', spending: palette.success, protected: palette.cyan, custom: palette.textSecondary };
const CONF_LABEL: Record<BriefItem['confidence'], string> = { verified: 'Verified in-game', community: 'Community data', estimate: 'Estimated value', player: 'From your entries', unknown: 'Not confirmed yet' };
const SNOOZE_MS = 3 * 3_600_000;
const SESSION_MINUTES = [5, 10, 15, 30];

export function ModeBadge({ mode, label }: { mode: Mode; label: string }) {
  return (
    <View style={{ alignSelf: 'flex-start', paddingHorizontal: 8, paddingVertical: 2, borderRadius: radius.sm, backgroundColor: tint(MODE_COLOR[mode], 0.16) }}>
      <Text style={[type.caption, { color: MODE_COLOR[mode], fontWeight: '700' }]}>{label.toUpperCase()}</Text>
    </View>
  );
}

export function BriefRow({ it, first, compact }: { it: BriefItem; first?: boolean; compact?: boolean }) {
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
        <Pressable style={{ flex: 1, minWidth: 0 }} onPress={() => setOpen(!open)} accessibilityRole="button" accessibilityState={{ expanded: open }} accessibilityLabel={`${it.title}. ${it.why}`} accessibilityHint="Shows why and what to do">
          <Text style={[type.body, { fontWeight: '700', textDecorationLine: done ? 'line-through' : 'none' }]}>{it.title}</Text>
          {!compact || open ? <Text style={type.caption} numberOfLines={open ? undefined : 2}>{it.why}</Text> : null}
          {open ? (
            <View style={{ marginTop: 2, gap: 1 }}>
              {it.rule ? <Text style={[type.caption, { color: palette.textMuted }]}>{it.rule}</Text> : null}
              <Text style={[type.caption, { color: palette.textMuted }]}>{CONF_LABEL[it.confidence]}{it.minutes ? ` · about ${it.minutes} min` : ''}</Text>
            </View>
          ) : null}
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

export function Fold({ title, count, children, initiallyOpen = false, hint }: { title: string; count?: number; children: ReactNode; initiallyOpen?: boolean; hint?: string }) {
  const [open, setOpen] = useState(initiallyOpen);
  const C = open ? ChevronDown : ChevronRight;
  return (
    <View style={{ borderTopWidth: 1, borderTopColor: palette.border }}>
      <Pressable onPress={() => setOpen(!open)} accessibilityRole="button" accessibilityState={{ expanded: open }} accessibilityLabel={`${title}${count !== undefined ? `, ${count}` : ''}${hint ? `. ${hint}` : ''}`} style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, minHeight: 44, paddingVertical: 4 }}>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={[type.body, { fontWeight: '600' }]}>{title}</Text>
          {hint ? <Text style={type.caption} numberOfLines={2}>{hint}</Text> : null}
        </View>
        {count !== undefined ? <Text style={type.caption}>{count}</Text> : null}
        <C size={16} color={palette.textMuted} />
      </Pressable>
      {open ? <View style={{ paddingBottom: space.sm }}>{children}</View> : null}
    </View>
  );
}

/** One of the four short answers: a coloured label and a line of text. */
function Answer({ label, color, text, onPress }: { label: string; color: string; text: string; onPress?: () => void }) {
  return (
    <Pressable disabled={!onPress} onPress={onPress} accessibilityRole={onPress ? 'button' : 'text'} accessibilityLabel={`${label}: ${text}`}
      style={{ flexDirection: 'row', gap: space.sm, paddingVertical: 6, borderTopWidth: 1, borderTopColor: palette.border }}>
      <Text style={[type.caption, { width: 78, color, fontWeight: '700' }]}>{label.toUpperCase()}</Text>
      <Text style={[type.body, { flex: 1 }]}>{text}</Text>
    </Pressable>
  );
}

export function DailyBriefing() {
  const { view, briefing: b } = useBriefing();
  const detail = view.settings.briefing.detail ?? 'standard';
  const [full, setFull] = useState(detail === 'detailed');
  const [mins, setMins] = useState<number | null>(null);
  const sum = planSummary(view, b);
  const session = mins ? planSession(b, mins) : null;
  const title = headline(view);
  const conflict = b.conflicts[0];
  const urgent = b.sections.urgent[0];
  const saving = b.mode === 'saving' || b.mode === 'protected';
  return (
    <Section id="focus" title="Daily Briefing" icon={Compass} accent={MODE_COLOR[b.mode]} summary={[title, b.next].filter(Boolean).join(' · ')}>
      <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 6, marginBottom: space.sm }}>
        <ModeBadge mode={b.mode} label={title} />
        {view.override ? <Text style={[type.caption, { color: palette.gold }]} onPress={() => router.push('/tools/strategy?tab=settings' as Href)}>Today's plan changed</Text> : null}
        {!view.certain ? <Text style={[type.caption, { color: palette.textMuted }]}>Prediction: event week not confirmed</Text> : null}
      </View>
      {detail === 'detailed' ? <Text style={[type.caption, { marginBottom: space.sm }]}>{b.modeReason}</Text> : null}

      {conflict ? (
        <Pressable onPress={() => router.push(conflict.fix.href as Href)} accessibilityRole="link" accessibilityLabel={`${conflict.title}. ${conflict.detail}`}
          style={{ flexDirection: 'row', gap: space.sm, padding: space.sm, marginBottom: space.sm, borderRadius: radius.md, backgroundColor: tint(palette.danger, 0.12) }}>
          <TriangleAlert size={16} color={palette.danger} />
          <View style={{ flex: 1 }}>
            <Text style={[type.body, { fontWeight: '700' }]}>{conflict.title}</Text>
            {detail !== 'compact' ? <Text style={type.caption}>{conflict.detail}</Text> : null}
            <Text style={[type.caption, { color: palette.cyan }]}>{conflict.fix.label}{b.conflicts.length > 1 ? ` · ${b.conflicts.length - 1} more` : ''} →</Text>
          </View>
        </Pressable>
      ) : null}

      <View>
        {urgent ? <Answer label="Urgent" color={palette.danger} text={b.sections.urgent.length > 1 ? `${urgent.title} (+${b.sections.urgent.length - 1} more)` : urgent.title} onPress={() => setFull(true)} /> : null}
        <Answer label="Use today" color={palette.success} text={saving ? 'Nothing to spend: your items are being saved. Do your free daily tasks.' : sum.use ? (sum.useCheck ? `Maybe ${sum.use}: check how many you have first.` : sum.use) : 'Nothing scores for your plan today. Do your free daily tasks.'} onPress={() => setFull(true)} />
        {sum.save ? <Answer label="Save" color={palette.gold} text={sum.save} /> : null}
        {sum.prepare ? <Answer label="Prepare" color="#A78BFA" text={sum.prepare} /> : null}
      </View>

      {detail !== 'compact' || full ? (
        <View style={{ marginTop: space.sm }}>
          <Text style={[type.caption, { fontWeight: '700', color: palette.textSecondary }]}>{b.headline.toUpperCase()}</Text>
          {b.top.length ? b.top.map((it, i) => <BriefRow key={it.id} it={it} first={i === 0} compact={detail === 'compact'} />) : <Empty text="Nothing needs your attention right now. New advice appears at the reset or when an event starts." />}
        </View>
      ) : null}

      {full ? (
        <View>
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
              <Text style={type.caption}>{session.picked.length ? `About ${session.used} min. ${session.note}` : session.note}{saving ? ' No spending today: you are saving.' : ''}</Text>
              {session.picked.map((it, i) => <BriefRow key={it.id} it={it} first={i === 0} compact />)}
            </View>
          ) : null}
          {SECTIONS.map((k) => <SectionFold key={k} k={k} items={b.sections[k]} open={detail === 'detailed'} />)}
        </View>
      ) : null}

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: space.md, borderTopWidth: 1, borderTopColor: palette.border, marginTop: space.xs }}>
        <TextAction label={full ? 'Show less' : 'View full briefing'} onPress={() => setFull(!full)} />
        <TextAction label="My strategy" color={palette.textSecondary} onPress={() => router.push('/tools/strategy' as Href)} />
        {b.hidden ? <TextAction label={`Restore ${b.hidden} hidden`} color={palette.textSecondary} onPress={restoreHidden} /> : null}
      </View>
      {full ? (
        <View style={{ flexDirection: 'row', gap: 6, marginTop: 4 }}>
          <Info size={12} color={palette.textMuted} style={{ marginTop: 2 }} />
          <Text style={[type.caption, { color: palette.textMuted, flex: 1 }]}>Worked out on this device from your plan and the event data. Frozen Codex can't see your game account or inventory.</Text>
        </View>
      ) : null}
    </Section>
  );
}

function restoreHidden() {
  const st = useAppStore.getState();
  const keep = Object.fromEntries(Object.entries(st.briefingState ?? {}).filter(([, v]) => v.s === 'done'));
  useAppStore.setState({ briefingState: keep });
}

function SectionFold({ k, items, open }: { k: BriefSection; items: BriefItem[]; open: boolean }) {
  if (!items.length) return null;
  return (
    <Fold title={SECTION_LABEL[k]} count={items.length} initiallyOpen={open || k === 'urgent'}>
      {items.map((it, i) => <BriefRow key={it.id} it={it} first={i === 0} compact />)}
    </Fold>
  );
}
