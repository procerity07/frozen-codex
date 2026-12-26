const MONTHS = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];

/** Whether a code's own note ("Expires December 03rd") names a day that has passed. The note has no year: it is the first such date after the code was found. */
export function pastExpiry(note: string, addedOn: string, now: Date): boolean {
  const m = /expires?\s+(?:on\s+)?([a-z]+)\s+(\d{1,2})/i.exec(note);
  const month = m ? MONTHS.indexOf(m[1]!.toLowerCase()) : -1;
  const found = new Date(addedOn).getTime();
  if (month < 0 || !Number.isFinite(found)) return false;
  const end = (y: number) => Date.UTC(y, month, Number(m![2]) + 1);
  const y = new Date(found).getUTCFullYear();
  // A list can still show a code a little after its last day.
  return now.getTime() >= (end(y) < found - 60 * 86_400_000 ? end(y + 1) : end(y));
}
