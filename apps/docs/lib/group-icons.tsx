import {
  IconChartBar,
  IconClick,
  IconCompass,
  IconForms,
  IconLayout,
  IconMessage,
  IconMessages,
  IconStack2,
  type TablerIcon,
} from "@tabler/icons-react"

import type { ComponentGroup } from "@/lib/nav"

// One icon per component category, 20px like every navigation icon on the site (the components BottomNav, the group
// cards of the components library).
export const GROUP_ICONS: Record<ComponentGroup, TablerIcon> = {
  Actions: IconClick,
  Forms: IconForms,
  Overlays: IconStack2,
  Navigation: IconCompass,
  Layout: IconLayout,
  "Data display": IconChartBar,
  Feedback: IconMessage,
  Chat: IconMessages,
}

/** "Data display" -> "data-display", the group's id in the page (#group-data-display). */
export const groupSlug = (group: string) => group.toLowerCase().replace(/[^a-z0-9]+/g, "-")
