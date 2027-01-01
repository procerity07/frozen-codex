import { useState, type ReactElement } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Check } from 'lucide-react-native';
import { heroes as allHeroes } from '@/data/seed';
import { BottomSheet, Button, NumberField } from '@/components/ui';
import { parseHeroScan, type ScanMatch } from '@/lib/heroScan';
import { clampEntry, enhancementLabel, newEntry, type RosterEntry } from '@/lib/roster';
import { scanScreenshots } from '@/services/ocr';
import { useAppStore } from '@/store/useAppStore';
import { palette, radius, space, type } from '@/theme';

/** Small − value + control used in the grid. */
export function Mini({ value, label, onMinus, onPlus }: { value: string; label: string; onMinus: () => void; onPlus: () => void }) {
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

/** Reads hero screenshots, then shows what was found to check before anything is saved to My Heroes. Render `sheet` on the page. */
export function useHeroScan(setMsg: (m: string) => void, saveLabel?: string): { busy: boolean; doScan: () => Promise<void>; sheet: ReactElement } {
  const roster = useAppStore((s) => s.roster);
  const merge = useAppStore((s) => s.mergeRoster);
  const [busy, setBusy] = useState(false);
  const [scan, setScan] = useState<(ScanMatch & { pick: boolean })[] | null>(null);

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

  const sheet = (
      <BottomSheet visible={!!scan} onClose={() => setScan(null)} title={`Found ${scan?.length ?? 0} heroes`} subtitle="Only the heroes ticked here change; every other hero you own stays as it is. Gold boxes were hard to read, so check those. A ? keeps your current value. Orange stars are read as 6★ and 7★.">
        {(scan ?? []).map((m, i) => {
          const set = (p: Partial<ScanMatch>) => setScan(scan!.map((x, j) => (j === i ? { ...x, ...p } : x)));
          return (
            <View key={m.heroId} style={{ paddingVertical: space.sm, gap: 4, borderBottomWidth: 1, borderBottomColor: palette.border, opacity: m.pick ? 1 : 0.5 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
              <Pressable onPress={() => set({ pick: !m.pick } as Partial<ScanMatch>)} hitSlop={6} style={{ width: 22, height: 22, borderRadius: 6, borderWidth: 2, borderColor: m.pick ? palette.cyan : palette.border, backgroundColor: m.pick ? palette.cyan : 'transparent', alignItems: 'center', justifyContent: 'center' }}>{m.pick ? <Check size={14} color={palette.bg} /> : null}</Pressable>
              <View style={{ flex: 1 }}>
                <Text style={type.body} noTranslate numberOfLines={1}>{m.name}</Text>
                <Text style={[type.caption, { fontSize: 11, color: roster[m.heroId] ? palette.textSecondary : palette.success }]} noTranslate numberOfLines={1}>
                  {roster[m.heroId] ? `Now ${roster[m.heroId]!.stars}★ · ${enhancementLabel(roster[m.heroId]!.enhancement)} · Lv ${roster[m.heroId]!.level}${m.stars !== null ? ` → ${m.stars}★` : ''}` : `New${m.stars !== null ? ` · ${m.stars}★` : ''}`}
                </Text>
              </View>
              </View>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: space.sm, marginLeft: 30 }}>
              <Mini label="Stars" value={(m.stars ?? roster[m.heroId]?.stars) ? `${m.stars ?? roster[m.heroId]!.stars}★` : '?'} onMinus={() => set({ stars: Math.max(1, (m.stars ?? roster[m.heroId]?.stars ?? 6) - 1) })} onPlus={() => set({ stars: Math.min(7, (m.stars ?? roster[m.heroId]?.stars ?? 4) + 1) })} />
              <View style={m.enhSure === false ? { borderWidth: 2, borderColor: palette.gold, borderRadius: radius.sm } : undefined}><Mini label="Enh." value={m.enhancement === null ? '?' : `+${m.enhancement}`} onMinus={() => set({ enhancement: Math.max(0, (m.enhancement ?? 1) - 1), enhSure: true })} onPlus={() => set({ enhancement: Math.min(8, (m.enhancement ?? -1) + 1), enhSure: true })} /></View>
              <View style={m.levelSure === false ? { borderWidth: 2, borderColor: palette.gold, borderRadius: radius.sm, padding: 2 } : undefined}>
                <NumberField label="Level" width={64} value={m.level ?? 0} min={0} max={400} onChange={(v) => set({ level: v || null, levelSure: true })} />
              </View>
              </View>
            </View>
          );
        })}
        <View style={{ marginTop: space.md }}><Button label={saveLabel ?? (scan?.some((x) => x.pick && !roster[x.heroId]) ? 'Add and update my heroes' : 'Update my heroes')} onPress={addScan} /></View>
      </BottomSheet>
  );
  return { busy, doScan, sheet };
}
