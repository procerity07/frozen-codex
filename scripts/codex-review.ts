/**
 * Manual review helper for Build the Codex evidence. Usage: npm run codex:review -- codex-evidence/<file>.json
 * The file is a list of Evidence records (see src/lib/modifiers.ts) typed up from Discord submissions.
 * Keep these files out of git (codex-evidence/ is ignored): they describe players' screenshots.
 * This only reports; it never edits game data. Publishing stays a manual edit to src/data/seed plus `npm run pack`.
 */
import { readFileSync } from 'node:fs';
import { compareEvidence, deriveBase, publishable, REVIEW_LABEL, type Evidence } from '../src/lib/modifiers';

const file = process.argv[2];
if (!file) { console.error('Give an evidence file: npm run codex:review -- codex-evidence/file.json'); process.exit(1); }
const list = JSON.parse(readFileSync(file, 'utf8')) as Evidence[];
const byRecord = new Map<string, Evidence[]>();
for (const e of list) byRecord.set(`${e.record}|${e.observed.unit}|${e.observed.resource ?? ''}`, [...(byRecord.get(`${e.record}|${e.observed.unit}|${e.observed.resource ?? ''}`) ?? []), e]);
for (const [key, items] of byRecord) {
  console.log(`\n${key.replace(/\|+$/, '').replace(/\|/g, ' · ')}`);
  for (const e of items) {
    const d = deriveBase(e);
    console.log(`  ${e.id}: observed ${e.observed.value} (bonuses: ${e.context}) → ${'range' in d ? `base ${d.range.min === d.range.max ? d.range.min : `${d.range.min}–${d.range.max}`}` : d.reason} · ${REVIEW_LABEL[e.review]}${publishable(e, { derived: e.context === 'active' }) ? ' · can be published' : ''}`);
  }
  const c = compareEvidence(items);
  console.log(`  → ${c.conflicting ? 'CONFLICT: base ranges do not overlap. ' : ''}${c.base ? `Supported base ${c.base.min === c.base.max ? c.base.min : `${c.base.min}–${c.base.max}`} (${c.supporting.length} submission${c.supporting.length === 1 ? '' : 's'})` : 'No base value can be worked out yet'}${c.observedOnly.length ? `; observed only: ${c.observedOnly.join(', ')}` : ''}`);
}
