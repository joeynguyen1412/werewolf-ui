<script lang="ts">
  import { RichTextEditor } from "@/registry/werewolf/svelte/ui/rich-text-editor"
  import { createScenarioApp } from "../../../../../apps/docs/test/helpers/scenario-app"

  const initial: Record<string, any> = (window as any).scenarioProps ?? {}
  let held = $state<Record<string, any>>({ ...initial })
  let ownValue = $state<string | undefined>(undefined)
  let sent = $state(0)
  const set = (next: Record<string, unknown>) => Object.assign(held, next)
  const app = createScenarioApp(set)
  Object.assign(window, { scenarioApp: app, set })
  const controlled = "value" in initial

  function onKeydown(event: KeyboardEvent) {
    if (held.sendOnEnter && event.key === "Enter" && !event.isComposing && event.keyCode !== 229) {
      event.preventDefault()
      sent++
      app.change("send", sent)
    }
  }
</script>

<form onsubmit={(event) => event.preventDefault()}>
  <!-- svelte-ignore a11y_no_static_element_interactions -->
  <div onkeydown={onKeydown}>
    {#if held.mounted !== false}
      <RichTextEditor
        aria-label="Notes"
        bind:value={() => (controlled ? (held.value ?? "") : ownValue), (next) => { if (!controlled) ownValue = next }}
        defaultValue={controlled ? undefined : held.defaultValue}
        placeholder={held.placeholder}
        toolbar={held.toolbar}
        disabled={Boolean(held.disabled)}
        readOnly={Boolean(held.readOnly)}
        maxlength={held.maxLength}
        showCount={Boolean(held.showCount)}
        onValueChange={(html) => app.change("value", html)}
      />
    {/if}
  </div>
  <output id="sent-count">{sent}</output>
  <button type="button" id="next">Next</button>
</form>
