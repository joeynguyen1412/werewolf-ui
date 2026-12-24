<script lang="ts">
  import { DropdownMenuSub, type DropdownMenuSubProps } from "@/registry/werewolf/svelte/ui/dropdown-menu"

  let { open = $bindable(), ...rest }: DropdownMenuSubProps = $props()
</script>

<DropdownMenuSub {...rest} bind:open />
