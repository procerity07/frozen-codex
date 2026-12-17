/** Key facts for the cross-realm and alliance battles, shown in the event pages' Battle guide. */
import { palette } from '@/theme/tokens';
export const WARS = [
  {
    name: 'Conquest of Lords', color: palette.gold, rows: [
      ['When', 'Sat 12:00 → Sun 10:00 UTC · Ace Lord Week'], ['Win', 'Hall of Might 6h straight, else longest hold'], ['Hazards', 'An enemy-held Spire keeps hitting your Hall: some defenders die outright'],
      ['Safety', 'Enchanted Woodland immunity'], ['Deaths', '30% structure losses are permanent'], ['Score', '1M lost = 400 · 1M killed = 100 · target 12k'],
    ],
  },
  {
    name: 'Realm Expedition', color: palette.cyan, rows: [
      ['When', 'Sat 10:00 UTC · 24h · Arms Race Week'], ['Win', 'Realm ranking by kills & pillage'], ['Hazards', 'Cross-realm teleport invasions'],
      ['Safety', 'Realm Hospital protects wounded'], ['Deaths', 'Wounded protected by Realm Hospital'], ['Score', 'T1 = 0 · T2 = 1 … T11 = 80 · T12 = 100 · Diamond Mine cap 8,000'],
    ],
  },
  {
    name: 'Scorching Front', color: palette.danger, rows: [
      ['When', 'Sign up for ONE 55-min session · Sun 11:00, 13:00, 19:00 · Mon 01:00, 04:00, 08:00 UTC'], ['Win', 'Most Fire Crystals'], ['Hazards', 'Teleports: 3 free, then rising diamond cost'],
      ['Safety', 'Goblin Shield and Rocket pickups · no pillaging castles'], ['Deaths', 'Realm Hospital fully heals free after event'], ['Score', '1 Fire Crystal = 1 point · central supply chests'],
    ],
  },
];

export const hasBattleFacts = (name: string) => WARS.some((w) => w.name === name);
