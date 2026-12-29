<script setup lang="ts">
import { computed, nextTick, onMounted, ref, useId, type Component } from "vue"
import {
  IconApple,
  IconBallFootball,
  IconBulb,
  IconClock,
  IconHandStop,
  IconHeart,
  IconMoodSmile,
  IconPaw,
  IconPlane,
  IconSearch,
} from "@tabler/icons-vue"

import { cn } from "@/registry/werewolf/lib/utils"
import { EMOJI_CATEGORIES, type Emoji } from "@/registry/werewolf/lib/emoji-data"
import { Input } from "@/registry/werewolf/vue/ui/input"
import {
  defaultEmojiPickerLabels,
  emojiMatches,
  emojiPickerCategoryClassName,
  emojiPickerEmptyClassName,
  emojiPickerGridClassName,
  emojiPickerHeadingClassName,
  emojiPickerItemClassName,
  emojiPickerNavClassName,
  emojiPickerPreviewClassName,
  emojiPickerRootClassName,
  emojiPickerSectionClassName,
  emojiPickerViewportClassName,
  moveEmojiGridIndex,
  normalizeEmojiQuery,
  type EmojiPickerProps,
} from "."

const { frequent, categories = EMOJI_CATEGORIES, columns = 8, showPreview = true, autofocus = false, labels, class: className } = defineProps<EmojiPickerProps>()
const emit = defineEmits<{ emojiSelect: [emoji: string] }>()

const CATEGORY_ICONS: Record<string, Component> = {
  frequent: IconClock,
  smileys: IconMoodSmile,
  people: IconHandStop,
  animals: IconPaw,
  food: IconApple,
  activities: IconBallFootball,
  travel: IconPlane,
  objects: IconBulb,
  symbols: IconHeart,
}

const words = computed(() => ({ ...defaultEmojiPickerLabels, ...labels }))
const baseId = useId()
const query = ref("")
const active = ref(0)
const preview = ref<Emoji | null>(null)
const currentCategory = ref<string | null>(null)
const viewport = ref<HTMLElement | null>(null)
const root = ref<HTMLElement | null>(null)
const sectionElements = new Map<string, HTMLElement>()

const byChar = computed(() => {
  const map = new Map<string, Emoji>()
  for (const category of categories) for (const emoji of category.emojis) map.set(emoji.emoji, emoji)
  return map
})
const sections = computed(() => {
  const q = normalizeEmojiQuery(query.value)
  if (q) return [{ id: "results", label: words.value.results, emojis: categories.flatMap((category) => category.emojis.filter((emoji) => emojiMatches(emoji, q))) }]
  const recent = (frequent ?? []).map((char) => byChar.value.get(char) ?? { emoji: char, name: char })
  return [
    ...(recent.length ? [{ id: "frequent", label: words.value.frequent, emojis: recent }] : []),
    ...categories.map((category) => ({ id: category.id, label: category.label, emojis: category.emojis })),
  ]
})
const flat = computed(() => sections.value.flatMap((section) => section.emojis))
const activeIndex = computed(() => Math.min(active.value, Math.max(flat.value.length - 1, 0)))
const shownCategory = computed(() => currentCategory.value ?? sections.value[0]?.id)
// Each emoji's place in the whole grid, section by section.
const offsets = computed(() => {
  let start = 0
  return sections.value.map((section) => {
    const at = start
    start += section.emojis.length
    return at
  })
})

const search = () => root.value?.querySelector<HTMLInputElement>('input[type="search"]') ?? null
const itemAt = (index: number) =>
  [...(root.value?.querySelectorAll<HTMLButtonElement>('[data-slot="emoji-picker-item"]') ?? [])].find((item) => item.dataset.index === String(index)) ?? null

onMounted(() => {
  if (autofocus) search()?.focus({ preventScroll: true })
})

async function focusItem(index: number) {
  const next = Math.max(0, Math.min(flat.value.length - 1, index))
  active.value = next
  await nextTick()
  const item = itemAt(next)
  item?.focus()
  item?.scrollIntoView?.({ block: "nearest" })
}

// The position of an emoji within its own section, so up and down keep the column inside a section.
function place(index: number) {
  let start = 0
  for (const section of sections.value) {
    if (index < start + section.emojis.length) return { start, length: section.emojis.length, offset: index - start }
    start += section.emojis.length
  }
  return { start: 0, length: 0, offset: 0 }
}

function onGridKeydown(event: KeyboardEvent) {
  const target = event.target as HTMLElement
  if (target.dataset.index === undefined) return
  const index = Number(target.dataset.index)
  const { start, length, offset } = place(index)
  const column = offset % columns
  let next: number | null
  if (event.key === "ArrowDown" || event.key === "ArrowUp") {
    const within = moveEmojiGridIndex(offset, length, columns, event.key)
    if (within !== null && within !== offset) next = start + within
    else if (event.key === "ArrowDown") next = Math.min(start + length + column, flat.value.length - 1)
    else if (start === 0) {
      event.preventDefault()
      search()?.focus()
      return
    } else {
      const previous = place(start - 1)
      const lastRow = Math.floor((previous.length - 1) / columns) * columns
      next = previous.start + Math.min(lastRow + column, previous.length - 1)
    }
  } else next = moveEmojiGridIndex(index, flat.value.length, columns, event.key)
  if (next === null) return
  event.preventDefault()
  if (next >= 0 && next < flat.value.length) focusItem(next)
}

function onSearchKeydown(event: KeyboardEvent) {
  if (event.isComposing || event.keyCode === 229) return
  if (event.key === "ArrowDown" && flat.value.length > 0) {
    event.preventDefault()
    focusItem(0)
  } else if (event.key === "Enter" && query.value && flat.value.length > 0) {
    event.preventDefault()
    emit("emojiSelect", flat.value[0].emoji)
  }
}

function onQuery(next: string) {
  query.value = next
  active.value = 0
  if (viewport.value) viewport.value.scrollTop = 0
}

// The category button of the section at the top of the scroll area shows as current.
function onScroll() {
  if (!viewport.value || query.value) return
  const top = viewport.value.getBoundingClientRect().top
  let current = sections.value[0]?.id ?? null
  for (const [id, element] of sectionElements) if (element.getBoundingClientRect().top - top <= 8) current = id
  currentCategory.value = current
}

function goToCategory(id: string) {
  query.value = ""
  currentCategory.value = id
  // After the search clears, the sections are back; scroll on the next frame.
  requestAnimationFrame(() => {
    const section = sectionElements.get(id)
    if (section && viewport.value) viewport.value.scrollTop = section.offsetTop - viewport.value.offsetTop
  })
}

const setSection = (id: string) => (element: unknown) => {
  if (element instanceof HTMLElement) sectionElements.set(id, element)
  else sectionElements.delete(id)
}
</script>

<template>
  <div ref="root" data-slot="emoji-picker" role="group" :aria-label="words.picker" :class="cn(emojiPickerRootClassName, className)">
    <Input
      size="sm"
      type="search"
      :aria-label="words.search"
      :placeholder="words.searchPlaceholder"
      :value="query"
      @update:value="onQuery"
      @keydown="onSearchKeydown"
    >
      <template #leading-icon><IconSearch :size="16" aria-hidden="true" /></template>
    </Input>
    <div v-if="!query" data-slot="emoji-picker-nav" role="group" :aria-label="words.categories" :class="emojiPickerNavClassName">
      <button
        v-for="section in sections"
        :key="section.id"
        type="button"
        data-slot="emoji-picker-category"
        :data-current="section.id === shownCategory || undefined"
        :aria-label="section.label"
        :aria-current="section.id === shownCategory || undefined"
        :class="emojiPickerCategoryClassName"
        @click="goToCategory(section.id)"
      >
        <component :is="CATEGORY_ICONS[section.id] ?? IconMoodSmile" :size="16" aria-hidden="true" />
      </button>
    </div>
    <div ref="viewport" data-slot="emoji-picker-viewport" :class="emojiPickerViewportClassName" @scroll="onScroll" @keydown="onGridKeydown">
      <p v-if="flat.length === 0" data-slot="emoji-picker-empty" role="status" :class="emojiPickerEmptyClassName">{{ words.empty }}</p>
      <template v-for="(section, s) in sections" v-else :key="section.id">
        <section
          v-if="section.emojis.length > 0"
          :ref="setSection(section.id)"
          data-slot="emoji-picker-section"
          :data-section="section.id"
          :aria-labelledby="`${baseId}_${section.id}`"
          :class="emojiPickerSectionClassName"
        >
          <h3 :id="`${baseId}_${section.id}`" data-slot="emoji-picker-heading" :class="emojiPickerHeadingClassName">{{ section.label }}</h3>
          <div data-slot="emoji-picker-grid" :class="emojiPickerGridClassName" :style="{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }">
            <button
              v-for="(emoji, e) in section.emojis"
              :key="section.id + emoji.emoji"
              type="button"
              data-slot="emoji-picker-item"
              :data-index="offsets[s] + e"
              :aria-label="emoji.name"
              :tabindex="offsets[s] + e === activeIndex ? 0 : -1"
              :class="emojiPickerItemClassName"
              @click="emit('emojiSelect', emoji.emoji)"
              @focus="
                active = offsets[s] + e;
                preview = emoji
              "
              @pointerenter="preview = emoji"
            >
              {{ emoji.emoji }}
            </button>
          </div>
        </section>
      </template>
    </div>
    <!-- Drawn only: every emoji button already says its name. -->
    <div v-if="showPreview" data-slot="emoji-picker-preview" aria-hidden="true" :class="emojiPickerPreviewClassName">
      <template v-if="preview"><span class="text-xl leading-none">{{ preview.emoji }}</span><span class="truncate">{{ preview.name }}</span></template>
    </div>
  </div>
</template>
