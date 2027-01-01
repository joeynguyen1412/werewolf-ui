# Contributing to Werewolf UI

Thanks for your interest in Werewolf UI. This page covers how to report a problem, propose a change and get a pull request merged.

## Where to go

| You want to | Go to |
| --- | --- |
| Ask a question or show what you built | [Discussions](https://github.com/joeynguyen1412/werewolf-ui/discussions) |
| Report a bug | [Bug report](https://github.com/joeynguyen1412/werewolf-ui/issues/new?template=bug_report.yml) |
| Propose a component or a prop | [Component request](https://github.com/joeynguyen1412/werewolf-ui/issues/new?template=component_request.yml) |
| Report a security problem | [SECURITY.md](SECURITY.md), never a public issue |
| Find something to work on | [Good first issues](https://github.com/joeynguyen1412/werewolf-ui/issues?q=is%3Aissue+is%3Aopen+label%3A%22good+first+issue%22) |

## Before you write code

- **Open a pull request directly** for docs fixes, tests, and small bug fixes that make a component do what its spec or docs already say.
- **Open an issue first** for a new component, a new prop, a token change, a new dependency or anything that changes how a component looks. These are design decisions, and agreeing on them first saves you from building something that can't be merged.
- **Comment on an issue** before you start on it, so two people don't do the same work.

Everything in this repository is MIT. Templates (the paid apps, blocks and effects) live in a separate repository, so please don't add code from them here.

## Set up

You need Node 20 or newer. Fork the repository, clone your fork, then:

```bash
npm ci
npm run build:cli     # catalog and CLI, needed by the core and CLI tests
npm run dev           # docs site at http://localhost:3100
```

## Rules that reviews check

- Colors, spacing, radius, type and motion come from tokens. No hardcoded values, no invented token names and no `dark:` variants.
- React, Vue, Svelte and Angular stay in step: same props, classes, `data-slot` parts and ARIA.
- A component that changes visible state has motion, and respects reduced motion.
- Don't copy code, text or assets from another design system, and don't name one as a source in code, docs or commits.
- Check the license of a new dependency and name it in the pull request.
- Docs are in plain English, with no em dash.

The full rules are in [DESIGN.md](DESIGN.md) and the "Hard rules" section of [AGENTS.md](AGENTS.md).

## Changing a component

A change to a prop or to behavior usually touches these files. Use a recent pull request for the same component as a guide.

| Part | Where |
| --- | --- |
| Spec: props, anatomy, states, token bindings, accessibility | `components/<name>.spec.json` |
| React, the reference version | `registry/werewolf/ui/<name>.tsx` |
| Vue | `registry/werewolf/vue/ui/<name>/` ([conventions](packages/vue/README.md)) |
| Svelte | `registry/werewolf/svelte/ui/<name>/` ([conventions](packages/svelte/README.md)) |
| Angular | `registry/werewolf/angular/ui/<name>.ts` ([conventions](packages/angular/README.md)) |
| React and spec tests | `apps/docs/test/<name>.test.tsx` |
| Parity tests against React | `packages/vue/test/`, `packages/svelte/test/`, `packages/angular/test/` |
| Vietnamese text of the spec | `apps/docs/lib/dictionaries/vi-copy/specs/<name>.json` |

- **Vietnamese text.** A test fails when a new prop has no entry there. If you don't write Vietnamese, put the English text in and say so in the pull request.
- **SwiftUI and Compose.** Native components are generated from the spec. For a web-only prop, add its name to `native.deferred.props` in the spec and the generated code stays as it is.

## Test

Run the checks for what you changed. CI runs all of them.

```bash
npm test -w @werewolf-ui/docs       # React components, specs, docs
npm test -w @werewolf-ui/vue        # Vue
npm test -w @werewolf-ui/svelte     # Svelte
npm test -w @werewolf-ui/angular    # Angular
npm test -w @werewolf-ui/core       # specs, lint, native code generation
npm run verify                      # CLI build, every test, docs typecheck
```

Look at the component in a browser too, in dark and light mode and with the keyboard. Fix a failing check by changing the code, not by loosening the test.

## Open a pull request

1. Name the branch `<type>/<topic>`, with `feat`, `fix`, `docs` or `chore` as the type: `fix/slider-rtl`.
2. Write commit messages as [Conventional Commits](https://www.conventionalcommits.org): `fix(slider): follow a right-to-left page`.
3. Keep one change per pull request, and open it as a draft until it is ready for review.
4. In the description, say what changed, why, and which tests you ran. Add screenshots in dark and light mode for anything visual.
5. Link the issue with `Closes #<number>`.

The maintainer, [Joey](https://github.com/joeynguyen1412), reviews and merges.

## Working with a coding agent

Coding agents are welcome here. Point yours at [AGENTS.md](AGENTS.md) for the rules and the repository map. Its "Workflow" section is written for the maintainer's own agents, so from a fork follow this page for branches, pushes and approval. Read and run what your agent writes before you open the pull request: you are the one who answers the review.

## License

By contributing, you agree that your contribution is licensed under the [MIT License](LICENSE) of this repository.
