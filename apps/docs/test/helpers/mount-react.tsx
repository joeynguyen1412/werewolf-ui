// Mounts a React component inside the app its scenarios talk to.
import * as React from "react"
import { act } from "react"
import { createRoot } from "react-dom/client"

import { createScenarioApp, type ScenarioApp } from "./scenario-app"
import type { Field } from "./scenarios"

export function mountReact<Props extends object>(render: (props: Props, app: ScenarioApp) => React.ReactNode, initial: Props): Field {
  ;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true
  const root = document.body.appendChild(document.createElement("div"))
  let set!: (props: Record<string, unknown>) => void
  const app = createScenarioApp(props => set(props))
  function App() {
    const [props, setProps] = React.useState(initial)
    set = next => setProps(current => ({ ...current, ...next }))
    return render(props, app)
  }
  const tree = createRoot(root)
  act(() => tree.render(<App />))
  return {
    app,
    set: props => set(props),
    flush: run => act(async () => { await run() }),
    destroy: () => { act(() => tree.unmount()); root.remove() },
  }
}
