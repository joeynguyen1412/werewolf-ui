---
name: verify
description: Use when a change to this repository has to be seen working in the real product, before a commit that touches components (React, Vue, Svelte, Angular), the docs site, the CLI, the MCP server, the registry, tokens or native code, when checking that a bug is fixed, or when asked to verify, try or drive a component, a page or a command.
---

# Verify a change in the real product

Tests and type checks say the code agrees with itself. This skill opens the product and uses it: a component in a browser, a docs page, a command in a fresh app. `npm run verify` builds the CLI and runs tests and types; it opens nothing, so it never replaces the steps here.

## 1. Pick the route

List what changed with `git status --short` and `git diff --stat origin/main`, then run only the matching routes.

| Changed | Route |
| --- | --- |
| `registry/werewolf/ui/`, `vue/`, `svelte/` or `lib/` | A. Component in a browser, in each framework the file serves |
| `apps/docs/` pages, layout or demos | B. Docs site |
| `packages/cli/`, `packages/core/`, `packages/mcp/`, `skills/`, `registry.json` or a component's list of files and dependencies | C. CLI and MCP in a fresh app |
| `tokens/`, `packages/tokens/` | `npm run build:tokens`, then A and B on a component that uses the token, in dark and light. D when it reaches native output |
| `components/*.spec.json`, `packages/core/src/native/`, `packages/cli/consumers/native/` | D. Native. B as well when the docs page shows the spec |
| Only docs text, comments or tests | Nothing to drive. Say so and stop |

`registry/werewolf/lib/` and the class lists are shared, and Vue, Svelte and Angular copy the React behavior. A bug in one framework is often in the others: try all four.

## 2. Set up once per worktree

```bash
npm ci                                        # skip when node_modules exists
npm run build:tokens                          # routes A and B read dist/tokens
npm exec --no -- playwright install chromium  # skip when Chromium is already there
```

If the browser download is blocked, set `CHROME_PATH` to any Chrome or Chromium. Routes A and B read it. `npm run test:consumers` (route C) does not: it needs Playwright's own Chromium.

## 3. Watch it fail, then watch it pass

A check that has only ever passed proves nothing.

1. Write the steps a person would take and the result they should see.
2. For a bug fix, run them on the old code first. This takes the uncommitted fix out and puts it back without touching other files:
   ```bash
   git diff -- registry/werewolf/ui/switch.tsx > /tmp/fix.patch
   git apply -R /tmp/fix.patch   # old code: the steps must fail, for the reason in the bug
   git apply /tmp/fix.patch      # the fix: the same steps must pass
   ```
   For a fix that is already committed, take the diff from its commit instead: `git diff <commit>^ <commit> -- <files>`.
   If the steps pass on the old code, they miss the bug. Change the steps, not the fix.
3. Then try to break it, with the cases from this list that fit the change:
   - Value: starts undefined, is cleared back to undefined, is empty, is set by the app after the first render.
   - Input: keyboard only (Tab, arrows, Space, Enter, Escape), touch at phone width, paste, a word still being composed.
   - State: disabled, invalid, loading, inside a form that is submitted and reset.
   - Children: added in front, removed, reordered; a very long label.
   - Look: dark and light, desktop and phone, focus ring, reduced motion.

## A. Component in a browser

The docs previews draw React only, so Vue and Svelte need the playground in `playground/`. It draws one scene file per framework against the source in `registry/`. Angular needs its own compiler, so the playground has no scene for it: install the components into a new Angular app, as below.

```bash
node .claude/skills/verify/playground/examples/switch.mjs   # about 10s; prints ok per framework and each screenshot path
```

For your change, copy the example into `playground/scratch/` (git-ignored) and edit it:

- `<name>.tsx`, `<name>.vue`, `<name>.svelte`: the same small app in each framework. Bind a value and print it, so the steps can tell what the app received from what the screen shows.
- `<name>.mjs`: the steps. `start()` from `../browser.mjs` gives `scene(file, { view, theme })` with `view` `desktop` or `phone` (touch) and `theme` `dark` or `light`. It returns the Playwright `page`, the `errors` the page logged and `shot(name)`. End with `stop()`.

Find controls by role and name, as a person would, and assert that `errors` is empty. Open the screenshots: a passing assertion does not see a clipped label. Every run starts its own server, so it always reads the current source.

For behavior that depends on the order of events or on time (pointer, keyboard, composition, a prop or the app changing halfway), write it once as data that the unit suites and Chromium both play: [interaction scenarios](interaction-scenarios.md). `examples/number-input.mjs` runs NumberInput's.

## B. Docs site

```bash
npm run dev   # keep it running in the background; http://localhost:3100
npm run check:render -w @werewolf-ui/docs -- http://localhost:3100/components/switch   # about 50s a page
```

`npm run dev` builds tokens and the registry only when it starts: restart it after changing `tokens/` or `registry.json`. `check:render` opens each page at desktop and phone width in dark and light, prints findings (exit 1 when there is one) and saves full-page screenshots. Findings are candidates, so compare them with the screenshot. Pages are in English at `/...` and in Vietnamese at `/vi/...`: check both when text changed.

To use a page, `docs(route, { view, theme })` from `playground/browser.mjs` works like `scene()`. For a motion change, `npm run motion-frames -w @werewolf-ui/docs -- <url> --click <selector>` saves the frames side by side.

## C. CLI and MCP in a fresh app

Quick try, about 20 seconds. Build, make an app outside the repository, then run the command you changed the way a user would:

```bash
npm run build:cli
cli=$PWD/packages/cli/dist/cli.mjs; app=$(mktemp -d)
cp -r packages/cli/consumers/fixtures/vite/. "$app"
cp packages/cli/consumers/fixtures/shared/{tsconfig.json,postcss.config.mjs} "$app"
cp packages/cli/consumers/fixtures/shared/Screen.tsx "$app/src/App.tsx"
cd "$app" && npm install --no-audit --no-fund
node "$cli" init --yes
node "$cli" add button input dialog agent-bridge --yes
npx vite build
```

Read what the command printed and wrote, run it a second time (nothing should change), and try the refusals: `add` over a component file you edited (`WW_CONFLICT`) and an unknown name (`WW_COMPONENT`). `node "$cli" lint` exits 1 here because the fixture's screen uses `min-h-screen`; that finding is expected.

MCP, from the same app. Change the last line to the tool you touched:

```bash
printf '%s\n' \
  '{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2025-06-18","capabilities":{},"clientInfo":{"name":"verify","version":"1"}}}' \
  '{"jsonrpc":"2.0","method":"notifications/initialized"}' \
  '{"jsonrpc":"2.0","id":2,"method":"tools/call","params":{"name":"get_component","arguments":{"name":"switch"}}}' \
  | node "$cli" mcp
```

Full gate, when `init`, `add`, packaging or the MCP server changed. It packs the CLI, installs it in real apps, builds them and drives them in Chromium:

```bash
WW_CONSUMER_FRAMEWORKS=vite npm run test:consumers   # about 90s; leave the variable out for Next.js as well
```

These apps are React. For a change to how Vue or Svelte files install, make a Vue or Svelte app by hand and run `add` in it.

For Angular, make the app with `npx @angular/cli@22 new try --style=css --defaults --skip-git` outside the repository (add `--ssr` to see hydration, and use `@21` for the older version), run `npx ng add tailwindcss --skip-confirmation` in it and add `"paths": { "@/*": ["./src/*"] }` to `compilerOptions` in `tsconfig.json`. Then run `init` and `add` with the built CLI, paste the Angular code of a docs page into `src/app/app.ts`, and look at `npx ng build` as well as `npx ng serve`.

## D. Native (iOS and Android)

Any machine can generate the code and compare it with what is committed:

```bash
npm run build:cli
WW_NATIVE_SKIP=1 node scripts/native-gate.mjs
git status --short packages/cli/consumers/native   # a listed file is generated output to read, then commit
```

Without `WW_NATIVE_SKIP`, the same script also compiles on each platform whose toolchain is present. A `skip:` line means that platform was not checked, and the script still exits 0. Set `WW_NATIVE_REQUIRE=ios` or `android` to make a missing toolchain fail. With both toolchains installed, `WW_NATIVE_PLATFORMS=ios` or `android` builds only that one.

The commands below come from `native.yml` and the snapshot harness. **They were not run when this skill was written.**

iOS, on a Mac with Xcode:

```bash
WW_NATIVE_REQUIRE=ios node scripts/native-gate.mjs
cd packages/cli/consumers/native/ios
xcodebuild test -scheme WerewolfNative -destination "platform=iOS Simulator,name=iPhone 16" -testLanguage en -testRegion US
```

Android, with JDK 21 and an Android SDK that has `android-37.0`:

```bash
WW_NATIVE_REQUIRE=android node scripts/native-gate.mjs
cd packages/cli/consumers/native/android
./gradlew verifyPaparazziDebug --no-daemon
```

A snapshot that differs is a look change: open the old and new picture. Record new ones (`TEST_RUNNER_WW_SNAPSHOT_RECORD=1` before `xcodebuild`, or `./gradlew recordPaparazziDebug`) only when the change is intended. Snapshots don't cover gestures, VoiceOver or TalkBack: the manual checklists are in `docs/release.md`.

On a machine without the toolchain, push only what AGENTS.md lets you push, read the **Native** workflow result on the pull request, and say that native was checked there and not by you.

## 4. Report

Say what you did and saw, not that it works:

- **Drove:** the steps, on which frameworks, widths and themes.
- **Saw:** the result, with the screenshot paths. For a fix, what the old code did.
- **Not checked:** every route or platform you skipped, and why.

If anything failed, say that first. When a screenshot or a snapshot changed, it is a UI change: AGENTS.md (Workflow, step 5) says to show Joey before pushing.

Stop the servers you started. Update this file when one of its commands fails or a step is missing, in the same branch.
