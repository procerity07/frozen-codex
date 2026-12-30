import { Text, View } from 'react-native';
import { router, type Href } from 'expo-router';
import { eventCurrencies } from '@/data/seed';
import { SCORE_ITEMS } from '@/lib/itemScoring';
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
  if (f) { const r = f[1]!.replace(/^from\s+/i, '').replace(/\.$/, ''); from = r[0]!.toUpperCase() + r.slice(1); what = what.slice(0, f.index); }
  return { name: m[1]!.trim(), hint: m[2]?.trim(), what: what.trim().replace(/\.$/, ''), from };
}

/** Expiry and scoring facts for an item, only where the app's data names it. Unknown expiry stays unknown. */
function facts(name: string) {
  const n = name.toLowerCase();
  const cur = eventCurrencies.find((c) => c.name.toLowerCase() === n);
  const score = SCORE_ITEMS.find((i) => i.match.test(name));
  return { cur, score };
}

export function ItemGuide({ bare, query = '' }: { bare?: boolean; query?: string }) {
  const g = guides.find((x) => x.id === 'bag-items');
  if (!g) return null;
  const q = query.trim().toLowerCase();
  const sections = g.sections.map((sec) => ({ ...sec, points: sec.points.filter((p) => !q || p.toLowerCase().includes(q)) })).filter((sec) => sec.points.length);
  const Wrap = bare ? View : Screen;
  return (
    <Wrap {...(bare ? {} : { scrollTop: true })}>
      <Text style={[type.caption, { marginBottom: space.sm }]}>{g.summary}</Text>
      {q && !sections.length ? <Text style={type.bodySecondary}>No item matches “{query}”.</Text> : null}
      {sections.map((sec, si) => (
        <CollapsibleSection key={sec.heading} title={sec.heading} initiallyOpen={si === 0 || !!q}>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
            {sec.points.map((p) => {
              const it = parseItem(p);
              return (
                <View key={p} style={{ flexGrow: 1, flexBasis: 160, minWidth: 0, backgroundColor: palette.surface, borderRadius: radius.md, borderWidth: 1, borderColor: palette.border, padding: space.sm }}>
                  <Text style={[type.body, { color: palette.gold, fontWeight: '700' }]}>{it.name || 'Special Note'}</Text>
                  <Text style={[type.body, { marginTop: 2 }]}>{it.what[0]?.toUpperCase()}{it.what.slice(1)}</Text>
                  {(() => { const f = it.name ? facts(it.name) : { cur: undefined, score: undefined }; return (<>
                    {f.cur ? <Text style={[type.caption, { marginTop: 4, color: f.cur.expires ? palette.warning : palette.success }]}>{f.cur.expires ? 'Disappears when its event ends' : 'Kept after its event ends'}</Text> : null}
                    {f.score ? <Text style={[type.caption, { marginTop: 4, color: palette.cyan }]} onPress={() => router.setParams({ view: 'scoring', item: f.score!.id } as never)} accessibilityRole="link">Where it scores ›</Text> : null}
                  </>); })()}
                  {it.from ? <View style={{ alignSelf: 'flex-start', maxWidth: '100%', marginTop: 6, paddingHorizontal: 8, paddingVertical: 4, borderRadius: radius.sm, backgroundColor: 'rgba(56,189,248,0.12)' }}><Text style={[type.caption, { color: palette.cyan }]}>From: {it.from}</Text></View> : null}
                </View>
              );
            })}
          </View>
        </CollapsibleSection>
      ))}
    </Wrap>
  );
}
