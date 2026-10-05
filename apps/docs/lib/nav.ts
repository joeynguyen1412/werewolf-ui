import registry from "../../../registry.json"

export type NavItem = { title: string; href: string; icon?: "getting-started" | "colors" | "tokens" }
export type NavGroup = { label: string; items: NavItem[] }

type RegistryItem = { name: string; type: string; title?: string; description?: string }

// Components come from registry.json (every registry:ui item), never a hand-written list.
export const components = (registry.items as RegistryItem[])
  .filter((item) => item.type === "registry:ui")
  .map((item) => ({ name: item.name, title: item.title ?? item.name, description: item.description ?? "" }))

export const componentHref = (name: string) => `/components/${name}`

export const nav: NavGroup[] = [
  { label: "Getting started", items: [{ title: "Getting started", href: "/", icon: "getting-started" }] },
  {
    label: "Foundations",
    items: [
      { title: "Colors", href: "/foundations/colors", icon: "colors" },
      { title: "Tokens", href: "/tokens", icon: "tokens" },
    ],
  },
  { label: "Components", items: components.map((c) => ({ title: c.title, href: componentHref(c.name) })) },
]

// Exact match, so /tokens is not active on a nested path.
export const isActive = (href: string, pathname: string) => pathname === href
