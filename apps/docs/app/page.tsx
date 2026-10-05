import type { Metadata } from "next"
import Link from "next/link"

import { componentHref, components } from "@/lib/nav"

export const metadata: Metadata = { title: "Getting started · Werewolf docs" }

// Same URL as the repo's components.json. Local only until the registry has a domain.
export const registryUrl = "http://localhost:3100/r/{name}.json"
const registrySnippet = JSON.stringify({ registries: { "@werewolf": registryUrl } }, null, 2)

const code = "overflow-x-auto rounded-element bg-background-sunken px-md py-sm font-mono text-sm text-text-primary"

export default function GettingStartedPage() {
  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-xl px-xl py-2xl">
      <h1 className="text-heading-1">Getting started</h1>
      <p className="text-text-secondary">
        Werewolf is a component registry under the <code className="font-mono">@werewolf</code> namespace. Components
        need the Werewolf Tailwind tokens (<code className="font-mono">dist/tokens/web/tailwind.css</code>).
      </p>
      <section aria-labelledby="registry" className="flex flex-col gap-sm">
        <h2 id="registry" className="text-heading-3">Add the registry</h2>
        <p className="text-text-secondary">
          The <code className="font-mono">@werewolf</code> namespace is not in any public index yet. Declare it in your
          project&apos;s <code className="font-mono">components.json</code> first:
        </p>
        <pre className={code}>{registrySnippet}</pre>
        <p className="text-text-secondary">
          For now the registry only runs locally: clone this repo and run <code className="font-mono">npm run dev</code>,
          which serves it at <code className="font-mono">{registryUrl}</code>. There is no public URL yet.
        </p>
      </section>
      <section aria-labelledby="add" className="flex flex-col gap-sm">
        <h2 id="add" className="text-heading-3">Add a component</h2>
        <p className="text-text-secondary">With the registry running, from your project:</p>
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
