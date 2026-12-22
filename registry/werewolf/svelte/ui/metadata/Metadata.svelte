<script lang="ts">
  import { setContext } from "svelte"

  import { cn } from "@/registry/werewolf/lib/utils"
  import { metadataOrientationKey, metadataVariants, type MetadataProps } from "."

  let { orientation = "horizontal", class: className, children, ...rest }: MetadataProps = $props()
  setContext(metadataOrientationKey, () => orientation)
</script>

<dl data-slot="metadata" {...rest} data-orientation={orientation} class={cn(metadataVariants({ orientation }), className)}>{@render children?.()}</dl>
