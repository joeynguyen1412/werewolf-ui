import { CopyPageButton } from "@/components/copy-page-button"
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
    <DocsShell
      nav={navFor(lang, dict)}
      componentNav={navFor(lang, dict, "components")}
      label={dict.site.docsNavigation}
      menuLabel={dict.site.docsMenu}
      componentLabel={dict.site.componentsNavigation}
      componentMenuLabel={dict.site.componentsMenu}
      search={dict.search}
      loadingLabel={dict.site.loadingPage}
      copyPage={<CopyPageButton label={dict.nav.copyPage} copiedLabel={dict.nav.copied} />}
    >
      {children}
    </DocsShell>
  )
}
