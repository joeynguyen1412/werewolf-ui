<script lang="ts">
  import IconChevronRight from "@tabler/icons-svelte-runes/icons/chevron-right"

  import { cn } from "@/registry/werewolf/lib/utils"
  import { breadcrumbSeparatorClassName, type BreadcrumbPartProps } from "."

  // Decorative: the list already tells screen readers where one step ends.
  let { class: className, children, ...rest }: BreadcrumbPartProps = $props()
</script>

<li {...rest} data-slot="breadcrumb-separator" role="presentation" aria-hidden="true" class={cn(breadcrumbSeparatorClassName, className)}>
  {#if children}{@render children()}{:else}<IconChevronRight size={16} />{/if}
</li>
