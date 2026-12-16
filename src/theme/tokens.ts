/**
 * "Glacial Obsidian & Citadel Gold" design tokens.
 * Every colour in the app must come from this file.
 */
export const palette = {
  bg: '#0A0F1C',
  surface: '#121B2F',
  border: '#24325A',
  borderStrong: '#34497A',
  modal: '#1B2845',
  overlay: 'rgba(4, 7, 12, 0.72)',
  cyan: '#38BDF8',
  cyanDim: 'rgba(56, 189, 248, 0.14)',
  cyanLine: 'rgba(56, 189, 248, 0.35)',
  gold: '#F2C94C',
  goldDim: 'rgba(242, 201, 76, 0.14)',
  goldLine: 'rgba(242, 201, 76, 0.4)',
  text: '#F8FAFC',
  textSecondary: '#94A3B8',
  textMuted: '#64748B',
  success: '#22C55E',
  successDim: 'rgba(34, 197, 94, 0.14)',
  danger: '#EF4444',
  dangerDim: 'rgba(239, 68, 68, 0.14)',
  warning: '#FACC15',
  /** The Royal Armoury accent. */
  amethyst: '#A78BFA',
  amethystDim: 'rgba(167, 139, 250, 0.14)',
  amethystLine: 'rgba(167, 139, 250, 0.45)',
} as const;

export const elementColors = {
  Fire: '#EF4444',
  Ice: '#38BDF8',
  Nature: '#22C55E',
  Light: '#FACC15',
  Dark: '#A855F7',
} as const;

export const rarityColors = {
  2: '#94A3B8',
  3: '#3B82F6',
  4: '#A855F7',
  5: '#F2C94C',
  6: '#EF4444',
} as const;

export const rarityLabels = {
  2: 'Uncommon',
  3: 'Rare',
  4: 'Epic',
  5: 'Mythic',
  6: 'Immortal',
} as const;

export const troopColors = {
  Infantry: '#60A5FA',
  Cavalry: '#F97316',
  Archer: '#4ADE80',
  'All-round': '#E2E8F0',
  Civil: '#F59E0B',
  All: '#38BDF8',
} as const;

export const verdictColors = {
  'Must Buy': '#22C55E',
  Situational: '#F59E0B',
  'Trap / Skip': '#EF4444',
} as const;

export const space = { xxs: 2, xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 28 } as const;
export const radius = { sm: 6, md: 10, lg: 14, xl: 18 } as const;

/** Tint helper: '#RRGGBB' + alpha (0-1) -> rgba() */
export function tint(hex: string, alpha: number): string {
  const h = hex.replace('#', '');
  const r = parseInt(h.slice(0, 2), 16);
  const g = parseInt(h.slice(2, 4), 16);
  const b = parseInt(h.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}
