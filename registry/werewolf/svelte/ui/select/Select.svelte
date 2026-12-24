<script lang="ts">
  import { getContext, setContext, tick } from "svelte"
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
  let trigger = $state<HTMLElement | null>(null)
  // svelte-ignore state_referenced_locally
  const initialValue = current ?? ""

  function setValue(next: string) {
    // From here on the prop holds it, so an app that sets the prop back to undefined clears it.
    ownValue = undefined
    value = next
    onValueChange?.(next)
  }
  function pick(next: string) {
    if (next === current) return
    setValue(next)
    announce()
  }
  // A form that listens for input or change hears a pick, as it would from a native control.
  async function announce() {
    await tick()
    const form = (trigger as HTMLButtonElement | null)?.form
    const input = name ? [...(form?.elements ?? [])].find((control) => control instanceof HTMLInputElement && control.name === name) : undefined
    for (const type of ["input", "change"]) input?.dispatchEvent(new Event(type, { bubbles: true }))
  }
  // A form reset puts it back to what it started with, as a native control goes back to its default.
  $effect(() => {
    const page = trigger?.getRootNode()
    const reset = (event: Event) => {
      if (event.defaultPrevented || event.target !== (trigger as HTMLButtonElement | null)?.form) return
      if ((current ?? "") !== initialValue) setValue(initialValue)
    }
    page?.addEventListener("reset", reset)
    return () => page?.removeEventListener("reset", reset)
  })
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
    options: new Set(),
    pick,
    get trigger() {
      return trigger
    },
    set trigger(element) {
      trigger = element
    },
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
          pick(next)
          if (isOpen) setOpen(false)
        },
      }),
    )
  }
</script>

<SelectPrimitive.Root type="single" value={current ?? ""} onValueChange={pick} open={isOpen} onOpenChange={setOpen} {required} {disabled} {name}>
  {@render children?.()}
</SelectPrimitive.Root>
