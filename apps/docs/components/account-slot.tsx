"use client"

import * as React from "react"
import { usePathname } from "next/navigation"
import { IconCheck, IconLayoutDashboard, IconLogout, IconUser, IconUserCircle } from "@tabler/icons-react"

import { Avatar } from "@/registry/werewolf/ui/avatar"
import { Badge } from "@/registry/werewolf/ui/badge"
import { Button } from "@/registry/werewolf/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/registry/werewolf/ui/dropdown-menu"
import { Skeleton } from "@/registry/werewolf/ui/skeleton"
import { readAccountHint, writeAccountHint } from "@/lib/account-hint"
import { format, type Dictionary } from "@/lib/dictionaries"
import { proPath, type Lang } from "@/lib/i18n"
import { initials, loadProAccount, signOutOfPro, type ProAccount } from "@/lib/site-account"
import { proHref, proLoginHref, publicPath } from "@/lib/site-zone"

function useProAccount(enabled: boolean): ProAccount {
  const [account, setAccount] = React.useState<ProAccount>(enabled ? { status: "loading" } : { status: "off" })
  // Before the first paint after hydration: show the last known account, then let the session check correct it.
  React.useLayoutEffect(() => {
    if (!enabled) return
    const hint = readAccountHint()
    if (hint) setAccount(hint)
  }, [enabled])
  React.useEffect(() => {
    if (!enabled) return
    let live = true
    void loadProAccount().then((next) => {
      if (!live) return
      writeAccountHint(next)
      setAccount(next)
    })
    return () => {
      live = false
    }
  }, [enabled])
  return account
}

export function AccountSlot({ lang, enabled, dict }: { lang: Lang; enabled: boolean; dict: Dictionary["account"] }) {
  const account = useProAccount(enabled)
  const pathname = publicPath(usePathname() ?? "/")

  if (account.status === "off") return null
  // First visit, nothing known yet: an avatar-sized placeholder instead of an empty gap.
  if (account.status === "loading")
    return (
      <span data-slot="account-slot" aria-hidden="true" className="inline-flex size-element-md items-center justify-center">
        <Skeleton shape="circular" size="sm" />
      </span>
    )
  if (account.status === "signed-out")
    return (
      <Button asChild variant="ghost" size="md">
        <a data-slot="account-slot" href={proLoginHref(lang, pathname)}>
          <IconUser size={16} aria-hidden />
          {dict.signIn}
        </a>
      </Button>
    )
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          data-slot="account-slot"
          variant="ghost"
          size="md"
          iconOnly
          aria-label={format(dict.menuFor, { email: account.email })}
        >
          <Avatar size="sm" alt="">
            {initials(account.email)}
          </Avatar>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuLabel className="flex max-w-72 items-center gap-sm">
          <span className="min-w-0 flex-1 truncate" title={account.email}>
            {account.email}
          </span>
          {account.access ? (
            <Badge variant="success" className="shrink-0">
              <IconCheck size={12} aria-hidden="true" />
              {dict.planPro}
            </Badge>
          ) : (
            <Badge className="shrink-0">{dict.planFree}</Badge>
          )}
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <a href={proHref(lang, "/account")}>
            <IconUserCircle size={16} aria-hidden />
            {dict.account}
          </a>
        </DropdownMenuItem>
        {account.access && (
          <DropdownMenuItem asChild>
            <a href={proPath(lang)}>
              <IconLayoutDashboard size={16} aria-hidden />
              {dict.library}
            </a>
          </DropdownMenuItem>
        )}
        <DropdownMenuItem
          leadingIcon={<IconLogout size={16} aria-hidden />}
          onSelect={() => {
            void signOutOfPro()
              .then(() => {
                writeAccountHint({ status: "signed-out" })
                window.location.reload()
              })
              .catch(() => {})
          }}
        >
          {dict.signOut}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
