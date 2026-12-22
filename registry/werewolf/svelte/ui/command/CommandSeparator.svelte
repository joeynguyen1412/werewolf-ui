<script lang="ts">
  import { getContext, onDestroy } from "svelte"

  import { commandKey, type CommandContext } from "."

  // A line between a Command's groups, shown only between entries that match the search.
  const command = getContext<CommandContext | undefined>(commandKey)
  if (!command) throw new Error("CommandSeparator must be inside Command")
  onDestroy(command.register(() => ({ kind: "separator" })))
</script>
