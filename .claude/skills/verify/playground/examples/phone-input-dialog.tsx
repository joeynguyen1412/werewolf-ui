import { AlertDialog, AlertDialogContent, AlertDialogTitle } from "@/registry/werewolf/ui/alert-dialog"
import { Dialog, DialogContent, DialogTitle } from "@/registry/werewolf/ui/dialog"
import { PhoneInput } from "@/registry/werewolf/ui/phone-input"
import { Sheet, SheetContent, SheetTitle } from "@/registry/werewolf/ui/sheet"

const layers = {
  Dialog: [Dialog, DialogContent, DialogTitle],
  Sheet: [Sheet, SheetContent, SheetTitle],
  AlertDialog: [AlertDialog, AlertDialogContent, AlertDialogTitle],
} as const

export default function Scene() {
  const { layer = "Dialog" } = (window as unknown as { scenarioProps?: { layer?: keyof typeof layers | "page" } }).scenarioProps ?? {}
  if (layer === "page")
    return (
      <div className="w-panel-popover p-md">
        <PhoneInput aria-label="Phone" />
      </div>
    )
  const [Root, Content, Title] = layers[layer] as typeof layers.Dialog
  return (
    <Root defaultOpen>
      <Content aria-describedby={undefined}>
        <Title>Call me</Title>
        <PhoneInput aria-label="Phone" />
      </Content>
    </Root>
  )
}
