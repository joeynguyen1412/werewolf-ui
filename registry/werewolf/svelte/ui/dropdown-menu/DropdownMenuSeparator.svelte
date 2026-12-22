<script lang="ts">
  import { cn } from "@/registry/werewolf/lib/utils"
  import { dropdownMenuSeparatorClassName, type DropdownMenuClassProps } from "."

  let { class: className, children: _children, ...rest }: DropdownMenuClassProps = $props()
</script>

<div role="separator" aria-orientation="horizontal" data-slot="dropdown-menu-separator" class={cn(dropdownMenuSeparatorClassName, className)} {...rest}></div>
