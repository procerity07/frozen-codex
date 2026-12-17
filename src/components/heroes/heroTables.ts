/** The one set of local artwork tables every hero image goes through (portraits, gallery, viewer, avatars). */
import type { ArtTables } from '@/lib/heroArt';
import { HERO_ART, HERO_ART_HIRES, HERO_THUMB } from './heroArtAssets';

export const HERO_TABLES: ArtTables = { art: HERO_ART, thumb: HERO_THUMB, hires: HERO_ART_HIRES };
