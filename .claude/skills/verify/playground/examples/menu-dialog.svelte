<script lang="ts">
  import { AlertDialog, AlertDialogContent, AlertDialogTitle } from "@/registry/werewolf/svelte/ui/alert-dialog"
  import { ContextMenu, ContextMenuContent, ContextMenuItem, ContextMenuSub, ContextMenuSubContent, ContextMenuSubTrigger, ContextMenuTrigger } from "@/registry/werewolf/svelte/ui/context-menu"
  import { Dialog, DialogContent, DialogTitle } from "@/registry/werewolf/svelte/ui/dialog"
  import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSub, DropdownMenuSubContent, DropdownMenuSubTrigger, DropdownMenuTrigger } from "@/registry/werewolf/svelte/ui/dropdown-menu"
  import { Sheet, SheetContent, SheetTitle } from "@/registry/werewolf/svelte/ui/sheet"

  const layers: Record<string, any[]> = {
    Dialog: [Dialog, DialogContent, DialogTitle],
    Sheet: [Sheet, SheetContent, SheetTitle],
    AlertDialog: [AlertDialog, AlertDialogContent, AlertDialogTitle],
  }
  const { layer = "Dialog", nonModal = false, keep = false, menuId } = (window as any).scenarioProps ?? {}
  // What the menus told the app. With keep, the app holds them open against a press outside.
  const calls: unknown[] = []
  const outside = (event: Event) => {
    calls.push("outside")
    if (keep) event.preventDefault()
  }
  const [Root, Content, Title] = layers[layer] ?? layers.Dialog
  let open = $state(false)
  let second = $state(false)
  let mounted = $state(true)
  let clicks = $state(0)
  let menusShown = $state(true)
  Object.assign(window, {
    calls,
    app: { open: (value: boolean) => (open = value), second: (value: boolean) => (second = value), unmount: () => (mounted = false), menus: (value: boolean) => (menusShown = value) },
  })
</script>

{#snippet items(Item: any, Sub: any, SubTrigger: any, SubContent: any)}
  <Item>One</Item>
  <Sub>
    <SubTrigger>More</SubTrigger>
    <SubContent>
      <Item>Deep</Item>
    </SubContent>
  </Sub>
  <Item onSelect={() => (second = true)}>Open second</Item>
  <Item onSelect={() => (open = false)}>Close layer</Item>
{/snippet}

{#snippet menus()}
  {#if menusShown}
  <div class="flex gap-md">
    <button type="button" onclick={() => clicks++}>Inside</button>
    <DropdownMenu modal={!nonModal} onOpenChange={(value) => calls.push(value)}>
      <DropdownMenuTrigger>Menu</DropdownMenuTrigger>
      <DropdownMenuContent id={menuId} onInteractOutside={outside}>{@render items(DropdownMenuItem, DropdownMenuSub, DropdownMenuSubTrigger, DropdownMenuSubContent)}</DropdownMenuContent>
    </DropdownMenu>
    <ContextMenu modal={!nonModal} onOpenChange={(value) => calls.push(value)}>
      <ContextMenuTrigger aria-label="Area">Area</ContextMenuTrigger>
      <ContextMenuContent onInteractOutside={outside}>{@render items(ContextMenuItem, ContextMenuSub, ContextMenuSubTrigger, ContextMenuSubContent)}</ContextMenuContent>
    </ContextMenu>
  </div>
  {/if}
{/snippet}

<div class="h-[200vh] p-md">
  <button type="button" data-testid="page" onclick={() => clicks++}>Page button</button>
  <button type="button" onclick={() => (open = true)}>Open layer</button>
  <output data-testid="clicks">{clicks}</output>
  {#if mounted}
    {#if layer === "page"}
      {@render menus()}
    {:else}
      <Root bind:open>
        <Content aria-describedby={undefined}>
          <Title>First</Title>
          {@render menus()}
        </Content>
      </Root>
    {/if}
    <Dialog bind:open={second}>
      <DialogContent aria-describedby={undefined}>
        <DialogTitle>Second</DialogTitle>
      </DialogContent>
    </Dialog>
  {/if}
</div>
