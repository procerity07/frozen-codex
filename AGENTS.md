# Working on Frozen Codex (for AI assistants)

Frozen Codex is an unofficial companion app for *Puzzles & Chaos: Frozen Castle*: an Android app and a website built from the same Expo / React Native Web code. Read this before changing anything.

## Releases

- A push to `main` publishes a new Android APK release **and** deploys the website. Push only when the owner asks.
- Do not publish an app update, deploy, or change the release version unless the owner explicitly asks.
- After a push, watch both GitHub Actions runs (APK and web) and tell the owner when the APK and the website are live, or why a run failed.
- A push that only changes `data-pack/**` does not start the APK build. If the APK run is needed, start it with `workflow_dispatch`.

## Commits

- Every commit message needs a trailer line: `Release-Note: <one line for players>` or `Release-Note: skip`.
- Whenever data under `src/data/seed/` changes, run `npm run pack` and commit `data-pack/` in the same push. The release checks fail if the pack is out of date.
- No AI model names or identifiers in commits, code or comments.
- Never commit the owner's game screenshots, secrets, or tokens.

## Checks before committing

```bash
npx tsc --noEmit
```

```bash
npm run pack
```

```bash
npm run verify
```

For layout changes, also build the web version (`npm run build:web`) and check phone widths (320–412 px) and desktop (1440 px).

## Game data rules

- Never invent data. Anything not confirmed in-game or from a cited source is marked as unverified.
- In-game screenshots from players are the strongest source. When one matches the app, record it as an in-game note; when it disagrees, fix only the values it shows and flag nearby estimates as unverified instead of guessing.
- The in-game Enhance bar counts points: 10 per 1★ Essence.
- No tier lists, rankings or opinions on heroes or gear.
- Credited community guides stay word for word and are never merged or rewritten.
- Our own text never mentions "F2P".
- Don't credit contributors by name in the app unless the owner asks.

## Product rules

- No accounts and no personal data in the app.
- Keep the existing colours and helper text unless asked to change them.
- Don't change how gift codes are checked.
- Keep the Android app and the website at feature parity.
- Every new persisted store key needs a matching entry in `src/lib/backupSchema.ts`.
- Keep changes as small as the request allows; no unrelated refactoring.

## Working style

- Send source code only when the owner asks.
- Don't create or share web pages or documents about the project unless asked.
- Ask for explicit confirmation before deleting anything.
- Never ask for tokens or passwords in chat. Secrets go only through the environment's Network secrets.
- The owner's email address is private. Never put it in commits, code, files or requests to outside services.
