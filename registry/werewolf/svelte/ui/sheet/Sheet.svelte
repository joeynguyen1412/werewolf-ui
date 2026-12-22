<script lang="ts">
  import { Dialog } from "@/registry/werewolf/svelte/ui/dialog"
  import type { SheetProps } from "."

  // A sheet is a dialog that slides in from an edge.
  let { open = $bindable(), ...rest }: SheetProps = $props()
</script>

<Dialog {...rest} bind:open />
