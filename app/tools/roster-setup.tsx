import { perProfile } from '@/components/perProfile';
import { memo, useMemo, useState } from 'react';
import { FlatList, Pressable, Text, View } from 'react-native';
import { Stack, useLocalSearchParams } from 'expo-router';
import { Check, ClipboardPaste, Copy, ScanText, Wand2 } from 'lucide-react-native';
import * as Clipboard from 'expo-clipboard';
import { heroes as allHeroes } from '@/data/seed';
import { BottomSheet, Button, Chip, ChipRow, Field, NumberField, haptic } from '@/components/ui';
import { parseNumberText } from '@/lib/numberText';
import { showMessage } from '@/components/ui/showMessage';
import { Mini, useHeroScan } from '@/components/domain/HeroScan';
import { loadAccountCode, makeAccountCode } from '@/lib/shareAll';
import { canScan } from '@/services/ocr';
import type { CurioChoice } from '@/store/useAppStore';
import { HeroPortrait } from '@/components/domain/HeroPortrait';
import { clampEntry, enhancementLabel, hasBonds, maxEnhancement, maxStars, newEntry, type RosterEntry } from '@/lib/roster';
import { useAppStore } from '@/store/useAppStore';
import { elementColors, palette, radius, space, type } from '@/theme';
import type { Hero } from '@/types/game';

const RARITIES = [6, 5, 4, 3, 2] as const;


const Row = memo(function Row({ hero, entry, onSet, onRemove }: { hero: Hero; entry?: RosterEntry; onSet: (e: RosterEntry) => void; onRemove: () => void }) {
  const owned = !!entry;
  const e = entry ? clampEntry(hero, entry) : newEntry(hero);
  const upd = (p: Partial<RosterEntry>) => onSet(clampEntry(hero, { ...e, ...p }));
  return (
    <View style={{ paddingVertical: space.sm, borderBottomWidth: 1, borderBottomColor: palette.border }}>
      <Pressable onPress={() => { haptic(); owned ? onRemove() : onSet(newEntry(hero)); }} style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }} accessibilityRole="checkbox" accessibilityState={{ checked: owned }}>
        <View style={{ width: 24, height: 24, borderRadius: 6, borderWidth: 2, borderColor: owned ? palette.cyan : palette.border, backgroundColor: owned ? palette.cyan : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
          {owned ? <Check size={16} color={palette.bg} /> : null}
        </View>
        <HeroPortrait hero={hero} size={32} stars={entry ? e.stars : undefined} />
        <Text style={[type.body, { flex: 1, fontWeight: '600', color: elementColors[hero.element] ?? palette.text }]} noTranslate>{hero.name}</Text>
        <Text style={type.caption} noTranslate>{`${hero.rarity}★ · ${hero.unitType}`}</Text>
      </Pressable>
      {owned ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, marginTop: space.sm, marginLeft: 32, alignItems: 'flex-end' }}>
          <Mini label="Stars" value={`${e.stars}★`} onMinus={() => upd({ stars: e.stars - 1 })} onPlus={() => upd({ stars: Math.min(maxStars(hero), e.stars + 1) })} />
          <Mini label="Enh." value={enhancementLabel(e.enhancement)} onMinus={() => upd({ enhancement: e.enhancement - 1 })} onPlus={() => upd({ enhancement: Math.min(maxEnhancement(e.stars), e.enhancement + 1) })} />
          <NumberField label="Level" width={64} value={e.level ?? 0} min={0} max={400} onChange={(v) => upd({ level: v })} />
          {hasBonds(hero) ? (
            <NumberField label="Bond" width={56} value={e.bond ?? 0} min={0} max={99} onChange={(v) => upd({ bond: v })} />
          ) : null}
        </View>
      ) : null}
    </View>
  );
});

/** Add or update many heroes at once: tick the ones you own and set stars, enhancement, level and bond inline. */
function RosterSetup() {
  const roster = useAppStore((s) => s.roster);
  const setEntry = useAppStore((s) => s.setRosterEntry);
  const remove = useAppStore((s) => s.removeFromRoster);
  const [q, setQ] = useState('');
  const [rar, setRar] = useState<number | null>(null);
  const [onlyOwned, setOnlyOwned] = useState(false);
  const list = useMemo(() => allHeroes
    .filter((h) => (!rar || h.rarity === rar) && (!onlyOwned || roster[h.id]) && (!q || h.name.toLowerCase().includes(q.toLowerCase())))
    .sort((a, b) => b.rarity - a.rarity || a.name.localeCompare(b.name)), [q, rar, onlyOwned, roster]);
  const count = Object.keys(roster).length;
  const merge = useAppStore((s) => s.mergeRoster);
  const [msg, setMsg] = useState('');
  const params = useLocalSearchParams<{ scan?: string }>();
  const { busy, doScan, sheet: scanSheet } = useHeroScan(setMsg);
  const [sheet, setSheet] = useState<'fill' | 'code' | null>(null);
  const [paste, setPaste] = useState('');
  const [fill, setFill] = useState({ level: '', enhancement: -1, stars: 0 });

  const applyFill = () => {
    const lv = parseNumberText(fill.level);
    if (fill.level.trim() && lv === null) { showMessage('Check the level', 'Enter a whole number, for example 131. Nothing was changed.'); return; }
    const out: Record<string, RosterEntry> = {};
    for (const h of list) {
      const cur = roster[h.id];
      if (!cur) continue;
      out[h.id] = clampEntry(h, { ...cur, ...(lv !== null ? { level: lv } : {}), ...(fill.enhancement >= 0 ? { enhancement: fill.enhancement } : {}), ...(fill.stars ? { stars: fill.stars } : {}) });
    }
    merge(out); setSheet(null); setMsg(`Updated ${Object.keys(out).length} owned heroes in this list.`);
  };
  const tickAll = () => {
    const out: Record<string, RosterEntry> = {};
    for (const h of list) if (!roster[h.id]) out[h.id] = newEntry(h);
    merge(out); setMsg(`Ticked ${Object.keys(out).length} heroes.`);
  };
  const copyCode = async () => {
    const code = makeAccountCode();
    await Clipboard.setStringAsync(code);
    setMsg('Code copied. Paste it in Frozen Codex on your other phone or the website.');
  };
  const useCode = () => {
    loadAccountCode(paste, false).then((m) => { setSheet(null); setPaste(''); setMsg(m); },
      (e) => { setMsg(e instanceof Error ? e.message : String(e)); setSheet(null); });
  };

  return (
    <View style={{ flex: 1, backgroundColor: palette.bg }}>
      <Stack.Screen options={{ title: `Set up my heroes (${count})` }} />
      <View style={{ paddingHorizontal: space.lg, paddingTop: space.sm, gap: space.xs }}>
        {params.scan && canScan() ? (
          <View style={{ gap: 4, marginBottom: space.xs }}>
            <Button icon={ScanText} variant="gold" label={busy ? 'Reading…' : 'Choose screenshots to update my heroes'} disabled={busy} onPress={() => { void doScan(); }} />
            <Text style={type.caption}>Pick screenshots of your hero list. Only the heroes found are updated; you can check each one before saving.</Text>
          </View>
        ) : null}
        <Text style={type.caption}>Tick each hero you own, then set stars, enhancement, level and bond. Changes save straight away.</Text>
        <View style={{ height: 44 }}><Field placeholder="Search heroes" value={q} onChangeText={setQ} autoCapitalize="none" /></View>
        <ChipRow>
          <Chip label="All" active={!rar} onPress={() => setRar(null)} />
          {RARITIES.map((r) => <Chip key={r} label={`${r}★`} active={rar === r} onPress={() => setRar(r)} />)}
          <Chip label={`Owned (${count})`} active={onlyOwned} onPress={() => setOnlyOwned(!onlyOwned)} />
        </ChipRow>
        <View style={{ flexDirection: 'row', gap: space.xs, flexWrap: 'wrap' }}>
          {canScan() ? <Button compact icon={ScanText} variant="gold" label={busy ? 'Reading…' : 'Scan screenshots'} disabled={busy} onPress={() => { void doScan(); }} /> : null}
          <Button compact icon={Wand2} variant="secondary" label="Quick fill" onPress={() => setSheet('fill')} />
          <Button compact icon={Copy} variant="secondary" label="Share code" onPress={() => setSheet('code')} />
        </View>
        {msg ? <Text style={[type.caption, { color: palette.gold }]}>{msg}</Text> : null}
      </View>
      <FlatList
        data={list}
        keyExtractor={(h) => h.id}
        renderItem={({ item }) => <Row hero={item} entry={roster[item.id]} onSet={(e) => setEntry(item.id, e)} onRemove={() => remove(item.id)} />}
        contentContainerStyle={{ paddingHorizontal: space.lg, paddingBottom: 80 }}
        keyboardShouldPersistTaps="handled"
        initialNumToRender={20}
      />
      {scanSheet}
      <BottomSheet visible={sheet === 'fill'} onClose={() => setSheet(null)} title="Quick fill" subtitle="Applies to the heroes shown in the list right now (use the filters first)." heightRatio={0.6}>
        <Button variant="secondary" label={`Tick all ${list.length} heroes shown`} onPress={() => { tickAll(); setSheet(null); }} />
        <Text style={[type.heading, { marginTop: space.md }]}>Set owned heroes shown to</Text>
        <Field label="Level (leave blank to keep)" value={fill.level} onChangeText={(t) => setFill({ ...fill, level: t })} keyboardType="number-pad" placeholder="e.g. 131" />
        <Text style={type.caption}>Enhancement</Text>
        <ChipRow>
          <Chip label="Keep" active={fill.enhancement < 0} onPress={() => setFill({ ...fill, enhancement: -1 })} />
          {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((n) => <Chip key={n} label={enhancementLabel(n)} active={fill.enhancement === n} onPress={() => setFill({ ...fill, enhancement: n })} />)}
        </ChipRow>
        <Text style={type.caption}>Stars</Text>
        <ChipRow>
          <Chip label="Keep" active={!fill.stars} onPress={() => setFill({ ...fill, stars: 0 })} />
          {[2, 3, 4, 5, 6].map((n) => <Chip key={n} label={`${n}★`} active={fill.stars === n} onPress={() => setFill({ ...fill, stars: n })} />)}
        </ChipRow>
        <View style={{ marginTop: space.md }}><Button label="Apply" onPress={applyFill} /></View>
      </BottomSheet>
      <BottomSheet visible={sheet === 'code'} onClose={() => setSheet(null)} title="Share code" subtitle="Move your heroes, curios, citadel and stats between your phone and the website." heightRatio={0.6}>
        <Button icon={Copy} label="Copy my code" onPress={() => { void copyCode().then(() => setSheet(null)); }} />
        <Text style={[type.heading, { marginTop: space.md }]}>Load a code</Text>
        <Field placeholder="Paste a code starting with FC1." value={paste} onChangeText={setPaste} autoCapitalize="none" autoCorrect={false} />
        <View style={{ flexDirection: 'row', gap: space.sm }}>
          <View style={{ flex: 1 }}><Button variant="secondary" icon={ClipboardPaste} label="Paste" onPress={() => { void Clipboard.getStringAsync().then(setPaste); }} /></View>
          <View style={{ flex: 1 }}><Button label="Load" disabled={!paste.trim()} onPress={useCode} /></View>
        </View>
        <Text style={type.caption}>Loading adds or updates heroes and keeps the rest.</Text>
      </BottomSheet>
    </View>
  );
}
export default perProfile(RosterSetup);
