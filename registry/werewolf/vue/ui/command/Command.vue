<script lang="ts">
import { Comment, Fragment, Text, computed, defineComponent, h, inject, mergeProps, nextTick, onBeforeUnmount, ref, shallowRef, useId, watch, type HTMLAttributes, type PropType, type VNode } from "vue"

import { cn } from "@/registry/werewolf/lib/utils"
import { setFieldValue, useAgentControl, type AgentControl } from "@/registry/werewolf/vue/lib/agent-control"
import { comboboxEmptyClassName, comboboxListClassName } from "@/registry/werewolf/vue/ui/combobox"
import { selectLabelClassName } from "@/registry/werewolf/vue/ui/select"
import CommandGroup from "./CommandGroup.vue"
import CommandItem from "./CommandItem.vue"
import CommandSeparator from "./CommandSeparator.vue"
import CommandShortcut from "./CommandShortcut.vue"
import {
  COMMAND_LIST_VIEWPORT,
  COMMAND_ROW_ESTIMATE,
  COMMAND_VIRTUAL_THRESHOLD,
  commandClassName,
  commandDialogKey,
  commandInputClassName,
  commandItemClassName,
  commandSeparatorClassName,
  commandShortcutClassName,
  commandVirtualRowClassName,
  commandVirtualSeparatorClassName,
  filterEntries,
  optionId,
  optionsIn,
  rowsOf,
  virtualLayout,
  visibleRange,
  type Entry,
  type Option,
  type Row,
  type RowGroup,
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

function textOf(content: unknown): string {
  if (typeof content === "string" || typeof content === "number") return String(content)
  if (Array.isArray(content)) return content.map(textOf).join("")
  if (content && typeof content === "object") {
    const vnode = content as VNode
    if (vnode.type === Text) return String(vnode.children)
    if (vnode.type === Comment) return ""
    if (vnode.children && typeof vnode.children === "object" && !Array.isArray(vnode.children)) {
      const defaultSlot = (vnode.children as { default?: () => unknown }).default
      return typeof defaultSlot === "function" ? textOf(defaultSlot()) : ""
    }
    return textOf(vnode.children)
  }
  return ""
}

function hasSlotNodes(nodes: unknown): boolean {
  if (!Array.isArray(nodes)) return nodes != null
  return (nodes as VNode[]).some((node) =>
    node.type === Fragment ? hasSlotNodes(node.children) : node.type !== Comment && !(node.type === Text && String(node.children).trim() === ""),
  )
}

function invokeSelect(handler: unknown, value: string) {
  if (typeof handler === "function") handler(value)
  else if (Array.isArray(handler)) for (const fn of handler) if (typeof fn === "function") fn(value)
}

function entriesIn(content: unknown): Entry[] {
  return flatten(content).flatMap((vnode): Entry[] => {
    const slots = (vnode.children ?? {}) as Slots
    if (vnode.type === CommandItem) {
      const textValue = prop(vnode, "textValue") as string | undefined
      const shortcutText = prop(vnode, "shortcut") as string | undefined
      return [
        {
          kind: "item",
          option: {
            value: prop(vnode, "value") as string,
            text: textValue ?? textOf(slots.default?.()),
            keywords: prop(vnode, "keywords") as string[] | undefined,
            disabled: flag(prop(vnode, "disabled")),
            label: () => slots.default?.(),
            leadingIcon: slots["leading-icon"],
            shortcut: slots.shortcut,
            shortcutText,
            onSelect: ((v: string) => {
              invokeSelect(prop(vnode, "onSelect"), v)
              invokeSelect(prop(vnode, "onSelectOnce"), v)
            }) as (value: string) => void,
          },
        },
      ]
    }
    if (vnode.type === CommandGroup) return [{ kind: "group", heading: prop(vnode, "heading") as string, options: optionsIn(entriesIn(slots.default?.())) }]
    return vnode.type === CommandSeparator ? [{ kind: "separator" }] : []
  })
}

export default defineComponent({
  name: "Command",
  inheritAttrs: false,
  props: {
    label: { type: String, required: true },
    placeholder: { type: String, default: "Search actions…" },
    emptyText: { type: String, default: "No results found." },
    search: { type: String, default: undefined },
    defaultSearch: { type: String, default: "" },
    loop: { type: Boolean, default: true },
    class: { type: [String, Array, Object] as PropType<HTMLAttributes["class"]>, default: undefined },
  },
  emits: {
    "update:search": (_search: string) => true,
  },
  setup(props, { slots, emit, attrs }) {
    const closeDialog = inject(commandDialogKey, null)
    const listId = useId()
    const innerSearch = ref(props.defaultSearch)
    // Once the app holds the value, the own copy lets go of it, so setting it back to undefined clears the control.
    watch(
      () => props.search,
      (next) => {
        if (next !== undefined) innerSearch.value = ""
      },
      { flush: "sync" },
    )
    const query = computed(() => props.search ?? innerSearch.value)
    const highlighted = ref<string>()
    watch(query, () => {
      highlighted.value = undefined
    }, { flush: "sync" })
    const input = ref<HTMLInputElement>()
    const list = ref<HTMLUListElement>()
    let composing = false

    // The virtual list: the scroll offset and viewport of the list, and the measured row heights by key.
    const scroll = shallowRef({ offset: 0, viewport: COMMAND_LIST_VIEWPORT })
    const measured = new Map<string, number>()
    const version = ref(0)
    let observed: HTMLElement | undefined
    let rowObserver: ResizeObserver | undefined
    const read = () => {
      const element = list.value
      if (!element) return
      const viewport = element.clientHeight || COMMAND_LIST_VIEWPORT
      if (scroll.value.offset !== element.scrollTop || scroll.value.viewport !== viewport) scroll.value = { offset: element.scrollTop, viewport }
    }
    const listObserver = typeof ResizeObserver === "undefined" ? undefined : new ResizeObserver(read)
    watch(list, (element) => {
      if (observed) {
        observed.removeEventListener("scroll", read)
        listObserver?.unobserve(observed)
      }
      observed = element
      if (!element) return
      element.addEventListener("scroll", read, { passive: true })
      listObserver?.observe(element)
      read()
    })
    onBeforeUnmount(() => {
      observed?.removeEventListener("scroll", read)
      listObserver?.disconnect()
      rowObserver?.disconnect()
    })
    let currentRows: Row[] = []
    let currentLayout = virtualLayout(0, () => 0)
    const measureRow = (element: Element) => {
      const index = Number(element.getAttribute("data-index"))
      const row = currentRows[index]
      if (!row) return
      const size = element.getBoundingClientRect().height
      // A row with no box yet (not laid out) keeps its estimate.
      if (!(size > 0)) return
      const previous = measured.get(row.key) ?? currentLayout.sizes[index]
      if (measured.has(row.key) && size === previous) return
      measured.set(row.key, size)
      const container = list.value
      // A row above the view that grows would push the visible rows down; scroll by the same amount so they stay put.
      if (container && currentLayout.starts[index] < container.scrollTop && size !== previous) container.scrollTop += size - previous
      version.value += 1
    }
    const observedRows = new Map<string, Element>()
    const measureFor = (key: string) => (element: unknown) => {
      const previous = observedRows.get(key)
      if (previous && previous !== element) {
        rowObserver?.unobserve(previous)
        observedRows.delete(key)
      }
      if (!(element instanceof Element)) return
      measureRow(element)
      if (typeof ResizeObserver === "undefined") return
      rowObserver ??= new ResizeObserver((entries) => entries.forEach((entry) => measureRow(entry.target)))
      if (previous !== element) {
        rowObserver.observe(element)
        observedRows.set(key, element)
      }
    }

    // Built on each render, so the bridge lists the options a person sees for the current search.
    let agentControl: AgentControl | null = null
    useAgentControl(() => agentControl!)

    let lastActiveId: string | undefined
    const scrollActiveIntoView = (id: string | undefined) => {
      if (id === lastActiveId) return
      lastActiveId = id
      if (!id) return
      nextTick(() => {
        const field = input.value
        if (field && field.ownerDocument.activeElement === field) field.ownerDocument.getElementById(id)?.scrollIntoView?.({ block: "nearest" })
      })
    }

    return () => {
      const entries = filterEntries(entriesIn(slots.default?.()), query.value)
      const options = optionsIn(entries)
      const enabled = options.filter((option) => !option.disabled)
      const activeValue = enabled.some((option) => option.value === highlighted.value) ? highlighted.value : enabled[0]?.value
      const currentActiveId = activeValue === undefined ? undefined : optionId(listId, activeValue)
      scrollActiveIntoView(currentActiveId)

      const changeSearch = (value: string) => {
        if (props.search === undefined) innerSearch.value = value
        emit("update:search", value)
        if (input.value && input.value.value !== query.value) input.value.value = query.value
      }
      const activate = (option: Option) => {
        if (option.disabled || composing) return
        option.onSelect?.(option.value)
        closeDialog?.()
      }
      // select takes any option, as Enter on a search for it would.
      const allOptions = () => optionsIn(entriesIn(slots.default?.()))
      agentControl = {
        kind: "command",
        element: () => input.value ?? null,
        state: () => ({
          search: query.value,
          options: options.map((option) => ({ value: option.value, label: option.text, disabled: Boolean(option.disabled) })),
        }),
        actions: {
          search: ({ value }) => {
            if (input.value) setFieldValue(input.value, String(value ?? ""))
          },
          select: ({ value }) => {
            const option = allOptions().find((item) => item.value === String(value))
            if (!option) throw new Error(`No option ${String(value)}.`)
            if (option.disabled) throw new Error(`${String(value)} is disabled.`)
            activate(option)
          },
        },
      }
      const onKeyDown = (event: KeyboardEvent) => {
        if (event.target !== input.value) return
        if (composing || event.isComposing || event.keyCode === 229 || event.defaultPrevented) return
        const index = enabled.findIndex((option) => option.value === activeValue)
        const key = event.key
        if (key === "ArrowDown" || key === "ArrowUp" || key === "Home" || key === "End") {
          event.preventDefault()
          if (!enabled.length) return
          let next: number
          if (key === "Home") next = 0
          else if (key === "End") next = enabled.length - 1
          else if (index === -1) next = key === "ArrowDown" ? 0 : enabled.length - 1
          else {
            next = index + (key === "ArrowDown" ? 1 : -1)
            if (next < 0 || next >= enabled.length) next = props.loop ? (next + enabled.length) % enabled.length : index
          }
          highlighted.value = enabled[next].value
          return
        }
        if (key === "Enter") {
          event.preventDefault()
          const option = enabled.find((item) => item.value === activeValue)
          if (option) activate(option)
        }
      }

      const optionRow = (option: Option, place?: { key: string; index: number; start: number; posinset: number; setsize: number }) => {
        const active = option.value === activeValue
        const slotShortcut = option.shortcut?.()
        const shortcut = hasSlotNodes(slotShortcut)
          ? slotShortcut
          : option.shortcutText != null
            ? h(CommandShortcut, null, () => option.shortcutText)
            : null
        const slotIcon = option.leadingIcon?.()
        const icon = hasSlotNodes(slotIcon) ? slotIcon : null
        return h(
          "li",
          {
            key: option.value,
            id: optionId(listId, option.value),
            role: "option",
            "data-slot": "command-item",
            "aria-selected": active,
            "aria-disabled": option.disabled || undefined,
            "data-disabled": option.disabled ? "" : undefined,
            "data-highlighted": active ? "" : undefined,
            class: cn(commandItemClassName, place && commandVirtualRowClassName),
            ref: place ? measureFor(place.key) : undefined,
            "data-index": place?.index,
            style: place ? { top: place.start + "px" } : undefined,
            "aria-posinset": place?.posinset,
            "aria-setsize": place?.setsize,
            onPointermove: () => {
              if (!option.disabled) highlighted.value = option.value
            },
            onClick: () => activate(option),
          },
          [
            icon ? h("span", { "aria-hidden": "true" }, icon as VNode[]) : null,
            h("span", { class: "min-w-0 truncate" }, option.label() as VNode[]),
            shortcut
              ? h("span", { "data-slot": "command-shortcut-container", class: cn(commandShortcutClassName, "inline-flex items-center") }, shortcut as VNode[])
              : null,
          ],
        )
      }

      const plainList = () =>
        h(
          "ul",
          { ref: list, id: listId, role: "listbox", "aria-label": props.label, "data-slot": "command-list", class: comboboxListClassName, onMousedown: (event: MouseEvent) => event.preventDefault() },
          entries.map((entry, index) => {
            if (entry.kind === "item") return optionRow(entry.option)
            if (entry.kind === "separator")
              return h("li", { key: "separator" + index, role: "presentation", "aria-hidden": "true", "data-slot": "command-separator", class: commandSeparatorClassName })
            return h("li", { key: "group" + index, role: "presentation" }, [
              h("ul", { role: "group", "aria-label": entry.heading, "data-slot": "command-group" }, [
                h("li", { role: "presentation", "aria-hidden": "true", "data-slot": "command-label", class: selectLabelClassName }, entry.heading),
                ...entry.options.map((option) => optionRow(option)),
              ]),
            ])
          }),
        )

      // Above the threshold only the rows in and near view are in the page, plus the highlighted option wherever it
      // is, so aria-activedescendant always names an element. The mounted options of a group sit in a role="group"
      // named by its heading, and that heading stays mounted with them even when it is scrolled out of view.
      const virtualList = () => {
        void version.value
        const rows = rowsOf(entries)
        const layout = virtualLayout(rows.length, (index) => measured.get(rows[index].key) ?? COMMAND_ROW_ESTIMATE[rows[index].kind])
        currentRows = rows
        currentLayout = layout
        const setsize = rows.reduce((total, row) => total + (row.kind === "option" ? 1 : 0), 0)
        const range = visibleRange(layout, scroll.value.offset, scroll.value.viewport, 4)
        const shown: number[] = []
        if (range) for (let index = range.start; index <= range.end; index += 1) shown.push(index)
        const activeRow = rows.findIndex((row) => row.kind === "option" && row.option.value === activeValue)
        if (activeRow !== -1 && !shown.includes(activeRow)) shown.push(activeRow)
        shown.sort((a, b) => a - b)

        const groupOf = (row: Row) => (row.kind === "separator" ? undefined : row.group)
        const runs: { group?: RowGroup; places: number[] }[] = []
        for (const index of shown) {
          const group = groupOf(rows[index])
          const last = runs.at(-1)
          if (group && last?.group === group) last.places.push(index)
          else runs.push({ group, places: [index] })
        }
        const place = (index: number) => ({ index, start: layout.starts[index] })
        const option = (index: number) => {
          const row = rows[index] as Extract<Row, { kind: "option" }>
          return optionRow(row.option, { ...place(index), key: row.key, posinset: row.posinset, setsize })
        }
        const heading = (index: number, group: RowGroup, id?: string) =>
          h(
            "li",
            {
              key: rows[index].key,
              id,
              ref: measureFor(rows[index].key),
              role: "presentation",
              "aria-hidden": "true",
              "data-index": index,
              style: { top: layout.starts[index] + "px" },
              "data-slot": "command-label",
              class: cn(selectLabelClassName, commandVirtualRowClassName),
            },
            group.heading,
          )

        return h(
          "ul",
          { ref: list, id: listId, role: "listbox", "aria-label": props.label, "data-slot": "command-list", "data-virtual": "", class: cn(comboboxListClassName, "relative"), onMousedown: (event: MouseEvent) => event.preventDefault() },
          [
            h("li", { role: "presentation", "aria-hidden": "true", "data-slot": "command-spacer", style: { height: layout.total + "px" } }),
            ...runs.flatMap(({ group, places }) => {
              if (!group)
                return places.map((index) => {
                  const row = rows[index]
                  if (row.kind === "option") return option(index)
                  return h(
                    "li",
                    {
                      key: row.key,
                      ref: measureFor(row.key),
                      role: "presentation",
                      "aria-hidden": "true",
                      "data-index": index,
                      style: { top: layout.starts[index] + "px" },
                      class: cn(commandVirtualRowClassName, commandVirtualSeparatorClassName),
                    },
                    [h("div", { "data-slot": "command-separator", class: commandSeparatorClassName })],
                  )
                })
              const optionsHere = places.filter((index) => rows[index].kind === "option").map(option)
              const labelIndex = group.labelRow
              if (!optionsHere.length) return [heading(labelIndex, group)]
              const headingId = listId + "_group_" + group.entry
              return [
                h("li", { key: "group " + group.entry, role: "presentation" }, [
                  h("ul", { role: "group", "aria-labelledby": headingId, "data-slot": "command-group" }, [heading(labelIndex, group, headingId), ...optionsHere]),
                ]),
              ]
            }),
          ],
        )
      }

      return h(
        "div",
        mergeProps(attrs, { "data-slot": "command", class: cn(commandClassName, props.class), onKeydown: onKeyDown }),
        [
          h("input", {
            ref: input,
            "data-slot": "command-input",
            role: "combobox",
            "aria-label": props.label,
            "aria-expanded": "true",
            "aria-controls": listId,
            "aria-autocomplete": "list",
            "aria-activedescendant": currentActiveId,
            autocomplete: "off",
            placeholder: props.placeholder,
            class: commandInputClassName,
            value: query.value,
            onCompositionstart: () => (composing = true),
            onCompositionend: () => (composing = false),
            onInput: (event: Event) => changeSearch((event.target as HTMLInputElement).value),
          }),
          options.length > COMMAND_VIRTUAL_THRESHOLD ? virtualList() : plainList(),
          options.length === 0 ? h("p", { "data-slot": "command-empty", role: "status", class: comboboxEmptyClassName }, props.emptyText) : null,
        ],
      )
    }
  },
})
</script>
