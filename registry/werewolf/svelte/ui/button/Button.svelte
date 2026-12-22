<script lang="ts">
  import { getContext } from "svelte"

  import { cn } from "@/registry/werewolf/lib/utils"
  import ButtonSpinner from "./ButtonSpinner.svelte"
  import { LABEL_GAP, SPINNER_BOX, SPINNER_SIZE, buttonGroupKey, buttonVariants, type ButtonGroupContext, type ButtonProps } from "."

  let {
    variant: variantProp,
    size: sizeProp,
    iconOnly = false,
    shape: shapeProp = "default",
    fullWidth = false,
    child,
    loading: loadingProp = false,
    loadingText,
    type,
    disabled,
    class: className,
    children,
    leadingIcon,
    trailingIcon,
    ...rest
  }: ButtonProps = $props()

  const group = getContext<ButtonGroupContext | undefined>(buttonGroupKey)
  const variant = $derived(variantProp ?? group?.variant ?? "solid")
  const size = $derived(sizeProp ?? group?.size ?? "md")
  const loading = $derived(loadingProp && !child)
  // A labelled Button keeps its radius-element corner: circle needs iconOnly.
  const shape = $derived(iconOnly ? shapeProp : "default")
  // Without a leading icon (or on an icon-only button) the spinner sits over the label drawn in transparent text, so
  // the width holds. Transparent text (not invisible) keeps the label in the accessibility tree, so the name stays.
  const overlaySpinner = $derived(loading && (iconOnly || !leadingIcon) && !loadingText)
  // With loadingText both labels stay mounted and cross-fade in place (DESIGN.md 11): the idle label carries the leading
  // icon and the loading label the spinner, both start at the cell's start, so the icon turns into the spinner on the same
  // spot. The cell's width is the idle label's box plus a measure of the loading label, each running between 0 and its
  // content on the same clock as the fade, so the button slides to the new width instead of jumping.
  const crossFade = $derived(Boolean(loadingText) && !child && !iconOnly)

  // Loading is aria-disabled, not disabled: focus stays and the button stays in the tab order, and it keeps its colors
  // with a progress cursor. Presses are stopped while loading, and the button is forced to type button, so a press, Enter
  // or Space neither runs the action again nor submits the form. A plain <button> defaults to type="button".
  function stopWhileLoading(event: Event) {
    if (!loading) return
    event.preventDefault()
    event.stopImmediatePropagation()
  }

  // Your own attributes come after the button's, as in React, so a data-slot of your own replaces "button".
  const rootProps = $derived({
    "data-slot": "button",
    "data-variant": variant,
    "data-size": size,
    "data-icon-only": iconOnly || undefined,
    "data-shape": shape === "circle" ? shape : undefined,
    "data-loading": loading || undefined,
    "aria-busy": loading || undefined,
    "aria-disabled": loading || undefined,
    type: child ? type : loading ? "button" : (type ?? "button"),
    disabled,
    class: cn(buttonVariants({ variant, size, iconOnly, shape, fullWidth }), loading && "cursor-progress", className),
    ...rest,
    onclickcapture: stopWhileLoading,
  })
</script>

{#if child}
  {@render child({ props: rootProps })}
{:else}
  <button {...rootProps}>
    {#if crossFade}
      <span data-slot="button-labels" class="relative flex items-center overflow-x-clip [interpolate-size:allow-keywords]">
        <!-- min-w-0: a flex item would otherwise stop at its content while the width moves. -->
        <span
          data-slot="button-label"
          aria-hidden={loading || undefined}
          class={cn("flex min-w-0 items-center transition-[width,opacity] duration-fast ease-standard motion-reduce:transition-opacity", loading && "w-0 opacity-0")}
        >
          <span class={cn("inline-flex shrink-0 items-center", LABEL_GAP[size])}>{@render leadingIcon?.()}{@render children?.()}</span>
        </span>
        <span
          data-slot="button-loading-measure"
          aria-hidden="true"
          class={cn("invisible flex min-w-0 transition-[width] duration-fast ease-standard motion-reduce:transition-none", !loading && "w-0")}
        >
          <span class={cn("inline-flex shrink-0 items-center", LABEL_GAP[size])}><span class={cn("shrink-0", SPINNER_BOX[size])}></span>{loadingText}</span>
        </span>
        <span
          data-slot="button-loading-label"
          aria-hidden={!loading || undefined}
          class={cn("absolute inset-y-0 start-0 flex items-center transition-opacity duration-fast ease-standard", LABEL_GAP[size], !loading && "opacity-0")}
        >
          <ButtonSpinner size={SPINNER_SIZE[size]} paused={!loading} />{loadingText}
        </span>
      </span>
      {@render trailingIcon?.()}
    {:else}
      {#if loading && !overlaySpinner}
        <ButtonSpinner size={SPINNER_SIZE[size]} />
      {:else}
        {@render leadingIcon?.()}
      {/if}
      {#if overlaySpinner}
        <span class="contents text-transparent [&_svg]:opacity-0">{@render children?.()}</span>
        <span data-slot="button-loading" aria-hidden="true" class="absolute inset-0 flex items-center justify-center">
          <ButtonSpinner size={SPINNER_SIZE[size]} />
        </span>
      {:else if loading && loadingText}
        {loadingText}
      {:else}
        {@render children?.()}
      {/if}
      {@render trailingIcon?.()}
    {/if}
  </button>
{/if}
