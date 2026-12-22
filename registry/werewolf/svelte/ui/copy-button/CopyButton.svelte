<script lang="ts">
  import IconCheck from "@tabler/icons-svelte-runes/icons/check"
  import IconCopy from "@tabler/icons-svelte-runes/icons/copy"

  import { cn } from "@/registry/werewolf/lib/utils"
  import { ICON_SIZE, copyButtonVariants, type CopyButtonProps } from "."

  let {
    value,
    label = "Copy",
    copiedLabel = "Copied",
    size = "md",
    variant = "ghost",
    iconOnly = true,
    timeout = 2000,
    disabled = false,
    type = "button",
    "aria-label": ariaLabel,
    onCopy,
    class: className,
    onclick,
    ...rest
  }: CopyButtonProps = $props()
  let copied = $state(false)
  let timer: ReturnType<typeof setTimeout> | undefined
  $effect(() => () => clearTimeout(timer))

  async function copy(event: MouseEvent & { currentTarget: EventTarget & HTMLButtonElement }) {
    onclick?.(event)
    if (event.defaultPrevented || disabled) return
    const write = navigator.clipboard?.writeText
    if (!write) return
    try {
      await write.call(navigator.clipboard, value)
      copied = true
      onCopy?.(value)
      clearTimeout(timer)
      if (timeout > 0) timer = setTimeout(() => (copied = false), timeout)
    } catch {
      // Blocked clipboard permissions must not report a false copied state.
    }
  }
</script>

<!-- type="button" by default, so a copy button inside a form never submits it by accident. -->
<button
  {...rest}
  {type}
  data-slot="copy-button"
  data-variant={variant}
  data-size={size}
  data-icon-only={iconOnly || undefined}
  data-copied={copied || undefined}
  aria-label={copied ? copiedLabel : (ariaLabel ?? label)}
  {disabled}
  class={cn(copyButtonVariants({ variant, size, iconOnly }), className)}
  onclick={copy}
>
  <!-- Both marks stay mounted in one cell, so the copy icon can shrink and fade while the check draws. -->
  <span data-slot="copy-button-icon" aria-hidden="true" class="grid *:col-start-1 *:row-start-1">
    <IconCopy
      data-slot="copy-button-copy"
      size={ICON_SIZE[size]}
      class={cn("origin-center transition-opacity duration-fast ease-standard motion-safe:transition-[opacity,scale]", copied && "opacity-0 motion-safe:icon-leave-scale")}
    />
    <IconCheck
      data-slot="copy-button-check"
      data-copied={copied || undefined}
      size={ICON_SIZE[size]}
      class={cn("icon-check-draw transition-opacity duration-fast ease-standard", !copied && "opacity-0")}
    />
  </span>
  {#if !iconOnly}
    <span data-slot="copy-button-label" aria-hidden="true" class="grid *:col-start-1 *:row-start-1 *:transition-opacity *:duration-fast *:ease-standard">
      <span class={cn(copied && "opacity-0")}>{label}</span>
      <span class={cn(!copied && "opacity-0")}>{copiedLabel}</span>
    </span>
  {/if}
  <span data-slot="copy-button-status" role="status" class="sr-only">{copied ? copiedLabel : ""}</span>
</button>
