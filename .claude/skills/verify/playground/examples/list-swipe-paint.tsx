import { List, ListItem } from "@/registry/werewolf/ui/list"

const act = () => {}
const trailing = [
  { label: "Archive", onPress: act },
  { label: "Delete", tone: "danger" as const, onPress: act },
]
const leading = [{ label: "Pin", onPress: act }]

export default function Scene() {
  return (
    <div className="flex flex-col gap-md bg-background-page p-md">
      {(["grouped", "cards"] as const).map((variant) => (
        <List key={variant} variant={variant} label={variant}>
          <ListItem
            title={`${variant} trailing`}
            supporting="A second line"
            onPress={act}
            trailingActions={trailing}
          />
          <ListItem
            title={`${variant} leading`}
            onPress={act}
            leadingActions={leading}
          />
          <ListItem
            title={`${variant} both`}
            onPress={act}
            leadingActions={leading}
            trailingActions={trailing}
          />
        </List>
      ))}
    </div>
  )
}
