import { graphemeSegments } from 'unicode-segmenter/grapheme';
// Community examples: https://docs.google.com/document/d/1R5sl2A5PSTj5XqoN4rvkiBw-jxPjIYyKD6xX4LaWF6g/edit
export type Ink = { bold?: boolean; heading?: boolean; color?: string };
export type Draft = { text: string; ink: Ink[] }; // UTF-16 offsets match TextInput selections.
export type Destination = 'Mail' | 'Bulletin' | 'Chat' | 'Discord' | 'Plain';
export const hex = /^#[0-9a-f]{6}$/i;
export const blank = (): Draft => ({ text: '', ink: [] });

export function parseMessage(source: string): Draft {
  const out = blank();
  const stack: { tag: string; before: Ink }[] = [];
  let ink: Ink = {};
  for (const part of source.replace(/\r\n?/g, '\n').split(/(<[^<>\n]*>)/g)) {
    const tag = part.trim().toLowerCase();
    const color = /^<color(?:=|\s+)(#[0-9a-f]{6})>$/i.exec(part)?.[1];
    const close = /^<\/(b|color|style)\s*>$/.exec(tag);
    if (color || tag === '<b>' || tag === '<style h3>') {
      stack.push({ tag: color ? 'color' : tag === '<b>' ? 'b' : 'style', before: ink });
      ink = { ...ink, ...(color ? { color } : tag === '<b>' ? { bold: true } : { heading: true }) };
    } else if (close) {
      const prev = stack.pop();
      if (!prev || prev.tag !== close[1]) throw Error('Check the closing tag ' + part);
      ink = prev.before;
    } else {
      if (part.startsWith('<') && tag !== '<br>')
        throw Error('Unsupported or incomplete tag. Check the formatting guide.');
      const text = tag === '<br>' ? '\n' : part;
      out.text += text;
      for (let i = 0; i < text.length; i++) out.ink.push(ink);
    }
  }
  if (stack.length) throw Error('Missing closing tag for ' + stack.at(-1)?.tag);
  return out;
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

export function runs(d: Draft) {
  const parts: { text: string; ink: Ink }[] = [];
  for (let i = 0; i < d.text.length; i++) {
    const ink = d.ink[i] ?? {},
      last = parts.at(-1);
    if (last && last.ink.bold === ink.bold && last.ink.heading === ink.heading && last.ink.color === ink.color)
      last.text += d.text[i];
    else parts.push({ text: d.text[i]!, ink });
  }
  return parts;
}

export function encode(d: Draft, dest: Destination, spaced = false): string {
  if (dest === 'Chat' || dest === 'Plain') return d.text;
  // Discord does not support game colours. Collapse adjacent emphasis before adding Markdown.
  const source = dest === 'Discord' ? { text: d.text, ink: d.ink.map((i) => ({ bold: !!(i.bold || i.heading) })) } : d;
  return runs(source)
    .map(({ text, ink }) => {
      if (dest === 'Discord') return ink.bold || ink.heading ? text.replace(/\S(?:[^\n]*\S)?/g, '**$&**') : text;
      let s = text.replace(/\n/g, '<br>');
      if (ink.color) s = '<color' + (spaced ? ' ' : '=') + ink.color + '>' + s + '</color>';
      if (ink.bold) s = '<b>' + s + '</b>';
      if (ink.heading) s = '<style h3>' + s + '</style>';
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

export function hasMassMention(text: string): boolean {
  return /@(?:everyone|here)\b/i.test(text);
}

// Prefer words and paragraphs. Only subdivide oversized tokens at grapheme boundaries.
// Re-encode each part independently so tags stay balanced.
export function splitMessage(d: Draft, limit: number, render: (draft: Draft) => string): string[] {
  if (!limit || render(d).length <= limit) return [render(d)];
  const result: string[] = [];
  const ends: number[] = [];
  const slice = (a: number, b: number) => ({ text: d.text.slice(a, b), ink: d.ink.slice(a, b) });
  let tokenStart = 0,
    wasSpace = false;
  function addToken(end: number) {
    if (end <= tokenStart) return;
    const token = slice(tokenStart, end);
    if (token.text.length > limit || render(token).length > limit) {
      for (const { index, segment } of graphemeSegments(token.text)) ends.push(tokenStart + index + segment.length);
    } else ends.push(end);
    tokenStart = end;
  }
  for (const { index, segment } of graphemeSegments(d.text)) {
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
    if (chunk(i).length > limit) {
      if (!d.text.slice(start, ends[i]).trim()) {
        i++;
        continue;
      }
      return [];
    }
    while (lo < hi) {
      const mid = Math.ceil((lo + hi) / 2);
      if (chunk(mid).length <= limit) lo = mid;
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
