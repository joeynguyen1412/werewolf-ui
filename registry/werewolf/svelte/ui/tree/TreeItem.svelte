<script lang="ts">
  import { getContext, onDestroy, setContext } from "svelte"

  import { orderedParts, snippetText } from "@/registry/werewolf/svelte/ui/combobox"
  import { treeLevelKey, type TreeEntry, type TreeItemProps, type TreeLevelContext } from "."

  // One item of a Tree. Draws nothing here: the Tree lists it, with any TreeItems nested in it, as rows.
  let { value, label, textValue, icon, trailing, disabled = false, children }: TreeItemProps = $props()
  const level = getContext<TreeLevelContext | undefined>(treeLevelKey)
  if (!level) throw new Error("TreeItem must be inside Tree")

  const nested = orderedParts<TreeEntry>(level.moved)
  setContext<TreeLevelContext>(treeLevelKey, { register: nested.register, moved: level.moved })
  let marker = $state<HTMLElement>()
  // A label snippet is drawn once off the page to learn its words, for typeahead.
  // svelte-ignore state_referenced_locally
  const drawn = textValue === undefined && typeof label === "function" ? snippetText(label) : ""
  onDestroy(
    level.register(() => ({
      value,
      label,
      text: textValue ?? (typeof label === "string" ? label : drawn),
      icon,
      trailing,
      disabled,
      children: nested.list,
    }), () => marker),
  )
</script>

<span hidden bind:this={marker}></span>
{@render children?.()}
