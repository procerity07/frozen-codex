import { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Stack, router } from 'expo-router';
import { ChevronRight } from 'lucide-react-native';
import { Button, Card, Field, Screen, SectionHeader } from '@/components/ui';
import { showMessage } from '@/components/ui/showMessage';
import { EventSettingsForm } from '@/components/conquest/EventSettingsForm';
import { palette, space, type } from '@/theme';
import { DEFAULT_SETTINGS, type Settings } from '@/lib/conquest';
import { acceptLeaderKey, conquestApi, useConquest } from '@/services/conquestApi';

/** Finds an event id (and leader key) in a pasted link or message, or a bare id. */
function readLink(t: string): { id: string; key?: string } | null {
  const m = t.match(/\/cl\/([A-Za-z0-9]{6})(?![A-Za-z0-9])(?:\?k=([A-Za-z0-9]{20,64}))?/) ?? t.trim().match(/^([A-Za-z0-9]{6})(?:\?k=([A-Za-z0-9]{20,64}))?$/);
  return m ? { id: m[1]!, key: m[2] } : null;
}

/** Conquest of Lords planner: start an event, or open one you lead or signed up to. */
export default function ConquestHome() {
  const { load, lead, mine, rememberLead } = useConquest();
  const [creating, setCreating] = useState(false);
  const [busy, setBusy] = useState(false);
  const [link, setLink] = useState('');
  useEffect(() => { void load(); }, [load]);

  const create = async (settings: Settings) => {
    setBusy(true);
    try {
      const r = await conquestApi.create(settings);
      rememberLead(r.id, r.key, { title: settings.title, date: settings.date, at: Date.now() });
      router.push(`/cl/${r.id}`);
      showMessage('Event created', 'Copy your leader link from the Event tab and keep it somewhere safe. Without it, only this device can run the event.');
    } catch (e) { showMessage("Couldn't create the event", (e as Error).message); } finally { setBusy(false); }
  };
  const open = async () => {
    const r = readLink(link);
    if (!r) { showMessage('Not a planner link', 'Paste the whole link your organiser shared, for example frozen-codex.pages.dev/cl/7Kq2Ab.'); return; }
    if (r.key) await acceptLeaderKey(r.id, r.key);
    router.push(`/cl/${r.id}`);
  };
  const row = (id: string, title: string, sub: string) => (
    <Pressable key={id} onPress={() => router.push(`/cl/${id}`)} accessibilityRole="button" accessibilityLabel={`Open ${title}`}>
      <Card style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
        <View style={{ flex: 1 }}><Text style={[type.body, { fontWeight: '700' }]}>{title}</Text><Text style={type.caption}>{sub}</Text></View>
        <ChevronRight size={20} color={palette.textSecondary} />
      </Card>
    </Pressable>
  );
  const leading = Object.entries(lead).sort((a, b) => b[1].at - a[1].at);
  const joined = Object.entries(mine).filter(([id]) => !lead[id]).sort((a, b) => b[1].at - a[1].at);

  return (
    <Screen>
      <Stack.Screen options={{ title: 'Conquest of Lords planner' }} />
      <View style={{ gap: space.lg }}>
        <View style={{ gap: space.xs }}>
          <Text style={type.display}>Conquest of Lords</Text>
          <Text style={type.bodySecondary}>Sign-ups, captains and shifts for the Hall of Might and the four Spires. Two 3-hour shifts cover the 6 hours in a row that win.</Text>
        </View>
        {creating ? (
          <View style={{ gap: space.md }}>
            <SectionHeader title="New event" subtitle="You get a link for members and a private leader link." />
            <EventSettingsForm initial={DEFAULT_SETTINGS} isNew submitLabel="Create event" busy={busy} onSubmit={(s) => { void create(s); }} />
            <Button variant="ghost" label="Cancel" onPress={() => setCreating(false)} />
          </View>
        ) : (
          <Card style={{ gap: space.sm }}>
            <Text style={type.heading}>Organising?</Text>
            <Text style={type.bodySecondary}>Set the date and rules, share one link, and members sign up from the app or the website. Auto-sort builds the plan; you publish it to the same link.</Text>
            <Button variant="gold" label="Create an event" onPress={() => setCreating(true)} />
          </Card>
        )}
        <Card style={{ gap: space.sm }}>
          <Text style={type.heading}>Got a link?</Text>
          <Field label="Paste the planner link" value={link} onChangeText={setLink} placeholder="frozen-codex.pages.dev/cl/…" autoCapitalize="none" autoCorrect={false} />
          <Button variant="secondary" label="Open" onPress={() => { void open(); }} disabled={!link.trim()} />
        </Card>
        {leading.length ? <View style={{ gap: space.sm }}><SectionHeader title="Events you lead" />{leading.map(([id, r]) => row(id, r.title || 'Conquest of Lords', r.date || 'Leader'))}</View> : null}
        {joined.length ? <View style={{ gap: space.sm }}><SectionHeader title="Events you signed up to" />{joined.map(([id, r]) => row(id, r.title || 'Conquest of Lords', r.date || ''))}</View> : null}
        <Text style={type.caption}>Sign-ups and plans are kept on the Frozen Codex server so everyone with the link sees the same thing. Events unused for 90 days are deleted.</Text>
      </View>
    </Screen>
  );
}
