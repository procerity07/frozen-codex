import { memo, useMemo, useState } from 'react';
import { FlatList, Pressable, Text, TextInput, View } from 'react-native';
import { Stack, useLocalSearchParams } from 'expo-router';
import { Check, ClipboardPaste, Copy, ScanText, Wand2 } from 'lucide-react-native';
import * as Clipboard from 'expo-clipboard';
import { heroes as allHeroes } from '@/data/seed';
import { BottomSheet, Button, Chip, ChipRow, Field, haptic } from '@/components/ui';
import { parseHeroScan, type ScanMatch } from '@/lib/heroScan';
import { readShareCode } from '@/lib/shareCode';
import { makeAccountCode } from '@/lib/shareAll';
import { canScan, scanScreenshots } from '@/services/ocr';
import type { CurioChoice } from '@/store/useAppStore';
import { HeroPortrait } from '@/components/domain/HeroPortrait';
import { clampEntry, enhancementLabel, hasBonds, maxEnhancement, maxStars, newEntry, type RosterEntry } from '@/lib/roster';
import { useAppStore } from '@/store/useAppStore';
import { elementColors, palette, radius, space, type } from '@/theme';
import type { Hero } from '@/types/game';

const RARITIES = [6, 5, 4, 3, 2] as const;

/** Small − value + control used in the grid. */
function Mini({ value, label, onMinus, onPlus }: { value: string; label: string; onMinus: () => void; onPlus: () => void }) {
  return (
    <View style={{ alignItems: 'center' }}>
      <Text style={[type.caption, { fontSize: 11 }]}>{label}</Text>
      <View style={{ flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: palette.border, borderRadius: radius.sm }}>
        <Pressable onPress={onMinus} hitSlop={4} style={{ minWidth: 36, minHeight: 38, alignItems: 'center', justifyContent: 'center' }} accessibilityLabel={`Decrease ${label}`}><Text style={type.body}>−</Text></Pressable>
        <Text style={[type.body, { minWidth: 34, textAlign: 'center' }]} noTranslate>{value}</Text>
        <Pressable onPress={onPlus} hitSlop={4} style={{ minWidth: 36, minHeight: 38, alignItems: 'center', justifyContent: 'center' }} accessibilityLabel={`Increase ${label}`}><Text style={type.body}>+</Text></Pressable>
      </View>
    </View>
  );
}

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
          <View style={{ alignItems: 'center' }}>
            <Text style={[type.caption, { fontSize: 11 }]}>Level</Text>
            <TextInput
              defaultValue={e.level ? String(e.level) : ''}
              onEndEditing={(ev) => upd({ level: Number(ev.nativeEvent.text.replace(/\D/g, '')) || 0 })}
              onBlur={(ev) => { const t = (ev as unknown as { target?: { value?: string } }).target?.value; if (typeof t === 'string') upd({ level: Number(t.replace(/\D/g, '')) || 0 }); }}
              keyboardType="number-pad" placeholder="0" placeholderTextColor={palette.textMuted}
              style={{ width: 64, height: 30, borderWidth: 1, borderColor: palette.border, borderRadius: radius.sm, color: palette.text, textAlign: 'center', minWidth: 0 }}
            />
          </View>
          {hasBonds(hero) ? (
            <View style={{ alignItems: 'center' }}>
              <Text style={[type.caption, { fontSize: 11 }]}>Bond</Text>
              <TextInput
                defaultValue={e.bond ? String(e.bond) : ''}
                onEndEditing={(ev) => upd({ bond: Number(ev.nativeEvent.text.replace(/\D/g, '')) || 0 })}
                onBlur={(ev) => { const t = (ev as unknown as { target?: { value?: string } }).target?.value; if (typeof t === 'string') upd({ bond: Number(t.replace(/\D/g, '')) || 0 }); }}
                keyboardType="number-pad" placeholder="0" placeholderTextColor={palette.textMuted}
                style={{ width: 52, height: 30, borderWidth: 1, borderColor: palette.border, borderRadius: radius.sm, color: palette.text, textAlign: 'center', minWidth: 0 }}
              />
            </View>
          ) : null}
        </View>
      ) : null}
    </View>
  );
});

/** Add or update many heroes at once: tick the ones you own and set stars, enhancement, level and bond inline. */
export default function RosterSetup() {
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
  const [busy, setBusy] = useState(false);
  const [scan, setScan] = useState<(ScanMatch & { pick: boolean })[] | null>(null);
  const [sheet, setSheet] = useState<'fill' | 'code' | null>(null);
  const [paste, setPaste] = useState('');
  const [fill, setFill] = useState({ level: '', enhancement: -1, stars: 0 });

  const doScan = async () => {
    setMsg(''); setBusy(true);
    try {
      const r = await scanScreenshots(allHeroes, setMsg);
      if (!r) return;
      // Per-card reads (website) win over whole-screenshot reads; heroes found only one way are kept too.
      const m = parseHeroScan(r.lines, allHeroes).map((x) => {
        const c = r.cards.find((k) => k.heroId === x.heroId);
        return c ? { ...x, enhancement: c.enhancement ?? x.enhancement, level: c.level ?? x.level, stars: c.stars ?? x.stars, enhSure: c.enhSure, levelSure: c.levelSure } : x;
      });
      for (const c of r.cards) if (!m.some((x) => x.heroId === c.heroId)) m.push({ heroId: c.heroId, name: allHeroes.find((h) => h.id === c.heroId)!.name, enhancement: c.enhancement, level: c.level, stars: c.stars, enhSure: c.enhSure, levelSure: c.levelSure });
      // Game rules: below 5★ the cap is +5; 3★ reach Lv. 130 and 4★ Lv. 210. Anything past that needs a look.
      for (const x of m) {
        const h = allHeroes.find((k) => k.id === x.heroId)!;
        if (x.enhancement !== null && x.enhancement > (h.rarity < 5 ? 5 : 8)) x.enhSure = false;
        const cap = h.rarity <= 3 ? 130 : h.rarity === 4 ? 210 : 400;
        if (x.level !== null && x.level > cap) x.levelSure = false;
      }
      setMsg('');
      if (!m.length) setMsg('No hero names found. Try a clearer screenshot of your hero list or a hero page.');
      else setScan(m.map((x) => ({ ...x, pick: true })));
    } catch (e) { setMsg(e instanceof Error ? e.message : String(e)); } finally { setBusy(false); }
  };
  const addScan = () => {
    if (!scan) return;
    const out: Record<string, RosterEntry> = {};
    for (const m of scan) {
      if (!m.pick) continue;
      const h = allHeroes.find((x) => x.id === m.heroId)!;
      const cur = roster[h.id] ?? newEntry(h);
      out[h.id] = clampEntry(h, { ...cur, ...(m.level !== null ? { level: m.level } : {}), ...(m.stars !== null ? { stars: m.stars } : {}), ...(m.enhancement !== null ? { enhancement: m.enhancement } : {}) });
    }
    const n = Object.keys(out).length; const upd = Object.keys(out).filter((id) => roster[id]).length;
    merge(out); setScan(null); setMsg(`${upd} heroes updated${n - upd ? `, ${n - upd} added` : ''}. Heroes not in the screenshots were left as they were.`);
  };
  const applyFill = () => {
    const lv = Number(fill.level.replace(/\D/g, ''));
    const out: Record<string, RosterEntry> = {};
    for (const h of list) {
      const cur = roster[h.id];
      if (!cur) continue;
      out[h.id] = clampEntry(h, { ...cur, ...(fill.level ? { level: lv } : {}), ...(fill.enhancement >= 0 ? { enhancement: fill.enhancement } : {}), ...(fill.stars ? { stars: fill.stars } : {}) });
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
    try {
      const d = readShareCode(paste, allHeroes);
      const st = useAppStore.getState();
      merge(d.roster);
      if (d.curioChoice) useAppStore.setState({ curioChoice: { ...st.curioChoice, ...(d.curioChoice as Record<string, CurioChoice>) } });
      if (d.myStats) useAppStore.setState({ myStats: { ...st.myStats, ...d.myStats } });
      if (d.citadel && typeof d.citadel === 'object') st.setCitadel(d.citadel as Partial<typeof st.citadel>);
      if (d.realm && typeof d.realm === 'object') st.setRealm(d.realm as Partial<typeof st.realm>);
      setSheet(null); setPaste('');
      setMsg(`Loaded ${Object.keys(d.roster).length} heroes${d.skipped ? ` (${d.skipped} unknown skipped)` : ''}.`);
    } catch (e) { setMsg(e instanceof Error ? e.message : String(e)); setSheet(null); }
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
      <BottomSheet visible={!!scan} onClose={() => setScan(null)} title={`Found ${scan?.length ?? 0} heroes`} subtitle="Only the heroes ticked here change; every other hero you own stays as it is. Gold boxes were hard to read, so check those. A ? keeps your current value. On the website, orange stars are read as 6★ and 7★.">
        {(scan ?? []).map((m, i) => {
          const set = (p: Partial<ScanMatch>) => setScan(scan!.map((x, j) => (j === i ? { ...x, ...p } : x)));
          return (
            <View key={m.heroId} style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingVertical: 4, opacity: m.pick ? 1 : 0.5 }}>
              <Pressable onPress={() => set({ pick: !m.pick } as Partial<ScanMatch>)} hitSlop={6} style={{ width: 22, height: 22, borderRadius: 6, borderWidth: 2, borderColor: m.pick ? palette.cyan : palette.border, backgroundColor: m.pick ? palette.cyan : 'transparent', alignItems: 'center', justifyContent: 'center' }}>{m.pick ? <Check size={14} color={palette.bg} /> : null}</Pressable>
              <View style={{ flex: 1 }}>
                <Text style={type.body} noTranslate numberOfLines={1}>{m.name}</Text>
                <Text style={[type.caption, { fontSize: 11, color: roster[m.heroId] ? palette.textSecondary : palette.success }]} noTranslate numberOfLines={1}>
                  {roster[m.heroId] ? `Now ${roster[m.heroId]!.stars}★ · ${enhancementLabel(roster[m.heroId]!.enhancement)} · Lv ${roster[m.heroId]!.level}${m.stars !== null ? ` → ${m.stars}★` : ''}` : `New${m.stars !== null ? ` · ${m.stars}★` : ''}`}
                </Text>
              </View>
              <View style={m.enhSure === false ? { borderWidth: 2, borderColor: palette.gold, borderRadius: radius.sm } : undefined}><Mini label="Enh." value={m.enhancement === null ? '?' : `+${m.enhancement}`} onMinus={() => set({ enhancement: Math.max(0, (m.enhancement ?? 1) - 1), enhSure: true })} onPlus={() => set({ enhancement: Math.min(8, (m.enhancement ?? -1) + 1), enhSure: true })} /></View>
              <View style={{ alignItems: 'center' }}>
                <Text style={[type.caption, { fontSize: 11 }]}>Level</Text>
                <TextInput
                  defaultValue={m.level === null ? '' : String(m.level)}
                  onEndEditing={(ev) => set({ level: Number(ev.nativeEvent.text.replace(/\D/g, '')) || null, levelSure: true })}
                  onBlur={(ev) => { const t = (ev as unknown as { target?: { value?: string } }).target?.value; if (typeof t === 'string') set({ level: Number(t.replace(/\D/g, '')) || null }); }}
                  keyboardType="number-pad" placeholder="?" placeholderTextColor={palette.textMuted}
                  style={{ width: 52, height: 30, borderWidth: m.levelSure === false ? 2 : 1, borderColor: m.levelSure === false ? palette.gold : palette.border, borderRadius: radius.sm, color: palette.text, textAlign: 'center', minWidth: 0 }}
                />
              </View>
            </View>
          );
        })}
        <View style={{ marginTop: space.md }}><Button label={scan?.some((x) => x.pick && !roster[x.heroId]) ? 'Add and update my heroes' : 'Update my heroes'} onPress={addScan} /></View>
      </BottomSheet>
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
