<script lang="ts">
  import { Button } from "@/registry/werewolf/svelte/ui/button"
  import { Dialog, DialogContent, DialogTitle } from "@/registry/werewolf/svelte/ui/dialog"
  import { Popover, PopoverClose, PopoverContent, PopoverTrigger } from "@/registry/werewolf/svelte/ui/popover"
  import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/registry/werewolf/svelte/ui/select"

  const { modal = true, layer = "page", keep = false } = (window as { scenarioProps?: { modal?: boolean; layer?: "page" | "Dialog"; keep?: boolean } }).scenarioProps ?? {}
  let clicks = $state(0)
  let selectValue = $state<string | undefined>(undefined)
</script>

{#snippet controls()}
  <div class="flex flex-col items-start gap-lg">
    <div class="flex items-center gap-md">
      <Select bind:value={selectValue}>
        <SelectTrigger aria-label="Role" class="w-44">
          <SelectValue placeholder="Choose a role" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="viewer">Viewer</SelectItem>
          <SelectItem value="editor">Editor</SelectItem>
          <SelectItem value="admin">Admin</SelectItem>
        </SelectContent>
      </Select>

      <Popover {modal}>
        <PopoverTrigger>
          {#snippet child({ props })}
            <Button {...props} variant="secondary">Share</Button>
          {/snippet}
        </PopoverTrigger>
        <PopoverContent aria-label="Share this project" onInteractOutside={(event) => keep && event.preventDefault()}>
          <p class="mb-sm text-sm">Share link</p>
          <PopoverClose>
            {#snippet child({ props })}
              <Button {...props} size="sm">Done</Button>
            {/snippet}
          </PopoverClose>
        </PopoverContent>
      </Popover>
    </div>

    <button type="button" data-testid="behind" class="fixed start-md top-80" onclick={() => clicks++}>Behind</button>
  </div>
{/snippet}

<div class="min-h-[150vh] p-md">
  <output data-testid="clicks">{clicks}</output>
  <output data-testid="selected">{selectValue ?? ""}</output>
  {#if layer === "Dialog"}
    <Dialog open={true}>
      <DialogContent aria-describedby={undefined}>
        <DialogTitle>Layer</DialogTitle>
        {@render controls()}
      </DialogContent>
    </Dialog>
  {:else}
    {@render controls()}
  {/if}
</div>
