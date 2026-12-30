# `npx werewolf-ui update`: design and plan

Joey chose this direction on 2026-12-30. Status: built, pending review.

## Why

Web components are copied into the app, so a fix in a new release reaches nobody until they copy the file again. `add` refuses every file that differs, also one nobody edited: going from 0.2.0 to 0.2.4 with only Tabs and Table installed asks for seven `--overwrite` paths. The CLI already records a hash of each file it wrote in `.werewolf/managed.json`, which is enough to tell the two cases apart.

A command that renames tokens and props was the first idea. Between 0.1.0-beta.0 and 0.2.4 no token and no prop was removed, one enum value was (`size="sm"` of Switch) and one component was (FilterBar), so there is nothing for it to do yet.

## Approaches

| Approach | Trade-off |
| --- | --- |
| **New `update` command (chosen)** | Shows the whole change first and needs no component names. One more command to maintain |
| `add` replaces files nobody edited | Least code, but no preview, and the user must name every component |
| Rename command (codemod) | Useful once names change; nothing to rename today |

## Behavior

- `update` previews and writes nothing. `update --apply` installs missing packages, then writes all files in one transaction with rollback.
- It finds the installed components from the recorded files that still exist. A component whose files were deleted stays deleted.
- For each file of an installed component and of what it needs:
  - **Update**: the file still matches its recorded hash and the catalog has other content. Line endings changed to CRLF by git do not count as an edit, and the new content keeps them.
  - **Add**: the file is missing and a component being updated needs it.
  - **Keep**: the file was edited, or was never recorded, and the catalog content changed. It is never written. The report names the components on the new version that use it.
  - An edited file whose catalog content did not change since the install is not reported: there is nothing to take.
- The token stylesheet follows the same rules, from the app's own seed and color mode, because new components can use new tokens.
- A component that left the catalog is listed with what to use in its place. Its file stays.
- Other recorded files in the component folders (remote registry items) are listed and left alone.

## Limits

- Web only, bundled catalog only. Native files and remote registry items are not updated.
- A formatter that rewrote a file counts as an edit.
- No merge of edited files: only a hash is recorded, not the original text.
- The record has no version, so an older CLI would offer older files. The docs therefore say `npx werewolf-ui@latest update`, and the report starts with the catalog version.
- `update` does not refresh the agent rules and the design skill; `init` does.

## Plan

1. `packages/core/src/catalog.mjs`: `listItems({ framework })`, each item's name, type, file paths and dependencies.
2. `packages/cli/src/commands/add.mjs`: share the file mapping and the install-then-write step, with no change in behavior.
3. `packages/cli/src/commands/update.mjs`: `planUpdate({ project, core })` and `update({ project, core, apply }, io)`. Tests in `packages/cli/test/update.test.mjs`.
4. `run.mjs` and `output.mjs`: `--apply`, `--cwd`, `--package-manager`, help and the text report.
5. Docs: `docs/cli.md`, both READMEs, the CLI, Usage and Troubleshooting pages in English and Vietnamese.
