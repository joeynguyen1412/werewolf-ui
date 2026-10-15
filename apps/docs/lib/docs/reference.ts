// Docs pages that are built from the token build and the component specs. The pages draw them as tables and demos; this
// is the same data as text, for the Markdown versions.
import { COLOR_GROUPS, COLOR_NOTES, groupColorTokens } from "@/lib/color-groups"
import { getDictionary, format } from "@/lib/dictionaries"
import type { Lang } from "@/lib/i18n"
import { COMPONENT_GROUPS, components, componentsIn, firstSentence } from "@/lib/nav"
import type { ComponentSpec } from "@/lib/spec"
import { groupTokens, TOKEN_SECTIONS } from "@/lib/token-groups"
import { parseJsx, printJsx } from "@/lib/jsx-lite"
import { responsiveExamples } from "@/lib/responsive-examples"
import { usage } from "@/lib/usage"
import type { Block, Doc, DocSection } from "./types"

type Tokens = Record<string, string>

const cell = (value: unknown) => `\`${String(value).replace(/`/g, "")}\``

const COLORS_INTRO =
  "Each token is named for its job, like `background-surface` or `text-secondary`. It has one value for light mode and one for dark, so a component that uses it follows the theme on its own."

export function colorsDoc(lang: Lang, dark: Tokens, light: Tokens): Doc {
  const dict = getDictionary(lang)
  return {
    path: "/docs/foundations/colors",
    title: dict.nav.colors,
    description: "Color tokens named for their job, with a value for light and dark mode.",
    intro: COLORS_INTRO,
    sections: groupColorTokens(Object.keys(dark)).map(({ group, tokens }) => ({
      id: group.toLowerCase(),
      title: group,
      blocks: [
        { type: "p", text: COLOR_NOTES[group] },
        {
          type: "table",
          head: ["Token", "Light", "Dark"],
          rows: tokens.map((t) => [`\`${t}\``, cell(light[t]), cell(dark[t])]),
        },
      ],
    })),
  }
}

const TOKENS_INTRO =
  "Every token except colors, grouped by what it sets. Colors have their own page, [Colors](/docs/foundations/colors). A value shows for light mode only where it differs from dark."

export function tokensDoc(lang: Lang, dark: Tokens, light: Tokens): Doc {
  const dict = getDictionary(lang)
  const groups = groupTokens(Object.keys(dark))
  return {
    path: "/docs/tokens",
    title: dict.nav.tokens,
    description: "Spacing, size, radius, type, motion, shadow, blur, material and opacity tokens with their values.",
    intro: TOKENS_INTRO,
    sections: TOKEN_SECTIONS.map((section) => ({
      id: section.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
      title: section,
      blocks: [
        {
          type: "table",
          head: ["Token", "Value", "Light"],
          rows: groups[section].map((t) => [`\`${t}\``, cell(dark[t]), dark[t] === light[t] ? "" : cell(light[t])]),
        },
      ],
    })),
  }
}

export function componentsIndexDoc(lang: Lang): Doc {
  const dict = getDictionary(lang)
  return {
    path: "/components",
    title: dict.header.components,
    description: format(dict.index.intro, { count: components.length }),
    intro: format(dict.index.intro, { count: components.length }),
    sections: COMPONENT_GROUPS.map((group) => ({
      id: group.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
      title: dict.groups[group],
      blocks: [
        {
          type: "list",
          items: componentsIn(group).map((c) => `[${c.title}](/components/${c.name}): ${firstSentence(c.description)}`),
        },
      ],
    })),
  }
}

const list = (items: string[]): Block[] => (items.length ? [{ type: "list", items }] : [])

/** A component page as text: usage, variants, examples, guidelines, props, anatomy, accessibility and the install line. */
export function componentDocFor(spec: ComponentSpec, lang: Lang): Doc {
  const t = getDictionary(lang).componentDoc
  const { when, whenNot } = usage[spec.name] ?? { when: [], whenNot: [] }
  const enums = Object.entries(spec.props).filter(([, p]) => p.type === "enum")
  const sections: DocSection[] = []
  const add = (id: string, title: string, blocks: Block[], sub?: DocSection[]) => {
    if (blocks.length || sub?.length) sections.push({ id, title, blocks, sections: sub })
  }

  add(
    "usage",
    t.sections.usage,
    [],
    [
      { id: "when-to-use", title: t.whenToUse, blocks: list(when) },
      { id: "when-not-to-use", title: t.whenNotToUse, blocks: list(whenNot) },
    ].filter((s) => s.blocks.length)
  )
  add(
    "variants",
    t.sections.variants,
    [],
    enums.map(([name, p]) => ({
      id: `variants-${name}`,
      title: name,
      blocks: [
        { type: "p" as const, text: p.description },
        {
          type: "p" as const,
          text: `${t.values}: ${(p.values ?? []).map((v) => `\`${v}\``).join(", ")}. ${t.defaultColumn}: \`${p.default}\`.`,
        },
      ],
    }))
  )
  add(
    "examples",
    t.sections.examples,
    [],
    spec.examples.map((e) => ({
      id: `example-${e.title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`,
      title: e.title,
      blocks: [
        ...(e.description ? [{ type: "p" as const, text: e.description }] : []),
        { type: "code" as const, lang: "tsx", code: printJsx(responsiveExamples(parseJsx(e.code))) },
      ],
    }))
  )
  add(
    "guidelines",
    t.sections.guidelines,
    [],
    [
      { id: "do", title: t.do, blocks: list(spec.guidelines?.do ?? []) },
      { id: "dont", title: t.dont, blocks: list(spec.guidelines?.dont ?? []) },
    ].filter((s) => s.blocks.length)
  )
  const props = Object.entries(spec.props)
  const slots = Object.entries(spec.slots ?? {})
  add(
    "props",
    t.sections.props,
    props.length
      ? [
          {
            type: "table",
            head: [t.name, t.type, t.values, t.defaultColumn, t.description],
            rows: props.map(([name, p]) => [
              `\`${name}\`${p.required ? ` (${t.requiredMark})` : ""}`,
              `\`${p.tsType ?? p.type}\``,
              p.values?.length ? p.values.map((v) => `\`${v}\``).join(", ") : "",
              p.default === undefined ? "" : `\`${String(p.default)}\``,
              p.description,
            ]),
          },
        ]
      : [],
    slots.length
      ? [
          {
            id: "slots",
            title: t.slots,
            blocks: [
              {
                type: "table" as const,
                head: [t.name, t.requiredColumn, t.description],
                rows: slots.map(([name, s]) => [`\`${name}\``, s.required ? t.yes : t.no, s.description]),
              },
            ],
          },
        ]
      : undefined
  )
  add(
    "anatomy",
    t.sections.anatomy,
    Object.keys(spec.anatomy).length
      ? [
          {
            type: "table",
            head: [t.part, t.description],
            rows: Object.entries(spec.anatomy).map(([part, d]) => [`\`${part}\``, d]),
          },
        ]
      : []
  )
  const { role, keyboard, notes } = spec.a11y
  add("a11y", t.sections.a11y, [
    { type: "p", text: `${t.role}: \`${role}\`` },
    ...(keyboard.length
      ? [
          {
            type: "table" as const,
            head: [t.keys, t.action],
            rows: keyboard.map((k) => [`\`${k.keys}\``, k.action]),
          },
        ]
      : []),
    ...list(notes ?? []),
  ])
  add("install", t.sections.install, [
    {
      type: "code",
      lang: "bash",
      code: `npx werewolf-ui add ${spec.name}`,
    },
    { type: "p", text: t.installNote },
  ])
  return {
    path: `/components/${spec.name}`,
    title: spec.title,
    description: firstSentence(spec.description),
    intro: spec.description,
    sections,
  }
}
