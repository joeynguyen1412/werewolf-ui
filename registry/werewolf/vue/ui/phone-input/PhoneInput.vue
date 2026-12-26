<script setup lang="ts">
import { computed, getCurrentInstance, nextTick, onBeforeUnmount, ref, useAttrs, useId, watch } from "vue"
import { IconCheck, IconChevronDown, IconSearch } from "@tabler/icons-vue"

import { cn } from "@/registry/werewolf/lib/utils"
import { fieldControl, useAgentControl } from "@/registry/werewolf/vue/lib/agent-control"
import { Logo } from "@/registry/werewolf/vue/ui/logo"
import {
  DEFAULT_LABELS,
  formatSubmittedPhone,
  normalizeCountryList,
  phoneCountryContentClassName,
  phoneCountryEmptyClassName,
  phoneCountryIndicatorClassName,
  phoneCountryItemClassName,
  phoneCountryListClassName,
  phoneCountrySearchBoxClassName,
  phoneCountrySearchInputClassName,
  phoneCountryTriggerVariants,
  phoneInputClassName,
  phoneInputPaddingClassNames,
  phoneInputVariants,
  placePhoneContent,
  resolveCountry,
  type FlagCode,
  type PhoneCountryCode,
  type PhoneInputProps,
  type PhonePopupPlacement,
} from "."

// Attributes (an id, aria-describedby from a Field) go to the phone input, as React spreads them there.
defineOptions({ inheritAttrs: false })
const {
  size = "md",
  value = undefined,
  defaultValue = "",
  country = undefined,
  defaultCountry = "US",
  countries,
  placeholder,
  disabled = false,
  readOnly = false,
  invalid = false,
  required = false,
  name,
  labels,
  autocomplete = "tel-national",
  class: className,
} = defineProps<PhoneInputProps>()
const emit = defineEmits<{ "update:value": [value: string]; "update:country": [country: string] }>()
const attrs = useAttrs()

const mergedLabels = computed(() => ({ ...DEFAULT_LABELS, ...labels }))
const available = computed(() => normalizeCountryList(countries))

const instance = getCurrentInstance()
const isValueControlled = () => {
  const raw = instance?.vnode.props
  return raw != null && "value" in raw
}
const isCountryControlled = () => {
  const raw = instance?.vnode.props
  return raw != null && "country" in raw
}
const innerValue = ref(defaultValue)
const currentValue = computed(() => (isValueControlled() ? String(value ?? "") : innerValue.value))
function setValue(next: string) {
  if (!isValueControlled()) innerValue.value = next
  emit("update:value", next)
  nextTick(() => {
    if (input.value && input.value.value !== currentValue.value) input.value.value = currentValue.value
  })
}

const innerCountry = ref<PhoneCountryCode>(resolveCountry(defaultCountry, available.value).code)
const selected = computed(() => resolveCountry(isCountryControlled() ? (country ?? defaultCountry) : innerCountry.value, available.value))

const input = ref<HTMLInputElement>()
useAgentControl(() => fieldControl(() => input.value ?? null, { kind: "input" }))
const group = ref<HTMLDivElement>()
const trigger = ref<HTMLButtonElement>()
const popup = ref<HTMLDivElement>()
const search = ref<HTMLInputElement>()
const listboxId = useId()
const popupId = `${listboxId}_popup`
const idOf = (code: string) => `${listboxId}_${code}`

const open = ref(false)
const mounted = ref(false)
const query = ref("")
const highlighted = ref<string | null>(selected.value.code)
const placement = ref<PhonePopupPlacement | null>(null)
const portalTarget = ref<string | HTMLElement>("body")
// In a Dialog, Sheet or AlertDialog the list is in the browser's top layer, so the layer's edges do not clip it.
const inTopLayer = ref(false)

// What a search is matched on: no letter case and no Latin accents, and đ as d. Marks of other scripts still count.
const fold = (text: string) => text.toLowerCase().normalize("NFD").replace(/(\p{sc=Latn})[\u0300-\u036f]+/gu, "$1").replace(/đ/g, "d").normalize()
const matches = (trimmed: string) => {
  const normalizedDial = trimmed.replace(/^\+/, "")
  return (item: { name: string; code: string; dialCode: string }) =>
    fold(item.name).includes(trimmed) ||
    item.code.toLowerCase().includes(trimmed) ||
    item.dialCode.includes(trimmed) ||
    (normalizedDial.length > 0 && item.dialCode.slice(1).includes(normalizedDial))
}
const filtered = computed(() => {
  const trimmed = fold(query.value.trim())
  return trimmed ? available.value.filter(matches(trimmed)) : available.value
})
const activeDescendant = computed(() =>
  highlighted.value !== null && filtered.value.some((item) => item.code === highlighted.value) ? idOf(highlighted.value) : undefined,
)

const isInvalid = computed(() => invalid || attrs["aria-invalid"] === true || attrs["aria-invalid"] === "true")
const submittedValue = computed(() => formatSubmittedPhone(selected.value.dialCode, currentValue.value))
const iconSize = computed(() => (size === "xl" ? 20 : 16))
const inputAttrs = computed(() => {
  const { "aria-invalid": _invalid, ...rest } = attrs
  return rest
})

// Places the list under the field, or over it when there is more room there, before paint and again when the page
// scrolls, the window resizes or the list changes size.
let stopPlacement: (() => void) | undefined
function startPlacement() {
  stopPlacement?.()
  const update = () => {
    const node = popup.value
    const anchor = group.value
    if (!node || !anchor) return
    const rtl = getComputedStyle(anchor).direction === "rtl"
    const placed = placePhoneContent(anchor.getBoundingClientRect(), node.offsetWidth, node.offsetHeight, rtl)
    // A modal ancestor with backdrop-filter or transform becomes the containing block for fixed positioning; subtract its origin.
    const currentRect = node.getBoundingClientRect()
    // The list may still be scaling in. Its centre and the edge it grows from stay put; its other edges do not.
    const left = currentRect.left + (currentRect.width - node.offsetWidth) / 2
    const top = node.dataset.side === "top" ? currentRect.bottom - node.offsetHeight : currentRect.top
    const offsetX = left - (Number.parseFloat(node.style.left) || 0)
    const offsetY = top - (Number.parseFloat(node.style.top) || 0)
    placement.value = { ...placed, x: placed.x - offsetX, y: placed.y - offsetY }
  }
  update()
  let frame = 0
  const schedule = () => {
    cancelAnimationFrame(frame)
    frame = requestAnimationFrame(update)
  }
  window.addEventListener("resize", schedule)
  window.addEventListener("scroll", schedule, true)
  const viewport = window.visualViewport
  viewport?.addEventListener("resize", schedule)
  viewport?.addEventListener("scroll", schedule)
  const observer = typeof ResizeObserver === "function" ? new ResizeObserver(schedule) : null
  if (popup.value) observer?.observe(popup.value)
  if (group.value) observer?.observe(group.value)
  stopPlacement = () => {
    cancelAnimationFrame(frame)
    window.removeEventListener("resize", schedule)
    window.removeEventListener("scroll", schedule, true)
    viewport?.removeEventListener("resize", schedule)
    viewport?.removeEventListener("scroll", schedule)
    observer?.disconnect()
    stopPlacement = undefined
  }
}

// Escape and presses outside the trigger and the list close it; focus stays where the press put it.
function onDocumentPointerDown(event: PointerEvent) {
  const target = event.target
  if (!(target instanceof Node)) return
  if (trigger.value?.contains(target) || popup.value?.contains(target)) return
  open.value = false
}
function onDocumentKeyDown(event: KeyboardEvent) {
  if (event.key !== "Escape" || event.defaultPrevented) return
  event.preventDefault()
  event.stopPropagation()
  // An input method's Escape ends its composition and nothing else.
  if (event.isComposing || event.keyCode === 229) return
  open.value = false
  trigger.value?.focus()
}

watch(open, async (next) => {
  if (next) {
    // Mounting inside an enclosing modal dialog keeps focus inside its trap and clicks inside its dismiss layer.
    portalTarget.value = group.value?.closest<HTMLElement>('[role="dialog"], [role="alertdialog"]') ?? "body"
    inTopLayer.value = portalTarget.value !== "body" && typeof HTMLElement.prototype.showPopover === "function"
    const drawn = mounted.value
    mounted.value = true
    query.value = ""
    highlighted.value = selected.value.code
    document.addEventListener("pointerdown", onDocumentPointerDown)
    document.addEventListener("keydown", onDocumentKeyDown, true)
    await nextTick()
    if (!open.value) return
    if (!drawn && inTopLayer.value) popup.value?.showPopover()
    startPlacement()
    search.value?.focus()
    return
  }
  document.removeEventListener("pointerdown", onDocumentPointerDown)
  document.removeEventListener("keydown", onDocumentKeyDown, true)
  // The list stays until its exit animation ends, so data-[state=closed]:animate-exit-scale can play.
  await nextTick()
  const node = popup.value
  const animation = node ? getComputedStyle(node).animationName : ""
  const finish = () => {
    if (open.value) return
    mounted.value = false
    stopPlacement?.()
    placement.value = null
  }
  if (!node || !animation || animation === "none") return finish()
  const done = (event: AnimationEvent) => {
    if (event.target !== node) return
    node.removeEventListener("animationend", done)
    node.removeEventListener("animationcancel", done)
    finish()
  }
  node.addEventListener("animationend", done)
  node.addEventListener("animationcancel", done)
})

onBeforeUnmount(() => {
  stopPlacement?.()
  document.removeEventListener("pointerdown", onDocumentPointerDown)
  document.removeEventListener("keydown", onDocumentKeyDown, true)
})

function selectCountry(code: PhoneCountryCode) {
  const changed = code !== selected.value.code
  if (!isCountryControlled()) innerCountry.value = code
  if (changed) emit("update:country", code)
  open.value = false
  input.value?.focus()
}

function focusInput(event: PointerEvent) {
  const field = input.value
  const target = event.target as HTMLElement
  if (!field || field.disabled || target === field || target.closest("button, a, select, textarea")) return
  event.preventDefault()
  field.focus()
}

function onTriggerClick(event: MouseEvent) {
  if (disabled || readOnly) {
    event.preventDefault()
    return
  }
  open.value = !open.value
}

function onTriggerKeyDown(event: KeyboardEvent) {
  if (disabled || readOnly) return
  if (event.key === "ArrowDown" && !open.value) {
    event.preventDefault()
    open.value = true
  }
}

function highlight(code: string) {
  highlighted.value = code
  document.getElementById(idOf(code))?.scrollIntoView({ block: "nearest" })
}

function onSearchInput(event: Event) {
  const next = (event.target as HTMLInputElement).value
  query.value = next
  const trimmed = fold(next.trim())
  highlighted.value = trimmed ? (available.value.find(matches(trimmed))?.code ?? null) : selected.value.code
}

function onSearchKeyDown(event: KeyboardEvent) {
  if (event.key === "ArrowDown" || event.key === "ArrowUp") {
    event.preventDefault()
    const list = filtered.value
    const current = list.findIndex((item) => item.code === highlighted.value)
    const step = event.key === "ArrowDown" ? 1 : -1
    const next = current === -1 ? (step === 1 ? 0 : list.length - 1) : Math.min(Math.max(current + step, 0), list.length - 1)
    if (list[next]) highlight(list[next].code)
    return
  }
  if (event.key === "Enter") {
    const target = filtered.value.find((item) => item.code === highlighted.value) ?? filtered.value[0]
    if (target) {
      event.preventDefault()
      selectCountry(target.code)
    }
  } else if (event.key === "Tab") {
    open.value = false
  }
}
</script>

<template>
  <div
    data-slot="phone-input"
    :data-size="size"
    :data-disabled="disabled ? '' : undefined"
    :data-read-only="readOnly ? '' : undefined"
    :class="cn('relative w-full min-w-0', className)"
  >
    <div ref="group" data-slot="phone-input-group" :data-size="size" :class="phoneInputVariants({ size })" @pointerdown="focusInput">
      <button
        ref="trigger"
        type="button"
        data-slot="phone-input-country"
        :data-size="size"
        :aria-expanded="open"
        :aria-controls="popupId"
        aria-haspopup="listbox"
        :data-state="open ? 'open' : 'closed'"
        :disabled="disabled"
        :aria-disabled="readOnly || undefined"
        :aria-label="`${mergedLabels.countrySelect}, ${selected.name} (${selected.dialCode})`"
        :class="phoneCountryTriggerVariants({ size })"
        @click="onTriggerClick"
        @keydown="onTriggerKeyDown"
      >
        <Logo :country="selected.code.toLowerCase() as FlagCode" :size="size === 'xl' ? 'md' : 'sm'" />
        <span data-slot="phone-input-dial-code">{{ selected.dialCode }}</span>
        <span data-slot="phone-input-chevron" aria-hidden="true" class="inline-flex shrink-0 items-center text-icon-secondary">
          <IconChevronDown :size="iconSize" />
        </span>
      </button>
      <input
        v-bind="inputAttrs"
        ref="input"
        data-slot="phone-input-input"
        :data-size="size"
        type="tel"
        inputmode="tel"
        :autocomplete="autocomplete"
        :value="currentValue"
        :placeholder="placeholder"
        :disabled="disabled"
        :readonly="readOnly"
        :required="required"
        :aria-invalid="isInvalid || undefined"
        :class="cn(phoneInputClassName, phoneInputPaddingClassNames[size])"
        @input="setValue(($event.target as HTMLInputElement).value)"
      />
      <input v-if="name" type="hidden" :name="name" :value="submittedValue" :disabled="disabled" />
    </div>
    <Teleport v-if="mounted" :to="portalTarget">
      <div
        :id="popupId"
        ref="popup"
        role="presentation"
        data-slot="phone-input-content"
        :data-state="open ? 'open' : 'closed'"
        :data-side="placement?.side ?? 'bottom'"
        :class="phoneCountryContentClassName"
        :popover="inTopLayer ? 'manual' : undefined"
        :style="{ ...(inTopLayer && { margin: 0, right: 'auto', bottom: 'auto', overflow: 'visible' }), position: 'fixed', left: `${placement?.x ?? 0}px`, top: `${placement?.y ?? 0}px`, maxHeight: placement ? `${placement.maxHeight}px` : undefined, pointerEvents: 'auto' }"
      >
        <div data-slot="phone-input-search" :class="phoneCountrySearchBoxClassName">
          <IconSearch :size="16" aria-hidden="true" class="shrink-0 text-icon-secondary" />
          <input
            ref="search"
            type="text"
            role="combobox"
            data-slot="phone-input-search-input"
            aria-autocomplete="list"
            :aria-expanded="open"
            :aria-controls="listboxId"
            :aria-activedescendant="activeDescendant"
            :aria-label="mergedLabels.searchPlaceholder"
            :placeholder="mergedLabels.searchPlaceholder"
            :value="query"
            :class="phoneCountrySearchInputClassName"
            @input="onSearchInput"
            @keydown="onSearchKeyDown"
          />
        </div>
        <ul :id="listboxId" role="listbox" :aria-label="mergedLabels.countrySelect" :class="phoneCountryListClassName">
          <!-- Keeps focus in the search input while an option is pressed, so the press does not close the list first. -->
          <li
            v-for="item in filtered"
            :id="idOf(item.code)"
            :key="item.code"
            role="option"
            :aria-selected="item.code === selected.code"
            :data-highlighted="item.code === highlighted ? '' : undefined"
            data-slot="phone-input-option"
            :class="phoneCountryItemClassName"
            @mousedown.prevent
            @pointermove="highlighted = item.code"
            @click="selectCountry(item.code)"
          >
            <Logo :country="item.code.toLowerCase() as FlagCode" size="sm" />
            <span class="min-w-0 flex-1 truncate">{{ item.name }}</span>
            <span class="shrink-0 text-text-secondary tabular-nums">{{ item.dialCode }}</span>
            <span v-if="item.code === selected.code" data-slot="phone-input-indicator" :class="phoneCountryIndicatorClassName">
              <IconCheck :size="16" aria-hidden="true" />
            </span>
          </li>
        </ul>
        <p v-if="filtered.length === 0" data-slot="phone-input-empty" role="status" :class="phoneCountryEmptyClassName">
          {{ mergedLabels.emptyText }}
        </p>
      </div>
    </Teleport>
  </div>
</template>
