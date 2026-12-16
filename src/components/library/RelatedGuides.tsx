import { Pressable, Text, View } from 'react-native';
import { router, type Href } from 'expo-router';
import { BookOpenCheck, ChevronRight } from 'lucide-react-native';
import { palette, radius, space, type } from '@/theme';
import { GUIDE_HREF, SUBJECT_HREF, fairPick, guidesForEvent, guidesForTool, subjectCollections, type LibEntry } from '@/lib/library';
import type { ToolLink } from '@/types/library';

/** A small, quiet list of Codex Library guides for another screen (event page, planner…). Hidden when there are none. */
export function RelatedGuides({ eventId, tool, guideIds, title = 'Community guides', max = 4 }: { eventId?: string; tool?: ToolLink; guideIds?: string[]; title?: string; max?: number }) {
  const list: LibEntry[] = eventId ? guidesForEvent(eventId) : tool ? guidesForTool(tool) : [];
  const picked = fairPick(guideIds ? list.filter((e) => guideIds.includes(e.guide.id)) : list, max);
  if (!picked.length) return null;
  const col = eventId ? subjectCollections().find((c) => c.subject.events?.includes(eventId)) : undefined;
  return (
    <View style={{ borderWidth: 1, borderColor: palette.border, borderRadius: radius.md, padding: space.md, marginVertical: space.sm, backgroundColor: palette.surface }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 4 }}>
        <BookOpenCheck size={16} color={palette.gold} />
        <Text style={[type.heading, { color: palette.gold, flex: 1, fontSize: 14 }]}>{title}</Text>
      </View>
      {picked.map((e) => (
        <Pressable key={e.guide.id} onPress={() => router.push(GUIDE_HREF(e.guide.id) as Href)} accessibilityRole="link" style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 6 }}>
          <Text style={[type.body, { flex: 1 }]} numberOfLines={2}>{e.guide.title} <Text noTranslate style={[type.caption, { color: e.community ? palette.gold : palette.cyan }]}>· {e.author.name}</Text></Text>
          <ChevronRight size={14} color={palette.textMuted} />
        </Pressable>
      ))}
      {col && col.entries.length > picked.length ? <Text onPress={() => router.push(SUBJECT_HREF(col.subject.id) as Href)} accessibilityRole="link" style={[type.caption, { color: palette.cyan, marginTop: 2 }]}>All {col.entries.length} {col.subject.title} guides in The Codex Library</Text> : null}
    </View>
  );
}
