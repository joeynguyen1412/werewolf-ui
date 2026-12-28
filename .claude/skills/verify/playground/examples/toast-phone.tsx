import { useState } from "react"
import { Toaster, ToastAction, toast } from "@/registry/werewolf/ui/toast"

export default function Scene() {
  const [pressed, setPressed] = useState("none")
  return (
    <div className="flex min-h-dvh flex-col items-start gap-md p-md">
      <output data-testid="pressed">{pressed}</output>
      <button
        type="button"
        onClick={() =>
          toast({
            title: "Saved",
            action: <ToastAction altText="Undo from History">Undo</ToastAction>,
          })
        }
      >
        Show toast
      </button>
      <button
        type="button"
        className="fixed inset-x-0 bottom-0 h-element-xl bg-background-surface"
        onClick={() => setPressed("nav")}
      >
        Bottom bar
      </button>
      <Toaster
        position="bottom-center"
        style={{
          paddingBottom: "calc(var(--spacing-lg) + var(--size-element-xl))",
        }}
      />
    </div>
  )
}
