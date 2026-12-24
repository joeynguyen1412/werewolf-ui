<script lang="ts">
  import { getContext, onDestroy } from "svelte"

  import { snippetText } from "@/registry/werewolf/svelte/ui/combobox"
  import { commandGroupKey, commandKey, type CommandContext, type CommandGroupContext, type CommandItemProps, type Option } from "."

  // One action of a Command. Draws nothing here: the Command lists it and draws its content in the list.
  let { value, textValue, keywords, leadingIcon, shortcut, disabled = false, onSelect, children }: CommandItemProps = $props()
  const group = getContext<CommandGroupContext | undefined>(commandGroupKey)
  const command = getContext<CommandContext | undefined>(commandKey)
  if (!command) throw new Error("CommandItem must be inside Command")
  // Read once: the content is drawn off the page to learn its words.
  // svelte-ignore state_referenced_locally
  const drawn = textValue === undefined && children ? snippetText(children) : ""
  const option = (): Option => ({ value, text: textValue ?? drawn, keywords, disabled, label: children, leadingIcon, shortcut, onSelect })
  let marker = $state<HTMLElement>()
  onDestroy(group ? group.register(option, () => marker) : command.register(() => ({ kind: "item", option: option() }), () => marker))
</script>

<span hidden bind:this={marker}></span>
