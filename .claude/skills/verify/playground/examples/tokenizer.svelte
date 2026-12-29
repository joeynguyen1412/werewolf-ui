<script lang="ts">
  import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/registry/werewolf/svelte/ui/dialog"
  import { Tokenizer } from "@/registry/werewolf/svelte/ui/tokenizer"
  import { createScenarioApp } from "../../../../../apps/docs/test/helpers/scenario-app"

  const initial: Record<string, any> = (window as any).scenarioProps ?? {}
  let held = $state<Record<string, any>>({ ...initial })
  let ownValue = $state<string[] | undefined>(undefined)
  let submits = $state<string[][]>([])
  const set = (next: Record<string, unknown>) => Object.assign(held, next)
  const app = createScenarioApp(set)
  Object.assign(window, { scenarioApp: app, set })
  const controlled = "value" in initial

  function onSubmit(event: SubmitEvent) {
    event.preventDefault()
    const tags = new FormData(event.currentTarget as HTMLFormElement).getAll(held.name ?? "tags").map(String)
    submits = [...submits, tags]
  }
</script>

<form onsubmit={onSubmit}>
  <button type="button" id="prev">Prev</button>
  {#if held.inDialog}
    <Dialog bind:open={() => (held.dialogOpen ?? true), (open) => set({ dialogOpen: open })}>
      <DialogContent>
        <DialogTitle>Tags</DialogTitle>
        <DialogDescription>Edit tags</DialogDescription>
        {#if held.mounted !== false}
          <Tokenizer
            aria-label="Tags"
            size={held.size}
            max={held.max}
            name={held.name}
            disabled={Boolean(held.disabled)}
            placeholder={held.placeholder}
            invalid={Boolean(held.invalid)}
            bind:value={() => (controlled ? (held.value ?? []) : ownValue), (next) => { if (!controlled) ownValue = next }}
            defaultValue={controlled ? undefined : held.defaultValue}
            onValueChange={(next) => app.change("value", next)}
          />
        {/if}
      </DialogContent>
    </Dialog>
  {:else if held.mounted !== false}
    <Tokenizer
      aria-label="Tags"
      size={held.size}
      max={held.max}
      name={held.name}
      disabled={Boolean(held.disabled)}
      placeholder={held.placeholder}
      invalid={Boolean(held.invalid)}
      bind:value={() => (controlled ? (held.value ?? []) : ownValue), (next) => { if (!controlled) ownValue = next }}
      defaultValue={controlled ? undefined : held.defaultValue}
      onValueChange={(next) => app.change("value", next)}
    />
  {/if}
  <button type="button" id="next">Next</button>
  <button type="submit" id="submit">Submit</button>
  <output id="submits">{JSON.stringify(submits)}</output>
  <p id="outside" style="margin-top: 120px">Outside</p>
</form>
