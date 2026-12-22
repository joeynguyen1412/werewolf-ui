<script lang="ts">
  import { DropdownMenuGroup, type DropdownMenuClassProps } from "@/registry/werewolf/svelte/ui/dropdown-menu"

  let props: DropdownMenuClassProps = $props()
</script>

<DropdownMenuGroup data-slot="context-menu-group" {...props} />
