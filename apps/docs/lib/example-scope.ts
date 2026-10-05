// Everything a spec example or preview may render, and the import line each name needs.
import type * as React from "react"
import { ArrowRightIcon, CheckIcon, PlusIcon, RulerIcon, TrashIcon, UserIcon } from "@phosphor-icons/react"

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/registry/werewolf/ui/alert-dialog"
import { Badge } from "@/registry/werewolf/ui/badge"
import { Button } from "@/registry/werewolf/ui/button"
import { Card, CardAction, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/registry/werewolf/ui/card"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/registry/werewolf/ui/dialog"
import { Input } from "@/registry/werewolf/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/registry/werewolf/ui/select"
import { Token } from "@/registry/werewolf/ui/token"

const ui = (file: string) => `@/components/ui/${file}`
const ICONS = "@phosphor-icons/react"

export const exampleScope: Record<string, { component: React.ElementType; from: string }> = {
  AlertDialog: { component: AlertDialog, from: ui("alert-dialog") },
  AlertDialogTrigger: { component: AlertDialogTrigger, from: ui("alert-dialog") },
  AlertDialogContent: { component: AlertDialogContent, from: ui("alert-dialog") },
  AlertDialogHeader: { component: AlertDialogHeader, from: ui("alert-dialog") },
  AlertDialogTitle: { component: AlertDialogTitle, from: ui("alert-dialog") },
  AlertDialogDescription: { component: AlertDialogDescription, from: ui("alert-dialog") },
  AlertDialogFooter: { component: AlertDialogFooter, from: ui("alert-dialog") },
  AlertDialogCancel: { component: AlertDialogCancel, from: ui("alert-dialog") },
  AlertDialogAction: { component: AlertDialogAction, from: ui("alert-dialog") },
  Badge: { component: Badge, from: ui("badge") },
  Button: { component: Button, from: ui("button") },
  Card: { component: Card, from: ui("card") },
  CardHeader: { component: CardHeader, from: ui("card") },
  CardTitle: { component: CardTitle, from: ui("card") },
  CardDescription: { component: CardDescription, from: ui("card") },
  CardAction: { component: CardAction, from: ui("card") },
  CardContent: { component: CardContent, from: ui("card") },
  CardFooter: { component: CardFooter, from: ui("card") },
  Dialog: { component: Dialog, from: ui("dialog") },
  DialogTrigger: { component: DialogTrigger, from: ui("dialog") },
  DialogContent: { component: DialogContent, from: ui("dialog") },
  DialogHeader: { component: DialogHeader, from: ui("dialog") },
  DialogTitle: { component: DialogTitle, from: ui("dialog") },
  DialogDescription: { component: DialogDescription, from: ui("dialog") },
  DialogFooter: { component: DialogFooter, from: ui("dialog") },
  DialogClose: { component: DialogClose, from: ui("dialog") },
  Input: { component: Input, from: ui("input") },
  Select: { component: Select, from: ui("select") },
  SelectTrigger: { component: SelectTrigger, from: ui("select") },
  SelectValue: { component: SelectValue, from: ui("select") },
  SelectContent: { component: SelectContent, from: ui("select") },
  SelectItem: { component: SelectItem, from: ui("select") },
  Token: { component: Token, from: ui("token") },
  CheckIcon: { component: CheckIcon, from: ICONS },
  PlusIcon: { component: PlusIcon, from: ICONS },
  ArrowRightIcon: { component: ArrowRightIcon, from: ICONS },
  TrashIcon: { component: TrashIcon, from: ICONS },
  UserIcon: { component: UserIcon, from: ICONS },
  RulerIcon: { component: RulerIcon, from: ICONS },
}

export const scopeComponents = Object.fromEntries(Object.entries(exampleScope).map(([n, s]) => [n, s.component]))

/** Import lines for the given element names, one per module, names sorted. Plain HTML tags are skipped. */
export function importsFor(names: string[]): string[] {
  const byModule = new Map<string, Set<string>>()
  for (const n of names) {
    const entry = exampleScope[n]
    if (!entry) continue
    if (!byModule.has(entry.from)) byModule.set(entry.from, new Set())
    byModule.get(entry.from)!.add(n)
  }
  return [...byModule]
    .sort(([a], [b]) => (a.startsWith("@/") === b.startsWith("@/") ? a.localeCompare(b) : a.startsWith("@/") ? 1 : -1))
    .map(([from, ns]) => `import { ${[...ns].sort().join(", ")} } from "${from}"`)
}
