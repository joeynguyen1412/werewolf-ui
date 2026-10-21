"use client"

import * as React from "react"
import { usePathname } from "next/navigation"
import { IconLayoutDashboard, IconLogout, IconUser, IconUserCircle } from "@tabler/icons-react"

import { Avatar } from "@/registry/werewolf/ui/avatar"
import { Button } from "@/registry/werewolf/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/registry/werewolf/ui/dropdown-menu"
import { format, type Dictionary } from "@/lib/dictionaries"
import { proPath, type Lang } from "@/lib/i18n"
import { initials, loadProAccount, signOutOfPro, type ProAccount } from "@/lib/site-account"
import { proHref, proLoginHref, publicPath } from "@/lib/site-zone"

function useProAccount(enabled: boolean): ProAccount {
  const [account, setAccount] = React.useState<ProAccount>(enabled ? { status: "loading" } : { status: "off" })
  React.useEffect(() => {
    if (!enabled) return
    let live = true
    void loadProAccount().then((next) => {
      if (live) setAccount(next)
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
  if (account.status === "loading")
    return <span data-slot="account-slot" aria-hidden="true" className="inline-block h-element-md w-20" />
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
        <DropdownMenuLabel className="max-w-64">
          <span className="block truncate" title={account.email}>
            {account.email}
          </span>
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
              .then(() => window.location.reload())
              .catch(() => {})
          }}
        >
          {dict.signOut}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
