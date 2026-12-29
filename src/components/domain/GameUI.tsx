/** Game-styled building blocks for event pages (banner, tabs, point rows, framed panels). */
import type { ReactNode } from 'react';
import { parseInfo, toRewardTable, type RewardTable } from '@/lib/infoParse';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { FadeView, Pulse, ResourceIcon, haptic } from '@/components/ui';
import { palette, radius, space, type } from '@/theme';

const GOLD = '#F2C94C';
const DEEP = '#16213A';

/** Banner: dark gradient with a gold-edged title ribbon, like the top of an in-game event. */
export function GameBanner({ title, lines, accent = GOLD, children }: { title: string; lines?: { label: string; value: string; color?: string }[]; accent?: string; children?: ReactNode }) {
  return (
    <View style={[st.banner, { borderColor: accent }]}>
      <Svg style={StyleSheet.absoluteFill} preserveAspectRatio="none">
        <Defs>
          <LinearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor="#2A3B66" />
            <Stop offset="0.55" stopColor={DEEP} />
            <Stop offset="1" stopColor="#0B1222" />
          </LinearGradient>
        </Defs>
        <Rect width="100%" height="100%" fill="url(#bg)" />
      </Svg>
      <View style={[st.ribbon, { borderColor: accent }]}>
        <Text style={[st.ribbonText, { color: accent }]} numberOfLines={2}>{title}</Text>
      </View>
      <View style={{ padding: space.md, gap: 2 }}>
        {(lines ?? []).map((l) => {
          const row = <Text key={l.label} style={st.line}>{`${l.label}: `}<Text style={{ color: l.color ?? GOLD, fontWeight: '700' }}>{l.value}</Text></Text>;
          return l.label === 'Time Left' ? <Pulse key={l.label}>{row}</Pulse> : row;
        })}
        {children}
      </View>
    </View>
  );
}

/** Tabs with a glowing underline, like "Phase Pts · Phase Rank · Total Rank". */
export function GameTabs<T extends string>({ tabs, value, onChange }: { tabs: { key: T; label: string }[]; value: T; onChange: (t: T) => void }) {
  return (
    <View style={[st.tabs, tabs.length > 5 && { flexWrap: 'wrap' }]}>
      {tabs.map((t) => {
        const on = t.key === value;
        return (
          <Pressable key={t.key} onPress={() => { haptic(); onChange(t.key); }} style={[st.tab, tabs.length > 5 && { flexBasis: '33.33%', flexGrow: 0 }]} accessibilityRole="tab" accessibilityState={{ selected: on }}>
            <Text style={[st.tabText, on && { color: palette.cyan }]} numberOfLines={1}>{t.label}</Text>
            <View style={[st.tabLine, on && { backgroundColor: palette.cyan }]} />
          </Pressable>
        );
      })}
    </View>
  );
}

/** "How to Earn Points" style list: label on the left, +value on the right, alternating rows. */
export function PointRows({ rows }: { rows: { label: string; value?: string; lead?: string; note?: string; chips?: string[] }[] }) {
  return (
    <View style={st.rowsBox}>
      {rows.map((r, i) => (
        <View key={`${i}-${r.label}`} style={[st.row, i % 2 ? st.rowAlt : null]}>
          {r.lead ? <Text style={[st.rowValue, { minWidth: 64, maxWidth: '40%', marginRight: space.sm, textAlign: 'left' }]} noTranslate>{r.lead}</Text> : null}
          <View style={{ flex: 1 }}>
            {r.label ? <Text style={type.body}>{r.label}</Text> : null}
            {r.chips ? (
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                {r.chips.map((c, k) => <View key={k} style={{ maxWidth: '100%', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999, backgroundColor: 'rgba(242,201,76,0.10)', borderWidth: 1, borderColor: 'rgba(242,201,76,0.25)' }}><Text style={[type.caption, { color: palette.text }]}>{c}</Text></View>)}
              </View>
            ) : null}
            {r.note ? <Text style={[type.caption, { color: palette.textMuted }]}>{r.note}</Text> : null}
          </View>
          {r.value ? <Text style={st.rowValue} noTranslate>{r.value}</Text> : null}
        </View>
      ))}
    </View>
  );
}

/** One data line shown as a heading and tidy rows (values right-aligned in gold). */
export function InfoLines({ lines, panel = true }: { lines: string[]; panel?: boolean }) {
  const blocks = lines.map(parseInfo);
  const loose = blocks.filter((b) => !b.title && b.rows.length === 1);
  return (
    <View style={{ gap: space.sm }}>
      {blocks.map((b, i) => (b.title || b.rows.length > 1) ? (
        toRewardTable(b.rows) ? <View key={i}>{b.title ? <Text style={[type.caption, { color: GOLD, marginBottom: 4, fontWeight: '700' }]}>{b.title}</Text> : null}<RewardGrid t={toRewardTable(b.rows)!} /></View>
        : panel && b.title ? <GamePanel key={i} title={b.title}><PointRows rows={b.rows} /></GamePanel>
          : <View key={i}>{b.title ? <Text style={[type.caption, { color: GOLD, marginBottom: 4, fontWeight: '700' }]}>{b.title}</Text> : null}<PointRows rows={b.rows} /></View>
      ) : null)}
      {loose.length ? <PointRows rows={loose.map((b) => b.rows[0]!)} /> : null}
    </View>
  );
}

/** Reward table: one row per phase/rank/level, one column per item. */
export function RewardGrid({ t }: { t: RewardTable }) {
  const pts = t.rows.every((r) => / points$/i.test(r.lead));
  const fx = t.cols.map((c, k) => Math.max(4, ...c.split(' ').map((w) => w.length), ...t.rows.map((r) => r.cells[k]!.length)));
  const L = pts ? 50 : Math.min(72, 10 + 8 * Math.max(...t.rows.map((r) => r.lead.length)));
  return (
    <View style={st.rowsBox}>
      <View>
        <View style={[st.row, { backgroundColor: 'rgba(242,201,76,0.08)', paddingHorizontal: 8, gap: 2 }]}>
          <Text style={[type.caption, { width: L, fontWeight: '700' }]}>{pts ? 'Points' : ' '}</Text>
          {t.cols.map((c, k) => <Text key={c} style={[type.caption, { flex: fx[k], minWidth: 0, fontSize: 10, lineHeight: 13, fontWeight: '700', textAlign: 'right', paddingLeft: 3, letterSpacing: -0.2 }]} numberOfLines={3}>{c}</Text>)}
        </View>
        {t.rows.map((r, i) => (
          <View key={r.lead} style={[st.row, i % 2 ? st.rowAlt : null, { paddingHorizontal: 8, gap: 2 }]}>
            <Text style={[st.rowValue, { fontSize: 14, width: L, textAlign: 'left' }]} noTranslate>{pts ? r.lead.replace(/ points$/i, '') : r.lead}</Text>
            {r.cells.map((v, k) => <Text key={k} style={[type.body, { flex: fx[k], minWidth: 0, textAlign: 'right', color: v === '–' ? palette.textMuted : palette.text }]} noTranslate>{v}</Text>)}
          </View>
        ))}
      </View>
    </View>
  );
}

/** Panel with a title bar, like "Phase 1  Points: 15,000". */
export function GamePanel({ title, highlight, right, children }: { title: string; highlight?: string; right?: string; children: ReactNode }) {
  return (
    <View style={st.panel}>
      <View style={st.panelBar}>
        <Text style={[type.body, { flex: 1, fontWeight: '600' }]}>{title}{highlight ? <Text style={{ color: GOLD }}>{` ${highlight}`}</Text> : null}</Text>
        {right ? <Text style={type.caption}>{right}</Text> : null}
      </View>
      <View style={{ padding: space.sm }}>{children}</View>
    </View>
  );
}

/** Compact reward tag: count in gold, then the item name. */
export function ItemSlot({ label }: { label: string }) {
  const m = /^(\d[\d,.]*\s*[x×]\s*|\d[\d,.]*K?\s+)(.*)$/i.exec(label.trim());
  const count = m ? m[1]!.replace(/[x×]/i, '').trim() : '';
  const name = m ? m[2]! : label.trim();
  return (
    <View style={st.slot}>
      <ResourceIcon name={name} />
      {count ? <Text style={st.slotCount} noTranslate>{count}</Text> : null}
      <Text style={st.slotName} numberOfLines={2}>{name}</Text>
    </View>
  );
}

/** Splits "A · B · C" text into point rows when each part ends in a number ("T1 0", "Spire 40,000"). */
export function toPointRows(text: string): { label: string; value?: string }[] | null {
  const parts = text.split(/\s·\s|;\s/).map((p) => p.trim()).filter(Boolean);
  if (parts.length < 2) return null;
  const rows = parts.map((p) => {
    const m = /^(.*?)[:\s]+(\+?[\d][\d,.]*\s*%?)$/.exec(p.replace(/\.$/, ''));
    return m ? { label: m[1]!.trim(), value: m[2]!.startsWith('+') ? m[2] : `+${m[2]}` } : { label: p };
  });
  return rows.filter((r) => r.value).length >= Math.ceil(rows.length / 2) ? rows : null;
}

const st = StyleSheet.create({
  banner: { marginTop: space.sm, borderWidth: 1, borderRadius: radius.lg, overflow: 'hidden', minHeight: 96 },
  ribbon: { marginTop: space.md, marginRight: space.xl, paddingVertical: 8, paddingHorizontal: space.md, backgroundColor: 'rgba(8,14,30,0.85)', borderTopWidth: 1, borderBottomWidth: 1, borderRightWidth: 1, borderTopRightRadius: 18, borderBottomRightRadius: 18 },
  ribbonText: { fontSize: 19, fontFamily: 'Cinzel_700Bold', letterSpacing: 0.4 },
  line: { color: palette.text, fontSize: 15, fontWeight: '600', textShadowColor: '#000', textShadowRadius: 3 },
  tabs: { flexDirection: 'row', marginTop: space.md, backgroundColor: DEEP, borderRadius: radius.md, overflow: 'hidden' },
  tab: { flex: 1, alignItems: 'center', paddingTop: 10 },
  tabText: { color: palette.textSecondary, fontWeight: '700', fontSize: 14 },
  tabLine: { height: 3, alignSelf: 'stretch', marginTop: 8, backgroundColor: 'transparent' },
  rowsBox: { borderWidth: 1, borderColor: palette.border, borderRadius: radius.md, overflow: 'hidden', backgroundColor: DEEP },
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10, paddingHorizontal: space.md, gap: space.sm },
  rowAlt: { backgroundColor: '#0E1628' },
  rowValue: { color: GOLD, fontWeight: '700', fontVariant: ['tabular-nums'] },
  panel: { marginTop: space.sm, borderWidth: 1, borderColor: '#2A3B66', borderRadius: radius.md, overflow: 'hidden', backgroundColor: '#111A2E' },
  panelBar: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#1C2A4A', paddingHorizontal: space.md, paddingVertical: 8 },
  slot: { flexDirection: 'row', alignItems: 'center', gap: 5, maxWidth: '100%', flexShrink: 1, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 12, backgroundColor: '#1A2744', borderWidth: 1, borderColor: '#2A3B66' },
  slotCount: { color: GOLD, fontWeight: '800', fontSize: 12 },
  slotName: { color: palette.text, fontSize: 12, flexShrink: 1 },
});
