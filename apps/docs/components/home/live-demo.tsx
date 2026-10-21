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
import type { HomeCopy } from "@/lib/docs/home"

export function LiveDemo({ copy }: { copy: HomeCopy["demoUi"] }) {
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
