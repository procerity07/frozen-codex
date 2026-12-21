import { useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { router, type Href } from 'expo-router';
import { Camera, ChevronRight, ScrollText } from 'lucide-react-native';
import { SpotArt } from './SpotArt';
import { CODEX_SPOT } from './codexArt';
import { palette, space, type } from '@/theme';
import { Badge, BottomSheet, Button, Card, Row, Segmented } from '@/components/ui';
import { BONUS_HINT, mayHaveBonuses, type ModifierContext } from '@/lib/modifiers';
import { useAppStore } from '@/store/useAppStore';
import { useCodexRequests, useVerified } from '@/services/content';
import { getMeta } from '@/db/repo';
import { contributions, markThanked, newlyVerified, sentRecord, type Contribution } from '@/lib/contributions';
import { contextual, dismiss, EMPTY_PREFS, homePick, markSubmitted, snooze, STATUS_LABEL, type CodexRequest, type CodexStatus, type ProfileHints } from '@/lib/codex';
import { SendInfo } from '@/components/domain/SendInfo';
import { PIECE_BY_KEY } from '@/lib/armoury';

export const CODEX_HREF = '/tools/build-the-codex' as Href;
export const STATUS_COLOR: Record<CodexStatus, string> = {
  missing: palette.warning, verify: palette.warning, conflict: palette.danger, outdated: palette.warning, review: palette.cyan, done: palette.success,
};

/** What the active castle already holds, read only. */
export function useProfileHints(): ProfileHints {
  const citadel = useAppStore((s) => s.citadel);
  const roster = useAppStore((s) => s.roster);
  return useMemo(() => {
    const eq = Object.values({ ...(citadel.equipLevels ?? {}), ...(citadel.pieceLevels ?? {}) }).filter((n) => typeof n === 'number');
    // Highest recorded Enhance level per kind (gear, rune, totem, holystone), from the Royal Armoury pieces.
    const byKind: Record<string, number> = {};
    for (const [k, lv] of Object.entries(citadel.pieceLevels ?? {})) {
      const kind = PIECE_BY_KEY[k]?.kind;
      if (kind && typeof lv === 'number') byKind[kind] = Math.max(byKind[kind] ?? 0, lv);
    }
    return {
      citadel: citadel.levelSet ? citadel.from : undefined,
      heroStars: Object.fromEntries(Object.entries(roster).map(([id, e]) => [id, e.stars ?? 0])),
      equipMax: eq.length ? Math.max(...eq) : undefined,
      equipMaxByKind: byKind,
    };
  }, [citadel, roster]);
}

export function useCodex() {
  const list = useCodexRequests();
  const prefs = useAppStore((s) => s.codexPrefs) ?? EMPTY_PREFS;
  const setPrefs = useAppStore((s) => s.setCodexPrefs);
  return { list, prefs, setPrefs };
}

/** This device's contributions, matched against the verification registry (bundled + downloaded). */
export function useContributions(): { all: Contribution[]; fresh: Contribution[]; ack: () => void } {
  const { list, prefs, setPrefs } = useCodex();
  const verified = useVerified();
  const all = useMemo(() => contributions(prefs, list, verified), [prefs, list, verified]);
  const fresh = newlyVerified(all, prefs);
  return { all, fresh, ack: () => setPrefs(markThanked(useAppStore.getState().codexPrefs ?? EMPTY_PREFS, fresh.map((c) => c.id))) };
}

/** One-time thank-you when contributions become verified. Shows once per contribution, grouped. */
export function ContributionThanks({ onView }: { onView?: () => void }) {
  const { fresh, ack } = useContributions();
  if (!fresh.length) return null;
  return (
    <Card accent={palette.success} style={{ marginTop: space.md }}>
      <Row gap={space.sm}><ScrollText size={18} color={palette.success} /><Text style={[type.heading, { flex: 1, color: palette.success }]}>Thank you for helping build Frozen Codex!</Text></Row>
      <Text style={[type.body, { marginTop: 4 }]}>{fresh.length === 1 ? 'One of your contributions has' : `${fresh.length} of your contributions have`} now been verified and added to the Codex.</Text>
      <Row gap={space.md} style={{ marginTop: space.sm, flexWrap: 'wrap' }}>
        <Pressable onPress={() => { ack(); (onView ?? (() => router.push(CODEX_HREF)))(); }} accessibilityRole="link"><Row gap={2}><Text style={[type.caption, { color: palette.cyan }]}>View contributions</Text><ChevronRight size={12} color={palette.cyan} /></Row></Pressable>
        <Pressable onPress={ack} accessibilityRole="button"><Text style={[type.caption, { color: palette.textMuted }]}>Dismiss</Text></Pressable>
      </Row>
    </Card>
  );
}

/** The sheet that sends screenshots for one request. */
export function CodexSubmitSheet({ request, onClose }: { request: CodexRequest | null; onClose: () => void }) {
  const { prefs, setPrefs } = useCodex();
  const b = useAppStore((s) => s.citadel.bonuses);
  const [ctx, setCtx] = useState<ModifierContext>('unsure');
  const [share, setShare] = useState(false);
  if (!request) return null;
  const bonusy = mayHaveBonuses(request.activity);
  // Recorded construction bonuses, read on this device only. Sent only if the player ticks the box.
  const speed = b.civilSpeedPct + b.builderGearPct + b.vipPct + b.institutePct;
  const flat = Object.entries(b.flatCut ?? {}).filter(([, v]) => v).map(([k, v]) => `${k} −${v}`).join(', ');
  const recorded = request.activity === 'building' && (b.costReductionPct || speed || flat)
    ? [b.costReductionPct ? `cost −${b.costReductionPct}%` : '', flat ? `flat ${flat}` : '', speed ? `speed +${Math.round(speed * 10) / 10}%` : ''].filter(Boolean).join(', ') : '';
  return (
    <BottomSheet visible onClose={onClose} title="Build the Codex" subtitle={request.title}>
      <View style={{ gap: space.sm }}>
        <Text style={type.bodySecondary}>{request.detail}</Text>
        {request.why ? <Text style={type.caption}>Why it's needed: {request.why}</Text> : null}
        <Text style={type.caption}>Open: {request.where}</Text>
        {request.noSpend ? <Text style={type.caption}>Don't upgrade or spend anything: the screen before you confirm is enough. Take the screenshot and back out.</Text> : null}
        <Text style={[type.caption, { color: palette.text }]}>Please make sure your screenshot shows:</Text>
        {request.capture.map((c) => <Text key={c} style={type.caption}>• {c}</Text>)}
        {request.shots ? <Text style={type.caption}>Screenshots: {request.shots}</Text> : null}
        {bonusy ? <Text style={type.caption}>• {BONUS_HINT[request.activity!]}</Text> : null}
        {bonusy ? (
          <View style={{ gap: 4 }}>
            <Text style={[type.caption, { color: palette.text }]}>Could bonuses affect this value?</Text>
            <Segmented options={['none', 'active', 'unsure'] as const} value={ctx} onChange={setCtx} labels={{ none: 'No known bonuses', active: 'Bonuses are active', unsure: "I'm not sure" }} />
            {ctx === 'active' ? <Text style={type.caption}>Add a screenshot of the bonus screen too, if you can. It's fine if you can't.</Text> : null}
            {recorded ? (
              <Pressable onPress={() => setShare(!share)} accessibilityRole="checkbox" accessibilityState={{ checked: share }}>
                <Text style={type.caption}>Your recorded castle information suggests bonuses may apply to this screen ({recorded}). It may be incomplete or out of date.</Text>
                <Text style={[type.caption, { color: palette.cyan }]}>{share ? '☑' : '☐'} Send these recorded bonuses with the screenshot</Text>
              </Pressable>
            ) : null}
          </View>
        ) : null}
        {request.evidence ? <Text style={[type.caption, { color: palette.warning }]}>Current data: {request.evidence}</Text> : null}
        <SendInfo page={request.title} request={request} bonus={bonusy ? { context: ctx, recorded: share ? recorded : undefined } : undefined} onDone={() => {
          const at = Date.now();
          // Only a successful send gets here. The record keeps what is needed to recognise it later, even if the request changes.
          getMeta('ota_version').catch(() => null).then((v) => setPrefs(markSubmitted(useAppStore.getState().codexPrefs ?? EMPTY_PREFS, request.id, at, sentRecord(request, at, Number(v ?? 0)))));
        }} />
        <Text style={[type.caption, { color: palette.textMuted }]}>Sent screenshots go privately to the app maker and are never shown publicly. Nothing changes in the app until they've been checked.</Text>
      </View>
    </BottomSheet>
  );
}

const HEADLINE: Partial<Record<CodexRequest['category'], string>> = {
  Citadel: 'Help confirm this upgrade', Buildings: 'Help confirm this building', Heroes: "Help complete this hero's information", Events: 'Help verify this scoring rate',
  Equipment: 'Can you confirm this upgrade cost?', Runes: 'Can you confirm this upgrade cost?', Totems: 'Can you confirm this upgrade cost?', Dragon: 'Help confirm dragon levels',
};

/** A compact request on a tool or reference screen. Renders nothing when no open request is about these records. */
export function CodexAsk({ records }: { records: string[] }) {
  const { list, prefs, setPrefs } = useCodex();
  const [open, setOpen] = useState(false);
  const r = contextual(list, records, prefs, Date.now());
  if (!r) return null;
  return (
    <Card accent={palette.warning} style={{ marginTop: space.md }}>
      <Row gap={space.sm}>
        <Camera size={16} color={palette.warning} />
        <Text style={[type.heading, { flex: 1 }]}>{HEADLINE[r.category] ?? 'Help build the Codex'}</Text>
        <Badge label={STATUS_LABEL[r.status]} color={STATUS_COLOR[r.status]} />
      </Row>
      <Text style={[type.bodySecondary, { marginTop: 4 }]}>{r.title}. {r.detail}</Text>
      {r.evidence ? <Text style={[type.caption, { marginTop: 4 }]}>{r.evidence}</Text> : null}
      <Row gap={space.md} style={{ marginTop: space.sm, alignItems: 'center' }}>
        <Pressable onPress={() => setOpen(true)} accessibilityRole="button"><Text style={[type.body, { color: palette.cyan }]}>Contribute screenshot</Text></Pressable>
        <Pressable onPress={() => setPrefs(dismiss(prefs, r.id, Date.now()))} accessibilityRole="button"><Text style={[type.caption, { color: palette.textMuted }]}>Not now</Text></Pressable>
      </Row>
      {open ? <CodexSubmitSheet request={r} onClose={() => setOpen(false)} /> : null}
    </Card>
  );
}

/** Home: at most one request matched to the active castle. Hidden when off, snoozed or nothing matches. */
export function CodexHomeCard() {
  const { list, prefs, setPrefs } = useCodex();
  const hints = useProfileHints();
  const [open, setOpen] = useState(false);
  const { fresh } = useContributions();
  const r = homePick(list, hints, prefs, Date.now());
  // Newly verified contributions take this spot once, so returning players are thanked without a new section.
  if (fresh.length) return <ContributionThanks />;
  if (!r) return null;
  const now = Date.now();
  return (
    <Card accent={palette.gold} style={{ marginTop: space.md }}>
      <Row gap={space.sm} style={{ alignItems: 'flex-start' }}>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Row gap={space.sm}><ScrollText size={18} color={palette.gold} /><Text style={[type.heading, { flex: 1, color: palette.gold }]}>Help Build the Codex</Text></Row>
          <Text style={[type.body, { marginTop: 4 }]}>You could help: {r.title}</Text>
          <Text style={[type.caption, { marginTop: 2 }]}>Based on what you've recorded, you may be able to see this screen. One screenshot can help an entire alliance.</Text>
        </View>
        <SpotArt source={CODEX_SPOT.buildTheCodex} size={84} />
      </Row>
      <View style={{ marginTop: space.sm }}><Button icon={Camera} label="Contribute screenshot" onPress={() => setOpen(true)} /></View>
      <Row gap={space.md} style={{ marginTop: space.sm, flexWrap: 'wrap' }}>
        <Pressable onPress={() => setPrefs(snooze(dismiss(prefs, r.id, now), now))} accessibilityRole="button"><Text style={[type.caption, { color: palette.textMuted }]}>Not now</Text></Pressable>
        <Pressable onPress={() => setPrefs(dismiss(prefs, r.id, now, true))} accessibilityRole="button"><Text style={[type.caption, { color: palette.textMuted }]}>Don't ask again</Text></Pressable>
        <Pressable onPress={() => router.push(CODEX_HREF)} accessibilityRole="link" style={{ marginLeft: 'auto' }}><Row gap={2}><Text style={[type.caption, { color: palette.cyan }]}>All requests</Text><ChevronRight size={12} color={palette.cyan} /></Row></Pressable>
      </Row>
      {open ? <CodexSubmitSheet request={r} onClose={() => setOpen(false)} /> : null}
    </Card>
  );
}
