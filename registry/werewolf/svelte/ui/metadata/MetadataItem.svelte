<script lang="ts">
  import { getContext } from "svelte"

  import { cn } from "@/registry/werewolf/lib/utils"
  import {
    metadataIconClassName,
    metadataItemVariants,
    metadataLabelContentClassName,
    metadataLabelVariants,
    metadataOrientationKey,
    metadataValueVariants,
    type MetadataItemProps,
    type MetadataOrientation,
  } from "."

  let { label, orientation: orientationProp, class: className, children, leadingIcon, ...rest }: MetadataItemProps = $props()
  const list = getContext<(() => MetadataOrientation) | undefined>(metadataOrientationKey)
  // A dt and a dd are only valid inside a dl.
  if (!list) throw new Error("MetadataItem must be inside a Metadata")
  const orientation = $derived(orientationProp ?? list())
</script>

<div data-slot="metadata-item" {...rest} data-orientation={orientation} class={cn(metadataItemVariants({ orientation, list: list() }), className)}>
  <dt data-slot="metadata-label" class={metadataLabelVariants({ orientation })}>
    <span data-slot="metadata-label-content" class={metadataLabelContentClassName}>
      {#if leadingIcon}<span data-slot="metadata-icon" aria-hidden="true" class={metadataIconClassName}>{@render leadingIcon()}</span>{/if}
      {#if typeof label === "function"}{@render label()}{:else}{label}{/if}
    </span>
  </dt>
  <dd data-slot="metadata-value" class={metadataValueVariants({ orientation })}>{@render children?.()}</dd>
</div>
