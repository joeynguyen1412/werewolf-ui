<script setup lang="ts">
import { computed, h, onBeforeUnmount, ref, useId } from "vue"
import { IconAlertCircle, IconCheck, IconCopy, IconTextWrap } from "@tabler/icons-vue"

import { cn } from "@/registry/werewolf/lib/utils"
import { Button } from "@/registry/werewolf/vue/ui/button"
import {
  codeBlockActionsClassName,
  codeBlockCodeClassName,
  codeBlockContentClassName,
  codeBlockContentPaddingVariants,
  codeBlockFilenameClassName,
  codeBlockFloatingActionsClassName,
  codeBlockFloatingClearVariants,
  codeBlockHeaderVariants,
  codeBlockLanguageClassName,
  codeBlockLineNumberClassName,
  codeBlockLineTextClassName,
  codeBlockLineVariants,
  codeBlockStatusClassName,
  codeBlockVariants,
  defaultCodeBlockLabels,
  highlightCode,
  plainCodeLines,
  type CodeBlockProps,
} from "."

const {
  code,
  language,
  filename,
  showLanguage = true,
  variant = "default",
  size = "md",
  showLineNumbers = false,
  startLine = 1,
  highlightLines,
  defaultWrap = false,
  showWrapButton = false,
  showCopyButton = true,
  highlight = true,
  maxHeight,
  labels,
  class: className,
} = defineProps<CodeBlockProps>()
const emit = defineEmits<{ copy: [code: string] }>()
const innerWrap = ref(defaultWrap)
/** Long lines wrap instead of scrolling sideways, with v-model:wrap. */
const wrap = defineModel<boolean | undefined>("wrap", {
  // No boolean casting: an absent wrap is uncontrolled, not false.
  default: undefined,
  get: (value) => value ?? innerWrap.value,
  set: (value) => {
    innerWrap.value = Boolean(value)
    return value
  },
})

const words = computed(() => ({ ...defaultCodeBlockLabels, ...labels }))
// "copied" or "failed" for two seconds after a copy.
const copyState = ref<"idle" | "copied" | "failed">("idle")
const copied = computed(() => copyState.value === "copied")
const failed = computed(() => copyState.value === "failed")
let timer: ReturnType<typeof setTimeout> | undefined
onBeforeUnmount(() => clearTimeout(timer))
const captionId = useId()

const lines = computed(() => {
  // A trailing newline is not a line of its own.
  const text = code.endsWith("\n") ? code.slice(0, -1) : code
  const highlighter = typeof highlight === "function" ? highlight : highlight ? highlightCode : plainCodeLines
  return highlighter(text, language)
})
const marked = computed(() => new Set(highlightLines))
// The number column is as wide as the longest number, in ch, so every row lines up.
const numberWidth = computed(() => `${String(startLine + lines.value.length - 1).length}ch`)

async function copy() {
  let ok = true
  try {
    await navigator.clipboard.writeText(code)
  } catch {
    // Blocked clipboard (no permission, http, a sandboxed iframe): say so instead of failing quietly.
    ok = false
  }
  copyState.value = ok ? "copied" : "failed"
  if (ok) emit("copy", code)
  clearTimeout(timer)
  timer = setTimeout(() => (copyState.value = "idle"), 2000)
}

const languageLabel = computed(() => (showLanguage && language ? language : undefined))
const hasHeader = computed(() => Boolean(filename || languageLabel.value))
const buttonCount = computed(() => Number(showWrapButton) + Number(showCopyButton))

// All three copy marks stay mounted in one cell and cross-fade, so the old one leaves as the new one arrives instead of
// swapping in one frame (DESIGN.md 11, text and marks change in place).
const fade = "grid *:col-start-1 *:row-start-1 *:transition-opacity *:duration-fast *:ease-standard"
const Buttons = () => [
  showWrapButton &&
    h(
      Button,
      {
        "data-slot": "code-block-wrap",
        size: "sm",
        variant: "ghost",
        iconOnly: true,
        "aria-label": words.value.wrap,
        "aria-pressed": wrap.value,
        onClick: () => (wrap.value = !wrap.value),
        // The on state of Toggle.
        class: "aria-pressed:bg-accent-muted aria-pressed:text-text-on-muted aria-pressed:[&_svg]:text-icon-accent",
      },
      () => h(IconTextWrap, { size: 16, "aria-hidden": "true" }),
    ),
  showCopyButton &&
    h(
      Button,
      {
        "data-slot": "code-block-copy",
        "data-copied": copied.value || undefined,
        "data-copy-failed": failed.value || undefined,
        size: "sm",
        variant: "ghost",
        iconOnly: true,
        "aria-label": copied.value ? words.value.copied : failed.value ? words.value.copyFailed : words.value.copy,
        onClick: copy,
        class: "data-copied:[&_svg]:text-text-success data-copy-failed:[&_svg]:text-text-danger",
      },
      () =>
        h("span", { "aria-hidden": "true", class: fade }, [
          h(IconCopy, { size: 16, class: cn(copyState.value !== "idle" && "opacity-0") }),
          h(IconCheck, { size: 16, class: cn(!copied.value && "opacity-0") }),
          h(IconAlertCircle, { size: 16, class: cn(!failed.value && "opacity-0") }),
        ]),
    ),
]
</script>

<template>
  <figure data-slot="code-block" :data-variant="variant" :data-size="size" :data-wrap="wrap" :class="cn(codeBlockVariants({ variant, size }), 'm-0', className)">
    <figcaption v-if="hasHeader" data-slot="code-block-header" :class="codeBlockHeaderVariants({ size })">
      <span :id="captionId" class="flex min-w-0 items-baseline gap-sm">
        <span v-if="filename" data-slot="code-block-filename" :class="codeBlockFilenameClassName">{{ filename }}</span>
        <span v-if="languageLabel" data-slot="code-block-language" :class="codeBlockLanguageClassName">{{ languageLabel }}</span>
      </span>
      <span v-if="buttonCount > 0" data-slot="code-block-actions" :class="codeBlockActionsClassName"><Buttons /></span>
    </figcaption>
    <span v-else-if="buttonCount > 0" data-slot="code-block-actions" :class="codeBlockFloatingActionsClassName"><Buttons /></span>
    <!-- A scroller must be reachable by keyboard; once lines wrap there is nothing to scroll sideways. The header names
         the region, not the figure too, so the name is read once. -->
    <pre
      data-slot="code-block-content"
      :data-wrap="wrap"
      :tabindex="wrap && !maxHeight ? undefined : 0"
      role="region"
      :aria-labelledby="hasHeader ? captionId : undefined"
      :aria-label="hasHeader ? undefined : words.region"
      :class="
        cn(
          codeBlockContentClassName,
          codeBlockContentPaddingVariants({ size }),
          maxHeight && 'overflow-y-auto',
          !hasHeader && buttonCount > 0 && codeBlockFloatingClearVariants({ buttons: buttonCount as 1 | 2 }),
        )
      "
      :style="maxHeight ? { maxHeight } : undefined"
    ><code data-slot="code-block-code" :data-language="language" :class="codeBlockCodeClassName"><span
      v-for="(tokens, index) in lines"
      :key="index"
      data-slot="code-block-line"
      :data-highlighted="marked.has(startLine + index) || undefined"
      :class="codeBlockLineVariants({ size })"
    ><span
      v-if="showLineNumbers"
      data-slot="code-block-line-number"
      aria-hidden="true"
      :class="codeBlockLineNumberClassName"
      :style="{ minWidth: numberWidth }"
    >{{ startLine + index }}</span><span :class="codeBlockLineTextClassName"><template v-for="(token, i) in tokens" :key="i"><span
      v-if="token.className"
      :class="token.className"
    >{{ token.text }}</span><template v-else>{{ token.text }}</template></template><span
      v-if="marked.has(startLine + index)"
      class="sr-only"
    >{{ ` ${words.highlighted}` }}</span></span></span></code></pre>
    <span data-slot="code-block-status" role="status" :class="codeBlockStatusClassName">{{ copied ? words.copied : failed ? words.copyFailed : "" }}</span>
  </figure>
</template>
