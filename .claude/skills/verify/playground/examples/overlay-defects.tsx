import { useState } from "react"
import { Button } from "@/registry/werewolf/ui/button"
import { Dialog, DialogContent, DialogTitle } from "@/registry/werewolf/ui/dialog"
import { Popover, PopoverClose, PopoverContent, PopoverTrigger } from "@/registry/werewolf/ui/popover"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/registry/werewolf/ui/select"

type Props = { modal?: boolean; layer?: "page" | "Dialog"; keep?: boolean }

export default function Scene() {
  const { modal = true, layer = "page", keep = false } = (window as unknown as { scenarioProps?: Props }).scenarioProps ?? {}
  const [clicks, setClicks] = useState(0)
  const [selectValue, setSelectValue] = useState<string | undefined>(undefined)

  const controls = (
    <div className="flex flex-col items-start gap-lg">
      <div className="flex items-center gap-md">
        <Select value={selectValue} onValueChange={setSelectValue}>
          <SelectTrigger aria-label="Role" className="w-44">
            <SelectValue placeholder="Choose a role" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="viewer">Viewer</SelectItem>
            <SelectItem value="editor">Editor</SelectItem>
            <SelectItem value="admin">Admin</SelectItem>
          </SelectContent>
        </Select>

        <Popover modal={modal}>
          <PopoverTrigger asChild>
            <Button variant="secondary">Share</Button>
          </PopoverTrigger>
          <PopoverContent aria-label="Share this project" onInteractOutside={event => keep && event.preventDefault()}>
            <p className="mb-sm text-sm">Share link</p>
            <PopoverClose asChild>
              <Button size="sm">Done</Button>
            </PopoverClose>
          </PopoverContent>
        </Popover>
      </div>

      <button type="button" data-testid="behind" className="fixed start-md top-80" onClick={() => setClicks(count => count + 1)}>
        Behind
      </button>
    </div>
  )

  return (
    <div className="min-h-[150vh] p-md">
      <output data-testid="clicks">{clicks}</output>
      <output data-testid="selected">{selectValue ?? ""}</output>
      {layer === "Dialog" ? (
        <Dialog defaultOpen>
          <DialogContent aria-describedby={undefined}>
            <DialogTitle>Layer</DialogTitle>
            {controls}
          </DialogContent>
        </Dialog>
      ) : (
        controls
      )}
    </div>
  )
}
