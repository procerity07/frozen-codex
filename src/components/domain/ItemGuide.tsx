import { Text, View } from 'react-native';
import { guides } from '@/data/seed';
import { palette, radius, space, type } from '@/theme';
import { CollapsibleSection, Screen } from '@/components/ui';

/** "Name (icon hint): what it does. From X." → parts for an item card. */
function parseItem(p: string): { name: string; hint?: string; what: string; from?: string } {
  const t = p.trim().replace(/\.$/, '');
  const m = /^([^:]{2,60}?)(?:\s*\(([^)]*)\))?:\s*(.*)$/.exec(t);
  if (!m || /^note$/i.test(m[1]!)) return { name: '', what: m ? m[3]! : t };
  let what = m[3]!;
  let from: string | undefined;
  const f = /(?:\.\s*|\s·\s)From\s+(.+)$/i.exec(what) ?? /\s·\s(Mesdi Portal.+)$/i.exec(what);
  if (f) { from = f[1]!.replace(/^from\s+/i, ''); what = what.slice(0, f.index); }
  return { name: m[1]!.trim(), hint: m[2]?.trim(), what: what.trim().replace(/\.$/, ''), from };
}

export function ItemGuide() {
  const g = guides.find((x) => x.id === 'bag-items');
  if (!g) return null;
  return (
    <Screen scrollTop>
      <Text style={[type.caption, { marginBottom: space.sm }]}>{g.summary}</Text>
      {g.sections.map((sec, si) => (
        <CollapsibleSection key={sec.heading} title={sec.heading} initiallyOpen={si === 0}>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
            {sec.points.map((p) => {
              const it = parseItem(p);
              return (
                <View key={p} style={{ flexGrow: 1, flexBasis: 160, minWidth: 0, backgroundColor: palette.surface, borderRadius: radius.md, borderWidth: 1, borderColor: palette.border, padding: space.sm }}>
                  {it.name ? <Text style={[type.body, { color: palette.gold, fontWeight: '700' }]}>{it.name}</Text> : null}
                  {it.hint ? <Text style={[type.caption, { color: palette.textMuted }]}>{it.hint}</Text> : null}
                  <Text style={[type.body, { marginTop: it.name ? 2 : 0 }]}>{it.what[0]?.toUpperCase()}{it.what.slice(1)}</Text>
                  {it.from ? <View style={{ alignSelf: 'flex-start', marginTop: 6, paddingHorizontal: 8, paddingVertical: 2, borderRadius: 999, backgroundColor: 'rgba(56,189,248,0.12)' }}><Text style={[type.caption, { color: palette.cyan }]}>From: {it.from}</Text></View> : null}
                </View>
              );
            })}
          </View>
        </CollapsibleSection>
      ))}
    </Screen>
  );
}
