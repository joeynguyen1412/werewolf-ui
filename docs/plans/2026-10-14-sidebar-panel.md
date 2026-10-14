# Sidebar panel implementation plan

Goal: keep the existing Sidebar and add a panel example with its toggle beside a placeholder logo inside the header. Joey requests a draft PR after local implementation and dev-server review.

Architecture: add an optional `variant="panel"` to Sidebar. SidebarBrand composes a logo, a name and SidebarTrigger. SidebarGroup uses the existing disclosure dependency for nested navigation. The current default appearance and public props keep their behavior.

- Add behavioral tests for the internal header toggle, collapsed recovery, nested sections and mobile dismissal.
- Implement the optional panel, its brand header and nested group using existing tokens, icons, tooltips and disclosure motion.
- Add the panel to the shared preview tree and example scope, keep the default example, and update the draft spec and registry metadata.
- Run component tests, all workspace tests and the docs typecheck/build. Check the live preview on desktop and mobile, then leave the dev server running for Joey.

The rail reserves one control width. The toggle replaces the logo while collapsed; expanding restores the logo beside the toggle. Collapsed desktop panel groups expose nested destinations in a side flyout on hover or activation. Default rail groups expand the sidebar on activation. On mobile the header toggle closes the sheet. A compact mobile rail retains an internal opener. No new token or dependency is required. Existing approved motion and reduced-motion behavior carry through.
