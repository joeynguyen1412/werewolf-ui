<script lang="ts">
  import IconDots from "@tabler/icons-svelte-runes/icons/dots"

  import { cn } from "@/registry/werewolf/lib/utils"
  import { paginationEllipsisClassName, type PaginationPartProps } from "."

  // Stands for the pages left out. Decorative: the page numbers around it say where the gap is.
  let { class: className, children: _children, ...rest }: PaginationPartProps = $props()
</script>

<span data-slot="pagination-ellipsis" {...rest} aria-hidden="true" class={cn(paginationEllipsisClassName, className)}><IconDots size={16} /></span>
