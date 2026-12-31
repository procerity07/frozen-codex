import type { Guide } from '@/types/game';

/** How to use the Hive Planner tool in this app. */
export const hivePlannerGuide: Guide = {
  id: 'hive-planner',
  title: 'Hive Planner Guide',
  summary: 'Plan your alliance hive on the real map, castle by castle · Frozen Codex',
  doc: {
    kicker: 'Alliance Tools Player Guide',
    subtitle: 'Planning Your Hive',
    tagline: 'The Map, Member Lists, Automatic Layouts, Moving Castles & Sharing Plans',
    author: 'Frozen Codex',
    updated: '31 December 2026',
    footer: 'Written for Frozen Codex. Check a couple of castles against the in-game X:Y before your alliance moves.',
  },
  sections: [
    { heading: 'What It Is', points: [], blocks: [
      { p: 'The Hive Planner lays out your whole alliance hive on the real realm map, so every castle has the exact X:Y to move to in the game.' },
      { p: 'It can build a full 100-member hive for you in one tap, with your strongest players beside the gate. You can then move anyone by hand and share the plan with your alliance. Open it from Hive Planner on the home screen.' },
    ] },
    { heading: 'Reading the Map', points: [], blocks: [
      { p: 'The plan is the whole realm, centred on the Hall of Might at 267:533. Tap any tile to see its in-game X:Y.' },
      { table: [
        ['On the map', 'What it means'],
        ['Blue square with spires', 'The lake around the Hall of Might. Nothing can be built here.'],
        ['Dark green with trees', 'The forest ring, 20 tiles out from the Hall on every side. Nothing can be built here.'],
        ['Grass with grid lines', 'Open ground where you can build. Each bold square is one castle spot (2×2 tiles).'],
        ['Green outlines', 'Alliance territory: 15×15 tiles round the Fort and the area round each outpost. Alliance buildings and castles must sit inside it. Inside territory (in-game): Boost Morale (win against an enemy castle in your territory and its Wall HP drops by 1,500; enemy castles burn faster), Warehouse Capacity +20%, Gather Speed +15%, Resource Output +30%.'],
      ] },
      { p: 'The grid is lined up with the forest edge, so castles beside the forest fill whole squares with no gap. Grid lines only show on ground you can build on.' },
      { p: 'Use the zoom buttons to zoom, and Fit to frame the whole hive. The moon button switches to the dark map; the sun switches back. Map key explains the colours.' },
    ] },
    { heading: 'Plans and Members', points: [], blocks: [
      { p: 'Each plan is saved on your device. The chips at the top switch between plans; + New starts another and Delete removes the one you are on, after asking you to confirm. Plan settings (the sliders button) lets you rename it.' },
      { p: 'Tap the people button to open Alliance members:' },
      { ol: [
        'Paste your member list, one name per line or separated by commas.',
        'Put your strongest players at the top. The order decides who goes closest to the gate.',
        'Tap Save list.',
      ] },
      { p: 'An alliance holds at most 100 members, so only the first 100 names are laid out. Names already on the map drop off the "not placed" list.' },
    ] },
    { heading: 'Building the Hive Automatically', points: [], blocks: [
      { p: 'There are two ways to let the planner build for you.' },
      { p: 'Build a full hive: scroll the map to open grass, open Alliance members and tap Build a full hive. It lays out a full hive around the middle of the screen.' },
      { p: 'Choose your own area: tap the dashed-box button, then either tap the north-west and south-east corners on the map, or type their X and Y from the game and tap Use these corners. Pick what to build first: Buildings + castles, Alliance buildings only or Castles only. The planner shows a summary and asks before it lays anything out.' },
      { h: 'The rules it follows' },
      { ul: [
        'The Fort (3×3) has castles packed right round it, with no gap.',
        'The hive is one solid shape with no gaps inside it: any spare tiles sit on its outer edge, at the sides or the back. The Gate never touches the Fort or an outpost: it is closed in by castles on every side, and those go to the first (strongest) names on your list. The Fort can sit anywhere in the hive, and its 15×15 territory and the outposts\' together cover every castle.',
        'The Gate faces the forest (or south-east), and after the castles round the Gate, your list carries on ring by ring outwards, so the weakest castles end up furthest from the Gate.',
        'When the hive is beside the forest, the front castles sit on the forest edge (or at most one tile from it) and a small hive slides right up to it. Anywhere else the hive sits in the middle of the area you picked. Nothing is ever placed in the forest.',
        'Pieces are placed in this order of importance: Fort, Gate, outposts, member castles, then the Gather, Warehouse and Hospital together at the back.',
        'Set Members in your alliance (it starts from your member list, or 100 without one). Only the outposts needed to cover that many castles are placed, up to 5, counting the Fort\'s own 15×15 territory: a small alliance needs fewer (at least 2, as the castles round the Gate and the Fort take more room than the Fort\'s green alone can cover). Every building and castle stays inside the territory. As in the game, each outpost sits inside existing green: the first ones inside the Fort\'s square, the rest branching out from those. An outpost can sit near the forest: its green stops at the forest edge.',
      ] },
      { p: 'Other alliances: tap the flag button and drag across ground another alliance holds (or tap two corners), then give it their name. It shows in brown on the map. Nothing of yours can be placed there, and auto layout keeps clear of it. Tap inside a brown area to remove it.' },
      { p: 'Castles past the end of your list are named "Spot 1", "Spot 2" and so on. Add names to your list and tap Fill spots to fill them in order. Anything already in the area is replaced, and Undo brings it back.' },
    ] },
    { heading: 'Placing and Moving by Hand', points: [], blocks: [
      { p: 'Tap an empty tile to open Place on the map, which shows that tile\'s X:Y. Pick what to place: a castle (2×2), the Fort or Gate (3×3), the Warehouse, Hospital or Gather, or an outpost (2×2). For a castle, type the member\'s name or tap one from the "not placed yet" list.' },
      { p: 'Tap anything already on the map to rename it, change its colour, Remove it, or Move it. After tapping Move, tap the tile where it should go. The planner refuses spots that are taken, and stops you adding a sixth outpost.' },
      { p: 'Undo steps back through your recent changes.' },
    ] },
    { heading: 'Finding Members and Sharing', points: [], blocks: [
      { p: 'Type a name in Find a member to highlight their castle on the map.' },
      { p: 'To share a plan, tap the share button or Share plan code in Plan settings. This makes a code that starts with FCHIVE. Others paste it under Import a shared plan to get the same plan on their device.' },
      { p: 'Plan settings also has:' },
      { ul: [
        'Go to X:Y, to jump the map to a spot from the game.',
        'Outpost territory, the width of each outpost\'s area in tiles.',
        'Colour meanings, to rename the castle colours to fit your alliance (for example farms or rally leaders).',
      ] },
      { note: 'Before you move in the game, check a couple of castles against the planner\'s X:Y to make sure the plan sits where you expect.', title: 'Tip' },
    ] },
  ],
};
