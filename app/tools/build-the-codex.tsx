import { useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Stack } from 'expo-router';
import { Camera, ScrollText } from 'lucide-react-native';
import { palette, space, type } from '@/theme';
import { Badge, Card, Chip, ChipRow, Field, Row, Screen, SectionHeader } from '@/components/ui';
import { useAppStore } from '@/store/useAppStore';
import { useDesktop } from '@/lib/layout';
import { CODEX_CATEGORIES, forYou, sentState, varied, mostWanted, openRequests, recentlyCompleted, SNOOZE_DAYS, STATUS_LABEL, type CodexCategory, type CodexRequest } from '@/lib/codex';
import { CodexSubmitSheet, STATUS_COLOR, useCodex, useProfileHints } from '@/components/domain/BuildTheCodex';

function RequestRow({ r, onPick, sent, confirmed, partly }: { r: CodexRequest; onPick: (r: CodexRequest) => void; sent?: string; confirmed?: boolean; partly?: boolean }) {
  return (
    <Pressable onPress={() => onPick(r)} accessibilityRole="button" style={({ pressed }) => [{ paddingVertical: space.sm, borderTopWidth: 1, borderTopColor: palette.border }, pressed && { opacity: 0.7 }]}>
      <Row gap={space.sm} style={{ alignItems: 'flex-start' }}>
        <Camera size={16} color={sent ? palette.textMuted : palette.cyan} style={{ marginTop: 2 }} />
        <View style={{ flex: 1 }}>
          <Text style={type.body}>{r.title}</Text>
          <Text style={type.caption}>{r.category}{sent ? ` · sent ${sent.slice(0, 10)}, ${confirmed ? 'confirmed' : 'waiting for review'}` : ''}</Text>
          {confirmed ? <Text style={[type.caption, { marginTop: 2, color: palette.success }]}>Thank you for sending this! The value is now confirmed and in the app for everyone.</Text> : null}
          {partly ? <Text style={[type.caption, { marginTop: 2, color: palette.success }]}>Thank you! Some of the levels you sent are now confirmed. This is what is still needed:</Text> : null}
          {confirmed ? null : <Text style={[type.caption, { marginTop: 2 }]}>{r.detail}{r.evidence ? ` ${r.evidence}` : ''}{r.verifiedOn ? ` Last checked ${r.verifiedOn}.` : ''}{r.variant ? ` Applies to: ${r.variant}.` : ''}</Text>}
        </View>
        <Badge label={STATUS_LABEL[r.status]} color={STATUS_COLOR[r.status]} />
      </Row>
    </Pressable>
  );
}

export default function BuildTheCodex() {
  const { list, prefs, setPrefs } = useCodex();
  const hints = useProfileHints();
  const desktop = useDesktop();
  const [picked, setPicked] = useState<CodexRequest | null>(null);
  const [cat, setCat] = useState<CodexCategory | 'All'>('All');
  const [q, setQ] = useState('');
  const now = Date.now();
  const mine = varied(forYou(list, hints, prefs, now)).slice(0, 5);
  const wanted = varied(mostWanted(list, prefs, now).filter((r) => !mine.includes(r))).slice(0, 5);
  const all = useMemo(() => openRequests(list).filter((r) => (cat === 'All' || r.category === cat) && (!q.trim() || `${r.title} ${r.detail} ${r.category} ${r.where}`.toLowerCase().includes(q.trim().toLowerCase()))), [list, cat, q]);
  const cats = CODEX_CATEGORIES.filter((c) => list.some((r) => r.category === c && r.status !== 'done'));
  const done = recentlyCompleted(list, now);
  const sent = Object.entries(prefs.submitted).sort((a, b) => b[1].localeCompare(a[1]));
  const snoozed = prefs.snoozeUntil > now;

  return (
    <Screen wide>
      <Stack.Screen options={{ title: 'Build the Codex' }} />
      <Card accent={palette.gold}>
        <Row gap={space.sm}><ScrollText size={20} color={palette.gold} /><Text style={[type.title, { color: palette.gold }]}>Build the Codex</Text></Row>
        <Text style={[type.bodySecondary, { marginTop: 4 }]}>Built by a player. Improved by the community. Frozen Codex has no access to the game's data, so some numbers are missing or estimated. If you can open one of these screens, a screenshot helps everyone. No account needed, and every part of the app works the same whether you send anything or not.</Text>
      </Card>

      <View style={desktop ? { flexDirection: 'row', gap: space.lg, alignItems: 'flex-start' } : undefined}>
        <View style={desktop ? { flex: 1, minWidth: 0 } : undefined}>
          {mine.length ? <><SectionHeader title="For you" subtitle="Matched to what you've recorded; you may not see every screen" /><Card style={{ paddingVertical: 0 }}>{mine.map((r) => <RequestRow key={r.id} r={r} onPick={setPicked} />)}</Card></> : null}
          {wanted.length ? <><SectionHeader title="Most wanted" subtitle="These would improve the app the most" /><Card style={{ paddingVertical: 0 }}>{wanted.map((r) => <RequestRow key={r.id} r={r} onPick={setPicked} />)}</Card></> : null}
          {sent.length ? (
            <>
              <SectionHeader title="Sent from this device" subtitle="Each is checked first, then marked confirmed once it is in the app" />
              <Card style={{ paddingVertical: 0 }}>{sent.map(([id, at]) => { const { request, confirmed, partly } = sentState(list, id); return <RequestRow key={id} r={request} onPick={confirmed ? () => undefined : setPicked} sent={at} confirmed={confirmed} partly={partly} />; })}</Card>
            </>
          ) : null}
          {done.length ? <><SectionHeader title="Recently completed" subtitle="Confirmed from player screenshots" /><Card style={{ paddingVertical: 0 }}>{done.map((r) => <RequestRow key={r.id} r={r} onPick={() => undefined} />)}</Card></> : null}
        </View>
        <View style={desktop ? { flex: 1, minWidth: 0 } : undefined}>
          <SectionHeader title="Browse all requests" subtitle={`${openRequests(list).length} open`} />
          <Field value={q} onChangeText={setQ} placeholder="Search requests" />
          <ChipRow>{(['All', ...cats] as const).map((c) => <Chip key={c} label={c} active={cat === c} onPress={() => setCat(c)} />)}</ChipRow>
          <Card style={{ paddingVertical: 0, marginTop: space.sm }}>
            {all.length ? all.map((r) => <RequestRow key={r.id} r={r} onPick={setPicked} sent={prefs.submitted[r.id]} />) : <Text style={[type.caption, { paddingVertical: space.md }]}>No open requests here.</Text>}
          </Card>
        </View>
      </View>

      <SectionHeader title="Suggestions" />
      <Card>
        <Text style={type.caption}>Requests are only shown inside the app, never as notifications. Choices here stay on this device.</Text>
        <Row gap={space.md} style={{ marginTop: space.sm, flexWrap: 'wrap' }}>
          <Pressable onPress={() => setPrefs({ ...prefs, snoozeUntil: snoozed ? 0 : now + SNOOZE_DAYS * 86_400_000 })} accessibilityRole="button"><Text style={[type.body, { color: palette.cyan }]}>{snoozed ? 'Resume suggestions' : `Pause for ${SNOOZE_DAYS} days`}</Text></Pressable>
          <Pressable onPress={() => setPrefs({ ...prefs, off: !prefs.off })} accessibilityRole="button"><Text style={[type.body, { color: palette.cyan }]}>{prefs.off ? 'Turn suggestions back on' : 'Turn off suggestions'}</Text></Pressable>
          {Object.keys(prefs.dismissed).length ? <Pressable onPress={() => setPrefs({ ...prefs, dismissed: {} })} accessibilityRole="button"><Text style={[type.body, { color: palette.cyan }]}>Show dismissed requests again</Text></Pressable> : null}
        </Row>
        {prefs.off ? <Text style={[type.caption, { marginTop: space.xs }]}>Suggestions are off: Home and tool screens won't show requests. You can still send from this page.</Text> : null}
      </Card>
      {picked && picked.status !== 'done' ? <CodexSubmitSheet request={picked} onClose={() => setPicked(null)} /> : null}
    </Screen>
  );
}
