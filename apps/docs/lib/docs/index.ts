import type { Lang } from "@/lib/i18n"
import { readTokenValues } from "@/lib/token-values"
import { accessibilityDoc } from "./accessibility"
import { agentsDoc } from "./agents"
import { changelogDoc } from "./changelog"
import { cliDoc } from "./cli"
import { iconographyDoc } from "./iconography"
import { interactionTestingDoc } from "./interaction-testing"
import { migrationDoc } from "./migration"
import { motionDoc } from "./motion"
import { referencesDoc } from "./references"
import { screenPatternsDoc } from "./screen-patterns"
import { installationDoc } from "./installation"
import { introductionDoc } from "./introduction"
import { designSkillDoc, skillFor } from "./skill"
import { themingDoc } from "./theming"
import { troubleshootingDoc } from "./troubleshooting"
import { typographyDoc } from "./typography"
import { usageDoc } from "./usage"
import type { Doc } from "./types"

/** The written docs pages served at /docs/<slug>. Colors and Tokens are built from the token build and keep their own routes. */
export const DOC_SLUGS = [
  "introduction",
  "installation",
  "migration",
  "design-skill",
  "usage",
  "screen-patterns",
  "theming",
  "agents",
  "accessibility",
  "interaction-testing",
  "typography",
  "iconography",
  "motion",
  "cli",
  "troubleshooting",
  "changelog",
  "references",
] as const
export type DocSlug = (typeof DOC_SLUGS)[number]

export const isDocSlug = (slug: string): slug is DocSlug => (DOC_SLUGS as readonly string[]).includes(slug)

export function loadDoc(slug: DocSlug, lang: Lang): Doc {
  switch (slug) {
    case "introduction":
      return introductionDoc(lang)
    case "usage":
      return usageDoc(lang)
    case "screen-patterns":
      return screenPatternsDoc(lang)
    case "theming":
      return themingDoc(lang)
    case "agents":
      return agentsDoc(lang)
    case "accessibility":
      return accessibilityDoc(lang)
    case "interaction-testing":
      return interactionTestingDoc(lang)
    case "cli":
      return cliDoc(lang)
    case "troubleshooting":
      return troubleshootingDoc(lang)
    case "changelog":
      return changelogDoc(lang)
    case "references":
      return referencesDoc(lang)
    case "installation":
      return installationDoc(lang)
    case "migration":
      return migrationDoc(lang)
    case "design-skill":
      return designSkillDoc(lang)
    case "typography":
      return typographyDoc(lang, readTokenValues("dark"), skillFor(lang))
    case "iconography":
      return iconographyDoc(lang)
    case "motion":
      return motionDoc(lang, readTokenValues("dark"))
  }
}

/** Every public token name, so a code span that is one renders as a Token. */
export const tokenNames = (): ReadonlySet<string> => new Set(Object.keys(readTokenValues("dark")))
