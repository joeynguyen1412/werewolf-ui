<script lang="ts">
  import { getContext, setContext } from "svelte"
  import { SvelteMap } from "svelte/reactivity"
  import { Select as SelectPrimitive } from "bits-ui"

  import { agentRegistryKey, selectControl, selectParts, useAgentControl } from "@/registry/werewolf/svelte/lib/agent-control"
  import { selectAgentKey, selectKey, type SelectAgent, type SelectContext, type SelectProps } from "."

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
    get open() {
      return isOpen
    },
    get dir() {
      return dir
    },
    labels,
  })

  // With an AgentBridge on the page, the parts register here and the Select registers with the bridge.
  if (getContext(agentRegistryKey)) {
    const agent: SelectAgent = { parts: selectParts(), trigger: () => null }
    setContext(selectAgentKey, agent)
    useAgentControl(() =>
      selectControl({
        trigger: () => agent.trigger(),
        parts: agent.parts,
        value: current,
        required,
        onSelect: (next) => {
          setValue(next)
          if (isOpen) setOpen(false)
        },
      }),
    )
  }
</script>

<SelectPrimitive.Root type="single" value={current ?? ""} onValueChange={setValue} open={isOpen} onOpenChange={setOpen} {required} {disabled} {name}>
  {@render children?.()}
</SelectPrimitive.Root>
