// The components AgentBridge lists, named as the docs name them. The homepage and the AI agents page print the count and
// the names from here, and a test checks both lists against the registry source, so the copy cannot fall behind the code.

/** Components that register with the bridge from their own code (they import `agent-control`). */
export const AGENT_BRIDGE_REGISTERED = [
  "Input",
  "Textarea",
  "PhoneInput",
  "Select",
  "Switch",
  "Checkbox",
  "RadioGroup",
  "Slider",
  "Tabs",
  "Combobox",
  "DatePicker",
  "TimePicker",
  "Toggle",
  "ToggleGroup",
  "Rating",
  "NumberInput",
  "Counter",
  "Composer",
  "Tokenizer",
  "Accordion",
  "Collapsible",
  "Tree",
  "SortableList",
  "Command",
  "DropdownMenu",
  "ContextMenu",
  "Dialog",
  "AlertDialog",
  "Sheet",
  "Toast",
] as const

/** Components the bridge finds in the page by their slot, because they stay server components or draw plain buttons and links. */
export const AGENT_BRIDGE_FOUND_IN_PAGE = [
  "Button",
  "Link",
  "Breadcrumb",
  "Stepper",
  "Table",
  "Token",
  "List",
  "Sidebar",
  "Navbar",
  "BottomNav",
  "Pagination",
] as const

export const AGENT_BRIDGE_COMPONENT_COUNT = AGENT_BRIDGE_REGISTERED.length + AGENT_BRIDGE_FOUND_IN_PAGE.length
