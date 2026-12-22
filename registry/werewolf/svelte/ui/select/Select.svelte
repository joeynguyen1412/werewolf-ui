<script lang="ts">
  import { setContext } from "svelte"
  import { SvelteMap } from "svelte/reactivity"
  import { Select as SelectPrimitive } from "bits-ui"

  import { selectKey, type SelectContext, type SelectProps } from "."

  let {
    value = $bindable(),
    defaultValue,
    onValueChange,
    open = $bindable(),
    defaultOpen = false,
    onOpenChange,
    required,
    disabled,
    name,
    dir,
    children,
  }: SelectProps = $props()
  // Uncontrolled, the Select starts from defaultValue and defaultOpen and keeps its own state.
  // svelte-ignore state_referenced_locally
  let ownValue = $state(defaultValue)
  // svelte-ignore state_referenced_locally
  let ownOpen = $state(defaultOpen)
  const current = $derived(value ?? ownValue)
  const isOpen = $derived(open ?? ownOpen)
  const labels = new SvelteMap<string, string>()

  function setValue(next: string) {
    ownValue = next
    value = next
    onValueChange?.(next)
  }
  function setOpen(next: boolean) {
    ownOpen = next
    open = next
    onOpenChange?.(next)
  }
  setContext<SelectContext>(selectKey, {
    get value() {
      return current
    },
    get dir() {
      return dir
    },
    labels,
  })
</script>

<SelectPrimitive.Root type="single" value={current ?? ""} onValueChange={setValue} open={isOpen} onOpenChange={setOpen} {required} {disabled} {name}>
  {@render children?.()}
</SelectPrimitive.Root>
