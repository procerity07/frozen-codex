import { perProfile } from '@/components/perProfile';
import { useEffect, useMemo, useState } from 'react';
import { Alert, Platform, Pressable, Switch, Text, View } from 'react-native';
import { Stack, useLocalSearchParams } from 'expo-router';
import * as Clipboard from 'expo-clipboard';
import { Copy, Plus, Trash2 } from 'lucide-react-native';
import { palette, space, type } from '@/theme';
import { Badge, Button, Card, Chip, ChipRow, CollapsibleSection, Field, NumberField, Row, Screen, SectionHeader } from '@/components/ui';
import { useAppStore } from '@/store/useAppStore';
import { adjustDuration, applyPreset, BONUS_CATEGORIES, CATEGORY, COST_RESOURCES, discordDuration, formatSeconds, makePreset, removeExpired, resetBonuses, resolve, validValue, type BonusCategory, type CostResource, type CustomBonus } from '@/lib/bonuses';
import { BonusPanel, CONTEXT_OF, ORIGIN_COLOR, useBonusSettings, useResolved } from '@/components/domain/BonusPanel';
import { PersonalBonusesPanel } from '@/components/domain/PersonalBonusesPanel';

const SPEEDS = BONUS_CATEGORIES.filter((c) => CATEGORY[c].kind === 'speed' && c !== 'gatherSpeed');
const newId = () => `b${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
const confirm = (title: string, msg: string, ok: () => void) => {
  if (Platform.OS === 'web') { if (typeof window !== 'undefined' && window.confirm(`${title}\n\n${msg}`)) ok(); return; }
  Alert.alert(title, msg, [{ text: 'Cancel', style: 'cancel' }, { text: 'OK', style: 'destructive', onPress: ok }]);
};

function Editor({ initial, onSave, onCancel }: { initial?: CustomBonus; onSave: (b: CustomBonus) => void; onCancel?: () => void }) {
  const [label, setLabel] = useState(initial?.label ?? '');
  const [category, setCategory] = useState<BonusCategory>(initial?.category ?? 'buildSpeed');
  const [value, setValue] = useState(initial?.value ?? 0);
  const [resource, setResource] = useState<CostResource | undefined>(initial?.resource);
  const [temp, setTemp] = useState(initial?.expiresAt !== undefined);
  const [hours, setHours] = useState(initial?.expiresAt ? Math.max(1, Math.round((initial.expiresAt - Date.now()) / 3_600_000)) : 24);
  const cost = CATEGORY[category].kind === 'cost';
  const ok = validValue(category, value) && value > 0 && (!temp || hours > 0);
  return (
    <View style={{ gap: space.sm }}>
      <Field label="Name" value={label} onChangeText={setLabel} placeholder="e.g. Construction speed-up buff" />
      <ChipRow>{BONUS_CATEGORIES.filter((c) => c !== 'gatherSpeed' && c !== 'researchCost').map((c) => <Chip key={c} label={CATEGORY[c].label} active={c === category} onPress={() => { setCategory(c); if (CATEGORY[c].kind !== 'cost') setResource(undefined); }} />)}</ChipRow>
      <NumberField label={cost ? 'Cost cut' : 'Speed bonus'} value={value} onChange={setValue} decimal suffix="%" max={cost ? 99 : 2000} />
      {cost ? <ChipRow>{[undefined, ...COST_RESOURCES].map((r) => <Chip key={r ?? 'all'} label={r ?? 'All resources'} active={resource === r} onPress={() => setResource(r)} />)}</ChipRow> : null}
      <Row gap={space.sm} style={{ alignItems: 'center' }}>
        <Text style={[type.body, { flex: 1 }]}>Temporary (ends on its own)</Text>
        <Switch accessibilityLabel="Temporary (ends on its own)" value={temp} onValueChange={setTemp} trackColor={{ true: palette.cyan, false: palette.border }} thumbColor={palette.text} />
      </Row>
      {temp ? <NumberField label="Lasts for" value={hours} onChange={setHours} suffix="h" max={24 * 365} /> : null}
      <Row gap={space.sm}>
        <View style={{ flex: 1 }}><Button label={initial ? 'Save changes' : 'Add bonus'} disabled={!ok} onPress={() => onSave({ id: initial?.id ?? newId(), label: label.trim() || CATEGORY[category].label, category, value, resource: cost ? resource : undefined, enabled: initial?.enabled ?? true, expiresAt: temp ? Date.now() + hours * 3_600_000 : undefined })} /></View>
        {onCancel ? <View style={{ flex: 1 }}><Button label="Cancel" variant="secondary" onPress={onCancel} /></View> : null}
      </Row>
    </View>
  );
}

function Bonuses() {
  const params = useLocalSearchParams<{ cat?: string }>();
  const settings = useBonusSettings();
  const setSettings = useAppStore((s) => s.setBonusSettings);
  const recorded = useAppStore((s) => s.myStats);
  const [editing, setEditing] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [presetName, setPresetName] = useState('');
  const [cat, setCat] = useState<BonusCategory>(SPEEDS.includes(params.cat as BonusCategory) ? (params.cat as BonusCategory) : 'buildSpeed');
  const [d, setD] = useState(0); const [h, setH] = useState(0); const [m, setM] = useState(0);
  const now = Date.now();

  // Expired temporary bonuses are removed when this page opens; calculators already ignore them.
  useEffect(() => { const c = removeExpired(settings, Date.now()); if (c.custom.length !== settings.custom.length) setSettings(c); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const r = useResolved(cat);
  const base = d * 86400 + h * 3600 + m * 60;
  const dur = adjustDuration(base, r.total);
  const save = (b: CustomBonus) => { setSettings({ ...settings, custom: [...settings.custom.filter((x) => x.id !== b.id), b] }); setEditing(null); setAdding(false); };

  return (
    <Screen>
      <Stack.Screen options={{ title: 'Time calculator' }} />
      <Text style={[type.bodySecondary, { marginBottom: space.sm }]}>Work out any construction, research, training or healing time with your speed bonuses.</Text>
      <Card>
        <ChipRow>{SPEEDS.map((c) => <Chip key={c} label={CATEGORY[c].label} active={c === cat} onPress={() => setCat(c)} />)}</ChipRow>
        <Row gap={space.sm} style={{ marginTop: space.sm }}>
          <View style={{ flex: 1 }}><NumberField label="Days" value={d} onChange={setD} max={999} /></View>
          <View style={{ flex: 1 }}><NumberField label="Hours" value={h} onChange={setH} max={9999} /></View>
          <View style={{ flex: 1 }}><NumberField label="Minutes" value={m} onChange={setM} max={99999} /></View>
        </Row>
        <Text style={[type.caption, { marginTop: space.xs }]}>Enter the time without bonuses (the base time).</Text>
        {dur && base > 0 ? (
          <View style={{ marginTop: space.sm, gap: 2 }}>
            <Text style={type.body}>With +{Math.round(r.total * 10) / 10}% speed: {formatSeconds(dur.adjusted)}</Text>
            <Text style={type.caption}>Base {formatSeconds(dur.base)} · saves {formatSeconds(dur.saved)}</Text>
          </View>
        ) : null}
      </Card>
      {CONTEXT_OF[cat] ? <PersonalBonusesPanel context={CONTEXT_OF[cat]!} /> : null}
      <BonusPanel r={r} />
      {dur && base > 0 ? (
        <View style={{ marginTop: space.sm }}>
          <Button icon={Copy} variant="secondary" label="Copy for Discord" onPress={() => { Clipboard.setStringAsync(discordDuration(r, base, Date.now())).then(() => Alert.alert('Copied', 'Paste it into Discord. It holds only the times and bonuses, nothing about your account.')).catch(() => undefined); }} />
        </View>
      ) : null}
      <CollapsibleSection id="time.custom" title="Temporary and custom bonuses" subtitle={settings.custom.length ? `${settings.custom.filter((b) => b.enabled && (b.expiresAt === undefined || b.expiresAt > now)).length} active · used by the matching calculators` : 'Buffs you have running, used by the matching calculators'} initiallyOpen={!!params.cat} forceOpen={!!params.cat}>
      <Card style={{ paddingVertical: space.xs }}>
        {settings.custom.length ? settings.custom.map((b) => editing === b.id ? <View key={b.id} style={{ paddingVertical: space.sm }}><Editor initial={b} onSave={save} onCancel={() => setEditing(null)} /></View> : (
          <Row key={b.id} gap={space.sm} style={{ paddingVertical: space.sm, alignItems: 'center', borderTopWidth: 1, borderTopColor: palette.border }}>
            <Pressable style={{ flex: 1 }} onPress={() => setEditing(b.id)} accessibilityRole="button" accessibilityHint="Edit">
              <Text style={[type.body, { opacity: b.enabled ? 1 : 0.5 }]}>{b.label} · {CATEGORY[b.category].kind === 'cost' ? '−' : '+'}{b.value}%{b.resource ? ` ${b.resource}` : ''}</Text>
              <Text style={type.caption}>{CATEGORY[b.category].label}{b.expiresAt !== undefined ? (b.expiresAt > now ? ` · ${formatSeconds(Math.round((b.expiresAt - now) / 1000))} left` : ' · expired') : ''} · tap to edit</Text>
            </Pressable>
            <Badge label={b.expiresAt !== undefined ? 'Temporary' : 'Custom'} color={b.expiresAt !== undefined ? ORIGIN_COLOR.temporary : ORIGIN_COLOR.custom} />
            <Switch accessibilityLabel={b.label} value={b.enabled} onValueChange={(v) => setSettings({ ...settings, custom: settings.custom.map((x) => x.id === b.id ? { ...x, enabled: v } : x) })} trackColor={{ true: palette.cyan, false: palette.border }} thumbColor={palette.text} />
            <Pressable onPress={() => setSettings({ ...settings, custom: settings.custom.filter((x) => x.id !== b.id) })} accessibilityLabel={`Remove ${b.label}`} hitSlop={8}><Trash2 size={16} color={palette.textMuted} /></Pressable>
          </Row>
        )) : <Text style={[type.caption, { paddingVertical: space.sm }]}>None yet.</Text>}
        {adding ? <View style={{ paddingVertical: space.sm, borderTopWidth: 1, borderTopColor: palette.border }}><Editor onSave={save} onCancel={() => setAdding(false)} /></View>
          : <View style={{ paddingVertical: space.sm }}><Button icon={Plus} variant="secondary" label="Add a bonus" onPress={() => setAdding(true)} /></View>}
      </Card>

      </CollapsibleSection>
      <CollapsibleSection id="time.presets" title="Bonus presets" subtitle={settings.presets.length ? `${settings.presets.length} saved` : 'Save your custom bonuses to switch back to them later'} initiallyOpen={false}>
      <Card>
        <Row gap={space.sm} style={{ alignItems: 'flex-end' }}>
          <View style={{ flex: 1 }}><Field label="Preset name" value={presetName} onChangeText={setPresetName} placeholder="e.g. Ace Lord Day 2" /></View>
          <Button label="Save" disabled={!settings.custom.length || settings.presets.length >= 20} onPress={() => { setSettings({ ...settings, presets: [...settings.presets, makePreset(settings, newId(), presetName, Date.now())] }); setPresetName(''); }} />
        </Row>
        {settings.presets.map((p) => (
          <Row key={p.id} gap={space.sm} style={{ paddingTop: space.sm, alignItems: 'center' }}>
            <Text style={[type.body, { flex: 1 }]}>{p.name} <Text style={type.caption}>({p.bonuses.length} bonus{p.bonuses.length === 1 ? '' : 'es'})</Text></Text>
            <Pressable onPress={() => setSettings(applyPreset(settings, p, Date.now(), (i) => `${newId()}${i}`))} accessibilityRole="button"><Text style={[type.body, { color: palette.cyan }]}>Use</Text></Pressable>
            <Pressable onPress={() => setSettings({ ...settings, presets: settings.presets.filter((x) => x.id !== p.id) })} accessibilityLabel={`Delete preset ${p.name}`} hitSlop={8}><Trash2 size={16} color={palette.textMuted} /></Pressable>
          </Row>
        ))}
        <Text style={[type.caption, { marginTop: space.sm }]}>Using a preset replaces your current custom bonuses. Temporary ones start again from now.</Text>
      </Card>
      <Pressable onPress={() => confirm('Reset bonuses?', 'Removes your custom and temporary bonuses and stops using saved Lord Details totals. Presets are kept.', () => setSettings(resetBonuses(settings)))} style={{ paddingVertical: space.md }} accessibilityRole="button">
        <Text style={[type.body, { color: palette.danger, textAlign: 'center' }]}>Reset to default calculator values</Text>
      </Pressable>
      </CollapsibleSection>

    </Screen>
  );
}
export default perProfile(Bonuses);
