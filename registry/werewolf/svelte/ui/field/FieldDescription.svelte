<script lang="ts">
  import { cn } from "@/registry/werewolf/lib/utils"
  import { fieldDescriptionClassName, type FieldTextProps } from "."
  import { useFieldText } from "./text.svelte"

  let { class: className, children, ...rest }: FieldTextProps = $props()
  const text = useFieldText("description")
</script>

<!-- With no text the children wait in an empty hidden span, so the description comes back as soon as they have some. -->
{#if text.shown}
  <p data-slot="field-description" {...rest} id={text.field.descriptionId} class={cn(fieldDescriptionClassName, className)} {@attach text.hold}>{@render children?.()}</p>
{:else}
  <span hidden {@attach text.hold}>{@render children?.()}</span>
{/if}
