import {
  IconBell,
  IconBellFilled,
  IconHome,
  IconHomeFilled,
  IconSearch,
  IconSearchFilled,
  IconUser,
  IconUserFilled,
} from "@tabler/icons-react"
import { BottomNav, BottomNavItem } from "@/registry/werewolf/ui/bottom-nav"

const ICONS = [
  {
    label: "Home",
    icon: <IconHome size={20} />,
    activeIcon: <IconHomeFilled size={20} />,
  },
  {
    label: "Alerts",
    icon: <IconBell size={20} />,
    activeIcon: <IconBellFilled size={20} />,
  },
  {
    label: "Search",
    icon: <IconSearch size={20} />,
    activeIcon: <IconSearchFilled size={20} />,
  },
  {
    label: "People",
    icon: <IconUser size={20} />,
    activeIcon: <IconUserFilled size={20} />,
  },
  {
    label: "Archive",
    icon: <IconBell size={20} />,
    activeIcon: <IconBellFilled size={20} />,
  },
]

const BARS: {
  name: string
  selected: number
  labels?: boolean
  marks: (number | "dot")[]
}[] = [
  { name: "counts", selected: 0, marks: [1, 18, 999, "dot"] },
  { name: "selected", selected: 1, marks: [999, 18, 1, "dot"] },
  {
    name: "icons only",
    selected: 1,
    labels: false,
    marks: [1, 18, 999, "dot"],
  },
  { name: "five", selected: 4, marks: [18, 999, 18, 999, 999] },
]

export default function Scene() {
  return (
    <div className="flex flex-col gap-md bg-background-page py-md">
      {BARS.map((bar) => (
        <BottomNav
          key={bar.name}
          label={bar.name}
          className="relative"
          value={`#${bar.selected}`}
          showLabels={bar.labels ?? true}
        >
          {bar.marks.map((mark, at) => (
            <BottomNavItem
              key={at}
              href={`#${at}`}
              {...ICONS[at]}
              count={mark === "dot" ? undefined : mark}
              dot={mark === "dot"}
            />
          ))}
        </BottomNav>
      ))}
      {[18, 999].map((count) => (
        <BottomNav
          key={count}
          label={`one ${count}`}
          className="relative [&_ul]:size-16"
          value="#1"
          showLabels={false}
        >
          <BottomNavItem href="#0" {...ICONS[1]} count={count} />
        </BottomNav>
      ))}
    </div>
  )
}
