import type { WorkshopArt } from '@/lib/toolCatalog';

/** Royal Workshop category art: 512×512 WebP, bundled locally (explicit requires so the export includes them). */
export const WORKSHOP_ART: Record<WorkshopArt, number> = {
  'kingdom-development': require('../../../assets/workshop/kingdom-development.webp'),
  'royal-armoury': require('../../../assets/workshop/royal-armoury.webp'),
  'heroes-formations': require('../../../assets/workshop/heroes-formations.webp'),
  alliance: require('../../../assets/workshop/alliance.webp'),
  events: require('../../../assets/workshop/events.webp'),
  'item-codex': require('../../../assets/workshop/item-codex.webp'),
  'knowledge-library': require('../../../assets/workshop/knowledge-library.webp'),
  'time-calculator': require('../../../assets/workshop/time-calculator.webp'),
};
