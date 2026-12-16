import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Check, Mail } from 'lucide-react-native';
import { palette, radius, space, type } from '@/theme';
import { Field } from '@/components/ui';
import { SendInfo } from '@/components/domain/SendInfo';
import { catalogue } from '@/lib/library';
import { Ornament, ShelfTitle } from './Cards';

/** The publishing promise, shown on Contribute and from the Authors page. Text as agreed; do not shorten. */
export function CommunityPromise() {
  return (
    <View style={{ marginTop: space.md, padding: space.lg, borderRadius: radius.lg, borderWidth: 1, borderColor: palette.goldLine, backgroundColor: palette.surface }}>
      <Text accessibilityRole="header" style={[type.heading, { color: palette.gold, letterSpacing: 1 }]}>OUR COMMITMENT TO COMMUNITY AUTHORS</Text>
      <Ornament />
      {[
        'Frozen Codex exists to preserve, celebrate and share the knowledge of the Puzzles & Chaos community.',
        'Every community guide remains the work of its original author.',
        'We preserve individual guides, their distinct perspectives and their original attribution. We will never combine separate authors’ work, rewrite their advice or present their contributions as our own without permission.',
        'Authors may request corrections, updates, changes to their attribution or removal of their work at any time.',
        'Different strategies are welcomed. Different perspectives are respected.',
      ].map((p) => <Text key={p} style={[type.body, { lineHeight: 22, marginBottom: space.sm }]}>{p}</Text>)}
      <Text style={[type.heading, { color: palette.gold, textAlign: 'center', marginTop: space.sm }]}>Your knowledge. Your voice. Your credit.</Text>
    </View>
  );
}

type Kind = 'new' | 'own' | 'update' | 'correction' | 'removal' | 'profile' | 'art' | 'translation';
const KINDS: { id: Kind; label: string; help: string }[] = [
  { id: 'new', label: 'Submit an original guide', help: 'A guide you wrote. Send a link to the document (Google Docs or similar) or screenshots.' },
  { id: 'own', label: 'Submit an existing guide you own', help: 'A guide you already published elsewhere. Say where it was published so it can be credited the same way.' },
  { id: 'update', label: 'Update my published guide', help: 'Send the new version or a link. Your bookmarks and readers’ progress are kept; the guide is marked as updated.' },
  { id: 'correction', label: 'Request a correction', help: 'Point out a mistake in how a guide is shown here. The author’s own advice is never changed without them.' },
  { id: 'removal', label: 'Request removal of my content', help: 'Say which guide(s). Removal requests from authors are always honoured.' },
  { id: 'profile', label: 'Update my author profile', help: 'Name, kingdom, alliance, Discord, a short bio or a support link. Only what you send is shown.' },
  { id: 'art', label: 'Provide screenshots or illustrations', help: 'Original artwork or screenshots for your guide or cover. Crop out names you do not want shown.' },
  { id: 'translation', label: 'Offer translation permission', help: 'Say which languages you are happy for your guide to be translated into, and how translators should credit you.' },
];

/**
 * How to publish in the library. Uses the app's existing send function (the same one as Build the Codex):
 * your message and any screenshots go to the Frozen Codex team's private review channel. Nothing is published
 * automatically; every guide is checked by hand and credited as the author asks.
 */
export function Contribute() {
  const c = catalogue();
  const [kind, setKind] = useState<Kind>('new');
  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [kingdom, setKingdom] = useState('');
  const [discord, setDiscord] = useState('');
  const [topic, setTopic] = useState('');
  const [link, setLink] = useState('');
  const [support, setSupport] = useState('');
  const [credit, setCredit] = useState('');
  const [own, setOwn] = useState(false);
  const [publish, setPublish] = useState(false);
  const [translate, setTranslate] = useState(false);
  const k = KINDS.find((x) => x.id === kind)!;
  const needsPermission = kind === 'new' || kind === 'own' || kind === 'update' || kind === 'art';
  const ready = !!author.trim() && (!needsPermission || (own && publish));
  const prefix = [
    `[Codex Library] ${k.label}`,
    title.trim() && `Guide: ${title.trim()}`,
    author.trim() && `Author name: ${author.trim()}`,
    kingdom.trim() && `Kingdom / alliance: ${kingdom.trim()}`,
    discord.trim() && `Discord: ${discord.trim()}`,
    topic.trim() && `Topic: ${topic.trim()}`,
    link.trim() && `Link: ${link.trim()}`,
    support.trim() && `Support link: ${support.trim()}`,
    credit.trim() && `Credit as: ${credit.trim()}`,
    needsPermission ? `Permission: ${own ? 'is the author or has the author’s permission' : 'NOT confirmed'}; publish ${publish ? 'yes' : 'no'}; translation ${translate ? 'yes' : 'no'}` : '',
  ].filter(Boolean).join('\n');
  const toggle = (on: boolean, set: (v: boolean) => void, label: string) => (
    <Pressable onPress={() => set(!on)} accessibilityRole="checkbox" accessibilityState={{ checked: on }} style={{ flexDirection: 'row', alignItems: 'flex-start', gap: space.sm, paddingVertical: 6 }}>
      <View style={{ width: 20, height: 20, borderRadius: 4, borderWidth: 1.5, borderColor: on ? palette.gold : palette.textMuted, backgroundColor: on ? palette.gold : 'transparent', alignItems: 'center', justifyContent: 'center', marginTop: 1 }}>{on ? <Check size={14} color={palette.bg} /> : null}</View>
      <Text style={[type.body, { flex: 1 }]}>{label}</Text>
    </Pressable>
  );
  return (
    <View>
      <Text accessibilityRole="header" style={[type.display, { color: palette.gold }]}>Write for the library</Text>
      <Text style={[type.bodySecondary, { marginTop: 4 }]}>Share your guide with every Frozen Codex player, credited to you, in your own words.</Text>
      <CommunityPromise />
      <ShelfTitle title="How publishing works" />
      {[
        'You send your guide (a link or screenshots) with how you want to be credited.',
        'The Frozen Codex team reviews it by hand. Nothing is published automatically.',
        'It is added word for word, with your pictures, tables and credit, as its own guide with its own link. It is never merged with anyone else’s guide.',
        'You can ask for updates, corrections, a different credit or removal at any time.',
      ].map((t, i) => <Text key={t} style={[type.body, { marginBottom: 6 }]}><Text style={{ color: palette.gold, fontWeight: '700' }}>{i + 1}. </Text>{t}</Text>)}
      <Text style={[type.caption, { marginTop: space.sm }]}>Currently {c.entries.filter((e) => e.community).length} community guides by {c.authors.filter((a) => a.kind === 'community').length} authors.</Text>

      <ShelfTitle title="What would you like to do?" />
      <View style={{ gap: 6 }}>
        {KINDS.map((x) => (
          <Pressable key={x.id} onPress={() => setKind(x.id)} accessibilityRole="radio" accessibilityState={{ checked: kind === x.id }}
            style={{ padding: space.sm, borderRadius: radius.md, borderWidth: 1, borderColor: kind === x.id ? palette.gold : palette.border, backgroundColor: kind === x.id ? palette.goldDim : palette.surface }}>
            <Text style={[type.body, { fontWeight: '700' }]}>{x.label}</Text>
            {kind === x.id ? <Text style={[type.caption, { marginTop: 2 }]}>{x.help}</Text> : null}
          </Pressable>
        ))}
      </View>

      <ShelfTitle title="Details" sub="Only your name is required. Everything else is optional." />
      <View style={{ gap: space.sm }}>
        <Field label="Your preferred author name *" value={author} onChangeText={setAuthor} placeholder="As you want to be credited" maxLength={60} />
        {kind !== 'profile' ? <Field label="Guide title" value={title} onChangeText={setTitle} maxLength={100} /> : null}
        <Field label="Kingdom and alliance (optional)" value={kingdom} onChangeText={setKingdom} placeholder="e.g. K302 [EGM]" maxLength={40} />
        <Field label="Discord (optional)" value={discord} onChangeText={setDiscord} maxLength={40} />
        {kind === 'new' || kind === 'own' || kind === 'update' ? <Field label="Topic (optional)" value={topic} onChangeText={setTopic} placeholder="e.g. Alliance Showdown" maxLength={60} /> : null}
        <Field label="Link to the document (optional)" value={link} onChangeText={setLink} placeholder="https://…" autoCapitalize="none" maxLength={300} />
        {kind !== 'removal' && kind !== 'correction' ? <Field label="Support link to show with your guide (optional)" value={support} onChangeText={setSupport} autoCapitalize="none" maxLength={300} /> : null}
        <Field label="How should we credit you? (optional)" value={credit} onChangeText={setCredit} placeholder="e.g. name and Discord, or name only" maxLength={120} />
      </View>
      {needsPermission ? (
        <View style={{ marginTop: space.md }}>
          {toggle(own, setOwn, 'I wrote this, or I have the author’s permission to submit it. (Submitting someone else’s work needs their permission.)')}
          {toggle(publish, setPublish, 'Frozen Codex may publish it in the app and website, credited as above.')}
          {toggle(translate, setTranslate, 'It may be shown translated (optional).')}
        </View>
      ) : null}
      <Ornament />
      <View style={{ flexDirection: 'row', gap: 6, alignItems: 'flex-start', marginBottom: space.sm }}>
        <Mail size={14} color={palette.cyan} style={{ marginTop: 2 }} />
        <Text style={[type.caption, { flex: 1 }]}>Where this goes: your details, note and any screenshots are sent to the Frozen Codex team’s private review channel (the same as “Send info” elsewhere in the app). No account is needed and nothing else about you or your profile is sent.</Text>
      </View>
      {ready ? <SendInfo page="Codex Library: contribution" prefix={prefix} /> : <Text style={[type.caption, { color: palette.warning }]}>{!author.trim() ? 'Add your author name to continue.' : 'Tick the two permission boxes to continue.'}</Text>}
    </View>
  );
}
