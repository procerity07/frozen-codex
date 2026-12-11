import type { Guide } from '@/types/game';

/** Community guide by K302 [EGM] XA (Discord: simpleark), reproduced with credit. Text and pictures follow the original document. */
const MAIL = [
  '<color #FFD700>ALLIANCE MAIL – Part 1/4 (Read all parts)<br><br><color #FFD700>ALLIANCE SHOWDOWN GUIDE<br><br><color #FFF>Hello EGM! Alliance Showdown is here once again! Since we are in the <color #FFAA00>master league</color>, everyone is requested to participate and try to contribute at least <color #FFAA00>1000 points</color> to unlock all rewards.<br><br><color #FFA500>Best Personal Task<br><color #FFF>The best task (depending on your resources) is the <color #FFAA00>480-hour Speed Up</color> (Build/Research/Training/Healing).<br>Improving Research Power and Troop Power usually consumes more than 480 hours, so try to complete this task at least once or twice.<br>Other personal tasks are mainly for whales or those who saved enough resources.<br><br><color #FFD700>Continue in Part 2/4',
  '<color #FFD700>ALLIANCE MAIL – Part 2/4<br><br><color #FFA500>How the System Works<br><color #FFF>You will see a board of tasks:<br>• 1 Personal Task (refresh every 10 minutes, 7 types available)<br>• Other slots contain 1 of 29 tasks with time limits and point rewards<br><br>Each task has tiers:<br>• Low requirement → low points<br>• High requirement → high points<br><br>Do NOT pick tasks randomly just because they give high points.<br>After selecting a task → <color #FFAA00>30-minute cooldown</color> before a new one appears.<br><br><color #FF6B6B>WARNING<br><color #FFF>Do NOT choose tasks with a question mark (?) → they give random tasks.<br><br><color #FFD700>Continue in Part 3/4',
  '<color #FFD700>ALLIANCE MAIL – Part 3/4<br><br><color #FFA500>Recommended Tasks<br><color #FFF>• Arena Challenges<br>• Black Market<br>• Help Allies<br>• Rally on Monster Dens<br><br><color #FFA500>If You Saved Resources<br><color #FFF>You can do:<br>• Consume Alliance Coins<br>• Consume Diamonds<br>• Get Hero Shards<br>• Get Gear / Holy Stone / Rune / Totem Materials<br><br>Important: The number shown is <color #FFAA00>points required</color>, not the amount of materials.<br>Tap on <color #FFAA00>!</color> for details (each item gives points).<br><br><color #FFA500>Gather RSS Tip<br><color #FFF>Pick tasks matching alliance farm type and keep a march ready beforehand.<br>For EGM → <color #FFAA00>Gather Stone</color> (quarry is largest farm).<br><br><color #FFD700>Continue in Part 4/4',
  '<color #FFD700>ALLIANCE MAIL – Part 4/4<br><br><color #FFA500>Other Tasks<br><color #FFF>Consume AP/Stamina and Improve Power tasks are less efficient.<br>Better to use speed-ups in the 480-hour personal task.<br>Only do AP/Stam tasks if you have a lot of saved potions.<br><br><color #FFD700>DAY 1 TIP<br><color #FFF>Today’s quest is <color #FFAA00>Hero Shards</color>.<br>Refresh your personal task until you get the Hero Shard task before starting.<br><br>Requirements:<br>• 50 × 5★ shards OR<br>• 125 × 4★ shards<br><br>Mix using Mythic shards from your bag or recruit in Hero Plaza.<br>Complete both the personal task and daily quest together for maximum value.<br><br><color #FFD700>Let’s coordinate and secure all rewards',
];

export const showdownGuide: Guide = {
  id: 'alliance-showdown-xa',
  title: 'Alliance Showdown',
  summary: 'Part 1: complete introduction guide · By K302 [EGM] XA (Discord: simpleark)',
  doc: {
    kicker: 'Alliance Event Player Guide',
    subtitle: 'Part 1 – Complete Introduction Guide',
    tagline: 'Tasks, points, the best personal task, day focus and a ready-made alliance mail. Written by K302 [EGM] XA · Discord: simpleark',
    author: 'K302 [EGM] XA',
    updated: '11 December 2026',
    footer: 'Community guide written by K302 [EGM] XA (Discord: simpleark), reproduced with credit. Have a good Event',
  },
  sections: [
    { heading: 'Alliance Showdown – Complete Guide', points: [], blocks: [
      { img: 'showdown/pic1', caption: 'Event Center: where to find Alliance Showdown.', aspect: 702 / 1600 },
      { p: 'Alliance Showdown is one of the major alliance events, where all members complete tasks to earn points for both themselves and the alliance. The total points from all members determine alliance ranking and rewards.' },
      { p: 'Since it is an Alliance event, participation from every member is very important. Even small contributions help the alliance reach higher reward phases.' },
    ] },
    { heading: 'How the Event Works', points: [], blocks: [
      { img: 'showdown/pic2', caption: 'The Alliance Showdown task board: the personal task and the shared tasks.', aspect: 702 / 1600 },
      { p: 'The event is based on completing tasks within a time limit.' },
      { ul: [
        'Every player gets a task board.',
        'There are two types of tasks: Personal Task (refreshes every 10 minutes) and Shared Tasks (available to all alliance members).',
      ] },
      { p: 'When a task is selected or removed, a new one appears after a cooldown (usually around 30 minutes).' },
      { p: 'Each task gives points when completed, and all points are added to the alliance total. Higher total points unlock better rewards.' },
    ] },
    { heading: 'Task System Explained (Very Important)', points: [], blocks: [
      { p: 'Tasks come in different tiers:' },
      { ul: [
        'Low requirement → low points',
        'High requirement → high points',
        'As in the image, for 200k points of gear material you get 120 points, whereas for 800k you get 176 points.',
      ] },
      { img: 'showdown/pic3', caption: 'Get Gear Materials: 200,000 required for 120 points.', aspect: 764 / 927 },
      { img: 'showdown/pic4', caption: 'Get Gear Materials: 800,000 required for 176 points.', aspect: 817 / 912 },
      { p: 'But higher point tasks are not always better. You should only pick tasks that you can complete within the time limit.' },
      { ul: [
        'Some tasks have a question mark (?) (the image below with the green border).',
        'These give random tasks and can be risky.',
        'Avoid them unless you are ready for anything.',
      ] },
      { img: 'showdown/pic5', caption: 'A question-mark (?) task gives a random quest.', aspect: 1067 / 1550 },
      { note: 'You should never accept a task which gives you 113 points (sometimes 80 points), because it gives you fewer points but more time to complete that task.', title: 'One more very important point' },
      { img: 'showdown/pic6', caption: 'Get Rune Materials for 113 points: 1 day to complete.', aspect: 1072 / 1176 },
      { label: 'For example:' },
      { img: 'showdown/pic7', caption: 'Get Rune Materials for 80 points: 18 hours to complete.', aspect: 751 / 1023 },
      { img: 'showdown/pic8', caption: 'Get Gear Materials for 120 points: 12 hours to complete.', aspect: 764 / 927 },
      { p: 'If you didn’t understand, let me explain. See the timings in which you have to complete the task:' },
      { ul: ['Less time, more points.', 'More time, fewer points.', 'Best are the 120 or 176 point quests.'] },
    ] },
    { heading: 'Best Personal Task Strategy', points: [], blocks: [
      { p: 'The most efficient personal task is:' },
      { formula: '480-hour Speed Up (Build / Research / Training / Healing)' },
      { h: 'Why this is best' },
      { ul: [
        'Other tasks like “increase troop power” or “research power” indirectly require speed-ups anyway.',
        'You end up spending more than 480 hours if you do those tasks.',
      ] },
      { p: 'So it is better to directly complete the 480-hour speed-up task at least once or twice.' },
      { img: 'showdown/pic9', caption: 'The 480-hour Speedup personal task (240 points).', aspect: 1052 / 972 },
    ] },
    { heading: 'Recommended Tasks (Best for Most Players)', points: [], blocks: [
      { img: 'showdown/pic10', caption: 'Rally on Monster Dens task.', aspect: 1049 / 1600 },
      { p: 'These tasks are easy, repeatable, and efficient:' },
      { ul: ['Arena Challenges', 'Black Market', 'Help Allies', 'Rally Monster Dens'] },
      { p: 'These tasks are considered safe because they:' },
      { ul: ['Do not require heavy resources', 'Can be completed regularly', 'Do not require spending money'] },
      { img: 'showdown/pic11', caption: 'Black Market task.', aspect: 1073 / 1003 },
      { p: 'Community players also confirm that “help allies” and simple activity tasks are among the easiest ways to gain consistent points.' },
      { img: 'showdown/pic12', caption: 'Arena Challenge task.', aspect: 1061 / 983 },
    ] },
    { heading: 'Advanced Tasks (Only If You Saved Resources)', points: [], blocks: [
      { img: 'showdown/pic13', caption: 'Consume Stamina task.', aspect: 1071 / 979 },
      { p: 'If you have saved items, you can do:' },
      { ul: ['Consume Alliance Coins', 'Consume Diamonds', 'Get Hero Shards', 'Get Gear / Rune / Totem Materials'] },
      { note: 'The number shown in these tasks is points required, not the amount of materials. Each item gives a certain number of points. Always check details before starting.', title: 'Important' },
    ] },
    { heading: 'Gathering Task Strategy', points: [], blocks: [
      { img: 'showdown/pic14', caption: 'Consume Diamond task.', aspect: 1069 / 920 },
      { p: 'For gathering tasks:' },
      { ul: ['Always send marches before selecting the task.', 'Time it so your troops return right after selecting.', 'This gives you a head start.'] },
      { ul: ['Choose tasks based on your alliance farm type.', 'Example: if your alliance has a large stone farm → choose stone gathering.'] },
    ] },
    { heading: 'What to Avoid', points: [], blocks: [
      { ul: [
        'Do not pick random high-point tasks without planning.',
        'Do not waste speed-ups on inefficient tasks.',
        'Do not do AP/Stamina tasks unless you have a large amount saved.',
      ] },
      { p: 'AP/Stamina regenerates slowly, so these tasks are usually inefficient compared to others.' },
    ] },
    { heading: 'Day-Based Strategy (Very Important)', points: [], blocks: [
      { p: 'Each day has a different focus (Ace Lord or Arms Race events), like hero shards, speed-ups, etc.' },
      { h: 'Example – Day 1' },
      { ul: [
        'Focus is Hero Shards.',
        'Requirements usually: 50 × 5★ shards OR 125 × 4★ shards.',
        'For 1 million points, try to save 50 5-star and 125 4-star cards before the event starts, and on the day first try to accept the GET HERO SHARDS quest of 240 points.',
        'It is the easiest quest and I love it, but only if you have saved.',
      ] },
      { h: 'Best approach' },
      { ul: ['Refresh your personal task until you get the Hero Shard task.', 'Then complete both the daily quest and the personal task together.'] },
      { p: 'This gives maximum efficiency and rewards.' },
    ] },
    { heading: 'Important Rules to Remember', points: [], blocks: [
      { ul: [
        'All alliance members share the same progress.',
        'Consistency is more important than big spending.',
        'You don’t need to rank individually to help the alliance.',
        'Even small contributions from everyone matter.',
        'Rewards are based on alliance phase progression and ranking.',
        'Higher leagues give more tasks and rewards.',
      ] },
    ] },
    { heading: 'Final Tips', points: [], blocks: [
      { ul: [
        'Always plan before selecting tasks.',
        'Coordinate with alliance members.',
        'Focus on efficient tasks, not flashy ones.',
        'Save resources for the right day.',
        'Try to contribute at least the minimum required points.',
      ] },
    ] },
    { heading: 'Conclusion', points: [], blocks: [
      { p: 'Alliance Showdown is not about individual power alone. It is a team-based event where coordination, planning, and consistency matter the most.' },
      { p: 'If everyone contributes smartly, even without spending money, the alliance can unlock all rewards and rank higher.' },
    ] },
    { heading: 'Additional: Hidden 240-point quests', points: [], blocks: [
      { table: [
        ['Quest', 'Points'],
        ['Increase building power by 300k', '240'],
        ['Buy 15 packs', '240'],
        ['Top up 15k diamonds', '240'],
        ['Spend 100k diamonds', '240'],
        ['800k equipment, runes, totems, holy stones', '240'],
        ['1M hero fragments', '240'],
        ['3.15M power training', '240'],
      ] },
    ] },
    { heading: 'Personal message', points: [], blocks: [
      { ul: [
        'It is a very basic overview guide for completely new players, so don’t judge if you are old and experienced.',
        'There are more things, tips and tricks to explain, which I will tell in my next guide after confirming some things and discovering more.',
      ] },
      { h: 'For Alliance leaders and R4s' },
      { p: 'Alliance Showdown can be amazing if you have a good leader or R4 who assigns quests to each and every member personally.' },
      { ul: [
        'I am a leader, and I have some other experienced players who message online players personally. In the moment they tell them how they can complete it and which quest they can accept, and they immediately tell them to complete that quest!',
        'Below is a pre-written guide to send through Alliance mail, with colour codes, which you can send to the members of your alliance to help them if they can’t read this guide and aren’t using Discord.',
      ] },
    ] },
    { heading: 'Alliance mail (copy and paste)', points: [], blocks: [
      ...MAIL.map((m, i) => ({ note: m, title: `Part ${i + 1}/4` })),
      { label: 'Have a good Event' },
      { label: 'Written by [K302][EGM] XA' },
    ] },
  ],
};
