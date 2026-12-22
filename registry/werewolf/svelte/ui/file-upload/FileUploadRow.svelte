<script lang="ts">
  import IconCircleCheck from "@tabler/icons-svelte-runes/icons/circle-check"
  import IconRefresh from "@tabler/icons-svelte-runes/icons/refresh"
  import IconX from "@tabler/icons-svelte-runes/icons/x"

  import MarkSwap from "@/registry/werewolf/svelte/lib/mark-swap.svelte"
  import { useInitial } from "@/registry/werewolf/svelte/lib/presence.svelte"
  import Reveal from "@/registry/werewolf/svelte/lib/reveal.svelte"
  import {
    attachmentPreviewBodyClassName,
    attachmentPreviewErrorClassName,
    attachmentPreviewIconFor,
    attachmentPreviewImageClassName,
    attachmentPreviewMetaClassName,
    attachmentPreviewNameClassName,
    attachmentPreviewThumbnailClassName,
  } from "@/registry/werewolf/svelte/ui/attachment-preview"
  import { Button } from "@/registry/werewolf/svelte/ui/button"
  import { Progress } from "@/registry/werewolf/svelte/ui/progress"
  import { fileUploadDoneClassName, fileUploadDoneSlotClassName, fileUploadItemClassName, fileUploadRowRevealClassName, fillFileUploadLabel, type FileUploadItem, type FileUploadLabels } from "."

  let {
    item,
    open,
    arrives,
    words,
    disabled,
    formatSize,
    onRetry,
    onRemove,
    onClosed,
  }: {
    item: FileUploadItem
    open: boolean
    arrives: boolean
    words: Required<FileUploadLabels>
    disabled: boolean
    formatSize: (bytes: number) => string
    onRetry?: () => void
    onRemove: () => void
    onClosed: () => void
  } = $props()
  const uid = $props.id()
  const errorId = `${uid}-error`
  const failed = $derived(item.status === "error")
  const uploading = $derived(item.status === "uploading")
  const done = $derived(item.status === "done")
  const doneInitially = useInitial(() => done)
  const line = $derived(failed ? "error" : uploading ? "progress" : item.size !== undefined ? "size" : undefined)
  const Icon = $derived(attachmentPreviewIconFor(item.type, item.name))
  const describedBy = $derived(failed && item.error ? errorId : undefined)
</script>

<Reveal as="li" data-slot="file-upload-row" {open} {arrives} class={fileUploadRowRevealClassName} {onClosed}>
  <div
    data-slot="file-upload-item"
    data-initial="true"
    data-status={item.status ?? "idle"}
    data-uploading={uploading || undefined}
    data-invalid={failed || undefined}
    class={fileUploadItemClassName}
  >
    <span data-slot="file-upload-thumbnail" class={attachmentPreviewThumbnailClassName}>
      {#if item.src}<img data-slot="file-upload-image" src={item.src} alt="" class={attachmentPreviewImageClassName} />{:else}<Icon size={20} aria-hidden="true" />{/if}
    </span>
    <div data-slot="file-upload-body" class={attachmentPreviewBodyClassName}>
      <span data-slot="file-upload-name" class={attachmentPreviewNameClassName}>{item.name}</span>
      {#if line}
        <MarkSwap mark={line} class="min-h-4" markClass="*:min-w-0 *:flex-1">
          {#snippet children(mark)}
            {#if mark === "error"}
              <span id={errorId} data-slot="file-upload-item-error" class={attachmentPreviewErrorClassName}>{item.error}</span>
            {:else if mark === "progress"}
              <Progress size="sm" value={item.progress ?? null} aria-label={fillFileUploadLabel(words.uploading, { name: item.name })} />
            {:else}
              <span data-slot="file-upload-meta" class={attachmentPreviewMetaClassName}>{formatSize(item.size ?? 0)}</span>
            {/if}
          {/snippet}
        </MarkSwap>
      {/if}
    </div>
    {#if uploading || done}
      <span data-slot="file-upload-done-slot" class={fileUploadDoneSlotClassName}>
        {#if done}
          <span data-slot="file-upload-done" data-initial={doneInitially.current || undefined} class={fileUploadDoneClassName}>
            <IconCircleCheck size={16} aria-hidden="true" />
            <span class="sr-only">{words.done}</span>
          </span>
        {/if}
      </span>
    {/if}
    {#if failed && onRetry}
      <Button
        data-slot="file-upload-retry"
        size="sm"
        variant="ghost"
        iconOnly
        {disabled}
        aria-label={fillFileUploadLabel(words.retry, { name: item.name })}
        aria-describedby={describedBy}
        class="shrink-0"
        onclick={onRetry}
      >
        <IconRefresh size={16} aria-hidden="true" />
      </Button>
    {/if}
    <Button
      data-slot="file-upload-remove"
      size="sm"
      variant="ghost"
      iconOnly
      {disabled}
      aria-label={fillFileUploadLabel(words.remove, { name: item.name })}
      aria-describedby={describedBy}
      class="shrink-0"
      onclick={onRemove}
    >
      <IconX size={16} aria-hidden="true" />
    </Button>
  </div>
</Reveal>
