import * as React from "react"

import { localizeData } from "@/lib/dictionaries/samples"
import { exampleHandlers } from "@/lib/example-scope"
import type { Lang } from "@/lib/i18n"

/**
 * The state behind one live preview: an overlay or toast shown by state, the command palette, a dismissible alert and
 * the last chosen command. The component page and each card on the components index own one each.
 */
export function useExampleValues(initialOpen: boolean, lang: Lang = "en") {
  const [open, setOpen] = React.useState(initialOpen)
  const [commandOpen, setCommandOpen] = React.useState(false)
  const [alertVisible, setAlertVisible] = React.useState(true)
  const [selectedCommand, setSelectedCommand] = React.useState("")
  const [destination, setDestination] = React.useState("#home")
  const [menuPinned, setMenuPinned] = React.useState(false)
  const [menuSort, setMenuSort] = React.useState("name")
  const handlers = React.useMemo(() => localizeData(exampleHandlers, lang), [lang])
  const values = {
    ...handlers,
    destination,
    selectDestination: (event: React.MouseEvent<HTMLAnchorElement>) => {
      event.preventDefault()
      setDestination(event.currentTarget.getAttribute("href") ?? "#home")
    },
    menuPinned,
    setMenuPinned,
    menuSort,
    setMenuSort,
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
