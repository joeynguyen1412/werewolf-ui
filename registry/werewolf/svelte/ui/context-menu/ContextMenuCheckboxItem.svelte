<script lang="ts">
  import { DropdownMenuCheckboxItem, type DropdownMenuCheckboxItemProps } from "@/registry/werewolf/svelte/ui/dropdown-menu"

  let { checked = $bindable(false), indeterminate = $bindable(false), ...rest }: DropdownMenuCheckboxItemProps = $props()
</script>

<DropdownMenuCheckboxItem data-slot="context-menu-checkbox-item" {...rest} bind:checked bind:indeterminate />
