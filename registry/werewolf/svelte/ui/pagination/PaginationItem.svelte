<script lang="ts">
  import type { PaginationPartProps } from "."

  let { children, ...rest }: PaginationPartProps = $props()
</script>

<li data-slot="pagination-item" {...rest}>{@render children?.()}</li>
