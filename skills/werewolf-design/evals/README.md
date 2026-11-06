# Design skill evals

Cases that measure whether an agent follows the design skill. The runner is `packages/vibe-test`. It reuses `class-score.mjs`, `WOLF_LINT`, `judge.mjs` and `compare.mjs`.

The baseline is `skill-none` and `skill-full`, three runs each, before the skill file is split. That baseline is not in `docs/vibe-test/` yet. One case can be run first. The full baseline waits until Joey asks for it.

## A case

| Field | Meaning |
| --- | --- |
| `id` | Kebab-case name |
| `prompt` | The task as a user would type it |
| `rules` | Rule numbers the case exercises. Every rule from 1 to 31 is in at least one case |
| `failure` | The trap from The one idea, when this case is that trap. The five names are Crowded, Boxed, Flat, Invented and Frozen |
| `narrow` | `component` or `review` for a one-change case. Omitted on the wider cases |
| `references` | Files under `skills/werewolf-design/` that a routed agent should open |
| `machine.lint` | Lint codes that must be absent from the answer |
| `machine.render` | Render-check findings that must be absent. The harness records them and does not open a browser. `npx werewolf-ui check` needs a running page |
| `judge` | One yes-or-no question per judged rule. Yes means the answer follows that rule |

`evals/` stays in this repository. `npx werewolf-ui init` does not install it.

## Run

From the repo root, with `VIBE_API_BASE`, `VIBE_API_KEY` and `VIBE_MODEL` set. Set `VIBE_JUDGE_MODEL` when you can. Set `WOLF_LINT` to attach lint, for example `WOLF_LINT="npx werewolf-ui lint --json"`.

```bash
node packages/vibe-test/src/cli.mjs skill --out packages/vibe-test/runs/skill-dry --cases button-loading --variants skill-none,skill-full --judges 1
```

Without those variables the command writes kits under `<out>/kits` and does not call a model.

A full baseline is three directories, then compare:

```bash
node packages/vibe-test/src/cli.mjs skill --out packages/vibe-test/runs/skill-none-full-1 --variants skill-none,skill-full --judges 3
node packages/vibe-test/src/cli.mjs skill --out packages/vibe-test/runs/skill-none-full-2 --variants skill-none,skill-full --judges 3
node packages/vibe-test/src/cli.mjs skill --out packages/vibe-test/runs/skill-none-full-3 --variants skill-none,skill-full --judges 3
node packages/vibe-test/src/cli.mjs compare --out packages/vibe-test/runs/skill-baseline --runs packages/vibe-test/runs/skill-none-full-1,packages/vibe-test/runs/skill-none-full-2,packages/vibe-test/runs/skill-none-full-3
```

`runs/` is git-ignored. Copy a finished `report.md` to `docs/vibe-test/` when the team acts on it.

Variants:

| id | What the agent receives |
| --- | --- |
| `skill-none` | The theme class list and the task |
| `skill-full` | The same list plus the whole skill. This is `class-current-skill` |
| `skill-router` | The router `SKILL.md` only. Added with the split |
| `skill-routed` | The router plus a `read_file` tool limited to this folder. The harness logs which files it opened |

Agents reply with one fenced `tsx` block. A case whose prompt says to review replies in markdown and does not rewrite the component.
