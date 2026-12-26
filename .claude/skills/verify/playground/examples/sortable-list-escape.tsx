import { AlertDialog, AlertDialogContent, AlertDialogTitle } from "@/registry/werewolf/ui/alert-dialog"
import { Dialog, DialogContent, DialogTitle } from "@/registry/werewolf/ui/dialog"
import { Sheet, SheetContent, SheetTitle } from "@/registry/werewolf/ui/sheet"
import { SortableList, SortableListItem } from "@/registry/werewolf/ui/sortable-list"

const layers = {
  Dialog: [Dialog, DialogContent, DialogTitle],
  Sheet: [Sheet, SheetContent, SheetTitle],
  AlertDialog: [AlertDialog, AlertDialogContent, AlertDialogTitle],
} as const

// A layer around the list, a Dialog unless `layer` names another, or with `wrapped` a box of the app's own that keeps
// keydown to itself.
export default function Scene() {
  const scene = window as unknown as { scenarioProps?: { wrapped?: boolean; layer?: keyof typeof layers; rows?: number } }
  const [Root, Content, Title] = layers[scene.scenarioProps?.layer ?? "Dialog"] as typeof layers.Dialog
  const list = (
    <SortableList label="Widgets" className="w-80">
      {["Alpha", "Beta", "Gamma", "Delta"].slice(0, scene.scenarioProps?.rows ?? 2).map(name => (
        <SortableListItem key={name} value={name} label={name} />
      ))}
    </SortableList>
  )
  return scene.scenarioProps?.wrapped ? (
    <div onKeyDown={event => event.stopPropagation()}>{list}</div>
  ) : (
    <Root defaultOpen>
      <Content aria-describedby={undefined}>
        <Title>Widgets</Title>
        {list}
      </Content>
    </Root>
  )
}
