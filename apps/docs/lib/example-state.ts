import * as React from "react"

import { exampleHandlers } from "@/lib/example-scope"

/**
 * The state behind one live preview: an overlay or toast shown by state, the command palette, a dismissible alert and
 * the last chosen command. The component page and each card on the components index own one each.
 */
export function useExampleValues(initialOpen: boolean) {
  const [open, setOpen] = React.useState(initialOpen)
  const [commandOpen, setCommandOpen] = React.useState(false)
  const [alertVisible, setAlertVisible] = React.useState(true)
  const [selectedCommand, setSelectedCommand] = React.useState("")
  const values = {
    ...exampleHandlers,
    open,
    setOpen,
    commandOpen,
    setCommandOpen,
    openCommand: () => setCommandOpen(true),
    dismissAlert: () => setAlertVisible(false),
    selectCommand: (value: string) => setSelectedCommand(value),
  }
  return { values, alertVisible, setAlertVisible, selectedCommand }
}
