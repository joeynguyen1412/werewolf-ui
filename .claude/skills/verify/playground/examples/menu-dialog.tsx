import { useState } from "react"
import { AlertDialog, AlertDialogContent, AlertDialogTitle } from "@/registry/werewolf/ui/alert-dialog"
import { ContextMenu, ContextMenuContent, ContextMenuItem, ContextMenuSub, ContextMenuSubContent, ContextMenuSubTrigger, ContextMenuTrigger } from "@/registry/werewolf/ui/context-menu"
import { Dialog, DialogContent, DialogTitle } from "@/registry/werewolf/ui/dialog"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSub, DropdownMenuSubContent, DropdownMenuSubTrigger, DropdownMenuTrigger } from "@/registry/werewolf/ui/dropdown-menu"
import { Sheet, SheetContent, SheetTitle } from "@/registry/werewolf/ui/sheet"

const layers = {
  Dialog: [Dialog, DialogContent, DialogTitle],
  Sheet: [Sheet, SheetContent, SheetTitle],
  AlertDialog: [AlertDialog, AlertDialogContent, AlertDialogTitle],
} as const

type Props = { layer?: keyof typeof layers | "page"; nonModal?: boolean }
type Parts = { Item: typeof DropdownMenuItem; Sub: typeof DropdownMenuSub; SubTrigger: typeof DropdownMenuSubTrigger; SubContent: typeof DropdownMenuSubContent }

// A DropdownMenu and a ContextMenu in a layer, or on the page. `window.app` is the app changing things on its own.
export default function Scene() {
  const { layer = "Dialog", nonModal = false } = (window as unknown as { scenarioProps?: Props }).scenarioProps ?? {}
  const [open, setOpen] = useState(false)
  const [second, setSecond] = useState(false)
  const [mounted, setMounted] = useState(true)
  const [clicks, setClicks] = useState(0)
  const [menusShown, setMenusShown] = useState(true)
  // What the menus told the app.
  const calls = ((window as unknown as { calls?: unknown[] }).calls ??= [])
  const change = (value: boolean) => void calls.push(value)
  const outside = () => void calls.push("outside")
  Object.assign(window, { app: { open: setOpen, second: setSecond, unmount: () => setMounted(false), menus: setMenusShown } })

  const items = ({ Item, Sub, SubTrigger, SubContent }: Parts) => (
    <>
      <Item>One</Item>
      <Sub>
        <SubTrigger>More</SubTrigger>
        <SubContent>
          <Item>Deep</Item>
        </SubContent>
      </Sub>
      <Item onSelect={() => setSecond(true)}>Open second</Item>
      <Item onSelect={() => setOpen(false)}>Close layer</Item>
    </>
  )
  const menus = menusShown && (
    <div className="flex gap-md">
      <button type="button" onClick={() => setClicks(count => count + 1)}>Inside</button>
      <DropdownMenu modal={!nonModal} onOpenChange={change}>
        <DropdownMenuTrigger>Menu</DropdownMenuTrigger>
        <DropdownMenuContent onInteractOutside={outside}>{items({ Item: DropdownMenuItem, Sub: DropdownMenuSub, SubTrigger: DropdownMenuSubTrigger, SubContent: DropdownMenuSubContent })}</DropdownMenuContent>
      </DropdownMenu>
      <ContextMenu modal={!nonModal} onOpenChange={change}>
        <ContextMenuTrigger aria-label="Area">Area</ContextMenuTrigger>
        <ContextMenuContent onInteractOutside={outside}>{items({ Item: ContextMenuItem, Sub: ContextMenuSub, SubTrigger: ContextMenuSubTrigger, SubContent: ContextMenuSubContent })}</ContextMenuContent>
      </ContextMenu>
    </div>
  )
  const [Root, Content, Title] = layers[layer === "page" ? "Dialog" : layer] as typeof layers.Dialog
  return (
    <div className="h-[200vh] p-md">
      <button type="button" data-testid="page" onClick={() => setClicks(count => count + 1)}>Page button</button>
      <button type="button" onClick={() => setOpen(true)}>Open layer</button>
      <output data-testid="clicks">{clicks}</output>
      {mounted && (
        <>
          {layer === "page" ? menus : (
            <Root open={open} onOpenChange={setOpen}>
              <Content aria-describedby={undefined}>
                <Title>First</Title>
                {menus}
              </Content>
            </Root>
          )}
          <Dialog open={second} onOpenChange={setSecond}>
            <DialogContent aria-describedby={undefined}>
              <DialogTitle>Second</DialogTitle>
            </DialogContent>
          </Dialog>
        </>
      )}
    </div>
  )
}
