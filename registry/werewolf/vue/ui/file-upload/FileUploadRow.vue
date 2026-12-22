<script setup lang="ts">
import { computed, useId } from "vue"
import { IconCircleCheck, IconRefresh, IconX } from "@tabler/icons-vue"

import {
  attachmentPreviewBodyClassName,
  attachmentPreviewErrorClassName,
  attachmentPreviewIconFor,
  attachmentPreviewImageClassName,
  attachmentPreviewMetaClassName,
  attachmentPreviewNameClassName,
  attachmentPreviewThumbnailClassName,
} from "@/registry/werewolf/vue/ui/attachment-preview"
import { MarkSwap } from "@/registry/werewolf/vue/lib/mark-swap"
import { useInitial } from "@/registry/werewolf/vue/lib/presence"
import { Reveal } from "@/registry/werewolf/vue/lib/reveal"
import { Button } from "@/registry/werewolf/vue/ui/button"
import { Progress } from "@/registry/werewolf/vue/ui/progress"
import { fileUploadDoneClassName, fileUploadDoneSlotClassName, fileUploadItemClassName, fileUploadRowRevealClassName, fillFileUploadLabel, type FileUploadItem, type FileUploadLabels } from "."

const { item, open, arrives, words, disabled, formatSize, onRetry } = defineProps<{
  item: FileUploadItem
  open: boolean
  arrives: boolean
  words: Required<FileUploadLabels>
  disabled: boolean
  formatSize: (bytes: number) => string
  onRetry?: () => void
}>()
const emit = defineEmits<{ remove: []; closed: [] }>()
const errorId = useId()
const failed = computed(() => item.status === "error")
const uploading = computed(() => item.status === "uploading")
const done = computed(() => item.status === "done")
const doneInitially = useInitial(() => done.value)
const line = computed(() => (failed.value ? "error" : uploading.value ? "progress" : item.size !== undefined ? "size" : undefined))
const icon = computed(() => attachmentPreviewIconFor(item.type, item.name))
const describedBy = computed(() => (failed.value && item.error ? errorId : undefined))
</script>

<template>
  <Reveal as="li" data-slot="file-upload-row" :open="open" :arrives="arrives" :class="fileUploadRowRevealClassName" @closed="emit('closed')">
    <div
      data-slot="file-upload-item"
      data-initial="true"
      :data-status="item.status ?? 'idle'"
      :data-uploading="uploading || undefined"
      :data-invalid="failed || undefined"
      :class="fileUploadItemClassName"
    >
      <span data-slot="file-upload-thumbnail" :class="attachmentPreviewThumbnailClassName">
        <img v-if="item.src" data-slot="file-upload-image" :src="item.src" alt="" :class="attachmentPreviewImageClassName" />
        <component :is="icon" v-else :size="20" aria-hidden="true" />
      </span>
      <div data-slot="file-upload-body" :class="attachmentPreviewBodyClassName">
        <span data-slot="file-upload-name" :class="attachmentPreviewNameClassName">{{ item.name }}</span>
        <MarkSwap v-if="line" :mark="line" class="min-h-4" mark-class="*:min-w-0 *:flex-1">
          <span v-if="line === 'error'" :id="errorId" data-slot="file-upload-item-error" :class="attachmentPreviewErrorClassName">{{ item.error }}</span>
          <Progress v-else-if="line === 'progress'" size="sm" :value="item.progress ?? null" :aria-label="fillFileUploadLabel(words.uploading, { name: item.name })" />
          <span v-else data-slot="file-upload-meta" :class="attachmentPreviewMetaClassName">{{ formatSize(item.size ?? 0) }}</span>
        </MarkSwap>
      </div>
      <span v-if="uploading || done" data-slot="file-upload-done-slot" :class="fileUploadDoneSlotClassName">
        <span v-if="done" data-slot="file-upload-done" :data-initial="doneInitially || undefined" :class="fileUploadDoneClassName">
          <IconCircleCheck :size="16" aria-hidden="true" />
          <span class="sr-only">{{ words.done }}</span>
        </span>
      </span>
      <Button
        v-if="failed && onRetry"
        data-slot="file-upload-retry"
        size="sm"
        variant="ghost"
        icon-only
        :disabled="disabled"
        :aria-label="fillFileUploadLabel(words.retry, { name: item.name })"
        :aria-describedby="describedBy"
        class="shrink-0"
        @click="onRetry"
      >
        <IconRefresh :size="16" aria-hidden="true" />
      </Button>
      <Button
        data-slot="file-upload-remove"
        size="sm"
        variant="ghost"
        icon-only
        :disabled="disabled"
        :aria-label="fillFileUploadLabel(words.remove, { name: item.name })"
        :aria-describedby="describedBy"
        class="shrink-0"
        @click="emit('remove')"
      >
        <IconX :size="16" aria-hidden="true" />
      </Button>
    </div>
  </Reveal>
</template>
