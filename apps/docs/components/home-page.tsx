import Link from "next/link"

import { Badge } from "@/registry/werewolf/ui/badge"
import { Button } from "@/registry/werewolf/ui/button"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/registry/werewolf/ui/card"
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
import { Field, FieldControl, FieldLabel } from "@/registry/werewolf/ui/field"
import { Input } from "@/registry/werewolf/ui/input"
import { Switch } from "@/registry/werewolf/ui/switch"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/registry/werewolf/ui/table"
import { Inline } from "@/components/doc-view"
import { format, getDictionary } from "@/lib/dictionaries"
import { homeCopy, type HomeCopy } from "@/lib/docs/home"
import { localePath, type Lang } from "@/lib/i18n"
import { components } from "@/lib/nav"

const sectionClassName = "mx-auto flex w-full max-w-5xl flex-col gap-xl px-md py-3xl md:px-xl"

/** The marketing page: hero, a live screen built from the components, what's inside, agents, the maker, the closing call. */
export function HomePage({ lang, tokenNames }: { lang: Lang; tokenNames: ReadonlySet<string> }) {
  const dict = getDictionary(lang)
  const c = homeCopy(lang)
  const getStarted = localePath(lang, "/docs/installation")
  const inline = (text: string) => <Inline text={text} lang={lang} tokenNames={tokenNames} />
  return (
    <main className="flex flex-col">
      <section className={`${sectionClassName} items-start gap-lg py-4xl`}>
        <h1 className="max-w-3xl text-heading-1">{c.h1}</h1>
        <p className="max-w-2xl text-lg text-text-secondary">{c.subhead}</p>
        <div className="flex flex-wrap gap-md">
          <Button asChild size="lg" variant="glossy">
            <Link href={getStarted}>{dict.header.getStarted}</Link>
          </Button>
          <Button asChild size="lg" variant="secondary">
            <Link href={localePath(lang, "/components")}>{c.secondary}</Link>
          </Button>
        </div>
      </section>

      <section aria-label={c.demo} className={sectionClassName}>
        <p className="text-text-secondary">{c.demo}</p>
        <LiveDemo copy={c.demoUi} />
      </section>

      <section aria-labelledby="inside" className={sectionClassName}>
        <h2 id="inside" className="text-heading-2">
          {c.inside.title}
        </h2>
        <ul className="grid gap-lg sm:grid-cols-2">
          {c.inside.cards.map((card) => (
            <li
              key={card.title}
              className="flex flex-col gap-sm rounded-container border border-border bg-background-surface p-lg"
            >
              <h3 className="text-md font-medium text-text-primary">
                {format(card.title, { count: components.length })}
              </h3>
              <p className="text-sm text-text-secondary">{inline(card.text)}</p>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="agents" className={sectionClassName}>
        <h2 id="agents" className="text-heading-2">
          {c.agents.title}
        </h2>
        <p className="max-w-2xl text-text-secondary">{c.agents.text}</p>
        <div>
          <Button asChild variant="secondary">
            <Link href={localePath(lang, "/docs/design-skill")}>{c.agents.link}</Link>
          </Button>
        </div>
        <p className="max-w-2xl text-sm text-text-secondary">{c.agents.coming}</p>
      </section>

      <section aria-labelledby="maker" className={sectionClassName}>
        <h2 id="maker" className="text-heading-2">
          {c.maker.title}
        </h2>
        <p className="max-w-2xl text-text-secondary">{c.maker.text}</p>
        <blockquote className="max-w-2xl border-s border-border-strong ps-lg text-text-primary">
          {c.maker.quote}
        </blockquote>
      </section>

      <section className={`${sectionClassName} items-start border-t border-border`}>
        <p className="max-w-2xl text-heading-3">{c.cta}</p>
        <Button asChild size="lg" variant="glossy">
          <Link href={getStarted}>{dict.header.getStarted}</Link>
        </Button>
      </section>
    </main>
  )
}

/** A small app screen built from real components: a form, a table and a dialog. It re-themes with the header. */
function LiveDemo({ copy }: { copy: HomeCopy["demoUi"] }) {
  return (
    <div className="grid gap-lg rounded-container border border-border bg-background-page p-lg md:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle>{copy.card.title}</CardTitle>
          <CardDescription>{copy.card.description}</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-lg">
          <Field>
            <FieldLabel>{copy.card.name}</FieldLabel>
            <FieldControl>
              <Input placeholder={copy.card.namePlaceholder} />
            </FieldControl>
          </Field>
          {/* md, like the Input above it: a settings row in a form card. */}
          <Switch size="md" label={copy.card.notifications} defaultChecked />
        </CardContent>
        <CardFooter>
          <Button variant="secondary">{copy.card.cancel}</Button>
          <Button variant="glossy">{copy.card.save}</Button>
        </CardFooter>
      </Card>
      <Card>
        <CardContent className="flex flex-col gap-lg">
          <Table aria-label={copy.table.invoice}>
            <TableHeader>
              <TableRow>
                <TableHead>{copy.table.invoice}</TableHead>
                <TableHead>{copy.table.status}</TableHead>
                <TableHead numeric>{copy.table.amount}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              <TableRow>
                <TableCell>INV-001</TableCell>
                <TableCell>
                  <Badge variant="success">{copy.table.paid}</Badge>
                </TableCell>
                <TableCell numeric>$250.00</TableCell>
              </TableRow>
              <TableRow>
                <TableCell>INV-002</TableCell>
                <TableCell>
                  <Badge variant="warning">{copy.table.due}</Badge>
                </TableCell>
                <TableCell numeric>$1,200.00</TableCell>
              </TableRow>
            </TableBody>
          </Table>
          <Dialog>
            <DialogTrigger asChild>
              <Button variant="destructive-soft" className="self-start">
                {copy.dialog.trigger}
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>{copy.dialog.title}</DialogTitle>
                <DialogDescription>{copy.dialog.description}</DialogDescription>
              </DialogHeader>
              <DialogFooter>
                <DialogClose asChild>
                  <Button variant="secondary">{copy.dialog.cancel}</Button>
                </DialogClose>
                <Button variant="destructive">{copy.dialog.confirm}</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </CardContent>
      </Card>
    </div>
  )
}
