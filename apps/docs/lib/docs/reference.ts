// Docs pages that are built from the token build and the component specs. The pages draw them as tables and demos; this
// is the same data as text, for the Markdown versions.
import { groupColorTokens } from "@/lib/color-groups"
import { getDictionary, format } from "@/lib/dictionaries"
import { colorCopy, tokenCopy, tokenSectionLabel } from "@/lib/dictionaries/foundations"
import { localizeCode } from "@/lib/dictionaries/samples"
import { componentBlurb, localizeSpec, usageFor } from "@/lib/dictionaries/localize-spec"
import { dependencyCountFor } from "@/lib/dependency-counts"
import { exampleId } from "@/lib/doc-sections"
import type { Lang } from "@/lib/i18n"
import { COMPONENT_GROUPS, components, componentsIn, firstSentence } from "@/lib/nav"
import type { ComponentSpec } from "@/lib/spec"
import { groupTokens, TOKEN_SECTIONS } from "@/lib/token-groups"
import { parseJsx, printJsx } from "@/lib/jsx-lite"
import { installCommand } from "./release"
import { responsiveExamples } from "@/lib/responsive-examples"
import {
  deferredComponentNote,
  nativeInstallCommand,
  nativePlatforms,
  nativeStatusText,
  propNotes,
} from "@/lib/native-page"
import type { Block, Doc, DocSection } from "./types"

type Tokens = Record<string, string>

const cell = (value: unknown) => `\`${String(value).replace(/`/g, "")}\``

export function colorsDoc(lang: Lang, dark: Tokens, light: Tokens): Doc {
  const dict = getDictionary(lang)
  const copy = colorCopy[lang]
  return {
    path: "/docs/foundations/colors",
    title: dict.nav.colors,
    description: copy.description,
    intro: copy.intro,
    sections: groupColorTokens(Object.keys(dark)).map(({ group, tokens }) => ({
      id: group.toLowerCase(),
      title: copy.groups[group],
      blocks: [
        { type: "p", text: copy.notes[group] },
        {
          type: "table",
          head: [copy.token, copy.light, copy.dark],
          rows: tokens.map((t) => [`\`${t}\``, cell(light[t]), cell(dark[t])]),
        },
      ],
    })),
  }
}

export function tokensDoc(lang: Lang, dark: Tokens, light: Tokens): Doc {
  const dict = getDictionary(lang)
  const copy = tokenCopy[lang]
  const groups = groupTokens(Object.keys(dark))
  return {
    path: "/docs/tokens",
    title: dict.nav.tokens,
    description: copy.description,
    intro: copy.intro,
    sections: TOKEN_SECTIONS.map((section) => ({
      id: section.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
      title: tokenSectionLabel[lang][section],
      blocks: [
        {
          type: "table",
          head: lang === "vi" ? ["Token", "Giá trị", "Sáng"] : ["Token", "Value", "Light"],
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
          items: componentsIn(group).map((c) => `[${c.title}](/components/${c.name}): ${firstSentence(componentBlurb(c.name, lang, c.description))}`),
        },
      ],
    })),
  }
}

const list = (items: string[]): Block[] => (items.length ? [{ type: "list", items }] : [])

export function dependencyLine(name: string, lang: Lang): string {
  const t = getDictionary(lang).componentDoc.dependencies
  const { npm, registry } = dependencyCountFor(name)
  return `**${t.label}:** ${format(t.npm, npm)}; ${format(t.registry, registry)}.`
}

/** A component page as text: dependency counts, usage, variants, examples, guidelines, props, anatomy, accessibility and the install line. */
export function componentDocFor(spec: ComponentSpec, lang: Lang): Doc {
  const view = localizeSpec(spec, lang)
  const t = getDictionary(lang).componentDoc
  const { when, whenNot } = usageFor(spec.name, lang)
  const enums = Object.entries(spec.props).filter(([, p]) => p.type === "enum")
  const nativeBlocks: Block[] = (view.native?.examples ?? []).flatMap((example) => [
    ...(example.description ? [{ type: "p" as const, text: example.description }] : []),
    ...(example.title ? [{ type: "p" as const, text: "**" + example.title + "**" }] : []),
    ...(example.swift ? [{ type: "code" as const, lang: "text", code: example.swift }] : []),
    ...(example.kotlin ? [{ type: "code" as const, lang: "text", code: example.kotlin }] : []),
  ])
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
      ...(nativeBlocks.length ? [{ id: "native-examples", title: t.nativeExamplesTitle, blocks: nativeBlocks }] : []),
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
        { type: "p" as const, text: view.props[name]?.description ?? p.description },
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
    view.examples.map((e) => ({
      id: exampleId(e.anchor ?? e.title),
      title: e.title,
      blocks: [
        ...(e.description ? [{ type: "p" as const, text: e.description }] : []),
        { type: "code" as const, lang: "tsx", code: localizeCode(printJsx(responsiveExamples(parseJsx(e.code))), lang) },
      ],
    }))
  )
  add(
    "guidelines",
    t.sections.guidelines,
    [],
    [
      { id: "do", title: t.do, blocks: list(view.guidelines?.do ?? []) },
      { id: "dont", title: t.dont, blocks: list(view.guidelines?.dont ?? []) },
    ].filter((s) => s.blocks.length)
  )
  const props = Object.entries(view.props)
  const slots = Object.entries(view.slots ?? {})
  const componentNote = deferredComponentNote(view, lang)
  add(
    "props",
    t.sections.props,
    [
      ...(props.length
        ? [
            {
              type: "table" as const,
              head: [t.name, t.type, t.values, t.defaultColumn, t.description],
              rows: props.map(([name, p]) => [
                `\`${name}\`${p.required ? ` (${t.requiredMark})` : ""}`,
                `\`${p.tsType ?? p.type}\``,
                p.values?.length ? p.values.map((v) => `\`${v}\``).join(", ") : "",
                p.default === undefined ? "" : `\`${String(p.default)}\``,
                [p.description, ...propNotes(view, name, p, lang)].filter(Boolean).join(" "),
              ]),
            },
          ]
        : []),
      ...(componentNote ? [{ type: "p" as const, text: componentNote }] : []),
    ],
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
    Object.keys(view.anatomy).length
      ? [
          {
            type: "table",
            head: [t.part, t.description],
            rows: Object.entries(view.anatomy).map(([part, d]) => [`\`${part}\``, d]),
          },
        ]
      : []
  )
  const { role, keyboard, notes } = view.a11y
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
  const platforms = nativePlatforms(view)
  const status = nativeStatusText(view, lang)
  add("install", t.sections.install, [
    {
      type: "code",
      lang: "bash",
      code: installCommand(view.name),
    },
    { type: "p", text: t.installNote },
    ...(platforms.length
      ? [
          {
            type: "code" as const,
            lang: "bash",
            code: platforms.map((platform) => nativeInstallCommand(view.name, platform)).join("\n"),
          },
          { type: "p" as const, text: t.installNoteNativeBoth },
        ]
      : []),
  ])
  return {
    path: `/components/${view.name}`,
    title: view.title,
    description: firstSentence(view.description),
    intro: [view.description, dependencyLine(view.name, lang), status].filter(Boolean).join("\n\n"),
    sections,
  }
}
