<script lang="ts">
  import { cn } from "@/registry/werewolf/lib/utils"
  import { skeletonGroupClassName, skeletonGroupStatusClassName, type SkeletonGroupProps } from "."

  let { label = "Loading", class: className, children, ...rest }: SkeletonGroupProps = $props()
</script>

<!-- The status sits next to the busy region, not inside it: some screen readers hold back what changes inside an
     aria-busy region until it is done. -->
<span data-slot="skeleton-group-status" role="status" aria-live="polite" class={skeletonGroupStatusClassName}>{label}</span>
<div {...rest} data-slot="skeleton-group" aria-busy="true" class={cn(skeletonGroupClassName, className)}>{@render children?.()}</div>
