<script setup lang="ts">
import { Comment, Fragment, Text, computed, onBeforeUnmount, onMounted, ref, useId, watch, type VNode } from "vue"
import { IconUpload } from "@tabler/icons-vue"

import { cn } from "@/registry/werewolf/lib/utils"
import { Reveal, useLeaving } from "@/registry/werewolf/vue/lib/reveal"
import { formatFileSize } from "@/registry/werewolf/vue/ui/attachment-preview"
import { buttonVariants } from "@/registry/werewolf/vue/ui/button"
import FileUploadRow from "./FileUploadRow.vue"
import {
  FILE_UPLOAD_BUTTON_SIZES,
  defaultFileUploadLabels,
  fileMatchesAccept,
  fileUploadBrowseDisabledClassName,
  fileUploadDropzoneVariants,
  fileUploadErrorClassName,
  fileUploadHintClassName,
  fileUploadIconVariants,
  fileUploadInputClassName,
  fileUploadLabelVariants,
  fileUploadListClassName,
  fileUploadRevealClassName,
  fileUploadRootClassName,
  fillFileUploadLabel,
  newFileUploadId,
  type FileUploadItem,
  type FileUploadProps,
} from "."

const {
  value,
  defaultValue,
  onRetry,
  accept,
  maxSize,
  maxFiles,
  multiple = false,
  disabled = false,
  invalid = false,
  error,
  hint,
  size = "md",
  name,
  inputId,
  formatSize = formatFileSize,
  labels,
  ariaDescribedby,
  class: className,
} = defineProps<FileUploadProps>()
const emit = defineEmits<{
  "update:value": [items: FileUploadItem[]]
  filesAdd: [items: FileUploadItem[]]
  remove: [item: FileUploadItem]
}>()
const slots = defineSlots<{ hint?(): unknown; error?(): unknown }>()

const words = computed(() => ({ ...defaultFileUploadLabels, ...labels }))
const inner = ref<FileUploadItem[]>(defaultValue ?? [])
// Once the app holds the value, the own copy lets go of it, so setting it back to undefined clears the control.
watch(
  () => value,
  (next) => {
    if (next !== undefined) inner.value = []
  },
  { flush: "sync" },
)
const items = computed(() => value ?? inner.value)
const [rows, forgetRows] = useLeaving(
  () => items.value,
  (item) => item.id,
)
const isLive = (id: string) => items.value.some((item) => item.id === id)
let listOpen = false
onMounted(() => (listOpen = items.value.length > 0))
watch(
  () => items.value.length > 0,
  (open) => (listOpen = open),
  { flush: "post" },
)
const dragging = ref(false)
const notice = ref<string | null>(null)
let dragDepth = 0
let focusedRow: Element | null = null
const input = ref<HTMLInputElement | null>(null)
const hintId = useId()
const errorId = useId()
const listId = useId()
// Turned-down files are announced here, since their error only shows inside the list.
const announcement = ref("")

function commit(next: FileUploadItem[]) {
  if (value === undefined) inner.value = next
  emit("update:value", next)
}

function addFiles(files: File[]) {
  if (disabled || files.length === 0) return
  const picked = multiple ? files : files.slice(0, 1)
  const room = maxFiles === undefined ? Infinity : Math.max(0, maxFiles - (multiple ? items.value.length : 0))
  const kept = picked.slice(0, room)
  notice.value = kept.length < picked.length && maxFiles !== undefined ? fillFileUploadLabel(words.value.tooMany, { max: maxFiles }) : null
  const added: FileUploadItem[] = kept.map((file) => {
    const base = { id: newFileUploadId(), file, name: file.name, type: file.type || undefined, size: file.size }
    if (!fileMatchesAccept(file, accept))
      return { ...base, status: "error", rejected: true, error: fillFileUploadLabel(words.value.wrongType, { name: file.name, accept: accept ?? "" }) }
    if (maxSize !== undefined && file.size > maxSize)
      return { ...base, status: "error", rejected: true, error: fillFileUploadLabel(words.value.tooLarge, { name: file.name, size: formatSize(maxSize) }) }
    return base
  })
  const message = added
    .filter((item) => item.rejected)
    .map((item) => fillFileUploadLabel(words.value.rejected, { name: item.name, error: item.error ?? "" }))
    .join(". ")
  // The same words again would not change the status, so readers would stay silent. A trailing no-break space,
  // toggled on each repeat, changes the text without changing what is read.
  announcement.value = message && announcement.value === message ? `${message}\u00a0` : message
  if (added.length === 0) return
  commit(multiple ? [...items.value, ...added] : added)
  const accepted = added.filter((item) => !item.rejected)
  if (accepted.length > 0) emit("filesAdd", accepted)
}

function remove(item: FileUploadItem) {
  announcement.value = ""
  emit("remove", item)
  commit(items.value.filter((other) => other.id !== item.id))
  notice.value = null
  input.value?.focus()
}

function onDragenter(event: DragEvent) {
  if (disabled || !event.dataTransfer?.types.includes("Files")) return
  event.preventDefault()
  dragDepth += 1
  dragging.value = true
}
function onDragover(event: DragEvent) {
  if (disabled) return
  event.preventDefault()
  if (event.dataTransfer) event.dataTransfer.dropEffect = "copy"
}
function onDragleave() {
  dragDepth = Math.max(0, dragDepth - 1)
  if (dragDepth === 0) dragging.value = false
}
function onDrop(event: DragEvent) {
  event.preventDefault()
  dragDepth = 0
  dragging.value = false
  addFiles(Array.from(event.dataTransfer?.files ?? []))
}

// The padding and the hint open the picker too; the label already does on its own.
function onZoneClick(event: MouseEvent) {
  if (!(event.target as Element).closest("label")) input.value?.click()
}
// Enter on a file input does not open the picker in every browser; Space does.
function onInputKeydown(event: KeyboardEvent) {
  if (event.key !== "Enter") return
  event.preventDefault()
  input.value?.click()
}
function onChange(event: Event) {
  const target = event.currentTarget as HTMLInputElement
  addFiles(Array.from(target.files ?? []))
  // Cleared because the input ignores a second pick of the same file, which must work again after a removal.
  target.value = ""
}

watch(
  () => disabled,
  (isDisabled) => {
    if (!isDisabled) return
    dragDepth = 0
    dragging.value = false
  },
)

// Prevent browser file navigation when a drag misses the dropzone or hits a disabled one.
const guardOutsideDrop = (event: DragEvent) => {
  if (event.defaultPrevented || !event.dataTransfer?.types.includes("Files")) return
  event.preventDefault()
  if (event.type === "dragover") event.dataTransfer.dropEffect = "none"
}
onMounted(() => {
  window.addEventListener("dragover", guardOutsideDrop)
  window.addEventListener("drop", guardOutsideDrop)
})
onBeforeUnmount(() => {
  window.removeEventListener("dragover", guardOutsideDrop)
  window.removeEventListener("drop", guardOutsideDrop)
})

watch(
  items,
  () => {
    if (!focusedRow || (focusedRow.isConnected && !focusedRow.closest("[inert]"))) return
    focusedRow = null
    if (!disabled) input.value?.focus()
  },
  { flush: "post" },
)

function onListFocusout(event: FocusEvent) {
  const next = event.relatedTarget as Node | null
  if (focusedRow && (next ? !focusedRow.contains(next) : focusedRow.isConnected && !focusedRow.closest("[inert]"))) focusedRow = null
}

function hasNodes(nodes: unknown): boolean {
  if (!Array.isArray(nodes)) return nodes != null
  return (nodes as VNode[]).some((node) =>
    node.type === Fragment ? hasNodes(node.children) : node.type !== Comment && !(node.type === Text && String(node.children).trim() === ""),
  )
}
const prompt = computed(() => {
  const [before, after = ""] = words.value.prompt.includes("{browse}") ? words.value.prompt.split("{browse}", 2) : [words.value.prompt]
  return { before, after }
})
const hasHint = () => Boolean(hint) || Boolean(slots.hint && hasNodes(slots.hint()))
const hasError = () => Boolean(error) || Boolean(slots.error && hasNodes(slots.error()))
const showError = () => hasError() || Boolean(notice.value)
const described = () =>
  [ariaDescribedby, hasHint() ? hintId : null, showError() ? errorId : null, items.value.length > 0 ? listId : null]
    .filter(Boolean)
    .join(" ") || undefined
</script>

<template>
  <div
    data-slot="file-upload"
    :data-size="size"
    :data-dragging="dragging || undefined"
    :data-disabled="disabled || undefined"
    :data-invalid="invalid || undefined"
    :class="cn(fileUploadRootClassName, className)"
  >
    <div
      data-slot="file-upload-dropzone"
      :data-dragging="dragging || undefined"
      :data-invalid="invalid || undefined"
      :data-disabled="disabled || undefined"
      :class="fileUploadDropzoneVariants({ size })"
      @click="onZoneClick"
      @dragenter="onDragenter"
      @dragover="onDragover"
      @dragleave="onDragleave"
      @drop="onDrop"
    >
      <label data-slot="file-upload-label" :class="fileUploadLabelVariants({ size })">
        <input
          ref="input"
          data-slot="file-upload-input"
          type="file"
          :id="inputId"
          :name="name"
          :accept="accept"
          :multiple="multiple"
          :disabled="disabled"
          :aria-invalid="invalid || undefined"
          :aria-describedby="described()"
          :class="fileUploadInputClassName"
          @keydown="onInputKeydown"
          @change="onChange"
        />
        <span data-slot="file-upload-icon" aria-hidden="true" :class="fileUploadIconVariants({ size })"><IconUpload :size="16" /></span>
        <span data-slot="file-upload-prompt" class="flex flex-wrap items-center justify-center gap-xs">
          <span v-if="prompt.before">{{ prompt.before }}</span>
          <!-- Styled as a Button, but a span: the whole label opens the picker and holds the input's name. It is not a
               control, so it carries data-disabled (not aria-disabled) and takes Button's disabled look. -->
          <span
            data-slot="file-upload-browse"
            :data-disabled="disabled || undefined"
            :class="cn(buttonVariants({ variant: 'secondary', size: FILE_UPLOAD_BUTTON_SIZES[size] }), disabled && fileUploadBrowseDisabledClassName)"
            >{{ words.browse }}</span
          >
          <span v-if="prompt.after">{{ prompt.after }}</span>
        </span>
      </label>
      <span v-if="hasHint()" :id="hintId" data-slot="file-upload-hint" :class="fileUploadHintClassName"><slot name="hint">{{ hint }}</slot></span>
    </div>
    <Reveal :open="showError()" :class="fileUploadRevealClassName">
      <p :id="errorId" data-slot="file-upload-error" :role="notice && !hasError() ? 'alert' : undefined" :class="fileUploadErrorClassName">
        <template v-if="hasError()"><slot name="error">{{ error }}</slot></template>
        <template v-else>{{ notice }}</template>
      </p>
    </Reveal>
    <Reveal :open="items.length > 0" :class="fileUploadRevealClassName" @closed="forgetRows(() => true)">
      <ul
        :id="listId"
        data-slot="file-upload-list"
        :aria-label="words.list"
        :class="fileUploadListClassName"
        @focusin="focusedRow = ($event.target as Element).closest('[data-slot=file-upload-row]')"
        @focusout="onListFocusout"
      >
        <FileUploadRow
          v-for="item in rows"
          :key="item.id"
          :item="item"
          :open="isLive(item.id)"
          :arrives="listOpen"
          :words="words"
          :disabled="disabled"
          :format-size="formatSize"
          :on-retry="onRetry && !item.rejected ? () => onRetry!(item) : undefined"
          @remove="remove(item)"
          @closed="forgetRows((other) => other.id === item.id)"
        />
      </ul>
    </Reveal>
    <span data-slot="file-upload-status" role="status" class="sr-only">{{ announcement }}</span>
  </div>
</template>
