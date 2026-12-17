/** The Codex Collection and Hero Gallery presentation preferences (device-level). */
export type HeroSort = 'focus' | 'name' | 'rarity';
export interface ArtPrefs {
  /** 'standard' = the hero roster (grid or list), 'art' = the artwork grid that opens the viewer. */
  gallery: 'standard' | 'art';
  /** Roster layout. Only set when the player picks one; unset means the default portrait grid. */
  layout?: 'grid' | 'list';
  sort?: HeroSort;
  names: boolean; interval: number; shuffle: boolean; enhancedOnly: boolean; thumbs: boolean;
}
export const DEFAULT_ART_PREFS: ArtPrefs = { gallery: 'standard', names: true, interval: 8, shuffle: false, enhancedOnly: false, thumbs: true };
export const rosterLayout = (p: Partial<ArtPrefs> | undefined): 'grid' | 'list' => p?.layout ?? 'grid';
