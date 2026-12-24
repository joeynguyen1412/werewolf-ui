<script lang="ts">
  import type { Component } from "svelte"

  // Draws a test component and lets the test change its items.
  let { component: Part, first }: { component: Component<Record<string, unknown>>; first: string[] } = $props()
  // svelte-ignore state_referenced_locally
  let items = $state.raw(first)
  export function set(next: string[]) {
    items = next
  }
</script>

<Part {items} />
