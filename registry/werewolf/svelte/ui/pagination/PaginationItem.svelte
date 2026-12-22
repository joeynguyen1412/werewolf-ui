<script lang="ts">
  import type { PaginationPartProps } from "."

  let { children, ...rest }: PaginationPartProps = $props()
</script>

<li {...rest} data-slot="pagination-item">{@render children?.()}</li>
