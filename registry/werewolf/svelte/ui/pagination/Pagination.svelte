<script lang="ts">
  import { PaginationContent, PaginationEllipsis, PaginationItem, PaginationLink, PaginationNext, PaginationPrevious, paginationRange, type PaginationProps } from "."

  let { page = $bindable(), pageCount, onPageChange, siblingCount = 1, getHref, children, ...rest }: PaginationProps = $props()
  const items = $derived(page === undefined || pageCount === undefined ? [] : paginationRange(page, pageCount, siblingCount))
  // With getHref every page is a link; without it each is a button that sets the page.
  const to = (target: number) =>
    getHref
      ? { href: getHref(target) }
      : {
          onclick: () => {
            page = target
            onPageChange?.(target)
          },
        }
</script>

<nav data-slot="pagination" {...rest} aria-label="Pagination">
  {#if page === undefined || pageCount === undefined}
    {@render children?.()}
  {:else}
    <PaginationContent>
      <PaginationItem><PaginationPrevious disabled={page <= 1} {...to(page - 1)} /></PaginationItem>
      {#each items as item, index (item === "ellipsis" ? -index : item)}
        <PaginationItem>
          {#if item === "ellipsis"}
            <PaginationEllipsis />
          {:else}
            <PaginationLink isActive={item === page} aria-label={`Page ${item}`} {...to(item)}>{item}</PaginationLink>
          {/if}
        </PaginationItem>
      {/each}
      <PaginationItem><PaginationNext disabled={page >= pageCount} {...to(page + 1)} /></PaginationItem>
    </PaginationContent>
  {/if}
</nav>
