<script lang="ts">
  import { DropdownMenuLabel, type DropdownMenuLabelProps } from "@/registry/werewolf/svelte/ui/dropdown-menu"

  let props: DropdownMenuLabelProps = $props()
</script>

<DropdownMenuLabel data-slot="context-menu-label" {...props} />
