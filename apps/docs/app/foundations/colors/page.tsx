import type { Metadata } from "next"

import { Token } from "@/registry/werewolf/ui/token"
import { readTokenValues } from "@/lib/token-values"
import { groupColorTokens, type ColorGroup } from "@/lib/color-groups"

export const metadata: Metadata = { title: "Colors · Werewolf docs" }

type Mode = "light" | "dark"
const MODES: Mode[] = ["light", "dark"]

// Copy from the "Use for" column and the hue and status sections of docs/foundations/color.md.
const NOTES: Record<ColorGroup, string> = {
  Background:
    "App canvas, cards, popovers and menus, inputs and wells, inverted blocks. Disabled and glass are pending review: disabled controls, translucent panels behind a backdrop blur.",
  Text: "Body and headings, supporting text, hints, disabled labels, text on inverse.",
  Icon: "Icons next to primary or secondary text, icons in disabled controls.",
  Border: "Dividers and outlines, emphasized outlines, form control edges (3:1), glass edges, keyboard focus.",
  Overlay:
    "Hover and pressed states on neutral fills, dimming behind dialogs. The on-solid layers are pending review: hover and pressed on accent, danger, success and warning.",
  Accent: "Primary actions, selected states, links.",
  Hues: "Nine hues, five tokens each: the solid for chart series, status dots and avatars, a soft background and a border for badges, banners and tags, text on the soft background, and text on the solid.",
  Status:
    "Danger, success and warning are aliases of red, green and yellow. They are the only solids that take text and icons, and only with their own on-* tokens.",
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
