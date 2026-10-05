import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"

import { components, demos } from "@/lib/nav"

// Only registry:ui items get a page; anything else is a 404.
export const dynamicParams = false

export function generateStaticParams() {
  return components.map((c) => ({ name: c.name }))
}

type Props = { params: Promise<{ name: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { name } = await params
  const component = components.find((c) => c.name === name)
  return { title: component ? `${component.title} · Werewolf docs` : "Not found" }
}

export default async function ComponentPage({ params }: Props) {
  const { name } = await params
  const component = components.find((c) => c.name === name)
  if (!component) notFound()
  const demo = demos[component.name]

  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-xl px-xl py-2xl">
      <h1 className="text-heading-1">{component.title}</h1>
      <p className="text-text-secondary">{component.description}</p>
      <section aria-labelledby="install" className="flex flex-col gap-sm">
        <h2 id="install" className="text-heading-3">Install</h2>
        <pre className="rounded-element bg-background-sunken px-md py-sm font-mono text-sm text-text-primary">
          {`npx shadcn add @werewolf/${component.name}`}
        </pre>
        <p className="text-sm text-text-secondary">
          Needs the <code className="font-mono">@werewolf</code> registry in your{" "}
          <code className="font-mono">components.json</code>, and the registry only runs locally for now. See{" "}
          <Link className="rounded-inner underline hover:text-text-primary focus-visible:focus-ring" href="/">
            Getting started
          </Link>
          .
        </p>
      </section>
      {demo && (
        <Link className="self-start rounded-inner text-text-secondary underline hover:text-text-primary focus-visible:focus-ring" href={demo}>
          Open the {component.title} playground
        </Link>
      )}
    </main>
  )
}
