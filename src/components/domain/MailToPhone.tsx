import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Platform, Share, Text, View, useWindowDimensions } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import Svg, { Path } from 'react-native-svg';
import { Copy, Share2 } from 'lucide-react-native';
import { BottomSheet, Button, Card, hapticSuccess } from '@/components/ui';
import { WEBSITE } from '@/lib/library';
import { hasMail, makeMailLink, readMailLink, scanCode, type MailLink, type ReceivedMail } from '@/lib/mailLink';
import { encode, gameLength, splitMessage } from '@/lib/messageDesigner';
import { palette, space, type } from '@/theme';

const web = Platform.OS === 'web' && typeof window !== 'undefined';
const canShare = !web || typeof (navigator as { share?: unknown }).share === 'function';

/** Shows the finished message as a scan code and a link, to open and copy on a phone. */
export function SendToPhone({ mail, onClose }: { mail: MailLink | null; onClose: () => void }) {
  const { width } = useWindowDimensions();
  const [status, setStatus] = useState('');
  const link = useMemo(() => (mail ? makeMailLink(mail, web ? window.location.origin : WEBSITE) : ''), [mail]);
  const qr = useMemo(() => (link ? scanCode(link) : null), [link]);
  useEffect(() => { setStatus(''); }, [mail]);
  const side = Math.min(340, width - 64);
  return (
    <BottomSheet visible={!!mail} onClose={onClose} title="Send to phone" heightRatio={0.92}>
      <View style={{ gap: space.md }}>
        <Text style={type.body}>{qr ? "Point your phone's camera at this code. Your message opens there, ready to copy." : 'This message is too long for a scan code. Send yourself the link and open it on your phone.'}</Text>
        {qr ? (
          <View accessible accessibilityRole="image" accessibilityLabel="Scan code for your message" style={{ alignSelf: 'center', width: side, height: side, backgroundColor: '#FFFFFF', borderRadius: 12 }}>
            {/* Four empty squares around the code, which cameras need to find it. */}
            <Svg width={side} height={side} viewBox={`-4 -4 ${qr.size + 8} ${qr.size + 8}`}><Path d={qr.path} fill="#000000" /></Svg>
          </View>
        ) : null}
        <View style={{ flexDirection: 'row', gap: space.sm }}>
          <View style={{ flex: 1 }}><Button compact icon={Copy} variant={qr ? 'secondary' : 'primary'} label="Copy link" onPress={() => { Clipboard.setStringAsync(link).then(() => { hapticSuccess(); setStatus('Link copied. Send it to yourself and open it on your phone.'); }).catch(() => setStatus('Your browser blocked copying. Allow it for this site and try again.')); }} /></View>
          {canShare ? <View style={{ flex: 1 }}><Button compact icon={Share2} variant="secondary" label="Share link" onPress={() => { Share.share({ message: link }).catch(() => undefined); }} /></View> : null}
        </View>
        {status ? <Text accessibilityLiveRegion="polite" style={type.body}>{status}</Text> : null}
        <Text style={type.caption}>
          {`The message is inside the link and isn't saved online. Anyone with the link can read it.${link.length > 1900 ? ' This link is long, so some chat apps may cut it. Email or a notes app works best.' : ''}`}
        </Text>
      </View>
    </BottomSheet>
  );
}

const KEPT = 'frozen-codex-mail-link';

/**
 * The message this page was opened with, if any. It is taken out of the address and kept for this browser tab only,
 * so it is still there when the phone reloads the page after a visit to the game.
 */
export function useReceivedMail(): { mail: ReceivedMail | null; broken: boolean; done: () => void } {
  const [hash, setHash] = useState('');
  useEffect(() => {
    if (!web) return;
    const take = () => {
      const h = window.location.hash;
      if (hasMail(h)) {
        try { sessionStorage.setItem(KEPT, h); } catch { /* private browsing: it just isn't kept */ }
        window.history.replaceState(window.history.state, '', window.location.pathname + window.location.search);
        setHash(h);
      } else { try { setHash(sessionStorage.getItem(KEPT) ?? ''); } catch { /* as above */ } }
    };
    take();
    window.addEventListener('hashchange', take);
    return () => window.removeEventListener('hashchange', take);
  }, []);
  const mail = useMemo(() => (hash ? readMailLink(hash) : null), [hash]);
  return { mail, broken: !!hash && !mail, done: () => { try { sessionStorage.removeItem(KEPT); } catch { /* as above */ } setHash(''); } };
}

/** The received message with its copy button, above the designer. The player's own draft is left alone. */
export function ReceivedCard({ mail, preview, onCopy, onEdit, onClose }: { mail: ReceivedMail; preview: ReactNode; onCopy: (text: string) => Promise<boolean>; onEdit: () => void; onClose: () => void }) {
  const [status, setStatus] = useState('');
  const parts = useMemo(() => splitMessage(mail.draft, mail.limit, (d) => encode(d, mail.dest, mail.spaced), gameLength), [mail]);
  return (
    <Card style={{ gap: space.sm, minWidth: 0 }} accent={palette.gold}>
      <Text style={type.heading}>Ready to copy</Text>
      {mail.name ? <Text noTranslate style={type.body}>{mail.name}</Text> : null}
      <Text style={type.caption}>This message came from a link. Check it before you send it.</Text>
      {preview}
      {parts.map((p, i) => (
        <Button key={i} variant="gold" icon={Copy} label={parts.length === 1 ? `Copy for ${mail.dest}` : `Copy part ${i + 1} of ${parts.length}`}
          onPress={() => { onCopy(p).then((ok) => setStatus(ok ? `${parts.length === 1 ? 'Copied' : `Part ${i + 1} copied`}. Paste it into the ${mail.dest === 'Discord' ? 'chat' : 'game'}.` : 'Your browser blocked copying. Allow it for this site and try again.')); }} />
      ))}
      {status ? <Text accessibilityLiveRegion="polite" style={type.body}>{status}</Text> : null}
      <View style={{ flexDirection: 'row', gap: space.sm }}>
        <View style={{ flex: 1 }}><Button compact variant="secondary" label="Edit it" onPress={onEdit} /></View>
        <View style={{ flex: 1 }}><Button compact variant="secondary" label="Close" onPress={onClose} /></View>
      </View>
    </Card>
  );
}
