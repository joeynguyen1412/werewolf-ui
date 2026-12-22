<script lang="ts">
  import { getContext } from "svelte"
  import { Dialog as DialogPrimitive } from "bits-ui"

  import { cn } from "@/registry/werewolf/lib/utils"
  import { omitProps } from "@/registry/werewolf/svelte/lib/props"
  import { dialogDescriptionClassName } from "@/registry/werewolf/svelte/ui/dialog"
  import { sheetDescriptionKey, type SheetDescriptionProps } from "."

  let { class: className, children, ...rest }: SheetDescriptionProps = $props()
  // The panel points at this description with aria-describedby only while it is there.
  const register = getContext<(() => () => void) | undefined>(sheetDescriptionKey)
  $effect(() => register?.())
</script>

<DialogPrimitive.Description data-slot="sheet-description" {...rest} class={cn(dialogDescriptionClassName, className)}>
  {#snippet child({ props })}
    <p {...omitProps(props, ["data-state"])}>{@render children?.()}</p>
  {/snippet}
</DialogPrimitive.Description>
