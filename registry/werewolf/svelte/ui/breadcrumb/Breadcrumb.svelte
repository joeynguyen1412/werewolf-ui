<script lang="ts">
  import type { Snippet } from "svelte"
  import type { HTMLAttributes } from "svelte/elements"

  let { children, ...rest }: { children?: Snippet } & HTMLAttributes<HTMLElement> = $props()
</script>

<!-- Named Breadcrumb unless aria-label says otherwise. -->
<nav aria-label="Breadcrumb" data-slot="breadcrumb" {...rest}>{@render children?.()}</nav>
