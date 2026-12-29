// Mounts a Svelte component inside the app its scenarios talk to. The markup reads the app's props from held and reports
// changes to app.change. Bind a value with a getter and an empty setter, so only the app decides what is stored.
import { flushSync } from "svelte"

import { createScenarioApp } from "../../../../apps/docs/test/helpers/scenario-app"
import type { Field } from "../../../../apps/docs/test/helpers/scenarios"
import { mountSvelte, sv } from "./parity"

export async function mountScenarios(imports: string | string[], markup: string, initial: Record<string, unknown>): Promise<Field> {
  let set!: (props: Record<string, unknown>) => void
  const app = createScenarioApp(props => set(props))
  const source = sv(
    imports,
    markup,
    `let { initial, app, connect }: { initial: Record<string, unknown>; app: any; connect: (set: (props: Record<string, unknown>) => void) => void } = $props()
  // svelte-ignore state_referenced_locally
  let held = $state<Record<string, any>>({ ...initial })
  // svelte-ignore state_referenced_locally
  connect((props) => Object.assign(held, props))`,
  )
  const { destroy } = await mountSvelte(source, { initial, app, connect: (next: typeof set) => { set = next } })
  return { app, set, flush: async run => { await run(); await new Promise<void>(queueMicrotask); flushSync() }, destroy }
}
