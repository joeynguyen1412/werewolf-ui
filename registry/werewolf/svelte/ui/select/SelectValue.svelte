<script lang="ts">
  import { getContext, onMount } from "svelte"

  import { cn } from "@/registry/werewolf/lib/utils"
  import { selectAgentKey, selectKey, type SelectAgent, type SelectContext, type SelectValueProps } from "."

  // A long value ends in an ellipsis on one line instead of wrapping inside a narrow trigger. The option's text shows
  // once the list has drawn it; until then the value itself does, so name the values as they read.
  let { placeholder, class: className }: SelectValueProps = $props()
  const select = getContext<SelectContext>(selectKey)
  const agent = getContext<SelectAgent | undefined>(selectAgentKey)
  onMount(() => {
    const text = (placeholder ?? "").replace(/\s+/g, " ").trim()
    if (agent && text) return agent.parts.bridge.registerPlaceholder(text)
  })
  const shown = $derived(select.value ? (select.labels.get(select.value) ?? select.value) : placeholder)
</script>

<span data-slot="select-value" class={cn("min-w-0 truncate", className)}><span style="pointer-events: none;">{shown ?? ""}</span></span>
