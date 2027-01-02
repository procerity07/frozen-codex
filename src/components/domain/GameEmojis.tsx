import { useEffect, useState } from 'react';
import { AccessibilityInfo, Pressable, Text, View } from 'react-native';
import { palette, space, type } from '@/theme';
import { Button, Chip, Field, haptic } from '@/components/ui';
import { ANIMATIONS, GAME_EMOJIS, LAST_EMOJI, MAX_SPEED, readSprite, spriteTag, type Sprite } from '@/lib/gameEmojis';

/** An emoji, or an animation flipping through its emojis. All of them follow the clock, so equal ones move together as in the game. Stands still when the device asks for less motion. */
export function SpriteText({ from, to, fps }: Sprite) {
  const [step, setStep] = useState(0);
  const [still, setStill] = useState(false);
  const count = to - from + 1;
  useEffect(() => {
    let live = true;
    AccessibilityInfo.isReduceMotionEnabled().then((r) => { if (live) setStill(r); }).catch(() => undefined);
    return () => { live = false; };
  }, []);
  useEffect(() => {
    if (still || count < 2) return;
    const each = 1000 / Math.min(fps, MAX_SPEED);
    let t: ReturnType<typeof setTimeout>;
    const tick = () => { setStep(Math.floor(Date.now() / each)); t = setTimeout(tick, each - (Date.now() % each) + 2); };
    tick();
    return () => clearTimeout(t);
  }, [still, count, fps]);
  return <Text noTranslate>{GAME_EMOJIS[from + (step % count)]}</Text>;
}

/** Splits text into plain pieces and sprite codes, drawing the codes as emojis. */
export function WithSprites({ text }: { text: string }) {
  return (
    <>
      {text.split(/(<sprite[^<>\n]*>)/gi).map((part, i) => {
        const sprite = i % 2 ? readSprite(part) : null;
        return sprite ? <SpriteText key={`${i}:${part}`} {...sprite} /> : part;
      })}
    </>
  );
}

const wrap = { flexDirection: 'row', flexWrap: 'wrap', gap: space.xs } as const;
const number = (v: string) => (/^\d+$/.test(v) ? Number(v) : NaN);

/** Pick a game emoji, a ready-made animation, or build an animation from two numbers and a speed. */
export function EmojiPicker({ onInsert }: { onInsert: (tag: string) => void }) {
  const [own, setOwn] = useState({ from: '74', to: '75', fps: '5' });
  const [from, to, fps] = [number(own.from), number(own.to), number(own.fps)];
  const problem = !(from <= LAST_EMOJI && to <= LAST_EMOJI) ? `Use emoji numbers from 0 to ${LAST_EMOJI}.`
    : from >= to ? 'The last number must be higher than the first.'
    : !(fps >= 1 && fps <= MAX_SPEED) ? `Use a speed from 1 to ${MAX_SPEED}.` : '';
  return (
    <View style={{ gap: space.sm, minWidth: 0 }}>
      <Text style={type.heading}>Animations</Text>
      <Text style={type.body}>Animations work in chat and alliance bulletins. They do not work in alliance mail.</Text>
      <View style={wrap}>
        {ANIMATIONS.map(([name, s]) => (
          <Chip key={name} label={name} leading={<Text style={{ fontSize: 16 }}><SpriteText {...s} /></Text>} onPress={() => onInsert(spriteTag(s))} />
        ))}
      </View>
      <Text style={type.heading}>Make your own</Text>
      <Text style={type.caption}>It plays every emoji from the first number to the last. Speed is emojis per second.</Text>
      <View style={{ flexDirection: 'row', gap: space.sm }}>
        <Field label="First" keyboardType="number-pad" maxLength={2} value={own.from} onChangeText={(v) => setOwn({ ...own, from: v })} />
        <Field label="Last" keyboardType="number-pad" maxLength={2} value={own.to} onChangeText={(v) => setOwn({ ...own, to: v })} />
        <Field label="Speed" keyboardType="number-pad" maxLength={2} value={own.fps} onChangeText={(v) => setOwn({ ...own, fps: v })} />
      </View>
      {problem ? <Text accessibilityLiveRegion="polite" style={type.body}>{problem}</Text> : (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
          <Text style={{ fontSize: 28 }}><SpriteText key={`${from}-${to}`} from={from} to={to} fps={fps} /></Text>
          <Button compact variant="secondary" label="Add animation" onPress={() => onInsert(spriteTag({ from, to, fps }))} />
        </View>
      )}
      <Text style={type.heading}>Game emojis</Text>
      <View style={wrap}>
        {GAME_EMOJIS.map((e, i) => (
          <Pressable
            key={i}
            accessibilityRole="button"
            accessibilityLabel={`Add emoji ${i} ${e}`}
            onPress={() => { haptic(); onInsert(spriteTag({ from: i, to: i, fps: 0 })); }}
            style={({ pressed }) => [{ width: 44, height: 50, alignItems: 'center', justifyContent: 'center', borderRadius: 8, backgroundColor: palette.bg }, pressed && { opacity: 0.7 }]}
          >
            <Text noTranslate style={{ fontSize: 22, lineHeight: 28 }}>{e}</Text>
            <Text noTranslate style={{ fontSize: 11, lineHeight: 14, color: palette.textSecondary }}>{i}</Text>
          </Pressable>
        ))}
      </View>
      <Text style={type.caption}>
        Mail, Discord and Plain get a normal emoji instead. Single game emojis aren&apos;t tested yet.
      </Text>
    </View>
  );
}
