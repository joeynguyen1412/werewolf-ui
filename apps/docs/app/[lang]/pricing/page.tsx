import type { Metadata } from "next"
import Link from "next/link"

import { Button } from "@/registry/werewolf/ui/button"
import { getDictionary } from "@/lib/dictionaries"
import type { Lang } from "@/lib/i18n"
import { pageMetadata } from "@/lib/seo"
import { proHref } from "@/lib/site-zone"

type Props = { params: Promise<{ lang: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const lang = (await params).lang as Lang
  return pageMetadata({ lang, path: "/pricing", title: getDictionary(lang).titles.pricing })
}

export default async function PricingPage({ params }: Props) {
  const lang = (await params).lang as Lang
  const dict = getDictionary(lang)
  return (
    <main className="mx-auto flex max-w-[720px] flex-col items-start gap-lg py-3xl pl-[calc(var(--spacing-md)+var(--spacing-safe-left))] pr-[calc(var(--spacing-md)+var(--spacing-safe-right))] md:pl-[calc(var(--spacing-xl)+var(--spacing-safe-left))] md:pr-[calc(var(--spacing-xl)+var(--spacing-safe-right))]">
      <h1 className="font-display text-heading-1">{dict.comingSoon.pricing.title}</h1>
      <p className="text-text-secondary">{dict.comingSoon.pricing.body}</p>
      <Button asChild variant="secondary">
        <Link href={proHref(lang, "/pricing")}>{dict.legal.pricing}</Link>
      </Button>
    </main>
  )
}
