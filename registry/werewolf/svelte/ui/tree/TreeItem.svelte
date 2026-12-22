<script lang="ts">
  import { getContext, onDestroy, setContext } from "svelte"

  import { snippetText } from "@/registry/werewolf/svelte/ui/combobox"
  import { treeLevelKey, type TreeEntry, type TreeItemProps, type TreeLevelContext } from "."

  // One item of a Tree. Draws nothing here: the Tree lists it, with any TreeItems nested in it, as rows.
  let { value, label, textValue, icon, trailing, disabled = false, children }: TreeItemProps = $props()
  const level = getContext<TreeLevelContext | undefined>(treeLevelKey)
  if (!level) throw new Error("TreeItem must be inside Tree")

  let nested = $state.raw<(() => TreeEntry)[]>([])
  setContext<TreeLevelContext>(treeLevelKey, {
    register(entry) {
      nested = [...nested, entry]
      return () => (nested = nested.filter((item) => item !== entry))
    },
  })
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
      children: nested.map((entry) => entry()),
    })),
  )
</script>

{@render children?.()}
