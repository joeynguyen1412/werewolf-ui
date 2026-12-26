import { createScenarioApp } from "../../../../apps/docs/test/helpers/scenario-app"
import type { Field } from "../../../../apps/docs/test/helpers/scenarios"
import { change, show } from "./act"

/**
 * Mounts a template inside the app its scenarios talk to. The template reads the app's props from `held` and reports
 * changes to `app.change`.
 */
export function mountScenarios(imports: readonly unknown[], template: string, initial: Record<string, unknown>, fields: Record<string, unknown> = {}): Field {
  const app = createScenarioApp((props) => set(props))
  // A field that is a function reads the app's props as this.held.
  const mounted = show(imports, template, { ...fields, app, held: initial })
  const set = (props: Record<string, unknown>) => change(mounted.fixture, { held: { ...mounted.state.held, ...props } })
  const flush = (run: () => unknown) => {
    run()
    mounted.draw()
  }
  return { app, set, flush, destroy: mounted.destroy }
}
