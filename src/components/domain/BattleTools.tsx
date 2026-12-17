import { useState } from 'react';
import { Text, View } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { Copy } from 'lucide-react-native';
import { palette, radius, space, type } from '@/theme';
import { Badge, Button, Card, Chip, ChipRow, Field, NumberField, Row, SectionHeader, Segmented, Stat, Table, hapticSuccess } from '@/components/ui';
import { colExchange, COL_PERSONAL_TARGET, fmtFull, reKillPoints, reKillPointsByTier, troopPowerByTier } from '@/lib/calculators';
import { WARS, hasBattleFacts } from '@/lib/battleFacts';
import { mailTemplates, type MailFormat } from '@/lib/mailTemplates';



/** Quick facts card for one battle event (shown on its event page). */
export function BattleFacts({ name }: { name: string }) {
  const w = WARS.find((x) => x.name === name);
  if (!w) return null;
  return (
    <Card accent={w.color}>
      {w.rows.map(([k, v]) => (
        <Row key={k} style={{ marginBottom: space.xs, alignItems: 'flex-start' }}>
          <Text style={[type.caption, { width: 64 }]}>{k}</Text>
          <Text style={[type.body, { flex: 1 }]}>{v}</Text>
        </Row>
      ))}
    </Card>
  );
}

export { hasBattleFacts };

export function ColCalc() {
  const [target, setTarget] = useState(COL_PERSONAL_TARGET);
  const [tier, setTier] = useState(10);
  const [mode, setMode] = useState<'lost' | 'killed'>('lost');
  const r = colExchange(target, tier, mode);
  return (
    <>
      <SectionHeader title="Conquest points calculator" subtitle="Point exchange tiles: troops needed for an agreed trade" />
      <Card>
        <Segmented options={['lost', 'killed'] as const} value={mode} onChange={setMode} labels={{ lost: 'Power lost (400 / 1M)', killed: 'Power killed (100 / 1M)' }} />
        <View style={{ marginTop: space.md }}><NumberField label="Target points" value={target} onChange={setTarget} /></View>
        <Text style={[type.caption, { marginTop: space.md }]}>Troop tier</Text>
      </Card>
      <ChipRow>{troopPowerByTier.map((_, i) => <Chip key={i} label={`T${i + 1}`} active={tier === i + 1} onPress={() => setTier(i + 1)} />)}</ChipRow>
      <Card>
        <Row style={{ justifyContent: 'space-between' }}>
          <Stat label="Power required" value={fmtFull(r.powerNeeded)} />
          <Stat label={`T${tier} troops`} value={fmtFull(r.troopsNeeded)} color={palette.cyan} align="right" />
        </Row>
        <Text style={[type.caption, { marginTop: space.sm }]}>{r.pointsPerTroop.toFixed(4)} pts per T{tier} troop · power per troop {troopPowerByTier[tier - 1]} (estimate)</Text>
        {target !== COL_PERSONAL_TARGET ? null : <View style={{ marginTop: space.sm }}><Badge label="12,000 = personal milestone" color={palette.gold} /></View>}
      </Card>
    </>
  );
}

export function RePoints() {
  const [kills, setKills] = useState<number[]>(Array(12).fill(0));
  const total = reKillPoints(kills);
  return (
    <>
      <SectionHeader title="Realm Expedition kill points" subtitle="Foreign troops only" />
      <Card>
        <Stat label="Total points" value={fmtFull(total)} color={palette.cyan} />
        {kills.map((k, i) => (
          <Row key={i} style={{ marginTop: space.sm }}>
            <Text style={[type.body, { width: 40 }]}>T{i + 1}</Text>
            <Text style={[type.numberSmall, { flex: 1 }]}>{reKillPointsByTier[i]} pts each</Text>
            <NumberField value={k} onChange={(n) => setKills(kills.map((x, j) => (j === i ? n : x)))} width={120} />
          </Row>
        ))}
      </Card>
      <SectionHeader title="Point table" />
      <Table rows={reKillPointsByTier.map((p, i) => ({ t: i + 1, p }))} columns={[
        { key: 't', title: 'Tier', render: (r) => `T${r.t}` },
        { key: 'p', title: 'Points / kill', align: 'right', render: (r) => String(r.p) },
      ]} />
      <Text style={[type.caption, { marginTop: space.sm }]}>Values from the community wiki Realm Expedition page.</Text>
    </>
  );
}

export function MailGen() {
  const [tplId, setTplId] = useState(mailTemplates[0]!.id);
  const [fmt, setFmt] = useState<MailFormat>('discord');
  const [inputs, setInputs] = useState({ tag: '', time: '', target: '', extra: '' });
  const [copied, setCopied] = useState(false);
  const tpl = mailTemplates.find((t) => t.id === tplId)!;
  const text = tpl.build(inputs, fmt);
  return (
    <>
      <ChipRow>{mailTemplates.map((t) => <Chip key={t.id} label={t.title.split(' — ')[0]!} active={t.id === tplId} onPress={() => setTplId(t.id)} />)}</ChipRow>
      <Card>
        <Segmented options={['discord', 'mail'] as const} value={fmt} onChange={setFmt} labels={{ discord: 'Discord', mail: 'In-game mail' }} />
        <Row style={{ marginTop: space.md }}>
          <Field label="Alliance tag" value={inputs.tag} onChangeText={(t) => setInputs({ ...inputs, tag: t })} placeholder="[TAG]" />
          <Field label="Time" value={inputs.time} onChangeText={(t) => setInputs({ ...inputs, time: t })} placeholder="Sat 10:00 UTC" />
        </Row>
        <View style={{ marginTop: space.sm }}><Field label="Target / detail" value={inputs.target} onChangeText={(t) => setInputs({ ...inputs, target: t })} placeholder="Realm, structure, level…" /></View>
        <View style={{ marginTop: space.sm }}><Field label="Extra note" value={inputs.extra} onChangeText={(t) => setInputs({ ...inputs, extra: t })} placeholder="Optional" /></View>
      </Card>
      <SectionHeader title={tpl.title} />
      <View style={{ backgroundColor: palette.surface, borderWidth: 1, borderColor: palette.border, borderRadius: radius.lg, padding: space.md }}>
        <Text style={[type.body, { lineHeight: 21 }]} selectable>{text}</Text>
      </View>
      <View style={{ marginTop: space.md }}>
        <Button icon={Copy} label={copied ? 'Copied' : 'Copy message'} onPress={() => {
          Clipboard.setStringAsync(text).then(() => {
            hapticSuccess();
            setCopied(true); setTimeout(() => setCopied(false), 1500);
          }).catch(() => undefined);
        }} />
      </View>
    </>
  );
}
