/** A Home section: one heading, an optional summary, and a header button that collapses it (remembered per profile). */
import type { ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';
import { ChevronDown, ChevronRight, type LucideIcon } from 'lucide-react-native';
import { useAppStore } from '@/store/useAppStore';
import { normaliseLayout, toggleIn, type HomeSection } from '@/lib/homeLayout';
import { palette, radius, space, type } from '@/theme';
import { SpotArt } from '@/components/domain/SpotArt';

export function Section({ id, title, icon: Icon, accent = palette.gold, summary, right, art, children }: { id: HomeSection; title: string; icon: LucideIcon; accent?: string; summary?: string; right?: ReactNode; art?: number; children: ReactNode }) {
  const layout = normaliseLayout(useAppStore((s) => s.homeLayout));
  const setLayout = useAppStore((s) => s.setHomeLayout);
  const collapsed = layout.collapsed.includes(id);
  const Chevron = collapsed ? ChevronRight : ChevronDown;
  return (
    <View style={{ backgroundColor: palette.surface, borderWidth: 1, borderColor: palette.border, borderRadius: radius.lg, marginBottom: space.md, overflow: 'hidden' }} nativeID={`home-${id}`}>
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: space.md, paddingTop: space.md, paddingBottom: collapsed ? space.md : space.sm, gap: space.sm }}>
        <Pressable onPress={() => setLayout({ collapsed: toggleIn(layout.collapsed, id, !collapsed) })} accessibilityRole="button" accessibilityState={{ expanded: !collapsed }}
          accessibilityLabel={`${title}${summary ? `, ${summary}` : ''}`} hitSlop={6} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: space.sm, minHeight: 32 }}>
          <View style={{ width: 28, height: 28, borderRadius: radius.sm, alignItems: 'center', justifyContent: 'center', backgroundColor: palette.bg, borderWidth: 1, borderColor: palette.border }}>
            <Icon size={15} color={accent} />
          </View>
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text style={[type.heading, { fontSize: 15 }]} accessibilityRole="header">{title}</Text>
            {summary ? <Text style={type.caption} numberOfLines={2}>{summary}</Text> : null}
          </View>
          <Chevron size={16} color={palette.textMuted} />
        </Pressable>
        {art && !collapsed ? <View style={{ marginVertical: -space.sm, marginRight: -space.xs }}><SpotArt source={art} size={88} /></View> : null}
        {right && !collapsed ? right : null}
      </View>
      {collapsed ? null : <View style={{ paddingHorizontal: space.md, paddingBottom: space.md }}>{children}</View>}
    </View>
  );
}

/** Small text button used for secondary actions (View all, Restore, Undo). */
export function TextAction({ label, onPress, color = palette.cyan, a11y }: { label: string; onPress: () => void; color?: string; a11y?: string }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={a11y ?? label} hitSlop={8} style={{ paddingVertical: 6, minHeight: 32, justifyContent: 'center' }}>
      <Text style={[type.caption, { color, fontWeight: '600' }]}>{label}</Text>
    </Pressable>
  );
}

export function Empty({ text }: { text: string }) {
  return <Text style={[type.bodySecondary, { paddingVertical: space.xs }]}>{text}</Text>;
}
