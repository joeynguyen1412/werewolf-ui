import type { Metadata } from "next"

import { Token } from "@/registry/werewolf/ui/token"
import { readTokenValues } from "@/lib/token-values"
import { groupColorTokens, type ColorGroup } from "@/lib/color-groups"

export const metadata: Metadata = { title: "Colors · Werewolf docs" }

type Mode = "light" | "dark"
const MODES: Mode[] = ["light", "dark"]

const NOTES: Record<ColorGroup, React.ReactNode> = {
  Background: "Fills for the page and the layers on it: page, surface, raised, sunken, plus inverse, disabled and glass.",
  Text: "Text on neutral surfaces, from primary down to disabled.",
  Icon: "Icons on neutral surfaces. An icon on a solid fill uses the matching on-* token.",
  Border: "Dividers, control outlines and the focus ring.",
  Overlay: "Hover and pressed layers that sit on top of a fill, and the scrim behind dialogs.",
  Accent: (
    <>
      The brand color, set by <Token className="font-mono">seed.accent</Token>, and what sits on it.
    </>
  ),
  Hues: "Nine hues for tags, charts and categories. Each has a soft background, text, text on the solid fill, a border and the solid itself.",
  Status: "Danger, success and warning. The same set as a hue, plus icons and overlays for solid fills.",
}

const slug = (group: string) => group.toLowerCase()

export default function ColorsPage() {
  const values = { light: readTokenValues("light"), dark: readTokenValues("dark") }
  const groups = groupColorTokens(Object.keys(values.dark))
  return (
    <main className="mx-auto flex max-w-4xl flex-col gap-3xl px-xl py-2xl">
      <header className="flex flex-col gap-md border-b border-border pb-2xl">
        <h1 className="text-heading-1">Colors</h1>
        <p className="max-w-prose text-body text-text-secondary">
          Semantic color tokens for surfaces, text, icons, borders and status. Each token names a purpose and has a light
          and a dark value, so components use the token and never a raw hex.
        </p>
        <nav aria-label="Color groups" className="flex flex-wrap gap-sm text-sm">
          {groups.map(({ group }) => (
            <a key={group} href={`#${slug(group)}`} className="rounded-element px-sm py-xs text-text-secondary hover:overlay-hover focus-visible:focus-ring outline-hidden">
              {group}
            </a>
          ))}
        </nav>
      </header>

      {groups.map(({ group, tokens }) => (
        <section key={group} id={slug(group)} aria-labelledby={`${slug(group)}-title`} className="flex scroll-mt-24 flex-col gap-lg">
          <div className="flex flex-col gap-xs">
            <h2 id={`${slug(group)}-title`} className="text-heading-2">{group}</h2>
            <p className="max-w-prose text-sm leading-5 text-text-secondary">{NOTES[group]}</p>
          </div>
          <div className="overflow-x-auto rounded-container border border-border">
            <table className="w-full table-fixed border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-border text-text-tertiary">
                  <th scope="col" className="w-1/2 px-lg py-md font-regular">Token</th>
                  <th scope="col" className="px-lg py-md font-regular">Value</th>
                </tr>
              </thead>
              <tbody>
                {tokens.map((token) => (
                  <tr key={token} className="border-b border-border last:border-b-0">
                    <td className="px-lg py-md whitespace-nowrap">
                      <Token className="font-mono">{token}</Token>
                    </td>
                    <td className="px-lg py-md">
                      <span className="flex items-center gap-sm">
                        {MODES.map((mode) => (
                          <span
                            key={mode}
                            data-theme={mode}
                            title={`${mode}: ${values[mode][token]}`}
                            className="inline-flex rounded-inner border border-border-strong bg-background-page"
                          >
                            <span className="size-6 rounded-inner" style={{ backgroundColor: `var(--${token})` }} />
                          </span>
                        ))}
                        <span className="ml-xs font-mono text-xs whitespace-nowrap text-text-secondary">
                          {values.light[token]} / {values.dark[token]}
                        </span>
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ))}
    </main>
  )
}
