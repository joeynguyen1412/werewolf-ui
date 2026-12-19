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
import { Button } from "@/registry/werewolf/vue/ui/button"
import { Progress } from "@/registry/werewolf/vue/ui/progress"
import { fileUploadDoneClassName, fileUploadItemClassName, fillFileUploadLabel, type FileUploadItem, type FileUploadLabels } from "."

const { item, words, disabled, formatSize, onRetry } = defineProps<{
  item: FileUploadItem
  words: Required<FileUploadLabels>
  disabled: boolean
  formatSize: (bytes: number) => string
  onRetry?: () => void
}>()
const emit = defineEmits<{ remove: [] }>()
const errorId = useId()
const failed = computed(() => item.status === "error")
const uploading = computed(() => item.status === "uploading")
const icon = computed(() => attachmentPreviewIconFor(item.type, item.name))
const describedBy = computed(() => (failed.value && item.error ? errorId : undefined))
</script>

<template>
  <li
    data-slot="file-upload-item"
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
      <span v-if="failed" :id="errorId" data-slot="file-upload-item-error" :class="attachmentPreviewErrorClassName">{{ item.error }}</span>
      <Progress v-else-if="uploading" size="sm" :value="item.progress ?? null" :aria-label="fillFileUploadLabel(words.uploading, { name: item.name })" />
      <span v-else-if="item.size !== undefined" data-slot="file-upload-meta" :class="attachmentPreviewMetaClassName">{{ formatSize(item.size) }}</span>
    </div>
    <span v-if="item.status === 'done'" data-slot="file-upload-done" :class="fileUploadDoneClassName">
      <IconCircleCheck :size="16" aria-hidden="true" />
      <span class="sr-only">{{ words.done }}</span>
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
  </li>
</template>
