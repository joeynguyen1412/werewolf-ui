import type { Metadata, Viewport } from "next"
import { notFound } from "next/navigation"
import { Geist, JetBrains_Mono } from "next/font/google"
import localFont from "next/font/local"

import { DocsAnalytics } from "@/lib/analytics-client"

import { CookieConsent } from "@/components/cookie-consent"
import { ProEffects } from "@/components/home/zone-effects"
import { ProEffectsPreload } from "@/components/home/zone-effects-preload"
import { NavPendingProvider } from "@/components/nav-pending"
import { PrefsSync } from "@/components/prefs-sync"
import { SiteFooter } from "@/components/site-footer"
import { SiteHeader } from "@/components/site-header"
import { SiteToaster } from "@/components/site-toaster"
import { getDictionary } from "@/lib/dictionaries"
import { isLang, locales } from "@/lib/i18n"
import { proZoneEnabled } from "@/lib/site-zone"
import { searchGroups } from "@/lib/search-groups"
import { prefsScript } from "@/lib/site-prefs"
import { OG_IMAGE } from "@/lib/seo"
import { SITE_URL } from "@/lib/site-url.mjs"
import { fetchZoneMenu } from "@/lib/zone-menu"
import "../globals.css"

// `variable`, not `className`: the font-family-* tokens already name Geist and JetBrains Mono, and next/font
// registers the faces under those names, so only the @font-face is needed. className would override the tokens.
const geist = Geist({ subsets: ["latin", "vietnamese"], variable: "--next-font-geist" })
const mono = JetBrains_Mono({ subsets: ["latin", "vietnamese"], variable: "--next-font-jetbrains-mono" })
// Display face for the homepage H1 and section titles (docs/DECISIONS.md 2026-10-22) and the one H1 of every other
// page (2026-10-26): Werewolf Dot, built from packages/font (2026-12-05). It is not a token: registry components
// and all other headings keep font-family-sans. weight is a range because the font is variable: wght sets the dot size.
const display = localFont({
  src: "../../../../packages/font/fonts/WerewolfDot.woff2",
  weight: "100 900",
  variable: "--next-font-display",
  display: "swap",
})

export const dynamicParams = false
export const generateStaticParams = () => locales.map((lang) => ({ lang }))

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: "Werewolf docs",
  description: "The agent-ready design system built for Agent Experience (AX), in dark and light.",
  openGraph: { images: [OG_IMAGE] },
  twitter: { card: "summary_large_image", images: [OG_IMAGE.url] },
}

// viewport-fit=cover lets the page draw under the notch and the home indicator, so env(safe-area-inset-*) and the
// spacing-safe-* tokens are no longer 0 on those devices and the Sheet and Toast demos show the inset.
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
}

export default async function RootLayout({
  children,
  params,
}: {
  children: React.ReactNode
  params: Promise<{ lang: string }>
}) {
  const { lang } = await params
  if (!isLang(lang)) notFound()
  const dict = getDictionary(lang)
  const proZone = proZoneEnabled()
  const proMenu = await fetchZoneMenu(lang)
  return (
    <html lang={lang} suppressHydrationWarning className={`${geist.variable} ${mono.variable} ${display.variable}`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: prefsScript }} />
      </head>
      <body>
        <PrefsSync lang={lang} />
        {/* Before the page, so it mounts first and shows the toasts of actions (copy, favorite, theme). */}
        <SiteToaster lang={lang} />
        <ProEffectsPreload enabled={proZone} />
        <ProEffects enabled={proZone} spotlight={false} />
        <a
          href="#content"
          className="sr-only focus-visible:not-sr-only focus-visible:fixed focus-visible:top-sm focus-visible:left-sm focus-visible:z-tooltip focus-visible:rounded-element focus-visible:bg-background-raised focus-visible:px-md focus-visible:py-sm focus-visible:focus-ring"
        >
          {dict.site.skipToContent}
        </a>
        <div data-slot="site-frame" className="mx-auto flex min-h-dvh w-full max-w-[1536px] flex-col border-x border-border">
          {/* Header and docs links report a page on its way, so the docs content area can hold or skeleton it. */}
          <NavPendingProvider>
            <SiteHeader
              lang={lang}
              searchGroups={searchGroups(lang, dict, proMenu)}
              proAccounts={proZone}
              proMenu={proMenu}
            />
            {/* Pages render their own <main>; this wrapper is only the skip-link target. */}
            <div id="content" tabIndex={-1} className="flex-1 outline-hidden">
              {children}
            </div>
            <SiteFooter lang={lang} effects={proZone} />
          </NavPendingProvider>
        </div>
        <CookieConsent lang={lang} dict={dict.cookies} />
        <DocsAnalytics />
      </body>
    </html>
  )
}
