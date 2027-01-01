import Link from "next/link"

import { Button } from "@/registry/werewolf/ui/button"
import { blogPostPath } from "@/lib/blog-path"
import { AXIS_RESULT, type HomeCopy } from "@/lib/docs/home"
import { localePath, type Lang } from "@/lib/i18n"

const ROWS = ["colors", "lint"] as const

/**
 * The measured counterpart of the illustrated comparison above it: what the AXIS runs left in the code, with plain
 * Tailwind and with Werewolf. The numbers come from AXIS_RESULT, which a test compares with the blog post.
 */
export function Proof({ lang, copy }: { lang: Lang; copy: HomeCopy["proof"] }) {
  const format = new Intl.NumberFormat(lang)
  const { plain, werewolf } = AXIS_RESULT
  return (
    <div data-slot="proof" className="flex flex-col items-start gap-lg">
      <div className="w-full overflow-clip rounded-container surface-panel">
        <table className="w-full table-fixed border-collapse text-start">
          <caption className="sr-only">{copy.caption}</caption>
          <thead>
            <tr className="border-b border-border align-bottom">
              <td className="hidden sm:table-cell" />
              {[
                { label: copy.plain, runs: plain.runs },
                { label: copy.werewolf, runs: werewolf.runs },
              ].map(({ label, runs }) => (
                <th key={label} scope="col" className="px-md py-md text-start text-sm font-medium text-text-primary md:px-lg">
                  {label}
                  <span className="block font-regular text-text-secondary">{copy.runs.replace("{n}", String(runs))}</span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {ROWS.map((row) => (
              <tr key={row} className="border-border not-last:border-b">
                <th scope="row" className="hidden px-md py-lg text-start text-sm font-regular text-text-secondary sm:table-cell md:px-lg">
                  {copy.rows[row]}
                </th>
                {[plain, werewolf].map((setup) => (
                  <td key={setup.runs} className="px-md py-lg md:px-lg">
                    <span className="block text-display-2 tabular-nums text-text-primary">{format.format(setup[row])}</span>
                    <span className="block text-sm text-text-secondary sm:hidden">
                      {copy.rows[row]}
                    </span>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-sm text-text-secondary text-pretty">{copy.note}</p>
      <Button asChild size="md" variant="secondary">
        <Link href={localePath(lang, blogPostPath("axis-benchmark"))}>{copy.link}</Link>
      </Button>
    </div>
  )
}
