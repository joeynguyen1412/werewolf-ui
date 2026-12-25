import { Combobox, ComboboxItem } from "@/registry/werewolf/ui/combobox"
import story from "../../../../../apps/docs/components/home/interaction-shots/story.json"

export default function Scene() {
  return (
    <div id="shot" style={{ width: story.width, margin: story.padding }}>
      <Combobox aria-label="City" emptyText="No city found.">
        {story.items.map(item => (
          <ComboboxItem key={item.value} value={item.value}>{item.label}</ComboboxItem>
        ))}
      </Combobox>
    </div>
  )
}
