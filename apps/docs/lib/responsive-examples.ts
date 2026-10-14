import { cn } from "@/registry/werewolf/lib/utils"
import type { JsxNode } from "@/lib/jsx-lite"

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
const BOUNDED = new Set(["Tabs", "ToggleGroup", "TableSelection", "Image", "Skeleton", "SkeletonGroup"])
type Context = { tabHeight?: string; table?: boolean }

/** Adapt documentation examples and their copied code together; component APIs stay unchanged. */
export function responsiveExamples(nodes: JsxNode[], context: Context = {}): JsxNode[] {
  return nodes.map(node => {
    if (node.type !== "element") return node
    const classes: string[] = []
    const next = { ...context, table: context.table || node.name === "Table" }
    if (BOUNDED.has(node.name)) classes.push("min-w-0 max-w-full")
    if (node.name === "ToggleGroup") classes.push("flex-wrap")
    if (node.name === "TabsList") {
      const variant = node.props.variant === "segmented" ? "segmented" : "underline"
      const size = node.props.size === "sm" || node.props.size === "lg" || node.props.size === "xl" ? node.props.size : "md"
      next.tabHeight = TAB_HEIGHTS[variant][size]
      classes.push("h-auto max-w-full flex-wrap")
    }
    if (node.name === "TabsTrigger" && context.tabHeight) classes.push(context.tabHeight, "min-w-max")
    if (node.name === "Table") classes.push("max-w-full [&_th]:whitespace-normal [&_th]:wrap-anywhere [&_td]:wrap-anywhere [&_th]:px-sm [&_td]:px-sm")
    if (context.table && node.name === "div") classes.push("min-w-0 max-w-full flex-wrap")
    const props = classes.length ? { ...node.props, className: cn(typeof node.props.className === "string" ? node.props.className : "", ...classes) } : node.props
    return { ...node, props, children: responsiveExamples(node.children, next) }
  })
}
