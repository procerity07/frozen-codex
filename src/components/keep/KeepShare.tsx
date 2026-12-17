/** Shareable kingdom card: preview first, every personal field can be hidden, nothing is shared unless the player taps. */
import { useEffect, useState } from 'react';
import { buildSummary } from '@/lib/shareAll';
import { Platform, Share, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { Asset } from 'expo-asset';
import * as Clipboard from 'expo-clipboard';
import { useAppStore } from '@/store/useAppStore';
import { palette, radius, space, type } from '@/theme';
import { BottomSheet, Button, Chip, ChipRow } from '@/components/ui';
import { castleStage } from '@/lib/keep/castleStages';
import { TITLES, TROPHIES, unlockedCosmetics } from '@/lib/keep/achievements';
import { CARD_FIELDS, CARD_SIZE, FIELD_LABEL, cardText, renderCard, type CardData, type CardFormat } from '@/lib/keep/shareCard';
import { HERO_TABLES } from '@/components/heroes/heroTables';
import { heroes } from '@/data/seed';
import { CASTLE_ART } from './castleArt';
import { HERO_TOTAL, useCitadelLevel, useKeep } from './useKeepData';
import { fmtPower, useDisplayName } from './KeepIdentity';

const uriOf = (m: number | undefined) => { try { return m ? Asset.fromModule(m).uri : undefined; } catch { return undefined; } };

export function KeepShare() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button compact variant="secondary" label="Share kingdom" onPress={() => setOpen(true)} />
      {open ? <ShareSheet onClose={() => setOpen(false)} /> : null}
    </>
  );
}

function ShareSheet({ onClose }: { onClose: () => void }) {
  const keep = useKeep();
  const setKeep = useAppStore((s) => s.setKeep);
  const realm = useAppStore((s) => s.realm.number);
  const roster = useAppStore((s) => s.roster);
  const have = useAppStore((s) => s.trophies) ?? {};
  const name = useDisplayName();
  const citadel = useCitadelLevel();
  const stage = castleStage(citadel);
  const [fmt, setFmt] = useState<CardFormat>('landscape');
  const [img, setImg] = useState<string | null>(null);
  const [msg, setMsg] = useState('');
  const hero = heroes.find((h) => h.id === keep.court[0]);
  const cos = unlockedCosmetics(have);
  const data: CardData = {
    name, title: cos.titles.includes(keep.title) ? TITLES[keep.title] ?? '' : '', realm,
    alliance: `${keep.allianceTag ? `[${keep.allianceTag}] ` : ''}${keep.allianceName}`.trim(), citadel, power: keep.power !== null ? fmtPower(keep.power) : '',
    hero: hero?.name ?? '', collection: `${Object.keys(roster).length} of ${HERO_TOTAL} heroes collected`,
    achievements: (keep.pinned.length ? keep.pinned : Object.keys(have)).map((id) => TROPHIES.find((t) => t.id === id)?.name).filter((x): x is string => !!x), stage: stage.name,
  };
  const toggle = (f: string) => { setImg(null); setKeep({ hidden: keep.hidden.includes(f) ? keep.hidden.filter((x) => x !== f) : [...keep.hidden, f] }); };
  const preview = async () => {
    setMsg('');
    const out = await renderCard(data, keep.hidden, fmt, { castle: uriOf(fmt === 'landscape' ? CASTLE_ART[stage.id].wide : CASTLE_ART[stage.id].narrow) ?? '', hero: hero ? uriOf(HERO_TABLES.art[hero.id] ?? HERO_TABLES.thumb[hero.id]) : undefined });
    setImg(out);
    if (!out) setMsg('Picture cards are made on the website. In the app you can share the text version below.');
  };
  const download = () => {
    if (!img || typeof document === 'undefined') return;
    const a = document.createElement('a'); a.href = img; a.download = `kingdom-card-${fmt}.png`; a.click(); setMsg('Download started.');
  };
  const text = cardText(data, keep.hidden);
  const { w, h } = CARD_SIZE[fmt];
  return (
    <BottomSheet visible onClose={onClose} title="Share kingdom" subtitle="A picture card or a build summary. Nothing is shared until you choose to" heightRatio={0.92}>
      <View style={{ gap: space.md }}>
        <ChipRow>{(['landscape', 'square', 'portrait'] as CardFormat[]).map((f) => <Chip key={f} label={`${f[0]!.toUpperCase()}${f.slice(1)} ${CARD_SIZE[f].w}×${CARD_SIZE[f].h}`} active={fmt === f} onPress={() => { setFmt(f); setImg(null); }} />)}</ChipRow>
        <View style={{ gap: 4 }}>
          <Text style={type.caption}>Show on the card</Text>
          <ChipRow>{CARD_FIELDS.map((f) => <Chip key={f} label={FIELD_LABEL[f]} active={!keep.hidden.includes(f)} onPress={() => toggle(f)} />)}</ChipRow>
        </View>
        {Platform.OS === 'web' ? <Button label={img ? 'Update preview' : 'Preview card'} onPress={preview} /> : null}
        {img ? <Image source={{ uri: img }} style={{ width: '100%', aspectRatio: w / h, borderRadius: radius.md, borderWidth: 1, borderColor: palette.goldLine }} contentFit="contain" accessibilityLabel="Kingdom card preview" /> : null}
        {img ? <Button label="Download PNG" onPress={download} /> : null}
        <View style={{ padding: space.sm, borderRadius: radius.md, borderWidth: 1, borderColor: palette.border }}>
          <Text style={[type.caption, { marginBottom: 4 }]}>Text version (for Discord)</Text>
          <Text style={type.body} selectable>{text}</Text>
        </View>
        <View style={{ flexDirection: 'row', gap: space.sm }}>
          <View style={{ flex: 1 }}><Button variant="secondary" label="Copy text" onPress={async () => { await Clipboard.setStringAsync(text); setMsg('Copied.'); }} /></View>
          {Platform.OS !== 'web' ? <View style={{ flex: 1 }}><Button variant="secondary" label="Share…" onPress={() => { Share.share({ message: text }).catch(() => undefined); }} /></View> : null}
        </View>
        <BuildText onCopied={setMsg} />
        {msg ? <Text style={[type.caption, { color: palette.cyan }]} accessibilityLiveRegion="polite">{msg}</Text> : null}
      </View>
    </BottomSheet>
  );
}

/** Build summary for alliance leaders: preview first, then copy. Holds no transfer code or private field. */
function BuildText({ onCopied }: { onCopied: (m: string) => void }) {
  const [text, setText] = useState('');
  useEffect(() => { let live = true; buildSummary().then((t) => { if (live) setText(t); }).catch(() => undefined); return () => { live = false; }; }, []);
  if (!text) return null;
  return (
    <View style={{ gap: space.sm }}>
      <View style={{ padding: space.sm, borderRadius: radius.md, borderWidth: 1, borderColor: palette.border }}>
        <Text style={[type.caption, { marginBottom: 4 }]}>Build summary (for your alliance leader)</Text>
        <Text style={type.body} selectable>{text}</Text>
      </View>
      <Button variant="secondary" label="Copy build summary" onPress={async () => { await Clipboard.setStringAsync(text); onCopied('Build summary copied.'); }} />
    </View>
  );
}
