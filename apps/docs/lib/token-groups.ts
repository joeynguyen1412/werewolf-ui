// Sections of the Tokens page, and the rule that puts each built token in exactly one of them. Rules run in order and
// the first match wins, so a new token with a known prefix (spacing-5xl, duration-instant) shows up in its section with
// no code change. Color tokens live on the Colors page, except the few the state and effect demos here are about.
// There is no catch-all: a token no rule matches throws, so a new kind of token gets a real section.
export const TOKEN_SECTIONS = [
  "Spacing",
  "Size",
  "Radius",
  "Border and focus ring",
  "Typography",
  "Motion",
  "Shadow",
  "Blur and material",
  "Opacity",
  "Z-index",
  "Hover, pressed and disabled",
] as const
export type TokenSection = (typeof TOKEN_SECTIONS)[number]
export type TokenHome = TokenSection | "Colors"

const RULES: [RegExp, TokenHome][] = [
  [/^color-[a-z-]*material/, "Blur and material"],
  [/^color-overlay-(?:hover|pressed)(?:-on-|$)/, "Hover, pressed and disabled"],
  [/^color-[a-z]+-disabled$/, "Hover, pressed and disabled"],
  [/^color-focus-ring$/, "Border and focus ring"],
  [/^color-/, "Colors"],
  [/^spacing-/, "Spacing"],
  [/^size-/, "Size"],
  [/^(?:radius|corner)-/, "Radius"],
  [/^(?:border-width$|outline-)/, "Border and focus ring"],
  [/^(?:font-|line-height-|letter-spacing-|display-|heading-|body-)/, "Typography"],
  [/^(?:duration-|ease-|scale-)/, "Motion"],
  [/^shadow-/, "Shadow"],
  [/^(?:blur|saturate)-/, "Blur and material"],
  [/^opacity-/, "Opacity"],
  [/^z-index-/, "Z-index"],
]

export function tokenSection(name: string): TokenHome {
  const rule = RULES.find(([pattern]) => pattern.test(name))
  if (!rule) throw new Error(`No Tokens page section for ${name}. Add a rule in apps/docs/lib/token-groups.ts.`)
  return rule[1]
}

/** Built token names per section, in build order. */
export function groupTokens(names: string[]): Record<TokenSection, string[]> {
  const groups = Object.fromEntries(TOKEN_SECTIONS.map((s) => [s, [] as string[]])) as Record<TokenSection, string[]>
  for (const name of names) {
    const home = tokenSection(name)
    if (home !== "Colors") groups[home].push(name)
  }
  return groups
}
