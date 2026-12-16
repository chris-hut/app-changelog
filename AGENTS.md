# AGENTS.md — @chris-hut/app-changelog

> **Repository**: `/Users/chrishut/workspace/personal/app-changelog`
> Shared changelog engine, React hooks, and CLI used by party-game, nhl-draft-game, and family-dinners.

<!-- BEGIN shared-workflow -->
## Shared workflow (personal projects)

This block is copied from the master at `~/workspace/personal/AGENTS.md`. Edit the master and sync it; don't edit this block in the repo. If the master is missing, this block is the canonical copy. Repo-specific rules live outside this block. They decide the repo's checks and commands, and they win elsewhere too in sessions Chris is watching (for example, a repo that commits straight to `main` instead of opening PRs; put `Closes #<N>` in the commit message there). In agent-loop runs (`~/workspace/personal/runner/LOOP.md`), this block wins on process: claims, branches, PRs, merging and takeovers.

### Issues are the task queue
- Work comes from GitHub Issues and PRs on this repo. PRs link to issues with `Closes #<N>`.
- **Priority order across repos:**
  1. **Land what Chris asked for:** first PRs he asked to merge (on the PR or its issue), then PRs or issues with a comment or review from him after the latest `**Agent:**` comment (on the PR or its linked issue), including `status:needs-user` questions he answered, then PRs he labelled `status:ready`.
  2. **Finish work in flight:** your own `status:paused` or `status:in-progress` with heartbeat > 30 minutes old; another agent's `status:paused` or `status:in-progress` with heartbeat and branch > 2 hours old; then PRs that conflict with their base but have nothing new from Chris.
  3. **Start new work:** `status:ready` issues (not `epic`, no open PR linked, unblocked or stackable on an open blocker PR).
- Run `~/workspace/personal/bin/agent-queue --agent <tool>` (add `--small` on Flash or OpenCode) to inspect the prioritized queue in one command instead of running manual `gh` discovery queries.
- Status labels, one at a time:
  - `status:ready`: specified well enough to start (also used on PRs or `needs-user` issues when Chris wants an agent to pick them back up).
  - `status:in-progress`: claimed by an agent.
  - `status:paused`: the agent stopped (out of tokens, timed out) and will come back.
  - `status:needs-user`: blocked on a question for Chris, written in the latest comment.
  - `status:review`: a PR is open.
- Agent labels, one per claimed issue: `agent:claude`, `agent:codex`, `agent:antigravity`, `agent:opencode`.
- `size:small`: one or two files and clear acceptance criteria; the only issues smaller models (Antigravity on Flash, OpenCode) pick up.
- `epic`: a parent issue that only tracks its sub-issues. Never claim it; work its sub-issues. Close it when the last sub-issue closes.

### Dependencies and stacked work
Larger work is split into sub-issues, with order set by GitHub's "blocked by" relationships (also written as `Depends on #<N>` in the issue body). `bin/agent-queue` resolves these automatically; manually you can inspect them via `gh api repos/<owner>/<repo>/issues/<N>/dependencies/blocked_by --jq '.[] | {number, state}'`.
- Every blocker closed: start from `origin/main` as usual.
- A blocker is open but has an open PR: stack on it. Branch from that PR's head branch, open your PR with `--base <that branch>`, and start the PR body with `Stacked on #<PR>`. When the base PR merges, retarget yours to `main` (`gh pr edit <N> --base main`) and merge `origin/main` in.
- A blocker is open with no PR: skip the issue for now.

### Claiming
1. Swap `status:ready` (or `status:paused` / `status:needs-user` / `status:review`) for `status:in-progress` and add your `agent:*` label.
2. Post a claim comment (every agent comment on an issue or PR **must** start with `**Agent:** <name>` because `gh` shares Chris's `chris-hut` GitHub account; put plans, conflict summaries, or QA counts inside `**Done:**` or edit the claim comment rather than posting a bare comment, or `bin/agent-queue` will treat it as a reply from Chris):
   ```
   **Agent:** <tool>-<model>-<4 hex>   **Status:** IN-PROGRESS
   **Heartbeat:** <UTC ISO time>       **Branch:** <branch>
   **Done:** <what is finished>        **Next:** <what you are doing next>
   ```
3. Wait 20 seconds and re-read the comments. If an earlier live claim exists, release yours and move on.

### Keeping progress recoverable
Your session can end at any moment (usage limit, crash, timeout), and nothing in it survives. Only what is pushed and written on GitHub does.
- **Work from fresh worktrees only:** Never read `<repo>/AGENTS.md` from the primary checkout on disk before creating a worktree (primary checkouts may hold older commits or local WIP). Create your worktree under `<repo>/.worktrees/<slug>` from `origin/main` (or the target branch) first, then read only the repo-specific section after `<!-- END shared-workflow -->` (`sed -n '/END shared-workflow/,$p' <worktree>/AGENTS.md`).
- **Push to your own branch by name:** create new branches with `git worktree add --no-track -b <branch> <path> origin/main` and push with `git push -u origin HEAD:<branch>`. Chris's git uses `push.default=upstream`, so a branch that tracks `origin/main` pushes straight to `main` on a plain `git push`.
- **Checkpoint** after every meaningful step and at least every 15 minutes: commit and push your branch (WIP commits are fine), then edit your claim comment's Heartbeat, Done and Next.
- **Write Done and Next as a handoff** for an agent that has never seen this work: what is finished, the next concrete step, files touched, commands that matter, and anything surprising (a failing test, a decision you made, a dead end).
- **Stopping early on purpose:** push, set `status:paused`, and update Done and Next.
- **Resuming:** before claiming new `status:ready` issues, continue paused/stalled items surfaced by `bin/agent-queue` (your own `status:paused`, or `status:in-progress` with a heartbeat more than 30 minutes old; or a `status:needs-user` issue that Chris replied to or relabelled `status:ready`). Check out the branch, read Done and Next, post a new claim, and continue. Never start over or discard commits.
- **Another agent's work:** do not take over another agent label's `in-progress` or `paused` issue unless its heartbeat and its branch are both more than 2 hours old. Then resume it the same way: swap its `agent:*` label for yours and post a claim with `**Taking over from:** <old name>`.

### Context and token discipline
Every extra turn re-sends your entire conversation context, and any 5-minute pause expires the prompt cache. Keep turns and tool outputs lean:
- **Use native file tools and lean reads, never shell text-mangling:** Read, search, and edit code with your native tools (`Read`/`Edit`/`Write`/`Grep` in Claude, `apply_patch` in Codex, `read_file`/`edit_file`/`grep_search` in Antigravity). Never run `sed -i`, `perl -pi`, `cat >`, or inline `python3 - <<EOF` in `Bash` to edit source files, and never `cat` full `AGENTS.md` / `AGENT_LOOP.md` files into stdout. On files over ~300 lines, search (`rg -n` / `grep_search`) first and read only the needed line range; don't re-read files already in your context.
- **Run test commands with `TMPDIR=/tmp`** (for example `TMPDIR=/tmp pnpm test`). On Chris's machine `tsx` can hang under an agent's default temp directory.
- **Target-first testing while iterating; single chained final gate:**
  - While iterating, run **only the 1–2 test files you touched** (e.g. `npx tsx --test tests/<file>.test.ts` or `pnpm test <file>`) plus `typecheck`. Never iterate with the full test suite, `next build`, or `test-storybook`.
  - Run the repo's full required gate (`typecheck`, `lint`, full `test`, `build`) **strictly once** on your final commit in **one chained shell command**, piping verbose output to `/tmp` and printing only the tail summary (e.g. `pnpm typecheck && pnpm test > /tmp/test.log 2>&1 || { tail -n 80 /tmp/test.log; exit 1; }; tail -n 15 /tmp/test.log`).
  - Wrap heavy builds (`next build`, `storybook`) in `~/workspace/personal/bin/with-lock build -- ...` when present so concurrent workers don't thrash CPU/disk past the 5-minute prompt-cache TTL.
- **Never background-and-poll commands or subagents:**
  - Run tests, builds, and QA commands synchronously with a 3–5 minute timeout. Never background a command and poll it with `sleep` / `tail` / `kill -0` loops or `manage_task` status checks.
  - When dispatching subagents: in **Claude**, pass `model: "sonnet"` to worker subagents; in **Codex**, pass `timeout_ms: 300000` (never `10000`) to `wait_agent`; in **Antigravity**, end your turn without `schedule` timers so the subagent's reply wakes you automatically.
- **Kill only the PIDs you started:** save `$!` when you launch a dev server, Storybook or headless Chrome, and stop it with `kill <PID>`. Never use `pkill`, `killall`, `kill $(pgrep …)` or `pgrep | xargs kill`: patterns match other agents' processes and Chris's apps (a `pkill -f "x"` once killed every app on the machine). Claude sessions have a hook that blocks them.

### Fixing open PRs (conflicts & comments)
Any agent may fix an open PR that conflicts with its base (`mergeable` is `CONFLICTING`), is labelled `status:ready`, or has a comment/review from Chris after the latest `**Agent:**` comment on the PR or its linked issue, unless the PR is labelled `status:in-progress` with a heartbeat under 30 minutes old. (Chris can trigger PR follow-ups by commenting on the PR or its issue, or by adding the `status:ready` label.) Read his comments in both places before you start, and post your `**Agent:**` update on the PR.
1. Claim the PR itself the same way as an issue: remove `status:ready` / `status:review`, add `status:in-progress` and your `agent:*` label, post the `**Agent:**` claim comment on the PR, wait 20 seconds and re-check.
2. In a worktree of the PR branch, merge the base branch in (`git merge origin/<base>`; never rebase or force-push a PR branch). Resolve each conflict by keeping the intent of both sides; read the linked issue if unsure. If addressing a comment from Chris, make the requested change without weakening tests.
3. Run a full QA round again, as the repo's rules require for a new PR (tests, typecheck, build, and fresh screenshots when the conflict or changes touched UI).
4. Push, then update your `**Agent:**` claim comment with `**Status:** DONE` and put which files conflicted, how each was resolved, what comment was addressed, and the QA results inside `**Done:**` (do not post a separate bare comment without `**Agent:**`).
5. Remove `status:in-progress`, `status:ready`, and your `agent:*` label, and set `status:review`.
For Dependabot PRs, comment `@dependabot rebase` instead of merging by hand.

### Merging when Chris asks
Agents never merge on their own. When Chris comments "Merge", "merge it", "ship it", "LGTM, merge" or similar on a PR **or on the issue it closes**, the next loop merges that PR. The same steps apply when Chris says "merge #N" in a chat session. In every case:
- Fix conflicts on the PR branch: merge `origin/<base>` into it and push it to the PR.
- Then merge with `gh pr merge` in the same session so GitHub records the merge and closes the linked issues. Fixing conflicts is not the end of the request: don't stop at `status:review` and wait for a second "Merge".
- Never merge locally into `main`, cherry-pick onto `main`, or push `main`. A PR merged that way stays open, and its issues stay open. `bin/agent-queue` lists it first as `P1 PR-MERGE`. A comment like "fix X, then merge" means: do X under "Fixing open PRs", then merge in the same session.
1. Claim the PR as in "Fixing open PRs" and put `Next: merge (requested by Chris on <PR|issue #N>)` in the claim so a resuming agent knows.
2. **Clean-merge fast path:** If the PR is `MERGEABLE`, targets `main`, and Chris's comment asks only to merge (no code changes requested), **skip creating a worktree and running `pnpm install`** — go straight to step 3. Otherwise (if `CONFLICTING` or Chris asked for changes), fix it first (steps 2–4 of "Fixing open PRs", including the full QA round).
3. Merge the PR through GitHub, never by pushing a branch into `main`, so `Closes #<N>` closes the issues: `gh pr merge <N> --squash` (use `--merge` or `--rebase` only if the repo's rules or settings require it). Never pass `--admin` and never bypass branch protection.
4. Stacked PRs: closing keywords work only when the PR targets the default branch. If the base PR is already merged, retarget first (`gh pr edit <N> --base main`, merge `origin/main` in, push). If the base PR is still open, a "Merge" on the child covers its open parents too: merge the parents first (bottom of the stack up, each through these same steps), then the child.
5. Check that each linked issue closed (`gh issue view <N> --json state`). Close any that did not with `gh issue close <N> --comment "**Agent:** <name> Closed by #<PR>"`. Close a parent `epic` if this was its last open sub-issue.
6. Mark your claim comment `**Status:** DONE` with the merge commit. Leave the PR's labels alone (a merged PR leaves the queue), and remove `status:review`/`agent:*` from the closed issues.

If the merge can't happen (checks fail, a conflict needs a decision, merge is blocked), set `status:needs-user` and write the reason in an `**Agent:**` comment on **both** the PR and the issue where Chris asked, so the request isn't picked up again until he replies.

### Screenshots
Your screenshots go in the **PR description**, under a `## Screenshots` heading, shown as images (never bare links, local paths, or a note saying where they are). Don't post them on the issue.
- Upload with `gh pr create --attach` or `gh pr edit <N> --attach` (gh 2.99+). Reference each file in the body as `![<what it shows>](./<file>.png)` and pass `--attach './<file>.png#<what it shows>'`; gh uploads it and rewrites the reference to the hosted image. Run gh from the folder holding the files. Up to 50 files per command.
- Caption each image with the screen, viewport and before/after. Never commit screenshots to the repo.
- For before/after comparisons, use a compact Markdown table: rows for states (Before, After, and any meaningful intermediate state) and columns for viewports (such as desktop and mobile). With one viewport, use Before and After columns. Keep each image caption clear about its state, screen, and viewport.
- When you push new UI changes to a PR, replace its screenshots rather than adding more.
- **Keep screenshot capture fast and low-token:**
  - **Use existing harnesses first:** Capture from Storybook (`localhost:6006`), `/test-games`, `/practice?game=<id>&autostart=1`, or `pnpm qa <game>` instead of writing multi-client Socket.IO scripts from scratch in `/tmp`.
  - **Capture at `deviceScaleFactor: 1`:** Use `1x` scale (`1280×800` desktop, `390×844` mobile) rather than `2x` Retina so PNGs stay ~150–250 KB instead of 1–2 MB of base64 vision tokens.
  - **Assert in the script, read each final PNG once:** Check DOM readiness (`waitForSelector`, non-zero canvas/element dimensions, no error boundary) inside your capture script *before* saving the PNG. Default to 1 desktop + 1 mobile screenshot (plus before/after when comparing UI changes) unless the issue asks for more, and batch your final PNG inspections (`Read` / `view_image` / `read_file`) in one turn — **at most once** per file before attaching, never reading debug screenshots in a loop.
- Note: some shells wrap `gh` in a proxy (RTK) that trims `--help` output; use `rtk proxy gh ... --help` if a flag seems missing.

Screenshots from Chris are on the issue. Read them before you start.

### Writing issues for Chris
When Chris describes work in conversation, turn it into issues: a title in plain words, the goal, acceptance criteria as a checklist, and any screenshots he gave (attached with `gh issue create --attach` / `gh issue edit --attach`, so they show inline). Label it `status:ready` only when an agent could start without asking a question; otherwise leave it without a status label and list the open questions in the issue. Add `size:small` when it touches one or two files and a smaller model could do it from the issue alone. Split anything bigger than one PR—especially UI/component refactors touching more than ~4 components or game arenas—into an `epic` parent with sub-issues (`gh api repos/<owner>/<repo>/issues/<parent>/sub_issues -F sub_issue_id=<child id>`), and record order with "blocked by" (`gh api repos/<owner>/<repo>/issues/<N>/dependencies/blocked_by -F issue_id=<blocker id>`; ids come from `gh api repos/<owner>/<repo>/issues/<N> --jq .id`) plus a `Depends on #<N>` line. Add the issue to the "Personal agents" project (`gh issue create --project "Personal agents"`).

### Changelog entries
The per-PR changelog (`@chris-hut/app-changelog`, `changelog/entries/`) is being retired (party-game #1608). Release notes will come from each PR's description, summarised once a day.
- **Don't add new `changelog/entries/*.json` files.** A missed entry is fine. Instead, write one player-facing line under `## Release note` in the PR body, or `none` for refactors, tests, CI and chores.
- **Never commit `src/generated/changelog.json`.** It is gitignored and built by `postinstall` and `build`. If merging `origin/main` reports it as a conflict (deleted on main, changed on your branch), resolve with `git rm src/generated/changelog.json`.

### UI, Motion & Game Feel
For UI/game work in React/Next apps, prefer polished, responsive motion over static DOM swaps:
- Use the `shadcn` MCP (with `@magicui` / `@aceternity` registries when configured in `components.json`) and `inspicado` MCP (for visual references) instead of hand-rolling complex UI primitives from scratch.
- Use `motion/react` spring physics and `layoutId` shared-element morphs for interactive cards, lists, and modals, and the native View Transitions API for full-screen/route transitions.
- Respect `prefers-reduced-motion` and keep animations on compositor properties (`transform`, `opacity`).

### Finishing
These rules change while you work, so your branch's `AGENTS.md` may be out of date. Before you open the PR, bring `origin/main` into your branch (merge, or rebase where the repo's rules say so) and re-read the Screenshots and Finishing sections from the merged `AGENTS.md`; follow that version.

Open a PR with `Closes #<N>` and a conventional-commits title, add it to the board (`gh pr create --project "Personal agents"`), set `status:review`, and mark your claim `DONE` with the PR link.

### Cleaning up worktrees
Each worktree with `node_modules` or a build (`.next`, `storybook-static`) takes 1–2 GB, and leftover ones have filled the disk. Create worktrees under `<repo>/.worktrees/<slug>`, never in `/tmp` or elsewhere, so they can be found.

As soon as your PR is open (or you pause or hand off with everything pushed), remove every worktree you created for the work, including throwaway ones for baselines and screenshots:
1. `git -C <path> status --short` prints nothing, and the commits are on GitHub (`git -C <path> log @{u}..HEAD` is empty).
2. `git worktree remove <path>`. Never `--force`: if git refuses, something is uncommitted or another agent holds a lock. Push it or leave it.
3. Keep the branch; whoever picks up review comments recreates the worktree from `origin/<branch>`.

On Chris's machine, `~/workspace/personal/bin/clean-worktrees` does this for every worktree that is clean, pushed and idle for 2 hours. Run it after your own cleanup.
<!-- END shared-workflow -->

## Repo-specific rules

- Gate: `pnpm typecheck`, `pnpm test`, `pnpm build`.
- Apps install this package from a GitHub tag (`github:chris-hut/app-changelog#vX.Y.Z`). A change only reaches an app after a new tag and a version bump in that app's `package.json`.
- Keep `package.json` `exports` usable from both ESM and CommonJS (tsx test runners in the apps load it as CommonJS).
