// What the published CLI on npm contains. `npx werewolf-ui add` installs from the catalog packed into the CLI, so a
// component that reached the registry after the last release is only installable through its registry URL until the
// next one. Update these three values in the same PR that publishes a new version.
import { components } from "@/lib/nav"

/** The version `latest` and `alpha` point to on npm. */
export const CLI_VERSION = "0.1.0-alpha.1"

/** Every registry item packed into CLI_VERSION (`data/manifest.json`), components and support items alike. */
export const CLI_CATALOG: readonly string[] = [
  "accordion", "alert", "alert-dialog", "avatar", "badge", "bottom-nav", "breadcrumb", "button", "calendar", "card",
  "checkbox", "color-picker", "combobox", "command", "context-menu", "data-trend", "date-picker", "dialog",
  "dropdown-menu", "empty-state", "field", "hover-card", "image", "input", "kbd", "label", "link", "material",
  "metadata", "number-input", "pagination", "popover", "progress", "radio-group", "rating", "scroll-area", "select",
  "separator", "sheet", "sidebar", "skeleton", "slider", "spinner", "stepper", "switch", "table", "tabs", "textarea",
  "toast", "toggle", "toggle-group", "token", "tokenizer", "tokens", "tooltip", "utils",
]

export type Release = { version: string; date: string }

/** Published versions, newest first. Dates are the npm publish dates (UTC). */
export const RELEASES: readonly Release[] = [
  { version: "0.1.0-alpha.1", date: "2026-10-16" },
  { version: "0.1.0-alpha.0", date: "2026-10-13" },
]

/** Components on the site that the published CLI does not know yet, A to Z by title. */
export const componentsNewerThanCli = () =>
  components
    .filter((c) => !CLI_CATALOG.includes(c.name))
    .sort((a, b) => a.title.localeCompare(b.title, "en"))
