# Werewolf UI

Werewolf UI is a design system for apps built with coding agents like Cursor and Claude Code. The Werewolf CLI, published on npm as `werewolf-ui`, sets it up in your app, adds components and runs an offline MCP server. Run `npx werewolf-ui --version` to see which version you have. Component APIs remain draft.

## What is Werewolf UI

Werewolf UI gives you semantic design tokens, JSON component specs, React components (many with Vue, Svelte, Angular, SwiftUI and Jetpack Compose versions), design rules your agent reads before it writes UI, and an MCP server that runs on your computer.

You can run the CLI as `werewolf-ui` or `wolf`.

## Quick start

In a React app (Node 20 or newer, React 19, Tailwind CSS v4), a Vue or Nuxt app with Vue 3, where `add` installs the Vue version, a Svelte or SvelteKit app with Svelte 5, where it installs the Svelte version, or an Angular 21 or 22 app, where it installs the Angular version:

```bash
npx werewolf-ui init
npx werewolf-ui add button
```

`init` writes the config, the design tokens and the agent rules. `add` installs one or more components.

For a SwiftUI or Jetpack Compose app:

```bash
npx werewolf-ui init --platform ios
npx werewolf-ui add button --platform ios
npx werewolf-ui init --platform android --module app
npx werewolf-ui add button --platform android
```

`init --platform` writes `werewolf.json`, the seed, the native token files and the runtime. `add --platform` writes the component into your project and does not run a package manager. If a component has no version for that platform, the CLI says so with `WW_NATIVE_UNSUPPORTED`. The baseline is iOS 16 (Xcode 15) and Android minSdk 24.

[Get Started](https://www.werewolf-ui.dev/docs/installation)

## Docs

- Docs: [https://www.werewolf-ui.dev](https://www.werewolf-ui.dev)
- Installation: [https://www.werewolf-ui.dev/docs/installation](https://www.werewolf-ui.dev/docs/installation)
- Components: [https://www.werewolf-ui.dev/components](https://www.werewolf-ui.dev/components)
- CLI reference: [https://www.werewolf-ui.dev/docs/cli](https://www.werewolf-ui.dev/docs/cli)
- llms.txt: [https://www.werewolf-ui.dev/llms.txt](https://www.werewolf-ui.dev/llms.txt)

## MCP

Start the MCP server from your app directory:

```bash
npx werewolf-ui mcp
```

Use `--cwd` to point it at another directory. Your MCP client needs Node 20 or newer and `npx` on its PATH. Stdout carries protocol traffic only.

Tools: `list_components`, `search`, `get_component`, `generate_theme`, `lint`, `check_page`, `operate_page`, `get_skill_file`.

To connect a client and see each tool, read [AI agents and MCP](https://www.werewolf-ui.dev/docs/agents).

## More commands

```bash
npx werewolf-ui --help
npx werewolf-ui <command> --help
npx werewolf-ui add https://www.werewolf-ui.dev/r/button.json
npx werewolf-ui@latest update
npx werewolf-ui theme --accent "<hex>"
npx werewolf-ui lint src --fix
npx werewolf-ui tokens build --platform ios --out exported-tokens
npx werewolf-ui docs button
npx werewolf-ui check http://localhost:3000/
```

Most commands accept `--yes` and `--json`. With `--json`, a command prints one result document on stdout. The full list of options and exit codes is in the [CLI reference](https://www.werewolf-ui.dev/docs/cli).

## License

MIT. See the [license terms](https://www.werewolf-ui.dev/terms#section-2).

## Changelog

[https://www.werewolf-ui.dev/docs/changelog](https://www.werewolf-ui.dev/docs/changelog)
