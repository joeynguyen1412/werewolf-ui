<script lang="ts">
  import { DropdownMenuRadioGroup, type DropdownMenuRadioGroupProps } from "@/registry/werewolf/svelte/ui/dropdown-menu"

  let { value = $bindable(), ...rest }: DropdownMenuRadioGroupProps = $props()
</script>

<DropdownMenuRadioGroup data-slot="context-menu-radio-group" {...rest} bind:value />
