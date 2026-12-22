<script lang="ts">
  import { cn } from "@/registry/werewolf/lib/utils"
  import { paginationContentClassName, type PaginationPartProps } from "."

  let { class: className, children, ...rest }: PaginationPartProps = $props()
</script>

<ul {...rest} data-slot="pagination-content" class={cn(paginationContentClassName, className)}>{@render children?.()}</ul>
