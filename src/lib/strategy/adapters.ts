/**
 * Makes the existing advice (The War Council, Today's Focus) follow the Personal Strategy engine, so no screen
 * says "use" for an item another screen protects. With no strategy set up, both lists pass through unchanged.
 */
import type { CouncilItem } from '@/lib/warCouncil';
import type { FocusItem } from '@/lib/homeFocus';
import { participation, ROYAL_ID, type StrategyView } from './engine';

/**
 * War Council: a "use now" tip for an item the strategy holds back becomes "save" with the strategy's reason;
 * tips for an event the player hid are dropped. Every changed tip says it follows the player's strategy.
 */
export function applyStrategyToCouncil(items: CouncilItem[], view: StrategyView): CouncilItem[] {
  if (!view.configured) return items;
  const byId = new Map(view.items.map((v) => [v.item.id, v]));
  const out: CouncilItem[] = [];
  for (const it of items) {
    const p = participation(view.settings, it.event.id);
    if (p === 'hidden') continue;
    if (it.kind !== 'use' && it.kind !== 'unknown') { out.push(it); continue; }
    const v = byId.get(it.id.split(':')[1] ?? '');
    if (!v) { out.push(it); continue; }
    if (v.verdict === 'use' || (it.kind === 'unknown' && v.verdict === 'check')) { out.push(it); continue; }
    if (v.verdict === 'check') { out.push({ ...it, kind: 'unknown', action: 'Check before using', why: `${v.reason} (your strategy)` }); continue; }
    if (v.verdict === 'idle') continue;
    out.push({ ...it, id: `strategy:${v.item.id}`, kind: 'save', action: v.verdict === 'reserve' ? 'Keep your reserve' : v.next ? `Save for ${v.next.label}` : 'Protected', why: `${v.reason} (your strategy)`, when: v.next?.label });
  }
  return out;
}

/**
 * Today's Focus: today's scoring theme for an event the player doesn't spend in is kept as a free-rewards note
 * (lower priority, no spending wording) or dropped when hidden. Expiry items always stay.
 */
export function applyStrategyToFocus(items: FocusItem[], view: StrategyView): FocusItem[] {
  if (!view.configured) return items;
  const out: FocusItem[] = [];
  for (const it of items) {
    if (it.ref.kind !== 'event' || it.priority === 1) { out.push(it); continue; }
    const p = participation(view.settings, it.ref.id);
    if (p === 'hidden') continue;
    const themeLike = it.id.startsWith('theme:') || it.id.startsWith('royal:');
    if (themeLike && (p === 'free-only' || p === 'no-spend' || view.mode === 'protected')) {
      if (p === 'no-spend' && !view.settings.freeRewards) continue;
      const name = it.ref.id === ROYAL_ID ? 'Royal Arms Race' : it.ref.name;
      out.push({ ...it, priority: 5, title: `${it.title.replace(/^Expected — /, '')} · free rewards only`,
        why: `Your strategy keeps your items for ${view.next ? (view.next.cycle === 'ace-lord' ? 'Ace Lord' : 'Arms Race') : 'later'}. Collect anything free in ${name}; don't spend saved items here.`,
        action: { label: 'See event', href: it.action.href } });
      continue;
    }
    out.push(it);
  }
  return out;
}
