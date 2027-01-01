# Security policy

## Report a vulnerability

Please don't open a public issue, discussion or pull request for a security problem.

[Report it privately on GitHub](https://github.com/joeynguyen1412/werewolf-ui/security/advisories/new). If you can't use GitHub, write to [support@werewolf-ui.dev](mailto:support@werewolf-ui.dev) with "Security" in the subject.

A useful report includes:

- the version (`npx werewolf-ui --version`) and the framework or platform
- what an attacker can do, and what they need to do it
- the steps or a small project that shows the problem

You get an answer in the same place you reported it. Please keep the problem private until a fixed version is published. If you want credit in the advisory, say how you would like to be named.

## Supported versions

Fixes go into the next version of [`werewolf-ui`](https://www.npmjs.com/package/werewolf-ui) on npm. Older versions are not patched, so update to `latest` first.

Components are copied into your app, so a fixed component reaches you only when you update it. `npx werewolf-ui@latest update` lists the web components that are behind, and `--apply` writes the ones you have not edited.

## What is covered

- the `werewolf-ui` CLI and its MCP server
- the components, tokens and design skill in this repository
- the docs site and registry at `www.werewolf-ui.dev`

For a problem in a dependency, report it to that project first. Tell us too if Werewolf UI makes it reachable.
