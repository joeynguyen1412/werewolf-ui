import { Combobox, ComboboxItem } from "@/registry/werewolf/ui/combobox"
import { Dialog, DialogContent, DialogTitle } from "@/registry/werewolf/ui/dialog"

// A wrapper of the app that keeps every key to itself, as a table cell or a canvas does.
const stopKeys = () => Boolean((window as unknown as { scenarioProps?: { stopKeys?: boolean } }).scenarioProps?.stopKeys)

export default function Scene() {
  return (
    <Dialog defaultOpen>
      <DialogContent>
        <DialogTitle>Pick a fruit</DialogTitle>
        <div onKeyDown={event => stopKeys() && event.stopPropagation()}>
          <Combobox aria-label="Fruit" emptyText="No fruit found.">
            <ComboboxItem value="maple">Maple</ComboboxItem>
            <ComboboxItem value="cherry">Cherry</ComboboxItem>
          </Combobox>
        </div>
      </DialogContent>
    </Dialog>
  )
}
