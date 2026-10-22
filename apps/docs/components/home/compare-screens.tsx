import { Button } from "@/registry/werewolf/ui/button"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/registry/werewolf/ui/card"
import { Field, FieldControl, FieldLabel } from "@/registry/werewolf/ui/field"
import { Input } from "@/registry/werewolf/ui/input"
import { Switch } from "@/registry/werewolf/ui/switch"
import type { HomeCopy } from "@/lib/docs/home"

type CardCopy = HomeCopy["demoUi"]["card"]

export function GenericScreen({ copy }: { copy: CardCopy }) {
  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-2xs rounded-container border border-border bg-background-surface p-xs text-sm shadow-low">
      <p className="text-sm text-text-primary">{copy.title}</p>
      <p className="text-sm text-text-primary">{copy.description}</p>
      <label className="text-sm text-text-primary">
        {copy.name}
        <input
          readOnly
          placeholder={copy.namePlaceholder}
          className="mt-2xs block w-full rounded-full border border-border bg-background-page px-xs text-sm"
        />
      </label>
      <label className="flex items-center gap-2xs text-sm text-text-primary">
        <input type="checkbox" defaultChecked className="[accent-color:var(--color-accent)]" />
        {copy.notifications}
      </label>
      <div className="flex gap-2xs">
        <button type="button" className="rounded-inner border border-border bg-background-raised px-xs text-sm">
          {copy.cancel}
        </button>
        <button type="button" className="rounded-full border border-border bg-background-raised px-xs text-sm">
          {copy.save}
        </button>
      </div>
    </div>
  )
}

export function WerewolfScreen({ copy }: { copy: CardCopy }) {
  return (
    <Card className="mx-auto w-full max-w-md">
      <CardHeader>
        <CardTitle>{copy.title}</CardTitle>
        <CardDescription>{copy.description}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-lg">
        <Field>
          <FieldLabel>{copy.name}</FieldLabel>
          <FieldControl>
            <Input placeholder={copy.namePlaceholder} />
          </FieldControl>
        </Field>
        <Switch size="md" label={copy.notifications} defaultChecked />
      </CardContent>
      <CardFooter>
        <Button variant="secondary">{copy.cancel}</Button>
        <Button variant="glossy">{copy.save}</Button>
      </CardFooter>
    </Card>
  )
}
