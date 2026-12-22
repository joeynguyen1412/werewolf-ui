<script lang="ts">
  import { onDestroy } from "svelte"
  import IconAlertCircle from "@tabler/icons-svelte-runes/icons/alert-circle"
  import IconCheck from "@tabler/icons-svelte-runes/icons/check"
  import IconCopy from "@tabler/icons-svelte-runes/icons/copy"
  import IconTextWrap from "@tabler/icons-svelte-runes/icons/text-wrap"

  import { cn } from "@/registry/werewolf/lib/utils"
  import { Button } from "@/registry/werewolf/svelte/ui/button"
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

  let {
    code,
    language,
    filename,
    showLanguage = true,
    variant = "default",
    size = "md",
    showLineNumbers = false,
    startLine = 1,
    highlightLines,
    wrap = $bindable(),
    defaultWrap = false,
    onWrapChange,
    showWrapButton = false,
    showCopyButton = true,
    highlight = true,
    maxHeight,
    labels,
    onCopy,
    class: className,
    ...rest
  }: CodeBlockProps = $props()

  // svelte-ignore state_referenced_locally
  let ownWrap = $state(defaultWrap)
  const wrapped = $derived(wrap ?? ownWrap)
  function toggleWrap() {
    const next = !wrapped
    ownWrap = next
    wrap = next
    onWrapChange?.(next)
  }

  const words = $derived({ ...defaultCodeBlockLabels, ...labels })
  // "copied" or "failed" for two seconds after a copy.
  let copyState = $state<"idle" | "copied" | "failed">("idle")
  const copied = $derived(copyState === "copied")
  const failed = $derived(copyState === "failed")
  let timer: ReturnType<typeof setTimeout> | undefined
  onDestroy(() => clearTimeout(timer))
  const captionId = $props.id()

  const lines = $derived.by(() => {
    // A trailing newline is not a line of its own.
    const text = code.endsWith("\n") ? code.slice(0, -1) : code
    const highlighter = typeof highlight === "function" ? highlight : highlight ? highlightCode : plainCodeLines
    return highlighter(text, language)
  })
  const marked = $derived(new Set(highlightLines))
  // The number column is as wide as the longest number, in ch, so every row lines up.
  const numberWidth = $derived(`${String(startLine + lines.length - 1).length}ch`)

  async function copy() {
    let ok = true
    try {
      await navigator.clipboard.writeText(code)
    } catch {
      // Blocked clipboard (no permission, http, a sandboxed iframe): say so instead of failing quietly.
      ok = false
    }
    copyState = ok ? "copied" : "failed"
    if (ok) onCopy?.(code)
    clearTimeout(timer)
    timer = setTimeout(() => (copyState = "idle"), 2000)
  }

  const languageLabel = $derived(showLanguage && language ? language : undefined)
  const hasHeader = $derived(Boolean(filename || languageLabel))
  const buttonCount = $derived(Number(showWrapButton) + Number(showCopyButton))
  // All three copy marks stay mounted in one cell and cross-fade, so the old one leaves as the new one arrives instead of
  // swapping in one frame (DESIGN.md 11, text and marks change in place).
  const fade = "grid *:col-start-1 *:row-start-1 *:transition-opacity *:duration-fast *:ease-standard"
</script>

{#snippet buttons()}
  {#if showWrapButton}
    <Button
      data-slot="code-block-wrap"
      size="sm"
      variant="ghost"
      iconOnly
      aria-label={words.wrap}
      aria-pressed={wrapped}
      onclick={toggleWrap}
      class="aria-pressed:bg-accent-muted aria-pressed:text-text-on-muted aria-pressed:[&_svg]:text-icon-accent"
    >
      <IconTextWrap size={16} aria-hidden="true" />
    </Button>
  {/if}
  {#if showCopyButton}
    <Button
      data-slot="code-block-copy"
      data-copied={copied || undefined}
      data-copy-failed={failed || undefined}
      size="sm"
      variant="ghost"
      iconOnly
      aria-label={copied ? words.copied : failed ? words.copyFailed : words.copy}
      onclick={copy}
      class="data-copied:[&_svg]:text-text-success data-copy-failed:[&_svg]:text-text-danger"
    >
      <span aria-hidden="true" class={fade}>
        <IconCopy size={16} class={cn(copyState !== "idle" && "opacity-0")} />
        <IconCheck size={16} class={cn(!copied && "opacity-0")} />
        <IconAlertCircle size={16} class={cn(!failed && "opacity-0")} />
      </span>
    </Button>
  {/if}
{/snippet}

<figure {...rest} data-slot="code-block" data-variant={variant} data-size={size} data-wrap={wrapped} class={cn(codeBlockVariants({ variant, size }), "m-0", className)}>
  {#if hasHeader}
    <figcaption data-slot="code-block-header" class={codeBlockHeaderVariants({ size })}>
      <span id={captionId} class="flex min-w-0 items-baseline gap-sm">
        {#if filename}<span data-slot="code-block-filename" class={codeBlockFilenameClassName}>{filename}</span>{/if}
        {#if languageLabel}<span data-slot="code-block-language" class={codeBlockLanguageClassName}>{languageLabel}</span>{/if}
      </span>
      {#if buttonCount > 0}<span data-slot="code-block-actions" class={codeBlockActionsClassName}>{@render buttons()}</span>{/if}
    </figcaption>
  {:else if buttonCount > 0}
    <span data-slot="code-block-actions" class={codeBlockFloatingActionsClassName}>{@render buttons()}</span>
  {/if}
  <!-- A scroller must be reachable by keyboard; once lines wrap there is nothing to scroll sideways. The header names
       the region, not the figure too, so the name is read once. Inside <pre> every space counts, so it is one line. -->
  <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
  <pre
    data-slot="code-block-content"
    data-wrap={wrapped}
    tabindex={wrapped && !maxHeight ? undefined : 0}
    role="region"
    aria-labelledby={hasHeader ? captionId : undefined}
    aria-label={hasHeader ? undefined : words.region}
    class={cn(codeBlockContentClassName, codeBlockContentPaddingVariants({ size }), maxHeight && "overflow-y-auto", !hasHeader && buttonCount > 0 && codeBlockFloatingClearVariants({ buttons: buttonCount as 1 | 2 }))}
    style:max-height={maxHeight}><code data-slot="code-block-code" data-language={language} class={codeBlockCodeClassName}>{#each lines as tokens, index (index)}<span data-slot="code-block-line" data-highlighted={marked.has(startLine + index) || undefined} class={codeBlockLineVariants({ size })}>{#if showLineNumbers}<span data-slot="code-block-line-number" aria-hidden="true" class={codeBlockLineNumberClassName} style:min-width={numberWidth}>{startLine + index}</span>{/if}<span class={codeBlockLineTextClassName}>{#each tokens as token, i (i)}{#if token.className}<span class={token.className}>{token.text}</span>{:else}{token.text}{/if}{/each}{#if marked.has(startLine + index)}<span class="sr-only">{` ${words.highlighted}`}</span>{/if}</span></span>{/each}</code></pre>
  <span data-slot="code-block-status" role="status" class={codeBlockStatusClassName}>{copied ? words.copied : failed ? words.copyFailed : ""}</span>
</figure>
