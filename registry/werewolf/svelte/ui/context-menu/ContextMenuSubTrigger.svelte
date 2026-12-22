<script lang="ts">
  import { DropdownMenuSubTrigger, type DropdownMenuSubTriggerProps } from "@/registry/werewolf/svelte/ui/dropdown-menu"

  let props: DropdownMenuSubTriggerProps = $props()
</script>

<DropdownMenuSubTrigger data-slot="context-menu-sub-trigger" {...props} />
