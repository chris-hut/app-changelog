# `@chris-hut/app-changelog`

Shared **headless** changelog engine, React provider/hooks, and CLI for Chris's web apps (`party-game`, `nhl-draft-game`, `family-dinners`, etc.). Each app renders its own native UI using the hooks.

## Features
- **Local state tracking** (`localStorage`): tracks `firstVisitedAt`, `siteLastSeenAt`, per-feature `{ lastSeenAt, lastUsedAt }`, `devMode`, `devLastVerifiedAt`, and interactive QA `checkedTestSteps`.
- **Audience separation**: entries can target `user`, `dev`, or `both` with distinct copy, screenshots, and QA `testSteps`.
- **Dev Mode**: toggleable via `setDevMode()` or `?dev=1`, exposing `dev`-only entries, PR/issue numbers, QA checklists, and a "Mark verified" watermark.
- **Topic collapsing**: overlapping changes on the same `topic` within a user's unseen window collapse to the latest state (and added+removed topics disappear in User Mode).
- **Per-PR JSON files**: each PR adds one file in `changelog/entries/<date>-<slug>.json` to avoid merge conflicts.

## Quick Usage

1. Install from GitHub tag:
   ```json
   "@chris-hut/app-changelog": "github:chris-hut/app-changelog#v0.2.0"
   ```
2. Create `changelog/config.json` and `changelog/entries/*.json`.
3. Compile the manifest:
   ```bash
   pnpm exec app-changelog build --dir changelog --out src/generated/changelog.json
   ```
4. Wrap your app in `<ChangelogProvider manifest={manifest}>` and build your own UI with `useChangelog()`, `useOptionalChangelog()`, and `useFeatureChangelog(featureId)`.
