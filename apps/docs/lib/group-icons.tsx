import {
  IconBarChart,
  IconClick,
  IconCompass,
  IconSelectBox,
  IconLayoutTemplate,
  IconMessage,
  IconMessages,
  IconLayers,
  type IconComponent,
} from "@/lib/icons"

import type { ComponentGroup } from "@/lib/nav"

// One icon per component category, 20px like every navigation icon on the site (the components BottomNav, the group
// cards of the components library).
export const GROUP_ICONS: Record<ComponentGroup, IconComponent> = {
  Actions: IconClick,
  Forms: IconSelectBox,
  Overlays: IconLayers,
  Navigation: IconCompass,
  Layout: IconLayoutTemplate,
  "Data display": IconBarChart,
  Feedback: IconMessage,
  Chat: IconMessages,
}

/** "Data display" -> "data-display", the group's id in the page (#group-data-display). */
export const groupSlug = (group: string) => group.toLowerCase().replace(/[^a-z0-9]+/g, "-")
