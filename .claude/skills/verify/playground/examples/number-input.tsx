import { useState } from "react"
import { NumberInput } from "@/registry/werewolf/ui/number-input"

export default function Scene() {
  const [props, setProps] = useState<Record<string, unknown>>({ value: 0 })
  const scene = window as unknown as { calls: unknown[]; set: typeof setProps }
  scene.calls ??= []
  scene.set = next => setProps(current => ({ ...current, ...next }))
  return <NumberInput {...props} onValueChange={value => { scene.calls.push(value); setProps(current => ({ ...current, value })) }} />
}
