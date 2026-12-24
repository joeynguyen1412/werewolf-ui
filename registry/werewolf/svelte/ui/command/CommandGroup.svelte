<script lang="ts">
  import { getContext, onDestroy, setContext } from "svelte"

  import { orderedParts } from "@/registry/werewolf/svelte/ui/combobox"
  import { commandGroupKey, commandKey, type CommandContext, type CommandGroupContext, type CommandGroupProps, type Option } from "."

  // A heading over some of a Command's items. Draws nothing here: the Command lists it, with its items.
  let { heading, children }: CommandGroupProps = $props()
  const command = getContext<CommandContext | undefined>(commandKey)
  if (!command) throw new Error("CommandGroup must be inside Command")
  const parts = orderedParts<Option>(command.moved)
  setContext<CommandGroupContext>(commandGroupKey, { register: parts.register })
  let marker = $state<HTMLElement>()
  onDestroy(command.register(() => ({ kind: "group", heading, options: parts.list }), () => marker))
</script>

<span hidden bind:this={marker}></span>
{@render children?.()}
