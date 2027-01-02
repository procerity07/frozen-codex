/**
 * Countdowns inside a sentence. "Daily reset in 13:15:33" changes every second, so the time is swapped
 * for a fixed one before the sentence is translated and put back afterwards: one translation fits every second.
 */
const TIME = /\b\d{1,3}:\d\d:\d\d\b|\b\d+d \d\dh \d\dm(?: \d\ds)?\b|\b\d+h \d\dm\b|\b\d+m \d\ds\b/g;
const sample = (i: number) => `10:10:${10 + i}`;

/** The sentence with fixed times (the same for every second), and the real times in order. */
export function maskTimes(text: string): { key: string; times: string[] } {
  const times: string[] = [];
  const key = text.replace(TIME, (t) => { times.push(t); return sample(times.length - 1); });
  return { key, times };
}

/** True when every fixed time survived translation, so the real ones can be put back. */
export const keepsTimes = (translated: string, count: number) => Array.from({ length: count }, (_, i) => translated.split(sample(i)).length === 2).every(Boolean);

export function fillTimes(text: string, times: string[]): string {
  return times.length ? text.replace(/\b10:10:(\d\d)\b/g, (m, n) => times[Number(n) - 10] ?? m) : text;
}
