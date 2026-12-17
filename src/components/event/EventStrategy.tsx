/**
 * Strategy: Frozen Codex reference (save-for-later items, tips, rules, battle facts) first, then each community
 * guide on its own, credited to its author and word for word. Guides are never merged or summarised.
 */
import { useMemo } from 'react';
import { Text, View } from 'react-native';
import { Lightbulb, Package, ScrollText, Swords } from 'lucide-react-native';
import { eventPrep } from '@/lib/eventPrep';
import { useAppStore } from '@/store/useAppStore';
import { BattleFacts } from '@/components/domain/BattleTools';
import { InfoLines } from '@/components/domain/GameUI';
import { EventGuides } from '@/components/library/EventGuides';
import { CollapsibleSection } from '@/components/ui';
import { palette, space, type } from '@/theme';
import { Bullets, Heading, useEventCtx } from './parts';
import { CurrencyPanel } from './EventOverview';

export function EventStrategy() {
  const { caps, now, run } = useEventCtx();
  const ev = caps.ev;
  const anchor = useAppStore((s) => s.aceLordAnchorWeek);
  const prep = useMemo(() => eventPrep(now, anchor), [now, anchor]);
  const holdBack = prep.eventId === ev.id && run && run.status !== 'ended' ? prep.holdBack : [];
  const hasReference = !!(ev.tips?.length || caps.plain.length || caps.battleFacts || caps.currencies.length || holdBack.length);
  return (
    <View>
      {hasReference ? <Text style={[type.caption, { marginTop: space.md }]}>Frozen Codex reference from the event data. Community guides follow, each in its author's own words.</Text> : null}

      {holdBack.length ? (
        <>
          <Heading title="Before later days" icon={Package} sub="Items you've recorded that score on a later day this week" />
          <Text style={type.body}>{holdBack.map((i) => i.label).join(', ')}</Text>
        </>
      ) : null}

      <CurrencyPanel />

      {ev.tips?.length ? (
        <>
          <Heading title="Tips" icon={Lightbulb} />
          <Bullets items={ev.tips} />
        </>
      ) : null}

      {caps.battleFacts ? (
        <CollapsibleSection id={`event.${ev.id}.battle`} title="Battle guide" icon={Swords} subtitle="Key facts at a glance" initiallyOpen={false}>
          <BattleFacts name={ev.name} />
        </CollapsibleSection>
      ) : null}

      {caps.plain.length ? (
        <CollapsibleSection id={`event.${ev.id}.rules`} title="Full rules" icon={ScrollText} subtitle={`${caps.plain.length} rule${caps.plain.length === 1 ? '' : 's'} from the event`} initiallyOpen={false}>
          <InfoLines lines={caps.plain} panel={false} />
        </CollapsibleSection>
      ) : null}

      <EventGuides eventId={ev.id} />
      {!hasReference && !caps.guideCount ? <Text style={[type.caption, { color: palette.textMuted, marginTop: space.md }]}>No strategy recorded yet.</Text> : null}
    </View>
  );
}
