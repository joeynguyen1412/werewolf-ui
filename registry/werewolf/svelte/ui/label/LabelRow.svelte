<script lang="ts">
  import { cn } from "@/registry/werewolf/lib/utils"
  import Label from "./Label.svelte"
  import {
    choiceLabelColorClassName,
    labelDescriptionClassName,
    labelRowClassName,
    labelRowControlClassName,
    labelRowSizeClassName,
    labelRowTextClassName,
    type LabelRowProps,
  } from "."

  // A checkbox, radio or switch with its label after it and an optional description under it. The description sits
  // outside the <label>, so it describes the control instead of joining its name.
  let { id, label, description, descriptionId, required, requiredText, disabled, size = "md", class: className, children }: LabelRowProps = $props()
</script>

<div data-slot="label-row" class={cn(labelRowClassName, labelRowSizeClassName[size], className)}>
  <span class={labelRowControlClassName}>{@render children()}</span>
  <div class={labelRowTextClassName}>
    <Label for={id} {required} {requiredText} {disabled} class={cn(choiceLabelColorClassName, labelRowSizeClassName[size] || undefined)}>
      {#if typeof label === "function"}{@render label()}{:else}{label}{/if}
    </Label>
    {#if description}
      <p id={descriptionId} data-slot="label-description" class={cn(labelDescriptionClassName, labelRowSizeClassName[size])}>
        {#if typeof description === "function"}{@render description()}{:else}{description}{/if}
      </p>
    {/if}
  </div>
</div>
