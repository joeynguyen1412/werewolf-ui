import { localePath, type Lang } from "@/lib/i18n"

export const NPM_URL = "https://www.npmjs.com/package/werewolf-ui"

// The repository is private, so a link to its LICENSE file is a 404 for visitors. The MIT license is section 2 of the
// Terms, which also say where the full text ships (the LICENSE file in the npm package).
export const mitLicensePath = (lang: Lang) => `${localePath(lang, "/terms")}#section-2`
