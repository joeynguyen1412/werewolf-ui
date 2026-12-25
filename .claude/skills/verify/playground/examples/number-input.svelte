<script lang="ts">
  import { NumberInput } from "@/registry/werewolf/svelte/ui/number-input"

  let props = $state<Record<string, any>>({ value: 0 })
  const calls: unknown[] = []
  Object.assign(window, { calls, set: (next: Record<string, unknown>) => Object.assign(props, next) })
</script>

<NumberInput {...props} bind:value={props.value} onValueChange={(value) => calls.push(value)} />
