<script lang="ts">
  import { Switch } from "@/registry/werewolf/svelte/ui/switch"

  let on = $state<boolean>()
</script>

<form class="flex flex-col gap-md">
  <Switch bind:checked={on} label="Wi-Fi" />
  <output data-testid="state">{String(on)}</output>
</form>
