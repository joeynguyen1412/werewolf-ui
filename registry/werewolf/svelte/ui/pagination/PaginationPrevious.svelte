<script lang="ts">
  import IconChevronLeft from "@tabler/icons-svelte-runes/icons/chevron-left"

  import { cn } from "@/registry/werewolf/lib/utils"
  import { PaginationLink, paginationStepVariants, type PaginationLinkProps } from "."

  let { class: className, children, ...rest }: PaginationLinkProps = $props()
</script>

<PaginationLink {...rest} class={cn(paginationStepVariants(), "gap-xs", className)}>
  <IconChevronLeft size={16} class="rtl:rotate-180" />
  {#if children}{@render children()}{:else}Previous{/if}
</PaginationLink>
