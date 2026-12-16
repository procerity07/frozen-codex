/** The Codex Collection presentation preferences (device-level). */
export interface ArtPrefs { gallery: 'standard' | 'art'; names: boolean; interval: number; shuffle: boolean; enhancedOnly: boolean; thumbs: boolean }
export const DEFAULT_ART_PREFS: ArtPrefs = { gallery: 'standard', names: true, interval: 8, shuffle: false, enhancedOnly: false, thumbs: true };
