<script lang="ts">
  import IconChevronRight from "@tabler/icons-svelte-runes/icons/chevron-right"

  import { cn } from "@/registry/werewolf/lib/utils"
  import { PaginationLink, paginationStepVariants, type PaginationLinkProps } from "."

  let { class: className, children, ...rest }: PaginationLinkProps = $props()
</script>

<PaginationLink {...rest} class={cn(paginationStepVariants(), "gap-xs", className)}>
  {#if children}{@render children()}{:else}Next{/if}
  <IconChevronRight size={16} class="rtl:rotate-180" />
</PaginationLink>
