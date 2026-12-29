<script lang="ts">
import { Comment, Fragment, Text, computed, defineComponent, getCurrentInstance, h, ref, useId, type HTMLAttributes, type PropType, type VNode } from "vue"
import { IconCheck, IconChevronRight, IconMinus } from "@tabler/icons-vue"

import { cn } from "@/registry/werewolf/lib/utils"
import { labelledName, useAgentControl, type AgentControl } from "@/registry/werewolf/vue/lib/agent-control"
import TreeBranch from "./TreeBranch.vue"
import TreeItem from "./TreeItem.vue"
import {
  checkState,
  matchTypeahead,
  moveRow,
  nextSelection,
  selectRange,
  toggleChecked,
  treeCheckboxClassName,
  treeClassName,
  treeContentClassName,
  treeIconClassName,
  treeItemClassName,
  treeItemSizeClassNames,
  treeLabelClassName,
  treeToggleClassName,
  treeTrailingClassName,
  visibleValues,
  type SelectionMode,
  type TreeNode,
  type TreeSize,
} from "."

type Slots = Record<string, (() => unknown) | undefined>

function flatten(nodes: unknown): VNode[] {
  const list = Array.isArray(nodes) ? nodes : nodes == null ? [] : [nodes]
  return list.flatMap((node) => {
    if (typeof node !== "object" || node === null) return []
    const vnode = node as VNode
    if (vnode.type === Fragment) return flatten(vnode.children)
    if (vnode.type === Comment || vnode.type === Text) return []
    return [vnode]
  })
}

// Written as kebab in a template and camel in h(). The hyphen is a char code so the class scanner, which reads quoted
// strings, does not take the kebab name for a class.
const prop = (vnode: VNode, name: string) => {
  const props = vnode.props ?? {}
  return props[name] ?? props[name.replace(/[A-Z]/g, (char) => String.fromCharCode(45) + char.toLowerCase())]
}
const flag = (raw: unknown) => raw !== undefined && raw !== false

/** Reads nested TreeItems into one map in written order. */
function collectTree(content: unknown): { nodes: Map<string, TreeNode>; roots: string[] } {
  const nodes = new Map<string, TreeNode>()
  const walk = (list: unknown, depth: number, parent: string | null): string[] => {
    const items = flatten(list).filter((vnode) => vnode.type === TreeItem)
    return items.map((vnode, position) => {
      const slots = (vnode.children ?? {}) as Slots
      const node: TreeNode = {
        value: prop(vnode, "value") as string,
        label: prop(vnode, "label") as string | undefined,
        textValue: prop(vnode, "textValue") as string | undefined,
        trailing: prop(vnode, "trailing") as string | undefined,
        disabled: flag(prop(vnode, "disabled")),
        slots,
        depth,
        parent,
        children: [],
        position,
        siblings: items.length,
      }
      nodes.set(node.value, node)
      node.children = walk(slots.default?.(), depth + 1, node.value)
      return node.value
    })
  }
  const roots = walk(content, 0, null)
  return { nodes, roots }
}

function textOf(content: unknown): string {
  if (typeof content === "string" || typeof content === "number") return String(content)
  if (Array.isArray(content)) return content.map(textOf).join("")
  if (content && typeof content === "object") {
    const vnode = content as VNode
    if (vnode.type === Text) return String(vnode.children)
    return textOf(vnode.children)
  }
  return ""
}

export default defineComponent({
  name: "Tree",
  props: {
    selectionMode: { type: String as PropType<SelectionMode>, default: "single" },
    value: { type: Array as PropType<readonly string[]>, default: undefined },
    defaultValue: { type: Array as PropType<readonly string[]>, default: () => [] },
    expanded: { type: Array as PropType<readonly string[]>, default: undefined },
    defaultExpanded: { type: Array as PropType<readonly string[]>, default: () => [] },
    checkboxes: { type: Boolean, default: false },
    size: { type: String as PropType<TreeSize>, default: "md" },
    class: { type: [String, Array, Object] as PropType<HTMLAttributes["class"]>, default: undefined },
  },
  emits: {
    "update:value": (_value: string[]) => true,
    "update:expanded": (_expanded: string[]) => true,
    /** Enter or a double click on an item, such as opening a file. */
    action: (_value: string) => true,
  },
  setup(props, { slots, emit }) {
    const baseId = useId()
    const mode = computed<SelectionMode>(() => (props.checkboxes ? "multiple" : props.selectionMode))

    const innerSelected = ref<readonly string[]>(props.defaultValue)
    const selected = computed(() => props.value ?? innerSelected.value)
    const setSelected = (next: string[]) => {
      const same = next.length === selected.value.length && next.every((item, index) => item === selected.value[index])
      if (same) return
      innerSelected.value = next
      emit("update:value", next)
    }
    const innerExpanded = ref<readonly string[]>(props.defaultExpanded)
    const expandedList = computed(() => props.expanded ?? innerExpanded.value)
    const setExpanded = (next: string[]) => {
      innerExpanded.value = next
      emit("update:expanded", next)
    }

    const focused = ref<string | null>(null)
    const rows = new Map<string, HTMLElement>()
    let anchor: string | null = null
    let typeahead = { buffer: "", at: 0 }
    const root = ref<HTMLElement | null>(null)
    const instance = getCurrentInstance()
    // Built on each render from what that render read, so the bridge sees the rows as they are on screen.
    let agentControl: AgentControl | null = null
    useAgentControl(() => agentControl!)

    return () => {
      const { nodes, roots } = collectTree(slots.default?.())
      const expanded = new Set(expandedList.value)
      const visible = visibleValues(nodes, roots, expanded)
      const visibleSet = new Set(visible)
      const isDisabled = (item: string) => nodes.get(item)?.disabled === true
      const enabled = visible.filter((item) => !isDisabled(item))
      const selectedSet = new Set(selected.value)
      const firstEnabled = enabled[0] ?? null
      const current = focused.value
      const active =
        current !== null && visibleSet.has(current) && !isDisabled(current)
          ? current
          : (enabled.find((item) => selectedSet.has(item)) ?? firstEnabled)
      const keys = [...nodes.keys()]
      const idOf = (item: string) => `${baseId}_${keys.indexOf(item)}`
      const labelOf = (item: string) => {
        const node = nodes.get(item)!
        return node.textValue ?? node.label ?? textOf(node.slots.label?.())
      }

      const focusItem = (item: string) => {
        focused.value = item
        rows.get(item)?.focus()
      }
      const setOpen = (item: string, open: boolean) => {
        if (expanded.has(item) === open) return
        setExpanded(open ? [...expandedList.value, item] : expandedList.value.filter((entry) => entry !== item))
      }
      const resolveAnchor = (item: string | null) => {
        let current = item
        while (current !== null) {
          if (visibleSet.has(current)) return isDisabled(current) ? null : current
          current = nodes.get(current)?.parent ?? null
        }
        return null
      }
      const anchorFor = (target: string, fallback: string | null = null) => {
        const resolved = resolveAnchor(anchor ?? selected.value.at(-1) ?? fallback)
        anchor = resolved ?? target
        return resolved
      }
      const press = (item: string, modifiers: { shiftKey?: boolean; metaKey?: boolean; ctrlKey?: boolean } = {}) => {
        if (isDisabled(item)) return
        if (props.checkboxes) return setSelected(toggleChecked(nodes, selected.value, item))
        if (mode.value === "none") return
        const currentAnchor = modifiers.shiftKey ? anchorFor(item) : anchor
        setSelected(nextSelection(selected.value, item, { mode: mode.value, items: enabled, anchor: currentAnchor, modifiers }))
        if (!modifiers.shiftKey) anchor = item
      }
      const select = (item: string) => {
        if (mode.value === "none" || isDisabled(item)) return
        anchor = item
        setSelected(mode.value === "single" ? [item] : enabled.filter((entry) => entry === item || selectedSet.has(entry)))
      }
      const extendTo = (item: string, fallback?: string) => {
        setSelected(selectRange(enabled, anchorFor(item, fallback), item))
      }

      const onKeyDown = (item: string, event: KeyboardEvent) => {
        const node = nodes.get(item)!
        const index = visible.indexOf(item)
        const branch = node.children.length > 0
        const open = expanded.has(item)
        const rtl = getComputedStyle(event.currentTarget as Element).direction === "rtl"
        const key = rtl && event.key === "ArrowLeft" ? "ArrowRight" : rtl && event.key === "ArrowRight" ? "ArrowLeft" : event.key

        if (key === "ArrowRight") {
          event.preventDefault()
          if (branch && !open) setOpen(item, true)
          else if (branch) {
            const child = node.children.find((entry) => !isDisabled(entry))
            if (child) focusItem(child)
          }
          return
        }
        if (key === "ArrowLeft") {
          event.preventDefault()
          if (branch && open) setOpen(item, false)
          else if (node.parent) focusItem(node.parent)
          return
        }
        if (key === "Enter") {
          event.preventDefault()
          if (!props.checkboxes && mode.value !== "none") select(item)
          emit("action", item)
          return
        }
        if (key === " ") {
          event.preventDefault()
          const now = Date.now()
          if (!event.shiftKey && typeahead.buffer !== "" && now - typeahead.at <= 500) {
            typeahead = { buffer: typeahead.buffer + " ", at: now }
            const match = matchTypeahead(typeahead.buffer, index, visible.length, (entry) => labelOf(visible[entry]))
            if (match !== null) focusItem(visible[match])
          } else {
            press(item, { shiftKey: event.shiftKey })
          }
          return
        }
        if (key === "*") {
          event.preventDefault()
          const siblings = node.parent ? nodes.get(node.parent)!.children : roots
          const branches = siblings.filter((entry) => nodes.get(entry)!.children.length && !expanded.has(entry) && !isDisabled(entry))
          if (branches.length) setExpanded([...expandedList.value, ...branches])
          return
        }
        if (mode.value === "multiple" && !props.checkboxes && (event.ctrlKey || event.metaKey) && key.toLowerCase() === "a") {
          event.preventDefault()
          setSelected([...enabled])
          return
        }
        const next = moveRow(index, visible.length, key, (entry) => isDisabled(visible[entry]))
        if (next !== null) {
          event.preventDefault()
          if (next === index) return
          focusItem(visible[next])
          if (event.shiftKey && mode.value === "multiple" && !props.checkboxes) extendTo(visible[next], item)
          return
        }
        if (event.ctrlKey || event.metaKey || event.altKey || event.key.length !== 1) return
        const now = Date.now()
        if (now - typeahead.at > 500) typeahead.buffer = ""
        if (event.key === " " && typeahead.buffer === "") return
        typeahead = { buffer: typeahead.buffer + event.key, at: now }
        const match = matchTypeahead(typeahead.buffer, index, visible.length, (entry) => labelOf(visible[entry]))
        if (match === null) return
        event.preventDefault()
        focusItem(visible[match])
      }

      const renderRow = (item: string) => {
        const node = nodes.get(item)!
        const { disabled } = node
        const branch = node.children.length > 0
        const open = expanded.has(item)
        const checked = props.checkboxes ? checkState(nodes, item, selectedSet) : undefined
        const isSelected = !props.checkboxes && mode.value !== "none" && selectedSet.has(item)
        const icon = node.slots.icon?.()
        const trailing = node.slots.trailing?.() ?? node.trailing
        return h(
          "div",
          {
            key: item,
            ref: (element: unknown) => {
              if (element instanceof HTMLElement) rows.set(item, element)
              else rows.delete(item)
            },
            id: idOf(item),
            role: "treeitem",
            "aria-level": node.depth + 1,
            "aria-setsize": node.siblings,
            "aria-posinset": node.position + 1,
            "aria-expanded": branch ? open : undefined,
            "aria-selected": mode.value !== "none" && !props.checkboxes ? isSelected : undefined,
            "aria-checked": checked,
            "aria-disabled": disabled || undefined,
            tabindex: item === active ? 0 : -1,
            "data-slot": "tree-item",
            "data-value": item,
            "data-selected": isSelected || undefined,
            "data-disabled": disabled || undefined,
            class: cn(treeItemClassName, treeItemSizeClassNames[props.size]),
            // Each level steps in by spacing-lg, past the toggle of its parent.
            style: { paddingInlineStart: "calc(var(--spacing-xs) + " + node.depth + " * var(--spacing-lg))" },
            onFocus: () => (focused.value = item),
            onKeydown: (event: KeyboardEvent) => onKeyDown(item, event),
            onClick: (event: MouseEvent) => {
              if (!disabled) press(item, event)
            },
            onDblclick: () => {
              if (!disabled) emit("action", item)
            },
          },
          [
            h(
              "span",
              {
                "data-slot": "tree-toggle",
                "data-expanded": (branch && open) || undefined,
                "aria-hidden": "true",
                class: treeToggleClassName,
                onClick: (event: MouseEvent) => {
                  if (!branch || disabled) return
                  event.stopPropagation()
                  setOpen(item, !open)
                  focused.value = item
                },
              },
              branch ? [h(IconChevronRight, { size: 16 })] : [],
            ),
            h("span", { "data-slot": "tree-content", class: treeContentClassName }, [
              props.checkboxes
                ? h("span", { "data-slot": "tree-checkbox", "data-checked": String(checked), "aria-hidden": "true", class: treeCheckboxClassName }, [
                    checked === true ? h(IconCheck, { size: 16 }) : null,
                    checked === "mixed" ? h(IconMinus, { size: 16 }) : null,
                  ])
                : null,
              icon
                ? h(
                    "span",
                    { "data-slot": "tree-icon", "data-selected": isSelected || undefined, "data-disabled": disabled || undefined, "aria-hidden": "true", class: treeIconClassName },
                    icon as VNode[],
                  )
                : null,
              h("span", { "data-slot": "tree-label", class: treeLabelClassName }, (node.slots.label?.() as VNode[] | undefined) ?? node.label),
              trailing ? h("span", { "data-slot": "tree-trailing", class: treeTrailingClassName }, trailing as VNode[]) : null,
            ]),
          ],
        )
      }
      // An item an agent names by value or by label. Like a person, it reaches only the rows on screen.
      const agentItem = (name: unknown) => {
        const key = String(name)
        const item = nodes.has(key) ? key : keys.find((entry) => labelOf(entry) === key)
        if (item === undefined) throw new Error(`No item ${key}.`)
        if (!visible.includes(item)) throw new Error(`${key} is in a closed branch. Expand the branch first.`)
        if (isDisabled(item)) throw new Error(`${key} is disabled.`)
        return item
      }
      const agentBranch = (name: unknown) => {
        const item = agentItem(name)
        if (!nodes.get(item)!.children.length) throw new Error(`${String(name)} has no items under it.`)
        return item
      }
      const hasAction = Boolean(instance?.vnode.props?.onAction)
      agentControl = {
        kind: "tree",
        name: () => (root.value ? labelledName(root.value) : "") || "tree",
        element: () => root.value,
        state: () => ({
          selectionMode: mode.value,
          ...(props.checkboxes ? { checkboxes: true } : {}),
          value: [...selected.value],
          expanded: [...expandedList.value],
          items: visible.map((item) => {
            const node = nodes.get(item)!
            return {
              value: item,
              label: labelOf(item),
              level: node.depth + 1,
              ...(node.children.length ? { expanded: expanded.has(item) } : {}),
              ...(props.checkboxes ? { checked: checkState(nodes, item, selectedSet) } : mode.value !== "none" ? { selected: selectedSet.has(item) } : {}),
              disabled: isDisabled(item),
            }
          }),
        }),
        actions: {
          expand: ({ value: name }) => setOpen(agentBranch(name), true),
          collapse: ({ value: name }) => setOpen(agentBranch(name), false),
          ...(mode.value === "none"
            ? {}
            : {
                select: ({ value: name }) => {
                  const item = agentItem(name)
                  if (!props.checkboxes) return select(item)
                  if (checkState(nodes, item, selectedSet) !== true) setSelected(toggleChecked(nodes, selected.value, item))
                },
                deselect: ({ value: name }) => {
                  const item = agentItem(name)
                  if (!props.checkboxes) return setSelected(selected.value.filter((entry) => entry !== item))
                  const state = checkState(nodes, item, selectedSet)
                  if (state === false) return
                  // A mixed branch checks everything on the first toggle, so it takes two to clear it.
                  const all = state === "mixed" ? toggleChecked(nodes, selected.value, item) : selected.value
                  setSelected(toggleChecked(nodes, all, item))
                },
              }),
          ...(hasAction
            ? {
                activate: ({ value: name }) => {
                  const item = agentItem(name)
                  if (!props.checkboxes && mode.value !== "none") select(item)
                  emit("action", item)
                },
              }
            : {}),
        },
      }

      // Rows render in written order; the rows of each branch follow it inside a TreeBranch, which stays mounted while it closes.
      const renderLevel = (items: readonly string[]): VNode[] =>
        items.flatMap((item) => {
          const children = nodes.get(item)!.children
          if (!children.length) return [renderRow(item)]
          return [renderRow(item), h(TreeBranch, { key: `${item}/group`, open: expanded.has(item) }, () => renderLevel(children))]
        })

      return h(
        "div",
        {
          ref: root,
          role: "tree",
          "aria-multiselectable": mode.value === "multiple" || undefined,
          "data-slot": "tree",
          "data-size": props.size,
          class: cn(treeClassName, props.class),
        },
        renderLevel(roots),
      )
    }
  },
})
</script>
