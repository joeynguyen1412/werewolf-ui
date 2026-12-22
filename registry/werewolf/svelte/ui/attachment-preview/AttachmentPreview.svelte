<script lang="ts">
  import IconX from "@tabler/icons-svelte-runes/icons/x"

  import { cn } from "@/registry/werewolf/lib/utils"
  import { Button } from "@/registry/werewolf/svelte/ui/button"
  import { Progress } from "@/registry/werewolf/svelte/ui/progress"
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

  let { name, type, fileSize, src, progress, error, href, formatSize, labels, onRemove, class: className, ...rest }: AttachmentPreviewProps = $props()
  const errorId = $props.id()
  const words = $derived({ ...defaultAttachmentPreviewLabels, ...labels })
  const uploading = $derived(progress !== undefined && !error)
  const Icon = $derived(attachmentPreviewIconFor(type, name))
  const fill = (template: string) => template.replaceAll("{name}", name)
  const size = $derived(fileSize === undefined ? undefined : (formatSize ?? formatFileSize)(fileSize))
</script>

<div
  data-slot="attachment-preview"
  data-uploading={uploading || undefined}
  data-invalid={error ? true : undefined}
  class={cn(attachmentPreviewRootClassName, className)}
  {...rest}
>
  <span data-slot="attachment-preview-thumbnail" class={attachmentPreviewThumbnailClassName}>
    <!-- The name is written next to it, so the thumbnail is decorative. -->
    {#if src}
      <img data-slot="attachment-preview-image" {src} alt="" class={attachmentPreviewImageClassName} />
    {:else}
      <Icon size={20} aria-hidden="true" />
    {/if}
  </span>
  <!-- A div: the progress bar inside it is a div too. -->
  <div data-slot="attachment-preview-body" class={attachmentPreviewBodyClassName}>
    <span data-slot="attachment-preview-name" class={attachmentPreviewNameClassName}>
      {#if href}
        <a {href} aria-describedby={error ? errorId : undefined} class={attachmentPreviewLinkClassName}>{name}</a>
      {:else}
        {name}
      {/if}
    </span>
    {#if error}
      <span id={errorId} data-slot="attachment-preview-error" class={attachmentPreviewErrorClassName}>{error}</span>
    {:else if uploading}
      <Progress size="sm" value={progress} aria-label={fill(words.uploading)} />
    {:else if size !== undefined}
      <span data-slot="attachment-preview-meta" class={attachmentPreviewMetaClassName}>{size}</span>
    {/if}
  </div>
  {#if onRemove}
    <Button
      size="sm"
      variant="ghost"
      iconOnly
      aria-label={fill(words.remove)}
      aria-describedby={error ? errorId : undefined}
      class="shrink-0"
      onclick={() => onRemove?.()}
    >
      <IconX size={16} aria-hidden="true" />
    </Button>
  {/if}
</div>
