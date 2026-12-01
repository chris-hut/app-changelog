# `@chris-hut/app-changelog`

Shared built-in changelog engine, React UI components, and CLI for Chris's web apps (`party-game`, `nhl-draft-game`, `family-dinners`, etc.).

## Features
- **Local state tracking** (`localStorage`): tracks overall site visits and per-feature `lastSeenAt` / `lastUsedAt`.
- **Audience separation**: entries can target `user`, `dev`, or `both` with distinct copy, screenshots, and QA `testSteps`.
- **Dev Mode**: toggleable via checkbox or `?dev=1`, with PR/issue links, interactive QA checklists, and a "Mark all tested / deployed" watermark.
- **Topic collapsing**: overlapping changes on the same `topic` within a user's unseen window collapse to the latest state (and added+removed topics disappear in User Mode).
- **Per-PR JSON files**: each PR adds one file in `changelog/entries/<date>-<slug>.json` to avoid merge conflicts.

## Quick Usage

1. Install from GitHub tag:
   ```json
   "@chris-hut/app-changelog": "github:chris-hut/app-changelog#v0.1.0"
   ```
2. Create `changelog/config.json` and `changelog/entries/*.json`.
3. Compile the manifest:
   ```bash
   pnpm exec app-changelog build --dir changelog --out src/generated/changelog.json
   ```
4. Wrap your app in `<ChangelogProvider manifest={manifest}>` and mount `<ChangelogPage />` at `/changelog`.
