<script lang="ts">
  import IconInfoCircle from "@tabler/icons-svelte-runes/icons/info-circle"

  import { cn } from "@/registry/werewolf/lib/utils"
  import { Tooltip } from "@/registry/werewolf/svelte/ui/tooltip"
  import {
    labelClassName,
    labelGroupClassName,
    labelIconClassName,
    labelInfoClassName,
    labelMarkerClassName,
    labelOptionalClassName,
    type LabelProps,
  } from "."

  let {
    disabled = false,
    required = false,
    optional = false,
    requiredText = "Required",
    optionalText = "Optional",
    tooltip,
    tooltipLabel,
    for: htmlFor,
    class: className,
    children,
    leadingIcon,
    "data-slot": slot,
    ...rest
  }: LabelProps & { "data-slot"?: string } = $props()
  // The tooltip opens on hover and focus, and a press toggles it, so it also opens on touch screens, where nothing hovers.
  let open = $state(false)
  function toggle(event: MouseEvent) {
    // The primitive closes the tooltip on a press; a press here toggles it instead.
    event.preventDefault()
    open = !open
  }
</script>

{#snippet text()}
  {#if leadingIcon}<span data-slot="label-icon" aria-hidden="true" class={labelIconClassName}>{@render leadingIcon()}</span>{/if}
  {@render children?.()}
  <!-- Hidden from screen readers: the control's required attribute says it once, in their words. -->
  {#if required}<span data-slot="label-marker" aria-hidden="true" class={labelMarkerClassName}>{requiredText}</span>{/if}
  {#if optional}<span data-slot="label-optional" class={labelOptionalClassName}>{optionalText}</span>{/if}
{/snippet}

{#if !tooltip}
  <label {...rest} data-slot={slot ?? "label"} data-disabled={disabled ? "" : undefined} for={htmlFor} class={cn(labelClassName, className)}>{@render text()}</label>
{:else}
  <!-- The info button stays outside the <label>, or its name would become part of the control's name. A data-slot
       passed in (FieldLabel's) goes on the outer element, so a Field lays out the label and its button as one part. -->
  <span data-slot={slot ?? "label"} class={cn(labelGroupClassName, className)}>
    <label data-slot="label-text" {...rest} data-disabled={disabled ? "" : undefined} for={htmlFor} class={labelClassName}>{@render text()}</label>
    <Tooltip bind:open content={tooltip}>
      {#snippet child({ props })}
        <button {...props} type="button" data-slot="label-info" aria-label={tooltipLabel} class={labelInfoClassName} onclick={toggle}>
          <IconInfoCircle size={16} />
        </button>
      {/snippet}
    </Tooltip>
  </span>
{/if}
