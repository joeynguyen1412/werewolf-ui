<script lang="ts">
  import { getContext, onDestroy, setContext } from "svelte"

  import { commandGroupKey, commandKey, type CommandContext, type CommandGroupContext, type CommandGroupProps, type Option } from "."

  // A heading over some of a Command's items. Draws nothing here: the Command lists it, with its items.
  let { heading, children }: CommandGroupProps = $props()
  const command = getContext<CommandContext | undefined>(commandKey)
  if (!command) throw new Error("CommandGroup must be inside Command")
  let options = $state.raw<(() => Option)[]>([])
  setContext<CommandGroupContext>(commandGroupKey, {
    register(option) {
      options = [...options, option]
      return () => (options = options.filter((entry) => entry !== option))
    },
  })
  onDestroy(command.register(() => ({ kind: "group", heading, options: options.map((option) => option()) })))
</script>

{@render children?.()}
