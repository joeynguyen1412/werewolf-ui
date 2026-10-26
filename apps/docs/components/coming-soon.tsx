import Link from "next/link"

import { Badge } from "@/registry/werewolf/ui/badge"
import { Button } from "@/registry/werewolf/ui/button"
import { localePath, type Lang } from "@/lib/i18n"

/** A page that says what is not ready yet: a badge, the title, a few plain lines and one link. */
export function ComingSoon({
  lang,
  badge,
  title,
  link,
  linkPath,
  children,
}: {
  lang: Lang
  badge: string
  title: string
  link: string
  linkPath: string
  children: React.ReactNode
}) {
  return (
    <main className="mx-auto flex max-w-[720px] flex-col items-start gap-lg py-3xl pl-[calc(var(--spacing-md)+var(--spacing-safe-left))] pr-[calc(var(--spacing-md)+var(--spacing-safe-right))] md:pl-[calc(var(--spacing-xl)+var(--spacing-safe-left))] md:pr-[calc(var(--spacing-xl)+var(--spacing-safe-right))]">
      <Badge variant="accent">{badge}</Badge>
      <h1 className="font-display text-heading-1">{title}</h1>
      <div className="flex flex-col gap-md">{children}</div>
      <Button asChild variant="secondary">
        <Link href={localePath(lang, linkPath)}>{link}</Link>
      </Button>
    </main>
  )
}
