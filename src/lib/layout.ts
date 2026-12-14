import { Platform, useWindowDimensions } from 'react-native';

/** Website layout by window width, updated live when the window is resized.
 *  phone: under 820 · column: 820–1023 (centred column, bottom tabs) · compact: 1024–1279 (icon sidebar) ·
 *  wide: 1280+ (full sidebar). Apps on phones and tablets always use 'phone'. */
export type WebLayout = 'phone' | 'column' | 'compact' | 'wide';
export function useWebLayout(): WebLayout {
  const { width } = useWindowDimensions();
  if (Platform.OS !== 'web') return 'phone';
  return width >= 1280 ? 'wide' : width >= 1024 ? 'compact' : width > 820 ? 'column' : 'phone';
}
/** True when the website shows the sidebar instead of the bottom tabs. */
export const useDesktop = () => { const l = useWebLayout(); return l === 'compact' || l === 'wide'; };
/** How many cards fit side by side in the main area: 1 on phones, up to 3–5 on wide screens.
 *  `maxContent` is the page's own width limit (e.g. 1320 for <Screen wide>); leave it out for full-width pages. */
export function useColumns(minCard = 300, maxContent = Infinity): number {
  const { width } = useWindowDimensions();
  const l = useWebLayout();
  if (l === 'phone' || l === 'column') return 1;
  const main = Math.min(width - (l === 'wide' ? 232 : 72), maxContent) - 48;
  return Math.max(1, Math.min(5, Math.floor(main / minCard)));
}
