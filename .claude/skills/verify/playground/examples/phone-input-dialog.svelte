<script lang="ts">
  import { AlertDialog, AlertDialogContent, AlertDialogTitle } from "@/registry/werewolf/svelte/ui/alert-dialog"
  import { Dialog, DialogContent, DialogTitle } from "@/registry/werewolf/svelte/ui/dialog"
  import { PhoneInput } from "@/registry/werewolf/svelte/ui/phone-input"
  import { Sheet, SheetContent, SheetTitle } from "@/registry/werewolf/svelte/ui/sheet"

  const layers = {
    Dialog: [Dialog, DialogContent, DialogTitle],
    Sheet: [Sheet, SheetContent, SheetTitle],
    AlertDialog: [AlertDialog, AlertDialogContent, AlertDialogTitle],
  }
  const layer: string = (window as any).scenarioProps?.layer ?? "Dialog"
  const [Root, Content, Title] = layers[layer as keyof typeof layers] ?? []
  let open = $state(true)
</script>

{#if layer === "page"}
  <div class="w-panel-popover p-md">
    <PhoneInput aria-label="Phone" />
  </div>
{:else}
  <Root bind:open>
    <Content>
      <Title>Call me</Title>
      <PhoneInput aria-label="Phone" />
    </Content>
  </Root>
{/if}
