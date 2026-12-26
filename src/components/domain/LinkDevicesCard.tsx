import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Platform, Share, Text, View } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import * as Updates from 'expo-updates';
import { Copy, Link2, RefreshCw, Share2, Unlink } from 'lucide-react-native';
import { palette, space, type } from '@/theme';
import { Badge, Button, Card, Field, Row } from '@/components/ui';
import { formatCode } from '@/lib/syncCore';
import { clearUnlinkNotice, createLink, getLink, joinLink, onLinkChange, syncAvailable, syncNow, unlink, unlinkNotice, UPDATE_NEEDED, type LinkInfo } from '@/services/deviceSync';
import { useAppStore } from '@/store/useAppStore';

/** Settings card: link this profile with other devices (phone, computer) using a code. No account. */
/** Downloads the newest app code and restarts into it; on the web, reloads the page. */
async function updateNow(): Promise<void> {
  if (Platform.OS === 'web') { (globalThis as { location?: { reload: () => void } }).location?.reload(); return; }
  if (!Updates.isEnabled) throw new Error('Updates are not available in this build. Install the newest version from the Frozen Codex releases page.');
  const check = await Updates.checkForUpdateAsync();
  if (!check.isAvailable) throw new Error('No newer version is ready yet. If this keeps happening, install the newest version from the Frozen Codex releases page.');
  await Updates.fetchUpdateAsync();
  await Updates.reloadAsync();
}

export function LinkDevicesCard() {
  const [link, setLink] = useState<LinkInfo | null>(null);
  const [busy, setBusy] = useState(false);
  const [working, setWorking] = useState(false);
  const [joining, setJoining] = useState(false);
  const [codeText, setCodeText] = useState('');
  const [showCode, setShowCode] = useState(false);
  const profiles = useAppStore((s) => s.profiles);
  const active = useAppStore((s) => s.activeProfile);

  useEffect(() => {
    getLink().then(setLink).catch(() => undefined);
    return onLinkChange((l, b) => { setLink(l); setBusy(b); });
  }, []);

  if (!syncAvailable()) return null;

  const run = (f: () => Promise<unknown>, done?: string) => {
    setWorking(true);
    f().then(() => { if (done) Alert.alert('Done', done); })
      .catch((e: unknown) => Alert.alert('Something went wrong', e instanceof Error ? e.message : String(e)))
      .finally(() => setWorking(false));
  };

  const linkedName = link ? profiles.find((p) => p.id === link.profileId)?.name ?? 'a deleted profile' : '';
  const otherProfile = link && link.profileId !== active;

  if (!link) {
    return (
      <Card>
        <Row style={{ gap: space.sm }}><Link2 size={18} color={palette.cyan} /><Text style={type.body}>Link your devices</Text></Row>
        <Text style={[type.caption, { marginTop: space.xs }]}>Keep this profile the same on your phone and computer. No account, no email: the devices share a secret link code. Your data is locked on the device before it is sent, so the link store only ever holds scrambled text it can't read.</Text>
        {unlinkNotice ? <Text style={[type.caption, { marginTop: space.xs, color: palette.gold }]} onPress={clearUnlinkNotice}>{unlinkNotice}</Text> : null}
        {joining ? (
          <View style={{ marginTop: space.md, gap: space.sm }}>
            <Field label="Link code from your other device" value={codeText} onChangeText={setCodeText} placeholder="ABCDE-FGHJK-MNPQR-STVWX-YZ012" autoCapitalize="characters" autoCorrect={false} />
            <Text style={type.caption}>Where both devices have the same thing, the other device's copy is kept. Anything only this device has is added. A copy of this profile is saved first, so you can undo it (Backup › Undo last import).</Text>
            <Row>
              <View style={{ flex: 1 }}><Button label="Link" disabled={working || !codeText.trim()} onPress={() => run(() => joinLink(codeText).then(() => { setJoining(false); setCodeText(''); }), 'This device is now linked. Changes on either device will show on the other.')} /></View>
              <Button variant="secondary" label="Cancel" onPress={() => { setJoining(false); setCodeText(''); }} />
            </Row>
          </View>
        ) : (
          <Row style={{ marginTop: space.md }}>
            <View style={{ flex: 1 }}><Button icon={Link2} label="Start a link here" disabled={working} onPress={() => run(async () => { await createLink(); setShowCode(true); })} /></View>
            <View style={{ flex: 1 }}><Button variant="secondary" label="I have a code" disabled={working} onPress={() => setJoining(true)} /></View>
          </Row>
        )}
        {working ? <ActivityIndicator color={palette.cyan} style={{ marginTop: space.md }} /> : null}
      </Card>
    );
  }

  const pretty = formatCode(link.code);
  return (
    <Card>
      <Row style={{ justifyContent: 'space-between' }}>
        <Row style={{ gap: space.sm }}><Link2 size={18} color={palette.cyan} /><Text style={type.body}>Linked devices</Text></Row>
        <Badge label={link.lastError ? 'Not synced' : 'Linked'} color={link.lastError ? palette.danger : palette.success} />
      </Row>
      <Text style={[type.caption, { marginTop: space.xs }]}>{`Profile "${linkedName}" syncs with your other linked devices. Changes are sent a few seconds after you make them and fetched when the app opens.`}</Text>
      {otherProfile ? <Text style={[type.caption, { marginTop: space.xs, color: palette.gold }]}>{`You are using a different profile now. Syncing is paused until you switch back to "${linkedName}".`}</Text> : null}
      {link.lastSync ? <Text style={[type.caption, { marginTop: space.xs }]}>{`Last synced ${new Date(link.lastSync).toLocaleString()}`}</Text> : null}
      <Text style={[type.caption, { marginTop: space.sm }]}>How linking works: changes to different heroes, buildings and gear on different devices are combined. If the same thing was changed on two devices, the change made most recently is normally kept, using the time it was made, even if it was made offline. A device with a badly wrong clock can still win, so check your data after linking. Deleted items are remembered for 90 days so an older device can't bring them back; a device offline for longer than that may restore them. Linked data unused for a year is removed from the store. You can keep using the app offline or without linking.</Text>
      {link.lastError ? <Text style={[type.caption, { marginTop: space.xs, color: palette.danger }]}>{link.lastError}</Text> : null}
      {link.hidden ? <Text style={[type.caption, { marginTop: space.xs, color: palette.gold }]}>{`${link.hidden} item${link.hidden === 1 ? '' : 's'} from your linked devices ${link.hidden === 1 ? "doesn't" : "don't"} fit here, because a list is full (notes, collections, goals, saved messages, plans or marches). Nothing is lost: delete some you no longer need and they appear.`}</Text> : null}
      {link.lastError === UPDATE_NEEDED ? <View style={{ marginTop: space.sm }}><Button variant="secondary" label="Update now" disabled={working} onPress={() => run(updateNow, '')} /></View> : null}

      {showCode ? (
        <View style={{ marginTop: space.md, padding: space.md, borderRadius: 12, borderWidth: 1, borderColor: palette.border, backgroundColor: palette.surface }}>
          <Text style={type.caption}>Link code. On your other device open Settings › Backup & Transfer › Link my devices › I have a code, and enter:</Text>
          <Text selectable style={[type.number, { marginTop: space.sm, fontSize: 20, letterSpacing: 0.5, textAlign: 'center' }]}>{pretty}</Text>
          <Text style={[type.caption, { marginTop: space.sm, color: palette.gold }]}>Keep it private: anyone with this code can see and change your synced data.</Text>
          <Row style={{ marginTop: space.sm }}>
            <View style={{ flex: 1 }}><Button compact icon={Copy} variant="secondary" label="Copy" onPress={() => { Clipboard.setStringAsync(pretty).then(() => Alert.alert('Copied', 'Paste it on your other device.')).catch(() => undefined); }} /></View>
            {Platform.OS !== 'web' ? <View style={{ flex: 1 }}><Button compact icon={Share2} variant="secondary" label="Send to myself" onPress={() => { Share.share({ message: `Frozen Codex link code: ${pretty}` }).catch(() => undefined); }} /></View> : null}
            <Button compact variant="ghost" label="Hide" onPress={() => setShowCode(false)} />
          </Row>
        </View>
      ) : null}

      <Row style={{ marginTop: space.md }}>
        <View style={{ flex: 1 }}><Button icon={RefreshCw} variant="secondary" label="Sync now" disabled={busy || working || !!otherProfile} onPress={() => run(() => syncNow())} /></View>
        {!showCode ? <View style={{ flex: 1 }}><Button variant="secondary" label="Link another device" onPress={() => setShowCode(true)} /></View> : null}
      </Row>
      {busy || working ? <ActivityIndicator color={palette.cyan} style={{ marginTop: space.md }} /> : null}

      <View style={{ marginTop: space.md }}>
        <Button icon={Unlink} variant="ghost" label="Unlink this device" disabled={working} onPress={() => {
          Alert.alert('Unlink this device?', 'This device stops syncing. Everything stays on it, and your other devices keep their data too.', [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Unlink only this device', onPress: () => run(() => unlink(false), 'This device is unlinked. Your data is still here.') },
            { text: 'Unlink and delete online copy', style: 'destructive', onPress: () => {
              Alert.alert('Delete the online copy?', 'The scrambled copy in the link store is deleted for good, and every device using this code stops syncing. Data on each device stays.', [
                { text: 'Cancel', style: 'cancel' },
                { text: 'Delete it', style: 'destructive', onPress: () => run(() => unlink(true), 'Unlinked, and the online copy is deleted. Your data is still on this device.') },
              ]);
            } },
          ]);
        }} />
      </View>
    </Card>
  );
}
