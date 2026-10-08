import { DocsShell } from "@/components/docs-sidebar"
import { getDictionary } from "@/lib/dictionaries"
import type { Lang } from "@/lib/i18n"
import { navFor } from "@/lib/nav"

export default async function DocsLayout({
  children,
  params,
}: {
  children: React.ReactNode
  params: Promise<{ lang: string }>
}) {
  const lang = (await params).lang as Lang
  const dict = getDictionary(lang)
  return (
    <DocsShell nav={navFor(lang, dict)} label={dict.site.docsNavigation} menuLabel={dict.site.docsMenu}>
      {children}
    </DocsShell>
  )
}
