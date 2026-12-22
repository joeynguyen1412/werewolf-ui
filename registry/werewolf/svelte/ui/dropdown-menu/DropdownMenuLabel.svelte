<script lang="ts">
  import { cn } from "@/registry/werewolf/lib/utils"
  import { dropdownMenuInsetClassName, dropdownMenuLabelClassName, type DropdownMenuLabelProps } from "."

  let { inset = false, class: className, child, children, ...rest }: DropdownMenuLabelProps = $props()
  const labelProps = $derived({ "data-slot": "dropdown-menu-label", class: cn(dropdownMenuLabelClassName, inset && dropdownMenuInsetClassName, className), ...rest })
</script>

{#if child}{@render child({ props: labelProps })}{:else}<div {...labelProps}>{@render children?.()}</div>{/if}
