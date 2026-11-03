# The design skill as the message, and a one-line install

Status: proposed, pending Joey. Copy below is a draft; nothing here changes a published page. Checked against `main` at `8900907` (2026-11-02).

Question: the design skill is the part of Werewolf that carries judgement, not just values. Should the landing pages say so, and should the skill be installable on its own, without `init`?

## What is true today

- `skills/werewolf-design/SKILL.md` ships with every project through `npx werewolf-ui init` (`.agents/skills/werewolf-design/SKILL.md`, plus each selected agent's own path). The docs show it at `/docs/design-skill`.
- On this branch (pending review) it gains: The one idea with five named failures, Start from the closest example, rules 23 to 26, a symptom-to-fix table, a fresh-eye review and a hand-over note, and rendered do and avoid pairs on the docs page.
- The skill only works where Werewolf is set up: its rules name Werewolf classes. On this branch its intro tells an agent to run `npx werewolf-ui init` first when `.werewolf/managed.json` is missing.
- The vibe test has a `class-current-skill` variant that gives agents the same classes with and without the skill. It has not run yet (needs an API key).
- The presale copy (`docs/landing/presale.md`, draft v0.5) lists eight free items. The skill is not one of them; item 6 mentions "rules your coding agent reads" in one clause.

## 1. Say it on the page

The skill is the clearest answer to "why not just prompt it to look nice": the hundred small decisions a designer makes by hand, written down so an agent makes them too. Draft lines, for Joey to pick or cut:

- Presale, a ninth free item: **Design rules your agent reads.** One file, installed by `init`, with the decisions a designer makes by hand: which gap is bigger, when a Card is one too many, what never gets a ring, how a state change moves. Each rule shows one thing to write and one to avoid, and ends with a note that says what the agent did not check.
- Homepage FAQ, "Why not just prompt it to look nice?": add one sentence: "The design skill writes those choices down, so the agent follows them instead of guessing."
- A short post when the vibe-test round has run: the same prompt to two fresh agents, one with the skill and one without, side by side. Only with the real screenshots and the real judge numbers; no claim before the round exists.

## 2. Install the skill on its own

Public skill directories install a skill from a public repository by its folder, `skills/<name>/SKILL.md`. This repository already has that layout, so an installer that reads it can likely install the skill with one command and no change here; verify with one directory before saying so anywhere.

Steps, in order:

1. Merge the skill changes on this branch.
2. Try one public installer against this repository and record the exact command in `docs/cli.md` next to `init`, as a second way in.
3. If it works, add the command to `/docs/design-skill` under "3. Manual setup", after the copy-the-file sentence.
4. List the repository in one public skill directory. That is an external post, so Joey does it.

## Open questions for Joey

- Which presale line, if any. The presale page is still a draft (v0.5).
- Whether a standalone skill install should be offered at all, given the skill needs `init` to be useful.
- When to spend API credits on the `class-current-skill` round, and with which agent and judge vendors.
