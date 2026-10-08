import type { Lang } from "@/lib/i18n"
import { readTokenValues } from "@/lib/token-values"
import { iconographyDoc } from "./iconography"
import { installationDoc } from "./installation"
import { designSkillDoc, parseSkill } from "./skill"
import { typographyDoc } from "./typography"
import type { Doc } from "./types"

/** The written docs pages served at /docs/<slug>. Colors and Tokens are built from the token build and keep their own routes. */
export const DOC_SLUGS = ["installation", "design-skill", "typography", "iconography"] as const
export type DocSlug = (typeof DOC_SLUGS)[number]

export const isDocSlug = (slug: string): slug is DocSlug => (DOC_SLUGS as readonly string[]).includes(slug)

/** Reads the token build and the skill file, so call it on the server. */
export function loadDoc(slug: DocSlug, lang: Lang): Doc {
  switch (slug) {
    case "installation":
      return installationDoc(lang)
    case "design-skill":
      return designSkillDoc(lang)
    case "typography":
      return typographyDoc(lang, readTokenValues("dark"), parseSkill())
    case "iconography":
      return iconographyDoc(lang)
  }
}

/** Every public token name, so a code span that is one renders as a Token. */
export const tokenNames = (): ReadonlySet<string> => new Set(Object.keys(readTokenValues("dark")))
