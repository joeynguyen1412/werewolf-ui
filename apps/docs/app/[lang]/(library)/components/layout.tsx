import { IconLayoutGrid } from "@tabler/icons-react"

import { DocsShell } from "@/components/docs-sidebar"
import { PrefsRow } from "@/components/prefs-row"
import { getDictionary } from "@/lib/dictionaries"
import { localePath, type Lang } from "@/lib/i18n"
import { navFor } from "@/lib/nav"
import { withNativeLabels } from "@/lib/native-nav"

// The components library in the docs shell (Joey, 2026-11-03): the sidebar names every group, with its icon, and every
// component inside it. The index shows the cards straight on the canvas; a component page is one panel like a docs
// page.
export default async function ComponentsLayout({ children, params }: { children: React.ReactNode; params: Promise<{ lang: string }> }) {
  const lang = (await params).lang as Lang
  const dict = getDictionary(lang)
  const index = localePath(lang, "/components")
  return (
    <DocsShell
      nav={withNativeLabels(navFor(lang, dict, "components"), lang, dict.componentDoc.nativeLabel)}
      label={dict.library.groupsNav}
      menuLabel={dict.library.menu}
      sheetTitle={dict.header.components}
      footer={<PrefsRow lang={lang} dict={dict} />}
      overview={{ title: dict.library.allComponents, href: index, icon: <IconLayoutGrid size={20} aria-hidden /> }}
      barePaths={[index]}
      crumbLabel={dict.site.breadcrumb}
    >
      {children}
    </DocsShell>
  )
}
