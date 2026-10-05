import type { Metadata } from "next"
import Link from "next/link"
import { Geist, JetBrains_Mono } from "next/font/google"

import "./globals.css"

// `variable`, not `className`: the font-family-* tokens already name Geist and JetBrains Mono, and next/font
// registers the faces under those names, so only the @font-face is needed. className would override the tokens.
const geist = Geist({ subsets: ["latin"], variable: "--next-font-geist" })
const mono = JetBrains_Mono({ subsets: ["latin"], variable: "--next-font-jetbrains-mono" })

export const metadata: Metadata = {
  title: "Werewolf playground",
  description: "Werewolf components in dark and light.",
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${geist.variable} ${mono.variable}`}>
      <body>
        <nav aria-label="Docs" className="border-b border-border">
          <div className="mx-auto flex h-element-lg max-w-6xl items-center gap-lg px-xl font-mono text-sm">
            <span className="text-text-primary">werewolf-ui</span>
            <Link className="text-text-secondary hover:text-text-primary focus-visible:focus-ring rounded-inner" href="/playground">
              Button
            </Link>
            <Link className="text-text-secondary hover:text-text-primary focus-visible:focus-ring rounded-inner" href="/playground/badge">
              Badge
            </Link>
            <Link className="text-text-secondary hover:text-text-primary focus-visible:focus-ring rounded-inner" href="/playground/card">
              Card
            </Link>
            <Link className="text-text-secondary hover:text-text-primary focus-visible:focus-ring rounded-inner" href="/playground/dialog">
              Dialog
            </Link>
            <Link className="text-text-secondary hover:text-text-primary focus-visible:focus-ring rounded-inner" href="/playground/input">
              Input
            </Link>
            <Link className="text-text-secondary hover:text-text-primary focus-visible:focus-ring rounded-inner" href="/tokens">
              Tokens
            </Link>
          </div>
        </nav>
        {children}
      </body>
    </html>
  )
}
