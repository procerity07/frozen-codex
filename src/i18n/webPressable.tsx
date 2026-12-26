/**
 * Website: `Pressable` for everything in app/ and src/ (pointed here by metro.config.js). It is React Native's own,
 * and also tells screen readers what is ticked, chosen or open: the web version ignores `accessibilityState`.
 */
import React from 'react';
import { Pressable as RNPressable, type PressableProps } from 'react-native';

/** The same facts under the names browsers know. */
function webState(role: string | undefined, st: PressableProps['accessibilityState']): object {
  if (!st) return {};
  const plain = !role || role === 'button' || role === 'link';
  return {
    ...(st.checked !== undefined ? { 'aria-checked': st.checked } : {}),
    // A plain button can't be "selected", only "pressed".
    ...(st.selected !== undefined && role !== 'link' ? { [plain ? 'aria-pressed' : 'aria-selected']: st.selected } : {}),
    ...(st.expanded !== undefined ? { 'aria-expanded': st.expanded } : {}),
    ...(st.disabled ? { 'aria-disabled': true } : {}),
  };
}

const Pressable = React.forwardRef<React.ElementRef<typeof RNPressable>, PressableProps>(function Pressable(props, ref) {
  return <RNPressable ref={ref} {...webState(props.accessibilityRole, props.accessibilityState)} {...props} />;
});
export default Pressable;

// Space works on tick boxes, choices and tabs as it does on buttons (React Native only handles Enter there).
if (typeof document !== 'undefined') {
  document.addEventListener('keydown', (e) => {
    const el = e.target as HTMLElement | null;
    if (e.key !== ' ' || e.repeat || e.defaultPrevented || !el?.matches?.('div[role=checkbox],div[role=radio],div[role=tab],div[role=switch]') || el.getAttribute('aria-disabled') === 'true') return;
    e.preventDefault();
    el.click();
  });
}
