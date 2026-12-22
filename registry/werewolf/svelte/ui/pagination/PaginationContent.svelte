<script lang="ts">
  import { cn } from "@/registry/werewolf/lib/utils"
  import { paginationContentClassName, type PaginationPartProps } from "."

  let { class: className, children, ...rest }: PaginationPartProps = $props()
</script>

<ul data-slot="pagination-content" {...rest} class={cn(paginationContentClassName, className)}>{@render children?.()}</ul>
