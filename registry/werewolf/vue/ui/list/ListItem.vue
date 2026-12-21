<script setup lang="ts">
import { Comment, Fragment, Text, computed, getCurrentInstance, h, inject, mergeProps, ref, useId, type FunctionalComponent, type VNode } from "vue"
import { IconChevronRight } from "@tabler/icons-vue"

import { cn } from "@/registry/werewolf/lib/utils"
import { Checkbox } from "@/registry/werewolf/vue/ui/checkbox"
import ListSwipeRow from "./ListSwipeRow.vue"
import {
  listChevronClassName,
  listItemClassName,
  listItemInteractiveClassName,
  listKey,
  listLeadingClassName,
  listMainClassName,
  listSupportingClassName,
  listTitleClassName,
  listTrailingClassName,
  type ListItemProps,
} from "."

const {
  title,
  supporting,
  trailing,
  href,
  onPress,
  selected: selectedProp,
  disabled = false,
  chevron = false,
  leadingActions,
  trailingActions,
  class: className,
} = defineProps<ListItemProps>()
const emit = defineEmits<{ "update:selected": [selected: boolean] }>()
defineOptions({ inheritAttrs: false })
const slots = defineSlots<{ leading?(): unknown; title?(): unknown; supporting?(): unknown; trailing?(): unknown }>()
const instance = getCurrentInstance()
const isControlled = () => {
  const raw = instance?.vnode.props
  return raw != null && "selected" in raw
}
const inner = ref(false)
const isSelected = computed(() => (isControlled() ? Boolean(selectedProp) : inner.value))
function setSelected(next: boolean) {
  if (!isControlled()) inner.value = next
  emit("update:selected", next)
}
function hasNodes(nodes: unknown): boolean {
  if (!Array.isArray(nodes)) return nodes != null
  return (nodes as VNode[]).some((node) =>
    node.type === Fragment ? hasNodes(node.children) : node.type !== Comment && !(node.type === Text && String(node.children).trim() === ""),
  )
}
const hasSlot = (slot?: () => unknown) => Boolean(slot && hasNodes(slot()))
const list = inject(
  listKey,
  computed(() => ({ selectionMode: false })),
)
const selectionMode = computed(() => list.value.selectionMode)
const titleId = useId()
const interactive = computed(() => !disabled && (selectionMode.value || href !== undefined || onPress !== undefined))
const hasSwipeActions = computed(() => !selectionMode.value && ((leadingActions?.length ?? 0) > 0 || (trailingActions?.length ?? 0) > 0))
const kind = computed(() => (selectionMode.value ? "select" : href !== undefined && !disabled ? "link" : onPress !== undefined && href === undefined ? "button" : "static"))
const classes = computed(() => cn(listItemClassName, interactive.value && listItemInteractiveClassName, disabled && "cursor-not-allowed", className))

// The row's tag through h(), so a globally registered Button component never stands in for the button.
const Row: FunctionalComponent = (_, { slots: innerSlots, attrs }) => {
  const state = mergeProps(attrs, {
    "data-slot": "list-item",
    "data-selected": isSelected.value ? "" : undefined,
    "data-disabled": disabled ? "" : undefined,
    "aria-current": !selectionMode.value && isSelected.value ? "true" : undefined,
    class: classes.value,
  })
  if (kind.value === "select")
    return h("div", mergeProps(state, { onClick: () => !disabled && setSelected(!isSelected.value) }), innerSlots.default?.())
  if (kind.value === "link") return h("a", { ...state, href }, innerSlots.default?.())
  if (kind.value === "button") return h("button", mergeProps(state, { type: "button", disabled, onClick: onPress }), innerSlots.default?.())
  return h("div", { ...state, "aria-disabled": disabled || undefined }, innerSlots.default?.())
}
Row.inheritAttrs = false
const Swipe: FunctionalComponent = (_, { slots: innerSlots }) =>
  hasSwipeActions.value
    ? h(ListSwipeRow, { leadingActions, trailingActions, disabled }, () => innerSlots.default?.())
    : innerSlots.default?.()
</script>

<template>
  <Swipe>
    <Row v-bind="$attrs">
      <!-- The box reports its own press through v-model, so the row must not toggle a second time. -->
      <Checkbox
        v-if="selectionMode"
        :checked="isSelected"
        :disabled="disabled"
        :aria-labelledby="titleId"
        @update:checked="(checked) => setSelected(checked === true)"
        @click.stop
      />
      <span v-if="hasSlot(slots.leading)" data-slot="list-leading" :class="listLeadingClassName"><slot name="leading" /></span>
      <span data-slot="list-main" :class="listMainClassName">
        <span :id="titleId" data-slot="list-title" :class="listTitleClassName"><slot name="title">{{ title }}</slot></span>
        <span v-if="supporting !== undefined || hasSlot(slots.supporting)" data-slot="list-supporting" :class="listSupportingClassName"
          ><slot name="supporting">{{ supporting }}</slot></span
        >
      </span>
      <span v-if="trailing !== undefined || hasSlot(slots.trailing)" data-slot="list-trailing" :class="listTrailingClassName"><slot name="trailing">{{ trailing }}</slot></span>
      <IconChevronRight v-if="chevron && !selectionMode" data-slot="list-chevron" aria-hidden="true" :size="16" :class="listChevronClassName" />
    </Row>
  </Swipe>
</template>
