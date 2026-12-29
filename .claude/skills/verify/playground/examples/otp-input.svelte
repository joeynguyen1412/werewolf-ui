<script lang="ts">
  import { OtpInput } from "@/registry/werewolf/svelte/ui/otp-input"
  import { createScenarioApp } from "../../../../../apps/docs/test/helpers/scenario-app"

  const initial: Record<string, any> = (window as any).scenarioProps ?? {}
  let held = $state<Record<string, any>>({ ...initial })
  let ownValue = $state<string | undefined>(undefined)
  let submits = $state<string[]>([])
  const set = (next: Record<string, unknown>) => Object.assign(held, next)
  const app = createScenarioApp(set)
  Object.assign(window, { scenarioApp: app, set })
  const controlled = "value" in initial

  function onSubmit(event: SubmitEvent) {
    event.preventDefault()
    const code = String(new FormData(event.currentTarget as HTMLFormElement).get(held.name ?? "code") ?? "")
    submits = [...submits, code]
  }
</script>

<form onsubmit={onSubmit}>
  <button type="button" id="prev">Prev</button>
  {#if held.mounted !== false}
    <OtpInput
      aria-label="Code"
      length={held.length}
      variant={held.variant}
      pattern={held.pattern}
      size={held.size}
      name={held.name}
      disabled={Boolean(held.disabled)}
      readonly={held.readOnly ? true : undefined}
      required={held.required ? true : undefined}
      invalid={Boolean(held.invalid)}
      bind:value={() => (controlled ? (held.value ?? "") : ownValue), (next) => { if (!controlled) ownValue = next }}
      defaultValue={controlled ? undefined : held.defaultValue}
      onValueChange={(next) => app.change("value", next)}
      onComplete={(code) => app.change("complete", code)}
    />
  {/if}
  <button type="button" id="next">Next</button>
  <button type="submit" id="submit">Submit</button>
  <output id="submits">{JSON.stringify(submits)}</output>
  <p id="outside" style="margin-top: 120px">Outside</p>
</form>
