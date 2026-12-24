/**
 * Automation rules: WHEN something happens → IF conditions hold → THEN actions. Players pick from templates and
 * switch each on or off; they can't write free-form rules. Each template appears once (no duplicates), actions
 * only change the suggested mode or notifications (never the player's permanent settings), and no action can set
 * off another rule, so rules can't loop.
 */
import { normaliseStrategy, type AutomationRule, type StrategySettings } from './types';

export interface Template { id: string; when: string; conditions: string; actions: string; defaultOn: boolean; needsNotify?: string; group: 'mode' | 'alerts' }

export const TEMPLATES: Template[] = [
  { id: 'spend-on-start', group: 'mode', when: 'A selected event starts', conditions: 'It is one you spend in', actions: 'Switch to spending mode and show today\'s recommendations', defaultOn: true },
  { id: 'save-after-end', group: 'mode', when: 'A selected event ends', conditions: 'The next week isn\'t one you spend in', actions: 'Return to saving mode and protect items again', defaultOn: true },
  { id: 'prep-day-before', group: 'mode', when: '24 hours before a selected event', conditions: 'The event week is predicted or confirmed', actions: 'Switch to preparation mode (and notify, if turned on)', defaultOn: true, needsNotify: 'upcoming' },
  { id: 'warn-expiry', group: 'alerts', when: 'A protected item is about to be lost', conditions: 'Its event ends before your next chance to spend it', actions: 'Show a warning for you to decide. Your rule is never changed for you', defaultOn: true },
  { id: 'overlap-alert', group: 'alerts', when: 'A known scoring overlap is on tomorrow', conditions: 'You spend in that event', actions: 'Add it to Prepare for tomorrow', defaultOn: true },
];

export function rulesFor(s: StrategySettings | Partial<StrategySettings>): (AutomationRule & { t: Template })[] {
  const st = normaliseStrategy(s);
  return TEMPLATES.map((t) => {
    const r = st.automations.find((x) => x.template === t.id);
    return { id: r?.id ?? t.id, template: t.id, on: r ? r.on : t.defaultOn, params: r?.params, t };
  });
}

/** Turns one template on or off. Any duplicates for it are merged into one entry. */
export function toggleRule(list: AutomationRule[], template: string, on: boolean): AutomationRule[] {
  if (!TEMPLATES.some((t) => t.id === template)) return list;
  const rest = list.filter((r) => r.template !== template);
  return [...rest, { id: template, template, on }];
}
