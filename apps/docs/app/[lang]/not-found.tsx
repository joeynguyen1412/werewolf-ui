"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { IconArrowLeft, IconComponents } from "@tabler/icons-react"

import { LogoMark } from "@/components/logo-mark"
import { localePath, parsePathname } from "@/lib/i18n"
import { Button } from "@/registry/werewolf/ui/button"

function LostTrail() {
  return (
    <svg aria-hidden="true" viewBox="0 0 640 200" className="w-full max-w-panel-xl text-text-primary" fill="currentColor">
      <defs>
        <pattern id="pine-dots" width="5" height="5" patternUnits="userSpaceOnUse">
          <circle cx="2.5" cy="2.5" r="1.9" />
        </pattern>
        <path id="pine" d="M0 0 18 40H10L26 69H15L35 105H5V120H-5V105H-35L-15 69H-26L-10 40H-18Z" />
        <path id="spark" d="M-2-9H2V-2H9V2H2V9H-2V2H-9V-2H-2Z" />
      </defs>
      <g fill="url(#pine-dots)">
        <use href="#pine" transform="translate(45 100) scale(.65)" />
        <use href="#pine" transform="translate(98 58)" />
        <use href="#pine" transform="translate(135 118) scale(.5)" />
        <use href="#pine" transform="translate(502 106) scale(.6)" />
        <use href="#pine" transform="translate(553 48) scale(1.08)" />
        <use href="#pine" transform="translate(605 118) scale(.5)" />
      </g>
      <g className="text-text-tertiary">
        <use href="#spark" transform="translate(44 56)" />
        <use href="#spark" transform="translate(156 32) scale(.6)" />
        <use href="#spark" transform="translate(487 54)" />
        <use href="#spark" transform="translate(593 27) scale(.6)" />
        <circle cx="116" cy="17" r="2" />
        <circle cx="142" cy="85" r="2" />
        <circle cx="255" cy="36" r="2" />
        <circle cx="512" cy="28" r="2" />
        <circle cx="607" cy="82" r="2" />
      </g>
      <g className="font-display" fontSize="160" textAnchor="middle">
        <text x="213" y="156">4</text>
        <text x="445" y="156">4</text>
      </g>
      <svg x="265" y="48" width="110" height="110" viewBox="0 0 100 100">
        <LogoMark className="size-full" />
      </svg>
    </svg>
  )
}

export default function NotFound() {
  const { lang } = parsePathname(usePathname())
  const vi = lang === "vi"
  return (
    <main className="flex min-h-[65dvh] flex-col items-center justify-center gap-xl px-lg py-4xl text-center">
      <LostTrail />
      <div className="flex flex-col gap-sm">
        <h1 className="font-display text-display-2">
          <span className="sr-only">404 </span>{vi ? "Không tìm thấy trang" : "Page not found"}
        </h1>
        <p className="text-balance text-text-secondary">
          {vi ? "Trang này có thể đã đổi địa chỉ hoặc đường dẫn bị sai." : "This page may have moved, or the link may be incorrect."}
        </p>
      </div>
      <div className="flex flex-wrap justify-center gap-sm">
        <Button asChild size="lg">
          <Link href={localePath(lang, "/")}><IconArrowLeft size={16} />{vi ? "Về trang chủ" : "Back to home"}</Link>
        </Button>
        <Button asChild size="lg" variant="secondary">
          <Link href={localePath(lang, "/components")}><IconComponents size={16} />{vi ? "Xem component" : "Browse components"}</Link>
        </Button>
      </div>
    </main>
  )
}
