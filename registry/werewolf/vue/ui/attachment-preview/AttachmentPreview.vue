<script setup lang="ts">
import { computed, useId } from "vue"
import { IconX } from "@tabler/icons-vue"

import { cn } from "@/registry/werewolf/lib/utils"
import { Button } from "@/registry/werewolf/vue/ui/button"
import { Progress } from "@/registry/werewolf/vue/ui/progress"
import {
  attachmentPreviewBodyClassName,
  attachmentPreviewErrorClassName,
  attachmentPreviewIconFor,
  attachmentPreviewImageClassName,
  attachmentPreviewLinkClassName,
  attachmentPreviewMetaClassName,
  attachmentPreviewNameClassName,
  attachmentPreviewRootClassName,
  attachmentPreviewThumbnailClassName,
  defaultAttachmentPreviewLabels,
  formatFileSize,
  type AttachmentPreviewProps,
} from "."

const { name, type, fileSize, src, progress, error, href, formatSize, labels, onRemove, class: className } = defineProps<AttachmentPreviewProps>()
const errorId = useId()
const words = computed(() => ({ ...defaultAttachmentPreviewLabels, ...labels }))
const uploading = computed(() => progress !== undefined && !error)
const icon = computed(() => attachmentPreviewIconFor(type, name))
const fill = (template: string) => template.replaceAll("{name}", name)
const size = computed(() => (fileSize === undefined ? undefined : (formatSize ?? formatFileSize)(fileSize)))
function handleRemove() {
  for (const fn of [onRemove].flat()) {
    if (typeof fn === "function") fn()
  }
}
</script>

<template>
  <div
    data-slot="attachment-preview"
    :data-uploading="uploading || undefined"
    :data-invalid="error ? true : undefined"
    :class="cn(attachmentPreviewRootClassName, className)"
  >
    <span data-slot="attachment-preview-thumbnail" :class="attachmentPreviewThumbnailClassName">
      <!-- The name is written next to it, so the thumbnail is decorative. -->
      <img v-if="src" data-slot="attachment-preview-image" :src="src" alt="" :class="attachmentPreviewImageClassName" />
      <component :is="icon" v-else :size="20" aria-hidden="true" />
    </span>
    <!-- A div: the progress bar inside it is a div too. -->
    <div data-slot="attachment-preview-body" :class="attachmentPreviewBodyClassName">
      <span data-slot="attachment-preview-name" :class="attachmentPreviewNameClassName">
        <a v-if="href" :href="href" :aria-describedby="error ? errorId : undefined" :class="attachmentPreviewLinkClassName">{{ name }}</a>
        <template v-else>{{ name }}</template>
      </span>
      <span v-if="error" :id="errorId" data-slot="attachment-preview-error" :class="attachmentPreviewErrorClassName">{{ error }}</span>
      <Progress v-else-if="uploading" size="sm" :value="progress" :aria-label="fill(words.uploading)" />
      <span v-else-if="size !== undefined" data-slot="attachment-preview-meta" :class="attachmentPreviewMetaClassName">{{ size }}</span>
    </div>
    <Button
      v-if="onRemove"
      size="sm"
      variant="ghost"
      icon-only
      :aria-label="fill(words.remove)"
      :aria-describedby="error ? errorId : undefined"
      class="shrink-0"
      @click="handleRemove"
    >
      <IconX :size="16" aria-hidden="true" />
    </Button>
  </div>
</template>
