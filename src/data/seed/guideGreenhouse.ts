import type { Guide } from '@/types/game';

/** Community guide by PixelKing, reproduced with credit and his support link. Text follows the original document. */
export const greenhouseGuide: Guide = {
  id: 'greenhouse-pixelking',
  title: 'Nursery Greenhouse',
  summary: 'The Complete Growth & Efficiency Guide · By PixelKing',
  doc: {
    cover: 'greenhouse/cover', coverAspect: 1536 / 1024,
    kicker: 'Cultivation and Progression Guide',
    subtitle: 'The Complete Growth & Efficiency Guide',
    tagline: 'Seeds, Alliance Help, Cellar Progression & Sustainable Crop Management',
    author: 'PixelKing',
    updated: '26 November 2026',
    footer: 'Independent community guide by PixelKing. Original editorial cover illustration; not game UI or official artwork. Game interfaces, values and availability can change; check the live client before an irreversible upgrade or purchase.',
    supportUrl: 'https://pay.37games.com/platform/officialStore.html?gameId=285&srtl=3267.koc1157228606.990875.0',
  },
  sections: [
    { heading: 'Grow the Crops Your Account Needs', points: [], blocks: [
      { p: 'The Nursery Greenhouse turns seeds, attention and alliance cooperation into crop stocks and troop attributes. Its value comes from keeping useful plots productive, directing harvests toward the right crop levels and maintaining those levels once decay begins. A rare seed is useful only if its crop, timer and eventual bonus fit your account.' },
      { p: 'This guide follows the system from seed quests to cellar management. The examples come from PixelKing’s gameplay screens; account totals, shop prices and upgrade previews describe those screens, not fixed values for every player. Recommendations are planning methods rather than measured guarantees of combat improvement.' },
      { p: 'Community documentation places the unlock at Citadel level 15. It lists ordinary cultivation-box milestones at greenhouse levels 1, 5, 10, 20, 30 and 50. Use these as a planning reference and check the locked box in your client before spending toward an unlock. The level-47 account shown here has five ordinary boxes available and a further ordinary box locked; the privilege box is separate. Community greenhouse reference.' },
      { p: 'Keep three progress tracks separate. Greenhouse EXP develops the greenhouse itself. Seeds occupy cultivation boxes while they mature. Harvested crops accumulate in individual cellar stocks, whose levels determine their attribute bonuses. Gaining greenhouse EXP does not mean every crop has gained a cellar level.' },
      { img: 'greenhouse/fig2', caption: 'Figure 1 — Original PixelKing explainer. Cultivation feeds the cellar; quests and helping also support greenhouse progression. The two level systems remain separate.', aspect: 1400 / 691 },
    ] },
    { heading: 'Build a Sustainable Seed Routine', points: [], blocks: [
      { p: 'The in-game rules place the daily seed-quest refresh at 00:00 UTC. If you are offline at that moment, the refresh happens when you log in. A higher greenhouse level provides more quests. Better-quality quests have a higher chance of awarding advanced seeds; refreshing changes the task and can improve its quality. It does not guarantee an upgrade.' },
      { p: 'Read the task before committing resources. A quest that overlaps activity you already planned is usually a better starting point than one that requires an otherwise unnecessary purchase or large resource expenditure. Check any refresh cost in the live dialogue. The rules do not establish a universal free-reroll allowance or a guaranteed quality after a certain number of refreshes.' },
      { p: 'Use the Seed Warehouse to see what you actually own. The seed’s crop, quality and maturity time are separate decisions. Trading can redirect an unwanted crop toward a useful one; a paid pack can supply seeds directly, but neither makes buying compulsory. Keep enough suitable seeds to cover the planting sessions you can realistically attend.' },
      { table: [
        ['Shown seed', 'Maturity time', 'Tooltip base yield'],
        ['Superb Cauliflower, purple', '8 hours', '600 Cauliflowers'],
        ['Epic Cauliflower, gold', '10 hours', '1,000 Cauliflowers'],
      ] },
      { p: 'The named Seed Pack rows identify Superb, Epic and Legendary as purple, gold and red in these screens. The Legendary pack also shows ten-hour seeds; that does not establish its base yield. Do not identify quality from a familiar color convention borrowed from another game.' },
      { p: 'For the two verified seed examples, dividing base yield by uninterrupted growth time gives 75 crops per hour for Superb and 100 per hour for Epic. These are simple comparisons before assistance, account modifiers, decay and idle time. They are not observed hourly income. A timer that finishes while you are away can leave a box idle, so a longer seed may fit an overnight session better even when shorter seeds remain available.' },
      { img: 'greenhouse/fig3', caption: 'Figure 2 — The warehouse shows the eight- and ten-hour Cauliflower seeds together. The open gold-seed tooltip states a base yield of 1,000; the owned count is inventory, not harvest output.', aspect: 1400 / 883 },
    ] },
    { heading: 'Plant for Your Next Login', points: [], blocks: [
      { p: 'Each cultivation box accepts one crop seed at a time. Select an available box, choose the seed and inspect the displayed estimate before planting. The captured selection screen estimates 1,920 for a gold ten-hour seed, while its warehouse tooltip gives 1,000 as the base. Use the estimate for that account and current setup; do not replace the base figure or assume that every account receives the same multiplier.' },
      { p: 'Plan backward from the next time you can collect. For a short daytime session, choose a maturity time you can service; for an overnight gap, avoid a schedule that depends on repeated logins. The useful comparison is crops actually collected over your routine, not an idealized calculation with no idle time.' },
      { p: 'During growth, seeds can become unstable. The rules say higher seed quality increases the chance of these incidents. Other lords can help resolve them, increasing the mature crop yield; helpers also receive crops. There is no verified incident probability or fixed yield increase per intervention here, so do not budget assistance as a guaranteed bonus on every seed.' },
      { p: 'Watering and weeding are named forms of help. Growth Records also document fertilizing and increased output. Those entries include different outcomes and older transactions, so a displayed increase of one size is not a universal fertilizer effect. Use the record to confirm what happened to your crop, including help, harvesting and successful exchanges.' },
    ] },
    { heading: 'Treat Acceleration as a Separate Purchase Decision', points: [], blocks: [
      { p: 'The selected-plot screen offers Growth Accelerated and Cancel Planting. Those controls establish that actions are available; they do not establish the acceleration price, the cancellation refund or the effect of a particular consumable. Before confirming either action, inspect the item name, amount consumed and result shown by the client.' },
      { p: 'Instant growth announced for November 24: the official in-game notice dated November 23, 2026 announced a new Nursery Greenhouse item for the November 24 update. Its stated function is to make planted crops finish growing immediately. This confirms the announced item and its basic purpose. The notice does not specify acquisition routes, exact use requirements, consumption costs or restrictions; those details remain unverified. Check the current item description and confirmation before use. No equivalence with ordinary acceleration, fertilizer or alliance help is established here.' },
      { p: 'Acceleration is worth evaluating when it solves a concrete scheduling problem or reaches a planned crop threshold. Compare the actual cost with the useful harvest gained. Cancelling and replanting is not automatically a cheaper alternative because the refund terms are not established by the visible controls.' },
    ] },
    { heading: 'Make Alliance Help Part of the Routine', points: [], blocks: [
      { p: 'The Visit list identifies greenhouses needing attention and provides a quick route to them. Its Alliance and Recent Interactions tabs serve different purposes: the latter records lords you have helped or who have helped you. This makes returning assistance easier without maintaining a separate manual list.' },
      { p: 'Helping with weeding and watering grants planting EXP and crop rewards. The account capture displays Daily Ally Help 31/50. That establishes the shown counter and cap for this account; it is not evidence that every account has an identical cap or that the help reset uses the seed-quest timestamp. Check the live counter when planning the session.' },
      { img: 'greenhouse/fig8', caption: 'Figure 3 — The Growth Record distinguishes harvesting, a successful seed exchange and one help result: Tomato seed output increased by four. This is a recorded outcome, not a fixed reward for every intervention.', aspect: 1400 / 1164 },
      { p: 'A practical routine is to harvest your finished crops, address visible incidents, plant the next cycle and then visit allies who need help. For an alliance, regular help during members’ normal play sessions is more dependable than a plan requiring everyone online at one exact minute. Keep the interaction useful to both sides instead of treating another player’s plot as an unlimited crop source.' },
    ] },
    { heading: 'Exchange Seeds in the Right Direction', points: [], blocks: [
      { p: 'The exchange creation screen lets you select a seed to supply and a seed to request. In the captured gold-quality example, the desired choices are also gold, and the identical Cauliflower choice is unavailable. This is evidence for that displayed transaction, not a complete rulebook for every quality or exchange restriction.' },
      { p: 'On another lord’s listing, Supplies is what the listing offers and Request is what its owner wants. Read both sides before selecting Trade. The own-listing example offers a ten-hour Cauliflower seed for a ten-hour Bell Pepper seed and begins with almost 24 hours remaining. Share and Cancel are visible controls.' },
      { img: 'greenhouse/fig4', caption: 'Figure 4 — The owner’s request pairs the supplied Cauliflower seed with the desired Bell Pepper seed. Read the labels and timer together; the screenshot does not demonstrate an expiry refund.', aspect: 1400 / 577 },
      { p: 'The creation panel shows 11/12 daily attempts. Treat it as the displayed account limit and counter, without assuming that cancellation restores an attempt. An expired listing should not be relied on for the next planting session; check its result and your inventory before making another offer. The evidence does not establish an automatic return rule on expiry.' },
      { p: 'Trade around a defined cellar objective. An Archer specialist close to a Strawberry threshold may value the right seed more than another surplus Infantry crop of the same quality. That is an account-specific opportunity cost, not a claim that one troop type’s seeds are inherently better.' },
    ] },
    { heading: 'Advance Individual Cellar Levels', points: [], blocks: [
      { p: 'Harvests enter the cellar. Each crop has its own stock and storage level; accumulating enough permits an upgrade, and higher levels give stronger attributes. The troop families shown in the rules and exchange selector provide a useful starting map.' },
      { table: [
        ['Troop family', 'Crops shown', 'Planning use'],
        ['Infantry', 'Carrot, Pumpkin, Cauliflower', 'Inspect the crop’s next Infantry-related bonus'],
        ['Cavalry', 'Pea, Artichoke, Cabbage', 'Inspect the crop’s next Cavalry-related bonus'],
        ['Archer', 'Strawberry, Tomato, Bell Pepper', 'Inspect the crop’s next Archer-related bonus'],
      ] },
      { p: 'The Strawberry example is precise: at level 5, stock is 1,083,655 / 1,555,000, and Archer ATK, DEF and HP each preview an increase from +60% to +80%. The next displayed target is therefore 471,345 crops away. Each attribute would gain 20 percentage points if that preview were completed. This is not a claim of 20% more battle damage.' },
      { img: 'greenhouse/fig5', caption: 'Figure 5 — Level, current stock, next threshold and attribute preview belong together. The disabled Upgrade control confirms that this is a preview, not a completed upgrade.', aspect: 1400 / 979 },
      { p: 'Do not read the denominator as an amount already spent, or assume that upgrading consumes the whole stored balance. The screen establishes the threshold and preview; it does not demonstrate the transaction. Compare each crop’s remaining gap and actual benefit, rather than choosing solely by the largest displayed power number.' },
      { p: 'For a specialized account, inspect crops supporting the main troop type first. Then compare the time and seeds needed for the next useful threshold with broader development goals. An almost-complete secondary crop can still be attractive; specialization is a prioritization method, not a reason to ignore inexpensive progress elsewhere.' },
    ] },
    { heading: 'Maintain Bonuses When Decay Begins', points: [], blocks: [
      { p: 'Cellar attributes are long-term progression benefits, but their supporting crop level can fall. The in-game explanation says that from storage level 8, some surplus crops spoil each day. If stock becomes too low, the crop level drops. Permanent should not be read as an unconditional guarantee that a previously displayed bonus can never decrease.' },
      { table: [
        ['Crop storage level', 'Daily natural decay', 'With the stated 30% reduction'],
        ['8', '2,000 crops', '1,400 crops'],
        ['9', '4,000 crops', '2,800 crops'],
        ['10', '6,000 crops', '4,200 crops'],
      ] },
      { p: 'The final column is arithmetic from the Permanent Privilege Card rule: daily decay multiplied by 0.70. It is not a separate measured experiment. The capture does not give the exact daily processing time or the stock threshold at which a downgrade occurs, so keep a practical buffer rather than planning to one crop above an assumed boundary.' },
      { img: 'greenhouse/fig6', caption: 'Figure 6 — The primary rule links daily spoilage to storage levels 8–10 and explicitly allows a level decrease. Only the permanent card is named for the 30% reduction.', aspect: 1400 / 1046 },
      { p: 'For planning, estimate a crop’s daily net change as collections and help rewards minus its applicable daily decay. For example, a hypothetical level-8 crop receiving 2,500 crops per day would gain about 500 after a 2,000 daily loss, assuming the level stays unchanged and there are no other changes. This is a budgeting example, not a measured account yield or a full simulation of the game’s processing order.' },
      { img: 'greenhouse/fig7', caption: 'Figure 7 — Original PixelKing planning diagram. Reaching a threshold and sustaining a high-level crop are separate decisions; the downgrade boundary is not invented.', aspect: 1400 / 656 },
    ] },
    { heading: 'Evaluate Paid Options by Their Actual Benefit', points: [], blocks: [
      { p: 'The Seed Pack page separates Infantry, Cavalry and Archer offers. Its Archer rows display Superb, Epic and Legendary seeds at EUR 5.99, EUR 11.99 and EUR 17.99 respectively. Seed Sale shows EUR 5.99, and Planting Sale EUR 11.99, each with a visible limit. These are regional, timed snapshots, not permanent prices or a complete pack catalogue.' },
      { p: 'The Privilege Card screen lists an exclusive cultivation box and background, an Exclusive Elf alongside Planting Output +100%, daily exclusive items and doubled crop rewards from helping. Read the output line in that card context; it does not prove that every final harvest doubles after all other bonuses are combined.' },
      { p: 'The displayed options cost EUR 11.99 for 30 days, EUR 23.99 for 90 days and EUR 119.99 permanently. Only the permanent option explicitly includes 30% less daily spoilage at level 8 and above. Do not give that benefit to a temporary card simply because the general panel lists other shared privileges.' },
      { p: 'For a free-to-play account, prioritize quests that fit planned activity, reliable collections, alliance help and useful exchanges. For a paying account, identify the bottleneck first: wrong crop, insufficient seeds, occupied plots or high-level maintenance. A marketing percentage does not measure the benefit to your account. Buying more production before you have a collection routine can purchase idle capacity rather than useful progress.' },
    ] },
    { heading: 'A Practical Session Checklist', points: [], blocks: [
      { img: 'greenhouse/fig9', caption: 'Figure 8 — Selected sections from the same level-47 overview show the EXP bar, available and locked plots, and navigation. The central privilege box is separate; this view does not establish unlock levels or an instant-growth cost.', aspect: 1400 / 1993 },
      { ol: [
        'Check the live seed quests and their refresh timing; complete the useful tasks you can afford.',
        'Collect mature crops and inspect any cellar upgrade now within reach.',
        'Plant seeds whose crop and timer fit your next session.',
        'Help alliance members through Visit and review your remaining allowance.',
        'Exchange surplus seeds only after checking both sides, quality and expiry.',
        'At crop level 8 or above, compare ongoing collections with decay and keep a buffer.',
        'Before any purchase, acceleration or cancellation, read the actual confirmation and protect the resources reserved for your next account goal.',
      ] },
      { p: 'The greenhouse rewards consistency and clear targets. Keep the crop you want, the threshold you are approaching and the next realistic collection time visible. That is a stronger basis for progress than chasing rarity, treating all displayed bonuses as unconditional or spending before checking an item’s actual terms.' },
    ] },
  ],
};
