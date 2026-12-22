<script lang="ts">
  import { DropdownMenuSubContent, type DropdownMenuSubContentProps } from "@/registry/werewolf/svelte/ui/dropdown-menu"

  let props: DropdownMenuSubContentProps = $props()
</script>

<DropdownMenuSubContent data-slot="context-menu-sub-content" {...props} />
