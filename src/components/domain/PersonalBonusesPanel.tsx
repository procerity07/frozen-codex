import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { ChevronDown, ChevronRight, UserCog } from 'lucide-react-native';
import { palette, space, type } from '@/theme';
import { Button, Card, NumberField, Row } from '@/components/ui';
import { useAppStore } from '@/store/useAppStore';
import { useBonusSettings, type BonusContext } from '@/components/domain/BonusPanel';
import { BONUS_FIELDS, fieldsFor, staleDays, updatedText, type BonusField } from '@/lib/personalBonuses';
import type { CostResource } from '@/lib/bonuses';

const TITLE: Record<BonusContext, string> = { build: 'Your Construction Bonuses', research: 'Your Research Bonuses', train: 'Your Training Bonuses', heal: 'Your Healing Bonuses' };
const nf = (n: number) => n.toLocaleString('en-US', { maximumFractionDigits: 3 });
const show = (f: BonusField, v: number) => f.unit === '%' ? `${f.sign}${nf(v)}%` : `${f.sign}${nf(v)}`;

/**
 * The personal bonuses one calculator uses, and only those. Values are the player's Lord Details totals, saved once
 * per profile (myStats) and shared by every tool that uses the same bonus. Optional: tools work on base values without them.
 */
export function PersonalBonusesPanel({ context, resources }: { context: BonusContext; resources?: CostResource[] }) {
  const stats = useAppStore((s) => s.myStats);
  const at = useAppStore((s) => s.myStatsAt) ?? {};
  const base = (useAppStore((s) => s.bonusBase) ?? []).includes(context);
  const setStat = useAppStore((s) => s.setMyStat);
  const clear = useAppStore((s) => s.clearMyStats);
  const setBase = useAppStore((s) => s.setBonusBase);
  const settings = useBonusSettings();
  const setSettings = useAppStore((s) => s.setBonusSettings);
  const [open, setOpen] = useState(false);
  const [adv, setAdv] = useState(false);
  const fields = fieldsFor(context, resources);
  const main = fields.filter((f) => !f.advanced);
  const advanced = fields.filter((f) => f.advanced);
  const saved = fields.filter((f) => stats[f.key] !== undefined);
  const active = settings.includeRecorded && !base && saved.length > 0;
  const times = saved.map((f) => at[f.key]).filter((x): x is number => typeof x === 'number');
  const last = times.length ? Math.max(...times) : null;
  const stale = last !== null && staleDays(last, Date.now()) >= 30;

  const apply = () => { setBase(context, false); if (!settings.includeRecorded) setSettings({ ...settings, includeRecorded: true }); };
  const edit = () => { apply(); setOpen(true); };
  const useBase = () => { setBase(context, true); setOpen(false); };

  const input = (f: BonusField) => (
    <View key={f.key} style={{ flexBasis: 200, flexGrow: 1 }}>
      <NumberField label={f.label} value={stats[f.key] ?? 0} onChange={(n) => setStat(f.key, n)} decimal={f.unit === '%'} suffix={f.unit || undefined} max={f.unit === '%' ? (f.sign === '−' ? 100 : 2000) : 1e12} />
    </View>
  );

  return (
    <Card style={{ marginTop: space.sm, paddingVertical: space.sm }}>
      <Pressable onPress={() => setOpen(!open)} accessibilityRole="button" accessibilityState={{ expanded: open }} accessibilityLabel={TITLE[context]}>
        <Row gap={space.sm} style={{ alignItems: 'center' }}>
          <UserCog size={16} color={active ? palette.gold : palette.textMuted} />
          <View style={{ flex: 1 }}>
            <Text style={type.heading}>{TITLE[context]}</Text>
            {active ? (
              <Text style={[type.caption, { color: palette.text }]}>{`Personal bonuses applied · ${saved.filter((f) => !f.advanced).map((f) => `${f.short} ${show(f, stats[f.key]!)}`).join(' · ') || 'flat reductions only'}${saved.some((f) => f.advanced && stats[f.key]) ? ' · flat reductions active' : ''}`}</Text>
            ) : saved.length ? (
              <Text style={type.caption}>{`${saved.length} saved, not applied${base ? ' (using base values)' : ''}`}</Text>
            ) : (
              <Text style={type.caption}>Optional. Your heroes, equipment and research may lower these numbers.</Text>
            )}
            {saved.length ? <Text style={[type.caption, { color: palette.textMuted }]}>{last !== null ? updatedText(last, Date.now()) : 'Saved before update dates were kept'}</Text> : null}
          </View>
          {open ? <ChevronDown size={16} color={palette.textMuted} /> : <ChevronRight size={16} color={palette.textMuted} />}
        </Row>
      </Pressable>

      {!open ? (
        <Row gap={space.sm} style={{ marginTop: space.sm, flexWrap: 'wrap' }}>
          {active ? <Button compact variant="secondary" label="Edit bonuses" onPress={() => setOpen(true)} /> : <Button compact variant="secondary" label={saved.length ? 'Apply my bonuses' : 'Add my bonuses'} onPress={saved.length ? apply : edit} />}
          {active ? <Button compact variant="ghost" label="Use base values" onPress={useBase} /> : !saved.length && !base ? <Button compact variant="ghost" label="Use base values" onPress={useBase} /> : null}
          {stale && active ? <Button compact variant="ghost" label="Review bonuses" onPress={() => setOpen(true)} /> : null}
        </Row>
      ) : (
        <View style={{ marginTop: space.sm, gap: space.sm }}>
          <Text style={type.caption}>Enter the total shown in Lord Details (tap your avatar, then Lord Details). It already includes your heroes, equipment and research, so don't add them again.</Text>
          {stale ? <Text style={[type.caption, { color: palette.textSecondary }]}>Your bonuses may have changed since your last update.</Text> : null}
          <Row gap={space.sm} style={{ flexWrap: 'wrap' }}>{main.map(input)}</Row>
          {advanced.length ? (
            <>
              <Pressable onPress={() => setAdv(!adv)} accessibilityRole="button" accessibilityState={{ expanded: adv }}>
                <Text style={[type.body, { color: palette.cyan }]}>{`${adv ? '▾' : '▸'} Advanced: flat reductions`}</Text>
              </Pressable>
              {adv ? <Row gap={space.sm} style={{ flexWrap: 'wrap' }}>{advanced.map(input)}</Row> : null}
            </>
          ) : null}
          <Row gap={space.sm} style={{ flexWrap: 'wrap' }}>
            <Button compact label="Done" onPress={() => { apply(); setOpen(false); }} />
            <Button compact variant="ghost" label="Use base values" onPress={useBase} />
            {saved.length ? <Button compact variant="ghost" label="Clear these" onPress={() => clear(fields.map((f) => f.key))} /> : null}
          </Row>
          <Text style={[type.caption, { color: palette.textMuted }]}>Saved to this profile and used by every tool that needs the same bonus. Personal values only: they never change the app's game data.</Text>
        </View>
      )}
    </Card>
  );
}

export { BONUS_FIELDS };
