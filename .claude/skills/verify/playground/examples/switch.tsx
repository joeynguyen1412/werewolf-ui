import { useState } from "react"
import { Switch } from "@/registry/werewolf/ui/switch"

export default function Scene() {
  const [on, setOn] = useState<boolean>()
  return (
    <form className="flex flex-col gap-md">
      <Switch label="Wi-Fi" checked={on ?? false} onCheckedChange={setOn} />
      <output data-testid="state">{String(on)}</output>
    </form>
  )
}
