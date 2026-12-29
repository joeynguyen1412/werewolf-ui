<script lang="ts">
  import { setContext, untrack } from "svelte"

  import { cn } from "@/registry/werewolf/lib/utils"
  import { Popover, PopoverContent, PopoverTrigger } from "@/registry/werewolf/svelte/ui/popover"
  import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/registry/werewolf/svelte/ui/sheet"
  import ColorPickerArea from "./ColorPickerArea.svelte"
  import ColorPickerHue from "./ColorPickerHue.svelte"
  import ColorPickerInput from "./ColorPickerInput.svelte"
  import ColorPickerSwatch from "./ColorPickerSwatch.svelte"
  import ColorPickerSwatches from "./ColorPickerSwatches.svelte"
  import { useColorState, useIsDesktop } from "./state.svelte"
  import {
    colorPickerContentClassName,
    colorPickerInlineClassName,
    colorPickerKey,
    colorPickerTitleClassName,
    colorPickerTriggerClassName,
    colorPickerTriggerSizeClassName,
    colorPickerTriggerVariantClassName,
    hexToHsv,
    type ColorPickerContext,
    type ColorPickerProps,
  } from "."

  let {
    value = $bindable(),
    defaultValue,
    onValueChange,
    onValueCommit,
    open = $bindable(),
    defaultOpen = false,
    onOpenChange,
    variant = "input",
    triggerLabel,
    size = "md",
    swatches = [],
    showHexField = true,
    align = "start",
    areaLabel = "Saturation and brightness",
    hueLabel = "Hue",
    saturationLabel = "saturation",
    brightnessLabel = "brightness",
    hexLabel = "Hex",
    hexPlaceholder,
    hexError,
    title,
    disabled = false,
    invalid = false,
    name,
    "aria-label": ariaLabel,
    "aria-labelledby": ariaLabelledby,
    "aria-invalid": ariaInvalid,
    "aria-describedby": ariaDescribedby,
    id,
    class: className,
    children,
  }: ColorPickerProps = $props()

  // svelte-ignore state_referenced_locally
  let ownOpen = $state(defaultOpen)
  const isOpen = $derived(open ?? ownOpen)

  // svelte-ignore state_referenced_locally
  const color = useColorState(
    () => value,
    defaultValue,
    (next) => {
      value = next
      onValueChange?.(next)
    },
    (next) => onValueCommit?.(next),
  )
  const desktop = useIsDesktop()
  const uid = $props.id()
  const hexId = `${uid}-hex`
  let areaThumb = $state<HTMLElement | null>(null)
  let root = $state<HTMLSpanElement | null>(null)
  const initialHex = untrack(() => color.hex)
  const revertHex: ColorPickerContext["revertHex"] = { value: null }

  $effect(() => {
    const page = root?.getRootNode()
    const onReset = (event: Event) => {
      if (event.defaultPrevented || event.target !== root?.closest("form")) return
      color.apply(hexToHsv(initialHex))
      color.commit()
    }
    page?.addEventListener("reset", onReset)
    return () => page?.removeEventListener("reset", onReset)
  })

  setContext<ColorPickerContext>(colorPickerKey, {
    state: color,
    get labels() {
      return { area: areaLabel, hue: hueLabel, saturation: saturationLabel, brightness: brightnessLabel, hex: hexLabel, hexPlaceholder, hexError }
    },
    get swatches() {
      return swatches
    },
    get areaThumb() {
      return areaThumb
    },
    set areaThumb(element) {
      areaThumb = element
    },
    revertHex,
    get disabled() {
      return disabled
    },
    get isDesktop() {
      return desktop.current
    },
  })

  function setOpen(next: boolean) {
    ownOpen = next
    open = next
    onOpenChange?.(next)
    // Closing with a color that was never committed (a change without a release) commits it.
    if (!next) color.commit()
  }

  // The trigger's name is what the color is for plus the color, as in "Accent color" then the hex.
  const triggerInvalid = $derived(invalid || (ariaInvalid !== undefined && ariaInvalid !== false && ariaInvalid !== "false"))
  const triggerClass = $derived(cn(colorPickerTriggerClassName, colorPickerTriggerSizeClassName[size], colorPickerTriggerVariantClassName[variant], className))

  function onOpenAutoFocus(e: Event) {
    e.preventDefault()
    areaThumb?.focus()
  }
  // The first Escape reverts text in the hex field; the next one closes the panel.
  function onEscapeKeydown(e: KeyboardEvent) {
    if (revertHex.value?.()) e.preventDefault()
  }
</script>

{#snippet panel()}
  <ColorPickerArea />
  <ColorPickerHue />
  {#if showHexField}<ColorPickerInput />{/if}
  <ColorPickerSwatches />
  {@render children?.()}
{/snippet}

{#snippet trigger(props: Record<string, unknown>)}
  <!-- An input trigger stands for a form field, so it carries the field's invalid state, as React's does. -->
  <!-- svelte-ignore a11y_role_supports_aria_props_implicit -->
  <button
    {...props}
    type="button"
    data-slot="color-picker-trigger"
    {id}
    data-variant={variant}
    data-size={size}
    {disabled}
    aria-describedby={ariaDescribedby}
    aria-invalid={triggerInvalid || undefined}
    class={triggerClass}
    aria-label={ariaLabel ? `${ariaLabel}, ${color.hex}` : undefined}
    aria-labelledby={ariaLabel ? undefined : `${ariaLabelledby} ${hexId}`}
  >
    <ColorPickerSwatch color={color.hex} {size} />
    <span id={hexId} class={variant === "input" && !triggerLabel ? undefined : "sr-only"}>{color.hex}</span>
    {#if variant === "input" && triggerLabel}<span class="font-sans">{triggerLabel}</span>{/if}
  </button>
{/snippet}

<span bind:this={root} data-slot="color-picker" class="contents" data-open={isOpen ? "" : undefined} data-disabled={disabled ? "" : undefined} data-invalid={invalid ? "" : undefined}>
  {#if variant === "inline"}
    <!-- inline has no trigger and no layer of its own: the host surface owns opening, closing and Escape. The name
         names the group; the hex field stays the main way for screen reader users to pick a color. -->
    <div
      data-slot="color-picker-content"
      {id}
      data-variant="inline"
      role="group"
      aria-label={ariaLabel}
      aria-labelledby={ariaLabelledby}
      data-invalid={invalid ? "" : undefined}
      data-disabled={disabled ? "" : undefined}
      class={cn(colorPickerInlineClassName, className)}
    >
      {#if title}<p class={colorPickerTitleClassName}>{title}</p>{/if}
      {@render panel()}
    </div>
  {:else if desktop.current}
    <Popover open={isOpen} onOpenChange={setOpen}>
      <PopoverTrigger>{#snippet child({ props })}{@render trigger(props)}{/snippet}</PopoverTrigger>
      <PopoverContent
        data-slot="color-picker-content"
        data-invalid={invalid ? "" : undefined}
        data-disabled={disabled ? "" : undefined}
        {align}
        class={colorPickerContentClassName}
        {onOpenAutoFocus}
        {onEscapeKeydown}
      >
        {#if title}<p class={colorPickerTitleClassName}>{title}</p>{/if}
        {@render panel()}
      </PopoverContent>
    </Popover>
  {:else}
    <Sheet open={isOpen} onOpenChange={setOpen}>
      <SheetTrigger>{#snippet child({ props })}{@render trigger(props)}{/snippet}</SheetTrigger>
      <SheetContent
        data-slot="color-picker-content"
        data-invalid={invalid ? "" : undefined}
        data-disabled={disabled ? "" : undefined}
        side="bottom"
        size="lg"
        class="gap-md data-disabled:opacity-disabled"
        {onOpenAutoFocus}
        {onEscapeKeydown}
      >
        <SheetTitle class={title ? undefined : "sr-only"}>{title ?? ariaLabel ?? ariaLabelledby}</SheetTitle>
        {@render panel()}
      </SheetContent>
    </Sheet>
  {/if}
  {#if name}<input type="hidden" {name} value={color.committed} {disabled} />{/if}
</span>
