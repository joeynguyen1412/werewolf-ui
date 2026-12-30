import { localePath, type Lang } from "@/lib/i18n"

export const NPM_URL = "https://www.npmjs.com/package/werewolf-ui"

// The MIT license link stays on this site instead of linking the LICENSE file on GitHub. The MIT license is section 2 of the
// Terms, which also say where the full text ships (the LICENSE file in the npm package).
export const mitLicensePath = (lang: Lang) => `${localePath(lang, "/terms")}#section-2`

export const GITHUB_URL = "https://github.com/joeynguyen1412/werewolf-ui"
