<script lang="ts">
  import { DropdownMenuItem, type DropdownMenuItemProps } from "@/registry/werewolf/svelte/ui/dropdown-menu"

  let props: DropdownMenuItemProps = $props()
</script>

<DropdownMenuItem data-slot="context-menu-item" {...props} />
