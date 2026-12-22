"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { localePath, parsePathname } from "@/lib/i18n"
import { Button } from "@/registry/werewolf/ui/button"

export default function NotFound() {
  const { lang } = parsePathname(usePathname())
  return (
    <main className="flex flex-col items-center gap-lg px-lg py-3xl text-center">
      <h1 className="font-display text-display-1">404</h1>
      <p className="text-heading-2">{lang === "vi" ? "Không tìm thấy trang này" : "Page not found"}</p>
      <Button asChild>
        <Link href={localePath(lang, "/")}>{lang === "vi" ? "Về trang chủ" : "Back to home"}</Link>
      </Button>
    </main>
  )
}
