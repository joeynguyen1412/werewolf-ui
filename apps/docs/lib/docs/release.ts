// What the published CLI on npm contains. `npx werewolf-ui add` installs from the catalog packed into the CLI, so a
// component that reached the registry after the last release is only installable through its registry URL until the
// next one. Update these three values in the same PR that publishes a new version.
import { components } from "@/lib/nav"
import { registryItemUrl } from "@/lib/site-url.mjs"

/** The version `latest` and `beta` point to on npm. */
export const CLI_VERSION = "0.1.0-beta.0"

/**
 * Said on every docs line that describes `--color-mode` or `colorMode`: PR 300 merged after 0.1.0-beta.0 was staged.
 * The release that ships color modes deletes this and its uses.
 */
export const COLOR_MODE_NEXT_CLI = {
  en: "Color modes (`--color-mode`, `colorMode`) come with the next CLI version after 0.1.0-beta.0, not in 0.1.0-beta.0, where dark is always the default mode.",
  vi: "Chế độ màu (`--color-mode`, `colorMode`) có từ phiên bản CLI tiếp theo sau 0.1.0-beta.0, chưa có trong 0.1.0-beta.0, bản này luôn mặc định chế độ tối.",
} as const

/** Every registry item packed into CLI_VERSION (`data/manifest.json`), components and support items alike. */
export const CLI_CATALOG: readonly string[] = [
  "accordion", "alert", "alert-dialog", "attachment-preview", "avatar", "avatar-stack", "badge", "bottom-nav",
  "breadcrumb", "button", "button-group", "calendar", "card", "carousel", "chart", "checkbox", "checklist", "code-block",
  "color-picker", "combobox", "command", "composer", "context-menu", "conversation-list", "counter", "data-trend",
  "date-picker",
  "dialog", "dropdown-menu", "emoji-picker", "empty-state", "field", "file-upload", "filter-bar", "group-avatar",
  "hover-card", "image", "input", "kbd", "label", "link", "logo", "material", "message-actions", "message-bubble",
  "message-list", "metadata", "navbar", "number-input", "otp-input", "pagination", "popover", "progress",
  "radio-group", "rating", "resizable-panels", "rich-text-editor", "scroll-area", "select", "separator", "sheet",
  "sidebar", "skeleton", "slider", "sortable-list", "spinner", "stepper", "switch", "table", "tabs", "textarea",
  "time-picker", "timeline", "toast", "toggle", "toggle-group", "token", "tokenizer", "tokens", "tooltip", "utils",
]

export type Release = { version: string; date: string }

/** Published versions, newest first. Dates are the npm publish dates (UTC). */
export const RELEASES: readonly Release[] = [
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

/** True when the published CLI can `add` the component. */
export const inCliCatalog = (name: string) => CLI_CATALOG.includes(name)

/**
 * The command a component page shows. A component newer than the published CLI installs from its registry URL, so the
 * page never promises an `add` that answers WW_COMPONENT.
 */
export const installCommand = (name: string) =>
  inCliCatalog(name) ? `npx werewolf-ui add ${name}` : `npx werewolf-ui add ${registryItemUrl(name)}`
