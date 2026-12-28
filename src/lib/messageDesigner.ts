import { graphemeSegments } from 'unicode-segmenter/grapheme';
import { GAME_EMOJIS, LAST_EMOJI, readSprite, spriteTag } from './gameEmojis';
// Community examples: https://docs.google.com/document/d/1R5sl2A5PSTj5XqoN4rvkiBw-jxPjIYyKD6xX4LaWF6g/edit
export type Ink = {
  bold?: boolean;
  italic?: boolean;
  underline?: boolean;
  /** A heading: <style h3> unless `size` says h1 or h2. */
  heading?: boolean;
  size?: 'h1' | 'h2';
  color?: string;
  rotate?: number;
  sub?: boolean;
  sup?: boolean;
};
export type Draft = { text: string; ink: Ink[] }; // UTF-16 offsets match TextInput selections.
export type Destination = 'Mail' | 'Bulletin' | 'Chat' | 'Discord' | 'Plain';
export const hex = /^#[0-9a-f]{6}$/i;
/** The one short colour the game's players use: it makes text fully invisible. */
export const INVISIBLE = '#0000';
/** Emoji codes stay in the text as typed, so they can be edited like any other text. */
const SPRITES = /<sprite[^<>\n]*>/gi;
/** The text with each emoji code swapped for a normal emoji (an animation becomes its first one). */
export const plainEmojis = (text: string) => text.replace(SPRITES, (t) => { const s = readSprite(t); return s ? GAME_EMOJIS[s.from]! : t; });
export const blank = (): Draft => ({ text: '', ink: [] });

/** Characters as the game counts them: Russian (Cyrillic) letters count as 2. */
export const gameLength = (t: string) => [...t].reduce((n, ch) => n + (/[\u0400-\u04FF]/.test(ch) ? 2 : 1), 0);

/** What an opening tag does, or null if it is not one the game understands. Spaced forms like <b > work too. */
function opening(part: string): { tag: string; effect: Ink } | null {
  const t = part.toLowerCase().replace(/\s+/g, ' ').replace(/ >$/, '>');
  const color = /^<color(?:=| )(#[0-9a-f]{6}|#0000)>$/i.exec(t)?.[1];
  if (color) return { tag: 'color', effect: { color: color.toUpperCase() } };
  if (t === '<b>') return { tag: 'b', effect: { bold: true } };
  if (t === '<i>') return { tag: 'i', effect: { italic: true } };
  if (t === '<u>') return { tag: 'u', effect: { underline: true } };
  if (t === '<sub>') return { tag: 'sub', effect: { sub: true } };
  if (t === '<sup>') return { tag: 'sup', effect: { sup: true } };
  const h = /^<style h([123])>$/.exec(t)?.[1];
  if (h) return { tag: 'style', effect: h === '3' ? { heading: true } : { heading: true, size: `h${h}` as 'h1' | 'h2' } };
  const r = /^<rotate=(-?\d{1,3})>$/.exec(t)?.[1];
  if (r) return { tag: 'rotate', effect: { rotate: Number(r) } };
  return null;
}

/**
 * Reads game markup. Forgiving the way the game is: a tag left open runs to the end, and a closing tag closes
 * the last open tag of its kind even if others were opened after it. Throws for tags the game does not know.
 */
export function parseMessage(source: string): Draft {
  const out = blank();
  const stack: { tag: string; effect: Ink }[] = [];
  const inkNow = (): Ink => Object.assign({}, ...stack.map((x) => x.effect));
  let ink: Ink = {};
  for (const part of source.replace(/\r\n?/g, '\n').split(/(<[^<>\n]*>)/g)) {
    if (!part) continue;
    // Only <word…> or </word> can be a tag: "<3", "< 100k" and "<->" are just text.
    const tag = /^<\/?[a-z][^>]*>$/i.test(part);
    const open = tag ? opening(part) : null;
    const close = /^<\/\s*(b|i|u|color|style|rotate|sub|sup)\s*>$/i.exec(part);
    if (open) {
      stack.push(open);
      ink = inkNow();
    } else if (close) {
      const name = close[1]!.toLowerCase();
      const at = stack.map((x) => x.tag).lastIndexOf(name);
      if (at < 0) throw Error('Check the closing tag ' + part + ': nothing of that kind is open.');
      stack.splice(at, 1);
      ink = inkNow();
    } else {
      const br = /^<br\s*\/?>$/i.test(part);
      const sprite = tag ? readSprite(part) : null;
      if (tag && !sprite && /^<sprite/i.test(part)) throw Error('Check ' + part + ': emoji numbers go from 0 to ' + LAST_EMOJI + ', lowest first.');
      if (tag && !br && !sprite) throw Error('The game does not know the tag ' + part + '. Check the formatting guide.');
      const text = br ? '\n' : sprite ? spriteTag(sprite) : part;
      out.text += text;
      for (let i = 0; i < text.length; i++) out.ink.push(ink);
    }
  }
  return out;
}

/** The draft with any tags typed into its text read as formatting (on top of the styling already applied). */
export function absorbTags(d: Draft): Draft {
  return d.text.includes('<') ? parseMessage(encode(d, 'Bulletin')) : d;
}

export function edit(d: Draft, text: string, range?: { start: number; end: number }, forward = false): Draft {
  // Anchor repeated characters to the selected range. Verify both sides for IME/autocorrect edits.
  if (range) {
    const delta = text.length - d.text.length;
    const { start, end } = range;
    const left = start === end && !forward ? start + Math.min(0, delta) : start;
    const right = start === end && forward ? end - Math.min(0, delta) : end;
    const added = right - left + delta;
    if (
      left >= 0 &&
      right <= d.text.length &&
      added >= 0 &&
      text.startsWith(d.text.slice(0, left)) &&
      text.slice(left + added) === d.text.slice(right)
    ) {
      const style = (right > left ? d.ink[left] : d.ink[left - 1]) ?? d.ink[left] ?? {};
      return { text, ink: [...d.ink.slice(0, left), ...Array<Ink>(added).fill(style), ...d.ink.slice(right)] };
    }
  }
  let a = 0,
    b = 0;
  while (a < d.text.length && text[a] === d.text[a]) a++;
  while (b < Math.min(text.length, d.text.length) - a && text.at(-1 - b) === d.text.at(-1 - b)) b++;
  const inherit = d.ink[a - 1] ?? d.ink[a] ?? {};
  return {
    text,
    ink: [...d.ink.slice(0, a), ...Array<Ink>(text.length - a - b).fill(inherit), ...d.ink.slice(d.text.length - b)],
  };
}

const KEYS = ['bold', 'italic', 'underline', 'heading', 'size', 'color', 'rotate', 'sub', 'sup'] as const;
const same = (a: Ink, b: Ink) => KEYS.every((k) => (a[k] ?? false) === (b[k] ?? false));

export function runs(d: Draft) {
  const parts: { text: string; ink: Ink }[] = [];
  for (let i = 0; i < d.text.length; i++) {
    const ink = d.ink[i] ?? {},
      last = parts.at(-1);
    if (last && same(last.ink, ink)) last.text += d.text[i];
    else parts.push({ text: d.text[i]!, ink });
  }
  return parts;
}

export function encode(d: Draft, dest: Destination, spaced = false): string {
  if (dest === 'Plain') return plainEmojis(d.text);
  // Discord does not support game colours. Collapse adjacent emphasis before adding Markdown.
  const source = dest === 'Discord' ? { text: d.text, ink: d.ink.map((i) => ({ bold: !!(i.bold || i.heading) })) } : d;
  return runs(source)
    .map(({ text: raw, ink }) => {
      // Mail doesn't play the game's emoji codes (player test, 28 Dec 2026), so it gets normal emojis like Discord.
      const text = dest === 'Discord' || dest === 'Mail' ? plainEmojis(raw) : raw;
      if (dest === 'Discord') return ink.bold || ink.heading ? text.replace(/\S(?:[^\n]*\S)?/g, '**$&**') : text;
      // Alliance mail rejects <br> ("invalid character") and chat ignores it, so both get normal line breaks.
      let s = dest !== 'Bulletin' ? text : text.replace(/\n/g, '<br>');
      const sp = spaced ? ' ' : '';
      if (ink.color) s = '<color' + (spaced || ink.color === INVISIBLE ? ' ' : '=') + ink.color + '>' + s + '</color>';
      if (ink.bold) s = '<b' + sp + '>' + s + '</b' + sp + '>';
      // Italic and underline only show with the space inside the tag.
      if (ink.italic) s = '<i >' + s + '</i >';
      if (ink.underline) s = '<u >' + s + '</u >';
      if (ink.sub) s = '<sub>' + s + '</sub>';
      if (ink.sup) s = '<sup>' + s + '</sup>';
      if (ink.rotate !== undefined) s = '<rotate=' + ink.rotate + '>' + s + '</rotate>';
      if (ink.heading) s = '<style ' + (ink.size ?? 'h3') + '>' + s + '</style>';
      return s;
    })
    .join('');
}

export function fillFields(d: Draft, values: Record<string, string>): Draft {
  let offset = 0;
  const result = blank();
  for (const m of d.text.matchAll(/\{[A-Z][A-Z0-9_]{0,31}\}/g)) {
    const v = values[m[0]];
    if (!v) continue;
    result.text += d.text.slice(offset, m.index) + v;
    result.ink.push(...d.ink.slice(offset, m.index), ...Array<Ink>(v.length).fill(d.ink[m.index] ?? {}));
    offset = m.index + m[0].length;
  }
  return { text: result.text + d.text.slice(offset), ink: result.ink.concat(d.ink.slice(offset)) };
}

/** Characters as a reader sees them, except that an emoji code stays in one piece. */
function* pieces(text: string): Generator<{ index: number; segment: string }> {
  let from = 0;
  const plain = function* (end: number) {
    for (const g of graphemeSegments(text.slice(from, end))) yield { index: from + g.index, segment: g.segment };
  };
  for (const m of text.matchAll(SPRITES)) {
    yield* plain(m.index);
    yield { index: m.index, segment: m[0] };
    from = m.index + m[0].length;
  }
  yield* plain(text.length);
}

export function hasMassMention(text: string): boolean {
  return /@(?:everyone|here)\b/i.test(text);
}

// Prefer words and paragraphs. Only subdivide oversized tokens at grapheme boundaries.
// Re-encode each part independently so tags stay balanced.
export function splitMessage(d: Draft, limit: number, render: (draft: Draft) => string, measure: (s: string) => number = (s) => s.length): string[] {
  if (!limit || measure(render(d)) <= limit) return [render(d)];
  const result: string[] = [];
  const ends: number[] = [];
  const slice = (a: number, b: number) => ({ text: d.text.slice(a, b), ink: d.ink.slice(a, b) });
  let tokenStart = 0,
    wasSpace = false;
  function addToken(end: number) {
    if (end <= tokenStart) return;
    const token = slice(tokenStart, end);
    if (measure(token.text) > limit || measure(render(token)) > limit) {
      for (const { index, segment } of pieces(token.text)) ends.push(tokenStart + index + segment.length);
    } else ends.push(end);
    tokenStart = end;
  }
  for (const { index, segment } of pieces(d.text)) {
    const space = /^\s/u.test(segment);
    if (space !== wasSpace || segment === '\n') addToken(index);
    if (segment === '\n') addToken(index + 1);
    wasSpace = space;
  }
  addToken(d.text.length);
  let i = 0;
  while (i < ends.length) {
    if (result.length === 100) return [];
    const start = i ? ends[i - 1]! : 0;
    const chunk = (j: number) => render({ text: d.text.slice(start, ends[j]), ink: d.ink.slice(start, ends[j]) });
    let lo = i,
      hi = Math.min(i + limit - 1, ends.length - 1);
    // A separator that would otherwise form a blank message is implicit between posts.
    if (measure(chunk(i)) > limit) {
      if (!d.text.slice(start, ends[i]).trim()) {
        i++;
        continue;
      }
      return [];
    }
    while (lo < hi) {
      const mid = Math.ceil((lo + hi) / 2);
      if (measure(chunk(mid)) <= limit) lo = mid;
      else hi = mid - 1;
    }
    if (lo < ends.length - 1) {
      for (let j = lo; j > i; j--)
        if (d.text[ends[j]! - 1] === '\n' && d.text.slice(start, ends[j]).trim()) {
          lo = j;
          break;
        }
    }
    if (!d.text.slice(start, ends[lo]).trim()) {
      i = lo + 1;
      continue;
    }
    result.push(chunk(lo));
    i = lo + 1;
  }
  return result;
}
