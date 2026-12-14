import { useColumns } from '@/lib/layout';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Star } from 'lucide-react-native';
import { GROUPS } from '@/lib/toolCatalog';
import { useAppStore } from '@/store/useAppStore';
import { Field, Screen, haptic } from '@/components/ui';
import { palette, radius, space, type } from '@/theme';

/** Every tool in one place, grouped, with a filter box. */
export default function ToolsHub() {
  const [q, setQ] = useState('');
  const cols = useColumns(260, 1320);
  const favs = useAppStore((s) => s.favouriteTools);
  const toggleFav = useAppStore((s) => s.toggleFavouriteTool);
  const term = q.trim().toLowerCase();
  const groups = GROUPS.map((g) => ({ ...g, tools: g.tools.filter((t) => !term || `${t.label} ${t.sub} ${t.keys ?? ''}`.toLowerCase().includes(term)) })).filter((g) => g.tools.length);
  return (
    <Screen wide>
      <Text style={[type.title, { marginBottom: space.md }]}>Tools</Text>
      <Field placeholder="Find a tool…" value={q} onChangeText={setQ} autoCorrect={false} />
      <Text style={[type.caption, { marginTop: space.xs }]}>Tap the star on a tool to add it to Home's quick tools.</Text>
      {groups.map((g) => (
        <View key={g.title} style={{ marginTop: space.lg }}>
          <Text style={[type.caption, { color: palette.gold, fontSize: 14, marginBottom: space.sm }]}>{g.title}</Text>
          <View style={st.grid}>
            {g.tools.map((t) => (
              <View key={t.label} style={[st.cell, cols > 2 ? { width: `${100 / cols - 1.5}%` as never } : null]}>
                <Pressable onPress={() => { haptic(); router.push(t.href); }} accessibilityRole="button" accessibilityLabel={`${t.label}. ${t.sub}`} style={({ pressed }) => [st.tile, pressed && { opacity: 0.75 }]}>
                  <t.icon size={22} color={palette.cyan} />
                  <Text style={[type.body, { fontWeight: '600', marginTop: space.sm, paddingRight: 20 }]}>{t.label}</Text>
                  <Text style={type.caption}>{t.sub}</Text>
                </Pressable>
                <Pressable hitSlop={10} style={st.star} accessibilityRole="button" accessibilityLabel={favs.includes(t.label) ? `Remove ${t.label} from favourites` : `Add ${t.label} to favourites`} onPress={() => { haptic(); toggleFav(t.label); }}>
                  <Star size={18} color={favs.includes(t.label) ? palette.gold : palette.textMuted} fill={favs.includes(t.label) ? palette.gold : 'transparent'} />
                </Pressable>
              </View>
            ))}
          </View>
        </View>
      ))}
      {!groups.length ? <Text style={[type.bodySecondary, { marginTop: space.lg }]}>No tool matches “{q}”.</Text> : null}
    </Screen>
  );
}

const st = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  cell: { width: '48.5%', flexGrow: 1 },
  star: { position: 'absolute', top: space.md, right: space.md },
  tile: { flex: 1, backgroundColor: palette.surface, borderWidth: 1, borderColor: palette.border, borderRadius: radius.lg, padding: space.md, gap: 2 },
});
