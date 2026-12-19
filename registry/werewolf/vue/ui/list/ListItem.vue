<script setup lang="ts">
import { computed, h, inject, useId, type FunctionalComponent } from "vue"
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
  disabled = false,
  chevron = false,
  leadingActions,
  trailingActions,
  class: className,
} = defineProps<ListItemProps>()
defineOptions({ inheritAttrs: false })
const slots = defineSlots<{ leading?(): unknown; title?(): unknown; supporting?(): unknown; trailing?(): unknown }>()
/** In selection mode the checkbox is on, with v-model:selected. Otherwise the row is the current one. */
const selected = defineModel<boolean>("selected", { default: false })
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
const Row: FunctionalComponent = (_, { slots: inner, attrs }) => {
  const state = {
    ...attrs,
    "data-slot": "list-item",
    "data-selected": selected.value ? "" : undefined,
    "data-disabled": disabled ? "" : undefined,
    "aria-current": !selectionMode.value && selected.value ? "true" : undefined,
    class: classes.value,
  }
  if (kind.value === "select")
    return h("div", { ...state, onClick: () => !disabled && (selected.value = !selected.value) }, inner.default?.())
  if (kind.value === "link") return h("a", { ...state, href }, inner.default?.())
  if (kind.value === "button") return h("button", { ...state, type: "button", disabled, onClick: onPress }, inner.default?.())
  return h("div", { ...state, "aria-disabled": disabled || undefined }, inner.default?.())
}
Row.inheritAttrs = false
const Swipe: FunctionalComponent = (_, { slots: inner }) =>
  hasSwipeActions.value
    ? h(ListSwipeRow, { leadingActions, trailingActions, disabled }, () => inner.default?.())
    : inner.default?.()
</script>

<template>
  <Swipe>
    <Row v-bind="$attrs">
      <!-- The box reports its own press through v-model, so the row must not toggle a second time. -->
      <Checkbox
        v-if="selectionMode"
        :checked="selected"
        :disabled="disabled"
        :aria-labelledby="titleId"
        @update:checked="(checked) => (selected = checked === true)"
        @click.stop
      />
      <span v-if="slots.leading" data-slot="list-leading" :class="listLeadingClassName"><slot name="leading" /></span>
      <span data-slot="list-main" :class="listMainClassName">
        <span :id="titleId" data-slot="list-title" :class="listTitleClassName"><slot name="title">{{ title }}</slot></span>
        <span v-if="supporting !== undefined || slots.supporting" data-slot="list-supporting" :class="listSupportingClassName"
          ><slot name="supporting">{{ supporting }}</slot></span
        >
      </span>
      <span v-if="trailing !== undefined || slots.trailing" data-slot="list-trailing" :class="listTrailingClassName"><slot name="trailing">{{ trailing }}</slot></span>
      <IconChevronRight v-if="chevron && !selectionMode" data-slot="list-chevron" aria-hidden="true" :size="16" :class="listChevronClassName" />
    </Row>
  </Swipe>
</template>
