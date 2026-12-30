/** Royal Armoury · Draconic Stones: record each dragon slot's quality, enhance level and ascended stars, with the wiki's numbers beside it. */
import { useState, type ReactElement } from 'react';
import { Pressable, Text, View } from 'react-native';
import { palette, radius, space, type } from '@/theme';
import { Badge, Card, Chip, haptic } from '@/components/ui';
import { useAppStore } from '@/store/useAppStore';
import {
  DRACONIC_ASCEND_SHARDS, DRACONIC_ENHANCE_EXP, DRACONIC_QUALITIES, DRACONIC_REFINEMENT, DRACONIC_SHARD_WORTH, DRACONIC_SLOTS, DRACONIC_STARS_TOP, DRACONIC_STATS,
  type DraconicQuality, type DraconicSlot,
} from '@/data/seed/draconicStones';
import { DRACONIC_LIMITS, DRACONIC_QUALITY_COLOR, entered, setSlot, starLabel, statRow } from '@/lib/draconic';
import { fmtFull } from '@/lib/calculators';
import { ArmHeading, LevelBox } from './parts';

const pct = (n: number | undefined) => (n === undefined ? 'not shown' : `${n}%`);

export function DraconicStonesPage({ wide }: { wide: boolean }) {
  const data = useAppStore((s) => s.draconicStones);
  const update = useAppStore((s) => s.updateDraconicStones);
  const n = entered(data);
  return (
    <View>
      <View style={{ marginTop: space.md }}>
        <Text style={[type.title, { color: palette.gold, fontFamily: 'Cinzel_700Bold' }]}>Draconic Stones</Text>
        <Text style={type.caption} noTranslate>{`${n}/${DRACONIC_SLOTS.length} slots entered`}</Text>
        <Text style={[type.caption, { marginTop: 4 }]}>Pick the quality of the stone in each slot, then its enhance level (the +number on the stone) and its stars. Nothing leaves your device unless you back up or sync your profile. The numbers shown come from the community wiki; anything the wiki has not listed says so instead of being guessed.</Text>
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, marginTop: space.sm }}>
        {DRACONIC_SLOTS.map((slot) => (
          <View key={slot.id} style={{ flexBasis: wide ? '48.5%' : '100%', flexGrow: 1, minWidth: 0 }}>
            <SlotCard slot={slot} entry={data?.[slot.id]} onChange={(patch) => update((d) => setSlot(d, slot.id, patch))} />
          </View>
        ))}
      </View>
      <Reference />
    </View>
  );
}

export function SlotCard({ slot, entry, onChange }: { slot: DraconicSlot; entry?: { q?: DraconicQuality; lv?: number; st?: number }; onChange: (p: { q?: DraconicQuality; lv?: number; st?: number }) => void }) {
  const q = entry?.q; const lv = entry?.lv; const st = entry?.st;
  const row = statRow(q, lv, st);
  const step = (d: 1 | -1) => { haptic(); const v = st === undefined ? (d > 0 ? 4 : undefined) : st + d; onChange({ st: v === undefined || v < 1 ? undefined : Math.min(DRACONIC_STARS_TOP, v) }); };
  const btn = (d: 1 | -1) => (
    <Pressable onPress={() => step(d)} hitSlop={4} accessibilityRole="button" accessibilityLabel={`${slot.name} stone: one star ${d > 0 ? 'more' : 'less'}`}
      style={({ pressed }) => ({ minWidth: 40, minHeight: 40, alignItems: 'center', justifyContent: 'center', borderRadius: 8, backgroundColor: pressed ? palette.modal : 'transparent' })}>
      <Text style={[type.heading, { color: palette.textSecondary }]}>{d > 0 ? '+' : '−'}</Text>
    </Pressable>
  );
  const tableFor = q ? DRACONIC_STATS[q] : undefined;
  return (
    <Card style={{ padding: space.md }} accent={q ? DRACONIC_QUALITY_COLOR[q] : undefined}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Text style={[type.heading, { flex: 1, color: palette.text }]}>{slot.name}</Text>
        <Badge label={`Dragon Lv. ${slot.dragonLevel}`} />
      </View>
      <Text style={type.caption}>{slot.stats.join(' · ')}</Text>
      <Text style={[type.caption, { marginTop: space.sm, color: palette.textSecondary, fontWeight: '700' }]}>Quality</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 4 }}>
        {DRACONIC_QUALITIES.map((x) => <Chip key={x} label={x} active={q === x} color={DRACONIC_QUALITY_COLOR[x]} onPress={() => { haptic(); onChange({ q: q === x ? undefined : x }); }} />)}
      </View>
      <View style={{ flexDirection: 'row', gap: space.md, marginTop: space.sm, alignItems: 'flex-end' }}>
        <View style={{ flex: 1 }}>
          <Text style={[type.caption, { color: palette.textSecondary, fontWeight: '700', marginBottom: 4 }]}>Enhance level</Text>
          <LevelBox value={lv} onChange={(v) => onChange({ lv: v })} label={`${slot.name} stone enhance`} max={DRACONIC_LIMITS.level} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[type.caption, { color: palette.textSecondary, fontWeight: '700', marginBottom: 4 }]}>Ascended stars</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderWidth: 1, borderColor: palette.border, borderRadius: 8, backgroundColor: palette.bg }}>
            {btn(-1)}
            <Text style={[type.body, { color: st ? palette.warning : palette.textMuted, fontWeight: '700', textAlign: 'center' }]} noTranslate accessibilityLabel={`${slot.name} stone stars: ${st ?? 'not set'}`}>{st ? starLabel(st) : '★'}</Text>
            {btn(1)}
          </View>
        </View>
      </View>
      <View style={{ marginTop: space.sm }}>
        {row ? (
          <>
            <Text style={[type.body, { color: palette.text, fontWeight: '700' }]} noTranslate>{`${row.power === undefined ? 'Power not shown' : `Power ${fmtFull(row.power)}`} · ${slot.stats[0].split(' ')[0] === 'Troop' ? 'each stat' : 'unit stat'} ${pct(row.unit)} · Troop stat ${pct(row.troop)}`}</Text>
            <Text style={[type.caption, { fontSize: 11 }]}>From the wiki{row.check ? `. Check: ${row.check}` : '.'}</Text>
          </>
        ) : (
          <Text style={type.caption}>
            {!q || lv === undefined || st === undefined ? 'Enter quality, level and stars to see the wiki numbers.'
              : tableFor ? `The wiki does not list ${q} Lv. ${lv} at ${starLabel(st)} (yet).` : `The wiki's ${q} stat table is not in the app yet.`}
          </Text>
        )}
      </View>
    </Card>
  );
}

function Reference() {
  const [open, setOpen] = useState<string | null>(null);
  const tab = (id: string, title: string, body: () => ReactElement) => (
    <View key={id} style={{ marginTop: space.xs }}>
      <Pressable onPress={() => { haptic(); setOpen(open === id ? null : id); }} accessibilityRole="button" accessibilityState={{ expanded: open === id }}
        style={{ padding: space.sm, borderRadius: radius.md, borderWidth: 1, borderColor: palette.border, backgroundColor: palette.surface }}>
        <Text style={[type.body, { fontWeight: '700' }]}>{`${open === id ? '▾' : '▸'} ${title}`}</Text>
      </Pressable>
      {open === id ? <View style={{ paddingVertical: space.sm }}>{body()}</View> : null}
    </View>
  );
  const line = (k: string, v: string) => <Text key={k} style={type.caption} noTranslate>{`${k}: ${v}`}</Text>;
  return (
    <View>
      <ArmHeading>Wiki reference</ArmHeading>
      <Text style={type.caption}>Copied from the community wiki's Draconic Stone page. Missing rows were not on the page we have; they are not guessed.</Text>
      {tab('stats', 'Stats by quality, enhance level and stars', () => (
        <View style={{ gap: 2 }}>
          {DRACONIC_QUALITIES.map((q) => {
            const rows = DRACONIC_STATS[q];
            if (!rows) return line(q, 'not in the app yet');
            return (
              <View key={q} style={{ marginBottom: space.sm }}>
                <Text style={[type.body, { fontWeight: '700' }]}>{q}</Text>
                {rows.map((r) => <Text key={`${r.level}-${r.stars}`} style={type.caption} noTranslate>{`+${r.level} · ${starLabel(r.stars)} · ${r.power === undefined ? 'power not shown' : `power ${fmtFull(r.power)}`} · unit ${pct(r.unit)} · troop ${pct(r.troop)}${r.check ? ' (check)' : ''}`}</Text>)}
              </View>
            );
          })}
          <Text style={type.caption}>Unit = Archer, Infantry or Cavalry stat. “(check)” marks a row that looks inconsistent on the wiki; tap a slot above to read why.</Text>
        </View>
      ))}
      {tab('exp', 'Enhance EXP (levels 2 to 11, partial)', () => (
        <View>
          {DRACONIC_ENHANCE_EXP.map((r) => line(`Lv. ${r.level}`, DRACONIC_QUALITIES.filter((q) => r.exp[q] !== undefined).map((q) => `${q} ${fmtFull(r.exp[q]!)}`).join(' · ')))}
          <Text style={[type.caption, { marginTop: 4 }]}>The wiki lists only some qualities per level. Checked in-game costs are in the dragon guide.</Text>
        </View>
      ))}
      {tab('asc', 'Ascending cost (Draconic Shards of the same quality)', () => (
        <View>{DRACONIC_ASCEND_SHARDS.map((r) => line(starLabel(r.stars), `${fmtFull(r.shards)} shards`))}<Text style={[type.caption, { marginTop: 4 }]}>As listed by the wiki; which step each cost pays for is not spelled out there.</Text></View>
      ))}
      {tab('refine', 'Refinement (Troop ATK, DEF and HP)', () => (
        <View>
          {DRACONIC_REFINEMENT.map((r) => line(`Lv. ${r.level}`, `+${r.bonus}% each · equip ${r.stones} stones of ${r.stars}★ ${r.quality} or higher · ${fmtFull(r.crests)} Refinement Crests`))}
        </View>
      ))}
      {tab('worth', 'Shard worth', () => (
        <View>{DRACONIC_SHARD_WORTH.map((r) => line(r.shard, fmtFull(r.worth)))}<Text style={[type.caption, { marginTop: 4 }]}>The wiki calls the third quality “Rare”.</Text></View>
      ))}
    </View>
  );
}
