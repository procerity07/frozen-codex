/** Customise Homepage: show/hide and reorder sections, compact shortcuts, banner animation, setup steps, restore defaults. */
import { Pressable, Switch, Text, View } from 'react-native';
import { ArrowDown, ArrowUp, Eye, EyeOff } from 'lucide-react-native';
import { useAppStore } from '@/store/useAppStore';
import { DEFAULT_LAYOUT, REQUIRED, SECTION_LABEL, move, normaliseLayout, toggleIn, type HomeSection } from '@/lib/homeLayout';
import { BottomSheet, Button, Segmented } from '@/components/ui';
import { palette, space, type } from '@/theme';

export function CustomiseHome({ open, onClose }: { open: boolean; onClose: () => void }) {
  const layout = normaliseLayout(useAppStore((x) => x.homeLayout));
  const setLayout = useAppStore((x) => x.setHomeLayout);
  const motion = useAppStore((x) => x.kingdomMotion ?? 'auto');
  const setMotion = useAppStore((x) => x.setKingdomMotion);
  const setupHidden = useAppStore((x) => x.setupHidden);
  const order = layout.order as HomeSection[];
  return (
    <BottomSheet visible={open} onClose={onClose} title="Customise Home" subtitle="Saved for this profile">
      <Text style={[type.caption, { marginBottom: space.xs }]}>Sections</Text>
      {order.map((id, i) => {
        const hidden = layout.hidden.includes(id);
        const required = REQUIRED.includes(id);
        return (
          <View key={id} style={{ flexDirection: 'row', alignItems: 'center', gap: space.xs, paddingVertical: 4, borderTopWidth: i ? 1 : 0, borderTopColor: palette.border }}>
            <Text style={[type.body, { flex: 1, opacity: hidden ? 0.5 : 1 }]}>{SECTION_LABEL[id]}</Text>
            <Icon label={`Move ${SECTION_LABEL[id]} up`} disabled={i === 0} on={() => setLayout({ order: move(order, id, -1) })}><ArrowUp size={16} color={palette.textSecondary} /></Icon>
            <Icon label={`Move ${SECTION_LABEL[id]} down`} disabled={i === order.length - 1} on={() => setLayout({ order: move(order, id, 1) })}><ArrowDown size={16} color={palette.textSecondary} /></Icon>
            <Icon label={required ? `${SECTION_LABEL[id]} is always shown` : `${hidden ? 'Show' : 'Hide'} ${SECTION_LABEL[id]}`} disabled={required} on={() => setLayout({ hidden: toggleIn(layout.hidden, id, !hidden) })}>
              {hidden ? <EyeOff size={16} color={palette.textMuted} /> : <Eye size={16} color={palette.cyan} />}
            </Icon>
          </View>
        );
      })}
      <Row label="Compact shortcuts under the banner"><Switch value={layout.compactShortcuts} onValueChange={(v) => setLayout({ compactShortcuts: v })} accessibilityLabel="Compact shortcuts under the banner" /></Row>
      <Text style={[type.caption, { marginTop: space.md, marginBottom: space.xs }]}>Banner animation</Text>
      <Segmented options={['auto', 'on', 'off'] as const} value={motion} onChange={setMotion} labels={{ auto: 'Automatic', on: 'On', off: 'Still image' }} />
      <Text style={[type.caption, { marginTop: 4 }]}>Automatic shows a still image when your device asks for reduced motion or data saving.</Text>
      {setupHidden ? <View style={{ marginTop: space.md }}><Button compact variant="secondary" label="Show setup steps again" onPress={() => useAppStore.setState({ setupHidden: false })} /></View> : null}
      <View style={{ marginTop: space.md, flexDirection: 'row', gap: space.sm, flexWrap: 'wrap' }}>
        <Button compact variant="secondary" label="Restore default layout" onPress={() => setLayout({ order: DEFAULT_LAYOUT.order, hidden: [], collapsed: DEFAULT_LAYOUT.collapsed, compactShortcuts: false })} />
        <Button compact label="Done" onPress={onClose} />
      </View>
      <Text style={[type.caption, { marginTop: space.sm }]}>Restoring the layout keeps your goals, pins, hidden tasks and favourites.</Text>
    </BottomSheet>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: space.md, gap: space.sm }}><Text style={[type.body, { flex: 1 }]}>{label}</Text>{children}</View>;
}
function Icon({ label, on, disabled, children }: { label: string; on: () => void; disabled?: boolean; children: React.ReactNode }) {
  return <Pressable onPress={on} disabled={disabled} accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled: !!disabled }} hitSlop={4} style={{ width: 36, height: 36, alignItems: 'center', justifyContent: 'center', opacity: disabled ? 0.3 : 1 }}>{children}</Pressable>;
}
