<script lang="ts">
  import { DropdownMenuSeparator, type DropdownMenuClassProps } from "@/registry/werewolf/svelte/ui/dropdown-menu"

  let props: DropdownMenuClassProps = $props()
</script>

<DropdownMenuSeparator data-slot="context-menu-separator" {...props} />
