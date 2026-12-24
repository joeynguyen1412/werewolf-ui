<script lang="ts">
  import { getContext, onDestroy } from "svelte"

  import { snippetText } from "./measure.svelte"
  import { comboboxGroupKey, comboboxKey, type ComboboxContext, type ComboboxGroupContext, type ComboboxItemProps } from "."

  // Draws nothing here: Combobox lists the option and draws its content in the list.
  let { value, textValue, disabled = false, children }: ComboboxItemProps = $props()
  const combobox = getContext<ComboboxContext | undefined>(comboboxKey)
  if (!combobox) throw new Error("ComboboxItem must be inside Combobox")
  const group = getContext<ComboboxGroupContext | undefined>(comboboxGroupKey)
  // Read once: the content is drawn off the page to learn its words.
  // svelte-ignore state_referenced_locally
  const drawn = textValue === undefined && children ? snippetText(children) : ""
  const text = $derived(textValue ?? drawn)
  let marker = $state<HTMLElement>()
  onDestroy(combobox.register(() => ({ value, label: children, text, disabled, group: group?.heading }), () => marker))
</script>

<span hidden bind:this={marker}></span>
