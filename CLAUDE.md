# SnoWeGo: project rules for Claude Code

SnoWeGo is "Google Maps for the mountain": ski navigation, not fitness tracking.
It was called SkiNav until 1 January 2027; the repo, folder and older notes keep that name.
This is an **existing** Expo SDK 58 + TypeScript + React Navigation v7 app. Extend it; never re-scaffold it.

## Where the truth lives

When sources disagree, trust them in this order:

1. The code
2. `PROGRESS.md`: current status, decisions and build order
3. `SKINAV_NOTES_EN.md` / `SKINAV_NOTES_TR.md`: reasoning behind decisions. The early sections describe the old web prototype, not this app.
4. `skinav.jsx`: the original web prototype. Visual and logic spec only; it is not part of the app.

## After every meaningful change

Do this without being asked:

1. Run `npm run typecheck` and fix any errors.
2. Update `PROGRESS.md`: tick or add items and update the "Last updated" footer. Every entry is bilingual, EN then TR.
3. Commit with a clear message (what changed and why).
4. Push to `origin main`.

A meaningful change is a finished fix, feature, refactor or decision, not every small edit.
Never untick or delete completed items in `PROGRESS.md` unless the code shows they are not done.
The two `SKINAV_NOTES` files mirror each other: a change to one goes into the other.

## This repo is public

- Never commit anything from the separate "SkiNav Claude Notes" folder (memory notes, chat transcripts). It stays outside this folder; never copy its files in here.
- Never commit secrets. Real values go in `.env` (gitignored); only `.env.example` is tracked.
- Stage files by name and read `git status` and the staged diff before committing.

## Scope

- Ask before adding, changing or removing features.
- Follow the build order in `PROGRESS.md`. The routing engine comes before the backend.
- Do not start the map, GPS or routing work until the test resort is chosen and its OSM coverage is checked.
- Resort data is pulled automatically from OSM, never entered by hand.

## Code conventions

- Entry points: `App.tsx`, then `src/navigation/RootNavigator.tsx`.
- Saved data goes through `src/services/` only. Screens use `src/state/AppContext.tsx` and never call AsyncStorage directly, so Supabase can replace `accounts.ts` later without a rewrite.
- Colors and fonts come from `src/theme.ts` (dark navy / cyan, Exo 2).
- Add Expo and native packages with `npx expo install <package>` so versions match the SDK.
- Keep `babel-preset-expo` in `package.json`; Babel cannot find it otherwise.

## Commands

```bash
npm install
npm run typecheck
npm start          # dev server; the map needs our own build, not Expo Go
npm run ios        # builds and runs the iOS app, needs Xcode and CocoaPods
npm run web
```
