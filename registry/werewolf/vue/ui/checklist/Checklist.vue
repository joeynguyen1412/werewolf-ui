<script setup lang="ts">
import { Comment, Fragment, Text, computed, getCurrentInstance, ref, useId, type VNode } from "vue"
import { IconCircleCheckFilled, IconCircleDashed } from "@tabler/icons-vue"

import { cn } from "@/registry/werewolf/lib/utils"
import { MarkSwap } from "@/registry/werewolf/vue/lib/mark-swap"
import { Checkbox } from "@/registry/werewolf/vue/ui/checkbox"
import { Progress } from "@/registry/werewolf/vue/ui/progress"
import {
  checklistActionClassName,
  checklistControlClassName,
  checklistDescriptionClassName,
  checklistHeaderClassName,
  checklistIconClassName,
  checklistItemClassName,
  checklistItemDescriptionClassName,
  checklistLabelClassName,
  checklistListClassName,
  checklistMainClassName,
  checklistRootClassName,
  checklistTitleClassName,
  defaultChecklistLabels,
  defaultProgressText,
  type ChecklistItem,
  type ChecklistProps,
} from "."

const {
  title,
  description,
  items,
  value: valueProp,
  defaultValue,
  readOnly = false,
  showProgress = true,
  progressText,
  headingLevel = 3,
  labels,
  class: className,
} = defineProps<ChecklistProps>()
const emit = defineEmits<{ "update:value": [value: string[]] }>()
const slots = defineSlots<{
  title?(): unknown
  description?(): unknown
  /** A control that helps finish a task, such as a small Button or Link. Shown while the task is not done. */
  action?(props: { item: ChecklistItem }): unknown
}>()
const instance = getCurrentInstance()
const isControlled = () => {
  const raw = instance?.vnode.props
  return raw != null && "value" in raw
}
const inner = ref<readonly string[]>(defaultValue ?? [])

const titleId = useId()
const baseId = useId()
const done = computed(() => new Set((isControlled() ? valueProp : inner.value) ?? []))
const count = computed(() => items.filter((item) => done.value.has(item.id)).length)
const progressLabel = computed(() => (progressText ?? defaultProgressText)(count.value, items.length))
const words = computed(() => ({ ...defaultChecklistLabels, ...labels }))

function hasNodes(nodes: unknown): boolean {
  if (!Array.isArray(nodes)) return nodes != null
  return (nodes as VNode[]).some((node) =>
    node.type === Fragment ? hasNodes(node.children) : node.type !== Comment && !(node.type === Text && String(node.children).trim() === ""),
  )
}
const hasDescription = () => Boolean(description) || Boolean(slots.description && hasNodes(slots.description()))
// A task whose action slot renders nothing gets no action box, like a React item without action.
const hasAction = (item: ChecklistItem) => Boolean(slots.action && hasNodes(slots.action({ item })))

function toggle(id: string, checked: boolean) {
  // The value follows the item order, because it must read the same whatever order the tasks were ticked in.
  const next = items.map((item) => item.id).filter((itemId) => (itemId === id ? checked : done.value.has(itemId)))
  if (!isControlled()) inner.value = next
  emit("update:value", next)
}
</script>

<template>
  <section data-slot="checklist" :aria-labelledby="titleId" :class="cn(checklistRootClassName, className)">
    <div data-slot="checklist-header" :class="checklistHeaderClassName">
      <div class="flex flex-col gap-xs">
        <component :is="`h${headingLevel}`" :id="titleId" data-slot="checklist-title" :class="checklistTitleClassName">
          <slot name="title">{{ title }}</slot>
        </component>
        <p v-if="hasDescription()" data-slot="checklist-description" :class="checklistDescriptionClassName">
          <slot name="description">{{ description }}</slot>
        </p>
      </div>
      <Progress v-if="showProgress && items.length > 0" size="sm" :value="count" :max="items.length" :label="progressLabel" />
    </div>
    <ul data-slot="checklist-list" :class="checklistListClassName">
      <li
        v-for="item in items"
        :key="item.id"
        data-slot="checklist-item"
        :data-completed="done.has(item.id) || undefined"
        :class="checklistItemClassName"
      >
        <div :class="checklistMainClassName">
          <span
            data-slot="checklist-control"
            :data-completed="done.has(item.id) || undefined"
            :class="cn(checklistControlClassName, readOnly && checklistIconClassName)"
          >
            <MarkSwap v-if="readOnly" :mark="done.has(item.id) ? 'done' : 'open'">
              <IconCircleCheckFilled v-if="done.has(item.id)" :size="16" aria-hidden="true" />
              <IconCircleDashed v-else :size="16" aria-hidden="true" />
            </MarkSwap>
            <Checkbox
              v-else
              :id="`${baseId}_${item.id}`"
              :checked="done.has(item.id)"
              :disabled="item.disabled"
              :aria-describedby="item.description ? `${baseId}_${item.id}_description` : undefined"
              @update:checked="(checked) => toggle(item.id, checked === true)"
            />
          </span>
          <span class="flex min-w-0 flex-1 flex-col gap-2xs">
            <span v-if="readOnly" data-slot="checklist-label" :class="checklistLabelClassName"
              >{{ item.label }}<span class="sr-only">, {{ done.has(item.id) ? words.done : words.notDone }}</span></span
            >
            <label v-else :for="`${baseId}_${item.id}`" data-slot="checklist-label" :class="cn(checklistLabelClassName, 'cursor-pointer')">{{ item.label }}</label>
            <span
              v-if="item.description"
              :id="`${baseId}_${item.id}_description`"
              data-slot="checklist-item-description"
              :class="checklistItemDescriptionClassName"
              >{{ item.description }}</span
            >
          </span>
        </div>
        <span v-if="!done.has(item.id) && hasAction(item)" data-slot="checklist-action" :class="checklistActionClassName">
          <slot name="action" :item="item" />
        </span>
      </li>
    </ul>
  </section>
</template>
