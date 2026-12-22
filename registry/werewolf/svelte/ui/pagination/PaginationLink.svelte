<script lang="ts">
  import { cn } from "@/registry/werewolf/lib/utils"
  import { paginationLinkVariants, type PaginationLinkProps } from "."

  let { isActive = false, disabled = false, href, class: className, children, ...rest }: PaginationLinkProps = $props()
</script>

{#if href !== undefined}
  <!-- A disabled link has no href, so it can't be followed, and says so with aria-disabled. -->
  <a
    data-slot="pagination-link"
    {...rest}
    aria-current={isActive ? "page" : undefined}
    class={cn(paginationLinkVariants(isActive), className)}
    href={disabled ? undefined : href}
    aria-disabled={disabled || undefined}>{@render children?.()}</a
  >
{:else}
  <button data-slot="pagination-link" {...rest} type="button" aria-current={isActive ? "page" : undefined} class={cn(paginationLinkVariants(isActive), className)} {disabled}>
    {@render children?.()}
  </button>
{/if}
