<script lang="ts">
  import { onMount, untrack, type Snippet } from "svelte"
  import IconUpload from "@tabler/icons-svelte-runes/icons/upload"

  import { cn } from "@/registry/werewolf/lib/utils"
  import Reveal, { withLeaving } from "@/registry/werewolf/svelte/lib/reveal.svelte"
  import { formatFileSize } from "@/registry/werewolf/svelte/ui/attachment-preview"
  import { buttonVariants } from "@/registry/werewolf/svelte/ui/button"
  import FileUploadRow from "./FileUploadRow.svelte"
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

  let {
    value = $bindable(),
    defaultValue,
    onValueChange,
    onFilesAdd,
    onRemove,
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
    "aria-describedby": ariaDescribedby,
    class: className,
    ...rest
  }: FileUploadProps = $props()

  const words = $derived({ ...defaultFileUploadLabels, ...labels })
  // svelte-ignore state_referenced_locally
  let own = $state.raw<FileUploadItem[]>(defaultValue ?? [])
  const items = $derived(value ?? own)
  // The rows to draw: the files, with the ones that are leaving kept in place until their Reveal has closed.
  // svelte-ignore state_referenced_locally
  let rows = $state.raw<FileUploadItem[]>(items)
  $effect.pre(() => {
    const next = items
    rows = withLeaving(
      untrack(() => rows),
      next,
      (item) => item.id,
    )
  })
  const forgetRows = (gone: (item: FileUploadItem) => boolean) => (rows = rows.filter((item) => !gone(item)))
  const isLive = (id: string) => items.some((item) => item.id === id)
  // Whether the list was open before the latest change, read as a row first renders: a row that joins an open list
  // grows in, and the rows of a list that opens with them arrive with it. Not state, so the read stays the old value.
  const list = { open: false }
  onMount(() => (list.open = items.length > 0))
  $effect(() => {
    list.open = items.length > 0
  })
  let dragging = $state(false)
  let notice = $state<string | null>(null)
  let dragDepth = 0
  let focusedRow: Element | null = null
  let input = $state<HTMLInputElement | null>(null)
  const uid = $props.id()
  const hintId = `${uid}-hint`
  const errorId = `${uid}-error`
  const listId = `${uid}-list`
  // Turned-down files are announced here, since their error only shows inside the list.
  let announcement = $state("")

  function commit(next: FileUploadItem[]) {
    // From here on the prop holds it, so an app that sets the prop back to undefined clears it.
    own = []
    value = next
    onValueChange?.(next)
  }

  function addFiles(files: File[]) {
    if (disabled || files.length === 0) return
    const picked = multiple ? files : files.slice(0, 1)
    const room = maxFiles === undefined ? Infinity : Math.max(0, maxFiles - (multiple ? items.length : 0))
    const kept = picked.slice(0, room)
    notice = kept.length < picked.length && maxFiles !== undefined ? fillFileUploadLabel(words.tooMany, { max: maxFiles }) : null
    const added: FileUploadItem[] = kept.map((file) => {
      const base = { id: newFileUploadId(), file, name: file.name, type: file.type || undefined, size: file.size }
      if (!fileMatchesAccept(file, accept))
        return { ...base, status: "error", rejected: true, error: fillFileUploadLabel(words.wrongType, { name: file.name, accept: accept ?? "" }) }
      if (maxSize !== undefined && file.size > maxSize)
        return { ...base, status: "error", rejected: true, error: fillFileUploadLabel(words.tooLarge, { name: file.name, size: formatSize(maxSize) }) }
      return base
    })
    const message = added
      .filter((item) => item.rejected)
      .map((item) => fillFileUploadLabel(words.rejected, { name: item.name, error: item.error ?? "" }))
      .join(". ")
    // The same words again would not change the status, so readers would stay silent. A trailing no-break space,
    // toggled on each repeat, changes the text without changing what is read.
    announcement = message && announcement === message ? `${message}\u00a0` : message
    if (added.length === 0) return
    commit(multiple ? [...items, ...added] : added)
    const accepted = added.filter((item) => !item.rejected)
    if (accepted.length > 0) onFilesAdd?.(accepted)
  }

  function remove(item: FileUploadItem) {
    announcement = ""
    onRemove?.(item)
    commit(items.filter((other) => other.id !== item.id))
    notice = null
    input?.focus()
  }

  function ondragenter(event: DragEvent) {
    if (disabled || !event.dataTransfer?.types.includes("Files")) return
    event.preventDefault()
    dragDepth += 1
    dragging = true
  }
  function ondragover(event: DragEvent) {
    if (disabled) return
    event.preventDefault()
    if (event.dataTransfer) event.dataTransfer.dropEffect = "copy"
  }
  function ondragleave() {
    dragDepth = Math.max(0, dragDepth - 1)
    if (dragDepth === 0) dragging = false
  }
  function ondrop(event: DragEvent) {
    event.preventDefault()
    dragDepth = 0
    dragging = false
    addFiles(Array.from(event.dataTransfer?.files ?? []))
  }

  // The padding and the hint open the picker too; the label already does on its own.
  function onZoneClick(event: MouseEvent) {
    if (!(event.target as Element).closest("label")) input?.click()
  }
  // Enter on a file input does not open the picker in every browser; Space does.
  function onInputKeydown(event: KeyboardEvent) {
    if (event.key !== "Enter") return
    event.preventDefault()
    input?.click()
  }
  function onchange(event: Event & { currentTarget: EventTarget & HTMLInputElement }) {
    const target = event.currentTarget
    addFiles(Array.from(target.files ?? []))
    // Cleared because the input ignores a second pick of the same file, which must work again after a removal.
    target.value = ""
  }

  $effect(() => {
    if (!disabled) return
    dragDepth = 0
    dragging = false
  })

  $effect(() => {
    // Prevent browser file navigation when a drag misses the dropzone or hits a disabled one.
    const guard = (event: DragEvent) => {
      if (event.defaultPrevented || !event.dataTransfer?.types.includes("Files")) return
      event.preventDefault()
      if (event.type === "dragover") event.dataTransfer.dropEffect = "none"
    }
    window.addEventListener("dragover", guard)
    window.addEventListener("drop", guard)
    return () => {
      window.removeEventListener("dragover", guard)
      window.removeEventListener("drop", guard)
    }
  })

  $effect(() => {
    items
    if (!focusedRow || (focusedRow.isConnected && !focusedRow.closest("[inert]"))) return
    focusedRow = null
    if (!disabled) input?.focus()
  })

  const prompt = $derived.by(() => {
    const [before, after = ""] = words.prompt.includes("{browse}") ? words.prompt.split("{browse}", 2) : [words.prompt]
    return { before, after }
  })
  const showError = $derived(Boolean(error) || Boolean(notice))
  const described = $derived(
    [ariaDescribedby, hint ? hintId : null, showError ? errorId : null, items.length > 0 ? listId : null].filter(Boolean).join(" ") || undefined,
  )
</script>

{#snippet text(content: string | Snippet)}{#if typeof content === "function"}{@render content()}{:else}{content}{/if}{/snippet}

<div
  data-slot="file-upload"
  {...rest}
  data-size={size}
  data-dragging={dragging || undefined}
  data-disabled={disabled || undefined}
  data-invalid={invalid || undefined}
  class={cn(fileUploadRootClassName, className)}
>
  <!-- The padding and the hint open the picker too; the keyboard reaches the file input inside. -->
  <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
  <div
    data-slot="file-upload-dropzone"
    data-dragging={dragging || undefined}
    data-invalid={invalid || undefined}
    data-disabled={disabled || undefined}
    class={fileUploadDropzoneVariants({ size })}
    onclick={onZoneClick}
    {ondragenter}
    {ondragover}
    {ondragleave}
    {ondrop}
  >
    <label data-slot="file-upload-label" class={fileUploadLabelVariants({ size })}>
      <input
        bind:this={input}
        data-slot="file-upload-input"
        type="file"
        id={inputId}
        {name}
        {accept}
        {multiple}
        {disabled}
        aria-invalid={invalid || undefined}
        aria-describedby={described}
        class={fileUploadInputClassName}
        onkeydown={onInputKeydown}
        {onchange}
      />
      <span data-slot="file-upload-icon" aria-hidden="true" class={fileUploadIconVariants({ size })}><IconUpload size={16} /></span>
      <span data-slot="file-upload-prompt" class="flex flex-wrap items-center justify-center gap-xs">
        <!-- Styled as a Button, but a span: the whole label opens the picker and holds the input's name. It is not a
             control, so it carries data-disabled (not aria-disabled) and takes Button's disabled look. -->
        {#if prompt.before}<span>{prompt.before}</span>{/if}<span
          data-slot="file-upload-browse"
          data-disabled={disabled || undefined}
          class={cn(buttonVariants({ variant: "secondary", size: FILE_UPLOAD_BUTTON_SIZES[size] }), disabled && fileUploadBrowseDisabledClassName)}>{words.browse}</span
        >{#if prompt.after}<span>{prompt.after}</span>{/if}
      </span>
    </label>
    {#if hint}<span id={hintId} data-slot="file-upload-hint" class={fileUploadHintClassName}>{@render text(hint)}</span>{/if}
  </div>
  <Reveal open={showError} class={fileUploadRevealClassName}>
    <p id={errorId} data-slot="file-upload-error" role={notice && !error ? "alert" : undefined} class={fileUploadErrorClassName}>
      {#if error}{@render text(error)}{:else}{notice}{/if}
    </p>
  </Reveal>
  <Reveal open={items.length > 0} class={fileUploadRevealClassName} onClosed={() => forgetRows(() => true)}>
    <ul
      id={listId}
      data-slot="file-upload-list"
      aria-label={words.list}
      class={fileUploadListClassName}
      onfocusin={(event) => {
        focusedRow = (event.target as Element).closest('[data-slot="file-upload-row"]')
      }}
      onfocusout={(event) => {
        const next = event.relatedTarget as Node | null
        if (focusedRow && (next ? !focusedRow.contains(next) : focusedRow.isConnected && !focusedRow.closest("[inert]"))) focusedRow = null
      }}
    >
      {#each rows as item (item.id)}
        <FileUploadRow
          {item}
          open={isLive(item.id)}
          arrives={list.open}
          {words}
          {disabled}
          {formatSize}
          onRetry={onRetry && !item.rejected ? () => onRetry!(item) : undefined}
          onRemove={() => remove(item)}
          onClosed={() => forgetRows((other) => other.id === item.id)}
        />
      {/each}
    </ul>
  </Reveal>
  <span data-slot="file-upload-status" role="status" class="sr-only">{announcement}</span>
</div>
