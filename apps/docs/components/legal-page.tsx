import Link from "next/link"

import { localePath, type Lang } from "@/lib/i18n"

const linkClassName =
  "inline-flex min-h-(--size-target-min) items-center text-sm text-text-secondary underline outline-hidden focus-visible:focus-ring"

export function LegalPage({
  lang,
  title,
  paragraphs,
  links = [],
}: {
  lang: Lang
  title: string
  paragraphs: readonly string[]
  links?: { href: string; label: string; external?: boolean }[]
}) {
  return (
    <main className="mx-auto flex max-w-[720px] flex-col items-start gap-lg py-3xl pl-[calc(var(--spacing-md)+var(--spacing-safe-left))] pr-[calc(var(--spacing-md)+var(--spacing-safe-right))] md:pl-[calc(var(--spacing-xl)+var(--spacing-safe-left))] md:pr-[calc(var(--spacing-xl)+var(--spacing-safe-right))]">
      <h1 className="font-display text-heading-1">{title}</h1>
      {paragraphs.map((paragraph) => (
        <p key={paragraph} className="text-text-secondary">
          {paragraph}
        </p>
      ))}
      {links.length > 0 ? (
        <div className="flex flex-wrap gap-lg">
          {links.map((link) =>
            link.external ? (
              <a key={link.href} href={link.href} className={linkClassName}>
                {link.label}
              </a>
            ) : (
              <Link key={link.href} href={localePath(lang, link.href)} className={linkClassName}>
                {link.label}
              </Link>
            ),
          )}
        </div>
      ) : null}
    </main>
  )
}
