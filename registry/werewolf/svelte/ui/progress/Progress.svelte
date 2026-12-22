<script lang="ts">
  import { cn } from "@/registry/werewolf/lib/utils"
  import ProgressMeter from "./ProgressMeter.svelte"
  import {
    progressHeaderClassName,
    progressLabelClassName,
    progressShapeWrapperClassName,
    progressState,
    progressValueClassName,
    progressWrapperClassName,
    type ProgressProps,
  } from "."

  // aria-label, aria-labelledby and other attributes go on the progressbar, not on the wrapper around it.
  let { variant = "bar", size = "md", value, max = 100, label, showValue = false, class: className, ...rest }: ProgressProps = $props()

  const uid = $props.id()
  const labelId = `${uid}-label`
  const valueText = $derived(progressState(value, max).valueText)
  const headerValue = $derived(showValue && variant === "bar" && valueText)
  const framed = $derived(Boolean(label) || Boolean(headerValue))
</script>

{#if framed}
  <div data-slot="progress-wrapper" class={cn(variant === "bar" ? progressWrapperClassName : progressShapeWrapperClassName, className)}>
    <div data-slot="progress-header" class={progressHeaderClassName}>
      {#if label}
        <span id={labelId} data-slot="progress-label" class={progressLabelClassName}>{#if typeof label === "function"}{@render label()}{:else}{label}{/if}</span>
      {/if}
      {#if headerValue}<span data-slot="progress-value" aria-hidden="true" class={cn(progressValueClassName, "ms-auto")}>{valueText}</span>{/if}
    </div>
    <ProgressMeter {...rest} {variant} {size} {value} {max} {showValue} labelledby={label ? labelId : undefined} />
  </div>
{:else}
  <ProgressMeter {...rest} {variant} {size} {value} {max} {showValue} class={className} />
{/if}
