import { Dialog, DialogContent, DialogTitle } from "@/registry/werewolf/ui/dialog"
import { SortableList, SortableListItem } from "@/registry/werewolf/ui/sortable-list"

// A Dialog around the list, or with `wrapped` a box of the app's own that keeps keydown to itself.
export default function Scene() {
  const scene = window as unknown as { scenarioProps?: { wrapped?: boolean } }
  const list = (
    <SortableList label="Widgets" className="w-80">
      <SortableListItem value="a" label="Alpha" />
      <SortableListItem value="b" label="Beta" />
    </SortableList>
  )
  return scene.scenarioProps?.wrapped ? (
    <div onKeyDown={event => event.stopPropagation()}>{list}</div>
  ) : (
    <Dialog defaultOpen>
      <DialogContent aria-describedby={undefined}>
        <DialogTitle>Widgets</DialogTitle>
        {list}
      </DialogContent>
    </Dialog>
  )
}
