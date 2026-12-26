/** Shared by the website's send function (functions/api/submit.ts) and its tests. No app imports: it runs on Cloudflare. */
const BONUS_TEXT: Record<string, string> = { none: 'No known bonuses', active: 'Bonuses were active', unsure: 'Player not sure' };

/** Shows a disguised link, [text](address), as plain text so the real address is visible. */
const plainLinks = (t: string) => t.replace(/\]\(/g, '] (');

/**
 * The Discord message text. Older app versions send only page, note and version; newer ones add the Build the
 * Codex lines (request, record, category, data version, activity, bonuses). Only these fields are ever shown.
 */
export function formatMessage(form: { get(k: string): unknown }): { page: string; note: string; content: string } {
  const page = String(form.get('page') ?? '').slice(0, 120);
  const note = String(form.get('note') ?? '').slice(0, 1500).replace(/@(everyone|here)/g, '@​$1');
  const version = String(form.get('version') ?? '').slice(0, 30);
  // Build the Codex context (only what is needed to check the request).
  const field = (k: string, n: number) => String(form.get(k) ?? '').slice(0, n).replace(/@(everyone|here)/g, '@\u200b$1');
  const codex = [['Request', field('request', 80)], ['Record', field('record', 200)], ['Category', field('category', 40)], ['Data version', field('dataVersion', 12)], ['Activity', field('activity', 20)], ['Bonuses', BONUS_TEXT[field('bonuses', 10)] ?? ''], ['Recorded bonuses (shared by player)', field('recordedBonuses', 200)], ['From', field('name', 40)]]
    .filter(([, v]) => v).map(([k, v]) => `**${k}:** ${v}`);
  const content = [`**Page:** ${page || 'not given'}`, ...codex, note ? `**Note:** ${note}` : '', version ? `App ${version}` : ''].filter(Boolean).join('\n');
  return { page, note, content: plainLinks(content).slice(0, 1990) };
}
