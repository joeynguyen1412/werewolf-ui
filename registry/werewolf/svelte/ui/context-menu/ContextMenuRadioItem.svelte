<script lang="ts">
  import { DropdownMenuRadioItem, type DropdownMenuRadioItemProps } from "@/registry/werewolf/svelte/ui/dropdown-menu"

  let props: DropdownMenuRadioItemProps = $props()
</script>

<DropdownMenuRadioItem data-slot="context-menu-radio-item" {...props} />
