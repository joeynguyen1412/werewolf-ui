<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, shallowRef, useId, watch, type CSSProperties } from "vue"
import { Editor, EditorContent } from "@tiptap/vue-3"
import StarterKit from "@tiptap/starter-kit"
import { IconCheck, IconLinkOff, IconX } from "@tabler/icons-vue"

import { cn } from "@/registry/werewolf/lib/utils"
import { Input, InputGroup, InputGroupButton } from "@/registry/werewolf/vue/ui/input"
import { Toggle, toggleVariants } from "@/registry/werewolf/vue/ui/toggle"
import { Toolbar, ToolbarSeparator } from "@/registry/werewolf/vue/ui/toolbar"
import { Tooltip, TooltipGroup } from "@/registry/werewolf/vue/ui/tooltip"
import {
  ANNOUNCE_DELAY_MS,
  DEFAULT_LABELS,
  SYNC,
  TOOLS,
  announceFrom,
  defaultCountLabel,
  htmlOf,
  isMac,
  maxLengthExtension,
  normalizeHref,
  replaceDocument,
  richTextContentClassName,
  richTextCountClassName,
  richTextDefaultToolbar,
  richTextEditorClassName,
  richTextLinkRowClassName,
  richTextPlaceholderClassName,
  richTextSeparatorClassName,
  richTextToolClassName,
  richTextToolbarClassName,
  shortcut,
  shortcutsExtension,
  toolGroups,
  type EditorActions,
  type RichTextEditorProps,
  type RichTextTool,
} from "."

const props = withDefaults(defineProps<RichTextEditorProps>(), {
  toolbar: () => richTextDefaultToolbar,
  rows: 4,
  disabled: false,
  readOnly: false,
  invalid: false,
  required: false,
  autofocus: false,
  showCount: false,
  // Wrapped, because "." imports this file: read here, the function would not exist yet when the module loads.
  countLabel: (remaining: number) => defaultCountLabel(remaining),
})
/** The document as HTML on every edit. An empty document gives "", not an empty paragraph. */
const emit = defineEmits<{ "update:value": [html: string] }>()

const generatedId = useId()
const id = computed(() => props.id ?? `rich_text_${generatedId.replace(/[^a-zA-Z0-9_]/g, "")}`)
const toolbarId = computed(() => `${id.value}_toolbar`)
const countId = computed(() => `${id.value}_count`)
const labels = computed(() => ({ ...DEFAULT_LABELS, ...props.labels }))
const isInvalid = computed(() => props.invalid || props.ariaInvalid === true || props.ariaInvalid === "true")
const editable = computed(() => !props.disabled && !props.readOnly)

const groups = computed(() => (props.toolbar === false ? [] : toolGroups(props.toolbar)))
const tools = computed(() => groups.value.flat())
const has = (tool: RichTextTool) => props.toolbar === false || tools.value.includes(tool)
// The formats the schema allows. The editor is built again only when this list changes.
const formats = computed(() =>
  ["bold", "italic", "underline", "strike", "code", "bulletList", "orderedList", "blockquote", "codeBlock", "link"].filter((f) => has(f as RichTextTool)),
)
const levels = computed(() => ([1, 2, 3] as const).filter((l) => has(`heading${l}` as RichTextTool)))
const schemaKey = computed(() => `${formats.value.join(",")}|${levels.value.join(",")}`)

const actions: EditorActions = {}
let lastEmitted: string | undefined
const html = ref(props.value ?? props.defaultValue ?? "")
const editor = shallowRef<Editor>()
// Bumped on every transaction, so what the toolbar shows follows the document at once.
const revision = ref(0)

function build() {
  const kept = lastEmitted ?? props.value ?? props.defaultValue ?? ""
  editor.value?.destroy()
  const list = formats.value
  const on = (format: string) => (list.includes(format) ? {} : false)
  const created = new Editor({
    editable: editable.value,
    autofocus: props.autofocus ? "end" : false,
    // A toolbar change builds the editor again; it keeps what was typed.
    content: kept,
    editorProps: { attributes: attributes.value },
    extensions: [
      StarterKit.configure({
        bold: on("bold"),
        italic: on("italic"),
        underline: on("underline"),
        strike: on("strike"),
        code: on("code"),
        bulletList: on("bulletList"),
        orderedList: on("orderedList"),
        listItem: list.includes("bulletList") || list.includes("orderedList") ? {} : false,
        listKeymap: list.includes("bulletList") || list.includes("orderedList") ? {} : false,
        blockquote: on("blockquote"),
        codeBlock: on("codeBlock"),
        heading: levels.value.length ? { levels: [...levels.value] } : false,
        horizontalRule: false,
        link: list.includes("link")
          ? { openOnClick: false, autolink: true, defaultProtocol: "https", HTMLAttributes: { rel: "noopener noreferrer nofollow", target: null } }
          : false,
      }),
      maxLengthExtension(() => props.maxlength),
      shortcutsExtension(actions),
    ],
    onTransaction: () => {
      revision.value++
    },
    onUpdate: ({ editor: current }) => {
      const next = htmlOf(current)
      emit("update:value", next)
      if (props.value === undefined) {
        lastEmitted = next
        html.value = next
        return
      }
      nextTick(() => {
        const synced = props.value ?? ""
        if (synced === htmlOf(current)) {
          lastEmitted = synced
          html.value = synced
          return
        }
        current
          .chain()
          .command(({ tr }) => {
            tr.setMeta(SYNC, true).setMeta("addToHistory", false)
            return true
          })
          .setContent(synced, { emitUpdate: false })
          .run()
        lastEmitted = synced
        html.value = synced
      })
    },
  })
  editor.value = created
}

// Built after mount, because server markup and the first client render must agree.
onMounted(build)
watch(schemaKey, () => {
  if (editor.value) build()
})
onBeforeUnmount(() => {
  editor.value?.destroy()
  clearTimeout(announceTimer)
})

const state = computed(() => {
  revision.value
  const current = editor.value
  if (!current) return null
  const active: Partial<Record<RichTextTool, boolean>> = {}
  const enabled: Partial<Record<RichTextTool, boolean>> = {}
  for (const tool of tools.value) {
    const def = TOOLS[tool]
    active[tool] = def.active?.(current) ?? false
    enabled[tool] = def.can ? def.can(current) : true
  }
  return { active, enabled, empty: current.isEmpty, length: current.state.doc.textContent.length }
})

// A value bound with v-model:value that changed outside the editor replaces the document, without emitting it back.
watch(
  () => props.value,
  (value) => {
    const current = editor.value
    if (!current || value === undefined || value === lastEmitted || value === htmlOf(current)) return
    replaceDocument(current, value)
    lastEmitted = value
    html.value = value
  },
)

watch(editable, (value) => {
  if (!value) linkOpen.value = false
  if (editor.value && editor.value.isEditable !== value) editor.value.setEditable(value, false)
})

const labelIds = ref<string>()

// The editable element carries the textbox role and every name and description, so it reads as one field.
const attributes = computed(() => {
  const described = [props.ariaDescribedby, props.showCount ? countId.value : undefined].filter(Boolean).join(" ")
  const attrs: Record<string, string | undefined> = {
    id: id.value,
    role: "textbox",
    "aria-multiline": "true",
    "data-slot": "rich-text-editor-content",
    class: cn(richTextContentClassName, props.contentClass),
    "aria-label": props.ariaLabel,
    "aria-labelledby": props.ariaLabelledby ?? labelIds.value,
    "aria-describedby": described || undefined,
    "aria-invalid": isInvalid.value ? "true" : undefined,
    "aria-required": props.required ? "true" : undefined,
    "aria-readonly": props.readOnly ? "true" : undefined,
    "aria-disabled": props.disabled ? "true" : undefined,
    "aria-placeholder": props.placeholder,
    "aria-controls": groups.value.length && editable.value ? toolbarId.value : undefined,
  }
  for (const key of Object.keys(attrs)) if (attrs[key] === undefined) delete attrs[key]
  return attrs as Record<string, string>
})
watch(attributes, (value) => {
  const current = editor.value
  if (current && !current.isDestroyed) current.setOptions({ editorProps: { ...current.options.editorProps, attributes: value } })
})

// A <label for> does not name or focus an editable div on its own. Without an aria name, the labels that point at
// the id name the field, and a press on them focuses it, as with a native control (FieldLabel inside a Field).
let unbindLabels: (() => void) | undefined
watch(
  [editor, id, () => props.ariaLabel, () => props.ariaLabelledby],
  () => {
    unbindLabels?.()
    unbindLabels = undefined
    const current = editor.value
    if (!current || props.ariaLabel || props.ariaLabelledby || typeof document === "undefined") return
    const found = [...document.querySelectorAll("label")].filter((label) => label.htmlFor === id.value)
    if (!found.length) return
    labelIds.value = found.map((label, i) => (label.id ||= `${id.value}_label${i || ""}`)).join(" ")
    const focus = () => current.commands.focus()
    found.forEach((label) => label.addEventListener("click", focus))
    unbindLabels = () => found.forEach((label) => label.removeEventListener("click", focus))
  },
  { flush: "post" },
)
onBeforeUnmount(() => unbindLabels?.())

// Toolbar: one tab stop over the enabled tools, the arrow keys, Home and End move between them (Toolbar's composite
// focus). Escape goes back to the text.
const isToolEnabled = (tool: RichTextTool) => editable.value && !!editor.value && (state.value?.enabled[tool] ?? TOOLS[tool].can === undefined)
const toolButtons = () =>
  [...(document.getElementById(toolbarId.value)?.querySelectorAll<HTMLButtonElement>('[data-slot="rich-text-editor-tool"]') ?? [])].filter((b) => !b.disabled)

// Link row: an address field under the toolbar for the selection or the link at the caret.
const linkOpen = ref(false)
const linkDraft = ref("")
const linkInvalid = ref(false)
const linkRow = ref<HTMLElement | null>(null)
const focusLinkInput = () => linkRow.value?.querySelector("input")?.focus()

function openLink() {
  const current = editor.value
  if (!current || !current.isEditable) return
  linkDraft.value = (current.getAttributes("link").href as string | undefined) ?? ""
  linkInvalid.value = false
  linkOpen.value = true
}
watch(linkOpen, async (open) => {
  if (!open) return
  await nextTick()
  focusLinkInput()
})
function closeLink() {
  linkOpen.value = false
  editor.value?.commands.focus()
}
function applyLink() {
  const current = editor.value
  if (!current) return
  const href = normalizeHref(linkDraft.value)
  if (!href) {
    current.chain().focus().extendMarkRange("link").unsetLink().run()
    linkOpen.value = false
    return
  }
  const { empty } = current.state.selection
  const onLink = current.isActive("link")
  const done = !current.can().setLink({ href })
    ? false
    : empty && !onLink
      ? current.chain().focus().insertContent({ type: "text", text: linkDraft.value.trim(), marks: [{ type: "link", attrs: { href } }] }).run()
      : current.chain().focus().extendMarkRange("link").setLink({ href }).run()
  if (!done) {
    // The address was refused (such as a script URL). Keep the row open and say so on the field.
    linkInvalid.value = true
    focusLinkInput()
    return
  }
  linkOpen.value = false
}
function removeLink() {
  editor.value?.chain().focus().extendMarkRange("link").unsetLink().run()
  linkOpen.value = false
}
function onLinkKeydown(event: KeyboardEvent) {
  if (event.isComposing || event.keyCode === 229) return
  if (event.key === "Enter") {
    event.preventDefault()
    applyLink()
  } else if (event.key === "Escape") {
    event.preventDefault()
    closeLink()
  }
}
function onLinkInput(value: string | number | undefined) {
  linkDraft.value = String(value ?? "")
  linkInvalid.value = false
}

watch(
  [() => has("link"), () => groups.value.length, editable],
  () => {
    actions.openLink = has("link") && groups.value.length ? openLink : undefined
    actions.focusToolbar = groups.value.length && editable.value ? () => toolButtons().find((b) => b.tabIndex === 0)?.focus() : undefined
  },
  { immediate: true },
)

function onToolPressed(tool: RichTextTool) {
  const current = editor.value
  if (!current) return
  if (tool === "link") return linkOpen.value ? closeLink() : openLink()
  TOOLS[tool].run?.(current)
}
function onToolbarKeydown(event: KeyboardEvent) {
  if (event.isComposing || event.keyCode === 229 || event.key !== "Escape") return
  event.preventDefault()
  editor.value?.commands.focus()
}
const pressedOf = (tool: RichTextTool) => (tool === "link" ? (state.value?.active.link ?? false) || linkOpen.value : (state.value?.active[tool] ?? false))

// Count and its announcement near the limit, as in Textarea.
const length = computed(() => state.value?.length ?? 0)
const remaining = computed(() => (props.maxlength === undefined ? undefined : props.maxlength - length.value))
const announcement = ref("")
let announceTimer: ReturnType<typeof setTimeout> | undefined
watch(
  [() => props.showCount, remaining, () => props.maxlength, () => props.countLabel],
  () => {
    clearTimeout(announceTimer)
    const left = remaining.value
    if (!props.showCount || left === undefined || props.maxlength === undefined || left > announceFrom(props.maxlength)) {
      announcement.value = ""
      return
    }
    if (typeof window === "undefined") return
    announceTimer = setTimeout(() => (announcement.value = props.countLabel(left)), ANNOUNCE_DELAY_MS)
  },
  { immediate: true },
)

const mac = ref(false)
onMounted(() => (mac.value = isMac()))
const keysOf = (tool: RichTextTool) => (TOOLS[tool].keys ? shortcut(TOOLS[tool].keys!, mac.value) : undefined)
const tipOf = (tool: RichTextTool) => {
  const keys = keysOf(tool)
  return keys ? `${labels.value[tool]}  ${keys.shown}` : labels.value[tool]
}

const showToolbar = computed(() => groups.value.length > 0 && !props.readOnly)
const focused = ref(false)
const composing = ref(false)
// Height in lines of text, for the editable area's min and max height.
function boxOf(rows: number, maxRows: number | undefined): { style: CSSProperties } {
  return {
    style: {
      "--rich-text-min-height": "calc(" + rows + "lh + 2 * var(--spacing-sm))",
      "--rich-text-max-height": maxRows ? "calc(" + maxRows + "lh + 2 * var(--spacing-sm))" : "none",
    },
  }
}
const box = computed(() => boxOf(props.rows, props.maxRows))
const toolClass = cn(toggleVariants({ size: "sm", iconOnly: true }), richTextToolClassName)
</script>

<template>
  <div
    data-slot="rich-text-editor"
    :data-disabled="disabled ? '' : undefined"
    :data-readonly="readOnly ? '' : undefined"
    :data-invalid="isInvalid ? '' : undefined"
    :data-focused="focused ? '' : undefined"
    :class="cn(richTextEditorClassName, props.class)"
    :style="box.style"
  >
    <TooltipGroup v-if="showToolbar">
      <Toolbar
        :id="toolbarId"
        :aria-label="labels.toolbar"
        :aria-controls="id"
        :aria-disabled="disabled || undefined"
        data-slot="rich-text-editor-toolbar"
        :class="richTextToolbarClassName"
        @keydown="onToolbarKeydown"
      >
        <template v-for="(group, g) in groups" :key="g">
          <ToolbarSeparator v-if="g > 0" data-slot="rich-text-editor-separator" :class="richTextSeparatorClassName" />
          <Tooltip v-for="tool in group" :key="tool" :content="tipOf(tool)">
            <Toggle
              v-if="TOOLS[tool].toggle"
              data-slot="rich-text-editor-tool"
              :data-tool="tool"
              :aria-label="labels[tool]"
              :aria-keyshortcuts="keysOf(tool)?.aria"
              :disabled="!isToolEnabled(tool)"
              :tabindex="-1"
              size="sm"
              icon-only
              :class="richTextToolClassName"
              :pressed="pressedOf(tool)"
              :data-state="pressedOf(tool) ? 'on' : 'off'"
              @update:pressed="onToolPressed(tool)"
              @mousedown.prevent
            >
              <component :is="TOOLS[tool].icon" :size="16" />
            </Toggle>
            <button
              v-else
              data-slot="rich-text-editor-tool"
              :data-tool="tool"
              :aria-label="labels[tool]"
              :aria-keyshortcuts="keysOf(tool)?.aria"
              :disabled="!isToolEnabled(tool)"
              tabindex="-1"
              type="button"
              :class="toolClass"
              @mousedown.prevent
              @click="editor && TOOLS[tool].run?.(editor)"
            >
              <component :is="TOOLS[tool].icon" :size="16" />
            </button>
          </Tooltip>
        </template>
      </Toolbar>
    </TooltipGroup>
    <div v-if="showToolbar && linkOpen" ref="linkRow" data-slot="rich-text-editor-link" :class="richTextLinkRowClassName">
      <InputGroup size="sm" class="flex-1">
        <Input
          type="url"
          inputmode="url"
          :aria-label="labels.linkUrl"
          :placeholder="labels.linkPlaceholder"
          :invalid="linkInvalid"
          :model-value="linkDraft"
          @update:model-value="onLinkInput"
          @keydown="onLinkKeydown"
        />
        <InputGroupButton icon-only :aria-label="labels.applyLink" @click="applyLink">
          <IconCheck :size="16" />
        </InputGroupButton>
        <InputGroupButton v-if="state?.active.link" icon-only :aria-label="labels.removeLink" @click="removeLink">
          <IconLinkOff :size="16" />
        </InputGroupButton>
        <InputGroupButton icon-only :aria-label="labels.cancelLink" @click="closeLink">
          <IconX :size="16" />
        </InputGroupButton>
      </InputGroup>
    </div>
    <div class="relative min-w-0" @focusin="focused = true" @focusout="focused = false; composing = false" @compositionstart="composing = true" @compositionend="composing = false">
      <EditorContent v-if="editor" :editor="editor" />
      <!-- Holds the height until the editor mounts on the client. -->
      <div v-else aria-hidden="true" :class="richTextContentClassName" />
      <p v-if="placeholder && !composing && (state?.empty ?? !html)" aria-hidden="true" data-slot="rich-text-editor-placeholder" :class="richTextPlaceholderClassName">
        {{ placeholder }}
      </p>
    </div>
    <template v-if="showCount">
      <span :id="countId" data-slot="rich-text-editor-count" :class="richTextCountClassName">
        {{ maxlength === undefined ? length : `${length} / ${maxlength}` }}
      </span>
      <span data-slot="rich-text-editor-count-status" role="status" class="sr-only">{{ announcement }}</span>
    </template>
    <input v-if="name" type="hidden" :name="name" :value="html" :disabled="disabled" />
  </div>
</template>
