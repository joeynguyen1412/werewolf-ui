<script lang="ts">
  import { DropdownMenuShortcut, type DropdownMenuClassProps } from "@/registry/werewolf/svelte/ui/dropdown-menu"

  let props: DropdownMenuClassProps = $props()
</script>

<DropdownMenuShortcut data-slot="context-menu-shortcut" {...props} />
