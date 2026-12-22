<script lang="ts">
  import { cn } from "@/registry/werewolf/lib/utils"
  import MarkSwap from "@/registry/werewolf/svelte/lib/mark-swap.svelte"
  import { SORT_ICONS, tableHeadVariants, tableSortButtonClassName, type SortDirection, type TableHeadProps } from "."

  // Column headers default to scope="col", so screen readers read them with each cell. aria-sort only on the column
  // the table is sorted by.
  let { align, numeric, fit, scope = "col", sortDirection, onSort, class: className, children: content, ...rest }: TableHeadProps = $props()
</script>

<th
  {...rest}
  data-slot="table-head"
  {scope}
  aria-sort={sortDirection && sortDirection !== "none" ? sortDirection : undefined}
  class={cn(tableHeadVariants({ align, numeric, fit }), className)}
>
  {#if onSort}
    <button type="button" data-slot="table-sort" class={tableSortButtonClassName} onclick={onSort}>
      {@render content?.()}
      <MarkSwap mark={sortDirection ?? "none"}>
        {#snippet children(mark)}
          {#each [SORT_ICONS[mark as SortDirection]] as Icon (mark)}<Icon size={16} aria-hidden="true" />{/each}
        {/snippet}
      </MarkSwap>
    </button>
  {:else}
    {@render content?.()}
  {/if}
</th>
