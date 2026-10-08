import type { Metadata } from "next"
import Link from "next/link"

import { componentHref, components } from "@/lib/nav"
import { registryItemUrl } from "@/lib/site-url.mjs"

export const metadata: Metadata = { title: "Getting started · Werewolf docs" }

const code = "overflow-x-auto rounded-element bg-background-sunken px-md py-sm font-mono text-sm text-text-primary"

export default function GettingStartedPage() {
  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-xl px-xl py-2xl">
      <h1 className="text-heading-1">Getting started</h1>
      <p className="text-text-secondary">
        Werewolf is a set of tokens and React components. Your project needs both: the tokens give every value, and the
        components only use the tokens.
      </p>
      <section aria-labelledby="add" className="flex flex-col gap-sm">
        <h2 id="add" className="text-heading-3">Add a component</h2>
        <pre className={code}>{`npx shadcn add ${registryItemUrl("button")}`}</pre>
        <p className="text-text-secondary">
          This also adds <code className="font-mono">styles/werewolf.css</code>, the tokens every component uses, and
          any other component it needs.
        </p>
      </section>
      <section aria-labelledby="tokens" className="flex flex-col gap-sm">
        <h2 id="tokens" className="text-heading-3">Import the tokens once</h2>
        <p className="text-text-secondary">
          Add this to your root CSS file, after <code className="font-mono">@import &quot;tailwindcss&quot;</code>. The
          path is relative to that file. In a Next.js app it is <code className="font-mono">app/globals.css</code>:
        </p>
        <pre className={code}>{'@import "../styles/werewolf.css";'}</pre>
        <p className="text-sm text-text-secondary">
          Prefer to set it up by hand? <a className="underline" href="/tokens.css">Download tokens.css</a>.
        </p>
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
