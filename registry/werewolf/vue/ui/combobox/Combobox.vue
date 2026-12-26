<script setup lang="ts">
import { Comment, Fragment, Text, computed, createTextVNode, getCurrentInstance, h, onBeforeUnmount, onBeforeUpdate, ref, useId, watch, type VNode } from "vue"
import { PopoverAnchor, PopoverContent, PopoverPortal, PopoverRoot } from "reka-ui"
import { IconCheck, IconChevronDown } from "@tabler/icons-vue"

import { cn } from "@/registry/werewolf/lib/utils"
import { comboboxControl, useAgentControl } from "@/registry/werewolf/vue/lib/agent-control"
import { inputGroupVariants, inputInGroupClassName } from "@/registry/werewolf/vue/ui/input"
import { selectIndicatorClassName, selectLabelClassName } from "@/registry/werewolf/vue/ui/select"
import ComboboxGroup from "./ComboboxGroup.vue"
import ComboboxItem from "./ComboboxItem.vue"
import {
  COMBOBOX_COLLISION_PADDING,
  COMBOBOX_SIDE_OFFSET,
  comboboxContentClassName,
  comboboxEmptyClassName,
  comboboxItemClassName,
  comboboxListClassName,
  type ComboboxOption,
  type ComboboxProps,
} from "."

const {
  value: valueProp,
  defaultValue = "",
  // No boolean casting: an absent open means the list keeps its own state.
  open: openProp = undefined,
  defaultOpen = false,
  emptyText,
  invalid = false,
  size = "md",
  name,
  disabled = false,
  class: className,
} = defineProps<ComboboxProps>()
defineOptions({ inheritAttrs: false })
const emit = defineEmits<{ "update:value": [value: string]; "update:open": [open: boolean] }>()
const slots = defineSlots<{ default?: () => VNode[] }>()

function flatten(nodes: VNode[]): VNode[] {
  return nodes.flatMap((node) =>
    node.type === Fragment
      ? flatten(node.children as VNode[])
      : node.type === Comment || (node.type === Text && !String(node.children).trim())
        ? []
        : [node],
  )
}
function textOf(nodes: VNode[]): string {
  return nodes
    .map((node) => {
      if (node.type === Text) return String(node.children)
      if (typeof node.children === "string") return node.children
      if (Array.isArray(node.children)) return textOf(node.children as VNode[])
      if (node.children && typeof node.children === "object" && typeof (node.children as { default?: unknown }).default === "function") {
        return textOf(slotOf(node))
      }
      return ""
    })
    .join("")
}
// A slot written in a template returns vnodes; one passed to h() as a function can return plain text.
function slotOf(node: VNode): VNode[] {
  const content = (node.children as { default?: () => unknown } | null)?.default?.()
  const list = Array.isArray(content) ? content : content == null ? [] : [content]
  return list.map((entry) => (typeof entry === "string" || typeof entry === "number" ? createTextVNode(String(entry)) : (entry as VNode)))
}
const flag = (raw: unknown) => raw !== undefined && raw !== false
function optionsIn(nodes: VNode[], group?: string): ComboboxOption[] {
  return flatten(nodes).flatMap((node): ComboboxOption[] => {
    if (node.type === ComboboxGroup) return optionsIn(slotOf(node), node.props?.heading as string)
    if (node.type !== ComboboxItem) return []
    const label = flatten(slotOf(node))
    // Written text-value in a template, textValue in h(). The hyphen is a char code so the class scanner, which reads
    // quoted strings, does not take the kebab name for a class.
    const textValue = (node.props?.textValue ?? node.props?.[`text${String.fromCharCode(45)}value`]) as string | undefined
    return [{ value: node.props!.value as string, label, text: textValue ?? textOf(label), disabled: flag(node.props?.disabled), group }]
  })
}
// Kept from the last render, where the slot may be read, for the AgentBridge to list between renders.
let renderedOptions: ComboboxOption[] = []
// A slot can read what no computed tracks, such as a variable of its parent's render, so every redraw reads it again.
const redraws = ref(0)
onBeforeUpdate(() => redraws.value++)
const options = () => (redraws.value, (renderedOptions = optionsIn(slots.default?.() ?? [])))

const instance = getCurrentInstance()
const isControlled = (prop: string) => {
  const raw = instance?.vnode.props
  return raw != null && prop in raw
}
const uncontrolledValue = ref(defaultValue)
const value = computed(() => (isControlled("value") ? (valueProp ?? "") : uncontrolledValue.value))
const uncontrolledOpen = ref(defaultOpen)
const askedOpen = computed(() => (isControlled("open") ? Boolean(openProp) : uncontrolledOpen.value))
// A disabled field has no list, and the app is told so.
const open = computed(() => askedOpen.value && !disabled)
// The text the user typed; null while they haven't, so the field shows the picked option.
const query = ref<string | null>(null)
// undefined: a person opened the list before it had an option, so the first to arrive takes the highlight.
const highlighted = ref<string | null | undefined>(null)
const width = ref<number>()
const availableHeight = ref<number>()
const box = ref<HTMLElement | null>(null)
const input = ref<HTMLInputElement | null>(null)
const listId = useId()

// What typing is matched on: no letter case and no Latin accents. Marks of other scripts count. Unicode keeps đ whole.
const fold = (text: string) => text.toLowerCase().normalize("NFD").replace(/(\p{sc=Latn})[\u0300-\u036f]+/gu, "$1").replace(/đ/g, "d").normalize()

const selected = computed(() => options().find((o) => o.value === value.value))
const text = computed(() => query.value ?? selected.value?.text ?? "")
// The field's text as selected by a pick with Enter, until the person does something else; otherwise null.
let picked: string | null = null
function selectPicked() {
  const field = input.value
  if (!field?.matches(":focus")) return
  field.select()
  picked = field.value
}
// The text changes after the pick, also when the app changes it, and stays selected, so typing replaces it.
watch(text, () => picked !== null && picked !== input.value?.value && selectPicked(), { flush: "post" })
const shown = computed(() => (query.value ? options().filter((o) => fold(o.text).includes(fold(query.value!))) : options()))
const enabled = computed(() => shown.value.filter((o) => !o.disabled))
// When the highlighted option is removed, filtered out or disabled, the first match takes its place.
const active = computed(
  () => (enabled.value.find((o) => o.value === highlighted.value) ?? (query.value !== null || highlighted.value !== null ? enabled.value[0] : undefined))?.value,
)
const idOf = (v: string) => `${listId}${options().findIndex((o) => o.value === v)}`
const groups = computed(() => [...new Set(shown.value.map((o) => o.group))])

function updateHeight() {
  const bounds = box.value?.getBoundingClientRect()
  if (!bounds) return
  const viewport = window.visualViewport
  const top = viewport?.offsetTop ?? 0
  const bottom = top + (viewport?.height ?? window.innerHeight)
  const space = Math.max(bounds.top - top, bottom - bounds.bottom)
  availableHeight.value = Math.max(0, space - COMBOBOX_SIDE_OFFSET - COMBOBOX_COLLISION_PADDING)
}
function listen(on: boolean) {
  const method = on ? "addEventListener" : "removeEventListener"
  window[method]("resize", updateHeight)
  window[method]("scroll", updateHeight, true)
  window.visualViewport?.[method]("resize", updateHeight)
  window.visualViewport?.[method]("scroll", updateHeight)
}
watch(
  open,
  (now) => {
    if (!now) {
      query.value = null
      highlighted.value ??= null
    }
    if (typeof window === "undefined") return
    listen(false)
    if (!now) return
    width.value = box.value?.offsetWidth
    updateHeight()
    listen(true)
  },
  { immediate: true, flush: "post" },
)
watch(
  () => disabled && askedOpen.value,
  (closes) => {
    if (!closes) return
    uncontrolledOpen.value = false
    emit("update:open", false)
  },
  { immediate: true },
)
onBeforeUnmount(() => {
  if (typeof window !== "undefined") listen(false)
})

// Kept, so it stays on its option when others arrive in front of it. The list shows it from the top.
watch(
  [open, active],
  ([now, next]) => {
    if (!now || next === undefined || next === highlighted.value) return
    highlighted.value = next
    document.getElementById(listId)?.scrollTo?.(0, 0)
  },
  { flush: "post" },
)

function setOpen(next: boolean) {
  if (next === open.value) return
  // The list is as wide as the field.
  if (next) width.value = box.value?.offsetWidth
  else query.value = null
  if (!isControlled("open")) uncontrolledOpen.value = next
  emit("update:open", next)
}

function pick(option: ComboboxOption) {
  query.value = null
  if (!isControlled("value")) uncontrolledValue.value = option.value
  emit("update:value", option.value)
  setOpen(false)
}

function openAt(start: "selected" | "first" | "last") {
  setOpen(true)
  const first = start === "last" ? enabled.value[enabled.value.length - 1] : enabled.value[0]
  highlighted.value = start === "selected" && selected.value && !selected.value.disabled ? selected.value.value : first?.value
}

function highlight(next: string) {
  highlighted.value = next
  document.getElementById(idOf(next))?.scrollIntoView?.({ block: "nearest" })
}

// Up and down move through the options that can be picked; with none highlighted, down starts at the first.
function navigate(event: KeyboardEvent) {
  if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return false
  event.preventDefault()
  const items = enabled.value
  const current = items.findIndex((o) => o.value === active.value)
  const down = event.key === "ArrowDown"
  const next = current < 0 ? (down ? 0 : items.length - 1) : Math.min(Math.max(current + (down ? 1 : -1), 0), items.length - 1)
  if (items[next]) highlight(items[next].value)
  return true
}

// A key that an input method uses while it composes. Safari sends the Enter that ends one afterwards, as key code 229.
const composing = (event: KeyboardEvent) => event.isComposing || event.keyCode === 229
function onEscapeKeyDown(event: KeyboardEvent) {
  if (composing(event)) event.preventDefault()
}

// A press on the box or the caret focuses the field and opens or closes the list.
function onBoxMousedown(event: MouseEvent) {
  if (disabled || event.target === input.value) return
  event.preventDefault()
  input.value?.focus()
  if (open.value) setOpen(false)
  else openAt("selected")
}

// A press is bringing focus: its release decides what is selected.
let pressing = false
function onMousedown(event: MouseEvent) {
  const field = event.currentTarget as HTMLInputElement
  picked = null
  pressing = event.button === 0 && !field.matches(":focus")
  // The selection of an earlier focus would be dragged as text, not replaced by this press.
  if (pressing) field.ownerDocument.getSelection()?.removeAllRanges()
}
// Taking focus selects the text, so typing replaces it. A press that dragged over part of it keeps that.
function onFocus(event: FocusEvent) {
  const field = event.currentTarget as HTMLInputElement
  if (!pressing && !(open.value && query.value !== null) && field.matches(":focus")) field.select()
}
function onMouseup(event: MouseEvent) {
  const field = event.currentTarget as HTMLInputElement
  if (pressing && field.selectionStart === field.selectionEnd && field.matches(":focus")) {
    event.preventDefault()
    field.select()
  }
  pressing = false
}

function onInput(event: Event) {
  picked = null
  const text = (event.target as HTMLInputElement).value
  query.value = text
  setOpen(true)
  highlighted.value = options().find((o) => !o.disabled && fold(o.text).includes(fold(text)))?.value ?? null
}

function onKeydown(event: KeyboardEvent) {
  picked = null
  if (event.defaultPrevented || composing(event)) return
  if (open.value && navigate(event)) return
  if (event.key === "ArrowDown") {
    event.preventDefault()
    openAt("selected")
  } else if (event.key === "ArrowUp") {
    event.preventDefault()
    openAt("last")
  } else if (event.key === "Enter" && open.value) {
    // Also with nothing highlighted, so an open list never submits the form.
    event.preventDefault()
    const option = enabled.value.find((o) => o.value === active.value)
    if (!option) return
    pick(option)
    selectPicked()
  } else if (event.key === "Escape" && open.value) {
    event.preventDefault()
    setOpen(false)
  } else if (event.key === "Tab" && open.value) setOpen(false)
}

function onInteractOutside(event: Event) {
  if (box.value?.contains(event.target as Node)) event.preventDefault()
}

// One option of the list. Its content comes from the ComboboxItem's slot.
const Item = (props: { option: ComboboxOption }) => {
  const { option } = props
  return h(
    "li",
    {
      key: option.value,
      id: idOf(option.value),
      role: "option",
      "data-slot": "combobox-item",
      "aria-selected": option.value === value.value,
      "aria-disabled": option.disabled || undefined,
      "data-disabled": option.disabled ? "" : undefined,
      "data-highlighted": option.value === active.value ? "" : undefined,
      class: comboboxItemClassName,
      onPointermove: () => option.disabled || (highlighted.value = option.value),
      onClick: () => option.disabled || pick(option),
    },
    [
      ...option.label,
      option.value === value.value ? h("span", { "data-slot": "combobox-indicator", class: selectIndicatorClassName }, [h(IconCheck, { size: 16 })]) : null,
    ],
  )
}

function clear() {
  query.value = null
  if (valueProp === undefined) uncontrolledValue.value = ""
  if (value.value !== "") emit("update:value", "")
  setOpen(false)
}
useAgentControl(() =>
  comboboxControl({
    input: () => input.value,
    value: value.value,
    options: renderedOptions.map((option) => ({ value: option.value, label: option.text.replace(/\s+/g, " ").trim(), disabled: option.disabled })),
    onSelect: (picked) => {
      const target = renderedOptions.find((option) => option.value === picked.value)
      if (target) pick(target)
    },
    onClear: clear,
  }),
)
</script>

<template>
  <PopoverRoot :open="open" @update:open="setOpen">
    <PopoverAnchor as-child>
      <div ref="box" data-slot="combobox" :data-size="size" :class="cn(inputGroupVariants({ size }), className)" @mousedown="onBoxMousedown">
        <input
          ref="input"
          v-bind="$attrs"
          role="combobox"
          data-slot="combobox-input"
          :aria-expanded="open"
          :aria-controls="listId"
          aria-autocomplete="list"
          :aria-activedescendant="open && active !== undefined ? idOf(active) : undefined"
          autocomplete="off"
          :class="inputInGroupClassName"
          :value="text"
          :disabled="disabled"
          :aria-invalid="invalid ? true : ($attrs['aria-invalid'] as boolean | undefined)"
          @input="onInput"
          @click="open ? undefined : openAt('selected')"
          @mousedown="onMousedown"
          @focus="onFocus"
          @mouseup="onMouseup"
          @blur="(pressing = false), (picked = null)"
          @keydown="onKeydown"
        />
        <IconChevronDown :size="size === 'xl' ? 20 : 16" aria-hidden="true" />
        <input v-if="name" type="hidden" :name="name" :value="value" :disabled="disabled" />
      </div>
    </PopoverAnchor>
    <PopoverPortal>
      <!-- A layer around the listbox, not a dialog: focus never moves into it, and a press on the field doesn't count as
           outside. -->
      <PopoverContent
        as-child
        side="bottom"
        align="start"
        :side-offset="COMBOBOX_SIDE_OFFSET"
        :collision-padding="COMBOBOX_COLLISION_PADDING"
        @open-auto-focus.prevent
        @close-auto-focus.prevent
        @interact-outside="onInteractOutside"
        @escape-key-down="onEscapeKeyDown"
      >
        <!-- Its own element, so the layer keeps role presentation and no dialog name. -->
        <div
          data-slot="combobox-content"
          role="presentation"
          :aria-labelledby="undefined"
          :class="comboboxContentClassName"
          @mousedown.prevent
          :style="{ width: width === undefined ? undefined : `${width}px`, '--combobox-available-height': availableHeight === undefined ? undefined : `${availableHeight}px` }"
        >
          <ul :id="listId" role="listbox" :class="comboboxListClassName">
            <template v-for="group in groups" :key="group ?? ''">
              <template v-if="group === undefined">
                <Item v-for="option in shown.filter((o) => o.group === undefined)" :key="option.value" :option="option" />
              </template>
              <li v-else role="presentation">
                <ul role="group" :aria-label="group">
                  <li role="presentation" aria-hidden="true" data-slot="combobox-label" :class="selectLabelClassName">{{ group }}</li>
                  <Item v-for="option in shown.filter((o) => o.group === group)" :key="option.value" :option="option" />
                </ul>
              </li>
            </template>
          </ul>
          <p v-if="shown.length === 0" data-slot="combobox-empty" role="status" :class="comboboxEmptyClassName">{{ emptyText }}</p>
        </div>
      </PopoverContent>
    </PopoverPortal>
  </PopoverRoot>
</template>
