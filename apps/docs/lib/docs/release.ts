// CLI_VERSION, CLI_CATALOG and RELEASES match the published npm package.
// A registry item added after that publish is installed by its registry URL until the publish PR moves all three together.
import { components } from "@/lib/nav"
import { registryItemUrl } from "@/lib/site-url.mjs"

/** The version `latest` points to on npm. */
export const CLI_VERSION = "0.2.5"

/** Every registry item packed into CLI_VERSION (`data/manifest.json`), components and support items alike. */
export const CLI_CATALOG: readonly string[] = [
  "accordion", "agent-bridge", "alert", "alert-dialog", "attachment-preview", "avatar", "avatar-stack", "badge", "behaviors", "bottom-nav",
  "breadcrumb", "button", "button-group", "calendar", "card", "carousel", "chart", "checkbox", "checklist", "citation", "code-block",
  "collapsible", "color-picker", "combobox", "command", "composer", "context-menu", "conversation-list", "copy-button", "counter", "data-trend",
  "date-picker",
  "dialog", "dropdown-menu", "emoji-picker", "empty-state", "field", "file-upload", "group-avatar",
  "hover-card", "image", "input", "kbd", "label", "link", "list", "logo", "material", "message-actions", "message-bubble",
  "message-list", "metadata", "navbar", "number-input", "otp-input", "pagination", "phone-input", "popover", "progress",
  "radio-group", "rating", "resizable-panels", "rich-text-editor", "scroll-area", "select", "separator", "sheet",
  "sidebar", "skeleton", "slider", "sortable-list", "spinner", "stepper", "switch", "table", "tabs", "textarea",
  "time-picker", "timeline", "toast", "toggle", "toggle-group", "token", "tokenizer", "tokens", "tool-call", "toolbar", "tooltip", "tree",
  "utils",
]

export type Release = { version: string; date: string }

/** Published versions, newest first. Dates are the npm publish dates (UTC). */
export const RELEASES: readonly Release[] = [
  { version: "0.2.5", date: "2026-12-31" },
  { version: "0.2.4", date: "2026-12-27" },
  { version: "0.2.3", date: "2026-12-25" },
  { version: "0.2.2", date: "2026-12-23" },
  { version: "0.2.1", date: "2026-12-23" },
  { version: "0.2.0", date: "2026-12-21" },
  { version: "0.1.0", date: "2026-12-13" },
  { version: "0.1.0-beta.9", date: "2026-12-11" },
  { version: "0.1.0-beta.8", date: "2026-12-10" },
  { version: "0.1.0-beta.7", date: "2026-12-05" },
  { version: "0.1.0-beta.6", date: "2026-12-01" },
  { version: "0.1.0-beta.5", date: "2026-11-29" },
  { version: "0.1.0-beta.4", date: "2026-11-27" },
  { version: "0.1.0-beta.3", date: "2026-11-19" },
  { version: "0.1.0-beta.2", date: "2026-11-13" },
  { version: "0.1.0-beta.1", date: "2026-11-04" },
  { version: "0.1.0-beta.0", date: "2026-11-03" },
  { version: "0.1.0-alpha.4", date: "2026-10-29" },
  { version: "0.1.0-alpha.3", date: "2026-10-25" },
  { version: "0.1.0-alpha.2", date: "2026-10-24" },
  { version: "0.1.0-alpha.1", date: "2026-10-16" },
  { version: "0.1.0-alpha.0", date: "2026-10-13" },
]

/** Components on the site that the published CLI does not know yet, A to Z by title. */
export const componentsNewerThanCli = () =>
  components
    .filter((c) => !CLI_CATALOG.includes(c.name))
    .sort((a, b) => a.title.localeCompare(b.title, "en"))

/** The frameworks the published CLI installs into. A new framework joins in the PR that publishes its support. */
export const CLI_FRAMEWORKS: readonly string[] = ["react", "vue", "svelte", "angular"]

/** True when the published CLI can `add` the component. */
export const inCliCatalog = (name: string) => CLI_CATALOG.includes(name)

/**
 * The command a component page shows. A component newer than the published CLI installs from its registry URL, so the
 * page never promises an `add` that answers WW_COMPONENT.
 */
export const installCommand = (name: string, framework: "react" | "vue" | "svelte" | "angular" = "react") =>
  inCliCatalog(name) && CLI_FRAMEWORKS.includes(framework) ? `npx werewolf-ui add ${name}` : `npx werewolf-ui add ${registryItemUrl(name, undefined, framework)}`
