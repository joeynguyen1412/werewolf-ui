<script lang="ts">
  import type { Snippet } from "svelte"
  import type { HTMLAttributes } from "svelte/elements"

  let { children, ...rest }: HTMLAttributes<HTMLDivElement> & { children?: Snippet } = $props()
</script>

<div role="group" data-slot="dropdown-menu-group" {...rest}>{@render children?.()}</div>
