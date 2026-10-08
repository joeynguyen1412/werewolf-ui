import type { Metadata } from "next"
import { Geist, JetBrains_Mono } from "next/font/google"
import { Analytics } from "@vercel/analytics/next"

import { prefsScript } from "@/lib/site-prefs"
import { Sidebar } from "./sidebar"
import { SiteSettings } from "./site-settings"
import "./globals.css"

// `variable`, not `className`: the font-family-* tokens already name Geist and JetBrains Mono, and next/font
// registers the faces under those names, so only the @font-face is needed. className would override the tokens.
const geist = Geist({ subsets: ["latin"], variable: "--next-font-geist" })
const mono = JetBrains_Mono({ subsets: ["latin"], variable: "--next-font-jetbrains-mono" })

export const metadata: Metadata = {
  title: "Werewolf docs",
  description: "Werewolf components in dark and light.",
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning className={`${geist.variable} ${mono.variable}`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: prefsScript }} />
      </head>
      <body>
        <a
          href="#content"
          className="sr-only focus-visible:not-sr-only focus-visible:fixed focus-visible:top-sm focus-visible:left-sm focus-visible:z-50 focus-visible:rounded-element focus-visible:bg-background-raised focus-visible:px-md focus-visible:py-sm focus-visible:focus-ring"
        >
          Skip to content
        </a>
        <div className="md:flex">
          <Sidebar />
          {/* Pages render their own <main>; this wrapper is only the skip-link target. */}
          <div id="content" tabIndex={-1} className="min-w-0 flex-1 outline-hidden">
            {/* Sticky from md only: below md the menu bar is the sticky one, and the settings wrap to two rows. */}
            <div className="flex justify-end border-b border-border bg-background-page px-md py-sm md:sticky md:top-0 md:z-30 md:px-xl">
              <SiteSettings />
            </div>
            {children}
          </div>
        </div>
        <Analytics />
      </body>
    </html>
  )
}
