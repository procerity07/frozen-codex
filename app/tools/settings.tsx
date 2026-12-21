import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Linking, Platform, Pressable, Switch, Text, View } from 'react-native';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { ShareAccount } from '@/components/domain/ShareAccount';
import { TroopEmblem } from '@/components/ui';
import type { TroopFocus } from '@/types/game';
import Constants from 'expo-constants';
import { Bell, Database, Download, Heart, Languages, RefreshCw, Smartphone, Sparkles, Upload, User } from 'lucide-react-native';
import { palette, space, type } from '@/theme';
import { TranslateCard } from '@/components/domain/TranslateCard';
import { Badge, Button, Card, Chip, ChipRow, CollapsibleSection, Field, NumberField, Row, Screen, SectionHeader, Stat } from '@/components/ui';
import { DEVICE_KEYS, MAX_PROFILES, PROFILE_KEYS, selectPersisted, useAppStore, type PersistedState } from '@/store/useAppStore';
import { useUi } from '@/store/useUi';
import { dbStats, getMeta } from '@/db/repo';
import { checkForUpdates, DEFAULT_MANIFEST_URL, type SyncResult } from '@/db/ota';
import { clearContentCache } from '@/services/content';
import { useLiveData } from '@/store/useLiveData';
import { clearRecovery, exportProfile, exportRoster, importProfile, importRoster, loadRecovery, orphanRecoveries, saveRecovery } from '@/services/backup';
import { ensurePermission, refreshAlarms, scheduleDailyReset } from '@/services/notifications';
import { SmartReminders } from '@/components/domain/SmartReminders';
import { SEED_VERSION } from '@/data/seed';
import { checkForAppUpdate, CURRENT_VERSION, type UpdateCheck } from '@/services/appUpdate';
import { openDownload } from '@/components/domain/UpdateBanner';
import { hasWhatsNew, WhatsNewSheet } from '@/components/domain/Dashboard';
import { FeedbackCard } from '@/components/domain/FeedbackCard';
import { LinkDevicesCard } from '@/components/domain/LinkDevicesCard';
import { syncAvailable } from '@/services/deviceSync';

const LEADS = [5, 10, 15, 30, 60];

/** Only the profile's own data from a saved copy; this device's settings stay as they are now. */
function withDeviceSettings(data: Partial<PersistedState>): Partial<PersistedState> {
  const cur = selectPersisted(useAppStore.getState()) as Record<string, unknown>;
  const out: Record<string, unknown> = {};
  for (const k of PROFILE_KEYS) if (k in data) out[k] = (data as Record<string, unknown>)[k];
  for (const k of DEVICE_KEYS) out[k] = cur[k];
  return out as Partial<PersistedState>;
}

export default function SettingsScreen() {
  const s = useAppStore();
  const params = useLocalSearchParams<{ section?: string }>();
  const [recovery, setRecovery] = useState<{ profileName: string; savedAt: string } | null>(null);
  const [orphans, setOrphans] = useState<{ profileId: string; profileName: string; savedAt: string }[]>([]);
  const profileIds = s.profiles.map((p) => p.id).join(',');
  useEffect(() => {
    setRecovery(null);
    loadRecovery(s.activeProfile).then((c) => setRecovery(c ? { profileName: c.profileName, savedAt: c.savedAt } : null)).catch(() => undefined);
    orphanRecoveries(profileIds.split(',')).then(setOrphans).catch(() => undefined);
  }, [s.activeProfile, profileIds]);
  const [stats, setStats] = useState<{ heroes: number; events: number; sophia: number; codes: number } | null>(null);
  const [otaVersion, setOtaVersion] = useState<string | null>(null);
  const [syncedAt, setSyncedAt] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<SyncResult | null>(null);
  const [resetAlarm, setResetAlarm] = useState(!!s.alarms['daily-reset']);
  const [appCheck, setAppCheck] = useState<UpdateCheck | null>(null);
  const [appBusy, setAppBusy] = useState(false);
  const [notesOpen, setNotesOpen] = useState(false);

  const loadStats = () => {
    dbStats().then(setStats).catch(() => undefined);
    getMeta('ota_version').then(setOtaVersion).catch(() => undefined);
    getMeta('ota_synced_at').then(setSyncedAt).catch(() => undefined);
  };
  useEffect(loadStats, []);

  const sync = async (force: boolean) => {
    setBusy(true);
    const r = await checkForUpdates(s.manifestUrl.trim() || DEFAULT_MANIFEST_URL, force);
    if (r.status === 'updated') clearContentCache();
    setResult(r);
    setBusy(false);
    loadStats();
  };

  return (
    <Screen>
      <Stack.Screen options={{ title: 'Settings' }} />
      <CollapsibleSection title="Account" icon={User} subtitle="Realm, lord name, main troop type, first-time setup" initiallyOpen={params.section === 'account'}>
            <Card>
        <Row>
          <Field label="Realm (server) #" value={s.realm.number || s.realm.server} onChangeText={(v) => s.setRealm({ number: v, server: v })} keyboardType="numeric" placeholder="412" />
          <NumberField label="Realm age, weeks (optional)" value={s.realm.ageWeeks} onChange={(n) => s.setRealm({ ageWeeks: n })} max={1000} />
        </Row>
        <Row style={{ marginTop: space.sm }}>
          <Field label="Lord name" value={s.realm.lordName} onChangeText={(v) => s.setRealm({ lordName: v })} autoCapitalize="none" />
        </Row>
        <Text style={[type.caption, { marginTop: space.md, marginBottom: 4 }]}>Main troop type (used to highlight upgrades and suggestions)</Text>
        <ChipRow>
          {(['Infantry', 'Cavalry', 'Archer', 'All'] as TroopFocus[]).map((f) => <Chip key={f} label={f} active={s.troopFocus === f} leading={<TroopEmblem type={f} size={14} />} onPress={() => s.setTroopFocus(f)} />)}
        </ChipRow>
        <Text style={[type.caption, { marginTop: space.sm }]}>Realm age decides which Radiant / Ace Hero Choice Card the Event Points Calculator shows.</Text>
      </Card>
      <View style={{ marginTop: space.sm }}>
        <Button icon={Sparkles} variant="secondary" label="Run first-time setup again" onPress={() => { s.setOnboarded(false); router.replace('/onboarding'); }} />
      </View>
      </CollapsibleSection>

      <CollapsibleSection title="Alerts" icon={Bell} subtitle="Alarm lead time and exact alarms" initiallyOpen={false}>
            <Text style={type.caption}>Lead time before event start</Text>
      <ChipRow>{LEADS.map((m) => <Chip key={m} label={`${m} min`} active={s.alarmLeadMinutes === m} onPress={() => { s.setAlarmLead(m); refreshAlarms(useLiveData.getState().events, useAppStore.getState()).catch(() => undefined); }} />)}</ChipRow>
      <Card>
        <Row style={{ justifyContent: 'space-between' }}>
          <View style={{ flex: 1 }}>
            <Text style={type.body}>Daily reset reminder</Text>
            <Text style={type.caption}>{s.alarmLeadMinutes} min before 00:00 UTC</Text>
          </View>
          <Switch
            value={resetAlarm}
            trackColor={{ true: palette.cyan, false: palette.border }}
            thumbColor={palette.text}
            onValueChange={async (on) => {
              if (on && !(await ensurePermission())) return;
              await scheduleDailyReset(on, s.alarmLeadMinutes);
              s.setAlarm('daily-reset', on);
              setResetAlarm(on);
            }}
          />
        </Row>
        <Text style={[type.caption, { marginTop: space.sm }]}>Changing the lead time moves every alarm that is already set.</Text>
      </Card>
      <SmartReminders />
      </CollapsibleSection>

      <CollapsibleSection title="Language & display" icon={Languages} subtitle="Translation, hero portraits, app tour" initiallyOpen={false}>
      <TranslateCard />
            <Card>
        <Row style={{ justifyContent: 'space-between' }}>
          <View style={{ flex: 1 }}>
            <Text style={type.body}>Show hero portraits</Text>
            <Text style={type.caption}>Use enhanced portraits stored with the app. Turn off to use initials in compact hero slots.</Text>
          </View>
          <Switch value={s.showPortraits} onValueChange={s.setShowPortraits} trackColor={{ true: palette.cyan, false: palette.border }} thumbColor={palette.text} />
        </Row>
      </Card>
      <Card>
        <Row style={{ justifyContent: 'space-between' }}>
          <View style={{ flex: 1 }}>
            <Text style={type.body}>Vibration on tap</Text>
            <Text style={type.caption}>A small buzz when you tap buttons and switches. Turn off if you don't like it.</Text>
          </View>
          <Switch value={s.hapticsOn !== false} onValueChange={s.setHapticsOn} accessibilityLabel="Vibration on tap" trackColor={{ true: palette.cyan, false: palette.border }} thumbColor={palette.text} />
        </Row>
      </Card>
      <Card>
        <Text style={type.body}>Show me around</Text>
        <Text style={type.caption}>A quick look at what each tab does.</Text>
        <View style={{ marginTop: space.sm }}><Button compact variant="secondary" label="Show the tour again" onPress={() => { router.navigate('/'); setTimeout(() => useUi.getState().openTour(), 300); }} /></View>
      </Card>
      </CollapsibleSection>

      <CollapsibleSection title="Data & updates" icon={Database} subtitle="App and database updates, feedback" initiallyOpen={false}>
      {Platform.OS !== 'web' ? (<>
      <SectionHeader title="App updates" icon={Smartphone} />
      <Card>
        <Row style={{ justifyContent: 'space-between' }}>
          <Stat label="Installed version" value={`v${CURRENT_VERSION}`} />
          {appCheck?.status === 'update' ? <Badge label={`v${appCheck.release.version} available`} color={palette.gold} /> : null}
          {appCheck?.status === 'current' ? <Badge label="Up to date" color={palette.success} /> : null}
        </Row>
        <View style={{ marginTop: space.md }}>
          {appCheck?.status === 'update' ? (
            <Button icon={Download} variant="gold" label={`Download v${appCheck.release.version}`} onPress={() => openDownload(appCheck.release)} />
          ) : (
            <Button icon={RefreshCw} variant="secondary" label="Check for app updates" disabled={appBusy} onPress={() => {
              setAppBusy(true);
              checkForAppUpdate(true).then(setAppCheck).finally(() => setAppBusy(false));
            }} />
          )}
        </View>
        {appCheck?.status === 'error' ? <Text style={[type.caption, { marginTop: space.sm, color: palette.danger }]}>{appCheck.message}</Text> : null}
        {s.setupHidden ? <View style={{ marginTop: space.sm }}><Button variant="ghost" label="Show setup steps on Home again" onPress={() => useAppStore.setState({ setupHidden: false })} /></View> : null}
        {hasWhatsNew() ? <View style={{ marginTop: space.sm }}><Button icon={Sparkles} variant="ghost" label={`What's new in v${CURRENT_VERSION}`} onPress={() => setNotesOpen(true)} /></View> : null}
      </Card>
      </>) : null}
      <WhatsNewSheet open={notesOpen} onClose={() => setNotesOpen(false)} />

      <SectionHeader title="Database updates" icon={Database} subtitle="Tap to get the latest heroes, events, Sophia answers, codes and shops without a new APK" />
      <Card>
        <Row style={{ justifyContent: 'space-between' }}>
          <Stat label="Bundled seed" value={`v${SEED_VERSION}`} />
          <Stat label="Data pack" value={otaVersion ? `v${otaVersion}` : 'none'} align="right" color={otaVersion ? palette.cyan : palette.textMuted} />
        </Row>
        {stats ? (
          <Text style={[type.numberSmall, { marginTop: space.sm }]}>{stats.heroes} heroes · {stats.events} events · {stats.sophia} answers · {stats.codes} codes</Text>
        ) : null}
        {syncedAt ? <Text style={[type.caption, { marginTop: 2 }]}>Last sync {syncedAt.slice(0, 16).replace('T', ' ')} UTC</Text> : null}
        <View style={{ marginTop: space.md }}>
          <Field label="Manifest URL" value={s.manifestUrl} onChangeText={s.setManifestUrl} placeholder={DEFAULT_MANIFEST_URL} autoCapitalize="none" autoCorrect={false} keyboardType="url" />
        </View>
        <Row style={{ marginTop: space.md }}>
          <View style={{ flex: 1 }}><Button icon={RefreshCw} label="Check for updates" disabled={busy} onPress={() => { sync(false).catch(() => undefined); }} /></View>
          <Button variant="secondary" label="Force" disabled={busy} onPress={() => { sync(true).catch(() => undefined); }} />
        </Row>
        {busy ? <ActivityIndicator color={palette.cyan} style={{ marginTop: space.md }} /> : null}
        {result ? (
          <View style={{ marginTop: space.md, gap: 4 }}>
            <Badge label={result.status === 'updated' ? 'Updated' : result.status === 'up-to-date' ? 'Up to date' : 'Failed'} color={result.status === 'error' ? palette.danger : palette.success} />
            <Text style={type.bodySecondary}>{result.message}</Text>
            {result.status === 'updated' ? <Text style={type.numberSmall}>+{result.counts.heroes} heroes · +{result.counts.events} events · +{result.counts.giftCodes} codes · +{result.counts.sophia} answers</Text> : null}
          </View>
        ) : null}
      </Card>

      </CollapsibleSection>

      <CollapsibleSection id="settings.backup" title="Backup & Transfer" icon={Upload} subtitle="Formerly Data & backup: backups, transfer codes, hero files and recovery" initiallyOpen={params.section === 'backup'} forceOpen={params.section === 'backup'}>
      <Card>
        <Text style={type.heading}>What each option moves</Text>
        <Text style={[type.caption, { marginTop: 4 }]}>{'• JSON backup: everything in the profile in use (heroes, Castle, equipment, events, reminders, Home layout) plus app settings. Saved as a file.\n• Transfer code: the same profile data as text you copy. No app settings.\n• Hero file: only My Heroes.\n• Link your devices: keeps a phone and computer in step.\nNothing is uploaded unless you link devices.'}</Text>
      </Card>
      <ShareAccount />
      {syncAvailable() ? (<>
        <SectionHeader title="Link your devices" subtitle="Phone and computer in step, no account" />
        <LinkDevicesCard />
      </>) : null}

      <SectionHeader title="Backup" subtitle="The profile in use, plus app settings" />
      <Card>
        <Text style={[type.caption, { marginBottom: space.sm }]}>Moving from the website to the app (or between phones): tap Export JSON there, get the frozen-codex-backup file onto this device (email or Drive, then download it), then tap Import JSON here and pick New profile if unsure. Full steps: Tools → Game Guides → Move Your Data.</Text>
        <Row>
          <View style={{ flex: 1 }}><Button icon={Upload} variant="secondary" label="Export JSON" onPress={() => { exportProfile(selectPersisted(useAppStore.getState())).catch((e: unknown) => Alert.alert('Export failed', String(e))); }} /></View>
          <View style={{ flex: 1 }}><Button icon={Download} variant="secondary" label="Import JSON" onPress={() => {
            importProfile().then((res) => {
              if (!res) return;
              const data = res.data;
              const fixed = res.warnings.length ? ` ${res.warnings.length} damaged or out-of-range value${res.warnings.length === 1 ? ' was' : 's were'} reset or skipped.` : '';
              // The profile this choice is for, checked again before anything is written.
              const pid = useAppStore.getState().activeProfile;
              const moved = () => Alert.alert('Import stopped', 'You switched profile, so nothing was changed. Open the profile you want and import again.');
              Alert.alert('Where should this backup go?', `Into a new profile keeps your current one. Replacing overwrites the profile you are using now. This device's own settings stay as they are.${fixed}`, [
                { text: 'Cancel', style: 'cancel' },
                { text: 'New profile', onPress: () => {
                  // One step that only ever adds a profile; at the limit nothing changes.
                  const id = useAppStore.getState().restoreAsNewProfile(String(data.realm?.lordName ?? ''), data);
                  if (!id) Alert.alert('Too many profiles', `You already have ${MAX_PROFILES}. Delete one on the My Castle tab first. Nothing was changed.`);
                } },
                { text: 'Replace this one', style: 'destructive', onPress: () => {
                  const st = useAppStore.getState();
                  if (st.activeProfile !== pid) { moved(); return; }
                  const name = st.profiles.find((p) => p.id === pid)?.name ?? 'Profile';
                  // Keep a copy of the profile first, so "Undo last import" can bring it back. If that fails, nothing is imported.
                  saveRecovery(pid, name, selectPersisted(st))
                    .then(() => {
                      if (useAppStore.getState().activeProfile !== pid) { moved(); return; }
                      useAppStore.getState().importState(withDeviceSettings(data));
                      setRecovery({ profileName: name, savedAt: new Date().toISOString() });
                    })
                    .catch(() => Alert.alert('Import stopped', 'Could not save a copy of your current profile first, so nothing was changed.'));
                } },
              ]);
            }).catch((e: unknown) => Alert.alert('Import failed', e instanceof Error ? e.message : String(e)));
          }} /></View>
        </Row>
        {recovery ? (
          <View style={{ marginTop: space.md }}>
            <Text style={[type.caption, { marginBottom: space.sm }]}>{`A copy of "${recovery.profileName}" was saved before the last import (${new Date(recovery.savedAt).toLocaleString()}).`}</Text>
            <Button variant="secondary" label="Undo last import" onPress={() => {
              const pid = useAppStore.getState().activeProfile;
              Alert.alert('Undo last import?', `Puts "${recovery.profileName}" back the way it was before the import. Changes made since then are lost.`, [
                { text: 'Cancel', style: 'cancel' },
                { text: 'Undo import', style: 'destructive', onPress: () => {
                  if (useAppStore.getState().activeProfile !== pid) { Alert.alert('Nothing changed', 'You switched profile, so the copy was not restored.'); return; }
                  loadRecovery(pid).then((c) => {
                    if (!c) { Alert.alert('Nothing to undo', 'The saved copy could not be read.'); return; }
                    if (useAppStore.getState().activeProfile !== pid) { Alert.alert('Nothing changed', 'You switched profile, so the copy was not restored.'); return; }
                    useAppStore.getState().importState(withDeviceSettings(c.data));
                    return clearRecovery(pid).then(() => { setRecovery(null); Alert.alert('Import undone', `"${c.profileName}" is back as it was.`); });
                  }).catch(() => undefined);
                } },
              ]);
            }} />
          </View>
        ) : null}
        {orphans.map((o) => (
          <View key={o.profileId} style={{ marginTop: space.md }}>
            <Text style={[type.caption, { marginBottom: space.sm }]}>{`A saved copy of the deleted profile "${o.profileName}" (${new Date(o.savedAt).toLocaleString()}) can be brought back as a new profile. No other profile is changed.`}</Text>
            <View style={{ flexDirection: 'row', gap: space.sm }}>
              <Button variant="secondary" label="Restore as new profile" onPress={() => {
                if (useAppStore.getState().profiles.length >= MAX_PROFILES) { Alert.alert('Too many profiles', `You already have ${MAX_PROFILES}. Delete one on the My Castle tab first.`); return; }
                loadRecovery(o.profileId).then((c) => {
                  if (!c) { Alert.alert('Could not restore', 'The saved copy could not be read.'); return; }
                  // Checked again after loading: one step that only ever adds a profile, never overwrites one.
                  const id = useAppStore.getState().restoreAsNewProfile(o.profileName, c.data);
                  if (!id) { Alert.alert('Too many profiles', `You already have ${MAX_PROFILES}. Delete one on the My Castle tab first. Nothing was changed.`); return; }
                  return clearRecovery(o.profileId).then(() => { setOrphans((l) => l.filter((x) => x.profileId !== o.profileId)); Alert.alert('Restored', `"${o.profileName}" was added as a new profile.`); });
                }).catch(() => undefined);
              }} />
              <Button variant="secondary" label="Discard" onPress={() => {
                Alert.alert('Discard this copy?', `The saved copy of "${o.profileName}" will be deleted.`, [
                  { text: 'Cancel', style: 'cancel' },
                  { text: 'Discard', style: 'destructive', onPress: () => { clearRecovery(o.profileId).then(() => setOrphans((l) => l.filter((x) => x.profileId !== o.profileId))).catch(() => undefined); } },
                ]);
              }} />
            </View>
          </View>
        ))}
      </Card>
      <Card>
        <Text style={type.body}>My Heroes</Text>
        <Text style={type.caption}>{Object.keys(s.roster).length} heroes saved. Importing adds or updates heroes and keeps everything else.</Text>
        <Row style={{ marginTop: space.md }}>
          <View style={{ flex: 1 }}><Button icon={Upload} variant="secondary" label="Export My Heroes" onPress={() => { exportRoster(s.roster).catch((e: unknown) => Alert.alert('Export failed', String(e))); }} /></View>
          <View style={{ flex: 1 }}><Button icon={Download} variant="secondary" label="Import My Heroes" onPress={() => {
            importRoster().then((r) => {
              if (!r) return;
              const n = Object.keys(r.entries).length;
              Alert.alert('Import My Heroes?', `${n} hero${n === 1 ? '' : 'es'} will be added or updated.${r.skipped.length ? ` ${r.skipped.length} unknown entr${r.skipped.length === 1 ? 'y' : 'ies'} skipped.` : ''}`, [
                { text: 'Cancel', style: 'cancel' },
                { text: 'Import', onPress: () => s.mergeRoster(r.entries) },
              ]);
            }).catch((e: unknown) => Alert.alert('Import failed', e instanceof Error ? e.message : String(e)));
          }} /></View>
        </Row>
      </Card>


      <FeedbackCard />
      </CollapsibleSection>

      {Platform.OS === 'web' ? (
        <Card style={{ marginTop: space.lg }}>
          <Text style={type.body}>Support Frozen Codex</Text>
          <Text style={type.caption}>Frozen Codex is free. If you find it useful, you can leave a tip on Ko-fi.</Text>
          <View style={{ marginTop: space.md }}><Button icon={Heart} variant="secondary" label="Tip on Ko-fi" onPress={() => { Linking.openURL('https://ko-fi.com/frozencodex').catch(() => undefined); }} /></View>
        </Card>
      ) : null}

      <Text style={[type.caption, { textAlign: 'center', marginTop: space.xl }]}>
        Frozen Codex {Constants.expoConfig?.version ?? ''} · Unofficial fan companion, not affiliated with 37GAMES.
      </Text>
      <Text style={[type.caption, { textAlign: 'center', marginTop: space.xs }]}>
        Hero portraits and Codex artwork are unofficial AI-assisted interpretations of player-supplied game screenshots. They may differ from the original artwork.
      </Text>
    </Screen>
  );
}
