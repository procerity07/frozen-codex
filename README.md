# Frozen Codex

An unofficial companion for *Puzzles & Chaos: Frozen Castle*, available as an Android app and as a website that works on phones and computers. It includes a hero codex, event calendar, calculators, a Hive Planner and a daily checklist. It is a fan project and is not affiliated with 37GAMES.

No account is needed. Your data stays on your device unless you choose to link devices.

## Support

Frozen Codex is free. If you find it useful, you can leave a tip on [Ko-fi](https://ko-fi.com/frozencodex).

## What's in it

- **Heroes:** all 91 heroes with filters, your own roster (stars, level, enhancement, bond), and Hero Comparison to put heroes side by side.
- **Events:** 75 events, a weekly calendar, Ace Lord and Royal Arms Race day plans, and reminders. Where two events may share scoring, the app says "Possible overlap" and asks you to check each event, because overlap is worked out from event descriptions, not confirmed scoring.
- **Growth and calculators:** Citadel levels 1–45 and building requirements, training, gear, runes, totems, holystones, draconic stones and more.
- **Hive Planner:** lay out your alliance hive in 2D or 3D, see where each member needs to move, then copy, print or save the plan as an image (website).
- **Tools:** global search (Ctrl+K on computers), gift codes, Sophia quiz answers (136), shops, guides and settings.
- **Device linking:** keep one profile the same on your phone and computer. Data is encrypted on your device (AES-GCM) before it is sent, and devices merge changes item by item.

## Website on computers

On wider screens the site shows a sidebar instead of the bottom tabs. Pages use the full width. Calculators show inputs and results side by side. The Hive Planner has a members panel you can hide. Keyboard: Ctrl/Cmd+K search, arrow keys and Enter in results, and Esc to close dialogs. In the Hive Planner, Ctrl/Cmd+Z undo and +/− zoom work after you click the map.

## Data confidence

Every hero, event and table row has a `confidence` flag (`verified` / `community` / `estimate`), and the app marks anything that isn't verified. In-game evidence takes priority over the wiki. Data can be updated over the air with a data pack, without a new app release.

## Structure

| Path | Purpose |
| --- | --- |
| `app/(tabs)/` | Home, Events, Heroes, Growth, Tools, My Castle |
| `app/hero/[id]`, `app/event/[id]` | Detail pages |
| `app/tools/` | Hive Planner, Hero Comparison, search, calculators, gift codes, Sophia, settings and more |
| `src/data/seed/` | Bundled game data |
| `src/lib/` | Pure logic: time and cycles, calculators, planners, search, hive layout, layout breakpoints |
| `src/services/` | Device linking, backups, notifications |
| `src/store/` | Zustand stores, saved per profile |
| `scripts/` | Data validation and test suites |

## Commands

```bash
npm start            # Expo dev server
npm run verify       # type check, data validation and all test suites
npm run build:apk    # eas build -p android --profile preview
```

The website is built with `expo export --platform web` and published from the `gh-pages` branch whenever `main` changes and `npm run verify` passes. See `BUILD_APK.md` for building the APK locally.
