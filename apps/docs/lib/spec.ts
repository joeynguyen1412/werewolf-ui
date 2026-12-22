// Types for components/<name>.spec.json (schema: components/spec.schema.json) and the token -> class mapping.

export type PropSpec = {
  type: "enum" | "boolean" | "string" | "number" | "node" | "function" | "object"
  /** The exact TypeScript type when type alone cannot say it, e.g. "Date | DateRange". */
  tsType?: string
  description: string
  values?: string[]
  default?: unknown
  required?: boolean
  platforms?: ("web" | "ios" | "android")[]
  /** Arguments of a function prop: a name and boolean, string, number or the name of an enum prop. */
  params?: { name: string; type: string }[]
}

/** Computed geometry: arithmetic over token names and `${prop}`. Native generation reads it; the class check skips it. */
export type ExprBinding = { expr: string }

/** part -> property -> token, or an expression over tokens */
export type Bindings = Record<string, Record<string, string | ExprBinding>>

export type StructureNode = {
  part?: string
  kind: "box" | "text" | "slot" | "shape" | "field" | "spinner" | "divider" | "spacer" | "icon" | "meter" | "calendar" | "wheel"
  axis?: "horizontal" | "vertical" | "overlay"
  align?: "start" | "center" | "end" | "stretch"
  justify?: "start" | "center" | "end" | "between"
  slot?: string
  shape?: "rect" | "circle"
  glyph?: "check" | "check-double" | "minus" | "plus" | "x" | "chevron-end" | "chevron-down" | "chevron-up" | "arrow-up" | "arrow-down" | "alert-triangle" | "circle-dashed" | "copy" | "calendar" | "clock"
  form?: "bar" | "ring" | "half-ring"
  indicator?: string
  percent?: boolean
  when?: string
  accessibilityHidden?: boolean
  children?: StructureNode[]
}

export type SpecBehavior = {
  toggle?: { prop: string; default?: string; event: string; on?: "press" }
  busy?: { when: string; blocksPress?: boolean; keepsFocus?: boolean }
  clear?: { when: string; part: string }
  reveal?: { when: string; prop: string }
  tip?: { content: string; side: string; align: string; disabled: string; open?: string; onOpenChange?: string }
  present?: { layer: "sheet" | "dialog" | "popover" | "menu"; prop?: string; event?: string; default?: string; dismissOnScrim?: boolean; swipe?: string }
  progress?: { value: string; max: string }
  select?: { prop: string; default?: string; event: string; item: string; clearable?: boolean }
}

export type NativeStatus = "draft" | "pilot" | "stable" | "deprecated"

export type SpecNative = {
  status?: { ios?: NativeStatus; android?: NativeStatus }
  deferred?: Record<string, string[]>
  a11y?: {
    ios?: { traits?: string[]; label?: string | null; hint?: string | null }
    android?: { role?: string }
    value?: { prop: string; override?: string; words: Record<string, string> }
    action?: { event: string; when: string; label?: string }
  }
  examples?: { title: string; description?: string; swift?: string; kotlin?: string }[]
}

export type ComponentSpec = {
  name: string
  title: string
  description: string
  status: "draft" | "stable" | "deprecated"
  element: string
  a11y: { role: string; keyboard: { keys: string; action: string }[]; notes?: string[] }
  anatomy: Record<string, string>
  props: Record<string, PropSpec>
  slots?: Record<string, { description: string; required?: boolean }>
  states: string[]
  tokens: {
    base: Bindings
    variants?: Record<string, Record<string, Bindings>>
    states?: Record<string, Bindings>
    /** prop -> value -> state -> bindings: a state that differs per variant */
    variantStates?: Record<string, Record<string, Record<string, Bindings>>>
    /** Bindings that apply only when two or more props have given values at once: { variant: "solid", color: "blue" } */
    compoundVariants?: { when: Record<string, string>; bindings: Bindings }[]
  }
  /** State selectors the component places on its root or on repeated state-owning parts. */
  stateAttributes?: Record<string, string>
  stateVariants?: Record<string, Record<string, string>>
  structure?: { root: StructureNode; item?: StructureNode }
  behavior?: SpecBehavior
  native?: SpecNative
  guidelines?: { do?: string[]; dont?: string[] }
  examples: { title: string; description?: string; code: string; /** English title, so Vietnamese pages keep the same anchor. */ anchor?: string }[]
}

export type Binding = { scope: string; state?: string; part: string; property: string; token: string; className: string }

export const STATE_VARIANT: Record<string, string> = {
  hover: "hover:",
  pressed: "active:",
  "focus-visible": "focus-visible:",
  disabled: "disabled:",
  open: "data-[state=open]:",
  invalid: "aria-invalid:",
  // Set by the select primitive: data-placeholder on the trigger while no value is picked, data-highlighted on the
  // option under the pointer or the arrow keys.
  placeholder: "data-placeholder:",
  highlighted: "data-highlighted:",
  // The tab (or other option) the user picked. aria-selected="true", set by the tabs primitive.
  selected: "aria-selected:",
  // A checkbox (or switch) that is on, or partly on. aria-checked="true" and aria-checked="mixed", set by the primitive.
  checked: "aria-checked:",
  indeterminate: "aria-[checked=mixed]:",
  // read-only has no entry here on purpose. CSS :read-only matches every element the user cannot edit (a div, a
  // button), so on most parts it would always apply. Only a native text field reads :read-only (STATE_PART_VARIANT);
  // every other part reads a data attribute the component sets on its root (stateAttributes: data-read-only).
  // The step or item the user is on. The component sets data-current next to aria-current.
  current: "data-current:",
  completed: "data-completed:",
}

// Portal content copies state onto itself; Chart's plot owns its pending attribute independently of the figure.
// These parts read their state directly: data-disabled: or data-pending:, not an ancestor selector.
// A state that only has a safe native selector on one part: NumberInput's input is a real <input>, where :read-only
// means the readOnly attribute. This wins over stateAttributes for that part.
export const STATE_PART_VARIANT: Record<string, Record<string, string>> = {
  "read-only": { input: "read-only:" },
}

// SortableList rows and ResizablePanels handles carry their own data-dragging; a ConversationList row its own
// data-current and data-unread; an EmojiPicker category button its own data-current; a Tree row its own data-selected.
const STATE_OWNER_PARTS = new Set(["content", "plot", "sortableItem", "handle", "conversation", "category", "listItem", "treeItem"])

const PART_VARIANT: Record<string, string> = {
  plot: "",
  root: "",
  icon: "[&_svg]:",
  // Rating's token colors and states apply to the SVG itself, within each independently stateful star slot.
  glyph: "",
  hitArea: "before:",
  // Glossy Button: the sheen and inner edges are drawn by a class on the root itself.
  gloss: "",
  // Compound / overlay parts: classes land on that element.
  header: "",
  title: "",
  description: "",
  content: "",
  contentFirst: "first:",
  footer: "",
  // Sidebar: the page content surface beside an inset Sidebar.
  inset: "",
  overlay: "",
  close: "",
  swatch: "",
  // Select parts: trigger button, option, its check mark, and the carets of a list that scrolls.
  trigger: "",
  item: "",
  indicator: "",
  scrollButton: "",
  // Tabs parts: the row of tabs, and the selection mark the selected tab draws as an ::after until the list's moving
  // indicator (the indicator part, above) takes over.
  list: "",
  mark: "after:",
  // Placeholder text on the input itself (placeholder:text-*).
  placeholder: "placeholder:",
  // Input with an icon: the wrapper that draws the field box, and the icons inside it (classes land on the wrapper).
  group: "",
  groupIcon: "[&_svg]:",
  // Select: the icon before the value (classes land on the trigger, whose svg rule colors it).
  leadingIcon: "[&_svg]:",
  // Input: a clear, password toggle or InputGroupButton inside the group (classes land on the button).
  groupButton: "",
  copyIcon: "",
  // Input: the leadingText or trailingText segment. Textarea: the character count under the text.
  addon: "",
  count: "",
  // RadioGroup card: the tile around an option's row.
  tile: "",
  // Token: the remove button after the label.
  remove: "",
  // Select: the heading of a group of options, and the line between groups.
  groupLabel: "",
  separator: "",
  // Label and Field parts: the required marker, the field's label, its control (the element FieldControl wraps) and
  // the error text.
  marker: "",
  optional: "",
  // The info button after a label, the row that lays out a checkbox, radio or switch with its label, and the column
  // in that row that stacks the label over its description.
  info: "",
  row: "",
  text: "",
  // The thumb of a switch.
  thumb: "",
  // DropdownMenu: the keyboard shortcut at the end of an item, and a destructive item and its icon (classes land on
  // the item).
  shortcut: "",
  destructive: "",
  destructiveIcon: "[&_svg]:",
  // DropdownMenu: an item that opens a submenu, and the chevron at its end (classes land on the item).
  subTrigger: "",
  subIcon: "*:data-[slot=dropdown-menu-sub-icon]:",
  // Slider: the track and the accent range on it. Accordion: the padded block inside the part that opens.
  track: "",
  range: "",
  body: "",
  // Toast: the stack in the corner of the screen.
  viewport: "",
  // Breadcrumb and Pagination: a link, the current page, a previous or next step, the mark for left-out steps.
  link: "",
  current: "",
  // Sidebar: the icon of the current page's item (classes land on the item).
  currentIcon: "[&_svg]:",
  step: "",
  // Stepper: native layout parts and the indicator inside a completed step's button. The button's hover and pressed overlays land on the
  // indicator alone, so these classes sit on the button.
  stepIndicator: "*:data-[slot=stepper-indicator]:",
  horizontalStep: "",
  verticalStep: "",
  horizontalRail: "",
  horizontalBody: "",
  labelRow: "",
  beforeConnector: "",
  afterConnector: "",
  indicatorText: "",
  // NumberInput: the text field inside the group, and the drag handle at the start of the value.
  // Timeline: the rail with the marker and the line, and the soft circle behind an icon marker (dot is a Badge part too).
  rail: "",
  markerIcon: "",
  // Stepper: the line between two step indicators.
  input: "",
  scrubber: "",
  connector: "",
  decrement: "",
  increment: "",
  column: "",
  // AvatarStack, native only: the cut-out around each avatar and the +N circle.
  ring: "",
  more: "",
  decrementIcon: "[&_svg]:",
  closeIcon: "[&_svg]:",
  incrementIcon: "[&_svg]:",
  stepButtons: "",
  stepDivider: "",
  stepRule: "",
  ellipsis: "",
  // Combobox: the text shown when nothing matches.
  empty: "",
  // Table: a header cell, a data cell, the caption, the sort button in a header, and the bars above and below it.
  head: "",
  cell: "",
  caption: "",
  sort: "",
  toolbar: "",
  actions: "",
  // Progress: the column that holds the label row and the track, and the value text at the end of the label row.
  // Separator with a label: the row around it, and the line on each side. Skeleton: the column of text lines.
  wrapper: "",
  value: "",
  line: "",
  lines: "",
  label: "",
  control: "",
  error: "",
  // Table: the bar that counts and names the picked rows.
  selectionBar: "",
  // Chart: native readout and legend parts.
  readoutLabel: "",
  readoutValue: "",
  legend: "",
  legendItem: "",
  legendLabel: "",
  legendValue: "",
  // ColorPicker: the saturation and brightness area and its thumb, the hue bar and its thumb, the hex field and the
  // row of presets.
  area: "",
  areaThumb: "",
  hue: "",
  hueThumb: "",
  hexField: "",
  swatches: "",
  // Skeleton text: the bar drawn as a ::before, one em tall, in the middle of a box one line tall.
  bar: "before:",
  // Image: the photo, and the small blurred copy under it that shows until the photo loads.
  image: "",
  blurred: "",
  // OtpInput: one code cell of the visual strip, and the accent caret bar in the next slot to fill.
  slot: "",
  caret: "",
  // Checklist: the second line under a task name.
  itemDescription: "",
  // SortableList: one row that moves, and the grip button at its start.
  sortableItem: "",
  handle: "",
  treeItem: "",
  toggle: "",
  checkbox: "",
  // Navbar: the link to the home page at the start of the row.
  brand: "",
  // ResizablePanels: one panel, and the small grip on a handle.
  panel: "",
  grip: "",
  // FileUpload: the dashed dropzone, its prompt row and hint line, a file's error and its uploaded mark.
  dropzone: "",
  prompt: "",
  hint: "",
  itemError: "",
  done: "",
  // MessageBubble: the name above the bubble, the bubble, and the delivery status in the footer.
  author: "",
  bubble: "",
  status: "",
  // MessageList: the typing row, its bubble and dots, and the button back to the newest message.
  typing: "",
  typingBubble: "",
  dot: "",
  jump: "",
  // Composer: the row of attachments above the text.
  attachments: "",
  // CodeBlock: the number at the start of a line.
  lineNumber: "",
  // AttachmentPreview: the thumbnail box, the file name and its size.
  thumbnail: "",
  name: "",
  meta: "",
  // ConversationList: one row, and the time, last message and unread count in it.
  conversation: "",
  time: "",
  preview: "",
  unread: "",
  // MessageBubble: the forwarded note, the quote of the message answered, the reaction chips and the Retry button.
  forwarded: "",
  reply: "",
  reactions: "",
  reaction: "",
  retry: "",
  // EmojiPicker: the row of category buttons, one button, one section and its heading.
  nav: "",
  category: "",
  section: "",
  heading: "",
  // MessageList: who is typing, in words; ConversationList: the typing line in place of the last message.
  typingText: "",
  // Carousel: the glass pill that holds the slide dots.
  pill: "",
  // BottomNav: the count Badge on the icon.
  badge: "",
  // List: one row (it owns data-selected and data-disabled), and the marks and text in it.
  listItem: "",
  leading: "",
  supporting: "",
  trailing: "",
  chevron: "[&_svg]:",
  // ToolCall and Citation parts.
  tool: "",
  duration: "",
  payload: "",
  domain: "",
  snippet: "",
}

// Parts drawn by a wrapper around a native control. The control's state shows on the wrapper through :has(), so
// focus-visible on the input inside becomes has-focus-visible: on the group.
const WRAPPER_PARTS = new Set(["group", "groupIcon"])
// Hover reaches the wrapper itself: a pointer over the input or the icon also hovers the group, so no :has() is needed.
const SELF_STATES = new Set(["hover"])

// Properties that move things. They only apply when the user has not asked for reduced motion.
// animation-duration: a loop (the Skeleton pulse) does not run at all under reduced motion.
const MOTION = new Set(["scale", "animation-duration"])

const strip = (token: string, prefix: string) => {
  if (!token.startsWith(prefix)) throw new Error(`expected a ${prefix}* token, got ${token}`)
  return token.slice(prefix.length)
}

const glossUtility = (solid: string) => (solid === "raised" ? "bevel-raised" : `gloss-on-${solid}`)

/** The Tailwind class that applies `token` to `property`, without state, part or motion variants. */
export function utilityFor(property: string, token: string): string {
  switch (property) {
    case "background-color": {
      const material = token.match(/^color-background-(material-(?:thin|thick|refract|clear|chrome))$/)
      if (material) return material[1]
      if (token === "color-background-seat-top" || token === "color-background-seat-bottom") return "surface-seat"
      if (token === "color-background-picked-top" || token === "color-background-picked-bottom") return "surface-picked"
      if (token === "color-accent-deep") return "surface-heat-track"
      // Border colors live in the border-color theme namespace, so a fill in one reads the variable (the Sheet handle).
      if (/^color-border(-|$)/.test(token)) return `bg-(--${token})`
      return `bg-${strip(token, "color-")}`
    }
    // ScrollArea: the native scrollbar thumb color on a transparent track.
    case "scrollbar-color":
      return `[scrollbar-color:var(--${token})_transparent]`
    case "color":
      return `text-${strip(token, "color-")}`
    case "fill":
      return `fill-${strip(token, "color-")}`
    case "stroke":
      return `stroke-${strip(token, "color-")}`
    case "border-color":
      return `border-${strip(token, "color-")}`
    case "overlay":
      return strip(token, "color-") // color-overlay-hover-on-accent -> overlay-hover-on-accent
    // One utility draws both gloss layers: color-overlay-highlight-on-accent and -shade-on-accent -> gloss-on-accent.
    // The raised bevel is its own utility: color-overlay-highlight-on-raised and -shade-on-raised -> bevel-raised.
    case "gloss-highlight":
      return glossUtility(strip(token, "color-overlay-highlight-on-"))
    case "gloss-shade":
      return glossUtility(strip(token, "color-overlay-shade-on-"))
    // The recessed rail of a tactile control: shadow-inset already matches the Tailwind class name.
    case "inset-shadow":
      return token
    // A ring-1 edge drawn as a shadow (raised Button), or the ring-4 halo of a focused field.
    case "ring-color":
      return `ring-${strip(token, "color-")}`
    // The focus ring is one utility made of three tokens.
    case "ring-offset-color":
      return `[--ring-offset-color:var(--${token})]`
    case "outline-color":
      if (token !== "color-focus-ring") throw new Error(`outline-color only takes color-focus-ring, got ${token}`)
      return "focus-ring"
    case "outline-width":
      if (token !== "outline-width-focus-ring") throw new Error(`outline-width only takes outline-width-focus-ring, got ${token}`)
      return "focus-ring"
    case "outline-offset":
      if (token !== "outline-offset-focus-ring") throw new Error(`outline-offset only takes outline-offset-focus-ring, got ${token}`)
      return "focus-ring"
    case "border-radius":
      return `rounded-${strip(token, "radius-")}`
    case "border-width":
      if (token !== "border-width") throw new Error(`border-width takes the border-width token, got ${token}`)
      return "border"
    case "border-bottom-width":
      if (token !== "border-width") throw new Error(`border-bottom-width takes the border-width token, got ${token}`)
      return "border-b"
    case "border-top-width":
      if (token !== "border-width") throw new Error(`border-top-width takes the border-width token, got ${token}`)
      return "border-t"
    case "border-inline-start-width":
      if (token !== "border-width") throw new Error(`border-inline-start-width takes the border-width token, got ${token}`)
      return "border-s"
    case "border-inline-end-width":
      if (token !== "border-width") throw new Error(`border-inline-end-width takes the border-width token, got ${token}`)
      return "border-e"
    // Both corners on one side: a sheet rounds only the side that faces the content.
    case "border-top-radius":
      return `rounded-t-${strip(token, "radius-")}`
    case "border-bottom-radius":
      return `rounded-b-${strip(token, "radius-")}`
    case "border-start-radius":
      return `rounded-s-${strip(token, "radius-")}`
    case "border-end-radius":
      return `rounded-e-${strip(token, "radius-")}`
    case "font-family":
      return `font-${strip(token, "font-family-")}`
    case "font-weight":
      if (/^(?:display|heading-[123])-weight$/.test(token)) return `text-${token.slice(0, -7)}`
      return `font-${strip(token, "font-weight-")}`
    case "font-size":
      if (/^(?:display|heading-[123])-size$/.test(token)) return `text-${token.slice(0, -5)}`
      return `text-${strip(token, "font-size-")}`
    // Line heights are dimensions on the approved 4px grid.
    case "line-height":
      if (/^(?:display|heading-[123])-leading$/.test(token)) return `text-${token.slice(0, -8)}`
      return `leading-(--${token})`
    case "height":
      return `h-${strip(token, "size-")}`
    // size-element-* only: w-element-sm|md|lg|xl (a Switch track is as wide as the element size).
    case "width":
      return `w-${strip(token, "size-")}`
    case "z-index":
      return `z-${strip(token, "z-index-")}`
    // No utility for size-target-min: the token is used as a variable, under its own name.
    case "min-height":
      return token.startsWith("size-inline-") ? `min-h-${strip(token, "size-")}` : `min-h-(--${token})`
    case "min-width":
      return token.startsWith("size-inline-") ? `min-w-${strip(token, "size-")}` : `min-w-(--${token})`
    case "max-width":
      return `max-w-${strip(token, "size-")}`
    case "padding":
      return `p-${strip(token, "spacing-")}`
    case "padding-inline":
      return `px-${strip(token, "spacing-")}`
    case "padding-block":
      return `py-${strip(token, "spacing-")}`
    case "padding-top":
      return `pt-${strip(token, "spacing-")}`
    case "padding-bottom":
      return `pb-${strip(token, "spacing-")}`
    case "margin-bottom":
      return `mb-${strip(token, "spacing-")}`
    case "gap":
      return `gap-${strip(token, "spacing-")}`
    case "column-gap":
      return `gap-x-${strip(token, "spacing-")}`
    case "row-gap":
      return `gap-y-${strip(token, "spacing-")}`
    case "scale":
      return `scale-${strip(token, "scale-")}`
    case "backdrop-blur":
      return `backdrop-blur-${strip(token, "blur-")}`
    // Role opacity tokens only (opacity-pending, opacity-disabled, opacity-subtle).
    case "opacity":
      return `opacity-${strip(token, "opacity-")}`
    case "box-shadow":
      if (token === "shadow-glow-accent") return "glow-accent"
      if (token === "shadow-seat") return "surface-seat"
      if (token === "shadow-picked") return "surface-picked"
      // Other shadow-* tokens (low/med/high/panel) already match the Tailwind class name.
      return token
    case "transition-duration":
      return `duration-${strip(token, "duration-")}`
    // The pulse takes its cycle from duration-loop (animate-pulse reads it in the token build). No other loop yet.
    case "animation-duration":
      if (token !== "duration-loop") throw new Error(`animation-duration only takes duration-loop, got ${token}`)
      return "animate-pulse"
    // A blur filter on the element itself (the blurred copy under an Image), not a backdrop.
    case "filter-blur":
      return `blur-${strip(token, "blur-")}`
    case "transition-timing-function":
      return `ease-${strip(token, "ease-")}`
    default:
      throw new Error(`no utility mapping for property ${property}`)
  }
}

// The size token of an icon part is the default size of the icons inside it: a size-icon-* class that an icon can
// override with its own size-* class.
const ICON_PARTS = new Set(["icon", "groupIcon", "leadingIcon"])

/**
 * Full class for one binding: motion-safe:, then the state, then the part. disabled:[&_svg]:text-icon-disabled.
 * On a wrapper part the state reads the control inside: has-disabled:[&_svg]:text-icon-disabled. A state the
 * component sets as a data attribute on its root or on a repeated state-owning part (where no safe browser selector
 * exists) reads that attribute: data-disabled:text-text-disabled on the root, in-data-disabled:text-text-disabled on a part inside it. A part that
 * is drawn by the root's own classes, such as its icons or its ::before, and a portaled part (content) read the
 * attribute without in-.
 */
export function classFor({
  state,
  part,
  property,
  token,
  stateAttribute,
  stateVariant: specVariant,
}: {
  state?: string
  part: string
  property: string
  token: string
  stateAttribute?: string
  /** The spec's own class variant for this state on this part (stateVariants), which wins over every other. */
  stateVariant?: string
}) {
  if (!(part in PART_VARIANT)) throw new Error(`no class variant for part ${part}`)
  if (!state && ICON_PARTS.has(part) && (property === "width" || property === "height") && token.startsWith("size-icon-")) {
    return `[&_svg:not([class*='size-'])]:${token}`
  }
  const states = state ? state.split("+") : []
  const native = state ? specVariant ?? STATE_PART_VARIANT[state]?.[part] : undefined
  if (!native && !stateAttribute)
    for (const s of states) if (!(s in STATE_VARIANT)) throw new Error(`no class variant for state ${s}`)
  const motion = MOTION.has(property) ? "motion-safe:" : ""
  const stateVariant = !state
    ? ""
    : native
      ? native
      : stateAttribute
      ? `${part === "root" || PART_VARIANT[part] !== "" || STATE_OWNER_PARTS.has(part) ? "" : "in-"}${stateAttribute}:`
      : states.map((s) => `${WRAPPER_PARTS.has(part) && !SELF_STATES.has(s) ? "has-" : ""}${STATE_VARIANT[s]}`).join("")
  const paint = part === "thumb" && property === "color" && token === "color-background-knob" ? "background-color" : property
  return `${motion}${stateVariant}${PART_VARIANT[part]}${utilityFor(paint, token)}`
}

const flatten = (
  bindings: Bindings,
  scope: string,
  state?: string,
  attributes: Record<string, string> = {},
  variants: Record<string, Record<string, string>> = {},
): Binding[] =>
  Object.entries(bindings).flatMap(([part, props]) =>
    Object.entries(props).flatMap(([property, token]) =>
      typeof token !== "string"
        ? []
        : [{
            scope,
            state,
            part,
            property,
            token,
            className: classFor({
              state,
              part,
              property,
              token,
              stateAttribute: state ? attributes[state] : undefined,
              stateVariant: state ? variants[state]?.[part] : undefined,
              // Only surface-seat draws the fill, so a part with the shadow alone (an attached ButtonGroup) uses the plain class.
            }).replace(token === "shadow-seat" && !("background-color" in props) ? "surface-seat" : /$^/, "shadow-seat"),
          }]
    )
  )

const valueOf = (spec: ComponentSpec, selection: Record<string, string>, prop: string) =>
  selection[prop] ?? String(spec.props[prop]?.default)

/** Every binding that applies for one combination of variant props, e.g. { variant: "destructive", size: "sm" }. */
export function bindingsFor(spec: ComponentSpec, selection: Record<string, string>): Binding[] {
  const { base, variants = {}, states = {}, variantStates = {}, compoundVariants = [] } = spec.tokens
  return [
    ...flatten(base, "base"),
    ...Object.entries(variants).flatMap(([prop, byValue]) => {
      const value = valueOf(spec, selection, prop)
      return byValue[value] ? flatten(byValue[value], `${prop}=${value}`) : []
    }),
    ...compoundVariants
      .filter(({ when }) => Object.entries(when).every(([prop, value]) => valueOf(spec, selection, prop) === value))
      .flatMap(({ when, bindings }) => flatten(bindings, Object.entries(when).map(([p, v]) => `${p}=${v}`).join(", "))),
    ...Object.entries(states).flatMap(([state, b]) => flatten(b, state, state, spec.stateAttributes, spec.stateVariants)),
    ...Object.entries(variantStates).flatMap(([prop, byValue]) => {
      const value = valueOf(spec, selection, prop)
      return Object.entries(byValue[value] ?? {}).flatMap(([state, b]) => flatten(b, `${state} (${prop}=${value})`, state, spec.stateAttributes, spec.stateVariants))
    }),
  ]
}

/** Every state the spec binds, globally or per variant. */
export function boundStates(spec: ComponentSpec): string[] {
  const perVariant = Object.values(spec.tokens.variantStates ?? {}).flatMap((byValue) => Object.values(byValue).flatMap((s) => Object.keys(s)))
  return [...new Set([...Object.keys(spec.tokens.states ?? {}), ...perVariant])]
}

/**
 * Classes that show `state` without the interaction, for side-by-side review: the state's bindings with the
 * state variant left out (hover:overlay-hover-on-accent -> overlay-hover-on-accent).
 */
export function stateClasses(spec: ComponentSpec, selection: Record<string, string>, state: string): string {
  const classes = bindingsFor(spec, selection)
    .filter((b) => b.state === state)
    .map((b) => classFor({ part: b.part, property: b.property, token: b.token }))
  return [...new Set(classes)].join(" ")
}
