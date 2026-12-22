<script lang="ts">
  import { cn } from "@/registry/werewolf/lib/utils"
  import { separatorLabelClassName, separatorLineClassName, separatorVariants, separatorWrapperClassName, type SeparatorProps } from "."

  let { orientation = "horizontal", decorative = true, label, class: className, ...rest }: SeparatorProps = $props()
  // Only a horizontal line takes a label.
  const labelled = $derived(orientation === "horizontal" && Boolean(label))
</script>

<!-- A decorative line has no role. A semantic one is a separator; horizontal is its implicit orientation, so only a
     vertical one says which way it runs. -->
<div
  {...rest}
  data-slot="separator"
  data-orientation={orientation}
  role={decorative ? "none" : "separator"}
  aria-orientation={!decorative && orientation === "vertical" ? "vertical" : undefined}
  class={labelled ? cn(separatorWrapperClassName, className) : cn(separatorVariants({ orientation }), className)}
>
  {#if labelled}
    <span data-slot="separator-line" class={separatorLineClassName}></span>
    <span data-slot="separator-label" class={separatorLabelClassName}>{#if typeof label === "function"}{@render label()}{:else}{label}{/if}</span>
    <span data-slot="separator-line" class={separatorLineClassName}></span>
  {/if}
</div>
