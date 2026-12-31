import { useEffect, useRef, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Alert, Text, View, TextInput, Pressable } from 'react-native';
import { Smartphone, Trash2 } from 'lucide-react-native';
import * as Clipboard from 'expo-clipboard';
import { palette, space, type } from '@/theme';
import { Button, Chip, Field, Card, IconButton, hapticSuccess } from '@/components/ui';
import { useDesktop } from '@/lib/layout';
import { EmojiPicker, WithSprites } from './GameEmojis';
import { ReceivedCard, SendToPhone, useReceivedMail } from './MailToPhone';
import type { MailLink } from '@/lib/mailLink';
import { useAppStore } from '@/store/useAppStore';
import { mailTemplates } from '@/lib/mailTemplates';
import {
  absorbTags,
  blank,
  edit,
  encode,
  fillFields,
  gameLength,
  hex,
  INVISIBLE,
  hasMassMention,
  parseMessage,
  plainEmojis,
  runs,
  splitMessage,
  type Destination,
  type Draft,
  type Ink,
} from '@/lib/messageDesigner';

const row = { flexDirection: 'row', flexWrap: 'wrap', gap: space.xs } as const;
const stack = { gap: space.sm, minWidth: 0 };
const colors = ['#2ECC71', '#E74C3C', '#F1C40F', '#3498DB', '#9B59B6', '#FFFFFF', '#FFB8B8', '#1AFFF6'];
const presets = [
  ['Welcome', 'Welcome to {ALLIANCE}!\n\nJoin us at {COORDINATES}.\nQuestions? Contact {LEADER}.'],
  ['Event reminder', '{EVENT}\n\nMeet at {TIME} UTC.\nRally point • {COORDINATES}'],
  ['Alliance rules', 'Alliance rules\n\nNAP • {ALLIES}\n• {RULE}\n\nContact {LEADER} for help.'],
  [
    'Hive relocation',
    'Hive relocation\n\nMove to {COORDINATES} by {TIME} UTC.\nCheck your assigned position before teleporting.',
  ],
  ['Maintenance', 'Maintenance\n\nStarts at {TIME} UTC.\n{INSTRUCTIONS}'],
] as const;

const SELECT_FIRST = 'Select text in the message first.';

export function MailGen() {
  const profile = useAppStore((s) => s.activeProfile);
  return <Designer key={profile} draftKey={`frozen-codex-message-draft:${profile}`} />;
}

function Designer({ draftKey }: { draftKey: string }) {
  const desktop = useDesktop();
  const saved = useAppStore((s) => s.mailDesigns);
  const [tab, setTab] = useState('Create');
  const [dest, setDest] = useState<Destination>('Mail');
  const [d, setDraft] = useState(blank);
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [notice, tell] = useState('');
  const [status, setStatus] = useState('');
  const [limits, setLimits] = useState<Partial<Record<Destination, string>>>({});
  const [values, setValues] = useState<Record<string, string>>({});
  const [custom, setCustom] = useState('');
  const [emojis, setEmojis] = useState(false);
  const [spacedPick, setSpacedPick] = useState<Partial<Record<Destination, boolean>>>({});
  const [inputs, setInputs] = useState({ tag: '', time: '', target: '', extra: '' });
  const received = useReceivedMail();
  const [sending, setSending] = useState<MailLink | null>(null);
  const selection = useRef({ start: 0, end: 0 });
  const forwardDelete = useRef(false);
  const past = useRef<Draft[]>([]),
    future = useRef<Draft[]>([]);
  const input = useRef<React.ComponentRef<typeof TextInput>>(null);
  // Web: iPhone Safari drops the highlight when a style button is tapped. The last highlighted words are kept until
  // the message box is touched or typed in again, so the style still lands on them.
  const kept = useRef<{ start: number; end: number; text: string } | null>(null);
  useEffect(() => {
    if (typeof HTMLTextAreaElement === 'undefined') return;
    const watch = (e: Event) => {
      const el = input.current as unknown;
      if (!(el instanceof HTMLTextAreaElement)) return;
      if (e.target === el && (e.type === 'pointerdown' || e.type === 'touchstart' || e.type === 'keydown')) kept.current = null;
      else if (el.selectionStart !== el.selectionEnd) kept.current = { start: el.selectionStart, end: el.selectionEnd, text: el.value };
    };
    const events = ['selectionchange', 'select', 'pointerdown', 'touchstart', 'keydown'];
    for (const n of events) document.addEventListener(n, watch, true);
    return () => { for (const n of events) document.removeEventListener(n, watch, true); };
  }, []);
  const game = dest === 'Mail' || dest === 'Bulletin' || dest === 'Chat';
  // Chosen for each destination on its own. Mail and chat start on the spaced form (<b >), as in the players' guides; bulletins keep the plain one.
  const spaced = spacedPick[dest] ?? dest !== 'Bulletin';
  const fields = [...new Set(d.text.match(/\{[A-Z][A-Z0-9_]{0,31}\}/g) ?? [])];
  // Tags typed straight into the message are read as formatting.
  let absorbed = d;
  let tagError = '';
  try {
    absorbed = absorbTags(d);
  } catch (e) {
    tagError = (e as Error).message;
  }
  const filled = fillFields(absorbed, values);
  const render = (draft: Draft) => encode(draft, dest, spaced);
  const output = render(filled);
  const visible = plainEmojis(filled.text).length;
  const limit = Number(limits[dest] || 0);
  const invalid = game && !!tagError;
  const parts = invalid ? [] : splitMessage(filled, limit, render, gameLength);
  const stored = encode(absorbed, 'Bulletin');
  // The unfinished message is kept on this device, so a reload or closed app doesn't lose it.
  const [restored, setRestored] = useState(false);
  useEffect(() => {
    let on = true;
    AsyncStorage.getItem(draftKey).then((v) => {
      const o = v ? (JSON.parse(v) as { code?: unknown; text?: unknown; name?: unknown; values?: unknown }) : null;
      if (!on || typeof o?.code !== 'string') return;
      // Text with a tag the game doesn't know (or something like "< 100k") can't be read as formatting: keep it as typed.
      let back: Draft;
      try { back = parseMessage(o.code); } catch { const text = typeof o.text === 'string' ? o.text : o.code; back = { text, ink: Array.from({ length: text.length }, () => ({})) }; }
      setDraft((cur) => (cur.text ? cur : back));
      if (typeof o.name === 'string') setName(o.name);
      const kept = o.values && typeof o.values === 'object' ? Object.entries(o.values).filter((e): e is [string, string] => typeof e[1] === 'string') : [];
      if (kept.length) setValues((cur) => (Object.keys(cur).length ? cur : Object.fromEntries(kept)));
    }).catch(() => undefined).finally(() => { if (on) setRestored(true); });
    return () => { on = false; };
  }, [draftKey]);
  useEffect(() => {
    if (!restored) return;
    const t = setTimeout(() => { (d.text ? AsyncStorage.setItem(draftKey, JSON.stringify({ code: stored, text: d.text, name, values })) : AsyncStorage.removeItem(draftKey)).catch(() => undefined); }, 300);
    return () => clearTimeout(t);
  }, [restored, draftKey, d.text, stored, name, values]);
  function change(next: Draft) {
    past.current = [...past.current.slice(-29), d];
    future.current = [];
    setDraft(next);
    tell('');
    setStatus('');
  }
  function history(back: boolean) {
    const source = back ? past : future,
      target = back ? future : past;
    const next = source.current.pop();
    if (next) {
      target.current.push(d);
      setDraft(next);
      tell('');
      setStatus('');
    }
  }
  function load(source: string, title = '') {
    try {
      const draft = parseMessage(source);
      if (draft.text.length > 8000) throw Error('Use up to 8,000 visible characters in the editor.');
      change(draft);
      setName(title);
      setValues({});
      setTab('Create');
      selection.current = { start: 0, end: 0 };
      return true;
    } catch (e) {
      tell((e as Error).message);
      return false;
    }
  }
  function template(title: string, text: string) {
    const lines = text.replace(/^【(.+?)】/, '$1').split('\n');
    load('<b><color=#F1C40F>' + lines[0] + '</color></b>\n' + lines.slice(1).join('\n'), title);
  }
  function selected() {
    const el = input.current;
    if (typeof HTMLTextAreaElement !== 'undefined' && el instanceof HTMLTextAreaElement) {
      return { start: el.selectionStart, end: el.selectionEnd };
    }
    return selection.current;
  }
  function format(style: Ink | null) {
    let { start, end } = selected();
    if (start === end && kept.current?.text === d.text) ({ start, end } = kept.current);
    if (start === end || end > d.text.length) {
      tell(SELECT_FIRST);
      return;
    }
    const ink = d.ink.map((v, i) => (i >= start && i < end ? (style ? { ...v, ...style } : {}) : v));
    change({ ...d, ink });
  }
  function insert(s: string) {
    const range = selected();
    const a = Math.min(range.start, d.text.length);
    const b = Math.min(range.end, d.text.length);
    const text = d.text.slice(0, a) + s + d.text.slice(b);
    if (text.length > 8000) {
      tell('Editor limit reached.');
      return;
    }
    change({ text, ink: [...d.ink.slice(0, a), ...Array<Ink>(s.length).fill({}), ...d.ink.slice(b)] });
    selection.current = { start: a + s.length, end: a + s.length };
    requestAnimationFrame(() => {
      input.current?.focus();
      const el = input.current;
      if (typeof HTMLTextAreaElement !== 'undefined' && el instanceof HTMLTextAreaElement)
        el.setSelectionRange(a + s.length, a + s.length);
      else el?.setSelection?.(a + s.length, a + s.length);
    });
  }
  function save() {
    if (!name.trim() || !d.text.trim()) return tell('Give your design a name and add a message.');
    if (saved.some((x) => x.name === name.trim())) return tell('Choose a new name to save a separate version.');
    if (saved.length >= 50 || stored.length > 16000)
      return tell('Storage limit of 50 designs or 16,000 encoded characters per design reached.');
    if (tagError) return tell(tagError);
    useAppStore.setState({ mailDesigns: [...saved, { name: name.trim(), code: stored }] });
    tell('Saved in My Designs.');
  }
  function remove(item: (typeof saved)[number]) {
    Alert.alert(`Delete ${item.name}?`, 'This saved design is removed from this profile.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => useAppStore.setState({ mailDesigns: useAppStore.getState().mailDesigns.filter((x, i, l) => i !== l.findIndex((y) => y.name === item.name && y.code === item.code)) }) },
    ]);
  }
  async function copy(text: string, label: string) {
    try {
      await Clipboard.setStringAsync(text);
      hapticSuccess();
      setStatus(label + ' copied.');
      return true;
    } catch {
      setStatus('Clipboard unavailable. Select and copy the output manually.');
      return false;
    }
  }
  const show = (draft: Draft, to: Destination) => {
  const game = to !== 'Discord' && to !== 'Plain';
  return (
    <Text
      noTranslate
      selectable
      style={[type.body, { backgroundColor: palette.bg, padding: 12, borderRadius: 10, minHeight: 96 }]}
    >
      {!draft.text
        ? 'Your preview will appear here.'
        : runs(draft).map(({ text, ink }, i) => (
            <Text
              key={i}
              noTranslate
              style={{
                // Headings are green (h1), blue (h2) or orange (h3) in the game unless coloured.
                opacity: game && ink.color === INVISIBLE ? 0.3 : 1,
                color: game ? ((ink.color === INVISIBLE ? palette.text : ink.color) ?? (ink.heading ? (ink.size === 'h1' ? '#2ECC71' : ink.size === 'h2' ? '#3498DB' : '#E67E22') : palette.text)) : palette.text,
                fontWeight: (game || to === 'Discord') && (ink.bold || ink.heading) ? 'bold' : 'normal',
                fontStyle: game && ink.italic ? 'italic' : 'normal',
                textDecorationLine: game && ink.underline ? 'underline' : 'none',
                fontSize: game && ink.heading ? (ink.size === 'h1' ? 24 : ink.size === 'h2' ? 21 : 19) : game && (ink.sub || ink.sup) ? 11 : 14,
                lineHeight: game && ink.heading ? (ink.size === 'h1' ? 32 : ink.size === 'h2' ? 28 : 26) : 21,
              }}
            >
              {game && to !== 'Mail' ? <WithSprites text={text} /> : plainEmojis(text)}
            </Text>
          ))}
    </Text>
  );
  };
  const preview = show(filled, dest);
  return (
    <View style={stack}>
      {received.mail ? (
        <ReceivedCard
          key={received.mail.code}
          mail={received.mail}
          preview={show(received.mail.draft, received.mail.dest)}
          onCopy={(text) => copy(text, 'Message')}
          onEdit={() => {
            const m = received.mail!;
            if (!load(m.code, m.name)) return;
            setDest(m.dest);
            setSpacedPick({ ...spacedPick, [m.dest]: m.spaced });
            setLimits({ ...limits, [m.dest]: m.limit ? String(m.limit) : '' });
            received.done();
            if (d.text) tell('Your earlier message was replaced. Undo brings it back.');
          }}
          onClose={received.done}
        />
      ) : received.broken ? (
        <Card style={stack}>
          <Text style={type.body}>This link is damaged or was cut short. Copy the whole link again.</Text>
          <Button compact variant="secondary" label="Close" onPress={received.done} />
        </Card>
      ) : null}
      <SendToPhone mail={sending} onClose={() => setSending(null)} />
      <View style={row}>
        {['Create', 'Templates', 'My Designs', 'Guide'].map((t) => (
          <Chip
            key={t}
            label={t}
            active={tab === t}
            onPress={() => {
              setTab(t);
              tell('');
            }}
          />
        ))}
      </View>
      {tab === 'Templates' ? (
        <Card style={stack}>
          <Text style={type.heading}>Start with a template</Text>
          <Text style={type.caption}>
            Opening a template replaces the editor text. Undo restores it. Check event details before sending.
          </Text>
          <View style={row}>
            {presets.map(([title, text]) => (
              <Chip key={title} label={title} onPress={() => template(title, text)} />
            ))}
          </View>
          <Text style={type.heading}>Event orders</Text>
          {(['tag', 'time', 'target', 'extra'] as const).map((k, i) => (
            <Field
              key={k}
              label={['Alliance tag', 'Time', 'Target / detail', 'Extra note'][i]}
              value={inputs[k]}
              maxLength={500}
              onChangeText={(v) => setInputs({ ...inputs, [k]: v })}
            />
          ))}
          {mailTemplates.map((t) => (
            <Button
              key={t.id}
              variant="secondary"
              label={t.title}
              onPress={() => template(t.title, t.build(inputs, 'mail'))}
            />
          ))}
        </Card>
      ) : tab === 'My Designs' ? (
        <Card style={stack}>
          <Text style={type.heading}>Saved in this profile · {saved.length}/50</Text>
          {!saved.length ? <Text style={type.body}>Save a message from Create to reuse it here.</Text> : null}
          {saved.map((item, i) => (
            <View key={i} style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
              <View style={{ flex: 1, minWidth: 0 }}><Button variant="secondary" label={item.name} onPress={() => load(item.code, item.name)} /></View>
              <IconButton icon={Trash2} label={`Delete ${item.name}`} onPress={() => remove(item)} />
            </View>
          ))}
          <Text style={type.caption}>Open a design and change its name to save a new version.</Text>
        </Card>
      ) : tab === 'Guide' ? (
        <Card style={stack}>
          <Text style={type.heading}>Formatting guide</Text>
          <Text noTranslate style={type.body}>
            Thank you, <Text noTranslate style={{ color: palette.gold }}>༺BlackDove༻</Text>, for providing the formatting
            information and helping us put this guide together!
          </Text>
          <Text style={type.body}>
            Select the words to style in Create, then pick a colour or a style. Clear style removes formatting
            from the selection. You can also type these tags straight into the message. Mail and chat are copied
            with {'<b >'} and bulletins with {'<b>'}: if bold doesn't show in the game, tap the other form above the preview.
            Italic and underline always have the space. The preview is an approximation.
          </Text>
          <Text noTranslate style={type.body}>
            {
              '<b >Bold</b >   <i >Italic</i >   <u >Underline</u >\n<style h1>Biggest</style>  <style h2>Big</style>  <style h3>Heading</style>\n<color=#2ECC71>Green</color>  or  <color #2ECC71>Green</color>\n<rotate=20>Tilted</rotate>   <sub>low</sub>   <sup>high</sup>\n<br> Line break (bulletin and notice only)\n<color #0000>Invisible</color>\n<sprite=5> Game emoji   <sprite anim=74,75,5> Animated emoji'
            }
          </Text>
          <Text style={type.body}>
            Based on PnC Alliance Bulletins &amp; Mail Examples. Support by destination and game limits are unverified.
            Chat keeps the formatting (seen in the game). Discord uses bold for headings and drops colours.
          </Text>
          <Text style={type.body}>
            Type {'{TIME}'} or your own uppercase field in braces. Save the template once and fill the fields each time
            you use it. Copy the game output to share a filled message.
          </Text>
        </Card>
      ) : (
        <View style={{ flexDirection: desktop ? 'row' : 'column', gap: space.md, alignItems: 'stretch' }}>
          <View style={[stack, desktop && { flex: 1 }]}>
            <Card style={stack} accent={palette.gold}>
              <Text style={type.heading}>Write your message</Text>
              <Text style={type.caption}>Select words, then apply a style or colour below.</Text>
              <TextInput
                ref={input}
                accessibilityLabel="Message"
                multiline
                maxLength={8000}
                placeholder="Write an announcement…"
                placeholderTextColor={palette.textSecondary}
                value={d.text}
                onSelectionChange={(e) => {
                  selection.current = e.nativeEvent.selection;
                }}
                onKeyPress={(e) => {
                  forwardDelete.current = e.nativeEvent.key === 'Delete';
                }}
                onChangeText={(v) => {
                  const el = input.current;
                  let range = selection.current;
                  // Web supplies the post-edit caret even when selection events arrive late.
                  if (
                    typeof HTMLTextAreaElement !== 'undefined' &&
                    el instanceof HTMLTextAreaElement &&
                    v.length < d.text.length &&
                    range.start === range.end
                  ) {
                    range = { start: el.selectionStart, end: el.selectionStart + d.text.length - v.length };
                  }
                  change(edit(d, v, range, forwardDelete.current));
                  forwardDelete.current = false;
                }}
                style={[
                  type.body,
                  {
                    backgroundColor: palette.bg,
                    padding: 12,
                    borderRadius: 10,
                    minHeight: 150,
                    textAlignVertical: 'top',
                  },
                ]}
              />
              {!desktop && (filled.ink.some((i) => Object.keys(i).length) || plainEmojis(filled.text) !== filled.text) ? preview : null}
              {notice === SELECT_FIRST ? <Text accessibilityLiveRegion="polite" style={type.body}>{notice}</Text> : null}
              <View style={row}>
                <Chip label="Bold" onPress={() => format({ bold: true })} />
                <Chip label="Italic" onPress={() => format({ italic: true })} />
                <Chip label="Underline" onPress={() => format({ underline: true })} />
                <Chip label="Heading" onPress={() => format({ heading: true, size: undefined })} />
                <Chip label="Big heading" onPress={() => format({ heading: true, size: 'h2' })} />
                <Chip label="Biggest heading" onPress={() => format({ heading: true, size: 'h1' })} />
                <Chip label="Clear style" onPress={() => format(null)} />
                <Chip label="Undo" onPress={() => history(true)} />
                <Chip label="Redo" onPress={() => history(false)} />
              </View>
              <View style={row}>
                {colors.map((color) => (
                  <Pressable
                    key={color}
                    accessibilityRole="button"
                    accessibilityLabel={'Apply ' + color}
                    onPress={() => format({ color })}
                    style={{ padding: 7 }}
                  >
                    <View style={{ backgroundColor: color, width: 26, height: 26, borderRadius: 13 }} />
                  </Pressable>
                ))}
              </View>
              <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
                <Field
                  accessibilityLabel="Custom colour"
                  value={custom}
                  placeholder="#12AB34"
                  maxLength={7}
                  onChangeText={setCustom}
                />
                <Button
                  compact
                  variant="secondary"
                  label="Apply HEX"
                  disabled={!hex.test(custom)}
                  onPress={() => format({ color: custom })}
                />
                <Button compact variant="secondary" label="Invisible" onPress={() => format({ color: INVISIBLE })} />
              </View>
              <View style={row}>
                {['• ', '1. ', '⚔', '★', '◆', '\n─────\n', '{TIME}', '{EVENT}'].map((s) => (
                  <Chip key={s} label={s.trim()} onPress={() => insert(s)} />
                ))}
                <Chip label="Emojis and animations" active={emojis} onPress={() => setEmojis(!emojis)} />
              </View>
              {emojis ? <EmojiPicker onInsert={insert} /> : null}
              {fields.map((k) => (
                <Field
                  key={k}
                  label={k}
                  maxLength={100}
                  value={values[k] ?? ''}
                  onChangeText={(v) => {
                    setValues({ ...values, [k]: v });
                    setStatus('');
                  }}
                />
              ))}
              <Field
                accessibilityLabel="Design name"
                label="Design name"
                value={name}
                onChangeText={setName}
                maxLength={60}
              />
              <Button label="Save as new design" variant="secondary" onPress={save} />
              {notice && notice !== SELECT_FIRST ? (
                <Text accessibilityLiveRegion="polite" style={type.body}>
                  {notice}
                </Text>
              ) : null}
            </Card>
            <Card style={stack}>
              <Field
                label="Import game code"
                style={{ height: 88, textAlignVertical: 'top' }}
                multiline
                maxLength={16000}
                placeholder="Paste formatted mail or bulletin"
                value={code}
                onChangeText={setCode}
              />
              <Button label="Load into editor" disabled={!code.trim()} variant="secondary" onPress={() => load(code)} />
            </Card>
          </View>
          <View style={[stack, desktop && { flex: 1 }]}>
            <Card style={stack} accent={palette.cyan}>
              <Text style={type.heading}>Preview</Text>
              <View style={row}>
                {(['Mail', 'Bulletin', 'Chat', 'Discord', 'Plain'] as const).map((t) => (
                  <Chip
                    key={t}
                    label={t}
                    active={dest === t}
                    onPress={() => {
                      setDest(t);
                      setStatus('');
                    }}
                  />
                ))}
              </View>
              {game ? (
                <View style={row}>
                  {['<color=#…> <b>', '<color #…> <b >'].map((s, i) => (
                    <Chip
                      key={s}
                      label={s}
                      active={spaced === !!i}
                      onPress={() => {
                        setSpacedPick({ ...spacedPick, [dest]: !!i });
                        setStatus('');
                      }}
                    />
                  ))}
                </View>
              ) : null}
              {preview}
              <Text style={type.caption}>
                {visible} visible · {output.length} encoded · {output.length - visible} formatting
                units
                {gameLength(output) !== output.length ? ' · ' + gameLength(output) + ' as the game counts (Russian letters count 2)' : ''}
              </Text>
              <Text style={type.caption}>
                Estimated UTF-16 counts. Game limits and formatting are unverified.
                {game && filled.ink.some((i) => i.color === INVISIBLE) ? ' Faded text is invisible in the game.' : ''}
                {dest === 'Mail' && plainEmojis(filled.text) !== filled.text ? ' Animations don\'t work in mail, so it gets normal emojis.' : ''}
              </Text>
              <Field
                label="Optional limit per message"
                keyboardType="number-pad"
                maxLength={5}
                value={limits[dest] ?? ''}
                placeholder="Leave empty for no splitting"
                onChangeText={(v) => {
                  setLimits({ ...limits, [dest]: v.replace(/\D/g, '') });
                  setStatus('');
                }}
              />
              {fields.some((k) => !values[k]) ? (
                <Text style={type.caption}>Unfilled fields will appear in the copied text.</Text>
              ) : null}
              {invalid ? (
                <Text style={type.body}>{tagError}</Text>
              ) : !parts.length ? (
                <Text style={type.body}>
                  Increase the limit to fit a full character and its formatting within 100 parts.
                </Text>
              ) : null}
              {status ? (
                <Text accessibilityLiveRegion="polite" style={type.body}>
                  {status}
                </Text>
              ) : null}
              {parts.slice(0, 100).map((part, i) => (
                <View key={i} style={stack}>
                  {dest === 'Discord' && hasMassMention(part) ? (
                    <Text accessibilityRole="alert" noTranslate style={{ ...type.body, color: palette.warning }}>
                      This message contains @everyone or @here. Sending it in Discord may notify many people.
                    </Text>
                  ) : null}
                  <Button
                    variant="gold"
                    disabled={!part.trim()}
                    label={
                      parts.length === 1
                        ? 'Copy for ' + dest
                        : 'Copy part ' + (i + 1) + ' of ' + parts.length + ' · ' + part.length
                    }
                    onPress={() => copy(part, parts.length === 1 ? dest : 'Part ' + (i + 1))}
                  />
                  {i === 0 && filled.text.trim() ? (
                    <Button variant="secondary" icon={Smartphone} label="Send to phone" onPress={() => setSending({ code: encode(filled, 'Bulletin'), dest, spaced, limit, name: name.trim() })} />
                  ) : null}
                  <Text noTranslate selectable style={type.caption}>
                    {part}
                  </Text>
                </View>
              ))}
            </Card>
          </View>
        </View>
      )}
      {tab !== 'Create' && notice ? <Text style={type.body}>{notice}</Text> : null}
    </View>
  );
}
