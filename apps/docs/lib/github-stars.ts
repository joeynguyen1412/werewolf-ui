import type { Lang } from "@/lib/i18n"
import type { Fetcher } from "@/lib/site-account"
import { GITHUB_REPO } from "@/lib/site-links"

const serverFetch: Fetcher = (input, init) => fetch(input, init)

export async function githubStars(fetcher: Fetcher = serverFetch): Promise<number | null> {
  try {
    const res = await fetcher(`https://api.github.com/repos/${GITHUB_REPO}`, {
      headers: { accept: "application/vnd.github+json" },
      next: { revalidate: 3600 },
      signal: AbortSignal.timeout(3000),
    } as RequestInit)
    if (!res.ok) return null
    const count = ((await res.json()) as { stargazers_count?: unknown }).stargazers_count
    return typeof count === "number" && Number.isFinite(count) ? count : null
  } catch {
    return null
  }
}

export const formatStars = (lang: Lang, count: number) =>
  new Intl.NumberFormat(lang, { notation: "compact", maximumFractionDigits: 1 }).format(count)
