<script lang="ts">
  import { Toaster, ToastAction, toast } from "@/registry/werewolf/svelte/ui/toast"

  let pressed = $state("none")
</script>

{#snippet undo()}<ToastAction altText="Undo from History">Undo</ToastAction>{/snippet}

<div class="flex min-h-dvh flex-col items-start gap-md p-md">
  <output data-testid="pressed">{pressed}</output>
  <button type="button" onclick={() => toast({ title: "Saved", action: undo })}>Show toast</button>
  <button type="button" class="fixed inset-x-0 bottom-0 h-element-xl bg-background-surface" onclick={() => (pressed = "nav")}>Bottom bar</button>
  <Toaster position="bottom-center" class="pb-[calc(var(--spacing-lg)+var(--size-element-xl))]" />
</div>
