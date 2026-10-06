// Everything a spec example or preview may render, and the import line each name needs.
import type * as React from "react"
import {
  ArrowRightIcon,
  ChartLineIcon,
  CheckIcon,
  DotsThreeIcon,
  EnvelopeSimpleIcon,
  GearSixIcon,
  HouseIcon,
  LinkIcon,
  ListIcon,
  LockSimpleIcon,
  MagnifyingGlassIcon,
  PlusIcon,
  RulerIcon,
  SquaresFourIcon,
  TrashIcon,
  UserIcon,
} from "@phosphor-icons/react"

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
import { Avatar } from "@/registry/werewolf/ui/avatar"
import { Badge } from "@/registry/werewolf/ui/badge"
import { Button } from "@/registry/werewolf/ui/button"
import { Checkbox } from "@/registry/werewolf/ui/checkbox"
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
import { Field, FieldControl, FieldDescription, FieldError, FieldLabel } from "@/registry/werewolf/ui/field"
import { Input } from "@/registry/werewolf/ui/input"
import { Label } from "@/registry/werewolf/ui/label"
import { Progress } from "@/registry/werewolf/ui/progress"
import { RadioGroup, RadioGroupItem } from "@/registry/werewolf/ui/radio-group"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
} from "@/registry/werewolf/ui/select"
import { Separator } from "@/registry/werewolf/ui/separator"
import { Skeleton } from "@/registry/werewolf/ui/skeleton"
import { Spinner } from "@/registry/werewolf/ui/spinner"
import { Switch } from "@/registry/werewolf/ui/switch"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/registry/werewolf/ui/tabs"
import { Textarea } from "@/registry/werewolf/ui/textarea"
import { Token } from "@/registry/werewolf/ui/token"
import { Tooltip } from "@/registry/werewolf/ui/tooltip"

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
  Avatar: { component: Avatar, from: ui("avatar") },
  Badge: { component: Badge, from: ui("badge") },
  Button: { component: Button, from: ui("button") },
  Card: { component: Card, from: ui("card") },
  Checkbox: { component: Checkbox, from: ui("checkbox") },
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
  Field: { component: Field, from: ui("field") },
  FieldLabel: { component: FieldLabel, from: ui("field") },
  FieldControl: { component: FieldControl, from: ui("field") },
  FieldDescription: { component: FieldDescription, from: ui("field") },
  FieldError: { component: FieldError, from: ui("field") },
  Input: { component: Input, from: ui("input") },
  Label: { component: Label, from: ui("label") },
  Progress: { component: Progress, from: ui("progress") },
  RadioGroup: { component: RadioGroup, from: ui("radio-group") },
  RadioGroupItem: { component: RadioGroupItem, from: ui("radio-group") },
  Select: { component: Select, from: ui("select") },
  SelectTrigger: { component: SelectTrigger, from: ui("select") },
  SelectValue: { component: SelectValue, from: ui("select") },
  SelectContent: { component: SelectContent, from: ui("select") },
  SelectItem: { component: SelectItem, from: ui("select") },
  SelectGroup: { component: SelectGroup, from: ui("select") },
  SelectLabel: { component: SelectLabel, from: ui("select") },
  SelectSeparator: { component: SelectSeparator, from: ui("select") },
  Separator: { component: Separator, from: ui("separator") },
  Skeleton: { component: Skeleton, from: ui("skeleton") },
  Spinner: { component: Spinner, from: ui("spinner") },
  Switch: { component: Switch, from: ui("switch") },
  Tabs: { component: Tabs, from: ui("tabs") },
  TabsList: { component: TabsList, from: ui("tabs") },
  TabsTrigger: { component: TabsTrigger, from: ui("tabs") },
  TabsContent: { component: TabsContent, from: ui("tabs") },
  Textarea: { component: Textarea, from: ui("textarea") },
  Token: { component: Token, from: ui("token") },
  Tooltip: { component: Tooltip, from: ui("tooltip") },
  CheckIcon: { component: CheckIcon, from: ICONS },
  PlusIcon: { component: PlusIcon, from: ICONS },
  ArrowRightIcon: { component: ArrowRightIcon, from: ICONS },
  TrashIcon: { component: TrashIcon, from: ICONS },
  UserIcon: { component: UserIcon, from: ICONS },
  RulerIcon: { component: RulerIcon, from: ICONS },
  HouseIcon: { component: HouseIcon, from: ICONS },
  ChartLineIcon: { component: ChartLineIcon, from: ICONS },
  GearSixIcon: { component: GearSixIcon, from: ICONS },
  SquaresFourIcon: { component: SquaresFourIcon, from: ICONS },
  ListIcon: { component: ListIcon, from: ICONS },
  LinkIcon: { component: LinkIcon, from: ICONS },
  MagnifyingGlassIcon: { component: MagnifyingGlassIcon, from: ICONS },
  EnvelopeSimpleIcon: { component: EnvelopeSimpleIcon, from: ICONS },
  LockSimpleIcon: { component: LockSimpleIcon, from: ICONS },
  DotsThreeIcon: { component: DotsThreeIcon, from: ICONS },
}

// Handlers an example or preview may name, such as onRemove={removeToken}. The docs render examples without app
// state, so they do nothing; the printed code shows where the app's own handler goes.
export const exampleHandlers: Record<string, () => void> = {
  removeToken: () => {},
}

export const scopeComponents = Object.fromEntries(Object.entries(exampleScope).map(([n, s]) => [n, s.component]))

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
