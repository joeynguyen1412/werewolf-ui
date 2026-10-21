import { IconBrandGithub } from "@tabler/icons-react"

import { Button } from "@/registry/werewolf/ui/button"
import { format, type Dictionary } from "@/lib/dictionaries"
import { formatStars } from "@/lib/github-stars"
import type { Lang } from "@/lib/i18n"
import { GITHUB_URL } from "@/lib/site-links"

export function GithubLink({ lang, stars, dict }: { lang: Lang; stars: number | null; dict: Dictionary["header"] }) {
  const count = stars == null ? null : formatStars(lang, stars)
  const label =
    count == null
      ? { iconOnly: true as const, "aria-label": dict.github }
      : { "aria-label": format(dict.githubStars, { count }) }
  return (
    <Button asChild variant="ghost" size="md" {...label} className="hidden md:inline-flex">
      <a href={GITHUB_URL}>
        <IconBrandGithub size={16} aria-hidden />
        {count != null && <span className="tabular-nums">{count}</span>}
      </a>
    </Button>
  )
}
