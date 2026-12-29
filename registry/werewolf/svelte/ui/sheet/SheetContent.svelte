<script lang="ts">
  import { getContext, setContext, untrack } from "svelte"
  import { Dialog as DialogPrimitive } from "bits-ui"
  import IconX from "@tabler/icons-svelte-runes/icons/x"

  import { cn } from "@/registry/werewolf/lib/utils"
  import { layerControl, useAgentControl } from "@/registry/werewolf/svelte/lib/agent-control"
  import { omitProps } from "@/registry/werewolf/svelte/lib/props"
  import { dialogCloseClassName, dialogModalKey, keepTakenEscape } from "@/registry/werewolf/svelte/ui/dialog"
  import { sheetContentVariants, sheetDescriptionKey, sheetHandleClassName, sheetHandleRowClassName, sheetOverlayClassName, type SheetContentProps } from "."
  import { lockRootScroll, useKeyboardInset, useSheetSwipe } from "./swipe.svelte"

  let {
    side = "right",
    size = "md",
    showCloseButton = true,
    swipeToDismiss = true,
    handleLabel = "Resize sheet",
    closeLabel = "Close",
    class: className,
    header,
    children,
    footer,
    "aria-describedby": describedBy,
    onpointerdown,
    onpointermove,
    onpointerup,
    onpointercancel,
    onEscapeKeydown: escapeKeydown,
    ...rest
  }: SheetContentProps = $props()
  const modal = getContext<(() => boolean) | undefined>(dialogModalKey) ?? (() => true)
  const isBottom = () => side === "bottom"
  const escape = keepTakenEscape(() => escapeKeydown)
  const swipe = useSheetSwipe(isBottom, () => swipeToDismiss, () => size)
  useAgentControl(() => layerControl(() => swipe.content.value, { kind: "sheet" }))
  // The panel mounts only while open, so the keyboard inset and detent sizing follow the element.
  useKeyboardInset(isBottom, swipe.content)
  $effect(() => {
    if (modal() && swipe.content.value) return lockRootScroll()
  })
  const showHandle = $derived(isBottom() && (swipeToDismiss || swipe.canExpand.value))
  const panelClassName = $derived(cn(sheetContentVariants({ side, size }), showHandle && "pt-xs", className))
  const bodyClassName = $derived.by(() => {
    const tokens = panelClassName.split(/\s+/)
    const bleedX = !tokens.includes("p-0") && !tokens.includes("px-0")
    const bleedY = !tokens.includes("p-0") && !tokens.includes("py-0")
    const bodyGap = !tokens.includes("gap-0")
    return cn(
      "flex min-h-0 flex-1 flex-col overscroll-y-contain motion-safe:scroll-smooth",
      "in-data-[keyboard=tight]:grid in-data-[keyboard=tight]:grid-cols-1 in-data-[keyboard=tight]:flex-none in-data-[keyboard=tight]:auto-rows-max in-data-[keyboard=tight]:overflow-visible",
      bodyGap && "gap-lg",
      bleedX && "-mx-xl px-xl",
      bleedY && "-my-sm py-sm",
      isBottom() && swipe.canExpand.value && swipe.detent.value === "resting" ? "overflow-y-hidden touch-none in-data-[keyboard=open]:overflow-y-auto in-data-[keyboard=open]:touch-auto" : "overflow-y-auto",
    )
  })
  let descriptions = $state(0)
  setContext(sheetDescriptionKey, () => {
    untrack(() => (descriptions += 1))
    return () => untrack(() => (descriptions -= 1))
  })
  // Hands an element to the swipe code while it is on the page.
  const hold = (slot: { value: HTMLElement | null }) => (element: HTMLElement) => {
    slot.value = element
    return () => {
      if (slot.value === element) slot.value = null
    }
  }
</script>

<svelte:document onkeydown={escape.note} />

<DialogPrimitive.Portal>
  {#if modal()}
    <DialogPrimitive.Overlay>
      {#snippet child({ props })}
        <div {...props} data-slot="sheet-overlay" data-side={side} class={sheetOverlayClassName} {@attach hold(swipe.overlay)}></div>
      {/snippet}
    </DialogPrimitive.Overlay>
  {/if}
  <DialogPrimitive.Content trapFocus={modal()} preventScroll={modal()} preventBodyPointerEvents={modal()} {...rest} onEscapeKeydown={escape.onEscapeKeydown}>
    {#snippet child({ props })}
      <div
        data-slot="sheet-content"
        {...props}
        aria-describedby={descriptions > 0 ? (props["aria-describedby"] as string | undefined) : describedBy}
        data-side={side}
        data-size={size}
        data-detent={isBottom() ? swipe.detent.value : undefined}
        class={panelClassName}
        onpointerdown={(event) => {
          onpointerdown?.(event)
          swipe.onPointerDown(event)
        }}
        onpointermove={(event) => {
          onpointermove?.(event)
          swipe.onPointerMove(event)
        }}
        onpointerup={(event) => {
          onpointerup?.(event)
          swipe.onPointerEnd(event)
        }}
        onpointercancel={(event) => {
          onpointercancel?.(event)
          swipe.onPointerEnd(event)
        }}
        {@attach hold(swipe.content)}
      >
        {#if showHandle}
          <div data-slot="sheet-handle-row" class={cn("shrink-0", sheetHandleRowClassName)}>
            {#if swipe.canExpand.value}
              <div
                data-slot="sheet-handle"
                role="slider"
                tabindex="0"
                aria-orientation="vertical"
                aria-label={handleLabel}
                aria-valuemin={0}
                aria-valuemax={1}
                aria-valuenow={swipe.detent.value === "expanded" ? 1 : 0}
                aria-valuetext={swipe.detent.value === "expanded" ? "Expanded" : "Collapsed"}
                class={cn(sheetHandleClassName, "cursor-pointer outline-hidden transition-control duration-fast ease-standard focus-visible:focus-ring")}
                onclick={swipe.onHandleClick}
                onkeydown={swipe.onHandleKeyDown}
              ></div>
            {:else}
              <!-- Single-detent sheets keep the handle as a decorative drag cue only; a tap does nothing. -->
              <div data-slot="sheet-handle" aria-hidden="true" class={sheetHandleClassName}></div>
            {/if}
            {#if swipeToDismiss}
              <!-- Not rendered and not in the accessibility tree: a swipe past the release rule clicks it, so the close goes
                   through the primitive. -->
              <DialogPrimitive.Close>
                {#snippet child({ props: closeProps })}
                  <button {...omitProps(closeProps, ["data-state"])} type="button" hidden tabindex={-1} data-slot="sheet-swipe-close" {@attach hold(swipe.close)}></button>
                {/snippet}
              </DialogPrimitive.Close>
            {/if}
          </div>
        {/if}
        {@render header?.()}
        {#if children}
          <div
            data-slot="sheet-body"
            class={bodyClassName}
            onwheel={swipe.onBodyWheel}
            onfocusin={swipe.onBodyFocus}
            {@attach hold(swipe.body)}
          >
            {@render children()}
          </div>
        {/if}
        {@render footer?.()}
        {#if showCloseButton}
          <DialogPrimitive.Close>
            {#snippet child({ props: closeProps })}
              <button
                {...omitProps(closeProps, ["data-state"])}
                type="button"
                data-slot="sheet-close-button"
                class={cn(dialogCloseClassName, isBottom() && "top-xl right-[calc(var(--spacing-xl)+var(--spacing-safe-right))]")}
              >
                <IconX size={16} />
                <span class="sr-only">{closeLabel}</span>
              </button>
            {/snippet}
          </DialogPrimitive.Close>
        {/if}
      </div>
    {/snippet}
  </DialogPrimitive.Content>
</DialogPrimitive.Portal>
