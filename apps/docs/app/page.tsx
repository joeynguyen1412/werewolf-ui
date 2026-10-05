import type { Metadata } from "next"
import Link from "next/link"

import { componentHref, components } from "@/lib/nav"

export const metadata: Metadata = { title: "Getting started · Werewolf docs" }

const code = "rounded-element bg-background-sunken px-md py-sm font-mono text-sm text-text-primary"

export default function GettingStartedPage() {
  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-xl px-xl py-2xl">
      <h1 className="text-heading-1">Getting started</h1>
      <p className="text-text-secondary">
        Werewolf is a shadcn registry under the <code className="font-mono">@werewolf</code> namespace. Components
        need the Werewolf Tailwind tokens (<code className="font-mono">dist/tokens/web/tailwind.css</code>).
      </p>
      <section aria-labelledby="add" className="flex flex-col gap-sm">
        <h2 id="add" className="text-heading-3">Add a component</h2>
        <pre className={code}>npx shadcn add @werewolf/button</pre>
      </section>
      <section aria-labelledby="components" className="flex flex-col gap-sm">
        <h2 id="components" className="text-heading-3">Components</h2>
        <ul className="flex flex-col gap-xs">
          {components.map((c) => (
            <li key={c.name}>
              <Link className="rounded-inner text-text-secondary hover:text-text-primary focus-visible:focus-ring" href={componentHref(c.name)}>
                {c.title}
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </main>
  )
}
