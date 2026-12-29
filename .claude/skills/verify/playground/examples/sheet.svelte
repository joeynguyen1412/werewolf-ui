<script lang="ts">
  import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/registry/werewolf/svelte/ui/dialog"
  import { Sheet, SheetClose, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle, SheetTrigger } from "@/registry/werewolf/svelte/ui/sheet"
  import { createScenarioApp } from "../../../../../apps/docs/test/helpers/scenario-app"

  let props = $state<Record<string, any>>({ open: false, nestedOpen: false, mounted: true, ...(window as any).scenarioProps })
  const set = (next: Record<string, unknown>) => Object.assign(props, next)
  const app = createScenarioApp(set)
  Object.assign(window, { scenarioApp: app, set })
</script>

{#if props.mounted !== false}
  <div>
    <div class="sticky top-0 flex gap-sm">
      <button type="button" id="outside-before">Outside before</button>
      <Sheet
        open={props.uncontrolled ? undefined : Boolean(props.open)}
        defaultOpen={props.defaultOpen}
        modal={props.modal ?? true}
        onOpenChange={(value) => app.change("open", value)}
      >
        <SheetTrigger id="sheet-trigger">Open sheet</SheetTrigger>
        <SheetContent
          side={props.side ?? "bottom"}
          size={props.size ?? "md"}
          swipeToDismiss={props.swipeToDismiss ?? true}
          showCloseButton={props.showCloseButton ?? true}
          class={props.instant ? "transition-none! animate-none!" : undefined}
        >
          {#snippet header()}
            <SheetHeader>
              <SheetTitle>Edit details</SheetTitle>
              <SheetDescription>Review and update settings.</SheetDescription>
            </SheetHeader>
          {/snippet}
          <input id="sheet-input" aria-label="Sheet name" />
          <div data-sheet-swipe-ignore id="swipe-ignore">Blocked drag area</div>
          <p id="selectable-text">Selectable content inside the sheet body.</p>
          {#if props.nested}
            <Dialog open={Boolean(props.nestedOpen)} onOpenChange={(value) => app.change("nestedOpen", value)}>
              <DialogTrigger id="nested-trigger">Open nested</DialogTrigger>
              <DialogContent class={props.instant ? "transition-none! animate-none!" : undefined}>
                <DialogHeader>
                  <DialogTitle>Nested dialog</DialogTitle>
                  <DialogDescription>Nested overlay content.</DialogDescription>
                </DialogHeader>
                <input id="nested-input" aria-label="Nested name" />
              </DialogContent>
            </Dialog>
          {/if}
          {#if props.tall}
            {#each Array.from({ length: 24 }, (_, i) => i) as i}
              <p data-tall-row={i}>Row {i + 1} with enough content to overflow the resting detent.</p>
            {/each}
          {/if}
          {#snippet footer()}
            <SheetFooter>
              <SheetClose id="sheet-close">Done</SheetClose>
            </SheetFooter>
          {/snippet}
        </SheetContent>
      </Sheet>
      <button type="button" id="outside-after">Outside after</button>
    </div>
    {#if props.pageTall}
      <div style="height: 2000px" aria-hidden="true"></div>
    {/if}
  </div>
{/if}
