// The numbers and names the Interaction testing page prints. A test compares them with the scenario lists in
// apps/docs/test, so the page cannot fall behind them. The lists themselves stay out of the site.

export type ScenarioCoverage = {
  component: string
  /** File names in apps/docs/test, without `-scenarios.json`. */
  lists: readonly string[]
  /** The record of what was found and checked, a file name in docs/evidence. */
  evidence: readonly string[]
  /** Scenarios the React, Vue and Svelte suites and the Chromium run play. */
  web: number
  /** The part of them the Angular unit suite plays. */
  angular: number
}

export const SCENARIO_COVERAGE: readonly ScenarioCoverage[] = [
  {
    component: "NumberInput",
    lists: ["number-input", "number-input-editing", "number-input-scrubbing"],
    evidence: ["number-input-machine", "number-input-editing", "number-input-scrubbing"],
    web: 133,
    angular: 115,
  },
  { component: "SortableList", lists: ["sortable-list"], evidence: ["sortable-list-reordering"], web: 92, angular: 83 },
  { component: "Combobox", lists: ["combobox"], evidence: ["combobox-selection"], web: 104, angular: 95 },
  { component: "ResizablePanels", lists: ["resizable-panels"], evidence: ["resizable-panels-interactions"], web: 17, angular: 17 },
  { component: "Command", lists: ["command"], evidence: ["command-interactions"], web: 33, angular: 29 },
  { component: "Slider", lists: ["slider"], evidence: ["slider-interactions"], web: 25, angular: 24 },
  { component: "Sheet", lists: ["sheet"], evidence: ["sheet-interactions"], web: 15, angular: 15 },
  { component: "ColorPicker", lists: ["color-picker"], evidence: ["color-picker-interactions"], web: 17, angular: 17 },
  { component: "FileUpload", lists: ["file-upload"], evidence: ["file-upload-interactions"], web: 12, angular: 11 },
  { component: "Tree", lists: ["tree"], evidence: ["tree-interactions"], web: 23, angular: 21 },
  { component: "Calendar", lists: ["calendar"], evidence: ["calendar-date-picker-interactions"], web: 15, angular: 14 },
  { component: "DatePicker", lists: ["date-picker"], evidence: ["calendar-date-picker-interactions"], web: 11, angular: 10 },
  { component: "Carousel", lists: ["carousel"], evidence: ["carousel-interactions"], web: 19, angular: 18 },
]

const total = (framework: "web" | "angular") => SCENARIO_COVERAGE.reduce((sum, row) => sum + row[framework], 0)
export const WEB_SCENARIOS = total("web")
export const ANGULAR_SCENARIOS = total("angular")

/** The lists the Angular versions also play in Chromium, and how many scenarios that is. */
export const ANGULAR_CHROMIUM = { lists: ["number-input", "sortable-list", "combobox"], scenarios: 198 } as const

/** The scenario the page shows as code, copied from `number-input-editing-scenarios.json`. */
export const SAMPLE_SCENARIO = {
  list: "number-input-editing",
  scenario: {
    name: "Enter during a composition does not commit",
    props: { value: null },
    steps: [["compose", "input", "12"], ["key", "Enter"], ["expect"], ["commit", "input", "12"], ["key", "Enter"], ["expect", 12]],
  },
}

/** The scenarios behind each sample the page describes, as `[list, name]`. */
export const SAMPLE_SOURCES: readonly (readonly [string, string])[] = [
  ["combobox", "text typed without accents finds the accented option"],
  ["combobox", "Enter that ends a composition picks nothing"],
  ["number-input-editing", "Enter during a composition does not commit"],
  ["sortable-list", "Escape during a pointer drag cancels it"],
  ["sortable-list", "a new order from the app ends the drag"],
  ["number-input-editing", "a rejecting app is asked for the same step during a hold"],
  ["combobox", "Tab into the field selects the picked text, so typing replaces it"],
  ["sheet", "dialog.nest: Escape closes nested Dialog first while keeping Sheet open, second Escape closes Sheet"],
  ["calendar", "date-picker.days: RTL ArrowLeft moves forward and ArrowRight moves backward across month boundaries"],
  ["resizable-panels", "splitter.pointer: second finger on handle does not interrupt active drag"],
]
