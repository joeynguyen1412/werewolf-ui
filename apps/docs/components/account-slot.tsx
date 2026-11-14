"use client"

import * as React from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { IconCheck, IconHeart, IconLayoutDashboard, IconLogin2, IconLogout, IconUser, IconUserCircle } from "@tabler/icons-react"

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
import { useFavorites } from "@/lib/favorites"
import { localePath, proPath, type Lang } from "@/lib/i18n"
import { initials, loadProAccount, signOutOfPro, type ProAccount } from "@/lib/site-account"
import { proHref, proLoginHref, publicPath } from "@/lib/site-zone"
import { toastSignOutFailed } from "@/lib/action-toasts"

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

// The user button in the header. It always opens a menu, signed in or not, because the favorites are there: they live
// in this browser and need no account. Signed in, the menu also names the account and its plan; signed out it offers
// Sign in; without the Pro zone (local and preview builds) it holds the favorites alone.
export function AccountSlot({ lang, enabled, dict }: { lang: Lang; enabled: boolean; dict: Dictionary["account"] }) {
  const account = useProAccount(enabled)
  const pathname = publicPath(usePathname() ?? "/")
  const favorites = useFavorites().length

  // Because nothing is known on a first visit, an avatar-sized placeholder holds the space and the header does not shift.
  if (account.status === "loading")
    return (
      <span data-slot="account-slot" aria-hidden="true" className="inline-flex size-element-md items-center justify-center">
        <Skeleton shape="circular" size="sm" />
      </span>
    )
  const signedIn = account.status === "signed-in"
  const favoritesItem = (
    <DropdownMenuItem asChild>
      <Link href={localePath(lang, "/favorites")}>
        <IconHeart size={16} aria-hidden />
        <span className="flex-1">{dict.favorites}</span>
        {favorites > 0 && <span className="font-mono text-xs text-text-secondary tabular-nums">{favorites}</span>}
      </Link>
    </DropdownMenuItem>
  )
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          data-slot="account-slot"
          variant="secondary"
          size="md"
          iconOnly
          aria-label={signedIn ? format(dict.menuFor, { email: account.email }) : dict.menu}
        >
          {signedIn ? (
            <Avatar size="sm" alt="">
              {initials(account.email)}
            </Avatar>
          ) : (
            <IconUser size={16} aria-hidden />
          )}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {signedIn ? (
          <>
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
            {favoritesItem}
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
                  .catch(toastSignOutFailed)
              }}
            >
              {dict.signOut}
            </DropdownMenuItem>
          </>
        ) : (
          <>
            {favoritesItem}
            {account.status === "signed-out" && (
              <>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <a href={proLoginHref(lang, pathname)}>
                    <IconLogin2 size={16} aria-hidden />
                    {dict.signIn}
                  </a>
                </DropdownMenuItem>
              </>
            )}
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
