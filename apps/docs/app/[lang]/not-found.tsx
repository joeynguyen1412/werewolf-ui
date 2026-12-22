"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { IconArrowLeft, IconComponents } from "@tabler/icons-react"

import { localePath, parsePathname } from "@/lib/i18n"
import { Button } from "@/registry/werewolf/ui/button"

export default function NotFound() {
  const { lang } = parsePathname(usePathname())
  const vi = lang === "vi"
  return (
    <main data-theme="dark" className="relative @container flex flex-col justify-center bg-background-sunken text-text-primary md:aspect-[11/5] md:min-h-[var(--size-panel-lg)] md:w-full">
      <div
        aria-hidden="true"
        className="aspect-[5/4] w-full bg-cover bg-[position:82%_center] [mask-image:linear-gradient(to_bottom,currentColor_75%,transparent)] md:absolute md:inset-0 md:aspect-auto md:bg-center md:[mask-image:none]"
        style={{ backgroundImage: "url(/glade/lost.webp)" }}
      />
      <div className="relative flex flex-col items-start gap-xl px-xl pb-4xl md:w-1/2 md:py-4xl md:ps-4xl lg:ps-5xl">
        <h1 className="flex flex-col gap-lg">
          <span className="font-display text-[max(var(--display-size),12cqw)] leading-none">404</span>
          <span className="text-heading-1 text-balance">{vi ? "Không tìm thấy trang" : "Page not found"}</span>
        </h1>
        <div className="flex flex-wrap gap-sm">
          <Button asChild size="lg">
            <Link href={localePath(lang, "/")}>
              <IconArrowLeft size={16} />{vi ? "Về trang chủ" : "Back to home"}
            </Link>
          </Button>
          <Button asChild size="lg" variant="secondary">
            <Link href={localePath(lang, "/components")}>
              <IconComponents size={16} />{vi ? "Xem component" : "Browse components"}
            </Link>
          </Button>
        </div>
      </div>
    </main>
  )
}
