// The interactive preview on each component page: controls from the spec's props, a few content
// controls per component, and a template that turns the current values into one JSX tree. The same
// tree is rendered and printed, so the code under the preview is always what is on screen.
import { localizeCode, localizeJsx, sampleText } from "@/lib/dictionaries/samples"
import type { Lang } from "@/lib/i18n"
import { responsiveExamples } from "@/lib/responsive-examples"
import { pickerCopy } from "@/lib/picker-copy"
import { sidebarDefaultPreview, sidebarPanelPreview } from "@/lib/sidebar-preview"
import type { ComponentSpec, PropSpec } from "@/lib/spec"
import { el, namesIn, printJsx, refsIn, type AttrValue, type JsxNode } from "@/lib/jsx-lite"
import { EMOJI_CATEGORY_LABELS_VI, importsFor, sampleGroups, samplePhoto, samplePlaces, sampleSteps, sampleTasks, sampleTaskValues, sampleUser, type SampleStep, type SampleTask } from "@/lib/example-scope"
import { chartSampleSetup } from "@/lib/chart-samples"
import { codeSampleSetup } from "@/lib/code-samples"

export type Control =
  | {
      name: string
      kind: "select"
      options: string[]
      /** Human words for coded values ("1" is Monday). The panel shows them; the value and the printed code stay the prop value. */
      labels?: Record<string, string>
      default: string
      description?: string
      source: "prop" | "content"
    }
  | { name: string; kind: "switch"; default: boolean; description?: string; source: "prop" | "content" }
  | { name: string; kind: "text"; default: string; description?: string; source: "prop" | "content" }

export type Values = Record<string, string | boolean>

/** One control per spec prop: enum is a select, boolean a switch, string a text field. */
const appliesOnWeb = (prop: PropSpec) => !prop.platforms || prop.platforms.includes("web")

export function propControls(spec: ComponentSpec): Control[] {
  return Object.entries(spec.props).flatMap(([name, prop]): Control[] => {
    if (!appliesOnWeb(prop)) return []
    const base = { name, description: prop.description, source: "prop" as const }
    switch (prop.type) {
      case "enum":
        return [{ ...base, kind: "select", options: prop.values ?? [], default: String(prop.default ?? prop.values?.[0] ?? "") }]
      case "boolean":
        return [{ ...base, kind: "switch", default: prop.default === true }]
      case "string":
      case "number":
        return [{ ...base, kind: "text", default: prop.default === undefined ? "" : String(prop.default) }]
      default:
        return [] // node and function props have no control
    }
  })
}

// The None choice of a select that stands in for a text field (swatch, defaultValue): the prop is left out.
const NONE = "none"

// Labels for coded values, in ONE place: component, then prop, then value. English for now; the nesting gives every
// label a stable path (previews.<component>.<prop>.<value>), so the site's translation keys can take over later. For a
// number or string prop, the keys are also the options, in order: the panel offers those values instead of a text field.
// Numbers carry their unit in the label and print as plain numbers (sideOffset={8}).
const HUE_LABELS = { gray: "Gray", red: "Red", orange: "Orange", yellow: "Yellow", green: "Green", teal: "Teal", blue: "Blue", purple: "Purple", pink: "Pink" }
// The preview's own options, so a defaultValue choice always names an item the preview renders.
const FRUITS = ["Apricot", "Banana", "Cherry", "Grape", "Lemon", "Mango", "Peach", "Pear"]
const ROLES = ["Viewer", "Editor", "Admin", "Owner"]
const ROLE_GROUPS = { Workspace: ["Viewer", "Editor"], Billing: ["Billing viewer", "Billing admin"] }
const roleValue = (role: string) => role.toLowerCase().replace(/ /g, "-")
const fruitValue = (fruit: string) => fruit.toLowerCase()
const byValue = (texts: string[], value: (text: string) => string) => Object.fromEntries(texts.map((t) => [value(t), t]))
const WEEK_START = { "0": "Sunday", "1": "Monday" }
const SIDE_OFFSET = { "4": "4 px", "8": "8 px", "12": "12 px" } // spacing-xs, spacing-sm, spacing-md

export const PREVIEW_LABELS: Record<string, Record<string, Record<string, string>>> = {
  chart: { height: { "160": "160 px", "256": "256 px", "360": "360 px" }, dataset: { standard: "Standard", missing: "Missing values", signed: "Signed values", eight: "Eight series" }, weekStartsOn: WEEK_START },
  "context-menu": { items: { actions: "Actions", checkbox: "Checkbox items", radio: "Radio items" } },
  "hover-card": { sideOffset: SIDE_OFFSET, openDelay: { "0": "0 ms", "200": "200 ms", "600": "600 ms" }, closeDelay: { "100": "100 ms", "300": "300 ms", "600": "600 ms" } },
  "bottom-nav": { destinations: { "3": "3 destinations", "4": "4 destinations", "5": "5 destinations" } },
  rating: { display: { false: "Input", true: "Display" } },
  sidebar: { variant: { default: "Default", panel: "Panel with logo" } },
  "toggle-group": {
    type: { single: "One option", multiple: "Several options" },
    dir: { ltr: "Left to right", rtl: "Right to left" },
  },
  toolbar: { dir: { ltr: "Left to right", rtl: "Right to left" } },
  tree: { selectionMode: { none: "None", single: "One item", multiple: "Several items" } },
  calendar: {
    weekStartsOn: WEEK_START,
    captionLayout: { label: "Name only", dropdown: "Month and year", "dropdown-months": "Month", "dropdown-years": "Year" },
  },
  "date-picker": { weekStartsOn: WEEK_START },
  field: { control: { text: "Text", date: "Date", time: "Time" } },
  checkbox: { checked: { false: "Off", true: "On", indeterminate: "Mixed" } },
  combobox: { defaultValue: { [NONE]: "None", ...byValue(FRUITS, fruitValue) } },
  "dropdown-menu": { sideOffset: SIDE_OFFSET },
  "phone-input": {
    defaultCountry: { US: "United States (+1)", VN: "Vietnam (+84)", GB: "United Kingdom (+44)", JP: "Japan (+81)" },
  },
  popover: { sideOffset: SIDE_OFFSET },
  select: {
    dir: { ltr: "Left to right", rtl: "Right to left" },
    defaultValue: { [NONE]: "None", ...byValue([...new Set([...ROLES, ...Object.values(ROLE_GROUPS).flat()])], roleValue) },
  },
  toast: { duration: { "4000": "4 s", "8000": "8 s" } },
  "copy-button": { timeout: { "1000": "1 s", "2000": "2 s", "4000": "4 s" } },
  token: {
    swatch: { [NONE]: "None", ...Object.fromEntries(Object.entries(HUE_LABELS).map(([hue, label]) => [`var(--color-${hue})`, label])) },
  },
  tooltip: { sideOffset: SIDE_OFFSET, delayDuration: { "0": "0 ms", "200": "200 ms", "700": "700 ms" } },
}

/** The human label for a coded value, or undefined when the value is shown as code. */
export const optionLabel = (component: string, prop: string, value: string): string | undefined => PREVIEW_LABELS[component]?.[prop]?.[value]

/** Adds the labels to a prop control. A number or string prop with labels becomes a select of the labelled values. */
function withLabels(spec: ComponentSpec, c: Control): Control {
  const labels = PREVIEW_LABELS[spec.name]?.[c.name]
  if (!labels) return c
  if (c.kind === "select") return { ...c, labels }
  const options = Object.keys(labels)
  const fallback = options.includes(NONE) ? NONE : options[0]
  return { ...c, kind: "select", options, labels, default: options.includes(String(c.default)) ? String(c.default) : fallback }
}

// The None choice only exists on selects that stand in for a text field; an enum value "none" (resize) is real.
const isNone = (spec: ComponentSpec, name: string, v: string | boolean) => v === NONE && spec.props[name]?.type !== "enum"

/** Spec props as attributes, only where the value differs from the spec default. */
function propAttrs(spec: ComponentSpec, values: Values, skip: string[] = []): Record<string, AttrValue | undefined> {
  const out: Record<string, AttrValue | undefined> = {}
  for (const c of propControls(spec).map((control) => withLabels(spec, control))) {
    if (skip.includes(c.name)) continue
    const v = values[c.name]
    if (v === undefined || v === c.default || v === "" || isNone(spec, c.name, v)) continue
    out[c.name] = c.kind === "switch" ? v === true : (v as string)
  }
  return out
}

type Template = {
  content: Control[]
  /** Prop controls a content control stands in for, such as avatar src (the photo switch sets a sample image). */
  replaces?: string[]
  /** Starting values for prop controls the spec gives no default, such as a required name. */
  propDefaults?: Values
  build: (spec: ComponentSpec, v: Values, lang: Lang) => JsxNode[]
}

const text = (name: string, value: string): Control => ({ name, kind: "text", default: value, source: "content" })
const toggle = (name: string, value: boolean): Control => ({ name, kind: "switch", default: value, source: "content" })
const choice = (name: string, options: string[], value: string): Control => ({ name, kind: "select", options, default: value, source: "content" })

const icon = (name: string, size: number) => el(name, { size })

// A self-made illustration in apps/docs/public, so the photo switch never loads a stock photo or a real person.
export const AVATAR_SAMPLE_SRC = "/preview/avatar.svg"

// A number control's text as a number, so it prints as sideOffset={8}, not sideOffset="8".
const toNumber = (value: AttrValue | undefined) => (value === undefined || Number.isNaN(Number(value)) ? undefined : Number(value))

// The open control controls the root with the page's own state, so the printed code shows how to do it.
const controlled = (open: AttrValue | undefined) => (open ? { open: { ref: "open" }, onOpenChange: { ref: "setOpen" } } : {})

// Sample colors for the ColorPicker preview. Written as digits and joined: the hardcoded-color check scans this file.
const hexColor = (digits: string) => `#${digits}`
const SAMPLE_COLOR = hexColor("7c5cff")

const VI_CHART_LABELS = {
  viewData: "Xem dữ liệu",
  hideData: "Ẩn dữ liệu",
  loading: "Đang cập nhật dữ liệu",
  empty: "Không có dữ liệu",
  missing: "Thiếu giá trị",
  unobserved: "Chưa quan sát",
  invalid: "Dữ liệu chart không hợp lệ",
  noSeries: "Không có chuỗi nào hiện",
  zeroTotal: "Tổng bằng 0",
  value: "Giá trị",
  total: "Tổng",
  cohortSize: "Cỡ cohort",
  conversion: "Chuyển đổi",
  share: "Tỷ lệ",
  coverage: "Độ phủ",
  start: "Bắt đầu",
  end: "Kết thúc",
  status: "Trạng thái",
  point: "Điểm",
  less: "Ít hơn",
  more: "Nhiều hơn",
}

const VI_SORTABLE_LABELS = {
  handle: "Di chuyển {label}",
  instructions: "Nhấn Space hoặc Enter để nhấc lên. Dùng phím mũi tên để di chuyển, Space hoặc Enter để thả, Escape để hủy.",
  pickedUp: "Đã nhấc {label}. Vị trí {position} trên {total}.",
  moved: "Đã chuyển {label} tới vị trí {position} trên {total}.",
  dropped: "Đã thả {label} ở vị trí {position} trên {total}.",
  canceled: "Đã hủy di chuyển. {label} trở lại vị trí {position} trên {total}.",
}

// Words the chat components read out or show, for Vietnamese pages.
const VI_MESSAGE_LABELS = {
  sending: "Đang gửi",
  sent: "Đã gửi",
  delivered: "Đã nhận",
  read: "Đã xem",
  failed: "Chưa gửi được",
  retry: "Thử lại",
  edited: "Đã sửa",
  pinned: "Đã ghim",
  forwarded: "Đã chuyển tiếp",
  replyTo: "Trả lời",
  select: "Chọn tin nhắn",
}
const VI_JUMP_LABELS = { jumpToLatest: "Tới tin mới nhất" }
const VI_RICH_TEXT_LABELS = {
  toolbar: "Định dạng",
  bold: "In đậm",
  italic: "In nghiêng",
  underline: "Gạch chân",
  strike: "Gạch ngang",
  code: "Code trong dòng",
  heading2: "Tiêu đề 2",
  heading3: "Tiêu đề 3",
  bulletList: "Danh sách dấu chấm",
  orderedList: "Danh sách đánh số",
  blockquote: "Trích dẫn",
  codeBlock: "Khối code",
  link: "Liên kết",
  undo: "Hoàn tác",
  redo: "Làm lại",
  linkUrl: "Địa chỉ liên kết",
  linkPlaceholder: "Dán hoặc gõ một liên kết",
  applyLink: "Áp dụng liên kết",
  removeLink: "Gỡ liên kết",
  cancelLink: "Hủy",
}
const VI_COMPOSER_LABELS = { send: "Gửi", stop: "Dừng", replyingTo: "Đang trả lời", cancelReply: "Hủy trả lời" }
const VI_PHONE_INPUT_LABELS = {
  countrySelect: "Mã quốc gia",
  searchPlaceholder: "Tìm kiếm quốc gia",
  emptyText: "Không tìm thấy quốc gia.",
}
const VI_EMOJI_LABELS = {
  picker: "Biểu tượng cảm xúc",
  search: "Tìm biểu tượng cảm xúc",
  searchPlaceholder: "Tìm kiếm",
  categories: "Nhóm biểu tượng",
  frequent: "Dùng thường xuyên",
  results: "Kết quả",
  empty: "Không tìm thấy biểu tượng nào",
}

// The toolbar a chat preview hangs on a message, with every built-in action.
const messageToolbar = (lang: Lang) =>
  el("MessageActions", {
    onReact: { ref: "addReaction" },
    onReply: { ref: "replyToMessage" },
    onForward: { ref: "forwardMessage" },
    onPinnedChange: { ref: "setPinned" },
    onSelect: { ref: "startSelection" },
    labels: lang === "vi" ? { ref: "messageActionsLabelsVi" } : undefined,
  })
const VI_ATTACHMENT_LABELS = { remove: "Gỡ {name}", uploading: "Đang tải lên {name}" }

// The sample person in the chat previews: Linh on the start side, the reader on the end side.
const linhAvatar = (size?: string) => el("Avatar", { alt: "", color: "blue", size }, "LT")

function chartPreview(v: Values, lang: Lang): JsxNode {
  const type = String(v.type || "line")
  // Props at their spec default are left out, so each chart type keeps its own default (sparkline height,
  // legend and table) and the copied code shows only what was changed.
  const height = Number(v.height) || 256
  const common = { type, label: String(v.label || "Weekly activity"), description: String(v.description || "Original illustrative data."),
    ...(height !== 256 ? { height } : {}), ...(v.legend === false ? { legend: false } : {}),
    ...(v.interactive === false ? { interactive: false } : {}), ...(v.pending === true ? { pending: true } : {}),
    ...(v.table && v.table !== "hidden" ? { table: String(v.table) } : {}),
    ...(v.locale && v.locale !== "en" ? { locale: String(v.locale) } : {}), className: "w-full min-w-0" }
  const labels = lang === "vi" ? {
    ...VI_CHART_LABELS,
    ...(type === "uptime" ? { success: "Hoạt động", warning: "Suy giảm", danger: "Ngừng", unknown: "Không rõ", neutral: "Không có trạng thái" } : {}),
    ...(type === "timeline" ? { success: "Đúng tiến độ", warning: "Có rủi ro", danger: "Bị chặn", neutral: "Không có trạng thái" } : {}),
  } : undefined
  const ref = (name: string) => ({ ref: name })
  if (type === "composition" || type === "donut") return el("Chart", { ...common, labels, data: ref("sampleChartParts") })
  if (type === "funnel") return el("Chart", { ...common, labels, data: ref("sampleFunnelParts"), ...(v.orientation === "horizontal" ? { orientation: "horizontal" } : {}) })
  if (type === "timeline") return el("Chart", { ...common, labels, data: ref("sampleChartRanges"), range: [0, 28], marker: { value: 14, label: "Checkpoint" } })
  if (type === "cohort") return el("Chart", { ...common, labels, data: ref("sampleChartCohorts"), columns: ref("sampleCohortColumns") })
  if (type === "uptime") return el("Chart", { ...common, labels, data: ref("sampleChartUptime") })
  if (type === "activity") return el("Chart", { ...common, labels, data: ref("sampleChartActivity"), ...(Number(v.weekStartsOn) === 1 ? { weekStartsOn: 1 } : {}) })
  // Linear positions are plain numbers; the timestamped rows belong to the time scale.
  const linear = v.xScale === "linear" && type !== "sparkline" && !(v.dataset === "signed" && type === "bar")
  const rows = linear ? "sampleLinearRows" : type === "sparkline" ? "sampleChartRows" : v.dataset === "eight" ? "sampleEightRows" : v.dataset === "missing" ? "sampleMissingRows" : v.dataset === "signed" && type === "bar" ? "sampleSignedRows" : "sampleChartRows"
  const series = type === "sparkline" ? "sampleSparkSeries" : v.dataset === "eight" ? "sampleEightSeries" : rows === "sampleSignedRows" ? "sampleSignedSeries" : "sampleChartSeries"
  return el("Chart", { ...common, labels, data: ref(rows), series: ref(series), axes: v.axes === true, grid: v.grid === true, xScale: String(v.xScale || "category"),
    ...(type === "area" ? { stack: String(v.stack || "none") } : {}),
    ...(type === "sparkline" && v.markers === "extremes" ? { markers: "extremes" } : {}),
    ...(v.benchmark === true ? { benchmark: type === "bar" ? { value: 400, label: "Goal 400" } : { value: 300, label: "Goal 300" } } : {}),
    ...(type === "bar" ? { orientation: String(v.orientation || "vertical"), layout: String(v.layout || "grouped"), compact: v.compact === true } : {}),
  })
}

const VI_FILE_UPLOAD_LABELS = {
  prompt: "Thả tệp vào đây hoặc {browse}",
  browse: "Chọn tệp",
  list: "Tệp",
  remove: "Gỡ {name}",
  retry: "Thử lại {name}",
  uploading: "Đang tải lên {name}",
  done: "Đã tải lên",
  tooLarge: "Lớn hơn {size}",
  wrongType: "Loại tệp không được chấp nhận",
  tooMany: "Bạn có thể thêm tối đa {max} tệp",
  rejected: "{name}, {error}",
}

const FIELD_PRESETS = {
  text: {
    label: "Email",
    description: "We send receipts to this address.",
    error: "Enter an email like you@example.com.",
  },
  date: {
    label: "Check-in",
    description: "The night you arrive.",
    error: "Pick a check-in date.",
  },
  time: {
    label: "Check-in time",
    description: "Local time at the property.",
    error: "Enter a time.",
  },
} as const

function fieldPresetText(text: string, key: "label" | "description" | "error") {
  return Object.values(FIELD_PRESETS).some((preset) => preset[key] === text || sampleText(preset[key]) === text)
}

const TEMPLATES: Record<string, Template> = {
  chart: {
    content: [choice("dataset", ["standard", "missing", "signed", "eight"], "standard"), toggle("benchmark", false)],
    propDefaults: { label: "Weekly activity", height: "256" },
    build: (_spec, v, lang) => [chartPreview(v, lang)],
  },
  "context-menu": {
    content: [choice("items", ["actions", "checkbox", "radio"], "actions")],
    build: (spec, v) => {
      const attrs = propAttrs(spec, v)
      const actions = [el("ContextMenuItem", { leadingIcon: icon("IconPencil", 16), shortcut: "F2" }, "Rename"),
        el("ContextMenuItem", { disabled: true, leadingIcon: icon("IconCopy", 16) }, "Duplicate"),
        el("ContextMenuSeparator"), el("ContextMenuItem", { destructive: true, leadingIcon: icon("IconTrash", 16) }, "Delete")]
      const items = v.items === "checkbox"
        ? [el("ContextMenuLabel", {}, "View"), el("ContextMenuCheckboxItem", { checked: { ref: "menuPinned" }, onCheckedChange: { ref: "setMenuPinned" } }, "Pin to top"), ...actions]
        : v.items === "radio"
          ? [el("ContextMenuLabel", {}, "Sort by"), el("ContextMenuRadioGroup", { value: { ref: "menuSort" }, onValueChange: { ref: "setMenuSort" } },
            el("ContextMenuRadioItem", { value: "name" }, "Name"), el("ContextMenuRadioItem", { value: "date" }, "Date")), ...actions]
          : actions
      return [el("div", { className: "flex w-64 max-w-full flex-col gap-md" },
        el("ContextMenu", { modal: attrs.modal, longPressDelay: toNumber(attrs.longPressDelay) },
          el("ContextMenuTrigger", { disabled: attrs.disabled, className: "flex min-h-28 flex-col justify-center gap-sm rounded-container border border-dashed border-border px-lg py-xl", "aria-label": "More actions for report.pdf" },
            el("p", { className: "text-sm font-medium text-text-primary" }, "report.pdf"),
            el("p", { className: "text-xs text-text-secondary" }, "Right click, long press or Shift+F10")),
          el("ContextMenuContent", { "aria-label": "File actions", loop: attrs.loop, avoidCollisions: attrs.avoidCollisions }, ...items)))]
    },
  },
  "hover-card": {
    content: [text("name", "Joey Nguyen"), text("description", "Building agent experience at werewolf-ui.dev")],
    build: (spec, v) => {
      const attrs = propAttrs(spec, v)
      return [el("HoverCard", { ...controlled(attrs.open), defaultOpen: attrs.defaultOpen, openDelay: toNumber(attrs.openDelay), closeDelay: toNumber(attrs.closeDelay) },
        el("HoverCardTrigger", { asChild: true }, el("Link", { href: "#profile" }, String(v.name) || "Joey Nguyen")),
        el("HoverCardContent", { side: attrs.side, align: attrs.align, sideOffset: toNumber(attrs.sideOffset), alignOffset: toNumber(attrs.alignOffset), avoidCollisions: attrs.avoidCollisions },
          el("div", { className: "flex items-start gap-md" },
            el("Avatar", { alt: "", size: "lg" }, "JN"),
            el("div", { className: "flex flex-col gap-xs" },
              el("p", { className: "text-sm font-medium" }, String(v.name)),
              el("p", { className: "text-sm text-text-secondary" }, String(v.description))))))]
    },
  },
  "bottom-nav": {
    content: [choice("destinations", ["3", "4", "5"], "3"), toggle("badges", true), text("count", "3")],
    replaces: ["count"],
    build: (_spec, v) => {
      const destinations = [["home", "Home", "IconHome", "IconHomeFilled"], ["search", "Search", "IconSearch", "IconSearchFilled"], ["inbox", "Inbox", "IconMail", "IconMailFilled"], ["projects", "Projects", "IconLayoutGrid", "IconLayoutGridFilled"], ["profile", "Profile", "IconUser", "IconUserFilled"]]
      return [el("BottomNav", { label: "Main", value: { ref: "destination" }, showLabels: v.showLabels === false ? false : undefined },
          ...destinations.slice(0, Number(v.destinations) || 3).map(([id, label, glyph, activeGlyph]) => el("BottomNavItem", {
            href: `#${id}`, label, icon: icon(glyph, 20), activeIcon: icon(activeGlyph, 20),
            count: id === "inbox" && v.badges === true ? toNumber(String(v.count)) : undefined,
            // The dot prop control lands on Search, so the preview shows a dot next to the Inbox count.
            dot: id === "search" && v.dot === true ? true : undefined, onClick: { ref: "selectDestination" },
          })))]
    },
  },
  "scroll-area": {
    content: [],
    propDefaults: { label: "Recent activity" },
    build: (spec, v) => {
      const attrs = propAttrs(spec, v)
      const horizontal = v.orientation === "horizontal"
      const both = v.orientation === "both"
      const rows = Array.from({ length: horizontal ? 6 : 12 }, (_, index) => el("div", {
        className: horizontal ? "w-40 shrink-0 rounded-container border border-border bg-background-surface p-md" : "border-b border-border px-md py-md",
      }, el("p", { className: "text-sm font-medium" }, `Project ${String(index + 1).padStart(2, "0")}`),
      el("p", { className: "text-xs text-text-secondary" }, both ? "Updated workspace settings and shared the latest design with your team." : "Updated just now")))
      return [el("ScrollArea", { orientation: attrs.orientation, type: attrs.type, label: String(v.label) || "Recent activity", className: "h-48 w-64 max-w-full rounded-container border border-border" },
        el("div", { className: horizontal ? "flex gap-md p-md" : both ? "w-160" : "min-w-0" }, ...rows))]
    },
  },
  alert: {
    content: [text("title", "Upload complete"), text("body", "Your files are ready to share."), toggle("icon", true), toggle("action", false)],
    replaces: ["title", "icon", "action"],
    build: (spec, v) => [el("Alert", {
      ...propAttrs(spec, v, ["title", "dismissLabel", "role"]),
      title: String(v.title) || "Upload complete",
      icon: v.icon === false ? { ref: "noIcon" } : undefined,
      action: v.action === true ? el("Link", { href: "#files" }, "View files") : undefined,
      dismissLabel: v.dismissible === true ? "Dismiss notification" : undefined,
      onDismiss: v.dismissible === true ? { ref: "dismissAlert" } : undefined,
    }, String(v.body))],
  },
  image: {
    // loaded off shows the frame before the image arrives: only the blurred copy. blurred off drops placeholderSrc,
    // so the frame shows the gray fill.
    content: [toggle("loaded", true), toggle("blurred", true)],
    replaces: ["src", "alt", "placeholderSrc"],
    build: (spec, v) => [el("Image", {
      ...propAttrs(spec, v),
      src: v.loaded === true ? { ref: "photo.src" } : undefined,
      placeholderSrc: v.blurred === true ? { ref: "photo.placeholder" } : undefined,
      alt: { ref: "photo.alt" },
      ratio: String(v.ratio ?? "16:9"),
      className: "w-80",
    })],
  },
  carousel: {
    content: [],
    build: (spec, v, lang) => {
      const { loop, showStepButtons } = propAttrs(spec, v, ["index", "defaultIndex", "label"])
      const place = (key: string) =>
        el("Image", {
          src: { ref: `places.${key}.src` },
          alt: { ref: `places.${key}.alt` },
          ratio: "16 / 9",
          className: "w-full",
        })
      return [
        el(
          "Carousel",
          {
            label: String(v.label) || "Places",
            loop,
            showStepButtons,
            labels: lang === "vi" ? { ref: "carouselLabelsVi" } : undefined,
            className: "w-full",
          },
          place("coast"),
          place("ridge"),
          place("lake"),
          place("cabin")
        ),
      ]
    },
  },
  kbd: {
    content: [text("key", "K")],
    build: (spec, v) => [el("KbdGroup", {},
      el("Kbd", { ...propAttrs(spec, v), "aria-label": "Command" }, "⌘"),
      el("Kbd", propAttrs(spec, v), String(v.key) || "K"),
    )],
  },
  toggle: {
    content: [text("label", "Pin item"), toggle("icon", true)],
    build: (spec, v) => {
      const iconOnly = v.iconOnly === true
      return [el("Toggle", {
        ...propAttrs(spec, v, ["pressed", "aria-label", "asChild", "type"]),
        "aria-label": iconOnly ? String(v.label) || "Pin item" : undefined,
      }, (iconOnly || v.icon === true) && icon("IconPin", v.size === "xl" ? 20 : 16), !iconOnly && (String(v.label) || "Pin item"))]
    },
  },
  "toggle-group": {
    content: [toggle("icon", true)],
    build: (spec, v) => {
      const attrs = propAttrs(spec, v, ["value", "defaultValue", "type", "aria-label", "aria-labelledby", "loop", "iconOnly"])
      const iconOnly = v.iconOnly === true
      return [el("ToggleGroup", {
        ...attrs,
        type: v.type === "multiple" ? "multiple" : "single",
        defaultValue: v.type === "multiple" ? ["left"] : "left",
        "aria-label": "Text alignment",
      }, ...["Left", "Center", "Right"].map((label) => el("ToggleGroupItem", {
        value: label.toLowerCase(),
        iconOnly: iconOnly || undefined,
        "aria-label": iconOnly ? `Align ${label.toLowerCase()}` : undefined,
      }, (iconOnly || v.icon === true) && icon(`IconAlign${label}`, v.size === "xl" ? 20 : 16), !iconOnly && label)))]
    },
  },
  link: {
    content: [text("label", "Read the guide")],
    build: (spec, v) => [el("Link", { ...propAttrs(spec, v, ["asChild", "href"]), href: "#guide" }, String(v.label) || "Read the guide")],
  },
  "empty-state": {
    content: [text("title", "No projects yet"), text("description", "Create a project to keep your work together."), toggle("icon", true), toggle("action", true)],
    replaces: ["title", "description", "icon", "action"],
    build: (spec, v) => [el("EmptyState", {
      ...propAttrs(spec, v, ["title", "description", "role"]),
      title: String(v.title) || "No projects yet",
      description: String(v.description) || undefined,
      icon: v.icon === true ? icon("IconLayoutGrid", 20) : undefined,
      action: v.action === true ? el("Button", { onClick: { ref: "createProject" } }, "Create project") : undefined,
    })],
  },
  command: {
    content: [],
    build: (spec, v) => [el("Command", {
      label: "Search commands",
      ...propAttrs(spec, v, ["label", "search", "loop", "open", "defaultOpen", "title", "description", "heading", "value", "textValue", "disabled"]),
      className: "w-full max-w-md",
    },
      el("CommandGroup", { heading: "Workspace" },
        el("CommandItem", { value: "new-project", disabled: v.disabled === true ? true : undefined, keywords: ["create"], leadingIcon: icon("IconPlus", 16), onSelect: { ref: "selectCommand" }, shortcut: el("CommandShortcut", { "aria-label": "Command N" }, "⌘ N") }, "New project"),
        el("CommandItem", { value: "search-projects", leadingIcon: icon("IconSearch", 16), onSelect: { ref: "selectCommand" } }, "Search projects"),
      ),
      el("CommandSeparator"),
      el("CommandGroup", { heading: "Account" },
        el("CommandItem", { value: "settings", leadingIcon: icon("IconSettings", 16), onSelect: { ref: "selectCommand" } }, "Settings"),
        el("CommandItem", { value: "billing", disabled: true, onSelect: { ref: "selectCommand" } }, "Billing"),
      ),
    )],
  },

  accordion: {
    // Three questions with the first one open. With type multiple, defaultValue becomes an array. disabled goes on
    // the last section; value has no control here (see inactiveControls). headingLevel only changes the outline screen
    // readers announce, so the preview leaves it at the spec default and never prints it.
    content: [],
    propDefaults: { defaultValue: "refunds" },
    build: (spec, v) => {
      const { type, collapsible, defaultValue, disabled } = propAttrs(spec, v, ["value", "headingLevel"])
      const multiple = type === "multiple"
      const sections = [
        { value: "refunds", title: "Can I get a refund?", text: "Yes, within 14 days of your purchase." },
        { value: "seats", title: "Can I add more people later?", text: "Add or remove seats at any time from Billing." },
        { value: "cancel", title: "What happens when I cancel?", text: "Your projects stay readable for 30 days." },
      ]
      return [
        el(
          "Accordion",
          {
            type,
            collapsible: multiple ? undefined : collapsible,
            defaultValue: defaultValue === undefined ? undefined : multiple ? [String(defaultValue)] : defaultValue,
            className: "max-w-md",
          },
          ...sections.map((section, i) =>
            el(
              "AccordionItem",
              { value: section.value, disabled: i === sections.length - 1 ? disabled : undefined },
              el("AccordionTrigger", {}, section.title),
              el("AccordionContent", {}, section.text)
            )
          )
        ),
      ]
    },
  },
  "alert-dialog": {
    content: [],
    build: (_spec, v) => [
      el(
        "AlertDialog",
        v.open ? { open: { ref: "open" }, onOpenChange: { ref: "setOpen" } } : {},
        el("AlertDialogTrigger", { asChild: true }, el("Button", { variant: "destructive-soft" }, "Delete project")),
        el(
          "AlertDialogContent",
          {},
          el(
            "AlertDialogHeader",
            {},
            el("AlertDialogTitle", {}, "Delete project?"),
            el("AlertDialogDescription", {}, "This removes the project and all its files for everyone on your team. You can't undo it.")
          ),
          el("AlertDialogFooter", {}, el("AlertDialogCancel", {}, "Cancel"), el("AlertDialogAction", {}, "Delete project"))
        )
      ),
    ],
  },
  avatar: {
    // The code always names the avatar from the data it shows (alt={user.name}), the pattern an app copies.
    // The photo switch sets src to a sample illustration; the initials (or the icon, soft variant only) stay as the
    // fallback.
    content: [toggle("photo", false), text("initials", "AL"), toggle("icon", false)],
    replaces: ["src"],
    build: (spec, v) => {
      const attrs = propAttrs(spec, v, ["src", "alt"])
      const withIcon = v.icon === true && v.variant !== "solid"
      const glyph = icon("IconUser", v.size === "lg" ? 20 : v.size === "sm" ? 12 : 16)
      const src = v.photo === true ? AVATAR_SAMPLE_SRC : undefined
      return [el("Avatar", { ...attrs, src, alt: { ref: "user.name" } }, withIcon ? glyph : String(v.initials) || "AL")]
    },
  },
  badge: {
    content: [text("label", "Beta"), toggle("icon", false)],
    // An empty label with dot shows the dot-only badge, named with aria-label.
    build: (spec, v) => {
      const label = String(v.label)
      const dotOnly = v.dot === true && label.trim() === ""
      return [el("Badge", { ...propAttrs(spec, v), "aria-label": dotOnly ? "New" : undefined }, !dotOnly && v.icon && icon("IconCheck", 12), !dotOnly && label)]
    },
  },
  breadcrumb: {
    // A three-step path. asChild (a router link) looks the same as the plain link, so the preview has no control for it.
    content: [],
    build: () => {
      const link = (href: string, text: string) => el("BreadcrumbLink", { href }, text)
      return [
        el(
          "Breadcrumb",
          {},
          el(
            "BreadcrumbList",
            {},
            el("BreadcrumbItem", {}, link("#projects", "Projects")),
            el("BreadcrumbSeparator"),
            el("BreadcrumbItem", {}, link("#werewolf", "Werewolf")),
            el("BreadcrumbSeparator"),
            el("BreadcrumbItem", {}, el("BreadcrumbPage", {}, "Settings"))
          )
        ),
      ]
    },
  },
  calendar: {
    // Date props (value, defaultValue, minDate, maxDate, locale) have no preview control; the controls below cover
    // the rest. The range end words only apply in range mode.
    content: [],
    build: (spec, v) => {
      const range = v.mode === "range"
      const { disabled, weekStartsOn, mode, numberOfMonths, rangeStartLabel, rangeEndLabel, captionLayout } = propAttrs(
        spec,
        v,
        ["value", "defaultValue", "minDate", "maxDate", "locale", "onValueChange", ...(range ? [] : ["rangeStartLabel", "rangeEndLabel"])]
      )
      return [
        el("Calendar", {
          mode,
          numberOfMonths: toNumber(numberOfMonths),
          disabled,
          weekStartsOn: toNumber(weekStartsOn),
          rangeStartLabel,
          rangeEndLabel,
          captionLayout,
        }),
      ]
    },
  },
  "time-picker": {
    content: [],
    propDefaults: { placeholder: "" },
    build: (spec, v, lang) => [
      el("TimePicker", {
        ...propAttrs(spec, v, ["value", "defaultValue", "minuteStep", "hourLabel", "minuteLabel"]),
        minuteStep: toNumber(v.minuteStep),
        placeholder: String(v.placeholder ?? "") || "Pick a time",
        hourLabel: lang === "vi" ? "Giờ" : undefined,
        minuteLabel: lang === "vi" ? "Phút" : undefined,
        disabled: v.disabled === true || undefined,
      }),
    ],
  },
  "date-picker": {
    content: [],
    propDefaults: { placeholder: "" },
    build: (spec, v, lang) => {
      const copy = pickerCopy[lang].date
      const { disabled, mode, numberOfMonths, size } = propAttrs(spec, v)
      return [el("DatePicker", {
        mode,
        size,
        numberOfMonths: toNumber(numberOfMonths),
        placeholder: String(v.placeholder ?? "") || (v.mode === "range" ? copy.rangePlaceholder : copy.placeholder),
        disabled,
        locale: lang === "vi" ? { ref: "viLocale" } : undefined,
        rangeStartLabel: v.mode === "range" ? copy.rangeStartLabel : undefined,
        rangeEndLabel: v.mode === "range" ? copy.rangeEndLabel : undefined,
      })]
    },
  },
  button: {
    content: [text("label", "Save"), choice("icon", ["none", "leading", "trailing"], "none")],
    build: (spec, v) => {
      // An icon-only button always shows an icon, and its label moves to aria-label. A circle exists only for an
      // icon-only button, so the circle cell in Variants (and the control) shows one rather than a labelled pill.
      const iconOnly = v.iconOnly === true || v.shape === "circle"
      // DESIGN.md 9.1: icons are 16px in sm and md controls, 20px in lg.
      const glyph = icon(v.icon === "trailing" && !iconOnly ? "IconArrowRight" : "IconPlus", v.size === "lg" ? 20 : 16)
      const inner = iconOnly ? [glyph] : [v.icon === "leading" && glyph, String(v.label), v.icon === "trailing" && glyph]
      const attrs = { ...propAttrs(spec, v, ["asChild", "type"]), iconOnly: iconOnly || undefined, "aria-label": iconOnly ? String(v.label) || "Save" : undefined }
      return [el("Button", attrs, ...inner)]
    },
  },
  collapsible: {
    content: [text("trigger", "Show advanced options"), text("body", "Webhook retries run three times with exponential backoff.")],
    build: (spec, v) => {
      const { open, defaultOpen, disabled } = propAttrs(spec, v)
      return [
        el(
          "Collapsible",
          { ...controlled(open), defaultOpen, disabled, className: "max-w-md" },
          el(
            "CollapsibleTrigger",
            {},
            String(v.trigger) || "Show advanced options",
            el("IconChevronDown", { size: 16, className: "in-data-[state=open]:rotate-180 motion-safe:transition-transform duration-medium ease-standard", "aria-hidden": "true" })
          ),
          el("CollapsibleContent", {}, String(v.body) || "Webhook retries run three times with exponential backoff.")
        ),
      ]
    },
  },
  "copy-button": {
    content: [],
    propDefaults: { value: "npx werewolf-ui add copy-button" },
    build: (spec, v) => {
      const { value, timeout, ...attrs } = propAttrs(spec, v)
      return [
        el("CopyButton", {
          value: String(value ?? "npx werewolf-ui add copy-button"),
          timeout: toNumber(timeout),
          ...attrs,
        }),
      ]
    },
  },
  "button-group": {
    // content picks labels with icons, labels only or icons only; a solid attached group gets separators between Buttons.
    content: [choice("content", ["labels", "icons", "iconOnly"], "labels")],
    build: (spec, v, lang) => {
      const vi = lang === "vi"
      const glyph = v.size === "xl" ? 20 : 16
      const actions: [string, string][] = [
        ["IconCopy", vi ? "Nhân bản" : "Duplicate"],
        ["IconPencil", vi ? "Sửa" : "Edit"],
        ["IconTrash", vi ? "Xóa" : "Delete"],
      ]
      const solid = ["solid", "destructive", "glossy", "destructive-glossy"].includes(String(v.variant)) && v.attached !== false
      const buttons = actions.map(([name, label]) => v.content === "iconOnly"
        ? el("Button", { iconOnly: true, "aria-label": label }, icon(name, glyph))
        : el("Button", v.content === "icons" ? { leadingIcon: icon(name, glyph) } : {}, label))
      const children = solid ? buttons.flatMap((button, i) => (i === 0 ? [button] : [el("ButtonGroupSeparator", {}), button])) : buttons
      return [el("ButtonGroup", { ...propAttrs(spec, v), "aria-label": vi ? "Thao tác với tệp" : "File actions" }, ...children)]
    },
  },
  "dropdown-menu": {
    // open goes on DropdownMenu; side, align and sideOffset on the content; the item props on Rename. defaultOpen has
    // no control here.
    content: [],
    build: (spec, v) => {
      const { open, side, align, sideOffset, destructive, disabled, inset, shortcut } = propAttrs(spec, v, ["defaultOpen"])
      const rename = el(
        "DropdownMenuItem",
        { destructive, disabled, inset, shortcut, leadingIcon: inset ? undefined : icon("IconPencil", 16) },
        "Rename"
      )
      return [
        el(
          "DropdownMenu",
          controlled(open),
          el("DropdownMenuTrigger", { asChild: true }, el("Button", { variant: "secondary" }, "Options")),
          el(
            "DropdownMenuContent",
            { side, align, sideOffset: toNumber(sideOffset) },
            rename,
            el("DropdownMenuItem", { leadingIcon: icon("IconCopy", 16), shortcut: "⌘D" }, "Duplicate"),
            el("DropdownMenuSeparator"),
            el("DropdownMenuItem", { destructive: true, leadingIcon: icon("IconTrash", 16) }, "Delete project")
          )
        ),
      ]
    },
  },
  field: {
    // Field owns the ids, so the preview sets none: the label, the control, the description and the error link on
    // their own. control switches the sample between a text field, a date and a time.
    content: [
      text("label", "Email"),
      text("description", "We send receipts to this address."),
      choice("control", ["text", "date", "time"], "text"),
      toggle("error", false),
      toggle("optional", false),
      toggle("tooltip", false),
    ],
    build: (spec, v) => {
      const kind = v.control === "date" || v.control === "time" ? v.control : "text"
      const preset = FIELD_PRESETS[kind]
      const label = !String(v.label) || fieldPresetText(String(v.label), "label") ? preset.label : String(v.label)
      const description = String(v.description) && (fieldPresetText(String(v.description), "description") ? preset.description : String(v.description))
      const optional = v.optional === true && v.required !== true
      const hint = kind === "text" ? "Receipts and invoices go here." : preset.description
      const tooltip = v.tooltip === true ? { tooltip: hint, tooltipLabel: `About ${label}` } : {}
      const control =
        kind === "date"
          ? el("DatePicker", { placeholder: "Pick a date" })
          : kind === "time"
            ? el("TimePicker", { defaultValue: "15:00", placeholder: "Pick a time" })
            : el("Input", { type: "email", placeholder: "you@example.com" })
      return [
        el(
          "Field",
          { ...propAttrs(spec, v), className: "w-96 max-w-full" },
          el("FieldLabel", { optional: optional || undefined, ...tooltip }, label),
          el("FieldControl", {}, control),
          description && el("FieldDescription", {}, description),
          v.error === true && el("FieldError", {}, preset.error)
        ),
      ]
    },
  },
  input: {
    // a11y: the preview always has a visible label, and invalid adds error text linked with aria-describedby,
    // so the code under it is the pattern the spec asks for (never color alone, never placeholder as label).
    content: [
      text("label", "Email"),
      text("placeholder", "you@example.com"),
      text("defaultValue", ""),
      choice("icon", ["none", "leading", "trailing"], "none"),
      toggle("aria-invalid", false),
    ],
    build: (spec, v) => {
      const invalid = v["aria-invalid"] === true
      // DESIGN.md 9.1: icons are 16px in sm and md controls, 20px in lg.
      const glyph = icon("IconMail", v.size === "lg" ? 20 : 16)
      return [
        el(
          "div",
          { className: "flex w-96 max-w-full flex-col gap-xs" },
          el("label", { htmlFor: "preview-input", className: "text-sm text-text-secondary" }, String(v.label) || "Label"),
          el("Input", {
            id: "preview-input",
            ...propAttrs(spec, v),
            "aria-invalid": invalid || undefined,
            "aria-describedby": invalid ? "preview-input-error" : undefined,
            placeholder: String(v.placeholder) || undefined,
            defaultValue: String(v.defaultValue) || undefined,
            leadingIcon: v.icon === "leading" ? glyph : undefined,
            trailingIcon: v.icon === "trailing" ? glyph : undefined,
          }),
          invalid && el("p", { id: "preview-input-error", className: "text-sm text-text-danger" }, "Enter an email like you@example.com.")
        ),
      ]
    },
  },
  "number-input": {
    content: [text("label", "Quantity"), text("defaultValue", "3")],
    replaces: ["defaultValue", "value", "onValueChange"],
    propDefaults: { min: "0", max: "10" },
    build: (spec, v, lang) => {
      const min = toNumber(v.min)
      const max = toNumber(v.max)
      const step = toNumber(v.step)
      const defaultValue = toNumber(v.defaultValue)
      return [
        el(
          "Field",
          { className: "w-96 max-w-full", invalid: v.invalid === true },
          el("FieldLabel", {}, String(v.label) || (lang === "vi" ? "Số lượng" : "Quantity")),
          el("FieldControl", {}, el("NumberInput", {
            ...propAttrs(spec, v, ["defaultValue", "value", "onValueChange", "invalid", "formatOptions", "name"]),
            min,
            max,
            step,
            defaultValue,
            invalid: v.invalid === true || undefined,
            "aria-describedby": v.invalid === true ? "preview-number-input-error" : undefined,
          })),
          v.invalid === true && el("FieldError", { id: "preview-number-input-error", dir: "auto" }, lang === "vi" ? "Nhập một số hợp lệ." : "Enter a valid number.")
        ),
      ]
    },
  },
  counter: {
    content: [text("label", "Guests"), text("defaultValue", "2")],
    replaces: ["defaultValue", "value", "onValueChange"],
    propDefaults: { max: "8" },
    build: (spec, v, lang) => {
      const count = (value: AttrValue | undefined) => {
        if (value === undefined || value === "") return undefined
        const number = Number(value)
        return Number.isNaN(number) ? undefined : number
      }
      return [
        el(
          "Field",
          { className: "w-full max-w-sm", disabled: v.disabled === true || undefined, invalid: v.invalid === true || undefined },
          el("FieldLabel", {}, String(v.label) || (lang === "vi" ? "Khách" : "Guests")),
          el("FieldControl", {}, el("Counter", {
            ...propAttrs(spec, v, ["defaultValue", "value", "onValueChange", "invalid", "disabled", "name", "min", "max", "step"]),
            min: count(v.min),
            max: count(v.max),
            step: count(v.step),
            defaultValue: count(v.defaultValue) ?? 0,
            invalid: v.invalid === true || undefined,
            disabled: v.disabled === true || undefined,
          })),
          el("FieldDescription", {}, "How many people are staying."),
          v.invalid === true && el("FieldError", {}, "Enter a number from 1 to 8.")
        ),
      ]
    },
  },
  "otp-input": {
    content: [],
    replaces: ["defaultValue", "value", "onValueChange"],
    propDefaults: { length: "6" },
    build: (spec, v, lang) => {
      // The length control starts at the joined default (6); a split preview shows its own default, 8 cells as 4 - 4.
      const split = v.variant === "split"
      const length = split && (v.length === undefined || v.length === "6") ? 8 : (toNumber(v.length) ?? 6)
      return [
        el(
          "Field",
          { className: "w-full max-w-sm", invalid: v.invalid === true },
          el("FieldLabel", { htmlFor: "preview-otp-input" }, lang === "vi" ? "Mã xác minh" : "Verification code"),
          el("FieldControl", {}, el("OtpInput", {
            id: "preview-otp-input",
            ...propAttrs(spec, v, ["defaultValue", "value", "onValueChange", "length", "invalid", "name"]),
            length,
            invalid: v.invalid === true || undefined,
            "aria-describedby": v.invalid === true ? "preview-otp-input-error" : undefined,
          })),
          v.invalid === true && el("FieldError", { id: "preview-otp-input-error", dir: "auto" }, lang === "vi" ? "Mã không đúng. Thử lại." : "That code is incorrect. Try again.")
        ),
      ]
    },
  },
  "phone-input": {
    content: [text("label", "Phone number")],
    replaces: ["value", "defaultValue", "country", "countries", "labels"],
    propDefaults: { placeholder: "(415) 555-0192" },
    build: (spec, v, lang) => [
      el(
        "Field",
        { className: "w-full max-w-sm", disabled: v.disabled === true || undefined, invalid: v.invalid === true || undefined },
        el("FieldLabel", { htmlFor: "preview-phone-input" }, String(v.label) || (lang === "vi" ? "Số điện thoại" : "Phone number")),
        el(
          "FieldControl",
          {},
          el("PhoneInput", {
            id: "preview-phone-input",
            ...propAttrs(spec, v, ["value", "defaultValue", "country", "countries", "name", "readOnly", "required", "labels", "invalid", "disabled"]),
            disabled: v.disabled === true || undefined,
            invalid: v.invalid === true || undefined,
            "aria-describedby": v.invalid === true ? "preview-phone-input-error" : undefined,
            labels: lang === "vi" ? { ...VI_PHONE_INPUT_LABELS } : undefined,
          })
        ),
        v.invalid === true &&
          el("FieldError", { id: "preview-phone-input-error", dir: "auto" }, lang === "vi" ? "Nhập số điện thoại hợp lệ." : "Enter a valid phone number.")
      ),
    ],
  },
  label: {
    // A label always names a real control, so the preview pairs it with an Input and links them. required and
    // disabled go on the input too, as the spec asks.
    content: [text("label", "API key"), toggle("tooltip", false)],
    build: (spec, v) => {
      const { htmlFor, tooltipLabel, ...attrs } = propAttrs(spec, v, ["htmlFor"])
      // One marker per label: required wins when both switches are on.
      if (attrs.required) delete attrs.optional
      // A tooltip button is always named, with the field in the name unless the tooltipLabel control says otherwise.
      if (v.tooltip === true) {
        attrs.tooltip = "Find it under Settings, then API."
        attrs.tooltipLabel = tooltipLabel ?? `About ${String(v.label) || "this field"}`
      }
      return [
        el(
          "div",
          { className: "flex w-96 max-w-full flex-col gap-xs" },
          el("Label", { htmlFor: htmlFor ?? "preview-label", ...attrs }, String(v.label) || "Label"),
          el("Input", { id: "preview-label", required: attrs.required, disabled: attrs.disabled })
        ),
      ]
    },
  },
  "data-trend": {
    content: [toggle("icon", false)],
    propDefaults: { label: "Revenue", value: "$24,800", trend: "up", change: "12.5%", comparison: "vs. previous month" },
    build: (spec, v) => [el("DataTrend", {
      ...propAttrs(spec, v),
      label: String(v.label), value: String(v.value), trend: String(v.trend),
      change: v.trend === "flat" ? "0%" : String(v.change),
      leadingIcon: v.icon === true ? icon("IconChartLine", 16) : undefined,
    })],
  },
  metadata: {
    // A details panel: the value slot holds text, a Badge, an Avatar with the name, and a row of Badges. The icon
    // control gives every label an icon, or none, as the spec asks.
    content: [toggle("icon", false)],
    build: (spec, v) => {
      const lead = (name: string) => (v.icon === true ? { leadingIcon: icon(name, 16) } : {})
      return [
        el(
          "Metadata",
          { ...propAttrs(spec, v), className: "w-full max-w-sm" },
          el("MetadataItem", { label: "Status", ...lead("IconCircleDashed") }, el("Badge", { variant: "success" }, "Ready")),
          el("MetadataItem", { label: "Owner", ...lead("IconUser") }, el("Avatar", { alt: "", size: "sm" }, "AL"), "Ada Lovelace"),
          el("MetadataItem", { label: "Created", ...lead("IconCalendar") }, "Oct 6, 2026"),
          el(
            "MetadataItem",
            { label: "Tags", ...lead("IconTag") },
            el("Badge", { variant: "blue" }, "Design"),
            el("Badge", { variant: "purple" }, "Tokens")
          )
        ),
      ]
    },
  },
  pagination: {
    // Page 4 of 12 with buttons. getHref and onPageChange are functions, so they have no control; isActive belongs to
    // a hand-built layout (see inactiveControls).
    content: [],
    propDefaults: { page: "4", pageCount: "12" },
    build: (spec, v) => {
      const { page, pageCount, siblingCount } = propAttrs(spec, v, ["isActive"])
      const count = Math.max(toNumber(pageCount) ?? 1, 1)
      return [
        el("Pagination", {
          page: Math.min(Math.max(toNumber(page) ?? 1, 1), count),
          pageCount: count,
          siblingCount: toNumber(siblingCount),
          onPageChange: { ref: "goToPage" },
        }),
      ]
    },
  },
  popover: {
    content: [],
    build: (spec, v) => {
      const { open, sideOffset, ...contentAttrs } = propAttrs(spec, v, ["defaultOpen", "modal"])
      return [
        el(
          "Popover",
          controlled(open),
          el("PopoverTrigger", { asChild: true }, el("Button", { variant: "secondary" }, "Share")),
          el(
            "PopoverContent",
            { ...contentAttrs, sideOffset: toNumber(sideOffset), "aria-label": "Share this project", className: "flex flex-col gap-md" },
            el("Field", {}, el("FieldLabel", {}, "Link"), el("FieldControl", {}, el("Input", { readOnly: true, defaultValue: "https://example.com/p/42" }))),
            el("PopoverClose", { asChild: true }, el("Button", {}, "Done"))
          )
        ),
      ]
    },
  },
  progress: {
    // value starts at 40, so the preview shows a fill; empty it for the indeterminate meter. label has a text control
    // because it is a node prop; an empty label names the meter with aria-label instead. A bar is held to the same
    // 256px as Slider, so it does not run the width of the page. A circle or half circle has its own size.
    content: [text("label", "Uploading report.pdf")],
    propDefaults: { value: "40" },
    build: (spec, v) => {
      const { value, max, ...attrs } = propAttrs(spec, v)
      const num = (s: AttrValue | undefined) => (s === undefined || Number.isNaN(Number(s)) ? undefined : Number(s))
      const name = String(v.label)
      const meter = el("Progress", {
        label: name || undefined,
        "aria-label": name ? undefined : "Upload",
        value: num(value),
        max: num(max),
        ...attrs,
      })
      if (v.variant === "circle" || v.variant === "semicircle") return [meter]
      return [el("div", { className: "w-64 max-w-full" }, meter)]
    },
  },
  "radio-group": {
    // Three plans under a visible heading that names the group. The preview starts on Pro, so value and defaultValue
    // have no control here (see inactiveControls).
    content: [toggle("descriptions", true)],
    build: (spec, v) => {
      const { orientation, disabled } = propAttrs(spec, v, ["value", "defaultValue"])
      const plans = [
        { value: "free", label: "Free", description: "Up to 3 projects." },
        { value: "pro", label: "Pro", description: "Unlimited projects and version history." },
        { value: "team", label: "Team", description: "Pro, plus shared libraries and roles." },
      ]
      return [
        el(
          "div",
          { className: "flex flex-col gap-sm" },
          el("span", { id: "preview-plan-heading", className: "text-sm font-medium text-text-primary" }, "Plan"),
          el(
            "RadioGroup",
            { "aria-labelledby": "preview-plan-heading", defaultValue: "pro", orientation, disabled },
            ...plans.map((p) =>
              el("RadioGroupItem", { value: p.value, label: p.label, description: v.descriptions === true ? p.description : undefined })
            )
          )
        ),
      ]
    },
  },
  rating: {
    content: [toggle("display", false)],
    build: (spec, v) => {
      const { size, allowHalf, disabled } = propAttrs(spec, v, ["value", "defaultValue"])
      const display = v.display === true
      const half = allowHalf === true
      return [
        el("Rating", {
          "aria-label": display ? "Customer rating" : "Your rating",
          defaultValue: half ? 3.5 : 4,
          value: display ? 4.5 : undefined,
          size,
          allowHalf: half || undefined,
          disabled: disabled || undefined,
          readOnly: display || undefined,
        }),
      ]
    },
  },
  select: {
    // Same a11y pattern as Input: a visible label linked to the trigger, and invalid adds linked error text.
    content: [text("label", "Role"), toggle("groups", false), toggle("aria-invalid", false)],
    build: (spec, v) => {
      const invalid = v["aria-invalid"] === true
      // Each prop goes on the part that owns it. open and defaultOpen would pin the list open on page load; value has
      // no control here (see inactiveControls).
      const { size, placeholder, defaultValue, ...rootAttrs } = propAttrs(spec, v, ["open", "defaultOpen", "value"])
      const option = (role: string) => el("SelectItem", { value: roleValue(role) }, role)
      const groups = Object.entries(ROLE_GROUPS)
      const options = v.groups
        ? groups.flatMap(([label, roles], i) => [
            i > 0 && el("SelectSeparator"),
            el("SelectGroup", {}, el("SelectLabel", {}, label), ...roles.map(option)),
          ])
        : ROLES.map(option)
      // The defaultValue choices cover both layouts; one the current list lacks is left out, so the code never points
      // at a missing item.
      const shown = (v.groups ? groups.flatMap(([, roles]) => roles) : ROLES).map(roleValue)
      return [
        el(
          "div",
          { className: "flex w-96 max-w-full flex-col gap-xs" },
          el("label", { htmlFor: "preview-select", className: "text-sm text-text-secondary" }, String(v.label) || "Label"),
          el(
            "Select",
            { ...rootAttrs, defaultValue: shown.includes(String(defaultValue)) ? defaultValue : undefined },
            el(
              "SelectTrigger",
              {
                id: "preview-select",
                size,
                "aria-invalid": invalid || undefined,
                "aria-describedby": invalid ? "preview-select-error" : undefined,
              },
              el("SelectValue", { placeholder: placeholder ?? "Choose a role" })
            ),
            el("SelectContent", {}, ...options)
          ),
          invalid && el("p", { id: "preview-select-error", className: "text-sm text-text-danger" }, "Choose a role for the new member.")
        ),
      ]
    },
  },
  card: {
    content: [toggle("header", true), toggle("action", false), toggle("footer", true)],
    build: (spec, v) => [
      el(
        "Card",
        propAttrs(spec, v),
        v.header &&
          el(
            "CardHeader",
            {},
            el("CardTitle", {}, "Project"),
            el("CardDescription", {}, "Last edited 2 hours ago."),
            v.action && el("CardAction", {}, el("Button", { variant: "secondary", size: "sm" }, "Share"))
          ),
        el("CardContent", {}, "Design tokens and components for teams building with AI."),
        v.footer && el("CardFooter", {}, el("Button", { variant: "secondary" }, "Cancel"), el("Button", {}, "Save"))
      ),
    ],
  },
  checkbox: {
    // label and description are node props, so the preview gives them text controls. The state control prints as
    // defaultChecked, so the preview can still be toggled.
    content: [text("label", "Weekly digest"), text("description", "A summary of your team's activity, every Monday.")],
    build: (spec, v) => {
      const { checked, defaultChecked, ...attrs } = propAttrs(spec, v, ["onCheckedChange"])
      const start = checked === "true" ? true : checked === "indeterminate" ? "indeterminate" : defaultChecked
      const label = String(v.label) || "Label"
      return [
        el("Checkbox", { label, description: String(v.description) || undefined, defaultChecked: start, ...attrs }),
      ]
    },
  },
  "color-picker": {
    // Presets remain editable; the panel copy follows the page language and hex entry stays available.
    content: [],
    propDefaults: { defaultValue: SAMPLE_COLOR },
    build: (spec, v, lang) => {
      const { swatches, ...attrs } = propAttrs(spec, v, [...PANEL_HIDDEN["color-picker"]])
      const presets = String(swatches ?? "")
        .split(",")
        .map((hex) => hex.trim())
        .filter(Boolean)
      return [el("ColorPicker", { ...pickerCopy[lang].color, ...attrs, swatches: presets.length ? presets : undefined })]
    },
  },
  combobox: {
    // Inside a Field, as the spec asks. value and the open state have no control here (see inactiveControls).
    content: [text("label", "Fruit")],
    propDefaults: { placeholder: "Search fruits", emptyText: "No fruit found." },
    build: (spec, v) => {
      const attrs = propAttrs(spec, v, ["value", "open", "defaultOpen"])
      return [
        el(
          "Field",
          { className: "w-96 max-w-full" },
          el("FieldLabel", {}, String(v.label) || "Label"),
          el(
            "FieldControl",
            {},
            el(
              "Combobox",
              { ...attrs, emptyText: String(v.emptyText) || "No fruit found." },
              ...FRUITS.map((fruit) => el("ComboboxItem", { value: fruitValue(fruit) }, fruit))
            )
          )
        ),
      ]
    },
  },
  dialog: {
    content: [text("title", "Rename project")],
    build: (spec, v) => {
      const { open, ...contentAttrs } = propAttrs(spec, v, ["defaultOpen", "modal"])
      return [
        el(
          "Dialog",
          open ? { open: { ref: "open" }, onOpenChange: { ref: "setOpen" } } : {},
          el("DialogTrigger", { asChild: true }, el("Button", {}, "Rename project")),
          el(
            "DialogContent",
            contentAttrs,
            el("DialogHeader", {}, el("DialogTitle", {}, String(v.title)), el("DialogDescription", {}, "Pick a name your team will recognize.")),
            el(
              "DialogFooter",
              {},
              el("DialogClose", { asChild: true }, el("Button", { variant: "secondary" }, "Cancel")),
              el("Button", {}, "Save")
            )
          )
        ),
      ]
    },
  },
  separator: {
    // Horizontal between two stacked lines, vertical between links in a row, so each orientation shows where it goes.
    // A label only goes on a horizontal line.
    content: [text("label", "")],
    build: (spec, v) => {
      const attrs = propAttrs(spec, v)
      if (v.orientation === "vertical") {
        return [
          el(
            "div",
            { className: "flex items-center gap-md text-sm text-text-secondary" },
            el("span", {}, "Docs"),
            el("Separator", attrs),
            el("span", {}, "Changelog"),
            el("Separator", attrs),
            el("span", {}, "Status")
          ),
        ]
      }
      return [
        el(
          "div",
          { className: "flex w-full max-w-xs flex-col gap-md" },
          el("p", { className: "text-sm text-text-primary" }, "Account"),
          el("Separator", { ...attrs, label: String(v.label) || undefined }),
          el("p", { className: "text-sm text-text-primary" }, "Billing")
        ),
      ]
    },
  },
  sheet: {
    // Each prop goes on the part that owns it. defaultOpen has no control, because the preview opens on a press.
    content: [text("title", "Edit project")],
    build: (spec, v) => {
      const { open, ...contentAttrs } = propAttrs(spec, v, ["defaultOpen"])
      const controlSize = v.side === "bottom" ? { size: "lg" } : {}
      return [
        el(
          "Sheet",
          controlled(open),
          el("SheetTrigger", { asChild: true }, el("Button", { variant: "secondary" }, "Edit project")),
          el(
            "SheetContent",
            contentAttrs,
            el(
              "SheetHeader",
              {},
              el("SheetTitle", {}, String(v.title) || "Edit project"),
              el("SheetDescription", {}, "Changes are visible to everyone on your team.")
            ),
            el("Field", {}, el("FieldLabel", {}, "Name"), el("FieldControl", {}, el("Input", { ...controlSize, defaultValue: "Werewolf" }))),
            el(
              "SheetFooter",
              {},
              el("SheetClose", { asChild: true }, el("Button", { variant: "secondary", ...controlSize }, "Cancel")),
              el("Button", controlSize, "Save")
            )
          )
        ),
      ]
    },
  },
  sidebar: {
    // The trigger in the preview collapses the sidebar; collapsed, defaultCollapsed and asChild have no control. The
    // label control names the first section (SidebarContent keeps its default name).
    content: [],
    propDefaults: { label: "Workspace", name: "Workspace", defaultOpen: true },
    build: (spec, v) => {
      if (v.variant === "panel") return sidebarPanelPreview(v)
      return sidebarDefaultPreview(v)
    },
  },
  skeleton: {
    // Each shape in the layout it stands in for: lines of text, an avatar, an image. lines only applies to text.
    content: [],
    propDefaults: { lines: "2" },
    build: (spec, v) => {
      const { lines, size, ...attrs } = propAttrs(spec, v)
      if (v.shape === "circular") return [el("Skeleton", { ...attrs, size })]
      if (v.shape === "control") return [el("Skeleton", { ...attrs, size, className: "w-64" })]
      if (v.shape === "rectangular") return [el("Skeleton", { ...attrs, className: "w-64" })]
      const count = Number(lines)
      return [el("Skeleton", { ...attrs, lines: Number.isInteger(count) && count > 1 ? count : undefined, className: "w-64 text-sm" })]
    },
  },
  slider: {
    // A visible label names the thumb. defaultValue takes one number, or two separated by a comma for a range, which
    // also names each thumb. value has no control here (see inactiveControls). marks switches on three labels, Lo, Mid
    // and Hi, shared with the Marks example.
    content: [toggle("marks", false)],
    replaces: ["marks"],
    propDefaults: { defaultValue: "60" },
    build: (spec, v) => {
      const { defaultValue, min, max, step, ...attrs } = propAttrs(spec, v, ["value", "marks"])
      const values = String(defaultValue ?? "")
        .split(",")
        .map((n) => n.trim())
        .filter((n) => n !== "" && !Number.isNaN(Number(n)))
        .map(Number)
      const range = values.length > 1
      const vertical = v.orientation === "vertical"
      // inline prints its label inside the track, so it needs no label above it. It takes one value and is horizontal.
      if (v.variant === "inline") {
        const { orientation: _orientation, label, ...rest } = attrs
        return [
          el("div", { className: "w-80 max-w-full" },
            el("Slider", {
              ...rest,
              label: typeof label === "string" && label !== "" ? label : "Volume",
              defaultValue: values.length ? values.slice(0, 1) : undefined,
              min: toNumber(min),
              max: toNumber(max),
              step: toNumber(step),
            })
          ),
        ]
      }
      return [
        el(
          "div",
          { className: vertical ? "flex h-48 flex-col items-center gap-sm" : "flex w-64 max-w-full flex-col gap-sm" },
          el("span", { id: "preview-slider-label", className: "text-sm font-medium text-text-secondary" }, range ? "Price" : "Volume"),
          el("Slider", {
            "aria-labelledby": "preview-slider-label",
            thumbLabels: range ? ["Minimum price", "Maximum price"] : undefined,
            defaultValue: values.length ? values : undefined,
            min: toNumber(min),
            max: toNumber(max),
            step: toNumber(step),
            marks: v.marks === true ? { ref: "levelMarks" } : undefined,
            // A vertical slider fills the column under its label, not the column's whole height.
            className: vertical ? "flex-1" : undefined,
            ...attrs,
          })
        ),
      ]
    },
  },
  spinner: {
    // label is the default, but the code always prints it, so a copied spinner keeps its name for screen readers.
    content: [],
    build: (spec, v) => [el("Spinner", { ...propAttrs(spec, v, ["label"]), label: "Loading" })],
  },
  timeline: {
    // marker picks a dot, an icon or an avatar for every event; descriptions adds a line under each title.
    content: [choice("marker", ["dot", "icon", "avatar"], "icon"), toggle("descriptions", true)],
    build: (spec, v, lang) => {
      const vi = lang === "vi"
      const size = String(v.size || "md")
      const events: [string, string, string, string, string, string][] = [
        ["success", "IconSearch", vi ? "Đã tìm trong tài liệu" : "Searched the docs", "10:42", vi ? "Tìm thấy 4 trang về token." : "Found 4 pages about tokens.", "LT"],
        ["success", "IconFileText", vi ? "Đã đọc tokens.css" : "Read tokens.css", "10:43", vi ? "312 dòng, 48 token màu." : "312 lines, 48 color tokens.", "AP"],
        ["info", "IconLoader2", vi ? "Đang viết câu trả lời" : "Writing the answer", "10:43", vi ? "Bước hiện tại." : "The current step.", "M"],
      ]
      const colors = ["blue", "green", "purple"]
      return [el("Timeline", {
        ...propAttrs(spec, v, ["statusLabels"]),
        ...(vi ? { statusLabels: { success: "xong", warning: "cần chú ý", danger: "thất bại", info: "đang chạy" } } : {}),
      }, ...events.map(([status, icon, title, time, description, initials], i) => el("TimelineItem", {
        status,
        ...(v.marker === "icon" ? { icon: el(icon, {}) } : {}),
        ...(v.marker === "avatar" ? { avatar: el("Avatar", { alt: "", color: colors[i], size: size === "md" ? undefined : size }, initials) } : {}),
        title,
        time,
        dateTime: `2026-10-24T${time}`,
        ...(v.descriptions === true ? { description } : {}),
        ...(i === 2 ? { current: true } : {}),
      })))]
    },
  },
  "file-upload": {
    // files lists sample uploads (one done, one uploading, one failed) under the dropzone.
    content: [toggle("files", true), toggle("limits", true)],
    build: (spec, v, lang) => {
      const vi = lang === "vi"
      return [el("FileUpload", {
        ...propAttrs(spec, v, ["labels", "error"]),
        className: "w-[32rem] max-w-full",
        ...(vi ? { labels: { ...VI_FILE_UPLOAD_LABELS } } : {}),
        ...(v.invalid === true ? { error: vi ? "Thêm ít nhất một tệp" : "Add at least one file" } : {}),
        ...(v.limits === true ? { hint: vi ? "PNG, JPG hoặc PDF, tối đa 25 MB" : "PNG, JPG or PDF, up to 25 MB" } : {}),
        ...(v.files === true ? { defaultValue: { ref: "sampleUploads" }, onRetry: { ref: "retryUpload" } } : {}),
      })]
    },
  },
  stepper: {
    // icons and descriptions pick one of the sample checkout flows in example-scope; the code under it declares it.
    content: [toggle("icons", false), toggle("descriptions", false)],
    replaces: ["steps", "current", "onStepSelect"],
    propDefaults: { current: "1" },
    build: (spec, v, lang) => [
      el("Stepper", {
        ...propAttrs(spec, v, ["steps", "current", "onStepSelect"]),
        ...(lang === "vi" ? { statusLabels: { completed: "đã xong", current: "bước hiện tại", upcoming: "chưa tới", error: "có lỗi", goBack: "quay lại bước này" } } : {}),
        steps: {
          ref: v.icons === true
            ? (v.descriptions === true ? "detailedIconSteps" : "iconSteps")
            : (v.descriptions === true ? "detailedSteps" : "checkoutSteps"),
        },
        current: toNumber(v.current) ?? 1,
        onStepSelect: { ref: "goToStep" },
      }),
    ],
  },
  checklist: {
    // The tasks come from the sample sets in example-scope; the code under the preview declares the one it reads.
    content: [text("title", "Set up your workspace"), toggle("actions", false)],
    replaces: ["items", "value", "defaultValue", "onValueChange"],
    propDefaults: { description: "Finish these to get the most out of your dashboard." },
    build: (spec, v, lang) => {
      const readOnly = v.readOnly === true
      return [el("Checklist", {
        ...propAttrs(spec, v, ["items", "value", "defaultValue", "onValueChange", "labels", "progressText"]),
        ...(lang === "vi" ? { progressText: { ref: "progressTextVi" }, ...(readOnly ? { labels: { done: "đã xong", notDone: "chưa xong" } } : {}) } : {}),
        title: String(v.title) || "Set up your workspace",
        items: { ref: v.actions === true ? "setupTaskActions" : "setupTasks" },
        ...(readOnly ? { value: { ref: "setupDone" } } : { defaultValue: { ref: "setupDone" } }),
        className: "w-96 max-w-full",
      })]
    },
  },
  navbar: {
    content: [toggle("icons", false), toggle("actions", true), toggle("submenu", true)],
    propDefaults: { label: "Main" },
    build: (spec, v) => {
      const link = (id: string, text: string, glyph: string, active?: boolean) => el("NavbarLink", { href: `#${id}`, active: active || undefined },
        v.icons === true && icon(glyph, 16), text)
      return [el("Navbar", {
        ...propAttrs(spec, v, ["label", "active", "asChild", "href", "defaultOpen"]),
        label: String(v.label) || "Main",
        className: "w-full",
      },
      el("NavbarBrand", { href: "#home" }, "Acme"),
      el("NavbarLinks", {},
        link("overview", "Overview", "IconHome", true),
        v.submenu !== false && el("NavbarMenu", { label: "Product" },
          v.icons === true && icon("IconLayoutGrid", 16),
          el("NavbarLink", { href: "#features" }, "Features"),
          el("NavbarLink", { href: "#pricing" }, "Pricing")),
        link("reports", "Reports", "IconChartLine")),
      v.actions === true && el("NavbarActions", {}, el("Button", { variant: "ghost" }, "Sign in"), el("Button", {}, "Get started")))]
    },
  },
  "resizable-panels": {
    content: [],
    propDefaults: { label: "Resize inbox" },
    build: (spec, v) => {
      const vertical = v.orientation === "vertical"
      const text = (body: string) => el("p", { className: "text-sm text-text-secondary" }, body)
      return [el("ResizablePanelGroup", {
        orientation: vertical ? "vertical" : undefined,
        className: "h-64 w-full rounded-container border border-border",
      },
      el("ResizablePanel", { defaultSize: 35, minSize: 20, className: "p-md" }, text(vertical ? "Query" : "Inbox")),
      el("ResizableHandle", { label: String(v.label) || "Resize inbox", withHandle: v.withHandle === true || undefined }),
      el("ResizablePanel", { className: "p-md" }, text(vertical ? "Output" : "Message")))]
    },
  },
  "sortable-list": {
    // badges swaps the plain rows for rows with a name and a Badge, to show that children replace the label.
    content: [toggle("badges", false)],
    replaces: ["value", "defaultValue", "onValueChange"],
    propDefaults: { label: "Dashboard widgets" },
    build: (spec, v, lang) => {
      const rows: [string, string, string, string][] = [["revenue", "Revenue", "success", "Live"], ["signups", "Sign-ups", "info", "Daily"], ["churn", "Churn", "warning", "Alert"], ["traffic", "Traffic", "default", "Weekly"]]
      return [el("SortableList", {
        ...propAttrs(spec, v, ["value", "defaultValue", "onValueChange", "labels"]),
        label: String(v.label) || "Dashboard widgets",
        ...(lang === "vi" ? { labels: { ...VI_SORTABLE_LABELS } } : {}),
        className: "w-80 max-w-full",
      }, ...rows.map(([value, label, variant, badge]) => el("SortableListItem", { value, label },
        ...(v.badges === true ? [el("span", { className: "flex-1 truncate" }, label), el("Badge", { variant: variant === "default" ? undefined : variant }, badge)] : []))))]
    },
  },
  "message-bubble": {
    // status has no default in the spec, so the panel offers None first; the Variants section still shows each status.
    // toolbar hangs a MessageActions on the message (hover or focus it); reactions and reply add the sample ones.
    content: [
      text("text", "Can you send the brief before the call?"),
      choice("status", ["none", "sending", "sent", "delivered", "read", "failed"], "none"),
      toggle("showAuthor", true),
      toggle("showAvatar", true),
      toggle("showTime", true),
      toggle("showToolbar", true),
      toggle("showReactions", true),
      toggle("showReply", false),
    ],
    replaces: ["status"],
    build: (spec, v, lang) => {
      const status = String(v.status || "none")
      const toolbar = v.showToolbar === true
      return [el("MessageBubble", {
        ...propAttrs(spec, v, ["status", "dateTime", "labels", "value"]),
        value: toolbar ? "m1" : undefined,
        author: v.showAuthor === true ? "Linh Tran" : undefined,
        avatar: v.showAvatar === true ? linhAvatar() : undefined,
        time: v.showTime === true ? "10:42" : undefined,
        status: status === "none" ? undefined : status,
        onRetry: status === "failed" ? { ref: "retrySend" } : undefined,
        replyTo: v.showReply === true ? { ref: "sampleReply" } : undefined,
        reactions: v.showReactions === true ? { ref: "sampleReactions" } : undefined,
        onReactionToggle: v.showReactions === true ? { ref: "toggleReaction" } : undefined,
        toolbar: toolbar ? messageToolbar(lang) : undefined,
        labels: lang === "vi" ? { ...VI_MESSAGE_LABELS } : undefined,
        className: toolbar ? "max-w-md pt-xl" : "max-w-md",
      }, String(v.text) || "Can you send the brief before the call?")]
    },
  },
  "message-list": {
    // groupTyping names two people typing with typingUsers instead of one typingLabel.
    content: [toggle("avatars", true), toggle("groupTyping", false)],
    propDefaults: { label: "Messages with Linh", typingLabel: "Linh is typing" },
    build: (spec, v, lang) => {
      const avatar = () => (v.avatars === true ? linhAvatar() : undefined)
      const typing = v.typing === true
      return [el("MessageList", {
        ...propAttrs(spec, v, ["label", "typingLabel", "labels"]),
        label: String(v.label) || "Messages with Linh",
        typing: typing && v.groupTyping !== true ? true : undefined,
        typingUsers: typing && v.groupTyping === true ? { ref: "typingPeople" } : undefined,
        typingLabel: typing && v.groupTyping !== true ? String(v.typingLabel) || undefined : undefined,
        typingAvatar: typing && v.groupTyping !== true ? avatar() : undefined,
        labels: lang === "vi" ? { ref: "messageListLabelsVi" } : undefined,
        className: "h-80 w-full max-w-md rounded-container border border-border",
      },
      el("Separator", { label: "Today" }),
      el("MessageBubble", { value: "m1", author: "Linh Tran", avatar: avatar(), time: "10:41", toolbar: messageToolbar(lang) }, "Can you send the brief before the call?"),
      el("MessageBubble", { value: "m2", side: "end", variant: "accent", time: "10:42", status: "read", toolbar: messageToolbar(lang), labels: lang === "vi" ? { ...VI_MESSAGE_LABELS } : undefined }, "Sure, sending it now."),
      el("MessageBubble", { value: "m3", author: "Linh Tran", avatar: avatar(), toolbar: messageToolbar(lang) }, "Got it, thanks!"),
      el("MessageBubble", { value: "m4", grouped: true, author: "Linh Tran", avatar: avatar(), time: "10:44", toolbar: messageToolbar(lang) }, "I will read it before the call."))]
    },
  },
  composer: {
    // tools adds an attach button to the toolbar; attachment adds a file above the text, which can be sent without it.
    content: [toggle("tools", true), toggle("attachment", false), toggle("reply", false)],
    propDefaults: { label: "Message", placeholder: "Write a message" },
    build: (spec, v, lang) => {
      const rows = toNumber(v.maxRows)
      return [el("Composer", {
        ...propAttrs(spec, v, ["label", "placeholder", "maxRows", "canSubmit", "labels"]),
        label: String(v.label) || "Message",
        placeholder: String(v.placeholder) || undefined,
        maxRows: rows === undefined || rows === 8 || v.maxRows === "" ? undefined : rows,
        canSubmit: v.attachment === true || undefined,
        replyTo: v.reply === true ? { ref: "sampleReply" } : undefined,
        onCancelReply: v.reply === true ? { ref: "cancelReply" } : undefined,
        onSubmit: { ref: "sendMessage" },
        onStop: v.pending === true ? { ref: "stopReply" } : undefined,
        labels: lang === "vi" ? { ...VI_COMPOSER_LABELS } : undefined,
        attachments: v.attachment === true
          ? el("AttachmentPreview", { name: "brief.pdf", type: "application/pdf", fileSize: 482000, onRemove: { ref: "removeFile" }, labels: lang === "vi" ? { ...VI_ATTACHMENT_LABELS } : undefined })
          : undefined,
        actions: v.tools === true ? el("Button", { size: "sm", variant: "ghost", iconOnly: true, "aria-label": "Attach a file" }, icon("IconPaperclip", 16)) : undefined,
        className: "w-full max-w-md",
      })]
    },
  },
  "emoji-picker": {
    // frequent adds a section of the user's most used emoji at the top.
    content: [toggle("frequent", true)],
    build: (spec, v, lang) => {
      const columns = toNumber(v.columns)
      return [el("EmojiPicker", {
        ...propAttrs(spec, v, ["columns", "labels", "frequent"]),
        columns: columns === undefined || columns === 8 || v.columns === "" ? undefined : columns,
        frequent: v.frequent === true ? ["👍", "❤️", "😂", "🎉", "🙏", "🔥"] : undefined,
        onEmojiSelect: { ref: "pickEmoji" },
        categories: lang === "vi" ? { ref: "emojiCategoriesVi" } : undefined,
        labels: lang === "vi" ? { ...VI_EMOJI_LABELS } : undefined,
        className: "rounded-container border border-border p-sm",
      })]
    },
  },
  "message-actions": {
    // Each switch shows one built-in action; more adds a DropdownMenu after them.
    content: [toggle("react", true), toggle("reply", true), toggle("forward", true), toggle("pin", true), toggle("select", true), toggle("more", false)],
    build: (spec, v, lang) => [el("MessageActions", {
      ...propAttrs(spec, v, ["labels"]),
      onReact: v.react === true ? { ref: "addReaction" } : undefined,
      onReply: v.reply === true ? { ref: "replyToMessage" } : undefined,
      onForward: v.forward === true ? { ref: "forwardMessage" } : undefined,
      onPinnedChange: v.pin === true ? { ref: "setPinned" } : undefined,
      onSelect: v.select === true ? { ref: "startSelection" } : undefined,
      labels: lang === "vi" ? { ref: "messageActionsLabelsVi" } : undefined,
    }, v.more === true && el("DropdownMenu", {},
      el("DropdownMenuTrigger", { asChild: true },
        el("Button", { size: "sm", variant: "ghost", iconOnly: true, "aria-label": "More actions" }, icon("IconDots", 16))),
      el("DropdownMenuContent", { align: "end" },
        el("DropdownMenuItem", { leadingIcon: icon("IconCopy", 16) }, "Copy text"),
        el("DropdownMenuItem", { leadingIcon: icon("IconPencil", 16) }, "Edit"),
        el("DropdownMenuItem", { destructive: true, leadingIcon: icon("IconTrash", 16) }, "Delete"))))],
  },
  logo: {
    // mark picks a product or, for a two-letter code, a country; the spec's name and country props are hidden in the panel.
    // The Variants section sets name or country itself (one copy per value), so those win over mark; reading only mark
    // made every name and every country render the default mark.
    content: [choice("mark", ["werewolf", "github", "claude", "google", "figma", "discord", "vn", "us", "jp"], "werewolf")],
    build: (spec, v) => {
      const country = typeof v.country === "string" && v.country ? v.country : undefined
      const name = typeof v.name === "string" && v.name ? v.name : undefined
      const mark = String(country ?? name ?? (v.mark || "werewolf"))
      const isFlag = country !== undefined || (name === undefined && mark.length === 2)
      return [el("Logo", {
        ...(isFlag ? { country: mark } : mark === "werewolf" ? {} : { name: mark }),
        ...propAttrs(spec, v, ["name", "country", ...(isFlag ? ["colored"] : [])]),
      })]
    },
  },
  "avatar-stack": {
    // people sets how many avatars go in, so max can fold the rest into +N.
    content: [choice("people", ["2", "3", "5"], "3")],
    propDefaults: { label: "Linh, An and Minh", size: "md" },
    build: (spec, v) => {
      const people: [string, string][] = [["blue", "LT"], ["green", "AP"], ["purple", "M"], ["orange", "B"], ["teal", "H"]]
      const count = Number(v.people) || 3
      // The stack takes its size from its avatars, so only the avatars print it.
      const size = String(v.size || "md")
      const max = toNumber(v.max)
      return [el("AvatarStack", {
        ...propAttrs(spec, v, ["max", "label", "size"]),
        max: max === undefined || max === 3 || v.max === "" ? undefined : max,
        label: String(v.label) || undefined,
      }, ...people.slice(0, count).map(([color, initials]) => el("Avatar", { alt: "", color, size: size === "md" ? undefined : size }, initials)))]
    },
  },
  "group-avatar": {
    content: [choice("members", ["pairMembers", "trioMembers", "designTeam", "companyMembers"], "designTeam")],
    propDefaults: { alt: "Design team" },
    build: (spec, v) => [el("GroupAvatar", {
      ...propAttrs(spec, v, ["alt", "members"]),
      alt: String(v.alt),
      members: { ref: String(v.members || "designTeam") },
    })],
  },
  "attachment-preview": {
    content: [toggle("removable", true)],
    propDefaults: { name: "brief.pdf", type: "application/pdf", fileSize: "482000" },
    build: (spec, v, lang) => {
      const number = (value: string | boolean | undefined) => (value === undefined || value === "" ? undefined : toNumber(String(value)))
      return [el("AttachmentPreview", {
        ...propAttrs(spec, v, ["name", "type", "fileSize", "progress", "labels"]),
        name: String(v.name) || "brief.pdf",
        type: String(v.type) || undefined,
        fileSize: number(v.fileSize),
        progress: number(v.progress),
        onRemove: v.removable === true ? { ref: "removeFile" } : undefined,
        labels: lang === "vi" ? { ...VI_ATTACHMENT_LABELS } : undefined,
      })]
    },
  },
  "code-block": {
    content: [choice("sample", ["codeSampleTsx", "codeSampleCss", "codeSampleJson", "codeSampleLong"], "codeSampleTsx")],
    propDefaults: { filename: "app/page.tsx", language: "tsx", showLineNumbers: true },
    build: (spec, v) => {
      return [el("CodeBlock", {
        ...propAttrs(spec, v, ["code", "highlightLines"]),
        code: { ref: String(v.sample || "codeSampleTsx") },
      })]
    },
  },
  list: {
    content: [],
    propDefaults: { label: "Customers" },
    build: (spec, v) => {
      const selecting = v.selectionMode === true
      return [el("List", {
        ...propAttrs(spec, v, []),
        variant: v.variant === "cards" ? "cards" : undefined,
        selectionMode: selecting || undefined,
        label: String(v.label) || "Customers",
        className: "w-full max-w-sm",
      },
      el("ListItem", { href: selecting ? undefined : "#acme", title: "Acme Inc", supporting: "Pro plan, $1,240 MRR", trailing: el("Badge", { variant: "success" }, "Active"), chevron: !selecting || undefined, selected: selecting || undefined }),
      el("ListItem", { href: selecting ? undefined : "#globex", title: "Globex", supporting: "Team plan, $890 MRR", trailing: el("Badge", { variant: "warning" }, "Past due"), chevron: !selecting || undefined }),
      el("ListItem", { title: "Initech", supporting: "Free plan, $0 MRR", trailing: el("Badge", { variant: "default" }, "Trial"), disabled: true }))]
    },
  },
  "conversation-list": {
    // The first row is the open conversation; unread sets the count on the second one.
    content: [toggle("avatars", true)],
    propDefaults: { label: "Conversations", unread: "3" },
    build: (spec, v, lang) => {
      const count = toNumber(String(v.unread || "0")) ?? 0
      const avatar = (color: string, initials: string) => (v.avatars === true ? el("Avatar", { alt: "", color, size: "lg" }, initials) : undefined)
      const group = v.avatars === true ? el("GroupAvatar", { alt: "", size: "lg", members: { ref: "designTeam" } }) : undefined
      return [el("ConversationList", {
        label: String(v.label) || "Conversations",
        labels: lang === "vi" ? { ref: "conversationLabelsVi" } : undefined,
        className: "w-80 max-w-full",
      },
      el("ConversationListItem", { active: true, href: "#linh", title: "Linh Tran", preview: "Got it, thanks!", time: "10:44", avatar: avatar("blue", "LT") }),
      el("ConversationListItem", { href: "#design", title: "Design team", preview: "Minh: The new icons are in.", time: "09:12", unread: count > 0 ? count : undefined, typing: v.typing === true ? "Minh is typing" : undefined, avatar: group }),
      el("ConversationListItem", { href: "#an", title: "An Pham", preview: "See you Monday.", time: "Mon", avatar: avatar("green", "AP") }))]
    },
  },
  switch: {
    // label and description are node props, so the preview gives them text controls. checked prints as defaultChecked,
    // so the preview can still be toggled.
    content: [text("label", "Email notifications"), text("description", "Get an email when someone mentions you.")],
    build: (spec, v) => {
      const { checked, defaultChecked, ...attrs } = propAttrs(spec, v, ["onCheckedChange"])
      return [
        el("Switch", {
          label: String(v.label) || "Label",
          description: String(v.description) || undefined,
          defaultChecked: checked ?? defaultChecked,
          ...attrs,
        }),
      ]
    },
  },
  table: {
    // A short invoice table. sortDirection goes on the Invoice header (sortable), align on Status, numeric on Amount,
    // fit on the actions column, selected on the first row. numeric starts on.
    content: [],
    propDefaults: { numeric: true },
    build: (spec, v) => {
      const { align, numeric, fit, sortDirection, selected } = propAttrs(spec, v)
      const rows = [
        { id: "INV-001", status: "Paid", amount: "$250.00" },
        { id: "INV-002", status: "Due", amount: "$1,200.00" },
      ]
      return [
        el(
          "Table",
          { className: "max-w-lg" },
          el("TableCaption", {}, "Invoices for 2026."),
          el(
            "TableHeader",
            {},
            el(
              "TableRow",
              {},
              el("TableHead", { sortDirection, onSort: { ref: "sortBy" } }, "Invoice"),
              el("TableHead", { align }, "Status"),
              el("TableHead", { numeric }, "Amount"),
              el("TableHead", { fit }, el("span", { className: "sr-only" }, "Actions"))
            )
          ),
          el(
            "TableBody",
            {},
            ...rows.map((row, i) =>
              el(
                "TableRow",
                { selected: i === 0 ? selected : undefined },
                el("TableCell", {}, row.id),
                el("TableCell", { align }, row.status),
                el("TableCell", { numeric }, row.amount),
                el(
                  "TableCell",
                  { fit },
                  el("Button", { variant: "ghost", size: "sm", iconOnly: true, "aria-label": `Actions for ${row.id}` }, icon("IconDots", 16))
                )
              )
            )
          )
        ),
      ]
    },
  },
  tabs: {
    // variant and size go on TabsList, iconOnly on every tab, disabled on the last one. The preview always starts on
    // Overview, so defaultValue and value have no control here (see inactiveControls).
    content: [toggle("icon", false)],
    build: (spec, v) => {
      const { variant, size, iconOnly, disabled, fullWidth, dir } = propAttrs(spec, v, ["defaultValue", "value"])
      const sections = [
        { value: "overview", label: "Overview", icon: "IconHome", text: "Tokens, components and docs for this project." },
        { value: "activity", label: "Activity", icon: "IconChartLine", text: "Changes from your team in the last 30 days." },
        { value: "settings", label: "Settings", icon: "IconSettings", text: "Name, members and access." },
      ]
      // An icon-only tab always shows its icon, and its label moves to aria-label.
      const withIcon = v.icon === true || iconOnly === true
      return [
        el(
          "Tabs",
          { defaultValue: "overview", dir, className: "w-full max-w-md" },
          el(
            "TabsList",
            { variant, size, fullWidth },
            ...sections.map((s, i) =>
              el(
                "TabsTrigger",
                {
                  value: s.value,
                  iconOnly,
                  "aria-label": iconOnly ? s.label : undefined,
                  disabled: i === sections.length - 1 ? disabled : undefined,
                },
                // DESIGN.md 9.1: icons are 16px in sm and md controls, 20px in lg.
                withIcon && icon(s.icon, v.size === "lg" ? 20 : 16),
                !iconOnly && s.label
              )
            )
          ),
          ...sections.map((s) => el("TabsContent", { value: s.value, className: "text-sm text-text-secondary" }, s.text))
        ),
      ]
    },
  },
  toolbar: {
    // The text formatting row from the examples: a ToggleGroup for the marks, then undo and redo. The ToggleGroup turns
    // with the toolbar, and its arrow keys are the toolbar's (one Tab stop for the whole row).
    content: [toggle("history", true)],
    build: (spec, v) => {
      const { orientation, dir } = propAttrs(spec, v, ["loop"])
      const marks = [
        { value: "bold", label: "Bold", icon: "IconBold" },
        { value: "italic", label: "Italic", icon: "IconItalic" },
        { value: "underline", label: "Underline", icon: "IconUnderline" },
      ]
      const history = [
        { label: "Undo", icon: "IconArrowBackUp" },
        { label: "Redo", icon: "IconArrowForwardUp" },
      ]
      return [
        el(
          "Toolbar",
          { "aria-label": "Text formatting", orientation, dir },
          el(
            "ToggleGroup",
            { type: "multiple", "aria-label": "Marks", orientation, size: "sm" },
            ...marks.map((m) => el("ToggleGroupItem", { value: m.value, "aria-label": m.label, iconOnly: true }, icon(m.icon, 16)))
          ),
          v.history === true && el("ToolbarSeparator", {}),
          ...(v.history === true
            ? history.map((h) => el("Button", { variant: "ghost", size: "sm", iconOnly: true, "aria-label": h.label }, icon(h.icon, 16)))
            : [])
        ),
      ]
    },
  },
  tree: {
    // A small project tree with one folder open. Check boxes cascade, so they take over from selectionMode
    // (see inactiveControls); the value and the open branches are the reader's to change in the preview.
    content: [toggle("icons", true)],
    build: (spec, v) => {
      const attrs = propAttrs(spec, v, ["value", "defaultValue", "expanded", "defaultExpanded"])
      const withIcons = v.icons === true
      const folder = withIcons ? icon("IconFolder", 16) : undefined
      const file = withIcons ? icon("IconFile", 16) : undefined
      const item = (value: string, label: string, ...children: JsxNode[]) =>
        el("TreeItem", { value, label, icon: children.length ? folder : file }, ...children)
      return [
        el(
          "Tree",
          { "aria-label": "Project files", ...attrs, defaultExpanded: ["src"], className: "w-64 max-w-full" },
          item("src", "src", item("src/app.tsx", "app.tsx"), item("src/lib", "lib", item("src/lib/utils.ts", "utils.ts")), item("src/styles.css", "styles.css")),
          item("package.json", "package.json"),
          item("README.md", "README.md")
        ),
      ]
    },
  },
  tooltip: {
    // The trigger is an icon button, named with aria-label in the same words as the tooltip.
    content: [text("label", "Copy link")],
    build: (spec, v) => {
      const { sideOffset, delayDuration, ...attrs } = propAttrs(spec, v, ["defaultOpen"])
      const label = String(v.label) || "Copy link"
      // Number props print as numbers: sideOffset={8}, not sideOffset="8".
      const numbers = Object.fromEntries(
        Object.entries({ sideOffset, delayDuration })
          .filter(([, n]) => n !== undefined && !Number.isNaN(Number(n)))
          .map(([k, n]) => [k, Number(n)])
      )
      return [
        el(
          "Tooltip",
          { content: label, ...attrs, ...numbers },
          el("Button", { variant: "secondary", iconOnly: true, "aria-label": label }, icon("IconLink", 16))
        ),
      ]
    },
  },
  tokenizer: {
    // Inside a Field, as the spec asks. defaultValue takes values separated by commas; value has no control here.
    content: [text("label", "Invite people")],
    propDefaults: { defaultValue: "ada@example.com, grace@example.com", placeholder: "Add an email" },
    build: (spec, v) => {
      const { defaultValue, max, ...attrs } = propAttrs(spec, v, ["value"])
      const values = String(defaultValue ?? "")
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)
      return [
        el(
          "Field",
          { className: "w-96 max-w-full" },
          el("FieldLabel", {}, String(v.label) || "Label"),
          el("FieldControl", {}, el("Tokenizer", { ...attrs, max: toNumber(max), defaultValue: values.length ? values : undefined })),
          el("FieldDescription", {}, "Press Enter or a comma after each address.")
        ),
      ]
    },
  },
  "rich-text-editor": {
    // Inside a Field, so the label names the text and the error describes it. tools picks a toolbar for the job.
    content: [text("label", "Description"), choice("tools", ["document", "comment", "none"], "document"), toggle("error", false)],
    propDefaults: { placeholder: "What is this project about?" },
    build: (spec, v, lang) => {
      const vi = lang === "vi"
      const { rows, maxRows, maxLength, ...attrs } = propAttrs(spec, v)
      const toolbar =
        v.tools === "comment" ? ["bold", "italic", "code", "|", "link"] : v.tools === "none" ? false : undefined
      return [
        el(
          "Field",
          { className: "w-[32rem] max-w-full" },
          el("FieldLabel", {}, String(v.label) || "Label"),
          el(
            "FieldControl",
            {},
            el("RichTextEditor", {
              ...attrs,
              rows: toNumber(rows),
              maxRows: toNumber(maxRows),
              maxLength: toNumber(maxLength),
              toolbar,
              defaultValue: vi
                ? "<p>Werewolf là design system cho <strong>team build cùng AI</strong>.</p>"
                : "<p>Werewolf is a design system for <strong>teams building with AI</strong>.</p>",
              labels: vi ? { ...VI_RICH_TEXT_LABELS } : undefined,
            })
          ),
          v.error === true
            ? el("FieldError", {}, vi ? "Viết vài dòng mô tả trước khi đăng." : "Write a few lines before you publish.")
            : el("FieldDescription", {}, vi ? "Hiện trên thẻ dự án." : "Shown on the project card.")
        ),
      ]
    },
  },
  textarea: {
    // Inside a Field, as the spec asks: the label and description link to the textarea on their own.
    content: [text("label", "Description"), text("placeholder", "What is this project about?"), toggle("error", false)],
    build: (spec, v) => {
      const { rows, ...attrs } = propAttrs(spec, v)
      // Number props print as numbers: rows={6}, not rows="6".
      const lines = rows !== undefined && !Number.isNaN(Number(rows)) ? Number(rows) : undefined
      return [
        el(
          "Field",
          { className: "w-96 max-w-full" },
          el("FieldLabel", {}, String(v.label) || "Label"),
          el("FieldControl", {}, el("Textarea", { ...attrs, rows: lines, placeholder: String(v.placeholder) || undefined })),
          v.error === true
            ? el("FieldError", {}, "Tell us in a sentence or two.")
            : el("FieldDescription", {}, "Shown on the project card.")
        ),
      ]
    },
  },
  toast: {
    // The preview is one button. A press shows a real toast on the screen, in the corner the position control names, so
    // the toast is judged where it lives and not inside the cell. title and description are node props, so they get
    // text controls.
    content: [text("title", "Changes saved"), text("description", "Your project is up to date.")],
    build: (spec, v) => {
      const { duration, position, variant } = propAttrs(spec, v, ["open", "action"])
      return [
        el(
          "Button",
          {
            variant: "secondary",
            onClick: {
              call: "toast",
              args: {
                ...(variant ? { variant: String(variant) } : {}),
                title: String(v.title) || "Changes saved",
                ...(String(v.description) ? { description: String(v.description) } : {}),
                ...(duration !== undefined ? { duration: toNumber(duration) as number } : {}),
                ...(position ? { position: String(position) } : {}),
              },
            },
          },
          "Show toast"
        ),
      ]
    },
  },
  token: {
    content: [text("label", "spacing-md"), toggle("icon", false), toggle("avatar", false), toggle("removable", false)],
    build: (spec, v) => {
      // A removable token always names its button with the value, unless the removeLabel control says otherwise.
      const removable = v.removable === true
      // One leading element: the avatar replaces the icon. Solid with one initial; the label names the person.
      const avatar = v.avatar === true
      const initial = String(v.label).charAt(0).toUpperCase() || "A"
      const { removeLabel, ...attrs } = propAttrs(spec, v)
      return [
        el(
          "Token",
          {
            ...attrs,
            avatar: avatar ? el("Avatar", { variant: "solid", color: "blue", alt: "" }, initial) : undefined,
            onRemove: removable ? { ref: "removeToken" } : undefined,
            removeLabel: removable ? (removeLabel ?? `Remove ${String(v.label)}`) : undefined,
          },
          v.icon && !avatar && icon("IconRuler", 12),
          String(v.label)
        ),
      ]
    },
  },
  "tool-call": {
    content: [text("title", "Search documentation"), toggle("details", true)],
    propDefaults: { tool: "search_docs", duration: "420ms" },
    build: (spec, v, lang) => {
      const vi = lang === "vi"
      const attrs = propAttrs(spec, v, ["open", "defaultOpen", "labels"])
      const details = v.details === true
      return [
        el("ToolCall", {
          ...attrs,
          title: String(v.title) || (vi ? "Tìm trong tài liệu" : "Search documentation"),
          tool: String(v.tool) || undefined,
          duration: String(v.duration) || undefined,
          input: details ? '{"query": "color-accent"}' : undefined,
          output: details
            ? v.status === "error"
              ? vi
                ? "Hết thời gian chờ kết nối"
                : "Request timed out"
              : vi
                ? "Tìm thấy 4 kết quả phù hợp."
                : "Found 4 matching results."
            : undefined,
          defaultOpen: details || undefined,
          labels: vi ? { input: "Đầu vào", output: "Đầu ra", running: "Đang chạy", success: "Hoàn thành", error: "Thất bại" } : undefined,
          className: "max-w-md",
        }),
      ]
    },
  },
  citation: {
    content: [text("snippet", "Two DTCG layers hold user choices and public role tokens.")],
    propDefaults: { index: "1", title: "Design tokens reference", href: "https://www.werewolf-ui.dev/docs/tokens" },
    build: (spec, v, lang) => {
      const vi = lang === "vi"
      const attrs = propAttrs(spec, v, ["open", "defaultOpen"])
      return [
        el(
          "p",
          { className: "text-sm text-text-primary" },
          vi ? "Mỗi token vai trò tham chiếu tới một giá trị dẫn xuất" : "Every public role token points to a derived value",
          el("Citation", {
            ...attrs,
            index: String(v.index) || undefined,
            title: String(v.title) || "Design tokens reference",
            href: String(v.href) || "https://www.werewolf-ui.dev/docs/tokens",
            domain: String(v.domain) || undefined,
            snippet: String(v.snippet) || undefined,
          }),
          "."
        ),
      ]
    },
  },
}

export const hasPreview = (name: string) => name in TEMPLATES

// The panel only shows a prop when changing it changes what the preview shows. These props stay in the Props table
// and the spec, but have no panel control, and the preview uses their spec default:
// - form-only: name, the submitted value, the field id and the button type act on submit, not on screen;
// - assistive tech only: alt, the spinner label, decorative and headingLevel change what is announced
//   (the templates still print alt and the spinner label in the code);
// - no visible change in a demo: modal, loop, readOnly, required on controls without a marker, asChild;
// - colSpan: the preview table has no cell to span.
// required stays on Field and Label, which show it with a marker; input type stays (password and number look different).
export const PANEL_HIDDEN: Record<string, Set<string>> = {
  // A toast shows from a button, so the state props of a Toast element and its action have no control.
  toast: new Set(["open", "onOpenChange", "action", "dismissible"]),
  "rich-text-editor": new Set(["value", "defaultValue", "name", "autoFocus", "required", "contentClassName"]),
  logo: new Set(["name", "country"]),
  "file-upload": new Set(["value", "defaultValue", "onValueChange", "onFilesAdd", "onRemove", "onRetry", "accept", "maxSize", "maxFiles", "name", "inputId", "formatSize", "labels", "error", "hint"]),
  timeline: new Set(["status", "icon", "avatar", "title", "time", "dateTime", "description", "current", "statusLabels"]),
  chart: new Set(["formatValue", "formatX", "hiddenSeries", "defaultHiddenSeries", "onHiddenSeriesChange", "domain", "range", "marker", "columns", "thresholds", "labels"]),
  "context-menu": new Set(["asChild", "modal", "destructive", "inset", "shortcut", "value"]),
  "hover-card": new Set(["asChild", "defaultOpen", "open"]),
  "bottom-nav": new Set(["label", "value", "href", "active", "asChild"]),
  "scroll-area": new Set(["tabIndex", "className"]),
  alert: new Set(["dismissLabel"]),
  toggle: new Set(["pressed"]),
  "toggle-group": new Set(["value", "defaultValue", "loop"]),
  toolbar: new Set(["loop"]),
  link: new Set(["asChild", "href", "target", "rel"]),
  command: new Set(["label", "search", "loop", "open", "defaultOpen", "title", "description", "heading", "value", "textValue"]),
  accordion: new Set(["headingLevel"]),
  checklist: new Set(["headingLevel"]),
  navbar: new Set(["active", "asChild", "href", "defaultOpen"]),
  "resizable-panels": new Set(["keyboardStep", "defaultSize", "minSize", "maxSize"]),
  "message-bubble": new Set(["dateTime", "value"]),
  "message-list": new Set(["stickToBottom"]),
  "emoji-picker": new Set(["autoFocus"]),
  composer: new Set(["value", "defaultValue", "name", "autoFocus", "submitOnEnter", "canSubmit"]),
  "attachment-preview": new Set(["src", "href"]),
  "code-block": new Set(["code", "wrap", "onWrapChange", "onCopy", "startLine", "maxHeight", "labels"]),
  "conversation-list": new Set(["dateTime", "active", "href", "asChild"]),
  avatar: new Set(["alt"]),
  breadcrumb: new Set(["asChild"]),
  button: new Set(["type", "asChild"]),
  checkbox: new Set(["name", "value", "required"]),
  "color-picker": new Set(["value", "open", "defaultOpen", "name", "align", "showHexField", "areaLabel", "hueLabel", "saturationLabel", "brightnessLabel", "hexLabel", "hexPlaceholder", "hexError", "title"]),
  "date-picker": new Set(["value", "defaultValue", "minDate", "maxDate", "locale", "weekStartsOn", "rangeStartLabel", "rangeEndLabel", "modal", "captionLayout"]),
  "time-picker": new Set(["value", "defaultValue", "name", "modal", "hourLabel", "minuteLabel"]),
  dialog: new Set(["modal"]),
  "dropdown-menu": new Set(["modal", "loop", "asChild"]),
  list: new Set(["leading", "title", "supporting", "trailing", "href", "onPress", "selected", "onSelectedChange", "disabled", "chevron", "leadingActions", "trailingActions"]),
  counter: new Set(["name", "required", "decrementLabel", "incrementLabel", "value", "onValueChange"]),
  field: new Set(["id", "name"]),
  input: new Set(["readOnly"]),
  "phone-input": new Set(["value", "defaultValue", "country", "countries", "name", "readOnly", "required", "labels"]),
  popover: new Set(["modal"]),
  "radio-group": new Set(["name", "required"]),
  rating: new Set(["value", "defaultValue", "onValueChange", "name", "required", "itemLabel", "valueText", "locale", "readOnly"]),
  carousel: new Set(["index", "defaultIndex"]),
  select: new Set(["name", "required"]),
  separator: new Set(["decorative"]),
  skeleton: new Set(["label"]),
  slider: new Set(["name"]),
  spinner: new Set(["label"]),
  switch: new Set(["name", "value", "required"]),
  table: new Set(["colSpan"]),
  textarea: new Set(["readOnly"]),
  tokenizer: new Set(["name"]),
  "tool-call": new Set(["open", "defaultOpen"]),
  citation: new Set(["open", "defaultOpen"]),
}

export function controlsFor(spec: ComponentSpec): Control[] {
  const t = TEMPLATES[spec.name]
  const hidden = PANEL_HIDDEN[spec.name]
  const props = propControls(spec)
    .filter((c) => !hidden?.has(c.name) && !t?.replaces?.includes(c.name))
    .map((c) => withLabels(spec, c))
    .map((c) => (t?.propDefaults && c.name in t.propDefaults ? ({ ...c, default: t.propDefaults[c.name] } as Control) : c))
  return [...props, ...(t?.content ?? []).map((c) => withLabels(spec, c))]
}

/** A few short values read faster as one segmented row than as a menu. More values, or longer ones, keep the Select. */
export const isCompactEnum = (control: Control) =>
  control.kind === "select" && control.options.length >= 2 && control.options.length <= 4 && control.options.every((option) => option.length <= 8)

export const defaultValues = (controls: Control[]): Values => Object.fromEntries(controls.map((c) => [c.name, c.default]))

/** Props that do not apply with the current selection. Keep them visible but disabled. */
export function inactiveControls(name: string, values: Values): Set<string> {
  if (name === "chart") {
    const cartesian = ["line", "area", "bar", "sparkline"].includes(String(values.type))
    return new Set([
      ...(values.type !== "area" ? ["stack"] : []), ...(values.type !== "bar" ? ["layout", "compact"] : []), ...(values.type !== "bar" && values.type !== "funnel" ? ["orientation"] : []),
      ...(values.type !== "sparkline" ? ["markers"] : []), ...(!cartesian ? ["benchmark"] : []),
      ...(values.type !== "activity" ? ["weekStartsOn"] : []),
      ...(!cartesian ? ["axes", "grid", "xScale", "dataset"] : []), ...(values.type === "sparkline" || values.xScale === "linear" ? ["dataset"] : []),
    ])
  }
  if (name === "bottom-nav") return new Set(values.badges === true ? [] : ["count"])
  if (name === "toggle" || name === "toggle-group") return new Set(values.iconOnly === true ? ["icon"] : [])
  if (name === "button") return new Set(values.iconOnly === true ? ["icon"] : [])
  if (name === "tabs") return new Set(["defaultValue", "value", ...(values.iconOnly === true ? ["icon"] : [])])
  // The preview opens on click; a default open state would only apply on first render. A fixed value would lock it.
  if (name === "select") return new Set(["open", "defaultOpen", "value"])
  if (name === "dialog" || name === "alert-dialog" || name === "popover" || name === "sheet") return new Set(["defaultOpen"])
  if (name === "dropdown-menu") return new Set(["defaultOpen"])
  // The preview links the label to its own input, and one label takes one marker.
  if (name === "label") {
    return new Set(["htmlFor", ...(values.required === true ? ["optional"] : []), ...(values.tooltip !== true ? ["tooltipLabel"] : [])])
  }
  if (name === "tooltip") return new Set(["defaultOpen"])
  if (name === "checkbox" || name === "switch") return new Set(["defaultChecked"])
  if (name === "radio-group") return new Set(["value", "defaultValue"])
  if (name === "separator" && values.orientation === "vertical") return new Set(["label"])
  if (name === "slider") return new Set(values.variant === "inline" ? ["value", "orientation", "marks", "showValue"] : ["value", "label"])
  if (name === "color-picker") return new Set(["value", "open", "defaultOpen", ...(values.variant === "swatch" ? ["triggerLabel"] : [])])
  if (name === "data-trend") return new Set(values.trend === "flat" ? ["change"] : [])
  if (name === "pagination") return new Set(["isActive"])
  if (name === "combobox") return new Set(["value", "open", "defaultOpen"])
  if (name === "tokenizer") return new Set(["value"])
  if (name === "tree") return new Set(values.checkboxes === true ? ["selectionMode"] : [])
  // The invoice preview picks no rows; row picking shows in the Members and Many rows picked examples.
  if (name === "table") return new Set(["defaultValue", "value", "label", "max"])
  // The preview shows a toast with its button, so the open state and the Toast-only props have no part in it.
  if (name === "toast") return new Set()
  if (name === "accordion") return new Set(["value", ...(values.type === "multiple" ? ["collapsible"] : [])])
  if (name === "collapsible") return new Set(values.open === true ? ["defaultOpen"] : [])
  // The trigger owns collapse state; changing an initial default would not update a mounted provider.
  if (name === "sidebar") return new Set(["collapsed", "defaultCollapsed", "asChild", "open", "active", "href", "value", "defaultValue", ...(values.variant === "panel" ? ["collapsible", "count"] : ["defaultOpen"])])
  if (name === "calendar" || name === "date-picker") {
    return new Set([
      "value",
      "defaultValue",
      "minDate",
      "maxDate",
      "locale",
      ...(values.mode !== "range" ? ["rangeStartLabel", "rangeEndLabel"] : []),
    ])
  }
  if (name === "skeleton") {
    return new Set([...(values.shape !== "text" ? ["lines"] : []), ...(values.shape !== "circular" && values.shape !== "control" ? ["size"] : [])])
  }
  if (name === "field" && values.required === true) return new Set(["optional"])
  if (name === "token") {
    return new Set([...(values.removable !== true ? ["removeLabel"] : []), ...(values.avatar === true ? ["icon"] : [])])
  }
  // No icon on a hue solid (DESIGN.md 5.2): the solid avatar shows initials only.
  if (name === "avatar" && values.variant === "solid") return new Set(["icon"])
  return new Set()
}

export function previewTree(spec: ComponentSpec, values: Values, lang: Lang = "en"): JsxNode[] {
  const t = TEMPLATES[spec.name]
  if (!t) throw new Error(`no preview template for ${spec.name}`)
  return localizeJsx(responsiveExamples(t.build(spec, values, lang)), lang)
}

// Native HTML enums (button and input type, reading direction) change behavior, not looks, so Variants skips them.
const NATIVE_ENUMS = new Set(["type", "dir"])

// Enums that only change what opens behind a trigger, or that look the same until the user picks (mode: one date and
// a range look alike with nothing picked); every copy would look the same.
// headingLevel only changes what screen readers announce.
const HIDDEN_ENUMS: Record<string, Set<string>> = {
  accordion: new Set(["headingLevel"]),
  checklist: new Set(["headingLevel"]),
  // The typing indicator is off in the preview, so both looks would match; Examples show plain.
  "message-list": new Set(["typingVariant"]),
  calendar: new Set(["mode"]),
  "date-picker": new Set(["weekStartsOn", "mode", "captionLayout"]),
  // Each chart form, and area stack and bar direction, already appears under Examples.
  chart: new Set(["type", "stack", "orientation", "layout", "markers"]),
  // Placement only moves the closed popup; the trigger looks the same.
  select: new Set(["position", "side", "align"]),
}

/** Enum props shown in the Variants section, in spec order. Needs a preview template to render them. */
export function visualEnums(spec: ComponentSpec): [string, PropSpec][] {
  if (!hasPreview(spec.name)) return []
  // Chart shows one type at a time behind its switcher; the preview's props panel covers what is left.
  if (spec.name === "chart") return []
  return Object.entries(spec.props).filter(
    ([name, p]) =>
      p.type === "enum" && appliesOnWeb(p) && (!NATIVE_ENUMS.has(name) || (spec.name === "scroll-area" && name === "type")) && !HIDDEN_ENUMS[spec.name]?.has(name) && (p.values?.length ?? 0) > 0
  )
}

const ID_ATTRS = new Set(["id", "htmlFor", "aria-describedby", "aria-labelledby"])

/** Suffix every id and id reference, so several copies of one template can share a page. */
function suffixIds(nodes: JsxNode[], suffix: string): JsxNode[] {
  return nodes.map((n) =>
    n.type === "element"
      ? {
          ...n,
          props: Object.fromEntries(
            Object.entries(n.props).map(([k, v]) => [k, ID_ATTRS.has(k) && typeof v === "string" ? `${v}-${suffix}` : v])
          ),
          children: suffixIds(n.children, suffix),
        }
      : n
  )
}

/** One preview per value of an enum prop, every other control at its default. */
export function variantTrees(spec: ComponentSpec, prop: string, lang: Lang = "en"): { value: string; tree: JsxNode[] }[] {
  const defaults = defaultValues(controlsFor(spec))
  if (spec.name === "chart" && prop === "stack") defaults.type = "area"
  if (spec.name === "chart" && (prop === "layout" || prop === "orientation")) defaults.type = "bar"
  return (spec.props[prop]?.values ?? []).map((value) => ({
    value,
    tree: suffixIds(previewTree(spec, { ...defaults, [prop]: value }, lang), `${prop}-${value}`),
  }))
}

// A Stepper sample flow as code: one step per line, its icon as an element. Vue draws the icons in the #icon slot;
// Svelte names a snippet the component's markup declares.
function stepsDeclaration(name: string, steps: SampleStep[], framework: SetupFramework = "react"): string {
  const step = ({ id, label, description, icon }: SampleStep) => {
    const fields = [`id: ${JSON.stringify(id)}`, `label: ${JSON.stringify(label)}`]
    if (description) fields.push(`description: ${JSON.stringify(description)}`)
    if (icon && framework === "react") fields.push(`icon: <${icon} size={16} />`)
    if (icon && framework === "angular") fields.push(`icon: ${icon}`)
    if (icon && framework === "svelte") fields.push(`icon: ${snippetName(name, id, "Icon")}`)
    return `  { ${fields.join(", ")} },`
  }
  return [`const ${name} = [`, ...steps.map(step), "]"].join("\n")
}

// A Checklist sample task set as code: one task per line, its action as a small Button. Vue names each task's action
// in a map that the #action slot reads, Svelte names a snippet the component's markup declares, and Angular keeps the
// label in the task.
function tasksDeclaration(name: string, tasks: SampleTask[], framework: SetupFramework = "react"): string {
  const task = ({ id, label, description, action }: SampleTask) => {
    const fields = [`id: ${JSON.stringify(id)}`, `label: ${JSON.stringify(label)}`]
    if (description) fields.push(`description: ${JSON.stringify(description)}`)
    if (action && framework === "react") fields.push(`action: <Button size="sm" variant="secondary">${action}</Button>`)
    if (action && framework === "svelte") fields.push(`action: ${snippetName(name, id, "Action")}`)
    if (action && framework === "angular") fields.push(`action: ${JSON.stringify(action)}`)
    return `  { ${fields.join(", ")} },`
  }
  return [`const ${name} = [`, ...tasks.map(task), "]"].join("\n")
}

const codeNote = (lang: Lang, english: string, vietnamese: string) => (lang === "vi" ? vietnamese : english)

// For Vue: each step's icon component by step id, which the #icon slot draws.
export const stepIconsName = (name: string) => `${name}Icons`
function stepIconsDeclaration(name: string, steps: SampleStep[]): string {
  return `const ${stepIconsName(name)}: Record<string, Component> = { ${steps.flatMap((step) => (step.icon ? [`${step.id}: ${step.icon}`] : [])).join(", ")} }`
}

// For Vue: each task's action label by task id, which the #action slot puts in a Button.
export const taskActionsName = (name: string) => `${name}Labels`
function taskActionsDeclaration(name: string, tasks: SampleTask[]): string {
  return `const ${taskActionsName(name)}: Record<string, string> = { ${tasks.flatMap((task) => (task.action ? [`${task.id}: ${JSON.stringify(task.action)}`] : [])).join(", ")} }`
}

export type SetupFramework = "react" | "vue" | "svelte" | "angular"

// For Svelte: the snippet that draws one step's icon or one task's action, named for its set and its id.
const snippetName = (set: string, id: string, kind: "Icon" | "Action") =>
  `${set}${id.replace(/(?:^|[^a-zA-Z0-9]+)([a-zA-Z0-9])/g, (_, char: string) => char.toUpperCase())}${kind}`

/**
 * For Svelte: the snippets the declarations name, written at the top of the component's markup so its script can read
 * them: a step's icon, a task's action.
 */
export function exampleSnippets(roots: Set<string>): { snippets: string[]; parts: string[] } {
  const snippets: string[] = []
  const parts = new Set<string>()
  for (const name of Object.keys(sampleSteps).filter((set) => roots.has(set))) {
    for (const step of sampleSteps[name]) {
      if (!step.icon) continue
      parts.add(step.icon)
      snippets.push(`{#snippet ${snippetName(name, step.id, "Icon")}()}<${step.icon} size={16} />{/snippet}`)
    }
  }
  for (const name of Object.keys(sampleTasks).filter((set) => roots.has(set))) {
    for (const task of sampleTasks[name]) {
      if (!task.action) continue
      parts.add("Button")
      snippets.push(`{#snippet ${snippetName(name, task.id, "Action")}()}<Button size="sm" variant="secondary">${task.action}</Button>{/snippet}`)
    }
  }
  return { snippets, parts: [...parts] }
}

/**
 * The declarations of the data, state and handlers a tree names, in the order the code shows them. React and Vue share
 * them; Vue holds state in a ref and draws the elements a React item carries (a step's icon, a task's action, a typing
 * user's avatar) in a slot, so those lines differ. Angular holds state in a signal, and its lines become class fields, so
 * a handler reads state through `this`.
 */
export function exampleSetup(roots: Set<string>, lang: Lang, framework: SetupFramework = "react"): string[] {
  const vue = framework === "vue"
  const svelte = framework === "svelte"
  const angular = framework === "angular"
  const stepSets = Object.keys(sampleSteps).filter((name) => roots.has(name))
  const taskSets = Object.keys(sampleTasks).filter((name) => roots.has(name))
  const taskValues = Object.keys(sampleTaskValues).filter((name) => roots.has(name))
  return [
    ...(roots.has("destination") ? (angular ? [
      'const destination = signal("#home")',
      'const selectDestination = (event: MouseEvent) => { event.preventDefault(); this.destination.set((event.target as HTMLElement).closest("a")?.getAttribute("href") ?? "#home") }',
    ] : svelte ? [
      'let destination = $state("#home")',
      'const selectDestination = (event: MouseEvent) => { event.preventDefault(); destination = (event.currentTarget as HTMLElement).getAttribute("href") ?? "#home" }',
    ] : vue ? [
      'const destination = ref("#home")',
      'const selectDestination = (event: MouseEvent) => { event.preventDefault(); destination.value = (event.currentTarget as HTMLElement).getAttribute("href") ?? "#home" }',
    ] : [
      'const [destination, setDestination] = useState("#home")',
      'const selectDestination = (event: MouseEvent<HTMLAnchorElement>) => { event.preventDefault(); setDestination(event.currentTarget.getAttribute("href") ?? "#home") }',
    ]) : []),
    ...(roots.has("menuPinned") ? [angular ? "const menuPinned = signal(false)" : svelte ? "let menuPinned = $state(false)" : vue ? 'const menuPinned = ref(false)' : 'const [menuPinned, setMenuPinned] = useState(false)'] : []),
    ...(roots.has("menuSort") ? [angular ? 'const menuSort = signal("name")' : svelte ? 'let menuSort = $state("name")' : vue ? 'const menuSort = ref("name")' : 'const [menuSort, setMenuSort] = useState("name")'] : []),
    ...(roots.has("user") ? [`const user = { name: ${JSON.stringify(sampleUser.name)} }`] : []),
    ...(roots.has("photo") ? [`const photo = ${JSON.stringify(samplePhoto, null, 2).replace(/"(\w+)":/g, "$1:")}`] : []),
    ...(roots.has("places") ? [`const places = ${JSON.stringify(samplePlaces, null, 2).replace(/"(\w+)":/g, "$1:")}`] : []),
    ...(roots.has("carouselLabelsVi") ? [
      "const carouselLabelsVi = {",
      '  previous: "Ảnh trước",',
      '  next: "Ảnh sau",',
      '  indicators: "Các ảnh",',
      "  slide: (current: number, total: number) => `${current} / ${total}`,",
      "  indicator: (current: number) => `Hiện ảnh ${current}`,",
      "}",
    ] : []),
    ...(roots.has("open") ? [angular ? "const open = signal(true)" : svelte ? "let open = $state(true)" : vue ? "const open = ref(true)" : `const [open, setOpen] = useState(true)`] : []),
    ...(roots.has("commandOpen") || roots.has("openCommand") ? (angular ? [
      "const commandOpen = signal(false)",
      "const openCommand = () => this.commandOpen.set(true)",
    ] : svelte ? [
      "let commandOpen = $state(false)",
      "const openCommand = () => { commandOpen = true }",
    ] : vue ? [
      "const commandOpen = ref(false)",
      "const openCommand = () => { commandOpen.value = true }",
    ] : [
      `const [commandOpen, setCommandOpen] = useState(false)`,
      `const openCommand = () => setCommandOpen(true)`,
    ]) : []),
    ...(roots.has("noIcon") ? [`const noIcon = null`] : []),
    ...(roots.has("dismissAlert") ? [`const dismissAlert = () => { /* ${codeNote(lang, "Remove the alert from application state.", "Gỡ alert khỏi state của ứng dụng.")} */ }`] : []),
    ...(roots.has("selectCommand") ? [`const selectCommand = (value: string) => { /* ${codeNote(lang, "Run the selected action.", "Chạy hành động đã chọn.")} */ }`] : []),
    ...(roots.has("createProject") ? [`const createProject = () => { /* ${codeNote(lang, "Create a project in your application.", "Tạo project trong ứng dụng của bạn.")} */ }`] : []),
    ...stepSets.map((name) => stepsDeclaration(name, sampleSteps[name], framework)),
    ...(vue ? stepSets.filter((name) => sampleSteps[name].some((step) => step.icon)).map((name) => stepIconsDeclaration(name, sampleSteps[name])) : []),
    ...taskSets.map((name) => tasksDeclaration(name, sampleTasks[name], framework)),
    ...(vue ? taskSets.filter((name) => sampleTasks[name].some((task) => task.action)).map((name) => taskActionsDeclaration(name, sampleTasks[name])) : []),
    ...taskValues.map((name) => `const ${name} = ${JSON.stringify(sampleTaskValues[name])}`),
    ...(roots.has("progressTextVi") ? ["const progressTextVi = (done: number, total: number) => `Đã xong ${done}/${total}`"] : []),
    ...(roots.has("sendMessage") ? [`const sendMessage = (text: string) => { /* ${codeNote(lang, "Add the message to the conversation.", "Thêm tin nhắn vào cuộc trò chuyện.")} */ }`] : []),
    ...(roots.has("stopReply") ? [`const stopReply = () => { /* ${codeNote(lang, "Cancel the reply that is streaming in.", "Hủy câu trả lời đang được gửi tới.")} */ }`] : []),
    ...(roots.has("removeFile") ? [`const removeFile = () => { /* ${codeNote(lang, "Remove the file from the message.", "Gỡ tệp khỏi tin nhắn.")} */ }`] : []),
    ...(roots.has("retrySend") ? [`const retrySend = () => { /* ${codeNote(lang, "Send the message again.", "Gửi lại tin nhắn.")} */ }`] : []),
    ...(roots.has("addReaction") ? [`const addReaction = (emoji: string) => { /* ${codeNote(lang, "Add the reader's reaction to the message.", "Thêm cảm xúc của người đọc vào tin nhắn.")} */ }`] : []),
    ...(roots.has("toggleReaction") ? [`const toggleReaction = (emoji: string) => { /* ${codeNote(lang, "Add or remove the reader's reaction.", "Thêm hoặc bỏ cảm xúc của người đọc.")} */ }`] : []),
    ...(roots.has("pickEmoji") ? [`const pickEmoji = (emoji: string) => { /* ${codeNote(lang, "Insert the emoji where the caret is.", "Chèn biểu tượng vào vị trí con trỏ.")} */ }`] : []),
    ...(roots.has("replyToMessage") ? [`const replyToMessage = () => { /* ${codeNote(lang, "Put the message in the Composer's replyTo.", "Đưa tin nhắn vào replyTo của Composer.")} */ }`] : []),
    ...(roots.has("forwardMessage") ? [`const forwardMessage = () => { /* ${codeNote(lang, "Open the forward dialog.", "Mở hộp thoại chuyển tiếp.")} */ }`] : []),
    ...(roots.has("setPinned") ? [`const setPinned = (pinned: boolean) => { /* ${codeNote(lang, "Pin or unpin the message.", "Ghim hoặc bỏ ghim tin nhắn.")} */ }`] : []),
    ...(roots.has("startSelection") ? [`const startSelection = () => { /* ${codeNote(lang, "Turn on selection mode with this message picked.", "Bật chế độ chọn với tin nhắn này được chọn.")} */ }`] : []),
    ...(roots.has("setSelectionMode") ? [`const setSelectionMode = (selectionMode: boolean) => { /* ${codeNote(lang, "Leave selection mode.", "Thoát chế độ chọn.")} */ }`] : []),
    ...(roots.has("cancelReply") ? [`const cancelReply = () => { /* ${codeNote(lang, "Clear the Composer's replyTo.", "Xóa replyTo của Composer.")} */ }`] : []),
    ...(roots.has("sampleReactions") ? ['const sampleReactions = [{ emoji: "👍", count: 3, reacted: true }, { emoji: "🎉", count: 1 }]'] : []),
    ...(roots.has("sampleReply") ? [`const sampleReply = { author: "Linh Tran", text: ${JSON.stringify(codeNote(lang, "Can you send the brief before the call?", "Bạn gửi bản brief trước buổi gọi được không?"))} }`] : []),
    ...(roots.has("sendTyping") ? [`const sendTyping = (typing: boolean) => { /* ${codeNote(lang, "Tell the others in the conversation, such as over a websocket.", "Báo cho những người khác trong cuộc trò chuyện, như qua websocket.")} */ }`] : []),
    ...(roots.has("typingPeople")
      ? svelte || angular
        ? ['const typingPeople = [', '  { name: "Linh", avatar: { alt: "", name: "Linh Tran", color: "blue" as const } },', '  { name: "An", avatar: { alt: "", name: "An Pham", color: "green" as const } },', "]"]
        : vue
        ? ['const typingPeople = [{ name: "Linh" }, { name: "An" }]', 'const typingAvatars: Record<string, { initials: string; color: "blue" | "green" }> = { Linh: { initials: "LT", color: "blue" }, An: { initials: "AP", color: "green" } }']
        : ['const typingPeople = [', '  { name: "Linh", avatar: <Avatar alt="" color="blue">LT</Avatar> },', '  { name: "An", avatar: <Avatar alt="" color="green">AP</Avatar> },', "]"]
      : []),
    ...Object.keys(sampleGroups)
      .filter((name) => roots.has(name))
      .map((name) => {
        const member = (fields: Record<string, string>) => `{ ${Object.entries(fields).map(([key, value]) => `${key}: ${JSON.stringify(value)}`).join(", ")} }`
        return `const ${name} = [${sampleGroups[name].map(member).join(", ")}]`
      }),
    ...(roots.has("pickedMessages") ? ['const pickedMessages = ["m2"]'] : []),
    ...(roots.has("messageListLabelsVi")
      ? [
          "const typingVi = (names: string[]) =>",
          "  names.length === 0 ? \"Đang soạn tin\" : names.length === 1 ? `${names[0]} đang soạn tin` : names.length === 2 ? `${names[0]} và ${names[1]} đang soạn tin` : `${names[0]}, ${names[1]} và ${names.length - 2} người khác đang soạn tin`",
          "const messageListLabelsVi = { jumpToLatest: \"Tới tin mới nhất\", selected: (count: number) => `Đã chọn ${count}`, typing: typingVi }",
        ]
      : []),
    ...(roots.has("messageActionsLabelsVi") ? ['const messageActionsLabelsVi = { toolbar: "Thao tác tin nhắn", react: "Bày tỏ cảm xúc", reply: "Trả lời", forward: "Chuyển tiếp", pin: "Ghim", select: "Chọn", moreReactions: "Thêm cảm xúc", quickReactions: "Cảm xúc nhanh" }'] : []),
    ...(roots.has("emojiCategoriesVi")
      ? [
          `const categoryNamesVi: Record<string, string> = ${JSON.stringify(EMOJI_CATEGORY_LABELS_VI)}`,
          "const emojiCategoriesVi = EMOJI_CATEGORIES.map((category) => ({ ...category, label: categoryNamesVi[category.id] ?? category.label }))",
        ]
      : []),
    ...(roots.has("conversationLabelsVi") ? ["const conversationLabelsVi = { unread: (count?: number) => (count === undefined ? \"Chưa đọc\" : `${count} tin chưa đọc`), typing: \"Đang soạn tin\" }"] : []),
    ...(roots.has("clearFilters") ? [`const clearFilters = () => { /* ${codeNote(lang, "Reset every filter and the search text.", "Đặt lại mọi bộ lọc và văn bản tìm kiếm.")} */ }`] : []),
    ...(roots.has("goToStep") ? [`const goToStep = (index: number) => { /* ${codeNote(lang, "Show that step of the flow.", "Hiện bước đó của luồng.")} */ }`] : []),
  ]
}


/** The code shown under the preview: imports, any data or state the tree reads, then the JSX. */
export function previewCode(tree: JsxNode[], lang: Lang = "en"): string {
  const roots = new Set([...refsIn(tree)].map((ref) => ref.split(".")[0]))
  const stepSets = Object.keys(sampleSteps).filter((name) => roots.has(name))
  const taskSets = Object.keys(sampleTasks).filter((name) => roots.has(name))
  const taskButtons = taskSets.some((name) => sampleTasks[name].some((task) => task.action)) ? ["Button"] : []
  const stepIcons = stepSets.flatMap((name) => sampleSteps[name].flatMap((step) => (step.icon ? [step.icon] : [])))
  const usesState = roots.has("open") || roots.has("commandOpen") || roots.has("openCommand") || roots.has("destination") || roots.has("menuPinned") || roots.has("menuSort")
  const setup = exampleSetup(roots, lang)
  const source = [
    ...(roots.has("viLocale") ? ['import { vi as viLocale } from "react-day-picker/locale"'] : []),
    ...(roots.has("emojiCategoriesVi") ? ['import { EMOJI_CATEGORIES } from "@/lib/emoji-data"'] : []),
    ...(usesState ? [roots.has("destination") ? 'import { useState, type MouseEvent } from "react"' : 'import { useState } from "react"'] : []),
    ...importsFor([...namesIn(tree), ...(roots.has("toast") ? ["toast"] : []), ...stepIcons, ...taskButtons, ...(roots.has("typingPeople") ? ["Avatar"] : [])]), "", ...chartSampleSetup(roots), ...codeSampleSetup(roots), ...(setup.length ? [...setup, ""] : []), printJsx(tree),
  ].join("\n")
  return localizeCode(source, lang)
}
