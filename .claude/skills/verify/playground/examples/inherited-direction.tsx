import { RadioGroup, RadioGroupItem } from "@/registry/werewolf/ui/radio-group"
import { Tabs, TabsList, TabsTrigger } from "@/registry/werewolf/ui/tabs"
import {
  ToggleGroup,
  ToggleGroupItem,
} from "@/registry/werewolf/ui/toggle-group"

const ITEMS = ["One", "Two", "Three"]

function TabsRow({
  id,
  dir,
  variant,
}: {
  id: string
  dir?: "ltr" | "rtl"
  variant?: "segmented"
}) {
  return (
    <div data-testid={id}>
      <Tabs defaultValue="One" dir={dir}>
        <TabsList variant={variant} aria-label={id}>
          {ITEMS.map((item) => (
            <TabsTrigger key={item} value={item}>
              {item}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>
    </div>
  )
}

function GroupRow({
  id,
  dir,
  type = "single",
}: {
  id: string
  dir?: "ltr" | "rtl"
  type?: "single" | "multiple"
}) {
  const items = ITEMS.map((item) => (
    <ToggleGroupItem key={item} value={item}>
      {item}
    </ToggleGroupItem>
  ))
  return (
    <div data-testid={id}>
      {type === "single" ? (
        <ToggleGroup type="single" defaultValue="One" dir={dir} aria-label={id}>
          {items}
        </ToggleGroup>
      ) : (
        <ToggleGroup type="multiple" dir={dir} aria-label={id}>
          {items}
        </ToggleGroup>
      )}
    </div>
  )
}

export default function Scene() {
  const mounted = (window as { scenarioProps?: { dir?: string } }).scenarioProps
    ?.dir
  if (mounted) document.documentElement.dir = mounted
  return (
    <div className="flex flex-col items-start gap-lg">
      <RadioGroup data-testid="radio" aria-label="Choice" orientation="horizontal">
        {ITEMS.map(item => <RadioGroupItem key={item} value={item} label={item} />)}
      </RadioGroup>
      <TabsRow id="tabs" />
      <TabsRow id="segmented" variant="segmented" />
      <TabsRow id="tabs-ltr" dir="ltr" />
      <TabsRow id="tabs-rtl" dir="rtl" />
      <GroupRow id="group" />
      <GroupRow id="multiple" type="multiple" />
      <GroupRow id="group-ltr" dir="ltr" />
      <GroupRow id="group-rtl" dir="rtl" />
    </div>
  )
}
