import { cn } from "@/registry/werewolf/lib/utils"
import { el, type JsxNode } from "@/lib/jsx-lite"

// A wrapped tab row retains the trigger height inside the list's padding and border.
const TAB_HEIGHTS = {
  underline: {
    sm: "h-[calc(var(--size-element-sm)-var(--spacing-xs)-var(--border-width))]",
    md: "h-[calc(var(--size-element-md)-var(--spacing-xs)-var(--border-width))]",
    lg: "h-[calc(var(--size-element-lg)-var(--spacing-xs)-var(--border-width))]",
    xl: "h-[calc(var(--size-element-xl)-var(--spacing-xs)-var(--border-width))]",
  },
  segmented: {
    sm: "h-[calc(var(--size-element-sm)-2*var(--spacing-xs)-2*var(--border-width))]",
    md: "h-[calc(var(--size-element-md)-2*var(--spacing-xs)-2*var(--border-width))]",
    lg: "h-[calc(var(--size-element-lg)-2*var(--spacing-xs)-2*var(--border-width))]",
    xl: "h-[calc(var(--size-element-xl)-2*var(--spacing-xs)-2*var(--border-width))]",
  },
}
// Wrapped rows leave room for the transparent minimum touch targets.
const TAB_ROW_GAPS = {
  underline: {
    sm: "gap-y-[max(var(--spacing-xs),calc(var(--size-target-min)-var(--size-element-sm)+var(--spacing-xs)+var(--border-width)))]",
    md: "gap-y-[max(var(--spacing-xs),calc(var(--size-target-min)-var(--size-element-md)+var(--spacing-xs)+var(--border-width)))]",
    lg: "gap-y-[max(var(--spacing-xs),calc(var(--size-target-min)-var(--size-element-lg)+var(--spacing-xs)+var(--border-width)))]",
    xl: "gap-y-[max(var(--spacing-xs),calc(var(--size-target-min)-var(--size-element-xl)+var(--spacing-xs)+var(--border-width)))]",
  },
  segmented: {
    sm: "gap-y-[max(var(--spacing-xs),calc(var(--size-target-min)-var(--size-element-sm)+2*var(--spacing-xs)+2*var(--border-width)))]",
    md: "gap-y-[max(var(--spacing-xs),calc(var(--size-target-min)-var(--size-element-md)+2*var(--spacing-xs)+2*var(--border-width)))]",
    lg: "gap-y-[max(var(--spacing-xs),calc(var(--size-target-min)-var(--size-element-lg)+2*var(--spacing-xs)+2*var(--border-width)))]",
    xl: "gap-y-[max(var(--spacing-xs),calc(var(--size-target-min)-var(--size-element-xl)+2*var(--spacing-xs)+2*var(--border-width)))]",
  },
}
const TOGGLE_ROW_GAPS = {
  sm: "gap-y-[max(var(--spacing-xs),calc(var(--size-target-min)-var(--size-element-sm)))]",
  md: "gap-y-[max(var(--spacing-xs),calc(var(--size-target-min)-var(--size-element-md)))]",
  lg: "gap-y-[max(var(--spacing-xs),calc(var(--size-target-min)-var(--size-element-lg)))]",
  xl: "gap-y-[max(var(--spacing-xs),calc(var(--size-target-min)-var(--size-element-xl)))]",
}
const BOUNDED = new Set(["Tabs", "ToggleGroup", "TableSelection", "Image", "Skeleton", "SkeletonGroup"])
type Context = { tabHeight?: string; table?: boolean }

/** Adapt documentation examples and their copied code together; component APIs stay unchanged. */
export function responsiveExamples(nodes: JsxNode[], context: Context = {}): JsxNode[] {
  return nodes.map(node => {
    if (node.type !== "element") return node
    if (node.name === "BottomNav") {
      const className = cn(typeof node.props.className === "string" ? node.props.className : "", "relative md:block")
      const nav = { ...node, props: { ...node.props, className }, children: responsiveExamples(node.children, context) }
      // The 393px canvas is never a scroll container: narrow cells (a phone, a card preview) scale it as a whole
      // with the surrounding FitStage instead of asking the user to scroll.
      return el("div", { "data-slot": "bottom-nav-preview", className: "mx-auto flex h-80 w-[393px] shrink-0 flex-col justify-between overflow-hidden rounded-container border border-border bg-background-surface" },
        el("div", { className: "flex flex-col gap-xs p-lg" },
          el("p", { className: "text-sm font-medium" }, "Your workspace"),
          el("p", { className: "text-xs text-text-secondary" }, "Choose a destination below.")),
        nav)
    }
    const classes: string[] = []
    const next = { ...context, table: context.table || node.name === "Table" }
    if (BOUNDED.has(node.name)) classes.push("min-w-0 max-w-full")
    if (node.name === "ToggleGroup") {
      const size = node.props.size === "sm" || node.props.size === "lg" || node.props.size === "xl" ? node.props.size : "md"
      classes.push("flex-wrap", TOGGLE_ROW_GAPS[size])
    }
    if (node.name === "TabsList") {
      const variant = node.props.variant === "segmented" ? "segmented" : "underline"
      const size = node.props.size === "sm" || node.props.size === "lg" || node.props.size === "xl" ? node.props.size : "md"
      next.tabHeight = TAB_HEIGHTS[variant][size]
      classes.push("h-auto max-w-full flex-wrap", TAB_ROW_GAPS[variant][size])
    }
    if (node.name === "TabsTrigger" && context.tabHeight) classes.push(context.tabHeight, "min-w-max")
    if (node.name === "Table") classes.push("max-w-full [&_th]:whitespace-normal [&_th]:wrap-anywhere [&_td]:wrap-anywhere [&_th]:px-sm [&_td]:px-sm")
    if (context.table && node.name === "div") classes.push("min-w-0 max-w-full flex-wrap")
    const props = classes.length ? { ...node.props, className: cn(typeof node.props.className === "string" ? node.props.className : "", ...classes) } : node.props
    return { ...node, props, children: responsiveExamples(node.children, next) }
  })
}
